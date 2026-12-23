/**
 * BÜYÜME MOTORU — video kaynak etiketi ölçümü ve haftalık video karnesi (saf;
 * ağ/DB YOK).
 *
 * MANTIK: Her videonun açıklamasındaki analiz bağlantısı `utm_campaign=<taslak
 * kimliği>` etiketiyle gelir (`videoTrackedUrl`). Ziyaretçi bu etiketli niş
 * sayfasını açınca ziyaret, aynı sayfadaki formu ilk kez doldurunca kayıt
 * ilgili videoya yazılır. Haftada bir (pazartesi) son 7 günün özeti e-posta
 * ile gelir: video başına ziyaret ve kayıt, toplamlar.
 *
 * SINIR: Ziyaret = etiketli sayfanın tarayıcıda açılması; kayıt = formun o
 * e-posta için ilk kez kabul edilmesi. Bunlar tekil kişi ya da Instagram
 * görüntülenme sayısı DEĞİLDİR.
 */

import type { SocialDraft, SocialDraftStatus, SocialLocale } from "./social-post";
import { videoTrackedUrl } from "./social-post";

export const VIDEO_STATS_STATE_KEY = "growth:social:video-stats:v1";
export const VIDEO_REPORT_STATE_KEY = "growth:social:weekly-report:v1";

export type VideoEventKind = "visit" | "lead";

export type VideoStat = {
  visits: number;
  leads: number;
  firstAt: string;
  lastAt: string;
};

export type SocialVideoStats = { drafts: Record<string, VideoStat> };

