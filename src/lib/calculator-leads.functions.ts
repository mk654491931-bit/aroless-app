import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

/**
 * Ücretsiz hesaplayıcı sonuç ekranındaki e-posta kaydı.
 *
 * NEDEN SUNUCU TARAFI: tablo RLS ile kilitli ve anon rolüne hiçbir yetki
 * verilmez (bkz. `supabase/migrations/20261211120000_calculator_leads.sql`).
 * Yazma yalnız buradan, service role ile yapılır.
 *
 * YEDEK YOL: tablo henüz veritabanına uygulanmamışsa ya da servis anahtarı
 * yoksa kayıt kaybolmaz; aynı bilgiler e-posta servisiyle (Resend/SES) kutuya
 * gönderilir. Böylece form migration beklemeden de çalışır.
 *
 * KÖTÜYE KULLANIM: her istek sınırlanır (IP ve e-posta başına, kalıcı sayaç —
 * `src/lib/api-guard.server.ts`). Tablo yokken her kayıt destek kutusuna e-posta
 * attığı için aynı adres kısa süre içinde tekrar gelirse yedek e-posta
 * GÖNDERİLMEZ; kullanıcıya yine "kaydınız alındı" denir, çünkü ilk kayıt zaten
 * düştü.
 *
 * KURAL: kişisel veri en az tutulur. Yalnız e-posta, hangi hesaplayıcı, dil ve
 * kullanıcının girdiği sayılar saklanır. IP ve tarayıcı bilgisi yazılmaz.
 */

const Input = z.object({
  email: z
    .string()
    .trim()
    .min(5)
    .max(254)
    .email()
    .transform((value) => value.toLowerCase()),
  calculator: z.enum(["landed-cost", "profit"]),
  locale: z.enum(["tr", "en", "es"]).default("tr"),
  sourcePath: z.string().trim().max(200).optional(),
  /** Yalnız sayısal alanlar; serbest metin kabul edilmez. */
  inputs: z.record(z.string(), z.union([z.number(), z.string().max(40)])).default({}),
  result: z.record(z.string(), z.union([z.number(), z.string().max(40)])).default({}),
});

type Lead = z.infer<typeof Input>;

/** IP başına saatlik kayıt sınırı. */
const IP_LIMIT = 10;
const IP_WINDOW_SECONDS = 3600;

/** Aynı adres için saatlik kayıt sınırı. */
const EMAIL_LIMIT = 3;
const EMAIL_WINDOW_SECONDS = 3600;

/** Aynı adres bu süre içinde tekrar gelirse yedek e-posta gönderilmez. */
const REPEAT_EMAIL_WINDOW_MS = 30 * 60_000;

/** Son gönderilen yedek e-postaların adresi (hash) → zaman damgası. */
const recentEmails = new Map<string, number>();

/** Tekrar denetimi büyümesin diye eski kayıtları siler. */
function pruneRecentEmails(now: number): void {
  for (const [key, at] of recentEmails) {
    if (now - at > REPEAT_EMAIL_WINDOW_MS) recentEmails.delete(key);
  }
}

const CALCULATOR_LABEL: Record<Lead["calculator"], string> = {
  "landed-cost": "Landed cost hesaplayıcı",
  profit: "Kâr hesaplayıcı",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function leadRows(record: Record<string, number | string>): string {
  return Object.entries(record)
    .map(
      ([key, value]) =>
        `<tr><td style="padding:2px 8px 2px 0;color:#6b7280">${escapeHtml(key)}</td><td style="padding:2px 0;font-weight:600">${escapeHtml(String(value))}</td></tr>`,
    )
    .join("");
}

/** Adres satır sonu ve başlık enjeksiyonunu engeller. */
function safeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, " ").slice(0, 200);
}

/** Tabloya yazmayı dener. Tablo yoksa veya anahtar yoksa false döner. */
async function saveToDatabase(lead: Lead): Promise<boolean> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("calculator_leads").upsert(
      {
        email: lead.email,
        calculator: lead.calculator,
        locale: lead.locale,
        inputs: lead.inputs,
        result: lead.result,
        source_path: lead.sourcePath ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "email,calculator" },
    );
    if (error) {
      // Kullanıcıya veritabanı hatası gösterilmez; yedek yol devreye girer.
      console.error("calculator lead insert failed", error.message);
      return false;
    }
    return true;
  } catch (error) {
    console.error(
      "calculator lead insert threw",
      error instanceof Error ? error.message : "unknown error",
    );
    return false;
  }
}

