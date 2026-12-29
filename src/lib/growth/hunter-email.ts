/**
 * BÜYÜME MOTORU — MÜŞTERİ AVCISI e-postaları (saf; ağ YOK).
 *
 * İKİ E-POSTA:
 *  1. Sahibe günlük özet: bugün bulunan adaylar, niyet puanları, neden seçildi,
 *     hazır kişiye özel mesaj, otomatik gönderilen e-postalar ve takipler.
 *  2. Adaya giden kişiye özel ilk/takip e-postası: sade, tek kişiden yazılmış
 *     gibi görünen düz metin; çıkış bağlantısı zorunludur.
 */

import {
  HUNTER_SIGNAL_LABEL,
  HUNTER_SOURCE_LABEL,
  plainTextToHtml,
  type HunterMessage,
  type Prospect,
} from "./hunter";

export type HunterDigestItem = {
  prospect: Prospect;
  message: HunterMessage;
  /** Hazır e-posta taslağı (mailto) bağlantısı; otomatik gönderildiyse null. */
  mailtoUrl: string | null;
};

export type HunterDigestInput = {
  day: string;
  baseUrl: string;
  found: number;
  newCount: number;
  emailed: number;
  followups: number;
  ready: number;
  items: HunterDigestItem[];
  followupsSent: { title: string; email: string; url: string }[];
  notes: string[];
  dailyLimit: number;
  outreachEnabled: boolean;
  /** Bugün Aroless'e gelen yeni kayıt sayısı (bilinmiyorsa null). */
  signupsToday?: number | null;
  /** Günlük kayıt hedefi (varsayılan 150). */
  signupTarget?: number;
};

export type HunterEmailContent = { subject: string; html: string; text: string };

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
const GREEN = "#34d399";
const YELLOW = "#ffe14d";

function statusLabel(p: Prospect): { label: string; color: string } {
  if (p.status === "emailed") return { label: "Otomatik e-posta gönderildi", color: GREEN };
  if (p.status === "followup_sent") return { label: "Takip e-postası gönderildi", color: GREEN };
  if (p.contactEmail) return { label: "Gönderime hazır", color: YELLOW };
  return { label: "Hazır mesaj (elle yanıtla)", color: YELLOW };
}

function contactLine(p: Prospect): string {
  if (!p.contactEmail) {
    return `E-posta bulunamadı — ${HUNTER_SOURCE_LABEL[p.source]} üzerinden yanıtla.`;
  }
  const via =
    p.contactSource === "site" && p.contactSite
      ? `herkese açık site (${p.contactSite})`
      : "paylaşımın kendisi";
  return `İletişim: ${p.contactEmail} (${via})`;
}

/**
 * Sahibe günlük özet. Her aday için hazır mesajı ve (varsa) tek tıkla
 * gönderilecek e-posta taslağını taşır. HTML'de tüm kullanıcı metni kaçırılır.
 */
