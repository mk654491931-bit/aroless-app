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
export const SOCIAL_MOVIE_VERSION = 13;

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
  /** Ürün sahnesi: fiyat bandı + tahmini marj etiketi (radar tahmini); veri yoksa null. */
  priceLine?: string | null;
  /** Ürün sahnesindeki sayısal veri tablosu satırları (etiket + değer). */
  tableRows?: { label: string; value: string }[] | null;
  /** Videoda gösterilen ürün fotoğrafı adresi (tam URL); yoksa null. */
  productImageUrl?: string | null;
  /** Seslendirme metni: sahnelerle aynı sırada 4 satır (kanca, ürün + metrikler, kanıt, kapanış). */
  narration?: string[];
  /** Taslağın üretildiği video şablonu sürümü. */
  movieVersion?: number;
  /** Platform başına tahmini satış kârı (tipik komisyon düşülmüş; tahmini). */
  platforms?: SocialPlatformProfit[] | null;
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
  /** E-postanın gönderildiği alıcı; adres değişince yeni adrese bir kez daha gider. */
  approvalEmailTo?: string | null;
  note: string | null;
};

export type SocialQueue = { drafts: SocialDraft[] };

/** Platform başına tahmini kâr: ürün orta fiyatı × (tahmini marj − tipik komisyon). */
export type SocialPlatformProfit = { name: string; profitUsd: number };

