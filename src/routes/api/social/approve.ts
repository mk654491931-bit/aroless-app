/**
 * /api/social/approve — Instagram Reels taslağı onay sayfası.
 *
 * GET  ?t=<imza>          → önizleme + "Paylaş" / "Reddet" düğmeleri (paylaşmaz!)
 * POST  t=<imza>&karar=publish|reject → kararı uygular.
 *
 * NEDEN İKİ ADIM: E-posta güvenlik tarayıcıları bağlantıları önceden açar.
 * GET isteği yalnız sayfayı gösterir; Instagram'a yalnız senin bastığın POST
 * gider. Bağlantı imzası id + karar + son kullanma tarihi içerir; imza yoksa
 * hiçbir şey değişmez.
 */
import { createFileRoute } from "@tanstack/react-router";

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function page(title: string, body: string, status = 200): Response {
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><meta name="robots" content="noindex,nofollow" /><title>${esc(title)} — Aroless</title>
<style>
  body{margin:0;background:#0b0f1a;color:#e5e7eb;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;padding:28px 16px;}
  .wrap{max-width:560px;margin:0 auto;}
  .card{background:#111827;border:1px solid rgba(122,162,255,0.2);border-radius:18px;padding:24px;}
  .brand{font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:#9ca3af;margin:0 0 8px;}
  h1{font-size:21px;margin:0 0 10px;line-height:1.25;}
  p{font-size:14px;line-height:1.65;color:#c7cbd1;margin:0 0 12px;}
  .cap{background:#0b0f1a;border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.6;white-space:pre-wrap;margin:12px 0 16px;color:#e5e7eb;}
  .meta{font-size:12px;color:#9ca3af;margin:0 0 12px;}
  img.thumb{display:block;width:240px;max-width:100%;border-radius:12px;border:1px solid rgba(255,255,255,.12);margin:12px 0;}
  a{color:#7aa2ff;}
  button{cursor:pointer;font-family:inherit;font-weight:800;font-size:14px;border-radius:12px;padding:12px 20px;border:0;}
  .go{background:#7aa2ff;color:#0b0f1a;}
  .no{background:transparent;color:#9ca3af;border:1px solid rgba(255,255,255,.18);font-weight:600;font-size:13px;padding:12px 16px;}
  .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}
  .warn{color:#fcd34d;}
</style></head>
<body><div class="wrap"><div class="card">
<p class="brand">Aroless · Instagram onay</p>
<h1>${esc(title)}</h1>
${body}
</div></div></body></html>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function invalid(): Response {
  return page(
    "Bağlantı geçersiz",
    `<p>Onay bağlantısı doğrulanamadı ya da süresi doldu. E-postadaki bağlantının tamamını açtığından emin ol.</p>`,
    400,
  );
}

async function loadContext(token: string) {
  const { socialApprovalSecret, verifySocialToken } = await import("@/lib/growth/social-post");
  const secret = socialApprovalSecret();
  if (!secret) return { error: "not_configured" as const };
  const payload = await verifySocialToken(token, secret);
  if (!payload) return { error: "invalid" as const };
  return { secret, payload };
}

async function handleGet(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const token = (url.searchParams.get("t") ?? "").trim();
  const ctx = await loadContext(token);
  if (ctx.error === "not_configured") {
    return page(
      "Onay yapılandırılmadı",
      `<p class="warn">SOCIAL_APPROVAL_SECRET / CRON_SECRET tanımlı değil.</p>`,
      503,
    );
  }
  if (ctx.error === "invalid") return invalid();

  const { findSocialDraft, signSocialToken } = await import("@/lib/growth/social-post");
  const { readSocialQueue } = await import("@/lib/growth/social-drafts.server");
  const queue = await readSocialQueue();
  const draft = findSocialDraft(queue, ctx.payload.id);
  if (!draft) {
    return page("Taslak bulunamadı", `<p>Bu taslak kuyrukta yok (eski kayıtlar budanmış olabilir).</p>`, 404);
  }

  const meta = `<p class="meta">${draft.locale === "tr" ? "🇹🇷 Türkçe" : "🇬🇧 English"} · ${esc(draft.id)} · ${esc(draft.displayName)} <strong style="color:#ffe14d;">${esc(draft.stat)}</strong></p>`;

  if (draft.status === "published") {
    return page(
      "Bu gönderi zaten paylaşıldı",
      `<p>${esc(draft.displayName)} taslağı Instagram'da yayınlandı${draft.publishedAt ? ` (${esc(draft.publishedAt.slice(0, 16).replace("T", " "))} UTC)` : ""}.</p><p><a href="/">aroless.tech</a></p>`,
    );
  }
  if (draft.status === "manual") {
    const body = `
      ${meta}
      <p>Bu video <strong>elle paylaşım</strong> için hazırlandı (Instagram bağlı değil). Videoyu indir, Instagram'da Reels olarak paylaş; açıklamayı kopyala-yapıştır.</p>
      <div class="cap">${esc(draft.caption)}</div>
      <p><a href="${esc(draft.videoUrl)}" target="_blank" rel="noopener noreferrer">Videoyu indir (MP4)</a></p>
      <p class="meta">Video bağlantısı 7 gün geçerli.</p>`;
    return page("Videonu indir ve paylaş", body);
  }
  if (draft.status === "rejected") {
    return page("Bu taslak reddedildi", `<p>Bu taslak paylaşılmayacak. Yarın yeni taslaklar gelecek.</p>`);
  }
  if (draft.status === "failed") {
    return page(
      "Bu taslak hazırlanamadı",
      `<p class="warn">${esc(draft.note ?? "Video üretilemedi.")}</p><p>Yarın yeni taslaklar gelecek.</p>`,
      409,
    );
  }
  if (draft.status === "rendering" || !draft.videoUrl) {
    return page(
      "Video hâlâ hazırlanıyor",
      `<p>Video henüz bitmedi. Birkaç dakika sonra bu sayfayı yenile.</p><p><a href="${esc(`${request.url}`)}">Sayfayı yenile</a></p>`,
      202,
    );
  }

  // İki karar için de taze imza üret (aynı son kullanma tarihiyle).
  const publishToken = await signSocialToken(draft.id, "publish", ctx.payload.exp, ctx.secret);
  const rejectToken = await signSocialToken(draft.id, "reject", ctx.payload.exp, ctx.secret);
  const thumb = draft.thumbnailUrl
    ? `<img class="thumb" src="${esc(draft.thumbnailUrl)}" alt="Video önizleme" />`
    : "";
  const body = `
    ${meta}
    <p>Kanca: <strong>${esc(draft.hook)}</strong></p>
    ${thumb}
    <div class="cap">${esc(draft.caption)}</div>
    <p><a href="${esc(draft.videoUrl)}" target="_blank" rel="noopener noreferrer">Videoyu aç (MP4)</a></p>
    <form method="POST" action="/api/social/approve" class="row" style="margin-top:16px;">
      <input type="hidden" name="t" value="${esc(publishToken)}" />
      <button type="submit" name="karar" value="publish" class="go">Onayla ve Instagram'da paylaş</button>
    </form>
    <form method="POST" action="/api/social/approve" class="row" style="margin-top:8px;">
      <input type="hidden" name="t" value="${esc(rejectToken)}" />
      <button type="submit" name="karar" value="reject" class="no">Reddet</button>
    </form>
    <p style="margin-top:16px;font-size:12px;color:#9ca3af;">Paylaş'a basınca video Meta'ya gönderilir; işlenmesi birkaç dakika sürebilir. Bu sayfa kapandıktan sonra tekrar açılırsa sonucu gösterir.</p>`;
  return page("Bu taslağı onaylıyor musun?", body);
}

async function handlePost(request: Request): Promise<Response> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return invalid();
  }
  const token = String(form.get("t") ?? "").trim();
  const karar = String(form.get("karar") ?? "").trim();
  if (karar !== "publish" && karar !== "reject") return invalid();

  const ctx = await loadContext(token);
  if (ctx.error === "not_configured") {
    return page(
      "Onay yapılandırılmadı",
      `<p class="warn">SOCIAL_APPROVAL_SECRET / CRON_SECRET tanımlı değil.</p>`,
      503,
    );
  }
  if (ctx.error === "invalid") return invalid();
  if (ctx.payload.action !== karar) return invalid();

  const { decideSocialDraft } = await import("@/lib/growth/social-drafts.server");
  let result: Awaited<ReturnType<typeof decideSocialDraft>>;
  try {
    result = await decideSocialDraft(ctx.payload.id, karar);
  } catch (err) {
    return page(
      "Beklenmeyen hata",
      `<p class="warn">${esc(err instanceof Error ? err.message.slice(0, 200) : "Bilinmeyen hata")}</p>`,
      500,
    );
  }

  if (karar === "reject") {
    if (result.ok) {
      return page("Taslak reddedildi", `<p>Hiçbir şey paylaşılmadı. Yarın yeni taslaklar gelecek.</p>`);
    }
    return page("Reddedilemedi", `<p class="warn">${esc(result.note ?? "Bilinmeyen hata")}</p>`, 400);
  }

  if (result.ok) {
    return page(
      "Instagram'da paylaşıldı",
      `<p>Video Instagram Reels olarak yayınlandı.</p>${
        result.mediaId ? `<p class="meta">Medya kimliği: ${esc(result.mediaId)}</p>` : ""
      }${result.note ? `<p class="meta">${esc(result.note)}</p>` : ""}<p><a href="/">aroless.tech</a></p>`,
    );
  }
  if (result.status === "published") {
    return page(
      "Bu gönderi zaten paylaşıldı",
      `<p>${esc(result.note ?? "Tekrar paylaşılmadı.")}</p>`,
    );
  }
  return page("Paylaşılamadı", `<p class="warn">${esc(result.note ?? "Bilinmeyen hata")}</p>`, 400);
}

export const Route = createFileRoute("/api/social/approve")({
  server: {
    handlers: {
      GET: async ({ request }) => handleGet(request),
      POST: async ({ request }) => handlePost(request),
    },
  },
});
