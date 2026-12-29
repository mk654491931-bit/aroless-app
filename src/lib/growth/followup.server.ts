/**
 * BÜYÜME MOTORU — hesaplayıcı takip serisi sunucu işleyicisi.
 *
 * İKİ GİRİŞ:
 *  1. `startFollowupSeries` — kayıt anında çağrılır. Kaydın serisi daha önce
 *     başlamadıysa 1. e-postayı (gün 0) hemen dener; başarısızsa adım 0'da
 *     kalır ve günlük cron yeniden dener.
 *  2. `runCalculatorFollowups` — günlük cron çağırır. Zamanı gelen kayıtlara
 *     sıradaki adımı gönderir (en fazla 40 kayıt/koşu; Resend ücretsiz kota
 *     koruması).
 *
 * KURALLAR:
 *  - Çıkış yapmış kayda e-posta GİTMEZ.
 *  - Gönderim başarısızsa adım İLERLEMEZ; ertesi gün yeniden denenir.
 *  - Çıkış imzası (secret) yoksa hiçbir e-posta gönderilmez (fail-closed):
 *    çıkış bağlantısı olmayan pazarlama e-postası gönderilmez.
 *  - Tablo/sütun henüz yoksa (migration bekliyor) sessizce atlanır; kayıt
 *    yine de kaydedilmiş olur.
 */

import type { Json } from "@/integrations/supabase/types";
import {
  FOLLOWUP_STEP_COUNT,
  isLeadDue,
  planAfterFailure,
  planAfterSend,
  type FollowupLead,
} from "./followup";
import { buildFollowupEmail } from "./followup-email";
import {
  normalizeEmail,
  signUnsubscribeToken,
  unsubscribeSecret,
  unsubscribeUrl,
} from "./unsubscribe";

/** Tek cron koşusunda gönderilecek en fazla e-posta (Resend günlük kotası). */
export const FOLLOWUP_BATCH_LIMIT = 40;

/** Kayıt anındaki ilk e-posta için en fazla bekleme (form 12 sn'de kesiliyor). */
const INSTANT_EMAIL_WAIT_MS = 4_000;

export type FollowupRunResult = {
  ok: boolean;
  due: number;
  sent: number;
  failed: number;
  note: string | null;
};

export type StartSeriesResult = "sent" | "queued" | "already_started" | "skipped";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function rowToLead(row: {
  email: string;
  calculator: string;
  locale: string;
  inputs: Json;
  result: Json;
  followup_step: number | null;
  followup_next_at: string | null;
  unsubscribed_at: string | null;
}): FollowupLead {
  return {
    email: row.email,
    calculator: row.calculator,
    locale: row.locale,
    inputs: asRecord(row.inputs),
    result: asRecord(row.result),
    followup_step: row.followup_step ?? 0,
    followup_next_at: row.followup_next_at,
    unsubscribed_at: row.unsubscribed_at,
  };
}

async function buildContent(
  lead: FollowupLead,
  step: number,
  baseUrl: string,
  secret: string,
) {
  const token = await signUnsubscribeToken(lead.email, secret);
  return buildFollowupEmail({
    step,
    calculator: lead.calculator,
    locale: lead.locale,
    inputs: lead.inputs,
    result: lead.result,
    baseUrl,
    unsubscribeUrl: unsubscribeUrl(baseUrl, lead.email, token),
  });
}

/**
 * Kayıt anında seriyi başlatır ve gün 0 e-postasını dener.
 * Aynı adres + hesaplayıcı için ikinci kez çağrılırsa seriyi sıfırlamaz.
 */
