/**
 * BÜYÜME MOTORU — MÜŞTERİ AVCISI (saf mantık; ağ/DB YOK).
 *
 * AMAÇ: Aroless her gün kendine yeni müşteri adayı bulsun. Bu dosya işin
 * "düşünme" kısmıdır: gelen herkese açık paylaşımları adaya çevirir, niyet
 * puanı verir, acı noktasını (angle) seçer, dilini anlar, iletişim adresini
 * ayıklar ve kişiye özel kısa mesajı yazar. Ağ çağrıları ve e-posta gönderimi
 * `hunter.server.ts` içindedir.
 *
 * KAYNAKLAR (ücretsiz, herkese açık, kimlik doğrulama istemeyen uçlar):
 *  - Hacker News (Algolia): "Ask HN" + satıcı/ürün soruları (story + comment)
 *  - Bluesky resmi API    : 152 sorgu ("my etsy shop", "what to sell", "ne satsam",
 *                           niş ürünler, satıcı vitrini, satıcı soruları) × 100 sonuç
 * Reddit canlı ölçümde 403 döndüğü için keşifte kullanılmaz; eski kayıtları
 * okuyabilmek için `parseRedditListing` yalnız geriye dönük uyumlulukta kalır.
 *
 * DÜRÜSTLÜK: Mesajda ölçülmemiş iddia yoktur. Ücretsiz katmanın gerçek sınırı
 * (2 tarama) açıkça yazılır ve "sonuç yoksa boş döner" sözü verilir.
 *
 * GİZLİLİK: Çıkış (opt-out) kaydı yalnız e-postanın SHA-256 özetini tutar;
 * ham adres tutulmaz. İletişim adresi yalnız paylaşımın kendisinde ya da
 * paylaşımda verilen herkese açık sitede yazılıysa kullanılır.
 */

import { normalizeEmail } from "./unsubscribe";

/** Aday kuyruğu (growth_state anahtarı). */
export const HUNTER_STATE_KEY = "growth:hunter:v1";
/** Son koşunun özeti (`/health` bunu okur). */
export const HUNTER_LAST_RUN_KEY = "growth:hunter:last:v1";
/** Çıkış yapan adreslerin SHA-256 özetleri. */
export const HUNTER_OPTOUT_KEY = "growth:hunter:optout:v1";
/** Bugünkü ilerleme (günlük hedefe kadar birden çok koşu sürer). */
export const HUNTER_DAY_KEY = "growth:hunter:day:v1";
/** Koşu kilidi: iki koşu aynı anda gönderim yapmasın. */
export const HUNTER_LOCK_KEY = "growth:hunter:lock:v1";

/** Kuyrukta tutulan en fazla aday sayısı (eski kayıtlar atılır). */
export const HUNTER_MAX_PROSPECTS = 800;
/** Tek seçimde eklenecek en fazla aday (günlük hedefin kalanıyla sınırlanır). */
export const HUNTER_DAILY_PROSPECT_LIMIT = 120;
/** Günlük hedef: her gün bulunması gereken en az yeni müşteri adayı. */
export const HUNTER_DAILY_TARGET = 150;
/** Günlük kayıt hedefi (Aroless'e gelen yeni hesap). Rapor ve panel bu hedefe göre ilerleme gösterir. */
export const SIGNUP_DAILY_TARGET = 150;
/**
 * Günlük üst sınır: hedef dolduktan sonra gün boyu ek aday toplama devam eder
 * (varsayılan 300; HUNTER_DAILY_MAX ile değişir). 95 e-postalık güvenli
 * gönderim için yeterli aday havuzu bırakır.
 */
export const HUNTER_DAILY_MAX = 300;
/** Aday sayılması için gereken en düşük niyet puanı (düşük kuyruk; yüksek puan önce gelir). */
export const HUNTER_MIN_SCORE = 22;
/** Koşuda denenecek keşif turu sayısı (sayfa/ sıralama çeşitlemesi). */
export const HUNTER_MAX_ROUNDS = 4;
/** Otomatik e-posta için gereken en düşük puan. */
export const HUNTER_AUTO_EMAIL_MIN_SCORE = 55;
/** Günlük otomatik e-posta tavanı (varsayılan 95; env ile değişir). */
export const HUNTER_DEFAULT_EMAIL_LIMIT = 95;
/** Günlük otomatik e-posta üst sınırı (env değeri bunun üstüne çıkamaz). */
export const HUNTER_MAX_EMAIL_LIMIT = 95;
/** Otomatik e-postadan sonra tek takip günü. */
export const HUNTER_FOLLOWUP_DAYS = 4;
/** Bu yaştan eski paylaşımlar aday olmaz (saat). */
export const HUNTER_LOOKBACK_HOURS = 168;
/** Özet e-postada gösterilen en fazla aday. */
export const HUNTER_DIGEST_LIMIT = 12;

export type HunterSource =
  | "reddit"
  | "hackernews"
  | "bluesky"
  | "mastodon"
  | "web"
  | "youtube"
  | "gumroad"
  | "etsyforum"
  | "shopifyforum"
  | "wixforum"
  | "wooforum";

export const HUNTER_SOURCE_LABEL: Record<HunterSource, string> = {
  reddit: "Reddit",
  hackernews: "Hacker News",
  bluesky: "Bluesky",
  mastodon: "Mastodon",
  web: "Web araması",
  youtube: "YouTube",
  gumroad: "Gumroad",
  etsyforum: "Etsy Forumu",
  shopifyforum: "Shopify Forumu",
  wixforum: "Wix Forumu",
  wooforum: "WooCommerce Forumu",
};

/** Keşifte kullanılan kaynaklar (düşük değerli sosyal kaynaklar kapalı). */
export const HUNTER_ACTIVE_SOURCES: HunterSource[] = [
  "web",
  "etsyforum",
  "shopifyforum",
  "wixforum",
  "wooforum",
  "youtube",
];

export type HunterLanguage = "tr" | "en";

export type HunterAngle =
  | "product-idea"
  | "product-research"
  | "pricing-margin"
  | "ads-creative"
  | "store-fix"
  | "trend"
  | "general";

export type HunterSignalId =
  | "product-idea"
  | "product-research"
  | "platform-seller"
  | "seller-owner"
  | "pain"
  | "question"
  | "first-person"
  | "contact"
  | "own-shop"
  | "fresh"
  | "engaged"
  | "self-promo"
  | "service-ad"
  | "no-intent"
  | "old";

export const HUNTER_SIGNAL_LABEL: Record<HunterSignalId, string> = {
  "product-idea": "ürün arıyor",
  "product-research": "ürün araştırması",
  "platform-seller": "satıcı / pazaryeri",
  "seller-owner": "kendi mağazası var",
  pain: "marj / acı noktası",
  question: "soru soruyor",
  "first-person": "kendi mağazası",
  contact: "iletişim var",
  "own-shop": "kendi mağaza sitesi var",
  fresh: "taze paylaşım",
  engaged: "etkileşim var",
  "self-promo": "kendini tanıtıyor",
  "service-ad": "hizmet reklamı",
  "no-intent": "satıcı/ürün niyeti yok",
  old: "eski paylaşım",
};

export type RawProspect = {
  id: string;
  source: HunterSource;
  url: string;
  author: string | null;
  community: string;
  title: string;
  text: string;
  createdAt: string;
  engagement: number;
};

export type HunterScore = {
  score: number;
  signals: HunterSignalId[];
  angle: HunterAngle;
  language: HunterLanguage;
};

export type ProspectStatus = "new" | "ready" | "emailed" | "followup_sent";

export type Prospect = RawProspect & {
  foundDay: string;
  snippet: string;
  language: HunterLanguage;
  score: number;
  signals: HunterSignalId[];
  angle: HunterAngle;
  contactEmail: string | null;
  contactSource: "post" | "site" | null;
  contactSite: string | null;
  status: ProspectStatus;
  emailedAt?: string;
  emailTo?: string;
  followupDueAt?: string;
  followupSentAt?: string;
  note?: string | null;
};

export type HunterState = {
  prospects: Prospect[];
  /** Daha önce e-posta gönderilmiş adreslerin özetleri (aynı adrese ikinci kez yazılmaz). */
  contactedEmails: { hash: string; at: string }[];
};

export type HunterLastRun = {
  ok: boolean;
  day: string;
  found: number;
  newCount: number;
  emailed: number;
  followups: number;
  ready: number;
  digestSent: boolean;
  note: string | null;
  ranAt: string | null;
  /** Bugün toplam bulunan aday (günlük hedef ilerlemesi). */
  dayCount?: number;
  /** Bugünkü hedef. */
  target?: number;
  /** Bugün Aroless'e gelen yeni kayıt sayısı (okunamadıysa null). */
  signupsToday?: number | null;
};

/** Günlük keşif ilerlemesi: hedefe ulaşana kadar koşular arasında korunur. */
export type HunterDayState = {
  day: string;
  scanned: number;
  newCount: number;
  emailed: number;
  followups: number;
  rounds: number;
  digestSent: boolean;
  /** Admin paneline günlük bildirim yazıldı mı? */
  notified: boolean;
  /** Son okunan günlük kayıt sayısı (Aroless'e gelen yeni hesap). */
  signups?: number;
};

export type HunterMessage = { subject: string; body: string };

export type HunterRequest = {
  source: HunterSource;
  key: string;
  url: string;
  headers?: Record<string, string>;
  /** Yanıt JSON değil HTML ise "html". */
  format?: "html";
};

/* --------------------------------------------------------------- İstekler */

/**
 * CANLI ÖLÇÜM (2026-12): Reddit, Vercel/veri merkezi IP'lerinden 403 döndürüyor;
 * bu yüzden keşif iki herkese açık ve güvenilir kaynağa dayanır:
 *   - Hacker News Algolia: 16 sorgu × (story + comment), sayfa başına 100 sonuç
 *   - Bluesky: resmi `api.bsky.app` ucu (public.api.bsky.app 403 döndü),
 *     152 sorgu × 100 sonuç; `since` sayesinde yalnız taze paylaşımlar.
 * 3 tur: 72 saat (latest) → 7 gün (top) → 24 saat (latest).
 */
/** Mastodon hashtag'leri (ilk turda bir kez sorgulanır, 40 sonuç). */
const MASTODON_TAGS = [
  "etsy",
  "shopify",
  "handmade",
  "smallbusiness",
  "ecommerce",
  "printondemand",
  "woocommerce",
  "dropshipping",
  "artshop",
  "etsyseller",
  "smallshop",
  "shopupdate",
  "newlisting",
  "gumroad",
  "redbubble",
  "digitalproducts",
  "seller",
  "onlineshop",
  "artistshop",
  "shoplink",
  "stickers",
  "plush",
  "zine",
  "candles",
  "jewelry",
  "crochet",
  "pottery",
  "illustration",
  "shop",
  "smallbiz",
  "shopsmall",
  "supportsmallbusiness",
  "handmadebusiness",
  "etsyfinds",
  "etsyshop",
  "makersgonnamake",
  "artprint",
  "artprints",
  "printsforsale",
  "mastoart",
  "portfolioday",
  "commissions",
  "artforsale",
  "shoplocal",
  "storefront",
  "crafts",
  "maker",
  "artists",
];

/** Mastodon sunucuları: herkese açık etiket zaman tünelleri (kimlik doğrulamasız). */
const MASTODON_INSTANCES = ["mastodon.social", "mastodon.online"];
/** Ek sunucularda yalnız yüksek verimli çekirdek etiketler taranır. */
const MASTODON_EXTRA_INSTANCES = [
  "mastodon.world",
  "fosstodon.org",
  "mas.to",
  "mastodonapp.uk",
];
const MASTODON_CORE_TAGS = [
  "etsy",
  "shopify",
  "handmade",
  "smallbusiness",
  "ecommerce",
  "printondemand",
  "smallshop",
  "shopupdate",
  "newlisting",
  "gumroad",
  "redbubble",
  "digitalproducts",
  "onlineshop",
  "artshop",
  "shoplink",
  "mastoart",
  "artforsale",
  "commissions",
  "smallbiz",
  "shopsmall",
];

/**
 * Web araması (Seznam, anahtarsız): mağaza iletişim sayfaları. `site:` sorguları
 * gerçek mağazaları getirir; her turda sonraki sonuç sayfası okunur (~10 sonuç).
 * Etsy, Shopify, Payhip gibi platformların kendi sayfaları ayrıştırıcıda elenir.
 */
const WEB_QUERIES = [
  'site:myshopify.com "contact"',
  'site:myshopify.com/pages/contact',
  'site:myshopify.com "contact us" email',
  'site:payhip.com "contact"',
  'site:square.site "contact"',
  'site:bigcartel.com "contact"',
  'site:mybigcommerce.com "contact"',
  'site:ecwid.com "contact"',
  // Genişletme: diğer mağaza platformları ve iletişim sayfası kalıpları.
  'site:wixsite.com "contact"',
  'site:weebly.com "contact"',
  'site:square.site "shop"',
  '"powered by squarespace" "contact"',
  'myshopify.com "contact us" email',
];

