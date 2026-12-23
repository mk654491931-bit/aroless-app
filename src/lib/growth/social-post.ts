/**
 * BÜYÜME MOTORU — günlük Instagram Reels taslakları (saf; ağ/DB YOK).
 *
 * MANTIK: Günde 2 taslak üretilir: biri Türkçe, biri İngilizce. İkisi de o gün
 * ölçülmüş talep verisi en yüksek nişi anlatır. Rakamlar yalnız ÖLÇÜLMÜŞ
 * satırlardan gelir (`google-trends` / `wikipedia-views`); tahmini satırlar
 * taslağa hiç girmez. Metinler hemen paylaşılmaz. İki teslim yolu vardır:
 *  - Instagram bağlıysa: onay e-postası gider, sen onaylayınca Instagram'a
 *    gönderilir (`pending`).
 *  - Instagram bağlı değilse: e-posta videoyu ve açıklamayı sana verir; sen
 *    indirip elle paylaşırsın (`manual`).
 *
 * GÜVENLİK: Onay bağlantıları HMAC imzalıdır (id + karar + son kullanma).
 * İmza olmadan kimse taslak paylaşamaz veya reddedemez.
 */

import type { GrowthNiche } from "./niches";
import { GROWTH_NICHES, nichePath } from "./niches";
import { buildNichePageData, type NicheRadarRow } from "./niche-page";

export const SOCIAL_STATE_KEY = "growth:social:queue:v1";
export const SOCIAL_LOCALES = ["tr", "en"] as const;
export type SocialLocale = (typeof SOCIAL_LOCALES)[number];
export type SocialAction = "publish" | "reject";
export const SOCIAL_ACTIONS: SocialAction[] = ["publish", "reject"];

/** Onay bağlantısının geçerlilik süresi. */
export const SOCIAL_APPROVAL_TTL_MS = 7 * 86_400_000;

/** Kuyrukta tutulan en fazla taslak sayısı (eski kayıtlar budanır). */
export const SOCIAL_KEEP_DRAFTS = 40;

export type SocialDraftStatus =
  | "rendering"
  | "pending"
  /** Video hazır ve e-posta ile sana gönderildi; elle paylaşacaksın. */
  | "manual"
  | "published"
  | "rejected"
  | "failed";

export type SocialDraft = {
  /** `${day}-${locale}` — gün ve dil başına tek taslak. */
  id: string;
  /** YYYY-MM-DD (UTC). */
  day: string;
  locale: SocialLocale;
  slug: string;
  nicheName: string;
  keyword: string;
  momentumPct: number;
  sourceLabel: string;
  /** Video 1. sahne: kancalı büyük başlık. */
  hook: string;
  /** Video 2. sahne: ölçülmüş yüzde değişim. */
  stat: string;
  /** Video 3. sahne: ürün/niş adı. */
  displayName: string;
  /** Video 4. sahne: arama terimi + kaynak satırı (satır sonu ile). */
  evidence: string;
  /** Video 5. sahne: çağrı + adres (satır sonu ile). */
  ctaBlock: string;
  /** Instagram açıklaması (başlıktan hashtag'lere kadar tam metin). */
  caption: string;
  hashtags: string[];
  /** JSON2Video'nun ürettiği herkese açık MP4 adresi. */
  videoUrl: string | null;
  thumbnailUrl: string | null;
  renderProjectId: string | null;
  status: SocialDraftStatus;
  createdAt: string;
  decidedAt: string | null;
  publishedAt: string | null;
  instagramMediaId: string | null;
  /** Onay e-postası gönderildiyse zamanı; ikinci kez gönderilmez. */
  approvalEmailSentAt: string | null;
  note: string | null;
};

export type SocialQueue = { drafts: SocialDraft[] };

export type BestMeasuredNiche = {
  niche: GrowthNiche;
  latestDay: string;
  momentumPct: number;
  winnerScore: number;
  keyword: string;
  sourceLabel: string;
  /** İngilizce kaynak adı (Wikipedia görüntülenme → Wikipedia views). */
  sourceLabelEn: string;
};

/**
 * Video kaynak etiketi: taslak kimliği `YYYY-MM-DD-tr|en` biçimindedir.
 * Açıklamadaki analiz bağlantısı bu etiketle `utm_campaign` olarak işaretlenir;
 * haftalık karne ziyaret ve kayıtları bu etikete göre sayar.
 */
export const VIDEO_TAG_RE = /^\d{4}-\d{2}-\d{2}-(tr|en)$/;

export function isVideoDraftId(value: unknown): value is string {
  return typeof value === "string" && VIDEO_TAG_RE.test(value);
}

