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
export const SOCIAL_MOVIE_VERSION = 9;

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
  /** Seslendirme metni: sahnelerle aynı sırada 5 satır (kanca, ürün, yüzde, kanıt, çağrı). */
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
  }
  const platformSpoken = tr
    ? "Trendyol, Hepsiburada, Amazon ya da Etsy'de satsan, satış başına"
    : "Sell it on eBay, Etsy or Shopify and you keep";
  const platformSentence = platforms && platforms.length > 0
    ? tr
      ? ` ${platformSpoken} ${profitSpoken} kalır.`
      : ` ${platformSpoken} ${profitSpoken} per sale.`
    : "";

  // Seslendirme yazımı: "AI" harf harf okununca ("A-İ-İ") bozuk duyulduğu için
  // marka, okunuşuyla yazılır. Ekranda yine "Aroless AI" görünür.
  const spokenAi = tr ? "Aroless yapay zekası" : "Aroless ay eye";
  const spokenSite = tr ? "Aroless nokta tek" : "Aroless dot tech";
  const spoken = spokenDelta(best.momentumPct, locale);
  const narration = tr
    ? [
        `${spokenAi} bugün ne buldu? İşte cevabı! Bunu bulmak 6 saat sürerdi, Aroless'te 5 dakika!`,
        `İşte ürün: ${displayName}!${priceSpoken}`,
        `30 günde talep ${spoken}.${platformSentence}`,
        `Bunu elle bulmak 6 saat sürerdi. Aroless ile 5 dakikada. Tüm analiz sayfada.`,
        `Bunun gibi daha fazla ürün için ${spokenSite}.`,
      ]
    : [
        `What did ${spokenAi} find today? Here is the answer! Finding this takes 6 hours by hand. On Aroless: 5 minutes!`,
        `Meet the product: ${displayName}!${priceSpoken}`,
        `Demand in 30 days: ${spoken}.${platformSentence}`,
        `Finding this by hand takes about 6 hours. With ${spokenAi}: 5 minutes. Full analysis is on the page.`,
        `For more products like this, go to ${spokenSite}.`,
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
/** Enerjik arka plan müziği (JSON2Video arşivi); seslendirmenin altında kısık çalar. */
export const SOCIAL_MUSIC_URL =
  "https://cdn.json2video.com/assets/audios/uplifting-cinematic.mp3";
/** İngilizce Azure sesini daha canlı yapmak için SSML hız ve perde ayarı. */
const VOICE_PROSODY = 'rate="+12%" pitch="+8%"';
/**
 * Türkçe ses: ElevenLabs "Jason" (energetik, neşeli erkek, İstanbul Türkçesi).
 * Azure Ahmet robotik kalıyordu; ElevenLabs doğal ve heyecanlı konuşur.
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

/**
 * Sahne seslendirmesi: Türkçe erkek ElevenLabs (Jason) ya da İngilizce kadın
 * Azure (Emma) sesi. Türkçe ses düz metin alır (ElevenLabs SSML okumaz);
 * daha canlı ve duygulu konuşsun diye ElevenLabs ses ayarları (düşük stabilite,
 * stil, dil kodu) ve biraz hız verilir. İngilizce ses SSML ile hızlandırılıp
 * perdesi yükseltilir.
 */
function voiceElement(text: string, locale: SocialLocale): Record<string, unknown> {
  if (locale === "tr") {
    return {
      type: "voice",
      text: text.trim(),
      model: "elevenlabs",
      voice: SOCIAL_VOICE_TR,
      speed: 1.12,
      "model-settings": {
        language_code: "tr",
        voice_settings: {
          stability: 0.35,
          similarity_boost: 0.8,
          style: 0.45,
          use_speaker_boost: true,
        },
      },
      "extra-time": 0.4,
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
    "extra-time": 0.4,
  };
}

/** HTML/CSS ile çizilen grafik öğesi (veri tablosu, çubuk grafik, çıkartma). */
function htmlElement(opts: {
  html: string;
  x: number | string;
  y: number | string;
  width: number;
  height: number;
  anchor?: Record<string, unknown>;
  keyframes?: Record<string, unknown>[];
  wiggle?: Record<string, unknown>;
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
    ...(opts.wiggle ? { wiggle: opts.wiggle } : {}),
  };
}

/** Yumuşak ışık lekesi: arka planda süzülen renkli daire (boşluk hissini kırar). */
function blobHtml(color: string): string {
  return `<div style="width:100%;height:100vh;border-radius:50%;background:radial-gradient(circle at 40% 40%, ${color} 0%, transparent 70%);"></div>`;
}

/** Kutu içinde ortalanmış HTML parçası (çip, çubuk vb.). */
function boxHtml(inner: string, align = "center"): string {
  return `<div style="width:100%;height:100vh;display:flex;align-items:center;justify-content:${align};">${inner}</div>`;
}

/** Küçük, renkli bilgi çipi (yüzen etiket). */
function chipHtml(text: string, bg: string, color: string): string {
  return boxHtml(
    `<div style="padding:14px 30px;border-radius:999px;background:${bg};color:${color};font-family:Arial,Helvetica,sans-serif;font-size:30px;font-weight:900;letter-spacing:1px;border:4px solid ${COLOR_TEXT};box-shadow:0 10px 28px rgba(0,0,0,0.4);white-space:nowrap;">${escapeMovieText(text)}</div>`,
  );
}

/** Yuvarlak, hafif eğik çıkartma (merak/enerji için). */
function stickerHtml(text: string, bg: string, color: string): string {
  return `<div style="width:200px;height:200px;box-sizing:border-box;border-radius:50%;background:${bg};border:6px solid ${COLOR_TEXT};display:flex;align-items:center;justify-content:center;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:36px;font-weight:900;line-height:1.05;color:${color};box-shadow:0 12px 34px rgba(0,0,0,0.45);">${escapeMovieText(text)}</div>`;
}

/**
 * Taslağın dikey Reels videosunu (1080×1920) tarif eden JSON.
 * Sahneler: kanca → ürün fotoğrafı + ad → ölçülmüş yüzde → Aroless AI kanıtı → çağrı.
 * Her sahnede metin animasyonu (stil + keyframe), geçiş efekti, ürün fotoğrafı
 * ve seslendirme vardır. Sahne süresi seslendirmeye göre kendiliğinden ayarlanır.
 */
export function buildMovieJson(draft: SocialDraft): Record<string, unknown> {
  const tr = draft.locale === "tr";
  const up = draft.momentumPct >= 0;
  const kicker = tr ? "AROLESS AI BULDU" : "FOUND BY AROLESS AI";
  const subLine = up
    ? tr
      ? "30 GÜNDE TALEP ARTTI"
      : "DEMAND UP IN 30 DAYS"
    : tr
      ? "30 GÜNDE TALEP DÜŞTÜ"
      : "DEMAND DOWN IN 30 DAYS";
  const ctaTop = tr ? "BUNUN GİBİ DAHA FAZLA ÜRÜN İÇİN" : "MORE PRODUCTS LIKE THIS AT";
  const line = (i: number, fallback: string) => draft.narration?.[i] || fallback;
  const image = (draft.productImageUrl ?? "").trim();
  const imageUrl = /^https?:\/\//i.test(image) ? image : "";

  const pill = (opts: {
    text: string;
    bg: string;
    color: string;
    y: string;
    fontSize?: string;
    rotateFrom?: number;
    delay?: number;
  }): Record<string, unknown> =>
    textElement({
      text: opts.text,
      style: "001",
      fontFamily: "Roboto",
      fontSize: opts.fontSize ?? "3.4vw",
      fontWeight: "900",
      color: opts.color,
      extraSettings: {
        "background-color": opts.bg,
        "letter-spacing": "0.14em",
        padding: "12px 28px",
        "border-radius": "999px",
      },
      keyframes: [
        { time: opts.delay ?? 0, scale: 0.4, opacity: 0, rotate: opts.rotateFrom ?? -8 },
        {
          time: (opts.delay ?? 0) + 0.26,
          scale: 1.1,
          opacity: 1,
          rotate: 2,
          easing: "ease-out-back",
        },
        { time: (opts.delay ?? 0) + 0.4, scale: 1, rotate: 0, easing: "ease-out-cubic" },
        { time: (opts.delay ?? 0) + 1.3, scale: 1.06, easing: "ease-in-out-sine" },
        { time: (opts.delay ?? 0) + 1.9, scale: 1, easing: "ease-in-out-sine" },
      ],
      position: { position: "custom", x: 0, y: opts.y, width: "100%" },
    });

  // Arka planda yavaşça süzülen ışık lekesi: sahne boş görünmesin, hareket etsin.
  const blob = (opts: {
    color: string;
    x: number;
    y: number;
    size: number;
    driftX: number;
    driftY: number;
    opacity?: number;
  }): Record<string, unknown> =>
    htmlElement({
      html: blobHtml(opts.color),
      x: opts.x,
      y: opts.y,
      width: opts.size,
      height: opts.size,
      keyframes: [
        { time: 0, opacity: 0, scale: 0.7 },
        { time: 0.6, opacity: opts.opacity ?? 0.55, scale: 1, easing: "ease-out-cubic" },
        {
          time: 2.4,
          x: opts.x + opts.driftX,
          y: opts.y + opts.driftY,
          scale: 1.14,
          opacity: opts.opacity ?? 0.55,
          easing: "ease-in-out-sine",
        },
        {
          time: 5.2,
          x: opts.x - Math.round(opts.driftX * 0.4),
          y: opts.y - Math.round(opts.driftY * 0.4),
          scale: 1,
          opacity: opts.opacity ?? 0.55,
          easing: "ease-in-out-sine",
        },
      ],
    });

  // Sürekli kayan alt şerit: sahneler arasında akış sağlar.
  const ticker = (opts: {
    text: string;
    y: string;
    bg: string;
    color: string;
    delay?: number;
  }): Record<string, unknown> =>
    textElement({
      text: opts.text,
      style: "001",
      fontFamily: "Roboto",
      fontSize: "3vw",
      fontWeight: "900",
      color: opts.color,
      extraSettings: {
        "background-color": opts.bg,
        "letter-spacing": "0.12em",
        padding: "12px 0",
        "white-space": "nowrap",
      },
      keyframes: [
        { time: opts.delay ?? 0.15, opacity: 0, x: "6%" },
        { time: (opts.delay ?? 0.15) + 0.3, opacity: 1, x: "2%", easing: "ease-out-cubic" },
        { time: 7.5, opacity: 1, x: "-30%", easing: "linear" },
      ],
      position: { position: "custom", x: "6%", y: opts.y, width: "100%" },
    });

  const tickerTr = "AROLESS · HER GÜN YENİ ÜRÜN · AROLESS · HER GÜN YENİ ÜRÜN ·";
  const tickerEn = "AROLESS · NEW PRODUCTS DAILY · AROLESS · NEW PRODUCTS DAILY ·";
  const tickerText = tr ? tickerTr : tickerEn;
  const statChipText = draft.tableRows?.[1]?.value ?? (tr ? "HER GÜN YENİ" : "NEW DAILY");
  // Kanca karşılaştırması: elle araştırma ~6 saat, Aroless ile ~5 dakika.
  const compareLine = tr ? "ELLE 6 SAAT · AROLESS'TE 5 DAKİKA" : "6 HOURS MANUAL · 5 MIN ON AROLESS";

  const hookScene: Record<string, unknown> = {
    "background-color": COLOR_BG,
    duration: -1,
    elements: [
      blob({ color: "#2B4CFF", x: -180, y: 180, size: 860, driftX: 120, driftY: 90 }),
      blob({ color: COLOR_HOT, x: 480, y: 1180, size: 760, driftX: -110, driftY: -70, opacity: 0.4 }),
      // Ürünün bulanık ön izlemesi: merak uyandırır, yazının arkasında durur.
      ...(imageUrl
        ? [
            {
              type: "image",
              src: imageUrl,
              position: "custom",
              x: 190,
              y: 520,
              width: 700,
              height: 700,
              resize: "contain",
              duration: -2,
              keyframes: [
                { time: 0, opacity: 0, scale: 0.6, rotate: -12, blur: 18 },
                { time: 0.5, opacity: 0.32, scale: 1, rotate: -4, blur: 16, easing: "ease-out-cubic" },
                { time: 3.2, opacity: 0.32, scale: 1.08, rotate: 5, blur: 14, easing: "ease-in-out-sine" },
              ],
            },
          ]
        : []),
      pill({ text: kicker, bg: COLOR_YELLOW, color: COLOR_BG, y: "8%", rotateFrom: -8 }),
      // Köşede dönen çıkartma.
      htmlElement({
        html: stickerHtml(tr ? "BUGÜN\nYENİ" : "NEW\nTODAY", COLOR_HOT, COLOR_TEXT),
        x: 800,
        y: 250,
        width: 200,
        height: 200,
        keyframes: [
          { time: 0.1, scale: 0.2, opacity: 0, rotate: -30 },
          { time: 0.4, scale: 1.18, opacity: 1, rotate: 8, easing: "ease-out-back" },
          { time: 0.58, scale: 1, rotate: 6, easing: "ease-out-cubic" },
          { time: 1.4, rotate: -6, easing: "ease-in-out-sine" },
          { time: 2.2, rotate: 6, easing: "ease-in-out-sine" },
          { time: 3.0, rotate: -6, easing: "ease-in-out-sine" },
          { time: 3.8, rotate: 6, easing: "ease-in-out-sine" },
        ],
        wiggle: { angle: 2.5, distance: 3 },
      }),
      textElement({
        text: draft.hook,
        style: "005",
        fontFamily: "Anton",
        fontSize: tr ? "12vw" : "13vw",
        color: COLOR_YELLOW,
        shadow: "0 12px 38px rgba(0,0,0,0.6)",
        position: { position: "custom", x: 0, y: "27%", width: "100%" },
        keyframes: [
          { time: 0, scale: 0.45, rotate: -9, opacity: 0, blur: 10 },
          { time: 0.22, scale: 1.14, rotate: 4, opacity: 1, blur: 0, easing: "ease-out-back" },
          { time: 0.4, scale: 0.96, rotate: -3, easing: "ease-out-cubic" },
          { time: 0.58, scale: 1.06, rotate: 2, easing: "ease-in-out-sine" },
          { time: 0.8, scale: 1, rotate: 0, easing: "ease-out-cubic" },
          { time: 1.6, scale: 1.05, rotate: 1, easing: "ease-in-out-sine" },
          { time: 2.4, scale: 1, rotate: -1, easing: "ease-in-out-sine" },
          { time: 3.1, scale: 1.04, rotate: 0, easing: "ease-in-out-sine" },
          { time: 4.0, scale: 1.05, rotate: -1, easing: "ease-in-out-sine" },
          { time: 5.0, scale: 1, rotate: 1, easing: "ease-in-out-sine" },
        ],
        wiggle: { angle: 1.8, distance: 4 },
      }),
      pill({
        text: tr ? `BUGÜNÜN ÜRÜNÜ · TALEP ${draft.stat}` : `TODAY'S PICK · DEMAND ${draft.stat}`,
        bg: COLOR_HOT,
        color: COLOR_TEXT,
        y: "74%",
        fontSize: "3.1vw",
        rotateFrom: 8,
        delay: 0.18,
      }),
      // Kanca karşılaştırması: elle saatler süren araştırma, Aroless'te dakikalar.
      pill({
        text: compareLine,
        bg: COLOR_ACCENT,
        color: COLOR_BG,
        y: "64%",
        fontSize: "2.7vw",
        rotateFrom: -6,
        delay: 0.34,
      }),
      // Alt şerit: sürekli kayan yazı.
      ticker({ text: tickerText, y: "88%", bg: COLOR_YELLOW, color: COLOR_BG }),
      // Yüzen bilgi çipleri: talep ve fiyat bilgisi hareketle görünür.
      htmlElement({
        html: chipHtml(draft.stat, COLOR_YELLOW, COLOR_BG),
        x: 90,
        y: 1000,
        width: 380,
        height: 80,
        keyframes: [
          { time: 0.35, opacity: 0, scale: 0.4, y: 1060, rotate: -12 },
          { time: 0.7, opacity: 1, scale: 1.08, y: 1000, rotate: 5, easing: "ease-out-back" },
          { time: 0.86, scale: 1, rotate: -3, easing: "ease-out-cubic" },
          { time: 1.7, y: 976, rotate: 3, easing: "ease-in-out-sine" },
          { time: 2.7, y: 1004, rotate: -3, easing: "ease-in-out-sine" },
          { time: 3.7, y: 976, rotate: 3, easing: "ease-in-out-sine" },
          { time: 4.7, y: 1002, rotate: -2, easing: "ease-in-out-sine" },
        ],
      }),
      htmlElement({
        html: chipHtml(statChipText, COLOR_HOT, COLOR_TEXT),
        x: 620,
        y: 1030,
        width: 380,
        height: 80,
        keyframes: [
          { time: 0.5, opacity: 0, scale: 0.4, y: 1090, rotate: 12 },
          { time: 0.85, opacity: 1, scale: 1.08, y: 1030, rotate: -5, easing: "ease-out-back" },
          { time: 1.0, scale: 1, rotate: 3, easing: "ease-out-cubic" },
          { time: 1.85, y: 1006, rotate: -3, easing: "ease-in-out-sine" },
          { time: 2.85, y: 1034, rotate: 3, easing: "ease-in-out-sine" },
          { time: 3.85, y: 1008, rotate: -3, easing: "ease-in-out-sine" },
          { time: 4.85, y: 1032, rotate: 2, easing: "ease-in-out-sine" },
        ],
      }),
      voiceElement(
        line(
          0,
          tr
            ? "Aroless yapay zekası bugün ne buldu? İşte cevabı! Bunu bulmak 6 saat sürerdi, Aroless'te 5 dakika!"
            : "What did Aroless ay eye find today? Here is the answer! Finding this takes 6 hours by hand. On Aroless: 5 minutes!",
        ),
        draft.locale,
      ),
    ],
  };

  const rows = draft.tableRows?.length
    ? draft.tableRows
    : [{ label: tr ? "30 GÜNLÜK TALEP" : "30-DAY DEMAND", value: draft.stat }];
  const rowsHtml = rows
    .map(
      (r, i) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:${i === 0 ? "4px" : "14px"} 6px;border-bottom:1px solid rgba(255,255,255,0.12);">
      <span style="font-size:25px;font-weight:800;letter-spacing:1px;color:#C7D2E3;">${escapeMovieText(r.label)}</span>
      <span style="font-size:36px;font-weight:900;color:${i === 0 ? (up ? COLOR_YELLOW : COLOR_HOT) : COLOR_TEXT};">${escapeMovieText(r.value)}</span>
    </div>`,
    )
    .join("");
  const tableHtml = `<div style="width:900px;height:330px;box-sizing:border-box;padding:18px 30px;border-radius:30px;background:#0B0F1A;border:4px solid #FFE14D;font-family:Arial,Helvetica,sans-serif;">
    <div style="font-size:19px;font-weight:800;letter-spacing:3px;color:#FFE14D;margin-bottom:4px;">${escapeMovieText(tr ? "SAYILARLA ÜRÜN" : "THE NUMBERS")}</div>
    ${rowsHtml}
    <div style="margin-top:10px;font-size:18px;color:#9CA3AF;">${escapeMovieText(tr ? "Talep ölçüldü · fiyat ve marj tahmini" : "Demand measured · price & margin estimated")}</div>
  </div>`;

  const productScene: Record<string, unknown> = {
    "background-color": COLOR_CARD,
    duration: -1,
    transition: { style: "circleopen", duration: 0.5 },
    elements: [
      blob({ color: COLOR_YELLOW, x: -240, y: 420, size: 780, driftX: 130, driftY: 80, opacity: 0.28 }),
      blob({ color: "#2B4CFF", x: 520, y: 980, size: 820, driftX: -120, driftY: -80, opacity: 0.42 }),
      pill({
        text: tr ? "1/3 · İŞTE ÜRÜN" : "1/3 · MEET THE PRODUCT",
        bg: COLOR_YELLOW,
        color: COLOR_BG,
        y: "8%",
        rotateFrom: 8,
      }),
      // Köşede dönen talep çıkartması.
      htmlElement({
        html: stickerHtml(`${draft.stat}\n${tr ? "TALEP" : "DEMAND"}`, COLOR_HOT, COLOR_TEXT),
        x: 830,
        y: 200,
        width: 200,
        height: 200,
        keyframes: [
          { time: 0.2, scale: 0.2, opacity: 0, rotate: -28 },
          { time: 0.5, scale: 1.18, opacity: 1, rotate: 8, easing: "ease-out-back" },
          { time: 0.68, scale: 1, rotate: 6, easing: "ease-out-cubic" },
          { time: 1.5, rotate: -6, easing: "ease-in-out-sine" },
          { time: 2.3, rotate: 6, easing: "ease-in-out-sine" },
        ],
        wiggle: { angle: 2.5, distance: 3 },
      }),
      ...(imageUrl
        ? [
            {
              type: "image",
              src: imageUrl,
              position: "custom",
              x: 90,
              y: 225,
              width: 900,
              height: 640,
              resize: "contain",
              anchor: "bottom-center",
              duration: -2,
              keyframes: [
                { time: 0, scale: 0.3, rotate: -14, opacity: 0, blur: 12, y: 265 },
                { time: 0.45, scale: 1.08, rotate: 4, opacity: 1, blur: 0, y: 225, easing: "ease-out-back" },
                { time: 0.62, scale: 0.97, rotate: -2, easing: "ease-in-out-sine" },
                { time: 0.8, scale: 1.04, rotate: 2, easing: "ease-in-out-sine" },
                { time: 1.5, scale: 1, rotate: 0, y: 210, easing: "ease-in-out-sine" },
                { time: 2.3, scale: 1.07, rotate: -3, y: 232, easing: "ease-in-out-sine" },
                { time: 3.1, scale: 1.02, rotate: 2, y: 215, easing: "ease-in-out-sine" },
                { time: 4.2, scale: 1, rotate: -1, y: 225, easing: "ease-in-out-sine" },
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
          { time: 0.05, scale: 0.55, rotate: -5, opacity: 0 },
          { time: 0.35, scale: 1.1, rotate: 2, opacity: 1, easing: "ease-out-back" },
          { time: 0.5, scale: 0.98, rotate: -1, easing: "ease-out-cubic" },
          { time: 0.68, scale: 1.04, rotate: 1, easing: "ease-in-out-sine" },
          { time: 0.9, scale: 1, rotate: 0, easing: "ease-out-cubic" },
          { time: 1.8, scale: 1.04, easing: "ease-in-out-sine" },
          { time: 2.6, scale: 1, easing: "ease-in-out-sine" },
        ],
        wiggle: { angle: 1.2, distance: 3 },
        position: { position: "custom", x: 0, y: imageUrl ? "45%" : "38%", width: "100%" },
      }),
      // Sayısal veri tablosu: talep (ölçülmüş) + fiyat bandı ve marj (tahmini).
      htmlElement({
        html: tableHtml,
        x: 90,
        y: 1110,
        width: 900,
        height: 330,
        keyframes: [
          { time: 0.2, opacity: 0, scale: 0.72, rotate: -5, y: 1210 },
          { time: 0.52, opacity: 1, scale: 1.04, rotate: 1, y: 1110, easing: "ease-out-back" },
          { time: 0.68, scale: 1, rotate: 0, easing: "ease-out-cubic" },
          { time: 1.6, scale: 1.02, y: 1100, easing: "ease-in-out-sine" },
          { time: 2.4, scale: 1, y: 1112, easing: "ease-in-out-sine" },
          { time: 3.6, y: 1110, easing: "ease-in-out-sine" },
        ],
      }),
      ticker({ text: tickerText, y: "88%", bg: COLOR_YELLOW, color: COLOR_BG, delay: 0.4 }),
      voiceElement(
        line(1, tr ? `İşte ürün: ${draft.displayName}.` : `Meet the product: ${draft.displayName}.`),
        draft.locale,
      ),
    ],
  };

  const fillPct = Math.max(6, Math.min(100, Math.round(Math.abs(draft.momentumPct))));
  // Platform başına tahmini kâr (veri yoksa panel çizilmez; eski taslaklarda null olabilir).
  const platforms = (draft.platforms ?? []).filter(
    (p) => p && typeof p.name === "string" && Number.isFinite(p.profitUsd) && p.profitUsd > 0,
  );
  const hasPlatforms = platforms.length > 0;
  const maxProfit = hasPlatforms ? Math.max(...platforms.map((p) => p.profitUsd)) : 0;
  const meterY = hasPlatforms ? 580 : 1370;
  const meterH = hasPlatforms ? 170 : 210;
  const barY = meterY + 60;
  const subY = hasPlatforms ? "25%" : "62%";
  const meterHtml = `<div style="width:780px;height:${meterH}px;box-sizing:border-box;padding:20px 26px;border-radius:26px;background:#0B0F1A;font-family:Arial,Helvetica,sans-serif;">
    <div style="display:flex;justify-content:space-between;font-size:22px;font-weight:800;letter-spacing:1px;color:#C7D2E3;margin-bottom:14px;">
      <span>${escapeMovieText(tr ? "TALEBİN 30 GÜNLÜK DEĞİŞİMİ" : "30-DAY DEMAND CHANGE")}</span>
      <span style="color:${COLOR_YELLOW};">${escapeMovieText(draft.stat)}</span>
    </div>
    <div style="height:26px;border-radius:999px;background:rgba(11,15,26,0.22);overflow:hidden;">
      <div style="height:26px;width:${fillPct}%;border-radius:999px;background:${COLOR_YELLOW};opacity:0;"></div>
    </div>
    <div style="margin-top:12px;font-size:18px;color:#9CA3AF;">${escapeMovieText(tr ? "Çubuk uzunluğu değişimin büyüklüğünü gösterir" : "Bar length shows the size of the change")}</div>
  </div>`;

  // Platform kâr paneli: "bu platformda satsan ne kalır?" — yatay çubuklarla.
  const panelY = 790;
  const rowH = 90;
  const rowGap = 12;
  const rowStartY = panelY + 70;
  const panelH = hasPlatforms
    ? 24 + 28 + 18 + platforms.length * rowH + (platforms.length - 1) * rowGap + 24
    : 0;
  const panelHtml = hasPlatforms
    ? `<div style="width:940px;height:${panelH}px;box-sizing:border-box;padding:24px 30px;border-radius:30px;background:#0B0F1A;border:4px solid ${COLOR_YELLOW};font-family:Arial,Helvetica,sans-serif;box-shadow:0 18px 44px rgba(0,0,0,0.35);">
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:21px;font-weight:900;letter-spacing:2px;color:${COLOR_YELLOW};">${escapeMovieText(tr ? "BU PLATFORMDA SATSAN NE KALIR?" : "WHAT DO YOU KEEP PER SALE?")}</span>
      <span style="font-size:16px;font-weight:700;color:#9CA3AF;">${escapeMovieText(tr ? "tahmini · komisyon düşülmüş" : "estimated · after typical fees")}</span>
    </div>
  </div>`
    : "";
  const platformElements: Record<string, unknown>[] = hasPlatforms
    ? [
        htmlElement({
          html: panelHtml,
          x: 70,
          y: panelY,
          width: 940,
          height: panelH,
          keyframes: [
            { time: 0.1, opacity: 0, scale: 0.82, y: panelY + 50 },
            { time: 0.42, opacity: 1, scale: 1.03, y: panelY, easing: "ease-out-back" },
            { time: 0.58, scale: 1, easing: "ease-out-cubic" },
          ],
        }),
        ...platforms.map((p, i) => {
          const top = p.profitUsd === maxProfit;
          const barPct = Math.max(30, Math.round((p.profitUsd / maxProfit) * 100));
          const y = rowStartY + i * (rowH + rowGap);
          const delay = 0.5 + i * 0.16;
          const rowHtml = `<div style="width:880px;height:${rowH}px;box-sizing:border-box;padding:12px 20px;border-radius:18px;background:${top ? "rgba(255,225,77,0.14)" : "#141C2E"};border:2px solid ${top ? COLOR_YELLOW : "rgba(255,255,255,0.08)"};font-family:Arial,Helvetica,sans-serif;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span style="font-size:25px;font-weight:900;letter-spacing:1px;color:#F8FAFC;">${escapeMovieText(p.name.toLocaleUpperCase(tr ? "tr-TR" : "en-US"))}</span>
        <span style="font-size:28px;font-weight:900;color:${COLOR_YELLOW};">~$${p.profitUsd}<span style="font-size:17px;font-weight:700;color:#C7D2E3;"> ${escapeMovieText(tr ? "/ satış" : "/ sale")}</span></span>
      </div>
      <div style="height:16px;border-radius:999px;background:rgba(255,255,255,0.10);overflow:hidden;">
        <div style="height:16px;width:${barPct}%;border-radius:999px;background:linear-gradient(90deg, ${COLOR_ACCENT} 0%, ${COLOR_YELLOW} 100%);"></div>
      </div>
    </div>`;
          return htmlElement({
            html: rowHtml,
            x: 100,
            y,
            width: 880,
            height: rowH,
            keyframes: [
              { time: delay, opacity: 0, scale: 0.7, y: y + 24 },
              { time: delay + 0.28, opacity: 1, scale: 1.05, y, easing: "ease-out-back" },
              { time: delay + 0.42, scale: 1, easing: "ease-out-cubic" },
              { time: 2.0 + i * 0.12, y: y - 5, easing: "ease-in-out-sine" },
              { time: 3.0 + i * 0.12, y, easing: "ease-in-out-sine" },
              { time: 4.2 + i * 0.12, y: y - 4, easing: "ease-in-out-sine" },
              { time: 5.1 + i * 0.12, y, easing: "ease-in-out-sine" },
            ],
          });
        }),
      ]
    : [];

  const statScene: Record<string, unknown> = {
    "background-color": COLOR_ACCENT,
    duration: -1,
    transition: { style: "slideup", duration: 0.4 },
    elements: [
      blob({ color: "#FFFFFF", x: 240, y: 160, size: 820, driftX: -110, driftY: 90, opacity: 0.45 }),
      blob({ color: COLOR_YELLOW, x: -220, y: 1280, size: 900, driftX: 140, driftY: -70, opacity: 0.5 }),
      pill({
        text: tr ? "2/3 · SON 30 GÜN" : "2/3 · LAST 30 DAYS",
        bg: COLOR_BG,
        color: COLOR_TEXT,
        y: hasPlatforms ? "4%" : "12%",
        rotateFrom: -6,
      }),
      textElement({
        text: draft.stat,
        style: "012",
        fontFamily: "Anton",
        fontSize: hasPlatforms ? "26vw" : "30vw",
        color: COLOR_BG,
        ...(hasPlatforms
          ? { position: { position: "custom", x: 0, y: "7%", width: "100%" } }
          : {}),
        keyframes: [
          { time: 0, scale: 0.2, rotate: -16, opacity: 0, blur: 14 },
          { time: 0.28, scale: 1.22, rotate: 5, opacity: 1, blur: 0, easing: "ease-out-back" },
          { time: 0.44, scale: 0.95, rotate: -4, easing: "ease-out-cubic" },
          { time: 0.62, scale: 1.08, rotate: 3, easing: "ease-out-cubic" },
          { time: 0.8, scale: 1, rotate: 0, easing: "ease-out-cubic" },
          { time: 1.35, scale: 1.06, rotate: 2, easing: "ease-in-out-sine" },
          { time: 1.9, scale: 1, rotate: -2, easing: "ease-in-out-sine" },
          { time: 2.5, scale: 1.04, rotate: 2, easing: "ease-in-out-sine" },
          { time: 3.1, scale: 1, rotate: 0, easing: "ease-in-out-sine" },
          { time: 4.2, scale: 1.05, rotate: -2, easing: "ease-in-out-sine" },
          { time: 5.2, scale: 1, rotate: 0, easing: "ease-in-out-sine" },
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
        keyframes: [
          { time: 0.2, opacity: 0, scale: 0.7 },
          { time: 0.5, opacity: 1, scale: 1.06, easing: "ease-out-back" },
          { time: 0.68, scale: 1, easing: "ease-out-cubic" },
          { time: 1.6, scale: 1.04, easing: "ease-in-out-sine" },
          { time: 2.3, scale: 1, easing: "ease-in-out-sine" },
          { time: 4.0, scale: 1.04, easing: "ease-in-out-sine" },
          { time: 4.8, scale: 1, easing: "ease-in-out-sine" },
        ],
        position: { position: "custom", x: 0, y: subY, width: "100%" },
      }),
      // Değişimin büyüklüğünü gösteren panel (ölçülmüş yüzde).
      htmlElement({
        html: meterHtml,
        x: 150,
        y: meterY,
        width: 780,
        height: meterH,
        keyframes: [
          { time: 0.15, opacity: 0, scale: 0.8, y: meterY + 60 },
          { time: 0.5, opacity: 1, scale: 1.05, y: meterY, easing: "ease-out-back" },
          { time: 0.66, scale: 1, easing: "ease-out-cubic" },
          { time: 1.8, scale: 1.02, y: meterY - 8, easing: "ease-in-out-sine" },
          { time: 2.8, scale: 1, y: meterY + 2, easing: "ease-in-out-sine" },
          { time: 3.8, scale: 1.01, y: meterY - 4, easing: "ease-in-out-sine" },
          { time: 4.8, scale: 1, y: meterY, easing: "ease-in-out-sine" },
        ],
      }),
      // Çubuk soldan sağa doğru akıcı biçimde uzar (ölçülen yüzdeyle orantılı).
      htmlElement({
        html: boxHtml(
          `<div style="width:100%;height:26px;border-radius:999px;background:${COLOR_YELLOW};box-shadow:0 0 26px rgba(255,225,77,0.7);"></div>`,
        ),
        x: 176,
        y: barY,
        width: 728,
        height: 26,
        anchor: { x: "left", y: "center" },
        keyframes: [
          { time: 0.55, scale: 0.02 },
          { time: 0.7, scale: 0.02 },
          { time: 1.5, scale: 1, easing: "ease-out-back" },
          { time: 2.5, scale: 1.03, easing: "ease-in-out-sine" },
          { time: 3.3, scale: 1, easing: "ease-in-out-sine" },
          { time: 4.3, scale: 1.03, easing: "ease-in-out-sine" },
          { time: 5.1, scale: 1, easing: "ease-in-out-sine" },
        ],
      }),
      // "Bu platformda satsan ne kalır?" paneli: platformlar sırayla belirir.
      ...platformElements,
      ticker({ text: tickerText, y: "88%", bg: COLOR_BG, color: COLOR_YELLOW, delay: 0.35 }),
      voiceElement(
        line(2, tr ? `30 günde talep ${draft.stat} değişti.` : `Demand changed in 30 days: ${draft.stat}.`),
        draft.locale,
      ),
    ],
  };

  // Karşılaştırma kartı: elle araştırma (üstü çizili, kırmızı) vs Aroless AI (sarı, öne çıkan).
  const compareHtml = `<div style="width:760px;height:300px;box-sizing:border-box;padding:20px 26px;border-radius:30px;background:#0B0F1A;border:4px solid ${COLOR_ACCENT};font-family:Arial,Helvetica,sans-serif;box-shadow:0 18px 44px rgba(0,0,0,0.45);">
    <div style="font-size:21px;font-weight:900;letter-spacing:3px;color:${COLOR_ACCENT};margin-bottom:12px;">${escapeMovieText(tr ? "NE KADAR SÜRER?" : "HOW LONG DOES IT TAKE?")}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;padding:14px 20px;border-radius:18px;background:rgba(255,59,92,0.16);margin-bottom:12px;">
      <span style="font-size:24px;font-weight:800;letter-spacing:1px;color:#FFB3C0;">${escapeMovieText(tr ? "ELLE ARAŞTIRMA" : "MANUAL RESEARCH")}</span>
      <span style="font-size:36px;font-weight:900;color:#FF6B84;text-decoration:line-through;">${escapeMovieText(tr ? "~6 SAAT" : "~6 HOURS")}</span>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-radius:18px;background:${COLOR_YELLOW};box-shadow:0 0 32px rgba(255,225,77,0.55);">
      <span style="font-size:26px;font-weight:900;letter-spacing:1px;color:${COLOR_BG};">AROLESS AI</span>
      <span style="font-size:42px;font-weight:900;color:${COLOR_BG};">${escapeMovieText(tr ? "5 DAKİKA" : "5 MINUTES")}</span>
    </div>
  </div>`;

  const evidenceScene: Record<string, unknown> = {
    "background-color": COLOR_BG,
    duration: -1,
    transition: { style: "slideleft", duration: 0.4 },
    elements: [
      blob({ color: COLOR_YELLOW, x: 420, y: -180, size: 780, driftX: -120, driftY: 100, opacity: 0.32 }),
      blob({ color: COLOR_ACCENT, x: -240, y: 1160, size: 860, driftX: 130, driftY: -80, opacity: 0.45 }),
      // Süzülen büyük tırnak işareti: sahneye derinlik katar.
      textElement({
        text: "“”",
        style: "005",
        fontFamily: "Anton",
        fontSize: "44vw",
        color: COLOR_YELLOW,
        keyframes: [
          { time: 0, opacity: 0, scale: 0.6, rotate: -12, y: "2%" },
          { time: 0.5, opacity: 0.16, scale: 1, rotate: -4, y: "6%", easing: "ease-out-cubic" },
          { time: 2.2, opacity: 0.16, scale: 1.08, rotate: 4, y: "9%", easing: "ease-in-out-sine" },
          { time: 4.0, opacity: 0.16, scale: 1, rotate: -2, y: "6%", easing: "ease-in-out-sine" },
        ],
      }),
      pill({
        text: tr ? "3/3 · ARAMA VERİSİ" : "3/3 · SEARCH DATA",
        bg: COLOR_YELLOW,
        color: COLOR_BG,
        y: "6%",
        rotateFrom: 6,
      }),
      textElement({
        text: draft.evidence,
        style: "003",
        fontFamily: "Roboto",
        fontSize: "5.6vw",
        fontWeight: "800",
        color: COLOR_TEXT,
        keyframes: [
          { time: 0.1, opacity: 0, scale: 0.78, rotate: -5, blur: 10 },
          { time: 0.45, opacity: 1, scale: 1.04, rotate: 1, blur: 0, easing: "ease-out-back" },
          { time: 0.6, scale: 1, rotate: 0, easing: "ease-out-cubic" },
          { time: 1.5, scale: 1.04, easing: "ease-in-out-sine" },
          { time: 2.3, scale: 1, easing: "ease-in-out-sine" },
        ],
        position: { position: "custom", x: 0, y: "20%", width: "100%" },
      }),
      textElement({
        text: tr ? "Aroless AI ile bulundu" : "Found with Aroless AI",
        style: "001",
        fontFamily: "Roboto",
        fontSize: "3.8vw",
        fontWeight: "900",
        color: COLOR_TEXT,
        extraSettings: {
          "background-color": COLOR_HOT,
          color: COLOR_TEXT,
          "letter-spacing": "0.1em",
          padding: "12px 26px",
          "border-radius": "999px",
        },
        keyframes: [
          { time: 0.25, scale: 0.4, opacity: 0, rotate: 8 },
          { time: 0.55, scale: 1.12, opacity: 1, rotate: -3, easing: "ease-out-back" },
          { time: 0.72, scale: 1, rotate: 0, easing: "ease-out-cubic" },
          { time: 1.5, scale: 1.06, rotate: 1, easing: "ease-in-out-sine" },
          { time: 2.2, scale: 1, rotate: 0, easing: "ease-in-out-sine" },
        ],
        wiggle: { angle: 1.2, distance: 2 },
        position: { position: "custom", x: 0, y: "40%", width: "100%" },
      }),
      // Karşılaştırma kartı: boşluğu doldurur, süre farkını grafikle anlatır.
      htmlElement({
        html: compareHtml,
        x: 70,
        y: 940,
        width: 760,
        height: 300,
        keyframes: [
          { time: 0.3, opacity: 0, scale: 0.72, rotate: -4, y: 1010 },
          { time: 0.62, opacity: 1, scale: 1.04, rotate: 1, y: 940, easing: "ease-out-back" },
          { time: 0.78, scale: 1, rotate: 0, easing: "ease-out-cubic" },
          { time: 1.6, scale: 1.02, y: 926, easing: "ease-in-out-sine" },
          { time: 2.4, scale: 1, y: 944, easing: "ease-in-out-sine" },
          { time: 3.4, scale: 1.01, y: 932, easing: "ease-in-out-sine" },
          { time: 4.4, scale: 1, y: 940, easing: "ease-in-out-sine" },
        ],
      }),
      // Kartın yanında dönen "5 DK" çıkartması: ikinci bir hareket, gözü süreye çeker.
      htmlElement({
        html: stickerHtml(tr ? "5\nDK" : "5\nMIN", COLOR_HOT, COLOR_TEXT),
        x: 852,
        y: 1010,
        width: 200,
        height: 200,
        keyframes: [
          { time: 0.9, scale: 0.2, opacity: 0, rotate: -30 },
          { time: 1.2, scale: 1.18, opacity: 1, rotate: 8, easing: "ease-out-back" },
          { time: 1.38, scale: 1, rotate: 6, easing: "ease-out-cubic" },
          { time: 2.1, rotate: -6, easing: "ease-in-out-sine" },
          { time: 2.9, rotate: 6, easing: "ease-in-out-sine" },
          { time: 3.7, rotate: -4, easing: "ease-in-out-sine" },
        ],
        wiggle: { angle: 2.5, distance: 3 },
      }),
      textElement({
        text: tr ? "Analizin tamamı sayfada" : "Full analysis on the page",
        style: "001",
        fontFamily: "Roboto",
        fontSize: "3.2vw",
        fontWeight: "700",
        color: COLOR_ACCENT,
        keyframes: [
          { time: 0.5, opacity: 0, scale: 0.85 },
          { time: 0.8, opacity: 1, scale: 1.04, easing: "ease-out-back" },
          { time: 0.95, scale: 1, easing: "ease-out-cubic" },
          { time: 1.8, y: "70%", easing: "ease-in-out-sine" },
          { time: 2.8, y: "68%", easing: "ease-in-out-sine" },
        ],
        position: { position: "custom", x: 0, y: "68%", width: "100%" },
      }),
      ticker({ text: tickerText, y: "88%", bg: COLOR_YELLOW, color: COLOR_BG, delay: 0.3 }),
      voiceElement(
        line(
          3,
          tr
            ? "Bunu elle bulmak 6 saat sürerdi. Aroless ile 5 dakikada. Tüm analiz sayfada."
            : "Finding this by hand takes about 6 hours. With Aroless ay eye: 5 minutes. Full analysis is on the page.",
        ),
        draft.locale,
      ),
    ],
  };

  const ctaScene: Record<string, unknown> = {
    "background-color": COLOR_YELLOW,
    duration: -1,
    transition: { style: "smoothup", duration: 0.45 },
    elements: [
      blob({ color: COLOR_HOT, x: -260, y: 1180, size: 820, driftX: 120, driftY: -80, opacity: 0.3 }),
      blob({ color: "#FFFFFF", x: 420, y: -160, size: 760, driftX: -100, driftY: 90, opacity: 0.55 }),
      // Zıplayan aşağı oku: izleyiciyi bağlantıya yönlendirir.
      htmlElement({
        html: boxHtml(
          `<div style="width:120px;height:120px;border-radius:50%;background:${COLOR_BG};color:${COLOR_YELLOW};display:flex;align-items:center;justify-content:center;font-family:Arial,Helvetica,sans-serif;font-size:70px;font-weight:900;box-shadow:0 14px 34px rgba(0,0,0,0.35);">↓</div>`,
        ),
        x: 860,
        y: 1500,
        width: 120,
        height: 120,
        keyframes: [
          { time: 0.7, opacity: 0, scale: 0.4, y: 1500 },
          { time: 1.0, opacity: 1, scale: 1.12, y: 1500, easing: "ease-out-back" },
          { time: 1.2, scale: 1, y: 1480, easing: "ease-out-cubic" },
          { time: 1.9, y: 1540, easing: "ease-in-out-sine" },
          { time: 2.6, y: 1490, easing: "ease-in-out-sine" },
          { time: 3.3, y: 1535, easing: "ease-in-out-sine" },
          { time: 4.0, y: 1500, easing: "ease-in-out-sine" },
        ],
      }),
      ticker({ text: tickerText, y: "92%", bg: COLOR_BG, color: COLOR_YELLOW, delay: 0.7 }),
      textElement({
        text: ctaTop,
        style: "001",
        fontFamily: "Roboto",
        fontSize: "5vw",
        fontWeight: "900",
        color: COLOR_BG,
        extraSettings: { "letter-spacing": "0.04em" },
        keyframes: [
          { time: 0, opacity: 0, scale: 0.7, rotate: -4 },
          { time: 0.3, opacity: 1, scale: 1.08, rotate: 1, easing: "ease-out-back" },
          { time: 0.46, scale: 1, rotate: 0, easing: "ease-out-cubic" },
        ],
        position: { position: "custom", x: 0, y: "22%", width: "100%" },
      }),
      htmlElement({
        html: stickerHtml(tr ? "HER GÜN\nYENİ" : "NEW\nDAILY", COLOR_HOT, COLOR_TEXT),
        x: 810,
        y: 170,
        width: 200,
        height: 200,
        keyframes: [
          { time: 0.15, scale: 0.2, opacity: 0, rotate: -28 },
          { time: 0.45, scale: 1.18, opacity: 1, rotate: 8, easing: "ease-out-back" },
          { time: 0.62, scale: 1, rotate: 6, easing: "ease-out-cubic" },
          { time: 1.5, rotate: -6, easing: "ease-in-out-sine" },
          { time: 2.3, rotate: 6, easing: "ease-in-out-sine" },
        ],
        wiggle: { angle: 2.5, distance: 3 },
      }),
      textElement({
        text: "aroless.tech",
        style: "005",
        fontFamily: "Anton",
        fontSize: "15vw",
        color: COLOR_BG,
        keyframes: [
          { time: 0.1, scale: 0.3, opacity: 0, rotate: -12, blur: 12 },
          { time: 0.42, scale: 1.16, opacity: 1, rotate: 4, blur: 0, easing: "ease-out-back" },
          { time: 0.58, scale: 0.96, rotate: -3, easing: "ease-out-cubic" },
          { time: 0.76, scale: 1.07, rotate: 2, easing: "ease-out-cubic" },
          { time: 0.95, scale: 1, rotate: 0, easing: "ease-out-cubic" },
          { time: 1.6, scale: 1.05, rotate: -2, easing: "ease-in-out-sine" },
          { time: 2.2, scale: 1, rotate: 0, easing: "ease-in-out-sine" },
          { time: 2.8, scale: 1.04, rotate: 2, easing: "ease-in-out-sine" },
          { time: 3.4, scale: 1, rotate: 0, easing: "ease-in-out-sine" },
        ],
        wiggle: { angle: 1.4, distance: 3 },
      }),
      pill({
        text: tr ? "HEMEN İNCELE" : "CHECK IT OUT",
        bg: COLOR_BG,
        color: COLOR_YELLOW,
        y: "58%",
        rotateFrom: -6,
        delay: 0.4,
      }),
      pill({
        text: tr ? "KAYDET · PAYLAŞ" : "SAVE & SHARE",
        bg: COLOR_HOT,
        color: COLOR_TEXT,
        y: "80%",
        fontSize: "2.8vw",
        rotateFrom: 6,
        delay: 0.6,
      }),
      textElement({
        text: tr ? "Aroless AI · her gün yeni ürün" : "Aroless AI · new products daily",
        style: "001",
        fontFamily: "Roboto",
        fontSize: "3.8vw",
        fontWeight: "800",
        color: COLOR_BG,
        extraSettings: { "letter-spacing": "0.06em" },
        keyframes: [
          { time: 0.55, opacity: 0, scale: 0.8 },
          { time: 0.85, opacity: 1, scale: 1.05, easing: "ease-out-back" },
          { time: 1.0, scale: 1, easing: "ease-out-cubic" },
        ],
        position: { position: "custom", x: 0, y: "70%", width: "100%" },
      }),
      voiceElement(
        line(
          4,
          tr
            ? "Bunun gibi daha fazla ürün için Aroless nokta tek."
            : "For more products like this, go to Aroless dot tech.",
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
    // Film düzeyinde arka plan müziği: tüm video boyunca kısık çalar, sonda söner.
    elements: [
      {
        type: "audio",
        src: SOCIAL_MUSIC_URL,
        duration: -2,
        loop: -1,
        volume: 0.16,
        "fade-in": 0.5,
        "fade-out": 1.5,
      },
    ],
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