/** Etsy Forumu: ana sayfa öne çıkan konular + Seznam site: sorguları. */
const ETSY_FORUM_HOME_URL = "https://community.etsy.com/";
const ETSY_FORUM_QUERIES = [
  'site:community.etsy.com "etsy shop"',
  'site:community.etsy.com "no sales"',
  'site:community.etsy.com "first sale"',
  'site:community.etsy.com "shop critique"',
];

/** Wix Studio Forumu (Discourse JSON araması): son konular, en yeni önce. */
const WIX_FORUM_QUERIES = [
  "no sales",
  "zero sales",
  "not selling",
  "no traffic",
  "store critique",
  "first sale",
  "what to sell",
  "product research",
  "low sales",
  "not getting orders",
  "online store",
  "wix store",
];

/** Shopify Forumu (Discourse JSON araması): son konular, en yeni önce. */
const SHOPIFY_FORUM_QUERIES = [
  "no sales",
  "zero sales",
  "not selling",
  "no traffic",
  "store critique",
  "first sale",
  "what to sell",
  "product research",
  "low sales",
  "not getting orders",
];

/**
 * YouTube: her tur 6 sorgu; yükleme tarihine göre en yeni videolar (son 7 gün).
 * Küçük satıcılar "my etsy shop", "my shopify store" videolarında mağaza
 * bağlantısını ve iletişim adresini açıklamaya yazar.
 */
const YOUTUBE_QUERY_ROUNDS: string[][] = [
  [
    "my etsy shop",
    "opening my etsy shop",
    "my shopify store",
    "new etsy shop",
    "etsy shop tour",
    "shopify store tour",
  ],
  [
    "my online store",
    "starting my etsy shop",
    "my etsy store",
    "launching my shopify store",
    "handmade shop launch",
    "small business shop update",
  ],
  [
    "my etsy shop update",
    "new shopify store",
    "small shop owner",
    "etsy seller vlog",
    "shopify small business",
    "handmade business shop",
  ],
  [
    "my etsy shop launch",
    "shop my new collection",
    "opened my online store",
    "etsy shop prep",
    "my small shop",
    "digital products shopify",
  ],
];

/**
 * Gumroad keşfi: dijital ürün satıcıları (dikiş kalıbı, planner, sanat baskı,
 * presets...). Kurs/şablon satan "para kazanma" ürünleri puanlamada elenir.
 */
const GUMROAD_QUERY_ROUNDS: string[][] = [
  [
    "sewing pattern",
    "digital planner",
    "crochet pattern",
    "lightroom presets",
    "printable art",
    "sticker sheet",
  ],
  [
    "art print",
    "embroidery pattern",
    "svg cut file",
    "knitting pattern",
    "procreate brushes",
    "coloring page",
  ],
  [
    "jewelry design",
    "clipart",
    "wall art",
    "font",
    "texture pack",
    "watercolor",
  ],
  ["animation", "canvas", "worksheet", "presets", "planner", "patterns"],
];

const HN_QUERIES = [
  "dropshipping",
  "shopify",
  "ecommerce",
  "what to sell",
  "etsy seller",
  "amazon seller",
  "print on demand",
  "tiktok shop",
  "product ideas",
  "my store",
  "shopify store",
  "Ask HN shopify",
  "Ask HN ecommerce",
  "Ask HN selling online",
  "Ask HN product ideas",
  "Ask HN dropshipping",
];

/**
 * Bluesky sorguları 3 katmana ayrılır:
 *  - satıcının kendi mağazası ("my etsy shop", "my online store" ...)
 *  - pazaryeri/ürün niyeti ("what to sell", "shopify help", "etsy fees" ...)
 *  - niş ürün kategorileri ("etsy" stickers, "art prints", "redbubble" ...)
 * Günlük 95 hedefi için geniş havuz; reklam/ajans içerikleri puanlamada elenir.
 */
const BLUESKY_QUERIES = [
  '"my etsy shop"',
  '"my etsy store"',
  '"in my etsy shop"',
  '"etsy shop"',
  '"etsy seller"',
  '"etsy listing"',
  '"new listing"',
  '"shop update"',
  '"small shop"',
  '"my shop"',
  '"my store"',
  '"my online store"',
  '"our online store"',
  '"my shopify"',
  '"shopify store"',
  '"online store"',
  '"woocommerce"',
  '"tiktok shop"',
  '"print on demand"',
  '"amazon fba"',
  '"dropshipping"',
  '"dropshipper"',
  '"gumroad"',
  '"kdp"',
  '"redbubble"',
  '"printables"',
  '"digital download" etsy',
  '"art print" etsy',
  '"crochet" etsy',
  '"jewelry" etsy',
  '"candle" etsy',
  '"soap" etsy',
  '"vintage" etsy',
  '"t-shirt" etsy',
  '"mug" etsy',
  '"wall art" etsy',
  '"planner" etsy',
  '"what to sell"',
  '"winning product"',
  '"product research"',
  '"product ideas"',
  '"shopify help"',
  '"etsy help"',
  '"dropshipping help"',
  '"amazon seller help"',
  '"woocommerce help"',
  '"no sales" shopify',
  '"sales dropped"',
  '"etsy fees"',
  '"opening my etsy shop"',
  '"starting an etsy shop"',
  '"supplier"',
  '"find a supplier"',
  '"product supplier"',
  '"etsy ads"',
  '"shopify ads"',
  '"shopify theme"',
  '"conversion rate"',
  '"abandoned cart"',
  '"email marketing" shopify',
  '"klaviyo"',
  '"meta ads"',
  '"facebook ads" ecommerce',
  '"helium 10"',
  '"jungle scout"',
  '"trendyol"',
  '"hepsiburada"',
  '"e-ticaret"',
  '"ne satsam"',
  '"hangi ürün"',
  '"ürün araştırma"',
  '"tedarikçi"',
  '"toptan"',
  '"mağaza"',
  '"satıcı"',
  '"shopify" türkiye',
  '"eticaret"',
  '"online satış"',
  '"new in my shop"',
  '"in my shop"',
  '"etsy" stickers',
  '"etsy" plush',
  '"etsy" necklace',
  '"etsy" printable',
  '"etsy" digital',
  '"ko-fi shop"',
  '"bigcartel"',
  '"depop"',
  '"poshmark seller"',
  '"redbubble" shop',
  '"gumroad" template',
  '"digital products"',
  '"notion templates"',
  '"shop link"',
  '"store link"',
  '"small business" etsy',
  '"link in bio"',
  '"ko-fi"',
  '"art prints"',
  '"stickers"',
  '"keychain"',
  '"zine"',
  '"plush"',
  '"store" art',
  '"merch"',
  '"small business" shop',
  // Satıcı vitrini ve Etsy listing/paylaşım sorguları (günlük 95 için ek hacim)
  '"etsy.com/shop"',
  '"etsy.com"',
  '"etsy printable"',
  '"etsy crochet"',
  '"etsy earrings"',
  '"etsy digital"',
  '"etsy planner"',
  '"etsy template"',
  '"etsy sale"',
  '"etsy jewelry"',
  '"etsy shirt"',
  '"etsy art print"',
  '"art shop"',
  '"shop small"',
  '"new in shop"',
  '"new in store"',
  '"now in my shop"',
  '"available in my shop"',
  '"sticker shop"',
  '"digital planner"',
  '"new collection"',
  '"made to order"',
  // Dijital/POD satıcı vitrinleri ve yeni ürün duyuruları
  '"payhip.com"',
  '"gumroad.com"',
  '"redbubble.com"',
  '"teepublic.com"',
  '"society6.com"',
  '"zazzle.com"',
  '"ko-fi.com"',
  '"new stickers"',
  '"new prints"',
  '"new plush"',
  '"my new sticker"',
  '"my new print"',
  '"my new plush"',
  '"restock"',
  '"store update"',
  '"print shop"',
  '"digital shop"',
  '"etsy"',
  '"digital download"',
  '"small business"',
  '"new drop"',
  '"limited edition"',
  '"pre-order"',
  '"preorder"',
  '"free shipping"',
  '"discount code"',
  '"my new product"',
  '"just launched"',
  '"now available"',
  '"commissions open"',
  '"commission open"',
  '"custom orders"',
];

/**
 * Keşif istekleri. `round` 0..2 arası turları çeşitlendirir:
 *  - 0: son 72 saat, en yeni
 *  - 1: son 7 gün, en çok etkileşim alanlar (top) — farklı paylaşımlar
 *  - 2: son 24 saat, en yeni
 *  - 3: son 24 saat, en çok etkileşim alanlar (top)
 * İlk tur ayrıca Mastodon etiket zaman tünellerini de çağırır (2 tam + 4 çekirdek sunucu).
 */
export function buildHunterRequests(round = 0, now = Date.now()): HunterRequest[] {
  const r = Math.max(0, Math.min(HUNTER_MAX_ROUNDS - 1, Math.floor(round)));
  const windowHours = r === 0 ? 72 : r === 1 ? HUNTER_LOOKBACK_HOURS : 24;
  const sinceMs = now - windowHours * 3_600_000;
  const active = new Set<HunterSource>(HUNTER_ACTIVE_SOURCES);
  const out: HunterRequest[] = [];
  if (active.has("hackernews")) {
    const hnSince = Math.floor(sinceMs / 1000);
    for (const q of HN_QUERIES) {
      for (const tags of ["story", "comment"] as const) {
        out.push({
          source: "hackernews",
          key: `hn:r${r}:${tags}:${q}`,
          url: `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(q)}&tags=${tags}&hitsPerPage=100&page=${r}&numericFilters=created_at_i>${hnSince}`,
        });
      }
    }
  }
  if (active.has("bluesky")) {
    const bskySince = new Date(sinceMs).toISOString();
    const bskySort = r === 1 || r === 3 ? "top" : "latest";
    for (const q of BLUESKY_QUERIES) {
      out.push({
        source: "bluesky",
        key: `bluesky:r${r}:${q}`,
        url: `https://api.bsky.app/xrpc/app.bsky.feed.searchPosts?q=${encodeURIComponent(q)}&limit=100&sort=${bskySort}&since=${encodeURIComponent(bskySince)}`,
      });
    }
  }
  // Mastodon: herkese açık hashtag zaman tünelleri (kimlik doğrulamasız).
  // İlk turda bir kez çağrılır; her etiket son 40 paylaşımı döndürür.
  if (active.has("mastodon") && r === 0) {
    for (const host of MASTODON_INSTANCES) {
      for (const tag of MASTODON_TAGS) {
        out.push({
          source: "mastodon",
          key: `mastodon:r0:${host}:${tag}`,
          url: `https://${host}/api/v1/timelines/tag/${encodeURIComponent(tag)}?limit=40`,
        });
      }
    }
    for (const host of MASTODON_EXTRA_INSTANCES) {
      for (const tag of MASTODON_CORE_TAGS) {
        out.push({
          source: "mastodon",
          key: `mastodon:r0:${host}:${tag}`,
          url: `https://${host}/api/v1/timelines/tag/${encodeURIComponent(tag)}?limit=40`,
        });
      }
    }
  }
  // Web araması (Seznam, anahtarsız): her turda sonraki sonuç sayfası.
  if (active.has("web")) {
    for (const q of WEB_QUERIES) {
      out.push({
        source: "web",
        key: `web:r${r}:${q}`,
        url: `https://search.seznam.cz/?q=${encodeURIComponent(q)}&from=${r * 10}`,
        headers: { "Accept-Language": "en-US,en;q=0.9" },
        format: "html",
      });
    }
  }
  // YouTube: yükleme tarihine göre en yeni videolar (son 7 gün).
  if (active.has("youtube")) {
    for (const q of YOUTUBE_QUERY_ROUNDS[r] ?? []) {
      out.push({
        source: "youtube",
        key: `youtube:r${r}:${q}`,
        url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=CAISBAgCEAE%3D&hl=en&gl=US`,
        headers: { "Accept-Language": "en-US,en;q=0.9" },
        format: "html",
      });
    }
  }
  // Gumroad keşfi: dijital ürün satıcıları.
  if (active.has("gumroad")) {
    for (const q of GUMROAD_QUERY_ROUNDS[r] ?? []) {
      out.push({
        source: "gumroad",
        key: `gumroad:r${r}:${q}`,
        url: `https://gumroad.com/discover?query=${encodeURIComponent(q)}`,
        format: "html",
      });
    }
  }
  // Etsy Forumu: ilk turda ana sayfa (öne çıkan konular), her turda Seznam sorguları.
  if (active.has("etsyforum")) {
    if (r === 0) {
      out.push({
        source: "etsyforum",
        key: "etsyforum:r0:home",
        url: ETSY_FORUM_HOME_URL,
        headers: { "Accept-Language": "en-US,en;q=0.9" },
        format: "html",
      });
    }
    for (const q of ETSY_FORUM_QUERIES) {
      out.push({
        source: "etsyforum",
        key: `etsyforum:r${r}:${q}`,
        url: `https://search.seznam.cz/?q=${encodeURIComponent(q)}&from=${r * 10}`,
        headers: { "Accept-Language": "en-US,en;q=0.9" },
        format: "html",
      });
    }
  }
  const forumAfter = new Date(now - HUNTER_LOOKBACK_HOURS * 3_600_000).toISOString().slice(0, 10);
  // Shopify Forumu: Discourse arama JSON'u (son 7 günde açılan konular).
  // Arama ucu hız sınırı koyar (429); her tur sorguların yalnız bir dilimi
  // sorulur, kalanlar sonraki turlarda tamamlanır.
  if (active.has("shopifyforum")) {
    for (const q of SHOPIFY_FORUM_QUERIES.filter((_, i) => i % HUNTER_MAX_ROUNDS === r)) {
      out.push({
        source: "shopifyforum",
        key: `shopifyforum:r${r}:${q}`,
        url: `https://community.shopify.com/search.json?q=${encodeURIComponent(`${q} after:${forumAfter} order:latest`)}&page=${r + 1}`,
        headers: { "Accept-Language": "en-US,en;q=0.9" },
      });
    }
  }
  // Wix Studio Forumu: Discourse arama JSON'u (son 7 günde açılan konular).
  // Shopify Forumu gibi tur başına sorguların bir dilimi sorulur (429 önlemi).
  if (active.has("wixforum")) {
    for (const q of WIX_FORUM_QUERIES.filter((_, i) => i % HUNTER_MAX_ROUNDS === r)) {
      out.push({
        source: "wixforum",
        key: `wixforum:r${r}:${q}`,
        url: `https://forum.wixstudio.com/search.json?q=${encodeURIComponent(`${q} after:${forumAfter} order:latest`)}&page=${r + 1}`,
        headers: { "Accept-Language": "en-US,en;q=0.9" },
      });
    }
  }
  // WooCommerce Forumu: WordPress.org destek akışı (RSS, son konular).
  if (active.has("wooforum")) {
    out.push({
      source: "wooforum",
      key: `wooforum:r${r}`,
      url: `https://wordpress.org/support/plugin/woocommerce/feed/?paged=${r + 1}`,
      headers: { "Accept-Language": "en-US,en;q=0.9" },
      format: "html",
    });
  }
  return out;
}