/** Kaynak etiketli niş sayfası adresi (açıklamadaki bağlantı). */
export function videoTrackedUrl(
  baseUrl: string,
  slug: string,
  day: string,
  locale: SocialLocale,
): string {
  const params = new URLSearchParams({
    utm_source: "instagram",
    utm_medium: "reels",
    utm_campaign: `${day}-${locale}`,
    utm_content: locale,
  });
  return `${cleanBase(baseUrl)}${nichePath(slug)}?${params.toString()}`;
}

/** E-posta alıcısı: SOCIAL_APPROVAL_EMAIL → LEADS_NOTIFICATION_EMAIL → destek@aroless.tech. */
export function socialEmailRecipient(
  env: Record<string, string | undefined> = process.env,
): string {
  return String(
    env["SOCIAL_APPROVAL_EMAIL"] || env["LEADS_NOTIFICATION_EMAIL"] || "destek@aroless.tech",
  ).trim();
}

export function formatDelta(pct: number): string {
  const rounded = Math.round(pct * 10) / 10;
  const abs = String(Math.abs(rounded));
  const sign = rounded > 0 ? "+" : rounded < 0 ? "-" : "";
  return `${sign}${abs}%`;
}

function cleanBase(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, "") || "https://aroless.tech";
}

function baseHost(baseUrl: string): string {
  return cleanBase(baseUrl).replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

/**
 * Ölçülmüş verisi olan nişler arasından en yüksek 30 günlük talebe sahip
 * olanı seçer. Eşitlikte kazanan puanı, sonra daha yeni ölçüm günü kazanır.
 * Ölçülmüş satır yoksa null döner; tahminle taslak üretilmez.
 */
export function pickBestMeasuredNiche(rows: NicheRadarRow[]): BestMeasuredNiche | null {
  let best: BestMeasuredNiche | null = null;
  for (const niche of GROWTH_NICHES) {
    const data = buildNichePageData(niche, rows);
    for (const snap of data.snapshots) {
      const candidate: BestMeasuredNiche = {
        niche,
        latestDay: snap.latestDay,
        momentumPct: snap.momentumPct,
        winnerScore: snap.winnerScore,
        keyword: snap.keyword || niche.searchTerm,
        sourceLabel: snap.sourceLabel,
        sourceLabelEn: snap.sourceLabel.toLowerCase().includes("wikipedia")
          ? "Wikipedia views"
          : "Google Trends",
      };
      if (isBetter(candidate, best)) best = candidate;
    }
  }
  return best;
}

function isBetter(a: BestMeasuredNiche, b: BestMeasuredNiche | null): boolean {
  if (!b) return true;
  if (a.momentumPct !== b.momentumPct) return a.momentumPct > b.momentumPct;
  if (a.winnerScore !== b.winnerScore) return a.winnerScore > b.winnerScore;
  return a.latestDay > b.latestDay;
}

const HASHTAGS: Record<SocialLocale, string[]> = {
  tr: ["eticaret", "uruntespiti", "dropshipping", "kazananurun", "trendurun", "aroless"],
  en: ["ecommerce", "productresearch", "dropshipping", "winningproducts", "tiktokshop", "aroless"],
};

export function buildSocialDraft(
  best: BestMeasuredNiche,
  locale: SocialLocale,
  day: string,
  baseUrl: string,
  now = Date.now(),
): SocialDraft {
  const base = cleanBase(baseUrl);
  const url = videoTrackedUrl(base, best.niche.slug, day, locale);
  const stat = formatDelta(best.momentumPct);
  const up = best.momentumPct >= 0;
  const hashtags = HASHTAGS[locale];
  const host = baseHost(base);

  const tr = locale === "tr";
  const displayName = tr ? best.niche.name : best.niche.productTitle;
  const nicheName = best.niche.name;
  const source = tr ? best.sourceLabel : best.sourceLabelEn;
  const dayWord = tr ? "gün" : "days";

  const hook = tr
    ? up
      ? `TALEP 30 GÜNDE ${stat} YÜKSELDİ`
      : `TALEP 30 GÜNDE ${stat} DÜŞTÜ`
    : up
      ? `DEMAND JUMPED ${stat} IN 30 DAYS`
      : `DEMAND DROPPED ${stat} IN 30 DAYS`;

  const cta = tr ? "ÖLÇÜLMÜŞ ANALİZİ GÖR" : "SEE THE MEASURED DATA";

  const evidence = tr
    ? `“${best.keyword}”\n${source} · son ölçüm ${best.latestDay}`
    : `“${best.keyword}”\n${source} · latest ${best.latestDay}`;

  const caption = tr
    ? [
        `🚀 ${nicheName} talebi 30 günde ${stat} değişti (${source}, son ölçüm ${best.latestDay}).`,
        "",
        "Yükselen her ürün kâr getirmez. Bu nişin fiyat bandı ve tahmini marjı da sayfada; talep verisi ise gerçek arama verisinden ölçülür.",
        "",
        `👉 Ölçülmüş analizi gör: ${url}`,
        `💡 Kârını ücretsiz hesapla: ${base}/tools/profit-calculator`,
        "",
        hashtags.map((h) => `#${h}`).join(" "),
      ].join("\n")
    : [
        `🚀 Demand for ${displayName} moved ${stat} in 30 ${dayWord} (${source}, latest ${best.latestDay}).`,
        "",
        "Not every rising product makes money. The price band and estimated margin are on the page too; the demand data is measured from real search data.",
        "",
        `👉 See the measured analysis: ${url}`,
        `💡 Check your margin for free: ${base}/tools/profit-calculator`,
        "",
        hashtags.map((h) => `#${h}`).join(" "),
      ].join("\n");

  return {
    id: `${day}-${locale}`,
    day,
    locale,
    slug: best.niche.slug,
    nicheName,
    keyword: best.keyword,
    momentumPct: best.momentumPct,
    sourceLabel: source,
    hook,
    stat,
    displayName,
    evidence,
    ctaBlock: `${cta}\n${host}`,
    caption: caption.slice(0, 2200),
    hashtags,
    videoUrl: null,
    thumbnailUrl: null,
    renderProjectId: null,
    status: "rendering",
    createdAt: new Date(now).toISOString(),
    decidedAt: null,
    publishedAt: null,
    instagramMediaId: null,
    approvalEmailSentAt: null,
    note: null,
  };
}

/** Bugün için TR + EN taslakları üretir; ölçülmüş veri yoksa boş liste. */
export function buildSocialDrafts(
  rows: NicheRadarRow[],
  day: string,
  baseUrl: string,
  now = Date.now(),
): SocialDraft[] {
  const best = pickBestMeasuredNiche(rows);
  if (!best) return [];
  return SOCIAL_LOCALES.map((locale) => buildSocialDraft(best, locale, day, baseUrl, now));
}

/* ------------------------------------------------------- Video JSON (JSON2Video) */

const COLOR_BG = "#0B0F1A";
const COLOR_CARD = "#111827";
const COLOR_ACCENT = "#7AA2FF";
const COLOR_YELLOW = "#FFE14D";
const COLOR_TEXT = "#F8FAFC";

/** JSON2Video metni HTML olarak okur; kullanıcı/veri metnini kaçır. */
export function escapeMovieText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function textElement(opts: {
  text: string;
  style: string;
  fontFamily: "Anton" | "Roboto";
  fontSize: string;
  fontWeight?: string;
  color: string;
  shadow?: string;
}): Record<string, unknown> {
  return {
    type: "text",
    style: opts.style,
    text: escapeMovieText(opts.text),
    duration: -2,
    settings: {
      "font-family": opts.fontFamily,
      "font-size": opts.fontSize,
      ...(opts.fontWeight ? { "font-weight": opts.fontWeight } : {}),
      color: opts.color,
      "text-align": "center",
      "line-height": "1.08",
      "margin": "0px",
      ...(opts.shadow ? { "text-shadow": opts.shadow } : {}),
    },
  };
}

/**
 * Taslağın dikey Reels videosunu (1080×1920, ~17 sn) tarif eden JSON.
 * 5 sahne: kanca → ölçülmüş yüzde → ürün/niş adı → kanıt → çağrı.
 * Renkler ve animasyonlar dikkat çeksin diye yüksek kontrastlı seçildi.
 */
export function buildMovieJson(draft: SocialDraft): Record<string, unknown> {
  return {
    resolution: "instagram-story",
    quality: "high",
    cache: false,
    "client-data": { draft: draft.id, locale: draft.locale },
    scenes: [
      {
        "background-color": COLOR_BG,
        duration: 3.2,
        elements: [
          textElement({
            text: draft.hook,
            style: "005",
            fontFamily: "Anton",
            fontSize: "11vw",
            color: COLOR_YELLOW,
            shadow: "0 10px 34px rgba(0,0,0,0.55)",
          }),
        ],
      },
      {
        "background-color": COLOR_ACCENT,
        duration: 3.2,
        transition: { style: "slideup", duration: 0.4 },
        elements: [
          textElement({
            text: draft.stat,
            style: "012",
            fontFamily: "Anton",
            fontSize: "26vw",
            color: COLOR_BG,
          }),
        ],
      },
      {
        "background-color": COLOR_CARD,
        duration: 3.5,
        transition: { style: "circleopen", duration: 0.5 },
        elements: [
          textElement({
            text: draft.displayName,
            style: "005",
            fontFamily: "Anton",
            fontSize: "10vw",
            color: COLOR_TEXT,
            shadow: "0 10px 30px rgba(0,0,0,0.6)",
          }),
        ],
      },
      {
        "background-color": COLOR_BG,
        duration: 3.5,
        transition: { style: "slideleft", duration: 0.4 },
        elements: [
          textElement({
            text: draft.evidence,
            style: "003",
            fontFamily: "Roboto",
            fontSize: "4.6vw",
            fontWeight: "700",
            color: COLOR_TEXT,
          }),
        ],
      },
      {
        "background-color": COLOR_YELLOW,
        duration: 3.2,
        transition: { style: "fade", duration: 0.4 },
        elements: [
          textElement({
            text: draft.ctaBlock,
            style: "012",
            fontFamily: "Roboto",
            fontSize: "5.2vw",
            fontWeight: "900",
            color: COLOR_BG,
          }),
        ],
      },
    ],
  };
}

/* --------------------------------------------------------------- Kuyruk */

function isDraft(value: unknown): value is SocialDraft {
  if (!value || typeof value !== "object") return false;
  const d = value as Record<string, unknown>;
  return (
    typeof d["id"] === "string" &&
    typeof d["day"] === "string" &&
    (d["locale"] === "tr" || d["locale"] === "en") &&
    typeof d["slug"] === "string" &&
    typeof d["caption"] === "string" &&
    typeof d["status"] === "string" &&
    ["rendering", "pending", "manual", "published", "rejected", "failed"].includes(
      d["status"] as string,
    )
  );
}

export function parseSocialQueue(value: unknown): SocialQueue {
  if (!value || typeof value !== "object") return { drafts: [] };
  const raw = (value as Record<string, unknown>)["drafts"];
  if (!Array.isArray(raw)) return { drafts: [] };
  return { drafts: raw.filter(isDraft).map((d) => ({ ...d })) };
}

/** Yeni taslağı ekler (aynı id varsa değiştirmez) ve eski kayıtları budar. */
export function addSocialDraft(queue: SocialQueue, draft: SocialDraft): SocialQueue {
  const existing = queue.drafts.some((d) => d.id === draft.id);
  const drafts = existing ? queue.drafts : [...queue.drafts, draft];
  const trimmed = drafts
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0))
    .slice(-SOCIAL_KEEP_DRAFTS);
  return { drafts: trimmed };
}

