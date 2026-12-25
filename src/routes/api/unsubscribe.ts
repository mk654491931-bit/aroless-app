/**
 * GET /api/unsubscribe?e=<e-posta>&t=<imza> — takip e-postası çıkış bağlantısı.
 *
 * İmza doğrulanmadan hiçbir kayıt değiştirilmez; böylece üçüncü kişiler
 * başkasının adresini listeden çıkaramaz. Bağlantı herkese açık olduğu için
 * yanıt sade bir HTML sayfasıdır ve e-posta adresini geri yazmaz.
 */
import { createFileRoute } from "@tanstack/react-router";

function page(title: string, message: string, status = 200): Response {
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><meta name="robots" content="noindex,nofollow" /><title>${title} — Aroless</title></head>
<body style="margin:0;background:#0b0f1a;color:#e5e7eb;font-family:system-ui,Segoe UI,Roboto,Arial,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;">
<div style="max-width:440px;background:#111827;border:1px solid rgba(122,162,255,0.18);border-radius:18px;padding:28px;">
<p style="margin:0 0 6px;font-size:13px;letter-spacing:0.3em;text-transform:uppercase;color:#9ca3af;">Aroless</p>
<h1 style="margin:0 0 10px;font-size:20px;">${title}</h1>
<p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#9ca3af;">${message}</p>
<a href="/" style="color:#7aa2ff;font-size:14px;">aroless.tech</a>
</div></body></html>`;
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function run(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const { normalizeEmail, unsubscribeSecret, verifyUnsubscribeToken } = await import(
    "@/lib/growth/unsubscribe"
  );
  const email = normalizeEmail(url.searchParams.get("e"));
  const token = (url.searchParams.get("t") ?? "").trim();
  const secret = unsubscribeSecret();
  if (!email || !token || !secret || !(await verifyUnsubscribeToken(email, token, secret))) {
    return page(
      "Bağlantı geçersiz",
      "Bu çıkış bağlantısı doğrulanamadı. E-postadaki bağlantının tamamını açtığınızdan emin olun.",
      400,
    );
  }

  // Müşteri Avcısı çıkış kaydı (yalnız e-postanın özeti saklanır). Takip serisi
  // kaydından bağımsızdır; burada hata olsa bile aşağıdaki çıkış yine işlenir.
  try {
    const { recordHunterOptOut } = await import("@/lib/growth/hunter.server");
    await recordHunterOptOut(email);
  } catch {
    /* Müşteri Avcısı çıkış kaydı yazılamazsa takip serisi çıkışı yine kaydedilir */
  }

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("calculator_leads")
      .update({ unsubscribed_at: new Date().toISOString(), followup_next_at: null })
      .eq("email", email);
    if (error) {
      console.warn("[unsubscribe] kayıt güncellenemedi:", error.message.slice(0, 140));
      return page(
        "Şu anda tamamlanamadı",
        "Çıkış isteği kaydedilemedi. Lütfen birkaç dakika sonra tekrar deneyin.",
        500,
      );
    }
  } catch {
    return page(
      "Şu anda tamamlanamadı",
      "Çıkış isteği kaydedilemedi. Lütfen birkaç dakika sonra tekrar deneyin.",
      500,
    );
  }

  return page(
    "Listeden çıktınız",
    "Bu adrese artık Aroless'ten takip ve müşteri e-postası gönderilmeyecek. Hesaplayıcı sonuçlarınızı istediğiniz zaman yeniden kullanabilirsiniz.",
  );
}

export const Route = createFileRoute("/api/unsubscribe")({
  server: {
    handlers: {
      GET: async ({ request }) => run(request),
    },
  },
});