/* ---------------------------------------------------------------- Ayrıştır */

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function clean(value: unknown, max = 4000): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function isoFromSeconds(value: unknown): string {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "";
  // Reddit bazen milisaniye verir; saniye aralığına indir.
  const ms = n > 1e12 ? n : n * 1000;
  return new Date(ms).toISOString();
}

function isoFromText(value: unknown): string {
  const s = String(value ?? "").trim();
  if (!s) return "";
  const ms = Date.parse(s);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : "";
}

function stripHtml(value: string): string {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

/** Reddit arama JSON'u → ham adaylar. Bozuk girdi boş listeye düşer. */
export function parseRedditListing(json: unknown): RawProspect[] {
  const root = asRecord(json);
  const data = asRecord(root?.["data"]);
  const children = Array.isArray(data?.["children"]) ? data!["children"] : [];
  const out: RawProspect[] = [];
  for (const child of children) {
    const d = asRecord(asRecord(child)?.["data"]);
    if (!d) continue;
    const id = clean(d["id"], 32);
    const title = clean(d["title"], 300);
    if (!id || !title) continue;
    if (d["stickied"] === true || d["over_18"] === true) continue;
    if (d["removed_by_category"]) continue;
    const author = clean(d["author"], 60);
    if (!author || author === "[deleted]" || author.toLowerCase() === "automoderator") continue;
    const selftext = clean(d["selftext"], 3500);
    if (/^\[(removed|deleted)\]$/i.test(selftext)) continue;
    const permalink = String(d["permalink"] ?? "").trim();
    const url = permalink.startsWith("/")
      ? `https://www.reddit.com${permalink}`
      : clean(d["url"], 300) || `https://www.reddit.com/comments/${id}`;
    const subreddit = clean(
      d["subreddit_name_prefixed"] || (d["subreddit"] ? `r/${d["subreddit"]}` : ""),
      80,
    );
    out.push({
      id: `reddit:${id}`,
      source: "reddit",
      url,
      author,
      community: subreddit || "Reddit",
      title,
      text: selftext,
      createdAt: isoFromSeconds(d["created_utc"]),
      engagement: Math.max(0, Number(d["num_comments"] ?? 0) || 0),
    });
  }
  return out;
}

/**
 * Hacker News Algolia yanıtı → ham adaylar.
 * HABERLER AYIKLANIR: düz haber başlıkları ("Jensen Huang says...") aday değildir.
 * Story yalnız "Ask HN" ya da soru/kişisel niyet taşıyorsa alınır; yorumlar
 * (comment_text) bireysel satıcı sesi olduğu için alınır.
 */
export function parseHackerNews(json: unknown): RawProspect[] {
  const root = asRecord(json);
  const hits = Array.isArray(root?.["hits"]) ? root!["hits"] : [];
  const out: RawProspect[] = [];
  for (const hit of hits) {
    const h = asRecord(hit);
    if (!h) continue;
    const id = clean(h["objectID"], 32);
    const storyTitle = clean(h["story_title"] ?? h["title"], 300);
    const rawComment = h["comment_text"];
    const isComment = typeof rawComment === "string" && rawComment.trim().length > 0;
    const title = clean(h["title"] ?? h["story_title"], 300);
    if (!id || !title) continue;
    const author = clean(h["author"], 60);
    if (!author || author === "deleted") continue;
    const body = stripHtml(clean(isComment ? rawComment : (h["story_text"] ?? ""), 3500));
    if (isComment && body.length < 40) continue;
    if (!isComment) {
      // Haber/duyuru değil, gerçekten soru soran ya da "Ask HN" yazısı olsun.
      const ask = /^ask hn\b/i.test(title);
      const question = title.includes("?");
      const personal = /^(how|what|which|why|where|should|can|is|are|do|does|i |my |we )/i.test(
        title,
      );
      if (!ask && !question && !personal) continue;
    }
    // Yorumun başlığı, bağlı olduğu haberin başlığı değil, yorumun kendisidir:
    // aksi halde konuyla ilgisiz haber başlığı (ör. Nvidia haberi) aday olur.
    const commentTitle = clean(body.split(/[.!?\n]/)[0] ?? body, 160) || storyTitle || title;
    out.push({
      id: `hn:${id}`,
      source: "hackernews",
      url: `https://news.ycombinator.com/item?id=${encodeURIComponent(id)}`,
      author,
      community: "Hacker News",
      title: isComment ? commentTitle : title,
      text: body,
      createdAt: isoFromText(h["created_at"]),
      engagement: Math.max(0, Number(h["num_comments"] ?? 0) || 0),
    });
  }
  return out;
}

/** Bluesky herkese açık arama yanıtı → ham adaylar (yalnız kök paylaşımlar). */
export function parseBluesky(json: unknown): RawProspect[] {
  const root = asRecord(json);
  const posts = Array.isArray(root?.["posts"]) ? root!["posts"] : [];
  const out: RawProspect[] = [];
  for (const post of posts) {
    const p = asRecord(post);
    if (!p) continue;
    const uri = clean(p["uri"], 300);
    const author = asRecord(p["author"]);
    const record = asRecord(p["record"]);
    if (!uri || !author || !record) continue;
    if (record["reply"]) continue; // yanıtlar sohbetin içindedir; kök paylaşım daha net niyet
    const handle = clean(author["handle"], 100);
    if (!handle || handle.endsWith(".bot")) continue;
    const text = clean(record["text"], 3500);
    if (!text) continue;
    const rkey = uri.split("/").pop() ?? "";
    if (!rkey) continue;
    const title = clean(text.split(/[\n.!?]/)[0] ?? text, 160);
    const likeCount = Math.max(0, Number(p["likeCount"] ?? 0) || 0);
    const replyCount = Math.max(0, Number(p["replyCount"] ?? 0) || 0);
    out.push({
      id: `bluesky:${uri}`,
      source: "bluesky",
      url: `https://bsky.app/profile/${encodeURIComponent(handle)}/post/${encodeURIComponent(rkey)}`,
      author: handle,
      community: "Bluesky",
      title,
      text,
      createdAt: isoFromText(record["createdAt"]),
      engagement: likeCount + replyCount,
    });
  }
  return out;
}

/** Kaynak + JSON → ham adaylar (bilinmeyen kaynak boş liste). */
/** Mastodon hashtag zaman tüneli (dizi) → ham adaylar. */
export function parseMastodonStatuses(json: unknown): RawProspect[] {
  const arr = Array.isArray(json) ? json : [];
  const out: RawProspect[] = [];
  for (const item of arr) {
    const s = asRecord(item);
    if (!s || s["reblog"]) continue;
    const acc = asRecord(s["account"]);
    const author = clean(acc?.["acct"] ?? acc?.["username"], 80);
    if (!author) continue;
    const uri = clean(s["uri"] ?? s["url"] ?? s["id"], 400);
    if (!uri) continue;
    const text = stripHtml(clean(s["content"], 3500));
    if (text.length < 20) continue;
    const createdAt = isoFromText(s["created_at"]);
    if (!createdAt) continue;
    const title = clean(text.split(/[.!?\n]/)[0] ?? text, 160) || text.slice(0, 160);
    const engagement =
      Math.max(0, Number(s["replies_count"] ?? 0) || 0) +
      Math.max(0, Number(s["favourites_count"] ?? 0) || 0) +
      Math.max(0, Number(s["reblogs_count"] ?? 0) || 0);
    out.push({
      id: `mastodon:${uri}`,
      source: "mastodon",
      url: clean(s["url"] ?? uri, 400),
      author,
      community: "Mastodon",
      title,
      text,
      createdAt,
      engagement,
    });
  }
  return out;
}

/** Web araması sonucu platformun kendi sayfaları: reklam, yardım, pazaryeri kökü. */
const WEB_SKIP_HOSTS = [
  "seznam.cz",
  "szn.cz",
  "google.com",
  "bing.com",
  "facebook.com",
  "instagram.com",
  "pinterest.com",
  "youtube.com",
  "youtu.be",
  "twitter.com",
  "x.com",
  "linkedin.com",
  "reddit.com",
  "wikipedia.org",
  "amazon.com",
  "etsy.com",
  "ebay.com",
  "apple.com",
  "shopify.com",
  "help.payhip.com",
  "www.squarespace.com",
  "domains.squarespace.com",
  "wix.com",
  "godaddy.com",
  "weebly.com",
  "medium.com",
  "quora.com",
  "trustpilot.com",
  "yelp.com",
  "tiktok.com",
  "threads.net",
  "doubleclick.net",
];

/** Payhip'te mağaza olmayan yollar (kök, üyelik, blog, yardım...). */
const PAYHIP_RESERVED = new Set([
  "auth",
  "features",
  "blog",
  "privacy",
  "terms",
  "about",
  "pricing",
  "help",
  "login",
  "register",
  "payhip-reviews",
  "marketplace",
  "discover",
  "b",
  "search",
  "signup",
  "affiliates",
  "contact",
]);

/** Web araması sonucu mağaza/iletişim sayfası mı? */
function webResultAllowed(url: URL): boolean {
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (!host || url.username || url.password) return false;
  if (host === "payhip.com") {
    const seg = url.pathname.split("/").filter(Boolean)[0]?.toLowerCase() ?? "";
    return Boolean(seg && !PAYHIP_RESERVED.has(seg));
  }
  // Mağaza alt alan adları platformun kendi sayfalarıyla aynı kökü paylaşır;
  // önce onları kabul et (site:/kök adres kuralı elenmeden önce).
  if (
    host.endsWith(".myshopify.com") ||
    host.endsWith(".square.site") ||
    host.endsWith(".bigcartel.com") ||
    host.endsWith(".mybigcommerce.com") ||
    host.endsWith(".ecwid.com") ||
    host.endsWith(".weebly.com") ||
    host.endsWith(".wixsite.com") ||
    (host.endsWith(".squarespace.com") && host !== "squarespace.com")
  ) {
    return true;
  }
  if (WEB_SKIP_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) return false;
  if (
    host === "square.site" ||
    host === "bigcartel.com" ||
    host === "squarespace.com" ||
    host === "mybigcommerce.com" ||
    host === "ecwid.com" ||
    host === "weebly.com" ||
    host === "wixsite.com"
  ) {
    return false;
  }
  // Genel site: yalnız mağaza/iletişim sayfası.
  return /\/(contact|contact-us|pages|shop|store|about|products?|collections?)(\/|$)/i.test(
    url.pathname,
  );
}

/**
 * Web araması HTML'i (Seznam) → ham adaylar. Yalnız mağaza/iletişim
 * sayfaları alınır; bir siteden en fazla bir aday çıkar. Metin başlık + URL'dir;
 * puanlama mağaza bağlantısını (myshopify, payhip...) buradan görür.
 */
export function parseWebSearch(html: unknown, now = Date.now()): RawProspect[] {
  const source = typeof html === "string" ? html : "";
  if (!source) return [];
  const out: RawProspect[] = [];
  const seen = new Set<string>();
  const seenHosts = new Set<string>();
  const re = /<a[^>]+href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source)) && out.length < 30) {
    const href = m[1]!.replace(/&amp;/g, "&");
    let url: URL;
    try {
      url = new URL(href);
    } catch {
      continue;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") continue;
    if (!webResultAllowed(url)) continue;
    const title = stripHtml(clean(m[2] ?? "", 300));
    if (title.length < 4) continue;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (seenHosts.has(host)) continue;
    const id = `web:${url.origin}${url.pathname}`.replace(/\/+$/, "");
    if (seen.has(id)) continue;
    seen.add(id);
    seenHosts.add(host);
    out.push({
      id,
      source: "web",
      url: url.toString(),
      author: host,
      community: "Web",
      title,
      text: `${title} \u2014 ${url.toString()}`,
      createdAt: new Date(now).toISOString(),
      engagement: 0,
    });
  }
  return out;
}

