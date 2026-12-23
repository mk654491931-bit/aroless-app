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

/**
 * Video şablonu sürümü. Şablon değişince eski taslaklar (yayınlanmamış/
 * reddedilmemiş olanlar) yeni şablonla bir kez yeniden üretilir.
 */
export const SOCIAL_MOVIE_VERSION = 2;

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
  /** Video son sahne: çağrı + adres (satır sonu ile). */
  ctaBlock: string;
  /** Videoda gösterilen ürün fotoğrafı adresi (tam URL); yoksa null. */
  productImageUrl?: string | null;
  /** Seslendirme metni: sahnelerle aynı sırada 5 satır (kanca, ürün, yüzde, kanıt, çağrı). */
  narration?: string[];
  /** Taslağın üretildiği video şablonu sürümü. */
  movieVersion?: number;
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

/** Seslendirme için yüzdeyi okunur yazıya çevirir ("+32%" → "yüzde 32 arttı"). */
export function spokenDelta(pct: number, locale: SocialLocale): string {
  const rounded = Math.round(pct * 10) / 10;
  const abs = String(Math.abs(rounded)).replace(".", locale === "tr" ? "," : ".");
  if (locale === "tr") return rounded >= 0 ? `yüzde ${abs} arttı` : `yüzde ${abs} düştü`;
  return rounded >= 0 ? `up ${abs} percent` : `down ${abs} percent`;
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
      ? `BU ÜRÜNE TALEP ${stat} PATLADI!`
      : `BU ÜRÜNÜN TALEBİ ${stat} DÜŞTÜ!`
    : up
      ? `DEMAND FOR THIS PRODUCT JUMPED ${stat}!`
      : `DEMAND FOR THIS PRODUCT DROPPED ${stat}!`;

  const cta = tr
    ? "BUNUN GİBİ DAHA FAZLA ÜRÜN İÇİN"
    : "MORE PRODUCTS LIKE THIS AT";

  // Videoda ve açıklamada kaynak adı (Wikipedia vb.) geçmez; buluşu Aroless AI yapar.
  const evidence = tr
    ? `“${best.keyword}”\nAroless AI · son ölçüm ${best.latestDay}`
    : `“${best.keyword}”\nAroless AI · latest ${best.latestDay}`;

  const caption = tr
    ? [
        `🔥 Aroless AI buldu: ${nicheName} talebi 30 günde ${stat} değişti (son ölçüm ${best.latestDay}).`,
        "",
        "Yükselen her ürün kâr getirmez. Bu nişin fiyat bandı ve tahmini marjı da sayfada; talep verisi Aroless AI tarafından gerçek arama verisinden ölçülür.",
        "",
        `👉 Analizi gör: ${url}`,
        `💡 Kârını ücretsiz hesapla: ${base}/tools/profit-calculator`,
        "",
        hashtags.map((h) => `#${h}`).join(" "),
      ].join("\n")
    : [
        `🔥 Found by Aroless AI: demand for ${displayName} moved ${stat} in 30 ${dayWord} (latest ${best.latestDay}).`,
        "",
        "Not every rising product makes money. The price band and estimated margin are on the page too; the demand data is measured by Aroless AI from real search data.",
        "",
        `👉 See the analysis: ${url}`,
        `💡 Check your margin for free: ${base}/tools/profit-calculator`,
        "",
        hashtags.map((h) => `#${h}`).join(" "),
      ].join("\n");

  const spoken = spokenDelta(best.momentumPct, locale);
  const narration = tr
    ? [
        `Aroless AI bu ürünü buldu! Talep 30 günde ${spoken}.`,
        `İşte ürün: ${displayName}.`,
        `30 günde talep ${spoken}.`,
        `Aroless AI verisiyle ölçüldü. Fiyat ve tahmini marj analiz sayfasında.`,
        `Bunun gibi daha fazla ürün için aroless nokta tech.`,
      ]
    : [
        `Aroless AI found this product! Demand moved ${spoken} in 30 days.`,
        `Meet the product: ${displayName}.`,
        `Demand in 30 days: ${spoken}.`,
        `Measured with Aroless AI data. Price and estimated margin are on the analysis page.`,
        `For more products like this, go to aroless dot tech.`,
      ];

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
    productImageUrl: `${base}${best.niche.photo}`,
    narration,
    movieVersion: SOCIAL_MOVIE_VERSION,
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
const COLOR_HOT = "#FF3B5C";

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
  extraSettings?: Record<string, string>;
  keyframes?: Record<string, unknown>[];
  position?: Record<string, unknown>;
  wiggle?: Record<string, unknown>;
}): Record<string, unknown> {
  return {
    type: "text",
    style: opts.style,
    text: escapeMovieText(opts.text),
    duration: -2,
    ...(opts.position ?? {}),
    ...(opts.keyframes ? { keyframes: opts.keyframes } : {}),
    ...(opts.wiggle ? { wiggle: opts.wiggle } : {}),
    settings: {
      "font-family": opts.fontFamily,
      "font-size": opts.fontSize,
      ...(opts.fontWeight ? { "font-weight": opts.fontWeight } : {}),
      color: opts.color,
      "text-align": "center",
      "line-height": "1.06",
      "margin": "0px",
      ...(opts.shadow ? { "text-shadow": opts.shadow } : {}),
      ...(opts.extraSettings ?? {}),
    },
  };
}

