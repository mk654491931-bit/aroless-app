/**
 * BÜYÜME MOTORU — niş sayfası e-posta kaydı (sunucu işleyicisi).
 *
 * AKIŞ:
 *  1. E-posta `calculator_leads` tablosuna `calculator = 'niche'` olarak yazılır
 *     (aynı adres tekrar gelirse satır güncellenir; takip adımı SIFIRLANMAZ).
 *  2. `startFollowupSeries` mevcut 4 adımlı seriyi başlatır ve gün 0 e-postasını
 *     hemen dener. Gönderilemezse kayıt 0. adımda kalır; günlük cron yeniden
 *     dener. Çıkış yapmış adrese e-posta gitmez.
 *
 * KURAL: Tablo/sütun yoksa (migration bekliyor) ya da Supabase yapılandırılmadıysa
 * çökmez; `{ ok: false }` döner ve nedenini loglar. Hata mesajında e-posta adresi
 * yazılmaz.
 */

import { NICHE_LEAD_CALCULATOR, NICHE_LEAD_LOCALE, nicheLeadInputs } from "./niche-lead";
import { normalizeEmail } from "./unsubscribe";
import { startFollowupSeries, type StartSeriesResult } from "./followup.server";

export type NicheLeadSubscribeInput = {
  email: string;
  slug: string;
  name: string;
  sourcePath?: string | null;
  /** Kaynak etiketli bağlantıdan gelen video taslak kimliği (isteğe bağlı). */
  video?: string | null;
};

export type NicheLeadSubscribeResult = {
  ok: boolean;
  /** Gün 0 e-postası gönderildi mi, kuyruğa mı düştü, seri zaten başlamış mıydı? */
  series: StartSeriesResult | "error";
};

function defaultBaseUrl(): string {
  return (
    process.env["APP_URL"] ??
    process.env["PUBLIC_APP_URL"] ??
    process.env["VITE_APP_URL"] ??
    "https://www.aroless.tech"
  ).trim();
}

export async function subscribeNicheLead(
  input: NicheLeadSubscribeInput,
  opts: { baseUrl?: string; now?: number } = {},
): Promise<NicheLeadSubscribeResult> {
  const email = normalizeEmail(input.email);
  if (!email) return { ok: false, series: "skipped" };

  let supabaseAdmin: typeof import("@/integrations/supabase/client.server").supabaseAdmin;
  try {
    ({ supabaseAdmin } = await import("@/integrations/supabase/client.server"));
  } catch {
    return { ok: false, series: "skipped" };
  }

  const { error } = await supabaseAdmin.from("calculator_leads").upsert(
    {
      email,
      calculator: NICHE_LEAD_CALCULATOR,
      locale: NICHE_LEAD_LOCALE,
      inputs: nicheLeadInputs({ slug: input.slug, name: input.name }, input.video),
      result: {},
      source_path: input.sourcePath ?? null,
      updated_at: new Date(opts.now ?? Date.now()).toISOString(),
    },
    { onConflict: "email,calculator" },
  );
  if (error) {
    console.error("[niche-lead] kayıt yazılamadı:", String(error.message ?? "").slice(0, 160));
    return { ok: false, series: "error" };
  }

  try {
    const series = await startFollowupSeries(
      { email, calculator: NICHE_LEAD_CALCULATOR, locale: NICHE_LEAD_LOCALE },
      (opts.baseUrl ?? defaultBaseUrl()).trim() || "https://www.aroless.tech",
      opts.now,
    );
    // Kayıt ilk kez kabul edildiyse (seri zaten başlamışsa değil) video
    // karnesindeki "kayıt" sayacına eklenir. Sayaç yazılamazsa kayıt yine ok.
    if (input.video && (series === "sent" || series === "queued")) {
      try {
        const { trackVideoLead } = await import("./video-stats.server");
        await trackVideoLead(input.video, opts.now ?? Date.now());
      } catch {
        /* sayaç hatası kaydı bozmaz */
      }
    }
    return { ok: true, series };
  } catch {
    // Kayıt yazıldı; seri günlük cron ile başlayabilir diye ok döneriz.
    return { ok: true, series: "error" };
  }
}