function runsText(value: unknown): string {
  const rec = asRecord(value);
  if (!rec) return typeof value === "string" ? value : "";
  if (typeof rec["simpleText"] === "string") return rec["simpleText"];
  const runs = Array.isArray(rec["runs"]) ? rec["runs"] : [];
  return runs.map((r) => String(asRecord(r)?.["text"] ?? "")).join("");
}

/** "2 days ago" / "4 hours ago" → ISO tarih; çözülemezse boş. */
function relativeTimeToIso(text: string, now: number): string {
  const m = /(\d+)\s*(second|minute|hour|day|week|month|year)s?\s+ago/i.exec(text);
  if (!m) return "";
  const unit = m[2]!.toLowerCase();
  const ms: Record<string, number> = {
    second: 1_000,
    minute: 60_000,
    hour: 3_600_000,
    day: 86_400_000,
    week: 7 * 86_400_000,
    month: 30 * 86_400_000,
    year: 365 * 86_400_000,
  };
  const age = Number(m[1]) * (ms[unit] ?? 0);
  if (!age) return "";
  return new Date(now - age).toISOString();
}

function collectVideoRenderers(node: unknown, out: Record<string, unknown>[]): void {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) collectVideoRenderers(item, out);
    return;
  }
  const rec = node as Record<string, unknown>;
  const vr = asRecord(rec["videoRenderer"]);
  if (vr) out.push(vr);
  for (const key of Object.keys(rec)) {
    if (key === "videoRenderer") continue;
    collectVideoRenderers(rec[key], out);
  }
}

/**
 * YouTube arama sayfası → ham adaylar. Video başlığı + açıklama özeti aday
 * metnidir; yayın yaşı "2 days ago" gibi yazıdan hesaplanır (eski videolar
 * puanlamada elenir).
 */
export function parseYouTubeSearch(html: unknown, now = Date.now()): RawProspect[] {
  const source = typeof html === "string" ? html : "";
  if (!source) return [];
  const raw = source.match(/var ytInitialData\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw[1] ?? "");
  } catch {
    return [];
  }
  const renderers: Record<string, unknown>[] = [];
  collectVideoRenderers(data, renderers);
  const out: RawProspect[] = [];
  const seen = new Set<string>();
  for (const v of renderers) {
    if (out.length >= 40) break;
    const videoId = clean(v["videoId"], 32);
    const title = clean(runsText(v["title"]), 300);
    const channel = clean(runsText(v["ownerText"]) || runsText(v["longBylineText"]), 100);
    if (!videoId || !title || !channel) continue;
    if (seen.has(videoId)) continue;
    seen.add(videoId);
    const metas = Array.isArray(v["detailedMetadataSnippets"])
      ? v["detailedMetadataSnippets"]
      : [];
    const meta = asRecord(metas[0]);
    const snippet = clean(runsText(meta?.["snippetText"]) || runsText(v["descriptionSnippet"]), 1000);
    const published = runsText(v["publishedTimeText"]);
    out.push({
      id: `youtube:${videoId}`,
      source: "youtube",
      url: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
      author: channel,
      community: "YouTube",
      title,
      text: snippet ? `${title}. ${snippet}` : title,
      createdAt: relativeTimeToIso(published, now),
      engagement: 0,
    });
  }
  return out;
}

/** Gumroad'da satıcı olmayan/spam ürün başlıkları (sınav cevabı, kurs, hazır kod). */
const GUMROAD_SKIP_TITLE_RE =
  /\b(answers?|exam|certificate|interview questions?|leetcode|cheat ?sheet|prompts?|boilerplate|source code|coursera|udemy|certification)\b/i;

/**
 * Gumroad keşif sayfası → ham adaylar. Her ürün bağlantısı
 * `https://{creator}.gumroad.com/l/{slug}` biçimindedir; satıcı adı alan adından
 * gelir. Ürün başlığı aday metnidir; aynı ürün bir kez eklenir.
 */
export function parseGumroadDiscover(html: unknown, now = Date.now()): RawProspect[] {
  const source = typeof html === "string" ? html : "";
  if (!source) return [];
  const out: RawProspect[] = [];
  const seen = new Set<string>();
  const re = /<a[^>]+href="(https:\/\/[a-z0-9-]+\.gumroad\.com\/l\/[^"?#]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source)) && out.length < 60) {
    const url = m[1]!.replace(/&amp;/g, "&");
    const title = stripHtml(clean(m[2] ?? "", 240));
    if (title.length < 4) continue;
    if (GUMROAD_SKIP_TITLE_RE.test(title)) continue;
    let creator = "";
    try {
      creator = new URL(url).hostname.toLowerCase().split(".")[0] ?? "";
    } catch {
      continue;
    }
    if (!creator) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    out.push({
      id: `gumroad:${url}`,
      source: "gumroad",
      url,
      author: creator,
      community: "Gumroad",
      title,
      text: `${title} \u2014 Gumroad digital product by ${creator}: ${url}`,
      createdAt: new Date(now).toISOString(),
      engagement: 0,
    });
  }
  return out;
}

/**
 * Discourse (Shopify / Wix) arama JSON'u → ham adaylar. Her konu bir adaydır;
 * başlık + ilk gönderinin özeti metne girer, konu tarihi tazelik için kullanılır.
 */
function parseDiscourseForumSearch(
  json: unknown,
  cfg: { source: HunterSource; community: string; host: string },
): RawProspect[] {
  const root = asRecord(json);
  const topics = Array.isArray(root?.["topics"]) ? (root!["topics"] as unknown[]) : [];
  const posts = Array.isArray(root?.["posts"]) ? (root!["posts"] as unknown[]) : [];
  const postByTopic = new Map<
    number,
    { username: string; blurb: string; createdAt: string; postNumber: number }
  >();
  for (const raw of posts) {
    const p = asRecord(raw);
    if (!p) continue;
    const topicId = Number(p["topic_id"]);
    if (!Number.isFinite(topicId) || topicId <= 0) continue;
    const username = clean(p["username"], 60);
    const blurb = clean(p["blurb"], 800);
    const createdAt = isoFromText(p["created_at"]);
    const postNumber = Number(p["post_number"] ?? 999) || 999;
    const prev = postByTopic.get(topicId);
    if (!prev || postNumber < prev.postNumber) {
      postByTopic.set(topicId, { username, blurb, createdAt, postNumber });
    }
  }
  const out: RawProspect[] = [];
  const seen = new Set<string>();
  for (const raw of topics) {
    if (out.length >= 60) break;
    const t = asRecord(raw);
    if (!t) continue;
    const idNum = Number(t["id"]);
    if (!Number.isFinite(idNum) || idNum <= 0) continue;
    const title = clean(t["title"] ?? t["fancy_title"], 300);
    if (!title) continue;
    const id = `${cfg.source}:${idNum}`;
    if (seen.has(id)) continue;
    const slug = clean(t["slug"], 160);
    const url = slug
      ? `${cfg.host}/t/${encodeURIComponent(slug)}/${idNum}`
      : `${cfg.host}/t/${idNum}`;
    const post = postByTopic.get(idNum);
    const excerpt = clean(t["excerpt"] ?? post?.blurb ?? "", 800);
    const createdAt = isoFromText(t["created_at"]) || post?.createdAt || "";
    seen.add(id);
    out.push({
      id,
      source: cfg.source,
      url,
      author: post?.username || clean(t["last_poster_username"], 60) || null,
      community: cfg.community,
      title,
      text: excerpt ? `${title}. ${excerpt} — ${cfg.community}` : `${title} — ${cfg.community}`,
      createdAt,
      engagement: Math.max(0, Number(t["reply_count"] ?? 0) || 0),
    });
  }
  return out;
}

export function parseShopifyForumSearch(json: unknown): RawProspect[] {
  return parseDiscourseForumSearch(json, {
    source: "shopifyforum",
    community: "Shopify Community",
    host: "https://community.shopify.com",
  });
}

export function parseWixForumSearch(json: unknown): RawProspect[] {
  return parseDiscourseForumSearch(json, {
    source: "wixforum",
    community: "Wix Studio Forum",
    host: "https://forum.wixstudio.com",
  });
}

/** XML varlıklarını çözer (RSS/Atom metni için). */
function decodeXmlEntities(value: string): string {
  return value
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

/**
 * WooCommerce Forumu (WordPress.org destek RSS akışı) → ham adaylar. Her konu
 * bir adaydır; başlık, ilk gönderinin metni ve tarih alınır.
 */
export function parseWooForumFeed(xml: unknown, now = Date.now()): RawProspect[] {
  const source = typeof xml === "string" ? xml : "";
  if (!source) return [];
  const out: RawProspect[] = [];
  const seen = new Set<string>();
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(source)) && out.length < 40) {
    const block = m[1] ?? "";
    const tag = (name: string): string =>
      block.match(new RegExp(`<${name}>([\\s\\S]*?)<\\/${name}>`, "i"))?.[1] ?? "";
    const link = decodeXmlEntities(tag("link")).trim();
    const title = stripHtml(decodeXmlEntities(tag("title")))
      .replace(/^\[WooCommerce\]\s*/i, "")
      .trim()
      .slice(0, 300);
    if (!link || !title) continue;
    if (seen.has(link)) continue;
    const descRaw = tag("description");
    const bodyText = stripHtml(decodeXmlEntities(descRaw)).replace(/\s+/g, " ").trim();
    const creator = stripHtml(decodeXmlEntities(tag("dc:creator"))).trim().slice(0, 60) || null;
    const parsedDate = Date.parse(tag("pubDate").trim());
    const createdAt = Number.isFinite(parsedDate) ? new Date(parsedDate).toISOString() : "";
    seen.add(link);
    out.push({
      id: `wooforum:${link}`,
      source: "wooforum",
      url: link,
      author: creator,
      community: "WooCommerce Forum",
      title,
      text: bodyText ? `${title}. ${bodyText}` : title,
      createdAt: createdAt || new Date(now).toISOString(),
      engagement: 0,
    });
  }
  return out;
}

/**
 * Etsy Forumu sayfası (ana sayfa ya da Seznam sonucu) → ham adaylar. Yalnız
 * satıcı konuları alınır; resmi duyuru kategorisi (announcements) atlanır.
 */
export function parseEtsyForumSearch(html: unknown, now = Date.now()): RawProspect[] {
  const source = typeof html === "string" ? html : "";
  if (!source) return [];
  const out: RawProspect[] = [];
  const seen = new Set<string>();
  const re = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source)) && out.length < 40) {
    const href = m[1]!.replace(/&amp;/g, "&");
    let path = "";
    if (href.startsWith("/forum/")) {
      path = href;
    } else if (/^https?:\/\/community\.etsy\.com\/forum\//i.test(href)) {
      try {
        path = new URL(href).pathname;
      } catch {
        continue;
      }
    } else {
      continue;
    }
    const tm = path.match(/^\/forum\/([a-z0-9-]+)\/topic\/([a-z0-9-]+)/i);
    if (!tm) continue;
    if (/^announcements-/i.test(tm[1]!)) continue;
    const canonicalPath = `/forum/${tm[1]}/topic/${tm[2]}/`;
    if (seen.has(canonicalPath)) continue;
    let title = stripHtml(clean(m[2] ?? "", 300));
    if (title.length < 8) title = tm[2]!.replace(/-[0-9]+$/, "").replace(/-/g, " ");
    if (title.length < 4) continue;
    seen.add(canonicalPath);
    out.push({
      id: `etsyforum:${canonicalPath}`,
      source: "etsyforum",
      url: `https://community.etsy.com${canonicalPath}`,
      author: null,
      community: "Etsy Community",
      title,
      text: `${title} — Etsy Community seller thread`,
      createdAt: new Date(now).toISOString(),
      engagement: 0,
    });
  }
  return out;
}

export function parseHunterPayload(source: HunterSource, json: unknown): RawProspect[] {
  if (source === "reddit") return parseRedditListing(json);
  if (source === "hackernews") return parseHackerNews(json);
  if (source === "bluesky") return parseBluesky(json);
  if (source === "mastodon") return parseMastodonStatuses(json);
  if (source === "web") return typeof json === "string" ? parseWebSearch(json) : [];
  if (source === "youtube") return typeof json === "string" ? parseYouTubeSearch(json) : [];
  if (source === "gumroad") return typeof json === "string" ? parseGumroadDiscover(json) : [];
  if (source === "etsyforum") return typeof json === "string" ? parseEtsyForumSearch(json) : [];
  if (source === "shopifyforum") return json && typeof json === "object" ? parseShopifyForumSearch(json) : [];
  if (source === "wixforum") return json && typeof json === "object" ? parseWixForumSearch(json) : [];
  if (source === "wooforum") return typeof json === "string" ? parseWooForumFeed(json) : [];
  return [];
}

/* -------------------------------------------------------- E-posta / bağlantı */

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}/gi;

