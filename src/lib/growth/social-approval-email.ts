/**
 * BÜYÜME MOTORU — Instagram taslak e-postaları (saf; ağ YOK).
 *
 * İKİ TÜR:
 *  - Onay e-postası (`buildSocialApprovalEmail`): Instagram bağlıyken gider.
 *    İki taslağı (TR + EN) gösterir: video önizleme bağlantısı, açıklama ve
 *    iki düğme. Düğmeler doğrudan paylaşmaz; imzalı onay sayfasını açar.
 *  - Elle paylaşım e-postası (`buildSocialManualEmail`): Instagram bağlı
 *    değilken gider. Videoyu indirme bağlantısını ve hazır açıklamayı verir;
 *    videoyu sen indirip paylaşırsın.
 */

import type { SocialDraft } from "./social-post";

export type ApprovalEmailItem = {
  draft: SocialDraft;
  publishUrl: string;
  rejectUrl: string;
};

export type ApprovalEmailContent = { subject: string; html: string; text: string };

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const BRAND = "#7aa2ff";
const BG = "#0b0f1a";
const CARD = "#111827";
const TEXT = "#e5e7eb";
const MUTED = "#9ca3af";
const YELLOW = "#ffe14d";

function draftHtml(item: ApprovalEmailItem): string {
  const d = item.draft;
  const badge = d.locale === "tr" ? "TÜRKÇE" : "ENGLISH";
  const flag = d.locale === "tr" ? "🇹🇷" : "🇬🇧";
  const thumb = d.thumbnailUrl
    ? `<a href="${esc(d.videoUrl ?? "#")}" style="display:block;margin-top:12px;"><img src="${esc(d.thumbnailUrl)}" alt="Video önizleme" width="280" style="display:block;width:280px;max-width:100%;border-radius:12px;border:1px solid rgba(255,255,255,0.12);" /></a>`
    : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;background:${BG};border:1px solid rgba(122,162,255,0.22);border-radius:16px;">
  <tr><td style="padding:18px 20px;">
    <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.14em;color:${BRAND};">${flag} ${badge} · ${esc(d.id)}</p>
    <p style="margin:0;font-size:17px;font-weight:800;color:${TEXT};">${esc(d.displayName)} <span style="color:${YELLOW};">${esc(d.stat)}</span></p>
    <p style="margin:6px 0 0;font-size:12px;color:${MUTED};">Kanca: ${esc(d.hook)}</p>
    ${thumb}
    <div style="margin-top:12px;padding:12px 14px;background:${CARD};border-radius:12px;color:${TEXT};font-size:13px;line-height:1.6;white-space:pre-wrap;">${esc(d.caption)}</div>
    <p style="margin:14px 0 0;">
      <a href="${esc(item.publishUrl)}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:${BRAND};color:#0b0f1a;font-weight:800;font-size:14px;text-decoration:none;">Onayla ve Instagram'da paylaş</a>
      &nbsp;
      <a href="${esc(item.rejectUrl)}" style="display:inline-block;padding:12px 16px;border-radius:12px;border:1px solid rgba(255,255,255,0.18);color:${MUTED};font-weight:600;font-size:13px;text-decoration:none;">Reddet</a>
    </p>
    <p style="margin:10px 0 0;font-size:11px;color:${MUTED};">
      <a href="${esc(d.videoUrl ?? "#")}" style="color:${BRAND};text-decoration:underline;">Videoyu aç (MP4)</a>
      · Bağlantı 7 gün geçerli · Video servisi dosyayı 7 gün saklar.
    </p>
  </td></tr>
</table>`;
}

export function buildSocialApprovalEmail(opts: {
  day: string;
  items: ApprovalEmailItem[];
  baseUrl: string;
}): ApprovalEmailContent {
  const base = opts.baseUrl.trim().replace(/\/+$/, "");
  const subject = `Instagram taslakların hazır — ${opts.day} (TR + EN)`;
  const intro =
    "Bugünün Instagram Reels taslakları aşağıda. Düğme seni onay sayfasına götürür; orada da onaylarsan video Instagram'da paylaşılır. Reddedersen hiçbir şey paylaşılmaz, ertesi gün yeni taslak gelir.";

  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${BG};font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:28px 14px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
    <tr><td style="padding:0 4px 6px;">
      <div style="font-size:16px;font-weight:300;letter-spacing:0.3em;text-transform:uppercase;color:${TEXT};">Aroless</div>
      <div style="margin-top:4px;font-size:9px;font-weight:600;letter-spacing:0.34em;text-transform:uppercase;color:${BRAND};">Instagram Reels · günlük onay</div>
    </td></tr>
    <tr><td style="padding:10px 4px 0;color:${TEXT};font-size:14px;line-height:1.65;">
      <p style="margin:0 0 8px;font-size:18px;font-weight:800;">${esc(subject)}</p>
      <p style="margin:0;">${esc(intro)}</p>
      ${opts.items.map((item) => draftHtml(item)).join("")}
      <p style="margin:18px 0 0;font-size:11px;line-height:1.7;color:${MUTED};">
        Bu e-posta yalnız onay için ${esc(base)} yöneticisine gönderildi. Taslaklar ölçülmüş talep verisinden üretilir; uydurma rakam yazılmaz.
      </p>
    </td></tr>
  </table>
</td></tr></table></body></html>`;

  const text = [
    subject,
    "",
    intro,
    ...opts.items.flatMap((item) => [
      "",
      `--- ${item.draft.locale === "tr" ? "TÜRKÇE" : "ENGLISH"} · ${item.draft.id} ---`,
      `${item.draft.displayName} ${item.draft.stat}`,
      `Kanca: ${item.draft.hook}`,
      "",
      item.draft.caption,
      "",
      `Video: ${item.draft.videoUrl ?? "-"}`,
      `Onayla ve paylaş: ${item.publishUrl}`,
      `Reddet: ${item.rejectUrl}`,
    ]),
  ].join("\n");

  return { subject, html, text };
}