export type BestMeasuredNiche = {
  niche: GrowthNiche;
  latestDay: string;
  momentumPct: number;
  winnerScore: number;
  keyword: string;
  sourceLabel: string;
  /** İngilizce kaynak adı (Wikipedia görüntülenme → Wikipedia views). */
  sourceLabelEn: string;
  /** Radar tahmini: fiyat bandı (USD) ve tahmini marj (%). */
  priceMinUsd: number;
  priceMaxUsd: number;
  marginPct: number;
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
  return baseUrl.trim().replace(/\/+$/, "") || "https://www.aroless.tech";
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
        priceMinUsd: snap.priceMinUsd,
        priceMaxUsd: snap.priceMaxUsd,
        marginPct: snap.marginPct,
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

/**
 * Platform başına tipik komisyon oranları (tahmini; ülke/dil başına pazar yerleri).
 * Kâr hesabı bu oranlar düşülerek yapılır ve videoda "tahmini" diye yazılır.
 */
export const SOCIAL_PLATFORMS: Record<
  SocialLocale,
  { name: string; feePct: number }[]
> = {
  tr: [
    { name: "Trendyol", feePct: 18 },
    { name: "Hepsiburada", feePct: 18 },
    { name: "Amazon", feePct: 15 },
    { name: "Etsy", feePct: 10 },
  ],
  en: [
    { name: "eBay", feePct: 13 },
    { name: "Etsy", feePct: 10 },
    { name: "Shopify", feePct: 5 },
  ],
};

/**
 * "Bu platformda satsan ne kalır?" tahmini: ürün orta fiyatı × (tahmini marj −
 * tipik komisyon). Ölçüm değildir; fiyat ve marj radar tahminidir.
 */
export function estimatePlatformProfits(opts: {
  priceMinUsd: number;
  priceMaxUsd: number;
  marginPct: number;
  locale: SocialLocale;
}): SocialPlatformProfit[] {
  const mid = (Math.max(0, opts.priceMinUsd) + Math.max(0, opts.priceMaxUsd)) / 2;
  if (mid <= 0) return [];
  return SOCIAL_PLATFORMS[opts.locale].map((p) => ({
    name: p.name,
    profitUsd: Math.max(
      1,
      Math.round((mid * Math.max(0, opts.marginPct - p.feePct)) / 100),
    ),
  }));
}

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

  // Kanca: merak uyandıran soru. Gün numarasına göre üç soru biçimi dönüşümlü
  // kullanılır; hepsi izleyiciyi cevabı görmeye çeker.
  const hookIndex = Number(day.slice(8, 10)) % 3;
  const hookVariants = tr
    ? [
        "AROLESS YAPAY ZEKASI BUGÜN NE BULDU?",
        "BUGÜN AROLESS'TE NE VAR?",
        up ? `TALEBİ ${stat} FIRLAYAN ÜRÜN HANGİSİ?` : `TALEBİ ${stat} DÜŞEN ÜRÜN HANGİSİ?`,
      ]
    : [
        "WHAT DID AROLESS AI FIND TODAY?",
        "WHAT'S NEW ON AROLESS TODAY?",
        up ? `WHICH PRODUCT JUMPED ${stat}?` : `WHICH PRODUCT DROPPED ${stat}?`,
      ];
  const hook = hookVariants[hookIndex] ?? hookVariants[0]!;

  const cta = tr
    ? "BUNUN GİBİ DAHA FAZLA ÜRÜN İÇİN"
    : "MORE PRODUCTS LIKE THIS AT";

  // Videoda ve açıklamada kaynak adı (Wikipedia vb.) geçmez; buluşu Aroless AI yapar.
  const evidence = tr
    ? `“${best.keyword}”\nAroless AI · son ölçüm ${best.latestDay}`
    : `“${best.keyword}”\nAroless AI · latest ${best.latestDay}`;

  // Fiyat bandı ve marj radarın tahminidir; videoda "tahmini" diye yazılır.
  const priceMin = Math.round(best.priceMinUsd * 100) / 100;
  const priceMax = Math.round(best.priceMaxUsd * 100) / 100;
  const marginPct = Math.round(best.marginPct);
  const hasPrice = priceMin > 0 && priceMax > 0;
  const priceLine = hasPrice
    ? tr
      ? `FİYAT $${priceMin}–${priceMax} · TAHMİNİ MARJ %${marginPct}`
      : `PRICE $${priceMin}–${priceMax} · EST. MARGIN ${marginPct}%`
    : null;
  const priceSpoken = hasPrice
    ? tr
      ? ` Fiyat ${priceMin} ile ${priceMax} dolar arası; tahmini marj yüzde ${marginPct}.`
      : ` Price ${priceMin} to ${priceMax} dollars; estimated margin ${marginPct} percent.`
    : "";

  const tableRows = tr
    ? [
        { label: "30 GÜNLÜK TALEP", value: stat },
        ...(hasPrice
          ? [
              { label: "FİYAT BANDI", value: `$${priceMin}–${priceMax}` },
              { label: "TAHMİNİ MARJ", value: `%${marginPct}` },
            ]
          : []),
      ]
    : [
        { label: "30-DAY DEMAND", value: stat },
        ...(hasPrice
          ? [
              { label: "PRICE BAND", value: `$${priceMin}–${priceMax}` },
              { label: "EST. MARGIN", value: `${marginPct}%` },
            ]
          : []),
      ];

  const caption = tr
    ? [
        hook,
        "",
        `🔥 Aroless AI'ın bugün bulduğu ürün: ${nicheName}. 30 günlük talep değişimi ${stat} (son ölçüm ${best.latestDay}).`,
        "",
        "⏱️ Bunu elle bulmak ~6 saat sürerdi; Aroless AI ile ~5 dakika.",
        "",
        "Fiyat bandı ve tahmini marj analiz sayfasında; talep verisi Aroless AI tarafından gerçek arama verisinden ölçülür.",
        "",
        "💾 Kaydet, sonra bakmak için sakla.",
        `👉 Analizi gör: ${url}`,
        `💡 Kârını ücretsiz hesapla: ${base}/tools/profit-calculator`,
        "",
        hashtags.map((h) => `#${h}`).join(" "),
      ].join("\n")
    : [
        hook,
        "",
        `🔥 Found by Aroless AI: ${displayName}. Demand moved ${stat} in 30 ${dayWord} (latest ${best.latestDay}).`,
        "",
        "⏱️ Finding this by hand takes ~6 hours; with Aroless AI it takes ~5 minutes.",
        "",
        "The price band and estimated margin are on the page; the demand data is measured by Aroless AI from real search data.",
        "",
        "💾 Save this video for later.",
        `👉 See the analysis: ${url}`,
        `💡 Check your margin for free: ${base}/tools/profit-calculator`,
        "",
        hashtags.map((h) => `#${h}`).join(" "),
      ].join("\n");

  // Platform başına tahmini kâr: "bu platformda satsan ne kalır?" grafiği ve seslendirmesi.
  const platforms = hasPrice
    ? estimatePlatformProfits({ priceMinUsd: priceMin, priceMaxUsd: priceMax, marginPct, locale })
    : null;
  let profitSpoken = "";
  let profitSpokenEn = "";
  if (platforms && platforms.length > 0) {
    const values = platforms.map((p) => p.profitUsd);
    const minProfit = Math.min(...values);
    const maxProfit = Math.max(...values);
    profitSpoken = tr
      ? minProfit === maxProfit
        ? `tahmini ${minProfit} dolar`
        : `tahmini ${minProfit} ile ${maxProfit} dolar`
      : minProfit === maxProfit
        ? `an estimated ${minProfit} dollars`
        : `an estimated ${minProfit} to ${maxProfit} dollars`;
    profitSpokenEn =
      minProfit === maxProfit
        ? `${minProfit} dollars`
        : `${minProfit} to ${maxProfit} dollars`;
  }

  // Seslendirme yazımı: "AI" harf harf okununca ("A-İ-İ") bozuk duyulduğu için
  // marka, okunuşuyla yazılır. Ekranda yine "Aroless AI" görünür.
  const spokenAi = tr ? "Aroless yapay zekası" : "Aroless ay eye";
  const spokenSite = tr ? "Aroless nokta tek" : "Aroless dot tech";
  const spoken = spokenDelta(best.momentumPct, locale);
  const hasPlatforms = !!platforms && platforms.length > 0;
  // Seslendirme sakin, sıcak ve ayrıntılıdır: ünlem yok, kısa cümleler yok;
  // ürün, ölçülen talep, tahmini fiyat/marj, platform kârı ve kapanış anlatılır.
  const narration = tr
    ? [
        `${spokenAi} bugün ne buldu? Ürünü ve sayıları birlikte inceleyelim.`,
        `Bugünün ürünü ${displayName}. Son 30 günde talep ${spoken}.${priceSpoken}${hasPrice ? " Talep ölçüldü; fiyat ve marj tahminidir." : " Talep ölçüldü."}`,
        hasPlatforms
          ? `Bu değişim son 30 günlük arama verisinden ölçüldü. Platform başına ${profitSpoken} kalıyor; komisyon düşülmüş haliyle.`
          : "Bu değişim son 30 günlük arama verisinden ölçüldü.",
        `Bunu elle araştırmak yaklaşık 6 saat sürüyor. Aroless ile yaklaşık 5 dakikada bulabilirsin. Tam analiz için ${spokenSite}.`,
      ]
    : [
        `What did ${spokenAi} find today? Let's look at the product and the numbers together.`,
        `Today's product is ${displayName}. Demand in 30 days: ${spoken}.${priceSpoken}${hasPrice ? " Demand is measured; price and margin are estimates." : " Demand is measured."}`,
        hasPlatforms
          ? `This change is measured from the last 30 days of search data. Estimated profit per sale by platform: ${profitSpokenEn}, after fees.`
          : "This change is measured from the last 30 days of search data.",
        `Finding this by hand takes about 6 hours. With Aroless, it takes about 5 minutes. Full analysis for e-commerce automation: ${spokenSite}.`,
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
    priceLine,
    tableRows,
    platforms,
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
    approvalEmailTo: null,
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

// Karanlık monokrom tasarım sistemi: tek zemin, ince hairline çizgi, tek aksan (beyaz).
const COLOR_BG = "#09090B";
const COLOR_CARD = "#111114";
const COLOR_LINE = "#27272A";
const COLOR_TEXT = "#FAFAFA";
const COLOR_MUTED = "#A1A1AA";
const COLOR_DIM = "#71717A";
const FONT = "Inter";
/** Düşük seviyeli arka plan müziği (JSON2Video arşivi); seslendirmenin altında kısık çalar. */
export const SOCIAL_MUSIC_URL =
  "https://cdn.json2video.com/assets/audios/uplifting-cinematic.mp3";
/** İngilizce Azure sesini daha canlı yapmak için SSML hız ve perde ayarı. */
const VOICE_PROSODY = 'rate="+12%" pitch="+8%"';
/**
 * Türkçe ses: ElevenLabs "Jason" (sakin, doğal erkek, İstanbul Türkçesi).
 * Hız normal (1), stabilite yüksek, stil düşük; konuşmacı yükseltmesi kapalı.
 */
export const SOCIAL_VOICE_TR = "xtPlXcRNvdlUVw2QsITM";
/** İngilizce ses: Azure Emma (çok dilli). */
export const SOCIAL_VOICE_EN = "en-US-EmmaMultilingualNeural";

/** JSON2Video metni HTML olarak okur; kullanıcı/veri metnini kaçır. */
export function escapeMovieText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function textElement(opts: {
  text: string;
  style: string;
  fontFamily: string;
  fontSize: string;
  fontWeight?: string;
  color: string;
  shadow?: string;
  extraSettings?: Record<string, string>;
  keyframes?: Record<string, unknown>[];
  position?: Record<string, unknown>;
}): Record<string, unknown> {
  return {
    type: "text",
    style: opts.style,
    text: escapeMovieText(opts.text),
    duration: -2,
    ...(opts.position ?? {}),
    ...(opts.keyframes ? { keyframes: opts.keyframes } : {}),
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

/**
 * Sahne seslendirmesi: Türkçe erkek ElevenLabs (Jason) ya da İngilizce kadın
 * Azure (Emma) sesi. Türkçe ses düz metin alır (ElevenLabs SSML okumaz);
 * heyecanlı değil, sakin, sıcak ve doğal okunsun diye hız hafif yavaş (0.95),
 * stabilite yüksek (0.75), stil çok düşük (0.05) tutulur ve konuşmacı
 * yükseltmesi kapalıdır. Türkçe cümleler arasında daha çok nefes payı vardır
 * (başta 0.3s, sonda 0.5s). İngilizce ses SSML ile hızlandırılıp perdesi
 * yükseltilir.
 *
 * Sahnelerin süresi -1 (otomatik) olduğu için sahne her zaman seslendirmenin
 * tamamını kapsar; kelimeler kesilmez.
 */
function voiceElement(text: string, locale: SocialLocale): Record<string, unknown> {
  if (locale === "tr") {
    return {
      type: "voice",
      text: text.trim(),
      model: "elevenlabs",
      voice: SOCIAL_VOICE_TR,
      speed: 0.95,
      start: 0.3,
      "model-settings": {
        language_code: "tr",
        voice_settings: {
          stability: 0.75,
          similarity_boost: 0.85,
          style: 0.05,
          use_speaker_boost: false,
        },
      },
      "extra-time": 0.5,
    };
  }
  const spoken = text
    .trim()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return {
    type: "voice",
    text: `<prosody ${VOICE_PROSODY}>${spoken}</prosody>`,
    model: "azure",
    voice: SOCIAL_VOICE_EN,
    start: 0.25,
    "extra-time": 0.4,
  };
}

/** HTML/CSS ile çizilen kutu (metrik kartı, grafik, sorgu kutusu). */
function htmlElement(opts: {
  html: string;
  x: number | string;
  y: number | string;
  width: number;
  height: number;
  anchor?: Record<string, unknown>;
  keyframes?: Record<string, unknown>[];
}): Record<string, unknown> {
  return {
    type: "html",
    html: opts.html,
    position: "custom",
    x: opts.x,
    y: opts.y,
    width: opts.width,
    height: opts.height,
    duration: -2,
    ...(opts.anchor ? { anchor: opts.anchor } : {}),
    ...(opts.keyframes ? { keyframes: opts.keyframes } : {}),
  };
}

const MONTHS_TR = [
  "OCAK",
  "ŞUBAT",
  "MART",
  "NİSAN",
  "MAYIS",
  "HAZİRAN",
  "TEMMUZ",
  "AĞUSTOS",
  "EYLÜL",
  "EKİM",
  "KASIM",
  "ARALIK",
];
const MONTHS_EN = [
  "JANUARY",
  "FEBRUARY",
  "MARCH",
  "APRIL",
  "MAY",
  "JUNE",
  "JULY",
  "AUGUST",
  "SEPTEMBER",
  "OCTOBER",
  "NOVEMBER",
  "DECEMBER",
];

/** Videonun başında gösterilen tarih: "24 ARALIK 2026" / "DECEMBER 24, 2026". */
export function movieDateLabel(day: string, locale: SocialLocale): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day ?? "").trim());
  if (!m) return String(day ?? "");
  const year = m[1]!;
  const month = Number(m[2]);
  const date = Number(m[3]);
  if (month < 1 || month > 12 || date < 1 || date > 31) return String(day);
  return locale === "tr"
    ? `${date} ${MONTHS_TR[month - 1]} ${year}`
    : `${MONTHS_EN[month - 1]} ${date}, ${year}`;
}

/**
 * Taslağın dikey Reels videosunu (1080×1920, 4 yuva) tarif eden JSON.
 * Zaman çizelgesi: kanca → ürün + metrik kartı → kanıt/grafik → kapanış.
 * Sahnelerin süresi -1 (otomatik): her yuva, içindeki seslendirme bitene ve
 * kısa bir nefes payı kalana kadar sürer; böylece cümleler kesilmez.
 * Tek yazı tipi (Inter), karanlık monokrom zemin, ince hairline çizgiler ve az hareket.
 */
export function buildMovieJson(draft: SocialDraft): Record<string, unknown> {
  const tr = draft.locale === "tr";
  const up = draft.momentumPct >= 0;
  const line = (i: number, fallback: string) => draft.narration?.[i] || fallback;
  const image = (draft.productImageUrl ?? "").trim();
  const imageUrl = /^https?:\/\//i.test(image) ? image : "";
  const dateLabel = movieDateLabel(draft.day, draft.locale);
  const displayName = draft.displayName;
  // Kapanıştaki marka kilidi çağıranın tabanından gelir (sabit domain yazılmaz).
  const brandHost =
    (draft.ctaBlock ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .pop() || "aroless.tech";

  // Metrikler: talep ölçülmüş, fiyat ve marj tahminidir (tahmini etiketi korunur).
  const priceBand = draft.tableRows?.[1]?.value ?? null; // "$19–39"
  const marginValue = draft.tableRows?.[2]?.value ?? null; // "%42"
  const marginLabel = marginValue ? `~${marginValue}` : tr ? "Tahmini" : "Est.";
  const demandValue = draft.stat;
  const kpiStrip = [
    tr ? `TALEP ${demandValue}` : `DEMAND ${demandValue}`,
    priceBand ? `${tr ? "FİYAT" : "PRICE"} ${priceBand}` : null,
    marginValue ? `${tr ? "MARJ" : "MARGIN"} ${marginLabel}` : null,
  ]
    .filter(Boolean)
    .join("  |  ");

  // Ürün adı uzunsa başlık küçülür; kelime bölünmesi olmaz.
  const nameFontVw =
    displayName.length > 26 ? "5.8vw" : displayName.length > 18 ? "6.8vw" : "8vw";

  const topBar = (left: string, y = 84): Record<string, unknown> =>
    htmlElement({
      html: `<div style="width:984px;height:36px;box-sizing:border-box;font-family:${FONT},Arial,sans-serif;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:26px;font-weight:600;letter-spacing:2px;color:${COLOR_TEXT};">${escapeMovieText(left)}</span>
        <span style="font-size:22px;font-weight:600;letter-spacing:3px;color:${COLOR_DIM};">AROLESS AI</span>
      </div>`,
      x: 48,
      y,
      width: 984,
      height: 36,
      keyframes: [
        { time: 0, opacity: 0 },
        { time: 0.3, opacity: 1, easing: "ease-out-cubic" },
      ],
    });

  /* ---------- 1) KANCA ---------- */
  const kpiHtml = `<div style="width:984px;height:78px;box-sizing:border-box;border:1px solid ${COLOR_LINE};border-radius:14px;background:${COLOR_CARD};display:flex;align-items:center;justify-content:center;font-family:${FONT},Arial,sans-serif;font-size:27px;font-weight:700;letter-spacing:0.4px;color:${COLOR_TEXT};font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;">${escapeMovieText(kpiStrip)}</div>`;

  const hookScene: Record<string, unknown> = {
    "background-color": COLOR_BG,
    duration: -1,
    elements: [
      // Katman 1: hafif blur + koyu scrim uygulanmış ürün arka planı (yavaş %103 zoom).
      ...(imageUrl
        ? [
            {
              type: "image",
              src: imageUrl,
              position: "custom",
              x: 0,
              y: 0,
              width: 1080,
              height: 1920,
              resize: "cover",
              duration: -2,
              keyframes: [
                { time: 0, opacity: 0.34, scale: 1, blur: 26 },
                { time: 4.2, opacity: 0.34, scale: 1.035, blur: 26, easing: "linear" },
              ],
            },
          ]
        : []),
      htmlElement({
        html: `<div style="width:1080px;height:1920px;background:linear-gradient(180deg, rgba(9,9,11,0.78) 0%, rgba(9,9,11,0.58) 38%, rgba(9,9,11,0.95) 100%);"></div>`,
        x: 0,
        y: 0,
        width: 1080,
        height: 1920,
      }),
      // Tarih en üstte, solda.
      topBar(dateLabel),
      // Katman 2: tek satır KPI şeridi.
      htmlElement({
        html: kpiHtml,
        x: 48,
        y: 150,
        width: 984,
        height: 78,
        keyframes: [
          { time: 0.1, opacity: 0, scale: 0.98 },
          { time: 0.4, opacity: 1, scale: 1, easing: "ease-out-cubic" },
        ],
      }),
      // Katman 3: ana başlık (soru + ürün adı).
      textElement({
        text: tr ? "Aroless AI bugün ne buldu?" : "What did Aroless AI find today?",
        style: "001",
        fontFamily: FONT,
        fontSize: "4.2vw",
        fontWeight: "600",
        color: COLOR_MUTED,
        extraSettings: { "letter-spacing": "0.01em" },
        keyframes: [
          { time: 0.15, opacity: 0, y: "39.5%" },
          { time: 0.5, opacity: 1, y: "38.5%", easing: "ease-out-cubic" },
        ],
        position: { position: "custom", x: 0, y: "39.5%", width: "100%" },
      }),
      textElement({
        text: displayName,
        style: "001",
        fontFamily: FONT,
        fontSize: nameFontVw,
        fontWeight: "800",
        color: COLOR_TEXT,
        extraSettings: {
          "letter-spacing": "-0.02em",
          "line-height": "1.08",
          "word-break": "keep-all",
          "overflow-wrap": "normal",
          "hyphens": "none",
        },
        keyframes: [
          { time: 0.2, opacity: 0, scale: 0.96 },
          { time: 0.55, opacity: 1, scale: 1, easing: "ease-out-cubic" },
        ],
        position: { position: "custom", x: 0, y: "46.5%", width: "100%" },
      }),
      textElement({
        text: tr
          ? "30 günlük ölçülmüş talep · fiyat ve marj tahmini"
          : "30-day measured demand · price and margin estimated",
        style: "001",
        fontFamily: FONT,
        fontSize: "2.4vw",
        fontWeight: "500",
        color: COLOR_DIM,
        keyframes: [
          { time: 0.45, opacity: 0 },
          { time: 0.8, opacity: 1, easing: "ease-out-cubic" },
        ],
        position: { position: "custom", x: 0, y: "76%", width: "100%" },
      }),
      voiceElement(
        line(
          0,
          tr
            ? "Aroless yapay zekası bugün ne buldu? Ürünü ve sayıları birlikte inceleyelim."
            : "What did Aroless ay eye find today? Let's look at the product and the numbers together.",
        ),
        draft.locale,
      ),
    ],
  };

  /* ---------- 2) ÜRÜN + METRİK KARTI ---------- */
  const cardRows = [
    { label: tr ? "30 GÜNLÜK TALEP" : "30-DAY DEMAND", value: demandValue },
    ...(priceBand
      ? [{ label: tr ? "FİYAT BANDI" : "PRICE BAND", value: priceBand }]
      : []),
    ...(marginValue
      ? [
          {
            label: tr ? "TAHMİNİ MARJ ARALIĞI" : "EST. MARGIN RANGE",
            value: marginLabel,
          },
        ]
      : []),
  ];
  const cardH = 52 + cardRows.length * 72 + 44;
  const cardHtml = `<div style="width:984px;height:${cardH}px;box-sizing:border-box;padding:26px 34px;border:1px solid ${COLOR_LINE};border-radius:16px;background:${COLOR_CARD};font-family:${FONT},Arial,sans-serif;">
    ${cardRows
      .map(
        (r, i) => `<div style="display:flex;justify-content:space-between;align-items:center;height:72px;box-sizing:border-box;${i < cardRows.length - 1 ? `border-bottom:1px solid ${COLOR_LINE};` : ""}">
      <span style="font-size:24px;font-weight:500;letter-spacing:1px;color:${COLOR_MUTED};">${escapeMovieText(r.label)}</span>
      <span style="font-size:36px;font-weight:700;color:${COLOR_TEXT};font-variant-numeric:tabular-nums;">${escapeMovieText(r.value)}</span>
    </div>`,
      )
      .join("")}
    <div style="font-size:20px;font-weight:500;letter-spacing:0.4px;color:${COLOR_DIM};margin-top:12px;">${escapeMovieText(tr ? "Talep ölçüldü · fiyat ve marj tahmini" : "Demand measured · price and margin estimated")}</div>
  </div>`;
  const cardY = 1180;

  const productScene: Record<string, unknown> = {
    "background-color": COLOR_BG,
    duration: -1,
    transition: { style: "fade", duration: 0.25 },
    elements: [
      topBar(tr ? "02 · ÜRÜN" : "02 · PRODUCT"),
      // Katman 1: temiz ürün görseli; 5.4s civarında hafif pan.
      ...(imageUrl
        ? [
            {
              type: "image",
              src: imageUrl,
              position: "custom",
              x: 48,
              y: 150,
              width: 984,
              height: 820,
              resize: "contain",
              duration: -2,
              keyframes: [
                { time: 0, opacity: 0, scale: 0.97, y: 150 },
                { time: 0.35, opacity: 1, scale: 1, y: 150, easing: "ease-out-cubic" },
                { time: 3.2, y: 138, easing: "ease-in-out-sine" },
                { time: 7.5, y: 128, scale: 1.02, easing: "ease-in-out-sine" },
              ],
            },
          ]
        : []),
      textElement({
        text: displayName,
        style: "001",
        fontFamily: FONT,
        fontSize: nameFontVw,
        fontWeight: "800",
        color: COLOR_TEXT,
        extraSettings: {
          "letter-spacing": "-0.02em",
          "line-height": "1.08",
          "word-break": "keep-all",
          "overflow-wrap": "normal",
          "hyphens": "none",
        },
        keyframes: [
          { time: 0.1, opacity: 0, scale: 0.97 },
          { time: 0.4, opacity: 1, scale: 1, easing: "ease-out-cubic" },
        ],
        position: { position: "custom", x: 0, y: "50.5%", width: "100%" },
      }),
      // Katman 2: tek birleşik veri kartı (3 satır + olasılık notu).
      htmlElement({
        html: cardHtml,
        x: 48,
        y: cardY,
        width: 984,
        height: cardH,
        keyframes: [
          { time: 0.2, opacity: 0, y: cardY + 20 },
          { time: 0.55, opacity: 1, y: cardY, easing: "ease-out-cubic" },
        ],
      }),
      voiceElement(
        line(
          1,
          tr
            ? `Bugünün ürünü ${displayName}. Son 30 günde talep ${draft.stat} değişti.`
            : `Today's product is ${displayName}. Demand in 30 days: ${draft.stat}.`,
        ),
        draft.locale,
      ),
    ],
  };

  /* ---------- 3) KANIT / SİNYAL ---------- */
  const platforms = (draft.platforms ?? []).filter(
    (p) => p && typeof p.name === "string" && Number.isFinite(p.profitUsd) && p.profitUsd > 0,
  );
  const hasPlatforms = platforms.length > 0;
  const maxProfit = hasPlatforms ? Math.max(...platforms.map((p) => p.profitUsd)) : 0;
  const fillPct = Math.max(6, Math.min(100, Math.round(Math.abs(draft.momentumPct))));

  const panelX = 48;
  const panelY = 430;
  const rowH = 124;
  const panelH = 94 + platforms.length * rowH;
  const trackX = 80;
  const trackW = 920;

  const statHtml = `<div style="width:984px;box-sizing:border-box;font-family:${FONT},Arial,sans-serif;">
    <div style="font-size:25px;font-weight:600;letter-spacing:2px;color:${COLOR_MUTED};">${escapeMovieText(
      tr
        ? up
          ? "30 GÜNDE TALEP · ARTIŞ"
          : "30 GÜNDE TALEP · DÜŞÜŞ"
        : up
          ? "30-DAY DEMAND · UP"
          : "30-DAY DEMAND · DOWN",
    )}</div>
    <div style="font-size:158px;font-weight:800;line-height:1;letter-spacing:-4px;color:${COLOR_TEXT};font-variant-numeric:tabular-nums;margin-top:10px;">${escapeMovieText(demandValue)}</div>
  </div>`;

  const platformPanelHtml = hasPlatforms
    ? `<div style="width:984px;height:${panelH}px;box-sizing:border-box;padding:28px 32px;border:1px solid ${COLOR_LINE};border-radius:16px;background:${COLOR_CARD};font-family:${FONT},Arial,sans-serif;">
    <div style="display:flex;justify-content:space-between;align-items:center;height:30px;margin-bottom:20px;">
      <span style="font-size:24px;font-weight:600;letter-spacing:2px;color:${COLOR_MUTED};">${escapeMovieText(tr ? "PLATFORM BAŞINA TAHMİNİ KÂR" : "EST. PROFIT PER PLATFORM")}</span>
      <span style="font-size:20px;font-weight:500;color:${COLOR_DIM};">${escapeMovieText(tr ? "tahmini · komisyon düşülmüş" : "est. · after fees")}</span>
    </div>
    ${platforms
      .map(
        (p, i) => `<div style="height:${rowH - 12}px;box-sizing:border-box;padding-top:14px;${i < platforms.length - 1 ? `border-bottom:1px solid ${COLOR_LINE};` : ""}">
      <div style="display:flex;justify-content:space-between;align-items:center;height:36px;">
        <span style="font-size:27px;font-weight:600;letter-spacing:0.5px;color:${COLOR_TEXT};">${escapeMovieText(p.name.toLocaleUpperCase(tr ? "tr-TR" : "en-US"))}</span>
        <span style="font-size:30px;font-weight:700;color:${COLOR_TEXT};font-variant-numeric:tabular-nums;">~$${p.profitUsd}<span style="font-size:20px;font-weight:500;color:${COLOR_MUTED};"> ${escapeMovieText(tr ? "/ satış" : "/ sale")}</span></span>
      </div>
      <div style="height:14px;margin-top:14px;border-radius:7px;background:${COLOR_LINE};overflow:hidden;"></div>
    </div>`,
      )
      .join("")}
  </div>`
    : "";

  const barElements: Record<string, unknown>[] = hasPlatforms
    ? [
        htmlElement({
          html: platformPanelHtml,
          x: panelX,
          y: panelY,
          width: 984,
          height: panelH,
          keyframes: [
            { time: 0.15, opacity: 0, y: panelY + 20 },
            { time: 0.5, opacity: 1, y: panelY, easing: "ease-out-cubic" },
          ],
        }),
        ...platforms.map((p, i) => {
          const trackCenter = panelY + 149 + i * rowH;
          const barPct = Math.max(18, Math.round((p.profitUsd / maxProfit) * 100));
          const barW = Math.round((trackW * barPct) / 100);
          const delay = 0.45 + i * 0.14;
          return htmlElement({
            html: `<div style="width:100%;height:14px;border-radius:7px;background:${COLOR_TEXT};"></div>`,
            x: trackX,
            y: trackCenter,
            width: barW,
            height: 14,
            anchor: { x: "left", y: "center" },
            keyframes: [
              { time: delay, scale: 0.02 },
              { time: delay + 0.6, scale: 1, easing: "ease-out-cubic" },
            ],
          });
        }),
      ]
    : [
        htmlElement({
          html: `<div style="width:100%;height:20px;border-radius:10px;background:${COLOR_LINE};"></div>`,
          x: 48,
          y: 470,
          width: 984,
          height: 20,
        }),
        htmlElement({
          html: `<div style="width:100%;height:20px;border-radius:10px;background:${COLOR_TEXT};"></div>`,
          x: 48,
          y: 480,
          width: Math.round((984 * fillPct) / 100),
          height: 20,
          anchor: { x: "left", y: "center" },
          keyframes: [
            { time: 0.4, scale: 0.02 },
            { time: 1.0, scale: 1, easing: "ease-out-cubic" },
          ],
        }),
        htmlElement({
          html: `<div style="width:984px;box-sizing:border-box;font-family:${FONT},Arial,sans-serif;font-size:22px;font-weight:500;color:${COLOR_DIM};">${escapeMovieText(tr ? "Çubuk uzunluğu değişimin büyüklüğünü gösterir" : "Bar length shows the size of the change")}</div>`,
          x: 48,
          y: 512,
          width: 984,
          height: 30,
        }),
      ];

  const queryY = hasPlatforms ? panelY + panelH + 28 : 580;
  const queryH = 220;
  const queryHtml = `<div style="width:984px;height:${queryH}px;box-sizing:border-box;padding:26px 34px;border:1px solid ${COLOR_LINE};border-radius:16px;background:${COLOR_CARD};font-family:${FONT},Arial,sans-serif;">
    <div style="font-size:22px;font-weight:600;letter-spacing:2px;color:${COLOR_DIM};">${escapeMovieText(tr ? "ARAMA SORGUSU" : "SEARCH QUERY")}</div>
    <div style="font-size:42px;font-weight:700;letter-spacing:-0.01em;color:${COLOR_TEXT};margin-top:10px;">${escapeMovieText(`“${draft.keyword}”`)}</div>
    <div style="font-size:22px;font-weight:500;color:${COLOR_MUTED};margin-top:14px;">${escapeMovieText(tr ? "Son 30 gün · arama verisi sinyali" : "Last 30 days · search data signal")}</div>
  </div>`;

  const footerY = 1360;
  const footerH = 180;
  const footerHtml = `<div style="width:984px;height:${footerH}px;box-sizing:border-box;padding:26px 34px;border:1px solid ${COLOR_LINE};border-radius:16px;background:${COLOR_BG};font-family:${FONT},Arial,sans-serif;">
    <div style="font-size:23px;font-weight:600;letter-spacing:2px;color:${COLOR_MUTED};">${escapeMovieText(tr ? "TAHMİNİ DEĞERLER · KOMİSYON DÜŞÜLMÜŞ" : "ESTIMATED VALUES · AFTER TYPICAL FEES")}</div>
    <div style="font-size:24px;font-weight:500;line-height:1.35;color:${COLOR_DIM};margin-top:14px;">${escapeMovieText(tr ? "Ölçüm değildir; fiyat ve marj radar tahminidir." : "Not measured; price and margin are radar estimates.")}</div>
  </div>`;

  const proofScene: Record<string, unknown> = {
    "background-color": COLOR_BG,
    duration: -1,
    transition: { style: "fade", duration: 0.25 },
    elements: [
      topBar(tr ? "03 · KANIT" : "03 · PROOF"),
      htmlElement({
        html: statHtml,
        x: 48,
        y: 140,
        width: 984,
        height: 250,
        keyframes: [
          { time: 0, opacity: 0, y: 164 },
          { time: 0.4, opacity: 1, y: 140, easing: "ease-out-cubic" },
          { time: 6.0, y: 132, easing: "linear" },
        ],
      }),
      // Katman 1: tek yatay bar grafiği (platform kârı; veri yoksa talep çubuğu).
      ...barElements,
      // Katman 2: arama sorgusu + veri penceresi notu.
      htmlElement({
        html: queryHtml,
        x: 48,
        y: queryY,
        width: 984,
        height: queryH,
        keyframes: [
          { time: 0.35, opacity: 0, y: queryY + 16 },
          { time: 0.65, opacity: 1, y: queryY, easing: "ease-out-cubic" },
          { time: 6.0, y: queryY - 8, easing: "linear" },
        ],
      }),
      htmlElement({
        html: footerHtml,
        x: 48,
        y: footerY,
        width: 984,
        height: footerH,
        keyframes: [
          { time: 0.55, opacity: 0 },
          { time: 0.9, opacity: 1, easing: "ease-out-cubic" },
        ],
      }),
      voiceElement(
        line(
          2,
          tr
            ? `Bu değişim son 30 günlük arama verisinden ölçüldü. Talep ${draft.stat} değişti.`
            : `This change is measured from the last 30 days of search data. Demand changed ${draft.stat}.`,
        ),
        draft.locale,
      ),
    ],
  };

  /* ---------- 4) KAPANIŞ / CTA ---------- */
  const compareLine = tr
    ? "Elle ~6 saat · Aroless ile ~5 dakika"
    : "~6 hours by hand · ~5 minutes with Aroless";
  const closingScene: Record<string, unknown> = {
    "background-color": "#000000",
    duration: -1,
    transition: { style: "fade", duration: 0.3 },
    elements: [
      textElement({
        text: brandHost,
        style: "001",
        fontFamily: FONT,
        fontSize: brandHost.length > 16 ? "10.5vw" : "13.5vw",
        fontWeight: "800",
        color: COLOR_TEXT,
        extraSettings: { "letter-spacing": "-0.03em" },
        keyframes: [
          { time: 0, opacity: 0, scale: 0.94 },
          { time: 0.4, opacity: 1, scale: 1, easing: "ease-out-cubic" },
        ],
        position: { position: "custom", x: 0, y: "32%", width: "100%" },
      }),
      textElement({
        text: tr ? "E-ticaret otomasyonu için tam analiz" : "Full analysis for e-commerce automation",
        style: "001",
        fontFamily: FONT,
        fontSize: "3.9vw",
        fontWeight: "500",
        color: COLOR_MUTED,
        keyframes: [
          { time: 0.25, opacity: 0, scale: 0.98 },
          { time: 0.6, opacity: 1, scale: 1, easing: "ease-out-cubic" },
        ],
        position: { position: "custom", x: 0, y: "44%", width: "100%" },
      }),
      htmlElement({
        html: `<div style="width:984px;height:96px;box-sizing:border-box;border:1px solid ${COLOR_LINE};border-radius:14px;background:${COLOR_CARD};display:flex;align-items:center;justify-content:center;font-family:${FONT},Arial,sans-serif;font-size:28px;font-weight:600;letter-spacing:0.3px;color:${COLOR_TEXT};font-variant-numeric:tabular-nums;white-space:nowrap;">${escapeMovieText(compareLine)}</div>`,
        x: 48,
        y: 1020,
        width: 984,
        height: 96,
        keyframes: [
          { time: 0.45, opacity: 0, scale: 0.97 },
          { time: 0.8, opacity: 1, scale: 1, easing: "ease-out-cubic" },
        ],
      }),
      htmlElement({
        html: `<div style="width:984px;height:60px;box-sizing:border-box;font-family:${FONT},Arial,sans-serif;font-size:24px;font-weight:500;letter-spacing:1px;color:${COLOR_DIM};display:flex;justify-content:space-between;align-items:center;">
          <span>${escapeMovieText(tr ? "Aroless AI · ürün zekâsı" : "Aroless AI · product intelligence")}</span>
          <span>${escapeMovieText(dateLabel)}</span>
        </div>`,
        x: 48,
        y: 1480,
        width: 984,
        height: 60,
        keyframes: [
          { time: 0.6, opacity: 0 },
          { time: 0.95, opacity: 1, easing: "ease-out-cubic" },
        ],
      }),
      voiceElement(
        line(
          3,
          tr
            ? "Bunu elle araştırmak yaklaşık 6 saat sürüyor. Aroless ile yaklaşık 5 dakikada bulabilirsin. Tam analiz için Aroless nokta tek."
            : "Finding this by hand takes about 6 hours. With Aroless, it takes about 5 minutes. Full analysis for e-commerce automation: Aroless dot tech.",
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
    // Düşük seviyeli arka plan müziği (~-26 dB): tüm video boyunca kısık çalar, sonda söner.
    elements: [
      {
        type: "audio",
        src: SOCIAL_MUSIC_URL,
        duration: -2,
        loop: -1,
        volume: 0.05,
        "fade-in": 0.5,
        "fade-out": 1.0,
      },
    ],
    scenes: [hookScene, productScene, proofScene, closingScene],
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
      priceLine: typeof d.priceLine === "string" ? d.priceLine : null,
      tableRows: Array.isArray(d.tableRows)
        ? d.tableRows
            .filter(
              (r): r is { label: string; value: string } =>
                !!r &&
                typeof r === "object" &&
                typeof (r as Record<string, unknown>)["label"] === "string" &&
                typeof (r as Record<string, unknown>)["value"] === "string",
            )
            .map((r) => ({ label: r.label, value: r.value }))
        : null,
      platforms: Array.isArray(d.platforms)
        ? d.platforms
            .filter((p): p is SocialPlatformProfit => {
              if (!p || typeof p !== "object") return false;
              const rec = p as Record<string, unknown>;
              const profit = Number(rec["profitUsd"]);
              return typeof rec["name"] === "string" && Number.isFinite(profit) && profit > 0;
            })
            .map((p) => ({ name: p.name, profitUsd: Math.round(Number(p.profitUsd)) }))
        : null,
      productImageUrl: typeof d.productImageUrl === "string" ? d.productImageUrl : null,
      narration: Array.isArray(d.narration)
        ? d.narration.filter((v): v is string => typeof v === "string")
        : [],
      movieVersion: Number.isFinite(Number(d.movieVersion)) ? Number(d.movieVersion) : 1,
      approvalEmailTo: typeof d.approvalEmailTo === "string" ? d.approvalEmailTo : null,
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