const ROLE_PREFIXES = new Set([
  "info",
  "hello",
  "hi",
  "contact",
  "contact-us",
  "contactus",
  "sales",
  "business",
  "partners",
  "partnership",
  "partnerships",
  "team",
  "office",
  "inquiries",
  "enquiries",
  "mail",
  "email",
  "merhaba",
  "iletisim",
  "destek",
  "siparis",
  "satis",
  "kurucu",
  "founder",
  "studio",
  "shop",
  "store",
  "orders",
]);

const JUNK_LOCAL_PARTS = new Set([
  "noreply",
  "no-reply",
  "donotreply",
  "do-not-reply",
  "postmaster",
  "abuse",
  "security",
  "dmca",
  "privacy",
  "legal",
  "webmaster",
  "mailer-daemon",
  "bounce",
  "bounces",
  "unsubscribe",
  "notifications",
  "notification",
  "notify",
  "support",
  "help",
  "billing",
  "press",
  "careers",
  "jobs",
  "wordpress",
]);

const JUNK_DOMAINS = [
  "sentry.io",
  "sentry-next.wixpress.com",
  "wixpress.com",
  "example.com",
  "example.org",
  "example.net",
  "domain.com",
  "yourdomain.com",
  "email.com",
  "sentry.wixpress.com",
  "godaddy.com",
  "squarespace.com",
  "localhost",
];

/** Kişisel adres mi (Gmail, Outlook, ...)? Sayfadan kazınan adreste yalnız rol adları kabul edilir. */
export function isFreeMailDomain(email: string): boolean {
  const domain = email.split("@")[1] ?? "";
  return [
    "gmail.com",
    "googlemail.com",
    "yahoo.com",
    "yahoo.co.uk",
    "hotmail.com",
    "outlook.com",
    "live.com",
    "icloud.com",
    "me.com",
    "protonmail.com",
    "proton.me",
    "yandex.com",
    "yandex.ru",
    "mail.ru",
  ].includes(domain);
}

function isJunkEmail(email: string): boolean {
  const [local = "", domain = ""] = email.split("@");
  if (!local || !domain) return true;
  if (JUNK_LOCAL_PARTS.has(local)) return true;
  if (JUNK_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`))) return true;
  if (/\.(png|jpe?g|gif|webp|svg|css|js)$/i.test(email)) return true;
  if (domain.split(".").length < 2) return true;
  return false;
}

/** Paylaşım metnindeki herhangi bir geçerli adres (yazar kendi paylaşmış). */
export function extractEmailFromText(text: string): string | null {
  const matches = String(text ?? "").match(EMAIL_RE);
  if (!matches) return null;
  for (const raw of matches) {
    const email = normalizeEmail(raw.replace(/^mailto:/i, ""));
    if (!email || isJunkEmail(email)) continue;
    return email;
  }
  return null;
}

/**
 * Herkese açık bir siteden çıkarılabilecek adresler: YALNIZ rol adları
 * (info@, hello@, contact@, sales@, destek@, ...). Kişisel adresler kabul edilmez.
 */
export function extractBusinessEmails(raw: string): string[] {
  const matches = String(raw ?? "").match(EMAIL_RE) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const candidate of matches) {
    const email = normalizeEmail(candidate);
    if (!email || seen.has(email) || isJunkEmail(email)) continue;
    const local = email.split("@")[0] ?? "";
    if (!ROLE_PREFIXES.has(local)) continue;
    seen.add(email);
    out.push(email);
  }
  return out;
}

const SKIP_LINK_HOSTS = [
  "reddit.com",
  "redd.it",
  "news.ycombinator.com",
  "bsky.app",
  "youtube.com",
  "youtu.be",
  "twitter.com",
  "x.com",
  "instagram.com",
  "facebook.com",
  "tiktok.com",
  "discord.gg",
  "discord.com",
  "imgur.com",
  "giphy.com",
  "amazon.com",
  "amzn.to",
  "etsy.com",
  "etsy.me",
  "redbubble.com",
  "gumroad.com",
  "payhip.com",
  "ko-fi.com",
  "kofi.com",
  "bigcartel.com",
  "depop.com",
  "poshmark.com",
  "mercari.com",
  "vinted.com",
  "teepublic.com",
  "society6.com",
  "zazzle.com",
  "spreadshirt.com",
  "shopify.com",
  "linktr.ee",
  "patreon.com",
  "mastodon.social",
  "mastodon.online",
  "mastodon.world",
  "mastodon.art",
  "fosstodon.org",
  "mas.to",
  "mastodonapp.uk",
  "techhub.social",
  "mastodon.cloud",
  "telegram.me",
  "t.me",
  "wa.me",
  "whatsapp.com",
  "aroless.tech",
];

/** Metindeki dış bağlantılar (iletişim sayfası için; platformlar atlanır). */
export function extractExternalLinks(text: string): string[] {
  const matches = String(text ?? "").match(/https?:\/\/[^\s<>"')\]]+/gi) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of matches) {
    const cleaned = raw.replace(/[.,;:!?]+$/, "");
    let url: URL;
    try {
      url = new URL(cleaned);
    } catch {
      continue;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") continue;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (!host || SKIP_LINK_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) continue;
    if (url.username || url.password) continue;
    const normalized = `${url.protocol}//${url.hostname}${url.pathname}`.replace(/\/+$/, "");
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(url.toString());
    if (out.length >= 2) break;
  }
  return out;
}

/* ------------------------------------------------------------------- Puan */

type SignalDef = {
  id: HunterSignalId;
  weight: number;
  words: string[];
};

const SIGNAL_DEFS: SignalDef[] = [
  {
    id:       "product-idea",
    weight: 30,
    words: [
      "what product should i sell",
      "what should i sell",
      "what to sell",
      "what product to sell",
      "what products to sell",
      "what can i sell",
      "should i sell",
      "would you buy",
      "would this sell",
      "validate my idea",
      "validate this idea",
      "bu ürün satar mı",
      "what niche should i",
      "which product should i sell",
      "winning product",
      "winning products",
      "find a winning product",
      "product to sell",
      "products to sell",
      "looking for a product to sell",
      "need a product idea",
      "dropshipping product idea",
      "shopify product idea",
      "ecommerce product idea",
      "ne satsam",
      "ne satabilirim",
      "ne ürün satabilirim",
      "hangi ürünü satsam",
      "hangi ürünü sat",
      "hangi niş",
      "kazanan ürün",
      "ürün önerisi",
      "ürün fikri",
      "ürün arıyorum",
      "satacak ürün",
      "satmak istiyorum",
      "ürün satmak istiyorum",
    ],
  },
  {
    id: "product-research",
    weight: 22,
    words: [
      "product research",
      "ürün araştır",
      "research tool",
      "find a product",
      "find winning",
      "ürün bul",
      "niche research",
      "validate product",
      "product validation",
      "test product before",
      "find a supplier",
      "need a supplier",
      "looking for a supplier",
      "supplier arıyorum",
      "tedarikçi arıyorum",
      "tedarikçi öner",
      "product sourcing tool",
      "trend tool",
      "trending product",
      "trending products",
      "yükselen ürün",
      "araç öner",
      "tool recommend",
      "which tool",
      "hangi araç",
      "ürün öneri",
      "niş bul",
      "hangi platform",
      "hangi site",
    ],
  },
  {
    id: "platform-seller",
    weight: 12,
    words: [
      "dropshipping",
      "dropshipper",
      "drop shipping",
      "shopify",
      "etsy",
      "amazon fba",
      "amazon seller",
      "tiktok shop",
      "trendyol",
      "hepsiburada",
      "print on demand",
      "e-ticaret",
      "eticaret sitesi",
      "ecommerce store",
      "e-commerce store",
      "online store",
      "woocommerce",
      "ebay seller",
      "etsy shop",
      "shopify store",
      "mağaza aç",
      "mağazam",
      "mağaza açtım",
      "satıcıyım",
      "trendyol satıcı",
      "hepsiburada satıcı",
      "satış yapıyorum",
      "eticaret sitem",
      "online shop",
      "teepublic",
      "society6",
      "zazzle",
      "spreadshop",
      "redbubble",
      "gumroad",
      "bigcartel",
      "depop",
      "poshmark",
      "mercari",
      "payhip",
      "printables",
      "amazon kdp",
      "kindle direct",
      "creative market",
      "etsy.com/",
      ".etsy.com",
      ".myshopify.com",
      "ko-fi.com/shop",
    ],
  },
  {
    id: "seller-owner",
    weight: 14,
    words: [
      "my etsy",
      "my shopify",
      "my online store",
      "my store",
      "my shop",
      "my ecommerce",
      "my e-commerce",
      "our etsy",
      "our shopify",
      "our store",
      "our shop",
      "our online store",
      "my small business",
      "my business",
      "my brand",
      "my products",
      "my listings",
      "i sell",
      "we sell",
      "i'm selling",
      "i am selling",
      "selling on etsy",
      "selling on shopify",
      "selling on amazon",
      "i run a",
      "we run",
      "i launched",
      "we launched",
      "i opened",
      "i'm opening",
      "i started my",
      "i'm an etsy seller",
      "i am an etsy seller",
      "my redbubble",
      "my gumroad",
      "my payhip",
      "my ko-fi",
      "my kofi",
      "my teepublic",
      "my society6",
      "my zazzle",
      "my spreadshop",
      "my store on",
      "my shop on",
      "my etsy store",
      "my gumroad shop",
      "my redbubble shop",
      "our redbubble",
      "our gumroad",
      "my mağazam",
      "mağazamı",
      "mağazam var",
      "ürünlerimi",
      "satıcıyım",
      "satış yapıyorum",
      "kendi mağazam",
      "eticaret sitem",
      "e-ticaret sitem",
    ],
  },
  {
    id: "pain",
    weight: 10,
    words: [
      "low margin",
      "thin margin",
      "profit margin",
      "düşük marj",
      "kâr marjı",
      "kâr marj",
      "marj hesapla",
      "supplier price",
      "tedarik fiyat",
      "ads are expensive",
      "ad costs",
      "reklam maliyet",
      "reklam pahalı",
      "sales dropped",
      "sales are slow",
      "sales are down",
      "not selling",
      "failed to sell",
      "satışlar düştü",
      "satış yok",
      "satmıyor",
      "roas",
      "no sales",
      "zero sales",
      "not profitable",
      "dönüşüm oran",
      "conversion rate",
      "kargo maliyet",
      "shipping cost",
      "komisyon oran",
      "satış olmuyor",
    ],
  },
  {
    id: "question",
    weight: 8,
    words: [
      "?",
      "recommend",
      "suggestion",
      "suggestions",
      "anyone",
      "advice",
      "öneri",
      "önerir misin",
      "tavsiye",
      "yardım",
      "arıyorum",
      "var mı",
      "nasıl yapılır",
      "help me",
      "need help",
      "how do i",
      "how can i",
      "any ideas",
      "any recommendations",
      "looking for",
      "need advice",
      "wondering",
      "tavsiye",
      "önerir",
      "sormak istiyorum",
      "advice",
    ],
  },
  {
    id: "first-person",
    weight: 4,
    words: [" i ", " my ", " we ", " our ", " ben ", " benim ", " biz ", "bizim "],
  },
];

const SELF_PROMO_WORDS = [
  "my tool",
  "my app",
  "my saas",
  "i built",
  "i made a tool",
  "check out my",
  "shameless plug",
  "discount code",
  "promo code",
  "coupon",
  "giveaway",
  "kendi aracım",
  "indirim kodu",
  "çekiliş",
  "show hn",
  "launch hn",
  // Reklam / kurs / hazır mağaza satışı: müşteri değil, satıcı rakip.
  "link in bio",
  "dm me",
  "dm us",
  "message me",
  "join our",
  "join now",
  "membership",
  "starter guide",
  "free guide",
  "step-by-step guide",
  "blueprint",
  "done-for-you",
  "done for you",
  "ready-to-sell",
  "ready to sell",
  "store for sale",
  "stores for sale",
  "shop for sale",
  "prebuilt store",
  "turnkey",
  "we build",
  "we do the research",
  "we handle",
  "we help brands",
  "we help stores",
  "we help ecommerce",
  "free training",
  "masterclass",
  "coaching",
  "mentorship",
  "ebook",
  "e-book",
  "online course",
  "free course",
  "webinar",
  "affiliate program",
  "limited spots",
  "apply now",
  "get started today",
  "sign up today",
  "order now",
  "for only $",
  "shopify agent",
  "satın al",
  "hemen kaydol",
  "ücretsiz eğitim",
  "kontenjan",
  "start your own",
  "start with $0",
  "learn how to",
  "how to start a",
  "how to become a",
  "how to build a",
  "how to make money",
  "free directory",
  "supplier directory",
  "directory",
  "step-by-step",
  "checklist",
  "template",
  "toolkit",
  "mini course",
  "comment fix",
  "comment link",
  "comment info",
  "comment guide",
  "comment yes",
  "comment below",
  "comment for",
  "link below",
  "link in comments",
  "check the link",
  "tap the link",
  "dm for",
  "message for",
  "factory quotes",
  "in-stock orders",
  "we get factory",
  "private label",
  "sourcing checks",
  "get started",
  "sign up",
  "register now",
  "buy now",
  "shop now",
  "limited offer",
  "free trial",
  "claim your",
  "free pdf",
  "free ebook",
  "join free",
  "subscribe",
  "follow us",
  "follow me",
  "thread 🧵",
  "here's how",
  "heres how",
  "let me show you",
  "we can help",
  "whatsapp",
  "telegram",
  "bit.ly",
  "free niche finder",
  "niche finder",
  "free shop-check",
  "shop-check",
  "shop check",
  "free audit",
  "free demo",
  "book a demo",
  "try our",
  "our tool",
  "our app",
  "get clear answers",
  "learn about",
  "watch it",
  "try this",
  "try now",
  "erfahre",
  "jetzt mehr",
  "kostenlos",
  "gratis",
  "we ask",
  "fictional demo",
  "for sale",
  "call us",
  "email us",
  "visit us",
  "order now",
  "free tool",
  "free calculator",
  "built a free",
  "browser calculator",
  "free browser",
  "web tasarım",
  "read more",
  "learn more",
  "top online",
  "global ecommerce",
  "revenue is projected",
  "perfect companion",
  "compared on",
  "our database",
  "our software",
  "our platform",
  "our team",
  "we built",
  "we made",
  "our own shopify",
  "onlyfans",
  "fansly",
  "nsfw",
  "18+",
  "full clip",
  "teasing you",
  "spicy works",
  "in the video:",
  "erotic",
  "hentai",
  "yaoi",
  "yuri",
  "spreadsheet",
  "google sheet",
  "notion page",
  "notion template",
  "fictional",
];