/* ------------------------------------------- Elle paylaşım e-postası */

function manualDraftHtml(draft: SocialDraft): string {
  const badge = draft.locale === "tr" ? "TÜRKÇE" : "ENGLISH";
  const flag = draft.locale === "tr" ? "🇹🇷" : "🇬🇧";
  const thumb = draft.thumbnailUrl
    ? `<img src="${esc(draft.thumbnailUrl)}" alt="Video önizleme" width="280" style="display:block;width:280px;max-width:100%;border-radius:12px;border:1px solid rgba(255,255,255,0.12);margin-top:12px;" />`
    : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;background:${BG};border:1px solid rgba(122,162,255,0.22);border-radius:16px;">
  <tr><td style="padding:18px 20px;">
    <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.14em;color:${BRAND};">${flag} ${badge} · ${esc(draft.id)}</p>
    <p style="margin:0;font-size:17px;font-weight:800;color:${TEXT};">${esc(draft.displayName)} <span style="color:${YELLOW};">${esc(draft.stat)}</span></p>
    <p style="margin:6px 0 0;font-size:12px;color:${MUTED};">Kanca: ${esc(draft.hook)}</p>
    ${thumb}
    <p style="margin:14px 0 0;">
      <a href="${esc(draft.videoUrl ?? "#")}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:${BRAND};color:#0b0f1a;font-weight:800;font-size:14px;text-decoration:none;">Videoyu indir (MP4)</a>
    </p>
    <p style="margin:12px 0 0;font-size:12px;font-weight:700;color:${TEXT};">Açıklama (kopyala-yapıştır):</p>
    <div style="margin-top:6px;padding:12px 14px;background:${CARD};border-radius:12px;color:${TEXT};font-size:13px;line-height:1.6;white-space:pre-wrap;">${esc(draft.caption)}</div>
    <p style="margin:10px 0 0;font-size:11px;color:${MUTED};">
      <a href="${esc(draft.videoUrl ?? "#")}" style="color:${BRAND};text-decoration:underline;">Videoyu aç (MP4)</a>
      · Bağlantı 7 gün geçerli · Video servisi dosyayı 7 gün saklar.
    </p>
  </td></tr>
</table>`;
}

export function buildSocialManualEmail(opts: {
  day: string;
  drafts: SocialDraft[];
  baseUrl: string;
}): ApprovalEmailContent {
  const base = opts.baseUrl.trim().replace(/\/+$/, "");
  const subject = `Videoların hazır — ${opts.day} (TR + EN) · indir ve paylaş`;
  const intro =
    "Instagram bağlı değil, bu yüzden videoları sana gönderiyorum. Aşağıdaki videoları indir, Instagram'da Reels olarak yükle ve hazır açıklamayı kopyala-yapıştır. Videoları yüklerken dikey (9:16) olarak paylaş.";

  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${BG};font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:28px 14px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
    <tr><td style="padding:0 4px 6px;">
      <div style="font-size:16px;font-weight:300;letter-spacing:0.3em;text-transform:uppercase;color:${TEXT};">Aroless</div>
      <div style="margin-top:4px;font-size:9px;font-weight:600;letter-spacing:0.34em;text-transform:uppercase;color:${BRAND};">Instagram Reels · günlük videolar</div>
    </td></tr>
    <tr><td style="padding:10px 4px 0;color:${TEXT};font-size:14px;line-height:1.65;">
      <p style="margin:0 0 8px;font-size:18px;font-weight:800;">${esc(subject)}</p>
      <p style="margin:0;">${esc(intro)}</p>
      ${opts.drafts.map((draft) => manualDraftHtml(draft)).join("")}
      <p style="margin:18px 0 0;font-size:11px;line-height:1.7;color:${MUTED};">
        Bu e-posta yalnız sana ${esc(base)} yöneticisine gönderildi. Videolar ölçülmüş talep verisinden üretilir; uydurma rakam yazılmaz.
      </p>
    </td></tr>
  </table>
</td></tr></table></body></html>`;

  const text = [
    subject,
    "",
    intro,
    ...opts.drafts.flatMap((draft) => [
      "",
      `--- ${draft.locale === "tr" ? "TÜRKÇE" : "ENGLISH"} · ${draft.id} ---`,
      `${draft.displayName} ${draft.stat}`,
      `Kanca: ${draft.hook}`,
      `Video: ${draft.videoUrl ?? "-"}`,
      "",
      "Açıklama:",
      draft.caption,
    ]),
  ].join("\n");

  return { subject, html, text };
}