function nonNegativeInt(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** Bozuk/eksik kaydı güvenle boş istatistiğe çevirir. */
export function parseVideoStats(value: unknown): SocialVideoStats {
  const out: Record<string, VideoStat> = {};
  if (!value || typeof value !== "object") return { drafts: out };
  const raw = (value as Record<string, unknown>)["drafts"];
  if (!raw || typeof raw !== "object") return { drafts: out };
  for (const [id, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!entry || typeof entry !== "object") continue;
    const e = entry as Record<string, unknown>;
    out[id] = {
      visits: nonNegativeInt(e["visits"]),
      leads: nonNegativeInt(e["leads"]),
      firstAt: typeof e["firstAt"] === "string" ? e["firstAt"] : "",
      lastAt: typeof e["lastAt"] === "string" ? e["lastAt"] : "",
    };
  }
  return { drafts: out };
}

/** Bir ziyaret/kayıt olayını ilgili videonun sayacına ekler (saf). */
export function recordVideoEvent(
  stats: SocialVideoStats,
  draftId: string,
  kind: VideoEventKind,
  at: string,
): SocialVideoStats {
  const prev = stats.drafts[draftId] ?? { visits: 0, leads: 0, firstAt: at, lastAt: at };
  const next: VideoStat = {
    visits: prev.visits + (kind === "visit" ? 1 : 0),
    leads: prev.leads + (kind === "lead" ? 1 : 0),
    firstAt: prev.firstAt || at,
    lastAt: at,
  };
  return { drafts: { ...stats.drafts, [draftId]: next } };
}

/** Rapor penceresi: bugün dahil son 7 gün (UTC). */
export function reportWindow(now: number): { from: string; to: string } {
  const to = new Date(now).toISOString().slice(0, 10);
  const from = new Date(now - 6 * 86_400_000).toISOString().slice(0, 10);
  return { from, to };
}

export type VideoReportState = { lastSentFor: string | null; sentAt: string | null };

export function parseVideoReportState(value: unknown): VideoReportState {
  if (!value || typeof value !== "object") return { lastSentFor: null, sentAt: null };
  const v = value as Record<string, unknown>;
  return {
    lastSentFor: typeof v["lastSentFor"] === "string" ? v["lastSentFor"] : null,
    sentAt: typeof v["sentAt"] === "string" ? v["sentAt"] : null,
  };
}

export type VideoReportEntry = {
  draft: SocialDraft;
  visits: number;
  leads: number;
  /** Açıklamadaki kaynak etiketli bağlantı. */
  link: string;
};

export type WeeklyVideoReportContent = {
  subject: string;
  html: string;
  text: string;
  totals: { videos: number; visits: number; leads: number };
};

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const BG = "#0b0f1a";
const CARD = "#111827";
const TEXT = "#e5e7eb";
const MUTED = "#9ca3af";
const BRAND = "#7aa2ff";
const YELLOW = "#ffe14d";

const STATUS_LABEL: Partial<Record<SocialDraftStatus, string>> = {
  manual: "Sana gönderildi (elle paylaşım)",
  pending: "Onay bekliyor",
  published: "Instagram'da paylaşıldı",
};

/** Karneye girecek taslak durumları: video hazır ve paylaşıma açılmış olanlar. */
export const VIDEO_REPORT_STATUSES: readonly SocialDraftStatus[] = [
  "manual",
  "pending",
  "published",
];

export function buildWeeklyVideoReport(opts: {
  from: string;
  to: string;
  entries: VideoReportEntry[];
  baseUrl?: string;
}): WeeklyVideoReportContent {
  const base = (opts.baseUrl ?? "").trim().replace(/\/+$/, "");
  const entries = opts.entries
    .slice()
    .sort((a, b) => {
      if (a.draft.day !== b.draft.day) return a.draft.day < b.draft.day ? -1 : 1;
      const la = a.draft.locale === "tr" ? 0 : 1;
      const lb = b.draft.locale === "tr" ? 0 : 1;
      return la - lb;
    });
  const totals = {
    videos: entries.length,
    visits: entries.reduce((sum, e) => sum + e.visits, 0),
    leads: entries.reduce((sum, e) => sum + e.leads, 0),
  };
  const subject = `Haftalık video karnesi (${opts.from} – ${opts.to}): ${totals.videos} video, ${totals.visits} ziyaret, ${totals.leads} kayıt`;

  const rows = entries
    .map(({ draft, visits, leads, link }) => {
      const flag = draft.locale === "tr" ? "🇹🇷" : "🇬🇧";
      const label = draft.locale === "tr" ? "Türkçe" : "English";
      return `<tr>
  <td style="padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.08);color:${MUTED};font-size:12px;white-space:nowrap;">${esc(draft.day)}</td>
  <td style="padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.08);color:${TEXT};font-size:13px;">
    <strong>${flag} ${esc(draft.nicheName)}</strong> <span style="color:${YELLOW};">${esc(draft.stat)}</span><br />
    <span style="color:${MUTED};font-size:11px;">${esc(label)} · ${esc(draft.id)} · ${esc(STATUS_LABEL[draft.status] ?? draft.status)}</span><br />
    <a href="${esc(link)}" style="color:${BRAND};font-size:11px;word-break:break-all;">${esc(link)}</a>
  </td>
  <td style="padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.08);color:${TEXT};font-size:15px;font-weight:800;text-align:right;">${visits}</td>
  <td style="padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.08);color:${TEXT};font-size:15px;font-weight:800;text-align:right;">${leads}</td>
</tr>`;
    })
    .join("");

  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${BG};font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:28px 14px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;">
    <tr><td style="padding:0 4px 6px;">
      <div style="font-size:16px;font-weight:300;letter-spacing:0.3em;text-transform:uppercase;color:${TEXT};">Aroless</div>
      <div style="margin-top:4px;font-size:9px;font-weight:600;letter-spacing:0.34em;text-transform:uppercase;color:${BRAND};">Haftalık video karnesi</div>
    </td></tr>
    <tr><td style="padding:10px 4px 0;color:${TEXT};font-size:14px;line-height:1.65;">
      <p style="margin:0 0 8px;font-size:18px;font-weight:800;">Haftalık video karnesi</p>
      <p style="margin:0 0 4px;">Son 7 gün: ${esc(opts.from)} – ${esc(opts.to)}.</p>
      <p style="margin:0 0 14px;color:${MUTED};font-size:12px;">Hangi video kaç ziyaret ve kaç e-posta kaydı getirdi? Aşağıdaki tablo, videoların açıklamasındaki kaynak etiketli bağlantının sunucuda saydığı sonuçları gösterir.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CARD};border-radius:14px;padding:6px 10px;">
        <tr>
          <td style="padding:8px;color:${MUTED};font-size:11px;text-transform:uppercase;letter-spacing:0.08em;">Gün</td>
          <td style="padding:8px;color:${MUTED};font-size:11px;text-transform:uppercase;letter-spacing:0.08em;">Video</td>
          <td style="padding:8px;color:${MUTED};font-size:11px;text-transform:uppercase;letter-spacing:0.08em;text-align:right;">Ziyaret</td>
          <td style="padding:8px;color:${MUTED};font-size:11px;text-transform:uppercase;letter-spacing:0.08em;text-align:right;">Kayıt</td>
        </tr>
        ${rows}
        <tr>
          <td colspan="2" style="padding:10px 8px;color:${TEXT};font-size:13px;font-weight:800;">Toplam · ${totals.videos} video</td>
          <td style="padding:10px 8px;color:${YELLOW};font-size:16px;font-weight:800;text-align:right;">${totals.visits}</td>
          <td style="padding:10px 8px;color:${YELLOW};font-size:16px;font-weight:800;text-align:right;">${totals.leads}</td>
        </tr>
      </table>
      <p style="margin:16px 0 0;font-size:11px;line-height:1.7;color:${MUTED};">
        Ziyaret: etiketli niş sayfasının tarayıcıda açılması. Kayıt: aynı sayfadaki formun o e-posta için ilk kez kabul edilmesi. Bu sayılar tekil kişi ya da Instagram görüntülenme sayısı değildir; sunucudaki açılma ve form kaydına dayanır.${base ? ` Site: ${esc(base)}` : ""}
      </p>
    </td></tr>
  </table>
</td></tr></table></body></html>`;

  const text = [
    subject,
    "",
    `Son 7 gün: ${opts.from} – ${opts.to}`,
    "",
    ...entries.flatMap(({ draft, visits, leads, link }) => [
      `${draft.day} · ${draft.locale === "tr" ? "Türkçe" : "English"} · ${draft.nicheName} ${draft.stat} · ${STATUS_LABEL[draft.status] ?? draft.status}`,
      `  Ziyaret: ${visits} · Kayıt: ${leads}`,
      `  ${link}`,
    ]),
    "",
    `Toplam: ${totals.videos} video, ${totals.visits} ziyaret, ${totals.leads} kayıt.`,
    "Ziyaret = etiketli niş sayfasının açılması; kayıt = formun o e-posta için ilk kez kabul edilmesi.",
  ].join("\n");

  return { subject, html, text, totals };
}

/** Rapor girişini kuyruktaki taslaktan ve sayaçlardan üretir. */
export function buildVideoReportEntries(
  drafts: readonly SocialDraft[],
  stats: SocialVideoStats,
  opts: { from: string; to: string; baseUrl: string },
): VideoReportEntry[] {
  return drafts
    .filter(
      (d) =>
        d.day >= opts.from &&
        d.day <= opts.to &&
        VIDEO_REPORT_STATUSES.includes(d.status),
    )
    .map((draft) => ({
      draft,
      visits: stats.drafts[draft.id]?.visits ?? 0,
      leads: stats.drafts[draft.id]?.leads ?? 0,
      link: videoTrackedUrl(opts.baseUrl, draft.slug, draft.day, draft.locale as SocialLocale),
    }));
}