export async function startFollowupSeries(
  leadInput: { email: string; calculator: string; locale?: string },
  baseUrl: string,
  now = Date.now(),
): Promise<StartSeriesResult> {
  const email = normalizeEmail(leadInput.email);
  const secret = unsubscribeSecret();
  if (!email || !secret) return "skipped";

  let supabaseAdmin: typeof import("@/integrations/supabase/client.server").supabaseAdmin;
  try {
    ({ supabaseAdmin } = await import("@/integrations/supabase/client.server"));
  } catch {
    return "skipped";
  }

  const { data, error } = await supabaseAdmin
    .from("calculator_leads")
    .select(
      "email, calculator, locale, inputs, result, followup_step, followup_next_at, unsubscribed_at, followup_started_at",
    )
    .eq("email", email)
    .eq("calculator", leadInput.calculator)
    .limit(1);
  if (error) {
    console.warn("[followup] seri durumu okunamadı:", error.message.slice(0, 160));
    return "skipped";
  }
  const row = (data ?? [])[0] as
    | {
        email: string;
        calculator: string;
        locale: string;
        inputs: Json;
        result: Json;
        followup_step: number | null;
        followup_next_at: string | null;
        unsubscribed_at: string | null;
        followup_started_at: string | null;
      }
    | undefined;
  if (!row) return "skipped";
  if (row.unsubscribed_at) return "skipped";
  if (row.followup_started_at || (row.followup_step ?? 0) > 0) return "already_started";

  const started = await supabaseAdmin
    .from("calculator_leads")
    .update({
      followup_started_at: new Date(now).toISOString(),
      followup_next_at: new Date(now).toISOString(),
      followup_step: 0,
    })
    .eq("email", email)
    .eq("calculator", leadInput.calculator)
    .is("followup_started_at", null);
  if (started.error) {
    console.warn("[followup] seri başlatılamadı:", started.error.message.slice(0, 160));
    return "skipped";
  }

  const lead = rowToLead(row);
  const content = await buildContent(lead, 0, baseUrl, secret);
  const { trySendEmail } = await import("@/lib/email-service");

  const sent = await Promise.race([
    trySendEmail({ to: lead.email, subject: content.subject, html: content.html, text: content.text })
      .then((r) => r.sent)
      .catch(() => false),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), INSTANT_EMAIL_WAIT_MS)),
  ]);

  if (sent) {
    const next = planAfterSend(0, now);
    await supabaseAdmin
      .from("calculator_leads")
      .update({
        followup_step: next.followup_step,
        followup_next_at: next.followup_next_at,
        followup_last_sent_at: new Date(now).toISOString(),
      })
      .eq("email", email)
      .eq("calculator", leadInput.calculator);
    return "sent";
  }
  // Gönderilemedi: adım 0 ve next_at = şimdi kalır; günlük cron yeniden dener.
  return "queued";
}

/**
 * Günlük cron işi: zamanı gelen kayıtlara sıradaki takip e-postasını gönderir.
 * AI kotası harcamaz; idempotenttir (gönderilen adım bir daha gönderilmez).
 */
export async function runCalculatorFollowups(
  opts: { now?: number; limit?: number; baseUrl?: string } = {},
): Promise<FollowupRunResult> {
  const now = opts.now ?? Date.now();
  const limit = Math.max(1, Math.min(opts.limit ?? FOLLOWUP_BATCH_LIMIT, 100));
  const result: FollowupRunResult = { ok: false, due: 0, sent: 0, failed: 0, note: null };

  const secret = unsubscribeSecret();
  if (!secret) {
    result.note = "UNSUBSCRIBE_SECRET / CRON_SECRET tanımlı değil: takip e-postası gönderilmedi.";
    return result;
  }

  let supabaseAdmin: typeof import("@/integrations/supabase/client.server").supabaseAdmin;
  try {
    ({ supabaseAdmin } = await import("@/integrations/supabase/client.server"));
  } catch {
    result.note = "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY eksik: takip serisi çalışamıyor.";
    return result;
  }

  const baseUrl =
    opts.baseUrl ??
    (
      process.env["APP_URL"] ??
      process.env["PUBLIC_APP_URL"] ??
      process.env["VITE_APP_URL"] ??
      "https://www.aroless.tech"
    ).trim();

  const { data, error } = await supabaseAdmin
    .from("calculator_leads")
    .select(
      "email, calculator, locale, inputs, result, followup_step, followup_next_at, unsubscribed_at",
    )
    .is("unsubscribed_at", null)
    .not("followup_next_at", "is", null)
    .lt("followup_step", FOLLOWUP_STEP_COUNT)
    .lte("followup_next_at", new Date(now).toISOString())
    .order("followup_next_at", { ascending: true })
    .limit(limit);
  if (error) {
    result.note = `Takip kuyruğu okunamadı: ${error.message.slice(0, 140)}`;
    return result;
  }

  const rows = (data ?? []) as Parameters<typeof rowToLead>[0][];
  result.due = rows.length;
  const { trySendEmail } = await import("@/lib/email-service");

  for (const row of rows) {
    const lead = rowToLead(row);
    if (!isLeadDue(lead, now)) continue;
    const email = normalizeEmail(lead.email);
    if (!email) continue;

    const step = lead.followup_step;
    try {
      const content = await buildContent({ ...lead, email }, step, baseUrl, secret);
      const res = await trySendEmail({
        to: email,
        subject: content.subject,
        html: content.html,
        text: content.text,
      });
      if (res.sent) {
        const next = planAfterSend(step, now);
        await supabaseAdmin
          .from("calculator_leads")
          .update({
            followup_step: next.followup_step,
            followup_next_at: next.followup_next_at,
            followup_last_sent_at: new Date(now).toISOString(),
          })
          .eq("email", email)
          .eq("calculator", lead.calculator);
        result.sent += 1;
      } else {
        await supabaseAdmin
          .from("calculator_leads")
          .update(planAfterFailure(now))
          .eq("email", email)
          .eq("calculator", lead.calculator);
        result.failed += 1;
      }
    } catch (err) {
      console.warn(
        "[followup] adım işlenemedi:",
        err instanceof Error ? err.message.slice(0, 140) : "bilinmeyen hata",
      );
      result.failed += 1;
    }
  }

  result.ok = true;
  return result;
}