/** Mağaza bağlantısı içeren paylaşımlar (kendi dükkanına işaret eder). */
const SHOP_LINK_RE =
  /(etsy\.com\/|\.etsy\.com|redbubble\.com|gumroad\.com|\.myshopify\.com|bigcartel\.com|depop\.com|poshmark\.com|mercari\.com|payhip\.com|ko-fi\.com\/shop|shopify\.com\/|amazon\.com\/stores|tiktok\.com\/shop|store\.steampowered\.com)/i;

/** Reklam/kurs görünümlü paylaşımlar: aşırı tanıtım emojisi ya da çağrı dili. */
const AD_EMOJI_RE = /[✅✔🚀🔥💰📈🎯👉📌💎⚡🛒🌟🎨📘👇]/gu;

function isAdLike(text: string): boolean {
  const raw = String(text ?? "");
  // Latin dışı yazı (Japonca, Korece, Çince) hedef pazar dışı: reklam gibi ele.
  const cjk = raw.match(/[\u3000-\u9fff\uac00-\ud7af]/g)?.length ?? 0;
  if (cjk > 0 && cjk > raw.length * 0.15) return true;
  if ((raw.match(AD_EMOJI_RE)?.length ?? 0) >= 2) return true;
  if ((raw.match(/#[a-zA-Z0-9_]+/g)?.length ?? 0) >= 2) return true;
  if (/(comment|yorum)\s+(fix|link|info|guide|yes|below|at|for|"|')/i.test(raw)) return true;
  if (
    /^(how to|why you|what you need|the best|top \d+|top (online|ecommerce|shopify|etsy|amazon)|what is |what are |how does |how can you |why do |why should |guide to |complete guide |the ultimate |\d+ (proven|best|free|smart|ways|tools))/i.test(
      raw.trim(),
    )
  ) {
    return true;
  }
  if (
    /\b(are you|do you|is your|does your|tired of|struggling with)\b[^.!?\n]{0,80}\?/i.test(
      raw,
    ) &&
    !/\b(i need|i'm looking|i am looking|i want|i run|we run|i sell|we sell|my store|my shop|my shopify|my etsy|help me|anyone know|any recommendations)\b/i.test(
      raw,
    )
  ) {
    return true;
  }
  const buyerPhrase =
    /\b(i need|i'm looking|i am looking|i want|i run|we run|i sell|we sell|my store|my shop|my shopify|my etsy|my site|my website|our site|our website|my brand|my business|my products|help me|anyone know|any recommendations|where can i|how do i|what should i|how can i|i tried|i just|i started|i have)\b/i.test(
      raw,
    ) || /\b(arıyorum|önerir misin|tavsiye|ne yapmalıyım|lazım|istiyorum|mağazam|satıcıyım)\b/i.test(raw);
  if (
    /\byour (store|shop|shopify|etsy|ecommerce|amazon|online store|local business)\b/i.test(raw) &&
    !buyerPhrase
  ) {
    return true;
  }
  if (/(fictional demo|demo:|live demo|watch it|asyntai|link below|link in comments)/i.test(raw)) {
    return true;
  }
  // Soru + link + hiçbir alıcı dili yoksa içerik pazarlamasıdır.
  if (/https?:\/\//i.test(raw) && raw.includes("?") && !buyerPhrase) return true;
  return false;
}

const SERVICE_AD_WORDS = [
  "we offer",
  "our agency",
  "book a call",
  "hire me",
  "for hire",
  "freelancer available",
  "hizmet veriyoruz",
  "ajansımız",
  "agency",
  "done for you",
  "wholesale supplier",
  "we are a supplier",
  "our suppliers",
];

const ANGLE_PATTERNS: { angle: HunterAngle; words: string[] }[] = [
  {
    angle: "product-idea",
    words: [
      "what product should i sell",
      "what should i sell",
      "what to sell",
      "winning product",
      "kazanan ürün",
      "ne satsam",
      "ne satabilirim",
      "hangi ürün",
      "product idea",
      "ürün öneri",
      "ürün fikri",
      "satmak istiyorum",
    ],
  },
  {
    angle: "pricing-margin",
    words: [
      "margin",
      "marj",
      "profit",
      "kâr",
      "price",
      "fiyat",
      "commission",
      "komisyon",
      "roi",
      "roas",
      "breakeven",
      "başabaş",
    ],
  },
  {
    angle: "product-research",
    words: [
      "product research",
      "ürün araştır",
      "research tool",
      "find a product",
      "find winning",
      "ürün bul",
      "supplier",
      "tedarikçi",
      "validate",
      "trend tool",
    ],
  },
  {
    angle: "ads-creative",
    words: [
      " ads ",
      "reklam",
      "creative",
      "kreatif",
      "facebook ads",
      "meta ads",
      "tiktok ads",
      "cpc",
      "ctr",
    ],
  },
  {
    angle: "store-fix",
    words: [
      "shopify",
      "etsy",
      "amazon",
      "store",
      "mağaza",
      "audit",
      "denet",
      "conversion",
      "dönüşüm",
      "listing",
    ],
  },
  {
    angle: "trend",
    words: ["trend", "yükselen", "viral", "seasonal", "sezon", "mevsim"],
  },
];

function lowerTr(value: string): string {
  return String(value ?? "")
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .toLocaleLowerCase("tr");
}

/**
 * Eşleştirme için harf katlama: büyük/küçük harf ve Türkçe diakritik farkı
 * aramayı bozmaz ("GUIDE" → "guide", "SATIŞ" → "satis").
 */
function foldTr(value: string): string {
  return String(value ?? "")
    .replace(/İ/g, "i")
    .replace(/I/g, "i")
    .replace(/ı/g, "i")
    .replace(/Ş/g, "s")
    .replace(/ş/g, "s")
    .replace(/Ğ/g, "g")
    .replace(/ğ/g, "g")
    .replace(/Ü/g, "u")
    .replace(/ü/g, "u")
    .replace(/Ö/g, "o")
    .replace(/ö/g, "o")
    .replace(/Ç/g, "c")
    .replace(/ç/g, "c")
    .toLowerCase();
}

function containsAny(haystack: string, words: readonly string[]): boolean {
  for (const word of words) {
    const folded = foldTr(word);
    // Kısa tek kelimeler (roas, etsy, ebay...) kelime başı/sonu ister:
    // "roas" araması "roast" kelimesini yakalamasın.
    if (/^[a-z0-9]+$/.test(folded) && folded.length <= 4) {
      if (new RegExp(`\\b${folded}\\b`).test(haystack)) return true;
      continue;
    }
    if (haystack.includes(folded)) return true;
  }
  return false;
}

/** Türkçe mi? Türkçeye özgü harf ya da yaygın Türkçe kelime aranır. */
export function detectLanguage(text: string): HunterLanguage {
  const raw = String(text ?? "");
  if (/[ğüşıöçĞÜŞİÖÇ]/.test(raw)) return "tr";
  const lowered = lowerTr(raw);
  const trWords = [
    " için ",
    " nasıl ",
    " satsam ",
    " ürün ",
    " arıyorum ",
    " hangi ",
    " lazım ",
    " mı ",
    " mi ",
    " ile ",
    " ve ",
  ];
  for (const w of trWords) if (lowered.includes(w)) return "tr";
  return "en";
}

function pickAngle(normalized: string): HunterAngle {
  for (const { angle, words } of ANGLE_PATTERNS) {
    if (containsAny(normalized, words)) return angle;
  }
  return "general";
}

/**
 * Niyet puanı: ürün arama/araştırma sorusu yüksek puan alır; kendini tanıtan
 * ya da hizmet reklamı yapan paylaşımlar ceza alır; eski paylaşım aday olmaz.
 */
export function scoreProspect(raw: RawProspect, now = Date.now()): HunterScore {
  const original = `${raw.title}\n${raw.text}`;
  const combined = foldTr(original);
  const padded = ` ${combined.replace(/\s+/g, " ")} `;
  const signals: HunterSignalId[] = [];
  let score = 0;

  for (const def of SIGNAL_DEFS) {
    if (!containsAny(combined, def.words)) continue;
    signals.push(def.id);
    score += def.weight;
  }

  // Tazelik: paylaşım yeni mi?
  const created = Date.parse(raw.createdAt);
  if (Number.isFinite(created) && created > 0) {
    const ageHours = (now - created) / 3_600_000;
    if (ageHours <= 24) {
      score += 20;
      signals.push("fresh");
    } else if (ageHours <= 72) {
      score += 12;
      signals.push("fresh");
    } else if (ageHours <= HUNTER_LOOKBACK_HOURS) {
      score += 5;
    } else if (ageHours > HUNTER_LOOKBACK_HOURS) {
      score -= 25;
      signals.push("old");
    }
  }

  if (raw.engagement >= 1 && raw.engagement <= 25) {
    score += 4;
    signals.push("engaged");
  } else if (raw.engagement > 25) {
    score += 2;
    signals.push("engaged");
  }

  if (extractEmailFromText(`${raw.title}\n${raw.text}`)) {
    score += 10;
    signals.push("contact");
  }

  // Kendi alan adındaki mağaza sitesi (pazar yeri değil): iletişim sayfasından
  // iş e-postası bulma ve otomatik e-posta şansı yüksek olduğu için ek puan.
  if (extractExternalLinks(raw.text).length > 0) {
    score += 10;
    signals.push("own-shop");
  }

  // Gerçek satıcı/ürün niyeti: yalnız platform adı geçen haber/sohbet aday olmaz.
  const asks = signals.includes("question") || signals.includes("contact");
  const personal = signals.includes("first-person");
  const shopLink = SHOP_LINK_RE.test(original);
  const seller = signals.includes("platform-seller") || shopLink;
  // Alıcı sesi: birinci tekil kişi ya da doğrudan yardım/tavsiye sorusu.
  // "Are you looking for...?" gibi reklam başlıkları bu kapıdan geçemez.
  const adviceAsk =
    /\b(anyone know|any recommendations|any suggestions|any ideas|where can i|how do i|how can i|what should i|help me|need help|need advice|any advice|i'm looking|i am looking|we are looking|we're looking|can anyone recommend|does anyone|anyone else|wondering)\b/i.test(
      padded,
    ) ||
    /\b(tavsiye|önerir misin|öneri|bilen var mı|var mı|nereden alabilirim|hangi|yardım)\b/i.test(padded);
  const buyerAsk = personal || adviceAsk;
  // "my store" her zaman online mağaza değil: market/otel çalışanı hikâyeleri
  // ("my store manager", "walked into my store") elenir; online satış kanıtı aranır.
  const localRetail =
    /\b(my store manager|store manager|walked into my store|in front of my store|my store decides|my store getting|my store closes|worked? (at|in|for) (my|the) store|the store i work|my store's? (manager|shift|coworker)|at my store today)\b/i.test(
      padded,
    );
  const shopEvidence =
    shopLink ||
    /(https?:\/\/|www\.)/i.test(original) ||
    /\b(new|sale|sold|orders?|listing|listings|products?|restock|pre-?order|collection|drop|available|discount|shop link|store link|link in bio|stickers?|prints?|designs?|tees?|t-shirts?|mugs?|patterns?|digital|download|printables?|jewelry|necklace|earrings|candles?|soaps?|crafts?|plush|pins?|comics?|zines?|games?|books?|art|merch|signed|offer|standees?|puzzle)\b/i.test(
      padded,
    );
  // Marka/mağaza adı açıkça yazılmışsa ("my etsy shop", "my shopify") kanıt
  // gerekmez; genel "my shop / my store" için satış kanıtı ve yerel mağaza
  // çalışanı olmama şartı aranır.
  const ownerSpecific =
    shopLink ||
    /\b(my etsy|my shopify|my online store|our etsy|our shopify|our online store|my ecommerce|my e-commerce|my mağazam|mağazamı|mağazam var|kendi mağazam|eticaret sitem|e-ticaret sitem|satıcıyım|satış yapıyorum|ürünlerimi)\b/i.test(
      padded,
    );
  const owner =
    signals.includes("seller-owner") &&
    !localRetail &&
    (ownerSpecific || shopEvidence);
  const explicitAsk =
    (signals.includes("product-idea") && (asks || buyerAsk)) ||
    (signals.includes("product-research") &&
      (buyerAsk || (owner && asks) || (raw.source === "hackernews" && asks))) ||
    (signals.includes("pain") && (seller || owner) && personal);
  // Hacker News'te "Shopify" çoğunlukla teknoloji şirketi sohbetidir; orada
  // yalnız açık ürün/satıcı niyeti aranır, platform adı + soru yetmez.
  // Bluesky'da ise kendi mağazasından söz eden satıcı da adaydır (küçük
  // işletme sahibi = potansiyel müşteri); yalnız kurs/ajans reklamı elenir.
  const sellerOwn =
    (raw.source === "hackernews" && seller && owner && personal) ||
    (raw.source !== "hackernews" &&
      ((owner && (asks || personal || signals.includes("contact") || shopLink)) ||
        shopLink ||
        (seller && adviceAsk && asks)));
  const sellerAsk = sellerOwn;
  const tooShort = combined.trim().length < 20 && !signals.includes("product-idea");
  if (!(explicitAsk || sellerAsk) || tooShort) {
    score -= 30;
    signals.push("no-intent");
  }

  if (containsAny(padded, SELF_PROMO_WORDS) || isAdLike(original)) {
    score -= 60;
    signals.push("self-promo");
  }
  if (containsAny(padded, SERVICE_AD_WORDS)) {
    score -= 35;
    signals.push("service-ad");
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    signals,
    angle: pickAngle(combined),
    language: detectLanguage(original),
  };
}

/** Kartlarda gösterilecek kısa özet. */
export function makeSnippet(text: string, max = 220): string {
  const clean = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Yeni adayları seçer: bilinen kimlikler atlanır, eşik altı puanlar elenir,
 * en yüksek puan önce gelir. Günlük limite kırpılır.
 */
export function selectNewProspects(
  raw: readonly RawProspect[],
  state: HunterState,
  now = Date.now(),
  limit = HUNTER_DAILY_PROSPECT_LIMIT,
): (RawProspect & HunterScore)[] {
  const known = new Set(state.prospects.map((p) => p.id));
  const knownTexts = new Set(
    state.prospects.map((p) => foldTr(`${p.title} ${p.text}`).slice(0, 100).trim()),
  );
  const best = new Map<string, RawProspect & HunterScore>();
  const seenTexts = new Set<string>();
  for (const r of raw) {
    if (known.has(r.id)) continue;
    const textKey = foldTr(`${r.title} ${r.text}`).slice(0, 100).trim();
    if (textKey && (knownTexts.has(textKey) || seenTexts.has(textKey))) continue;
    const scored = scoreProspect(r, now);
    if (scored.score < HUNTER_MIN_SCORE) continue;
    if (scored.signals.includes("old")) continue;
    if (scored.signals.includes("self-promo")) continue;
    if (scored.signals.includes("service-ad")) continue;
    if (scored.signals.includes("no-intent")) continue;
    seenTexts.add(textKey);
    const prev = best.get(r.id);
    if (!prev || scored.score > prev.score) best.set(r.id, { ...r, ...scored });
  }
  const sorted = [...best.values()].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const ca = Date.parse(a.createdAt) || 0;
    const cb = Date.parse(b.createdAt) || 0;
    if (cb !== ca) return cb - ca;
    return a.id.localeCompare(b.id);
  });
  // Aynı hesabın art arda paylaşımları listeyi doldurmasın (günde en çok 3).
  const perAuthor = new Map<string, number>();
  const out: typeof sorted = [];
  const max = Math.max(0, limit);
  for (const item of sorted) {
    if (out.length >= max) break;
    const key = (item.author || item.id).toLowerCase();
    const count = perAuthor.get(key) ?? 0;
    if (count >= 3) continue;
    perAuthor.set(key, count + 1);
    out.push(item);
  }
  return out;
}

/** Ham aday + puan + iletişim → kalıcı aday kaydı. */
export function buildProspect(
  raw: RawProspect,
  scored: HunterScore,
  contact: { email: string | null; source: "post" | "site" | null; site: string | null },
  day: string,
): Prospect {
  return {
    ...raw,
    foundDay: day,
    snippet: makeSnippet(raw.text || raw.title),
    language: scored.language,
    score: scored.score,
    signals: scored.signals,
    angle: scored.angle,
    contactEmail: contact.email,
    contactSource: contact.source,
    contactSite: contact.site,
    status: "new",
    note: null,
  };
}

/* ---------------------------------------------------------------- Mesajlar */

export type OutreachOptions = {
  baseUrl: string;
  senderName?: string;
  /** E-posta ile gönderilecekse çıkış bağlantısını ekler. */
  forEmail?: boolean;
  unsubscribeUrl?: string;
};

function shortTitle(prospect: Pick<Prospect, "title">): string {
  const t = String(prospect.title ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!t) return "";
  return t.length <= 60 ? t : `${t.slice(0, 57).trimEnd()}…`;
}

function utmUrl(baseUrl: string, path: string, source: HunterSource, medium: string): string {
  const base = baseUrl.trim().replace(/\/+$/, "") || "https://www.aroless.tech";
  return `${base}${path}?utm_source=hunter&utm_medium=${medium}&utm_campaign=${source}`;
}

type AngleCopy = { intro: string; advice: string };

function angleCopyTr(angle: HunterAngle, baseUrl: string): AngleCopy {
  const base = baseUrl.trim().replace(/\/+$/, "") || "https://www.aroless.tech";
  switch (angle) {
    case "product-idea":
      return {
        intro: "Yeni bir ürün ararken en zor kısım, hangi sinyalin gerçek olduğunu ayırmak.",
        advice:
          "Ürün seçerken tek bir videoya değil, ölçülmüş talep artışına ve kargo dahil maliyete birlikte bakmanı öneririm. Talep yüzdesi nereden geldiği belli olan bir kaynaktan (ör. Google Trends) gelmiyorsa temkinli ol.",
      };
    case "product-research":
      return {
        intro:
          "Ürün araştırması yaparken araçların çoğu tahmin üretir; ölçülmüş veri ile tahmini ayırmak işe yarıyor.",
        advice:
          "Baktığın aracın talebi gerçekten ölçüp ölçmediğine bak: kaynak adı ve ölçüm tarihi görünmeli. Görünmüyorsa o sayı tahmindir.",
      };
    case "pricing-margin":
      return {
        intro: "Marj hesabı çoğu satıcıda en çok zaman kaybettiren adım.",
        advice: `Satış fiyatından ürün maliyeti, platform komisyonu ve kargo düşünce kalan tutarı görmek için ücretsiz kâr hesaplayıcıyı kullanabilirsin: ${base}/tools/profit-calculator`,
      };
    case "ads-creative":
      return {
        intro:
          "Reklam maliyetleri yükselirken hangi ürünün reklamı daha ucuza çalışacağını önceden kestirmek zor.",
        advice:
          "Reklama bütçe ayırmadan önce ürünün talep trendine ve tahmini marjına bakmak iyi bir süzgeç olur. İkisi birlikte tutmuyorsa beklemede kal.",
      };
    case "store-fix":
      return {
        intro: "Mağaza dönüşümü genelde ürün seçimi ve fiyatlandırmada başlıyor.",
        advice: `Mağazanın ürün, fiyat ve listing tarafını ücretsiz denetlemek istersen şu sayfa var: ${base}/audit`,
      };
    case "trend":
      return {
        intro: "Trend takibinde 'yükselen' ile 'şimdiden geçmiş' ürünü ayırmak önemli.",
        advice:
          "Yükselen ürünlere bakarken talep artışını son 14-30 günlük ölçümle doğrula; tek günün sıçraması yanıltabilir.",
      };
    default:
      return {
        intro: "Ürün seçimi ve marj hesabı hakkında yazdıklarını okudum.",
        advice:
          "Bir ürün fikrini seçmeden önce talep verisini ve maliyet kalemlerini yan yana koymanı öneririm.",
      };
  }
}

function angleCopyEn(angle: HunterAngle, baseUrl: string): AngleCopy {
  const base = baseUrl.trim().replace(/\/+$/, "") || "https://www.aroless.tech";
  switch (angle) {
    case "product-idea":
      return {
        intro: "The hard part of picking a new product is separating a real signal from noise.",
        advice:
          "Before you commit to a product, put measured demand growth (last 30 days) next to your landed cost and fees. If the demand number has no source or date, treat it as a guess.",
      };
    case "product-research":
      return {
        intro:
          "Most product research tools return estimates; separating measured data from guesses helps a lot.",
        advice:
          "Check whether the tool shows the source and the measurement date of the demand figure. If it does not, the number is an estimate.",
      };
    case "pricing-margin":
      return {
        intro: "Margin math is where most sellers lose the most time.",
        advice: `You can subtract product cost, platform fees and shipping in one place here: ${base}/tools/profit-calculator`,
      };
    case "ads-creative":
      return {
        intro: "With rising ad costs, it is hard to guess which product will work cheaply.",
        advice:
          "Before spending on ads, check measured demand momentum and estimated margin together. If both do not line up, wait.",
      };
    case "store-fix":
      return {
        intro: "Store conversion usually starts with product choice and pricing.",
        advice: `If you want a free store check, this page looks at product, pricing and listing: ${base}/audit`,
      };
    case "trend":
      return {
        intro: "In trend tracking it matters to separate 'rising now' from 'already passed'.",
        advice:
          "When you look at rising products, confirm the demand change over the last 14-30 days; a one-day spike can mislead.",
      };
    default:
      return {
        intro: "I read what you wrote about product choice and margins.",
        advice:
          "Before you pick a product idea, put the demand data and cost items next to each other.",
      };
  }
}

/**
 * Kişiye özel ilk mesaj (TR/EN). Paylaşımın başlığına ve acı noktasına atıf
 * yapar; ölçülmemiş iddia kurmaz. E-posta için çıkış bağlantısı eklenir.
 */
export function composeOutreach(
  prospect: Pick<Prospect, "title" | "language" | "angle" | "source" | "community" | "author">,
  opts: OutreachOptions,
): HunterMessage {
  const base = opts.baseUrl.trim().replace(/\/+$/, "") || "https://www.aroless.tech";
  const sender = (opts.senderName ?? "Aroless").trim() || "Aroless";
  const title = shortTitle(prospect);
  const link = utmUrl(base, "/auth", prospect.source, "outreach");
  const contactLine = opts.forEmail
    ? prospect.language === "tr"
      ? "Bu e-posta, herkese açık paylaşımındaki iletişim bilgisi üzerine gönderildi."
      : "This email was sent to a contact address published with your public post."
    : null;
  const unsubLine =
    opts.forEmail && opts.unsubscribeUrl
      ? prospect.language === "tr"
        ? `Bir daha e-posta almamak için: ${opts.unsubscribeUrl}`
        : `To stop receiving these emails: ${opts.unsubscribeUrl}`
      : null;

  if (prospect.language === "tr") {
    const copy = angleCopyTr(prospect.angle, base);
    const subject = title
      ? `"${title}" hakkında kısa bir not`
      : "Ürün araştırması hakkında kısa bir not";
    const lines = [
      "Merhaba,",
      `${prospect.community} üzerinde paylaştığın${title ? ` "${title}" yazısını` : " yazıyı"} gördüm. ${copy.intro}`,
      "Ben Aroless'i kuruyorum: bir nişi gerçek kaynaklardan tarayıp ürün adaylarını talep verisiyle ölçen bir panel. Sonuç bulunamazsa boş döner, uydurma liste vermez. Ücretsiz hesapta 2 gerçek tarama var.",
      copy.advice,
      `Denemek istersen ücretsiz hesap: ${link}`,
      "Sadece bir fikir olsun diye yazdım. İşine yaramazsa bu mesajı yanıtlaman yeterli, bir daha yazmam.",
      `${sender}\nAroless — ${base}`,
    ];
    if (contactLine) lines.push(contactLine);
    if (unsubLine) lines.push(unsubLine);
    return { subject, body: lines.join("\n\n") };
  }

  const copy = angleCopyEn(prospect.angle, base);
  const subject = title ? `"${title}" — a quick note` : "A quick note on product research";
  const lines = [
    "Hi,",
    `I saw your post${title ? ` "${title}"` : ""} on ${prospect.community}. ${copy.intro}`,
    "I'm building Aroless: a panel that scans a niche from real sources and checks product candidates against measured demand. When it finds nothing, it returns an empty list instead of made-up winners. The free plan includes 2 real scans.",
    copy.advice,
    `If you want to try it: ${link}`,
    "Just sharing an idea. If it is not useful, reply and I will not write again.",
    `${sender}\nAroless — ${base}`,
  ];
  if (contactLine) lines.push(contactLine);
  if (unsubLine) lines.push(unsubLine);
  return { subject, body: lines.join("\n\n") };
}

/** Tek takip mesajı (otomatik e-postadan HUNTER_FOLLOWUP_DAYS gün sonra). */
export function composeFollowup(
  prospect: Pick<Prospect, "title" | "language" | "source">,
  opts: OutreachOptions,
): HunterMessage {
  const base = opts.baseUrl.trim().replace(/\/+$/, "") || "https://www.aroless.tech";
  const sender = (opts.senderName ?? "Aroless").trim() || "Aroless";
  const title = shortTitle(prospect);
  const link = utmUrl(base, "/auth", prospect.source, "followup");
  const tr = prospect.language === "tr";
  const subject = tr
    ? `Re: ${title ? `"${title}" hakkında kısa bir not` : "Ürün araştırması hakkında kısa bir not"}`
    : `Re: ${title ? `"${title}" — a quick note` : "A quick note on product research"}`;
  const lines = tr
    ? [
        "Merhaba,",
        title
          ? `Geçenlerde "${title}" hakkında kısa bir not yazmıştım.`
          : "Geçenlerde ürün araştırması hakkında kısa bir not yazmıştım.",
        `Sadece son bir kez hatırlatmak istedim: ücretsiz hesapta 2 gerçek tarama var, sonuç bulunamazsa boş döner. ${link}`,
        "İşine yaramayacaksa bu mesajı yanıtlaman yeterli; bir daha yazmam.",
        `${sender}\nAroless — ${base}`,
      ]
    : [
        "Hi,",
        title
          ? `I wrote a short note about "${title}" a few days ago.`
          : "I wrote a short note about product research a few days ago.",
        `Just one last reminder: the free plan includes 2 real scans, and it returns an empty list if it finds nothing. ${link}`,
        "If it is not useful, just reply and I will not write again.",
        `${sender}\nAroless — ${base}`,
      ];
  if (opts.forEmail && opts.unsubscribeUrl) {
    lines.push(
      tr
        ? `Bir daha e-posta almamak için: ${opts.unsubscribeUrl}`
        : `To stop receiving these emails: ${opts.unsubscribeUrl}`,
    );
  }
  return { subject, body: lines.join("\n\n") };
}

/** Düz metin gövdesini basit HTML'e çevirir (satır sonları korunur). */
export function plainTextToHtml(body: string): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return body
    .split(/\n{2,}/)
    .map((para) => `<p style="margin:0 0 12px;">${esc(para).replace(/\n/g, "<br />")}</p>`)
    .join("");
}

/* -------------------------------------------------------------- Durum oku */

function asString(value: unknown, max = 300): string {
  return String(value ?? "")
    .trim()
    .slice(0, max);
}

function parseProspect(raw: unknown): Prospect | null {
  const r = asRecord(raw);
  if (!r) return null;
  const id = asString(r["id"], 300);
  const source = asString(r["source"], 20) as HunterSource;
  if (!id || !HUNTER_SOURCE_LABEL[source]) return null;
  const status = asString(r["status"], 20);
  const angle = asString(r["angle"], 30) as HunterAngle;
  const language = asString(r["language"], 4) === "tr" ? "tr" : "en";
  const signals = Array.isArray(r["signals"])
    ? (r["signals"].filter((s) => typeof s === "string") as HunterSignalId[])
    : [];
  const contactSource = asString(r["contactSource"], 10);
  return {
    id,
    source,
    url: asString(r["url"], 600),
    author: r["author"] ? asString(r["author"], 100) : null,
    community: asString(r["community"], 100),
    title: asString(r["title"], 300),
    text: asString(r["text"], 3500),
    createdAt: asString(r["createdAt"], 40),
    engagement: Math.max(0, Number(r["engagement"] ?? 0) || 0),
    foundDay: asString(r["foundDay"], 10),
    snippet: asString(r["snippet"], 300),
    language,
    score: Math.max(0, Number(r["score"] ?? 0) || 0),
    signals,
    angle: angle || "general",
    contactEmail: normalizeEmail(r["contactEmail"]),
    contactSource: contactSource === "post" || contactSource === "site" ? contactSource : null,
    contactSite: r["contactSite"] ? asString(r["contactSite"], 600) : null,
    status:
      status === "emailed" || status === "followup_sent" || status === "ready" ? status : "new",
    ...(r["emailedAt"] ? { emailedAt: asString(r["emailedAt"], 40) } : {}),
    ...(r["emailTo"] ? { emailTo: asString(r["emailTo"], 254) } : {}),
    ...(r["followupDueAt"] ? { followupDueAt: asString(r["followupDueAt"], 40) } : {}),
    ...(r["followupSentAt"] ? { followupSentAt: asString(r["followupSentAt"], 40) } : {}),
    note: r["note"] ? asString(r["note"], 240) : null,
  };
}

export function parseHunterState(raw: unknown): HunterState {
  const r = asRecord(raw);
  const list = Array.isArray(r?.["prospects"]) ? r!["prospects"] : [];
  const prospects: Prospect[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    const p = parseProspect(item);
    if (!p || seen.has(p.id)) continue;
    seen.add(p.id);
    prospects.push(p);
  }
  const contactedRaw = Array.isArray(r?.["contactedEmails"]) ? r!["contactedEmails"] : [];
  const contactedEmails: { hash: string; at: string }[] = [];
  for (const item of contactedRaw) {
    const c = asRecord(item);
    const hash = asString(c?.["hash"], 64);
    if (!hash) continue;
    contactedEmails.push({ hash, at: asString(c?.["at"], 40) });
  }
  return { prospects, contactedEmails };
}

/** Eski kayıtları atarak kuyruğu sınırlar; iletişim özetleri en fazla 2000 kalır. */
export function trimHunterState(state: HunterState): HunterState {
  const prospects = [...state.prospects]
    .sort((a, b) => (b.foundDay || "").localeCompare(a.foundDay || ""))
    .slice(0, HUNTER_MAX_PROSPECTS);
  const contactedEmails = [...state.contactedEmails].slice(-2000);
  return { prospects, contactedEmails };
}

/** Günlük ilerleme kaydını okur; gün tutmuyorsa boş kayıt döner. */
export function parseHunterDayState(raw: unknown, day: string): HunterDayState {
  const r = asRecord(raw);
  const storedDay = asString(r?.["day"], 10);
  if (storedDay !== day) {
    return {
      day,
      scanned: 0,
      newCount: 0,
      emailed: 0,
      followups: 0,
      rounds: 0,
      digestSent: false,
      notified: false,
    };
  }
  return {
    day,
    scanned: Math.max(0, Number(r?.["scanned"] ?? 0) || 0),
    newCount: Math.max(0, Number(r?.["newCount"] ?? 0) || 0),
    emailed: Math.max(0, Number(r?.["emailed"] ?? 0) || 0),
    followups: Math.max(0, Number(r?.["followups"] ?? 0) || 0),
    rounds: Math.max(0, Number(r?.["rounds"] ?? 0) || 0),
    digestSent: r?.["digestSent"] === true,
    notified: r?.["notified"] === true,
    signups:
      typeof r?.["signups"] === "number" && Number.isFinite(r["signups"])
        ? Math.max(0, Math.round(r["signups"]))
        : undefined,
  };
}

export function parseHunterLastRun(raw: unknown): HunterLastRun | null {
  const r = asRecord(raw);
  if (!r) return null;
  const day = asString(r["day"], 10);
  if (day.length !== 10) return null;
  const note = asString(r["note"], 400);
  return {
    ok: r["ok"] === true,
    day,
    found: Math.max(0, Number(r["found"] ?? 0) || 0),
    newCount: Math.max(0, Number(r["newCount"] ?? 0) || 0),
    emailed: Math.max(0, Number(r["emailed"] ?? 0) || 0),
    followups: Math.max(0, Number(r["followups"] ?? 0) || 0),
    ready: Math.max(0, Number(r["ready"] ?? 0) || 0),
    digestSent: r["digestSent"] === true,
    note: note || null,
    ranAt: asString(r["ranAt"], 40) || null,
    dayCount: Math.max(0, Number(r["dayCount"] ?? 0) || 0),
    target: Math.max(0, Number(r["target"] ?? 0) || 0),
    signupsToday:
      typeof r["signupsToday"] === "number" && Number.isFinite(r["signupsToday"])
        ? Math.max(0, Math.round(r["signupsToday"]))
        : null,
  };
}

export function parseOptOutHashes(raw: unknown): string[] {
  const r = asRecord(raw);
  const list = Array.isArray(r?.["hashes"]) ? r!["hashes"] : [];
  return list
    .filter((v): v is string => typeof v === "string" && v.length >= 16)
    .map((v) => v.slice(0, 64));
}

/** E-postanın SHA-256 özeti (çıkış kaydı ve tekrar engeli için). */
export async function hashEmail(email: string): Promise<string> {
  const normalized = normalizeEmail(email) ?? "";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/* ---------------------------------------------------------------- Ayarlar */

/** Özet e-postanın alıcısı: HUNTER_EMAIL → LEADS_NOTIFICATION_EMAIL → SOCIAL_APPROVAL_EMAIL → DAILY_PRODUCT_EMAIL → destek. */
export function hunterRecipient(env: Record<string, string | undefined> = process.env): string {
  return String(
    env["HUNTER_EMAIL"] ||
      env["LEADS_NOTIFICATION_EMAIL"] ||
      env["SOCIAL_APPROVAL_EMAIL"] ||
      env["DAILY_PRODUCT_EMAIL"] ||
      "destek@aroless.tech",
  ).trim();
}

/** Günlük yeni aday hedefi (varsayılan 95; HUNTER_DAILY_TARGET ile değişir). */
export function hunterDailyTarget(env: Record<string, string | undefined> = process.env): number {
  const n = Number(String(env["HUNTER_DAILY_TARGET"] ?? "").trim());
  if (!Number.isFinite(n) || n < 1) return HUNTER_DAILY_TARGET;
  return Math.min(500, Math.round(n));
}

/**
 * Günlük üst sınır: hedef dolduktan sonra da gün boyu ek aday toplanır
 * (varsayılan 160; HUNTER_DAILY_MAX ile değişir, hedefin altına inemez).
 */
export function hunterDailyMax(
  env: Record<string, string | undefined> = process.env,
  target = hunterDailyTarget(env),
): number {
  const n = Number(String(env["HUNTER_DAILY_MAX"] ?? "").trim());
  const base = Number.isFinite(n) && n >= 1 ? Math.min(500, Math.round(n)) : Math.max(target, HUNTER_DAILY_MAX);
  return Math.max(target, base);
}

/**
 * Otomatik gönderimin gönderen adresi. Giriş/makbuz e-postalarının göndereninden
 * (RESEND_FROM_EMAIL / AWS_SES_FROM_EMAIL) AYRI tutulur: HUNTER_FROM_EMAIL ya da
 * varsayılan `Ad <merhaba@aroless.tech>`. Satır sonu ve geçersiz değer reddedilir.
 */
export function hunterFromEmail(
  env: Record<string, string | undefined> = process.env,
  senderName?: string,
): string {
  const fallbackName = (senderName ?? hunterSenderName(env)).replace(/[<>\r\n]/g, "").trim();
  const fallback = `${fallbackName || "Aroless"} <merhaba@aroless.tech>`;
  const raw = String(env["HUNTER_FROM_EMAIL"] ?? "")
    .replace(/[\r\n]/g, " ")
    .trim()
    .slice(0, 200);
  if (!raw) return fallback;
  const addr = (raw.match(/<([^>]+)>/)?.[1] ?? raw).trim();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,24}$/i.test(addr)) return fallback;
  if (raw.includes("<") && !raw.includes(">")) return fallback;
  return raw;
}

/** Günlük otomatik e-posta tavanı (1..95). */
export function hunterDailyEmailLimit(
  env: Record<string, string | undefined> = process.env,
): number {
  const n = Number(String(env["HUNTER_DAILY_EMAIL_LIMIT"] ?? "").trim());
  if (!Number.isFinite(n) || n < 1) return HUNTER_DEFAULT_EMAIL_LIMIT;
  return Math.min(HUNTER_MAX_EMAIL_LIMIT, Math.round(n));
}

/** Otomatik gönderim açık mı? (Varsayılan açık; HUNTER_OUTREACH=off kapatır.) */
export function hunterOutreachEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  const v = String(env["HUNTER_OUTREACH"] ?? "")
    .trim()
    .toLowerCase();
  return !(v === "off" || v === "0" || v === "false" || v === "no");
}

/** Gönderen adı (imzada görünür). */
export function hunterSenderName(env: Record<string, string | undefined> = process.env): string {
  return (
    String(env["HUNTER_SENDER_NAME"] ?? "")
      .trim()
      .slice(0, 60) || "Aroless"
  );
}

/** Adayın takip zamanı geldi mi? (tek takip; yalnız otomatik e-posta gitmişse.) */
export function isFollowupDue(
  prospect: Prospect,
  now = Date.now(),
  optOuts: ReadonlySet<string> = new Set(),
  emailHash?: string,
): boolean {
  if (prospect.status !== "emailed") return false;
  if (!prospect.emailTo || prospect.followupSentAt) return false;
  if (!prospect.followupDueAt) return false;
  const due = Date.parse(prospect.followupDueAt);
  if (!Number.isFinite(due) || due > now) return false;
  if (emailHash && optOuts.has(emailHash)) return false;
  return true;
}
