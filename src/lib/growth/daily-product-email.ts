/**
 * BÜYÜME MOTORU — günün yükselen ve kârlı ürünü e-postası (saf; ağ YOK).
 *
 * Talep yüzdesi ÖLÇÜLMÜŞ veridir (Google Trends / Wikipedia görüntülenme);
 * fiyat bandı, marj ve kazanan puanı radar TAHMİNİDİR ve öyle etiketlenir.
 */

import { countryLabel } from "./niche-page";
import {
  dailyProductAnalysisUrl,
  formatDelta,
  type DailyProductCandidate,
} from "./daily-product";

export type DailyProductEmailContent = { subject: string; html: string; text: string };

export type DailyProductEmailInput = {
  day: string;
  product: DailyProductCandidate;
  baseUrl: string;
  /** Bu ürün dahil bugüne kadar gönderilen farklı ürün sayısı. */
  sentCount: number;
};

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

function money(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return `$${rounded}`;
}

export function buildDailyProductEmail(input: DailyProductEmailInput): DailyProductEmailContent {
  const p = input.product;
  const base = input.baseUrl.trim().replace(/\/+$/, "") || "https://www.aroless.tech";
  const stat = formatDelta(p.momentumPct);
  const margin = Math.round(p.marginPct);
  const priceBand = `${money(p.priceMinUsd)}–${money(p.priceMaxUsd)}`;
  const analysisUrl = dailyProductAnalysisUrl(base, p);
  const calcUrl = `${base}/tools/profit-calculator`;
  const subject = `Bugünün yükselen ve kârlı ürünü: ${p.displayName} (${input.day})`;
  const intro =
    "Her sabah yükselen ve kârlı ürünlerden birini seçip sana gönderiyorum. Bugünün ürünü aşağıda. Bu ürün daha önce gönderilmedi ve bir daha gönderilmeyecek.";

  const rows: { label: string; value: string }[] = [
    { label: "30 GÜNLÜK TALEP (ÖLÇÜLMÜŞ)", value: stat },
    { label: "FİYAT BANDI (TAHMİNİ)", value: priceBand },
    { label: "TAHMİNİ MARJ", value: `%${margin}` },
    { label: "KAZANAN PUANI (TAHMİNİ)", value: `${Math.round(p.winnerScore)}/100` },
    ...(p.platform ? [{ label: "ÖNERİLEN KANAL", value: p.platform }] : []),
  ];

  const metaLine = [
    p.niche ? `Niş: ${p.niche}` : null,
    p.category ? `Kategori: ${p.category}` : null,
    p.country ? `Ülke: ${countryLabel(p.country)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${BG};font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:28px 14px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
    <tr><td style="padding:0 4px 6px;">
      <div style="font-size:16px;font-weight:300;letter-spacing:0.3em;text-transform:uppercase;color:${TEXT};">Aroless</div>
      <div style="margin-top:4px;font-size:9px;font-weight:600;letter-spacing:0.34em;text-transform:uppercase;color:${BRAND};">Günün yükselen ve kârlı ürünü</div>
    </td></tr>
    <tr><td style="padding:10px 4px 0;color:${TEXT};font-size:14px;line-height:1.65;">
      <p style="margin:0 0 8px;font-size:18px;font-weight:800;">${esc(subject)}</p>
      <p style="margin:0;">${esc(intro)}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;background:${BG};border:1px solid rgba(122,162,255,0.22);border-radius:16px;">
        <tr><td style="padding:18px 20px;">
          <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.14em;color:${BRAND};">${esc(p.country ? countryLabel(p.country) : "RADAR")} · ${esc(input.day)}</p>
          <p style="margin:0;font-size:17px;font-weight:800;color:${TEXT};">${esc(p.displayName)} <span style="color:${YELLOW};">${esc(stat)}</span></p>
          ${p.title && p.title !== p.displayName ? `<p style="margin:4px 0 0;font-size:12px;color:${MUTED};">${esc(p.title)}</p>` : ""}
          ${metaLine ? `<p style="margin:6px 0 0;font-size:12px;color:${MUTED};">${esc(metaLine)}</p>` : ""}
          <p style="margin:6px 0 0;font-size:12px;color:${MUTED};">Arama sinyali: “${esc(p.keyword)}” · ${esc(p.sourceLabel)} · son ölçüm ${esc(p.day)}</p>
          <div style="margin-top:14px;padding:12px 14px;background:${CARD};border-radius:12px;">
            ${rows
              .map(
                (r, i) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;${i < rows.length - 1 ? "border-bottom:1px solid rgba(255,255,255,0.08);" : ""}">
              <span style="font-size:11px;font-weight:600;letter-spacing:0.08em;color:${MUTED};">${esc(r.label)}</span>
              <span style="font-size:15px;font-weight:800;color:${TEXT};">${esc(r.value)}</span>
            </div>`,
              )
              .join("")}
          </div>
          ${
            p.reason
              ? `<p style="margin:14px 0 0;font-size:12px;font-weight:700;color:${TEXT};">Neden şimdi?</p>
          <div style="margin-top:6px;padding:12px 14px;background:${CARD};border-radius:12px;color:${TEXT};font-size:13px;line-height:1.6;white-space:pre-wrap;">${esc(p.reason)}</div>`
              : ""
          }
          <p style="margin:16px 0 0;">
            <a href="${esc(analysisUrl)}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:${BRAND};color:#0b0f1a;font-weight:800;font-size:14px;text-decoration:none;">Tam analizi gör</a>
            &nbsp;
            <a href="${esc(calcUrl)}" style="display:inline-block;padding:12px 16px;border-radius:12px;border:1px solid rgba(255,255,255,0.18);color:${MUTED};font-weight:600;font-size:13px;text-decoration:none;">Kârını ücretsiz hesapla</a>
          </p>
        </td></tr>
      </table>
      <p style="margin:18px 0 0;font-size:11px;line-height:1.7;color:${MUTED};">
        Bu e-posta ${esc(base)} yöneticisine gönderildi. Talep verisi ölçülmüştür (${esc(p.sourceLabel)}); fiyat bandı, marj ve kazanan puanı radar tahminidir. Şimdiye kadar ${input.sentCount} farklı ürün gönderildi; her ürün en fazla bir kez gönderilir.
      </p>
    </td></tr>
  </table>
</td></tr></table></body></html>`;

  const text = [
    subject,
    "",
    intro,
    "",
    `Ürün: ${p.displayName}${p.title && p.title !== p.displayName ? ` (${p.title})` : ""}`,
    metaLine,
    `Arama sinyali: "${p.keyword}" · ${p.sourceLabel} · son ölçüm ${p.day}`,
    `30 günlük talep (ölçülmüş): ${stat}`,
    `Fiyat bandı (radar tahmini): ${priceBand}`,
    `Tahmini marj: %${margin}`,
    `Kazanan puanı (tahmini): ${Math.round(p.winnerScore)}/100`,
    ...(p.platform ? [`Önerilen kanal: ${p.platform}`] : []),
    ...(p.reason ? ["", "Neden şimdi?", p.reason] : []),
    "",
    `Tam analiz: ${analysisUrl}`,
    `Kâr hesaplayıcı: ${calcUrl}`,
    "",
    `Talep verisi ölçülmüştür (${p.sourceLabel}); fiyat bandı, marj ve kazanan puanı radar tahminidir. Şimdiye kadar ${input.sentCount} farklı ürün gönderildi; her ürün en fazla bir kez gönderilir.`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  return { subject, html, text };
}