/** Sahne seslendirmesi: Türkçe kadın (Emel) ya da İngilizce kadın (Emma) Azure sesi. */
function voiceElement(text: string, locale: SocialLocale): Record<string, unknown> {
  return {
    type: "voice",
    text,
    model: "azure",
    voice: locale === "tr" ? "tr-TR-EmelNeural" : "en-US-EmmaMultilingualNeural",
    "extra-time": 0.35,
  };
}

/**
 * Taslağın dikey Reels videosunu (1080×1920) tarif eden JSON.
 * Sahneler: kanca → ürün fotoğrafı + ad → ölçülmüş yüzde → Aroless AI kanıtı → çağrı.
 * Her sahnede metin animasyonu (stil + keyframe), geçiş efekti, ürün fotoğrafı
 * ve seslendirme vardır. Sahne süresi seslendirmeye göre kendiliğinden ayarlanır.
 */
export function buildMovieJson(draft: SocialDraft): Record<string, unknown> {
  const tr = draft.locale === "tr";
  const kicker = tr ? "AROLESS AI BULDU" : "FOUND BY AROLESS AI";
  const subLine = tr ? "30 GÜNDE TALEP DEĞİŞİMİ" : "30-DAY DEMAND CHANGE";
  const ctaTop = tr ? "BUNUN GİBİ DAHA FAZLA ÜRÜN İÇİN" : "MORE PRODUCTS LIKE THIS AT";
  const line = (i: number, fallback: string) => draft.narration?.[i] || fallback;
  const image = (draft.productImageUrl ?? "").trim();
  const imageUrl = /^https?:\/\//i.test(image) ? image : "";

  const hookScene: Record<string, unknown> = {
    "background-color": COLOR_BG,
    duration: -1,
    elements: [
      textElement({
        text: kicker,
        style: "001",
        fontFamily: "Roboto",
        fontSize: "3.6vw",
        fontWeight: "900",
        color: COLOR_BG,
        extraSettings: {
          "background-color": COLOR_YELLOW,
          "letter-spacing": "0.16em",
          padding: "14px 30px",
          "border-radius": "999px",
        },
        keyframes: [
          { time: 0, scale: 0.6, opacity: 0 },
          { time: 0.22, scale: 1, opacity: 1, easing: "ease-out-back" },
        ],
        position: { position: "custom", x: 0, y: "8%", width: "100%" },
      }),
      textElement({
        text: draft.hook,
        style: "005",
        fontFamily: "Anton",
        fontSize: "13vw",
        color: COLOR_YELLOW,
        shadow: "0 12px 38px rgba(0,0,0,0.6)",
        keyframes: [
          { time: 0, scale: 0.7 },
          { time: 0.18, scale: 1.06, easing: "ease-out-back" },
          { time: 0.35, scale: 1 },
        ],
        wiggle: { angle: 1.5, distance: 3 },
      }),
      voiceElement(
        line(0, tr ? `Aroless AI bu ürünü buldu!` : `Aroless AI found this product!`),
        draft.locale,
      ),
    ],
  };

  const productScene: Record<string, unknown> = {
    "background-color": COLOR_CARD,
    duration: -1,
    transition: { style: "circleopen", duration: 0.5 },
    elements: [
      ...(imageUrl
        ? [
            {
              type: "image",
              src: imageUrl,
              position: "custom",
              x: 90,
              y: 340,
              width: 900,
              height: 900,
              resize: "contain",
              anchor: "bottom-center",
              duration: -2,
              keyframes: [
                { time: 0, scale: 0.45, rotate: -8, opacity: 0 },
                { time: 0.45, scale: 1, rotate: 0, opacity: 1, easing: "ease-out-back" },
                { time: 1.6, scale: 1.06, rotate: 0, opacity: 1, easing: "ease-in-out-sine" },
              ],
            },
          ]
        : []),
      textElement({
        text: draft.displayName,
        style: "005",
        fontFamily: "Anton",
        fontSize: "9vw",
        color: COLOR_TEXT,
        shadow: "0 10px 30px rgba(0,0,0,0.6)",
        keyframes: [
          { time: 0, scale: 0.6, opacity: 0 },
          { time: 0.3, scale: 1.04, opacity: 1, easing: "ease-out-back" },
          { time: 0.45, scale: 1 },
        ],
        position: { position: "custom", x: 0, y: imageUrl ? "70%" : "50%", width: "100%" },
      }),
      voiceElement(line(1, tr ? `İşte ürün: ${draft.displayName}.` : `Meet ${draft.displayName}.`), draft.locale),
    ],
  };

  const statScene: Record<string, unknown> = {
    "background-color": COLOR_ACCENT,
    duration: -1,
    transition: { style: "slideup", duration: 0.4 },
    elements: [
      textElement({
        text: draft.stat,
        style: "012",
        fontFamily: "Anton",
        fontSize: "30vw",
        color: COLOR_BG,
        keyframes: [
          { time: 0, scale: 0.3, rotate: -10, opacity: 0 },
          { time: 0.3, scale: 1.18, rotate: 0, opacity: 1, easing: "ease-out-back" },
          { time: 0.48, scale: 1, easing: "ease-out-cubic" },
          { time: 0.9, rotate: 4, easing: "ease-in-out-sine" },
          { time: 1.3, rotate: -4, easing: "ease-in-out-sine" },
        ],
      }),
      textElement({
        text: subLine,
        style: "001",
        fontFamily: "Roboto",
        fontSize: "4.4vw",
        fontWeight: "900",
        color: COLOR_BG,
        extraSettings: { "letter-spacing": "0.14em" },
        position: { position: "custom", x: 0, y: "68%", width: "100%" },
      }),
      voiceElement(
        line(2, tr ? `30 günde talep değişti: ${draft.stat}.` : `Demand changed in 30 days: ${draft.stat}.`),
        draft.locale,
      ),
    ],
  };

  const evidenceScene: Record<string, unknown> = {
    "background-color": COLOR_BG,
    duration: -1,
    transition: { style: "slideleft", duration: 0.4 },
    elements: [
      textElement({
        text: draft.evidence,
        style: "003",
        fontFamily: "Roboto",
        fontSize: "5.6vw",
        fontWeight: "800",
        color: COLOR_TEXT,
        keyframes: [
          { time: 0, opacity: 0, scale: 0.85 },
          { time: 0.35, opacity: 1, scale: 1, easing: "ease-out-back" },
        ],
      }),
      textElement({
        text: tr ? "Aroless AI ile bulundu" : "Found with Aroless AI",
        style: "001",
        fontFamily: "Roboto",
        fontSize: "3.8vw",
        fontWeight: "900",
        color: COLOR_BG,
        extraSettings: {
          "background-color": COLOR_HOT,
          color: COLOR_TEXT,
          "letter-spacing": "0.1em",
          padding: "12px 26px",
          "border-radius": "999px",
        },
        position: { position: "custom", x: 0, y: "64%", width: "100%" },
      }),
      voiceElement(
        line(
          3,
          tr
            ? "Aroless AI verisiyle ölçüldü."
            : "Measured with Aroless AI data.",
        ),
        draft.locale,
      ),
    ],
  };

  const ctaScene: Record<string, unknown> = {
    "background-color": COLOR_YELLOW,
    duration: -1,
    transition: { style: "fade", duration: 0.4 },
    elements: [
      textElement({
        text: ctaTop,
        style: "001",
        fontFamily: "Roboto",
        fontSize: "5vw",
        fontWeight: "900",
        color: COLOR_BG,
        extraSettings: { "letter-spacing": "0.04em" },
        keyframes: [
          { time: 0, opacity: 0, scale: 0.8 },
          { time: 0.3, opacity: 1, scale: 1, easing: "ease-out-back" },
        ],
        position: { position: "custom", x: 0, y: "26%", width: "100%" },
      }),
      textElement({
        text: "aroless.tech",
        style: "005",
        fontFamily: "Anton",
        fontSize: "15vw",
        color: COLOR_BG,
        keyframes: [
          { time: 0, scale: 0.4, opacity: 0 },
          { time: 0.35, scale: 1.1, opacity: 1, easing: "ease-out-back" },
          { time: 0.55, scale: 1, easing: "ease-out-cubic" },
        ],
        wiggle: { angle: 1.2, distance: 2 },
      }),
      textElement({
        text: tr ? "Aroless AI · her gün yeni ürün" : "Aroless AI · new products daily",
        style: "001",
        fontFamily: "Roboto",
        fontSize: "3.8vw",
        fontWeight: "800",
        color: COLOR_BG,
        extraSettings: { "letter-spacing": "0.06em" },
        position: { position: "custom", x: 0, y: "68%", width: "100%" },
      }),
      voiceElement(
        line(
          4,
          tr
            ? "Bunun gibi daha fazla ürün için aroless nokta tech."
            : "For more products like this, go to aroless dot tech.",
        ),
        draft.locale,
      ),
    ],
  };

  return {
    resolution: "instagram-story",
    quality: "high",
    cache: false,
    "client-data": { draft: draft.id, locale: draft.locale },
    scenes: [hookScene, productScene, statScene, evidenceScene, ctaScene],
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
  return {
    drafts: raw.filter(isDraft).map((d) => ({
      ...d,
      productImageUrl: typeof d.productImageUrl === "string" ? d.productImageUrl : null,
      narration: Array.isArray(d.narration)
        ? d.narration.filter((v): v is string => typeof v === "string")
        : [],
      movieVersion: Number.isFinite(Number(d.movieVersion)) ? Number(d.movieVersion) : 1,
    })),
  };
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

/** Var olan taslağı (aynı id) yenisiyle değiştirir; yoksa ekler. Şablon yenilenince kullanılır. */
export function upsertSocialDraft(queue: SocialQueue, draft: SocialDraft): SocialQueue {
  const existing = queue.drafts.some((d) => d.id === draft.id);
  if (!existing) return addSocialDraft(queue, draft);
  return {
    drafts: queue.drafts.map((d) => (d.id === draft.id ? { ...draft, id: d.id } : d)),
  };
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