/** Id'ye göre taslağı günceller; bulunamazsa kuyruk aynen döner. */
export function updateSocialDraft(
  queue: SocialQueue,
  id: string,
  patch: Partial<SocialDraft>,
): SocialQueue {
  return {
    drafts: queue.drafts.map((d) => (d.id === id ? { ...d, ...patch, id: d.id } : d)),
  };
}

export function findSocialDraft(queue: SocialQueue, id: string): SocialDraft | null {
  return queue.drafts.find((d) => d.id === id) ?? null;
}

/* ------------------------------------------------------- Onay jetonu (HMAC) */

const encoder = new TextEncoder();

/** Onay imzası için sır: kendi sırrı, yoksa cron sırları. */
export function socialApprovalSecret(
  env: Record<string, string | undefined> = process.env,
): string | null {
  for (const name of ["SOCIAL_APPROVAL_SECRET", "CRON_SECRET", "JOB_WORKER_SECRET"]) {
    const value = String(env[name] ?? "").trim();
    if (value) return value;
  }
  return null;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array | null {
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (value.length % 4)) % 4);
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function hmacBytes(data: string, secret: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return new Uint8Array(sig);
}

/** `${id}|${action}|${exp}` imzalanır: `base64url(payload).base64url(hmac)`. */
export async function signSocialToken(
  id: string,
  action: SocialAction,
  exp: number,
  secret: string,
): Promise<string> {
  const payload = `${id}|${action}|${exp}`;
  const sig = await hmacBytes(payload, secret);
  return `${toBase64Url(encoder.encode(payload))}.${toBase64Url(sig)}`;
}

export type SocialTokenPayload = { id: string; action: SocialAction; exp: number };

export async function verifySocialToken(
  token: string,
  secret: string,
  now = Date.now(),
): Promise<SocialTokenPayload | null> {
  const parts = String(token ?? "").trim().split(".");
  if (parts.length !== 2) return null;
  const payloadBytes = fromBase64Url(parts[0]!);
  const sigBytes = fromBase64Url(parts[1]!);
  if (!payloadBytes || !sigBytes) return null;
  let payload = "";
  for (const b of payloadBytes) payload += String.fromCharCode(b);
  const fields = payload.split("|");
  if (fields.length !== 3) return null;
  const [id, action, expRaw] = fields as [string, string, string];
  if (!id || (action !== "publish" && action !== "reject")) return null;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < now) return null;
  const expected = await hmacBytes(payload, secret);
  if (expected.length !== sigBytes.length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= expected[i]! ^ sigBytes[i]!;
  return diff === 0 ? { id, action, exp } : null;
}

export function socialApprovalUrl(baseUrl: string, token: string): string {
  return `${cleanBase(baseUrl)}/api/social/approve?t=${encodeURIComponent(token)}`;
}