export function buildHunterDigestEmail(input: HunterDigestInput): HunterEmailContent {
  const base = input.baseUrl.trim().replace(/\/+$/, "") || "https://www.aroless.tech";
  const subject = [
    `${input.day} — Müşteri Avcısı:`,
    input.newCount > 0 ? `${input.newCount} yeni aday` : "yeni aday yok",
    input.emailed > 0 ? `${input.emailed} e-posta gönderildi` : null,
    input.followups > 0 ? `${input.followups} takip` : null,
  ]
    .filter(Boolean)
    .join(" ");

  const signupTarget = Math.max(1, Math.round(input.signupTarget ?? 150));
  const signupLine =
    typeof input.signupsToday === "number" && Number.isFinite(input.signupsToday)
      ? `Bugün Aroless'e gelen yeni kayıt: ${Math.max(0, Math.round(input.signupsToday))}/${signupTarget} (gerçek kayıt sayısı; avcının günlük aday hedefi ayrıdır).`
      : `Günlük kayıt hedefi: ${signupTarget} (kayıt sayısı bu koşuda okunamadı).`;
  const intro = input.outreachEnabled
    ? `Her gün senin için yeni müşteri adayı buluyorum. Bugün ${input.found} paylaşım tarandı; ${input.newCount} yeni aday seçildi. ${input.emailed} adaya otomatik kişiye özel e-posta gitti, ${input.ready} aday elle yanıt için hazır.`
    : `Her gün senin için yeni müşteri adayı buluyorum. Bugün ${input.found} paylaşım tarandı; ${input.newCount} yeni aday seçildi. Otomatik gönderim kapalı (HUNTER_OUTREACH=off): ${input.ready} aday elle yanıt için hazır.`;

  const cards = input.items
    .map(({ prospect: p, message, mailtoUrl }) => {
      const status = statusLabel(p);
      const chips = p.signals
        .filter((s) => s !== "old")
        .slice(0, 6)
        .map(
          (s) =>
            `<span style="display:inline-block;margin:0 6px 6px 0;padding:3px 8px;border-radius:999px;border:1px solid rgba(122,162,255,0.3);color:${MUTED};font-size:10px;">${esc(HUNTER_SIGNAL_LABEL[s] ?? s)}</span>`,
        )
        .join("");
      const actions = [
        `<a href="${esc(p.url)}" style="color:${BRAND};font-size:12px;text-decoration:underline;">Paylaşımı aç</a>`,
        mailtoUrl
          ? `<a href="${esc(mailtoUrl)}" style="display:inline-block;margin-left:10px;padding:7px 12px;border-radius:9px;background:${BRAND};color:#0b0f1a;font-size:12px;font-weight:700;text-decoration:none;">E-posta taslağını aç</a>`
          : "",
      ]
        .filter(Boolean)
        .join(" ");
      return `<tr><td style="padding:10px 0 0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CARD};border:1px solid rgba(122,162,255,0.18);border-radius:14px;">
    <tr><td style="padding:16px 18px;">
      <p style="margin:0 0 4px;font-size:11px;color:${MUTED};">
        <span style="display:inline-block;padding:2px 7px;border-radius:7px;background:rgba(122,162,255,0.15);color:${BRAND};font-weight:700;">${esc(String(p.score))}/100</span>
        &nbsp;${esc(HUNTER_SOURCE_LABEL[p.source])} · ${esc(p.community)}${p.author ? ` · @${esc(p.author)}` : ""}
      </p>
      <p style="margin:0 0 6px;font-size:15px;font-weight:800;color:${TEXT};line-height:1.35;">
        <a href="${esc(p.url)}" style="color:${TEXT};text-decoration:none;">${esc(p.title || "(başlıksız)")}</a>
      </p>
      <p style="margin:0 0 8px;font-size:12px;line-height:1.6;color:${MUTED};">${esc(p.snippet)}</p>
      <p style="margin:0 0 8px;">${chips}</p>
      <p style="margin:0 0 2px;font-size:12px;color:${status.color};font-weight:700;">${esc(status.label)}</p>
      <p style="margin:0 0 2px;font-size:12px;color:${MUTED};">${esc(contactLine(p))}</p>
      ${p.note ? `<p style="margin:0 0 2px;font-size:11px;color:${MUTED};">Not: ${esc(p.note)}</p>` : ""}
      <div style="margin-top:12px;padding:12px 14px;background:${BG};border-radius:10px;color:${TEXT};font-size:13px;line-height:1.6;white-space:pre-wrap;">${esc(message.body)}</div>
      <p style="margin:12px 0 0;font-size:12px;">${actions}</p>
    </td></tr>
  </table>
</td></tr>`;
    })
    .join("");

  const followupRows = input.followupsSent
    .map(
      (f) =>
        `<li style="margin:0 0 6px;color:${TEXT};font-size:13px;">${esc(f.title || "(başlıksız)")} — <a href="mailto:${esc(f.email)}" style="color:${BRAND};">${esc(f.email)}</a></li>`,
    )
    .join("");
  const noteList = input.notes
    .map((n) => `<li style="margin:0 0 6px;color:${MUTED};font-size:12px;">${esc(n)}</li>`)
    .join("");

  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${BG};font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:28px 14px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;">
    <tr><td style="padding:0 4px 6px;">
      <div style="font-size:16px;font-weight:300;letter-spacing:0.3em;text-transform:uppercase;color:${TEXT};">Aroless</div>
      <div style="margin-top:4px;font-size:9px;font-weight:600;letter-spacing:0.34em;text-transform:uppercase;color:${BRAND};">Müşteri Avcısı · günlük müşteri raporu</div>
    </td></tr>
    <tr><td style="padding:10px 4px 0;color:${TEXT};font-size:14px;line-height:1.65;">
      <p style="margin:0 0 8px;font-size:18px;font-weight:800;">${esc(subject)}</p>
      <p style="margin:0 0 4px;">${esc(intro)}</p>
      <p style="margin:0 0 4px;font-size:12px;color:${MUTED};">${esc(signupLine)}</p>
      <p style="margin:0 0 4px;font-size:12px;color:${MUTED};">Otomatik e-posta günde en fazla ${esc(String(input.dailyLimit))} adayla sınırlıdır; her aday en fazla bir takip alır ve her e-postada çıkış bağlantısı vardır.</p>
      ${input.items.length === 0 ? `<p style="margin:14px 0 0;padding:14px 16px;background:${CARD};border-radius:12px;color:${MUTED};">Bugün eşiği geçen yeni aday çıkmadı. Kaynaklar çalışıyor; yarın tekrar taranacak.</p>` : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${cards}</table>`}
      ${
        followupRows
          ? `<p style="margin:18px 0 6px;font-size:13px;font-weight:800;color:${TEXT};">Bugün gönderilen takipler</p><ul style="margin:0;padding-left:18px;">${followupRows}</ul>`
          : ""
      }
      ${noteList ? `<p style="margin:18px 0 6px;font-size:13px;font-weight:800;color:${TEXT};">Notlar</p><ul style="margin:0;padding-left:18px;">${noteList}</ul>` : ""}
      <p style="margin:18px 0 0;font-size:11px;line-height:1.7;color:${MUTED};">
        Bu rapor ${esc(base)} yöneticisine gönderildi. Adaylar herkese açık paylaşımlardan bulunur (Etsy Forumu, Shopify Forumu, Wix Forumu, WooCommerce Forumu, web araması, YouTube); puan niyet sinyallerine dayanır ve satın alma garantisi değildir. E-posta yalnız paylaşımda ya da paylaşımda verilen herkese açık sitede yazılı iş iletişim adresine gider.
      </p>
    </td></tr>
  </table>
</td></tr></table></body></html>`;

  const textLines: string[] = [
    subject,
    "",
    intro,
    signupLine,
    `Otomatik e-posta günde en fazla ${input.dailyLimit} adayla sınırlıdır; her aday en fazla bir takip alır.`,
    "",
  ];
  if (input.items.length === 0) {
    textLines.push(
      "Bugün eşiği geçen yeni aday çıkmadı. Kaynaklar çalışıyor; yarın tekrar taranacak.",
    );
  }
  for (const { prospect: p, message } of input.items) {
    textLines.push(
      "--------------------------------------------------",
      `${p.score}/100 · ${HUNTER_SOURCE_LABEL[p.source]} · ${p.community} · ${p.title || "(başlıksız)"}`,
      p.url,
      p.snippet,
      `${statusLabel(p).label} · ${contactLine(p)}`,
      ...(p.note ? [`Not: ${p.note}`] : []),
      "",
      `Konu: ${message.subject}`,
      message.body,
      "",
    );
  }
  if (input.followupsSent.length > 0) {
    textLines.push("Bugün gönderilen takipler:");
    for (const f of input.followupsSent)
      textLines.push(`- ${f.title || "(başlıksız)"} — ${f.email}`);
    textLines.push("");
  }
  if (input.notes.length > 0) {
    textLines.push("Notlar:");
    for (const n of input.notes) textLines.push(`- ${n}`);
    textLines.push("");
  }
  textLines.push(
    `Bu rapor ${base} yöneticisine gönderildi. Adaylar herkese açık paylaşımlardan bulunur; puan niyet sinyallerine dayanır ve satın alma garantisi değildir.`,
  );

  return { subject, html, text: textLines.join("\n") };
}

/** Adaya giden kişiye özel e-posta (düz metin ağırlıklı, sade HTML). */
export function buildProspectEmail(message: HunterMessage): HunterEmailContent {
  const html = `<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
<div style="max-width:560px;margin:0 auto;padding:28px 20px;color:#111827;font-size:15px;line-height:1.65;">
${plainTextToHtml(message.body)}
</div></body></html>`;
  return { subject: message.subject, html, text: message.body };
}

/** Hazır e-posta taslağı için mailto bağlantısı. */
export function buildMailtoUrl(email: string, message: HunterMessage): string {
  const to = String(email ?? "").trim();
  const subject = encodeURIComponent(message.subject);
  const body = encodeURIComponent(message.body);
  return `mailto:${to}?subject=${subject}&body=${body}`;
}