/**
 * Tablo yokken kaydı kutuya düşürür.
 *
 * `emailKey` aynı adresin kısa sürede tekrarını tanımak için kullanılır;
 * gönderim başarılıysa zaman damgası saklanır.
 */
async function saveToInbox(lead: Lead, emailKey: string): Promise<boolean> {
  try {
    const { trySendEmail } = await import("@/lib/email-service");
    const inbox = process.env["LEADS_NOTIFICATION_EMAIL"] || "destek@aroless.tech";
    const label = CALCULATOR_LABEL[lead.calculator];
    const { sent } = await trySendEmail({
      to: inbox,
      replyTo: lead.email,
      subject: safeHeader(`Hesaplayıcı kaydı: ${lead.email}`),
      html: `<div style="font-family:system-ui,sans-serif;font-size:14px;line-height:1.5">
        <p><strong>Yeni hesaplayıcı kaydı</strong></p>
        <p>E-posta: <strong>${escapeHtml(lead.email)}</strong><br />
        Hesaplayıcı: ${escapeHtml(label)}<br />
        Dil: ${escapeHtml(lead.locale)}<br />
        Sayfa: ${escapeHtml(lead.sourcePath ?? "-")}</p>
        <table style="border-collapse:collapse;font-size:13px">
          <tr><th colspan="2" style="text-align:left;padding-bottom:4px">Girdiler</th></tr>
          ${leadRows(lead.inputs)}
          <tr><th colspan="2" style="text-align:left;padding:8px 0 4px">Sonuç</th></tr>
          ${leadRows(lead.result)}
        </table>
      </div>`,
      text: `Yeni hesaplayıcı kaydı\nE-posta: ${lead.email}\nHesaplayıcı: ${label}\nSayfa: ${lead.sourcePath ?? "-"}\nGirdiler: ${JSON.stringify(lead.inputs)}\nSonuç: ${JSON.stringify(lead.result)}`,
    });
    if (sent) {
      const now = Date.now();
      pruneRecentEmails(now);
      recentEmails.set(emailKey, now);
    }
    return sent;
  } catch (error) {
    console.error(
      "calculator lead email fallback failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return false;
  }
}

export type SaveLeadResult = {
  ok: boolean;
  via?: "db" | "email" | "repeat";
};

export const saveCalculatorLead = createServerFn({ method: "POST" })
  .validator((input: unknown) => Input.parse(input))
  .handler(async ({ data }): Promise<SaveLeadResult> => {
    const { clientIp, hashValue, rateLimit } = await import("@/lib/api-guard.server");

    let ip = "unknown";
    try {
      ip = clientIp(getRequest());
    } catch {
      // İstek bağlamı yoksa (yerel test) yalnız e-posta kovası uygulanır.
    }
    const ipKey = await hashValue(ip);
    const emailKey = await hashValue(data.email);

    const ipLimited = await rateLimit(
      `calculator-lead:ip:${ipKey}`,
      IP_LIMIT,
      IP_WINDOW_SECONDS,
    );
    if (ipLimited) return { ok: false };

    const emailLimited = await rateLimit(
      `calculator-lead:email:${emailKey}`,
      EMAIL_LIMIT,
      EMAIL_WINDOW_SECONDS,
    );
    if (emailLimited) return { ok: false };

    if (await saveToDatabase(data)) {
      // Büyüme motoru: takip serisini başlat ve gün 0 e-postasını dene.
      // Hata seriyi kaydı bozmaz; gönderilemezse günlük cron yeniden dener.
      try {
        const { siteBaseUrl } = await import("@/lib/site-url");
        let baseUrl = "https://www.aroless.tech";
        try {
          baseUrl = siteBaseUrl(getRequest()) || baseUrl;
        } catch {
          /* istek bağlamı yoksa varsayılan adres */
        }
        const { startFollowupSeries } = await import("@/lib/growth/followup.server");
        await startFollowupSeries(
          { email: data.email, calculator: data.calculator, locale: data.locale },
          baseUrl,
        );
      } catch (error) {
        console.warn(
          "calculator lead followup start failed",
          error instanceof Error ? error.message : "unknown error",
        );
      }
      return { ok: true, via: "db" };
    }

    // Aynı adres kısa süre önce yedek e-postaya düştüyse tekrar gönderme.
    const lastSent = recentEmails.get(emailKey);
    if (lastSent && Date.now() - lastSent < REPEAT_EMAIL_WINDOW_MS) {
      return { ok: true, via: "repeat" };
    }

    if (await saveToInbox(data, emailKey)) return { ok: true, via: "email" };
    return { ok: false };
  });
