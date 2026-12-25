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
 *  - Reddit arama JSON'u  : "hangi ürünü satsam", "kazanan ürün", "product research"
 *  - Hacker News (Algolia): "what to sell online", "dropshipping"
 *  - Bluesky public API   : "dropshipping", "winning product", "ne satsam"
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
export const HUNTER_DAILY_TARGET = 95;
/** Aday sayılması için gereken en düşük niyet puanı. */
export const HUNTER_MIN_SCORE = 40;
/** Koşuda denenecek keşif turu sayısı (sayfa/ sıralama çeşitlemesi). */
export const HUNTER_MAX_ROUNDS = 3;
/** Otomatik e-posta için gereken en düşük puan. */
export const HUNTER_AUTO_EMAIL_MIN_SCORE = 55;
/** Günlük otomatik e-posta tavanı (varsayılan; env ile değişir). */
export const HUNTER_DEFAULT_EMAIL_LIMIT = 8;
/** Otomatik e-postadan sonra tek takip günü. */
export const HUNTER_FOLLOWUP_DAYS = 4;
/** Bu yaştan eski paylaşımlar aday olmaz (saat). */
export const HUNTER_LOOKBACK_HOURS = 336;
/** Özet e-postada gösterilen en fazla aday. */
export const HUNTER_DIGEST_LIMIT = 12;

export type HunterSource = "reddit" | "hackernews" | "bluesky";

export const HUNTER_SOURCE_LABEL: Record<HunterSource, string> = {
  reddit: "Reddit",
  hackernews: "Hacker News",
  bluesky: "Bluesky",
};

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
  | "pain"
  | "question"
  | "first-person"
  | "contact"
  | "fresh"
  | "engaged"
  | "self-promo"
  | "service-ad"
  | "old";

export const HUNTER_SIGNAL_LABEL: Record<HunterSignalId, string> = {
  "product-idea": "ürün arıyor",
  "product-research": "ürün araştırması",
  "platform-seller": "satıcı / pazaryeri",
  pain: "marj / acı noktası",
  question: "soru soruyor",
  "first-person": "kendi mağazası",
  contact: "iletişim var",
  fresh: "taze paylaşım",
  engaged: "etkileşim var",
  "self-promo": "kendini tanıtıyor",
  "service-ad": "hizmet reklamı",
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
};

export type HunterMessage = { subject: string; body: string };

export type HunterRequest = {
  source: HunterSource;
  key: string;
  url: string;
  headers?: Record<string, string>;
};

/* --------------------------------------------------------------- İstekler */

const REDDIT_QUERIES = [
  '"what product should i sell"',
  '"what should i sell" online',
  '"winning product" dropshipping',
  '"product research"',
  '"product ideas" shopify',
  '"dropshipping" help OR advice OR recommend',
  'subreddit:dropshipping "what to sell" OR "winning product"',
  'subreddit:shopify "product research" OR "what to sell"',
  'subreddit:ecommerce "product ideas" OR "winning product"',
  '"ne satsam" OR "kazanan ürün" OR "ürün araştırma"',
  '"trendyol" satıcı OR "hepsiburada" satıcı',
  '"e-ticaret" mağaza OR ürün OR satış',
];

const HN_QUERIES = [
  "what to sell online",
  "dropshipping",
  "ecommerce product ideas",
  "product research",
  "shopify store",
  "winning product",
  "online store selling",
  "ne satsam",
];

const BLUESKY_QUERIES = [
  "dropshipping",
  '"winning product"',
  '"product research"',
  '"what to sell"',
  '"what should i sell"',
  'shopify "product ideas"',
  'ecommerce "online store"',
  '"ne satsam"',
  '"kazanan ürün"',
  '"ürün araştırma"',
  "trendyol satıcı",
  '"e-ticaret" ürün',
];

/**
 * Keşif istekleri. `round` 0..2 arası turları çeşitlendirir: Reddit sıralaması
 * değişir, Hacker News sayfası ilerler, Bluesky sıralaması değişir. Böylece
 * aynı sorgu daha fazla paylaşıma ulaşır. `key` kaynağı/turu ayırt eder.
 */
export function buildHunterRequests(round = 0): HunterRequest[] {
  const r = Math.max(0, Math.min(HUNTER_MAX_ROUNDS - 1, Math.floor(round)));
  const out: HunterRequest[] = [];
  const redditSort = r === 0 ? "new" : r === 1 ? "relevance" : "top";
  for (const q of REDDIT_QUERIES) {
    out.push({
      source: "reddit",
      key: `reddit:r${r}:${q}`,
      url: `https://www.reddit.com/search.json?q=${encodeURIComponent(q)}&sort=${redditSort}&t=month&limit=100&raw_json=1`,
      headers: { "User-Agent": "aroless-customer-hunter/1.0 (https://aroless.tech)" },
    });
  }
  for (const q of HN_QUERIES) {
    out.push({
      source: "hackernews",
      key: `hn:r${r}:${q}`,
      url: `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(q)}&tags=story&hitsPerPage=100&page=${r}`,
    });
  }
  const bskySort = r === 0 ? "latest" : "top";
  for (const q of BLUESKY_QUERIES) {
    out.push({
      source: "bluesky",
      key: `bluesky:r${r}:${q}`,
      url: `https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts?q=${encodeURIComponent(q)}&limit=100&sort=${bskySort}`,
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

/** Hacker News Algolia yanıtı → ham adaylar. */
export function parseHackerNews(json: unknown): RawProspect[] {
  const root = asRecord(json);
  const hits = Array.isArray(root?.["hits"]) ? root!["hits"] : [];
  const out: RawProspect[] = [];
  for (const hit of hits) {
    const h = asRecord(hit);
    if (!h) continue;
    const id = clean(h["objectID"], 32);
    const title = clean(h["title"] ?? h["story_title"], 300);
    if (!id || !title) continue;
    const author = clean(h["author"], 60);
    if (!author || author === "deleted") continue;
    const body = stripHtml(clean(h["story_text"] ?? h["comment_text"], 3500));
    out.push({
      id: `hn:${id}`,
      source: "hackernews",
      url: `https://news.ycombinator.com/item?id=${encodeURIComponent(id)}`,
      author,
      community: "Hacker News",
      title,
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
export function parseHunterPayload(source: HunterSource, json: unknown): RawProspect[] {
  if (source === "reddit") return parseRedditListing(json);
  if (source === "hackernews") return parseHackerNews(json);
  if (source === "bluesky") return parseBluesky(json);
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
    id: "product-idea",
    weight: 30,
    words: [
      "what product should i sell",
      "what should i sell",
      "what to sell",
      "what product to sell",
      "what niche should i",
      "product idea",
      "product ideas",
      "winning product",
      "winning products",
      "ne satsam",
      "ne satabilirim",
      "hangi ürünü satsam",
      "hangi ürünü",
      "hangi niş",
      "kazanan ürün",
      "ürün önerisi",
      "ürün fikri",
      "ne satabilirim",
      "satmak istiyorum",
    ],
  },
  {
    id: "product-research",
    weight: 22,
    words: [
      "product research",
      "ürün araştır",
      "ürün araştırma",
      "research tool",
      "product research tool",
      "find a product",
      "find winning",
      "ürün bul",
      "niche research",
      "validate product",
      "product validation",
      "test product before",
      "supplier",
      "tedarikçi",
      "trend tool",
      "trending product",
      "trending products",
      "yükselen ürün",
      "araç öner",
      "tool recommend",
      "which tool",
      "hangi araç",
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
      "ecommerce store",
      "online store",
      "mağaza aç",
      "mağazam",
      "satıcıyım",
      "satıcı",
    ],
  },
  {
    id: "pain",
    weight: 10,
    words: [
      "margin",
      "margins",
      "marj",
      "marjı",
      "profit",
      "profitable",
      "kâr",
      "kârlı",
      "kâr marjı",
      "commission",
      "komisyon",
      "supplier price",
      "tedarik fiyat",
      "ads are expensive",
      "ad costs",
      "reklam maliyet",
      "reklam pahalı",
      "sales dropped",
      "sales are slow",
      "not selling",
      "satışlar düştü",
      "satış yok",
      "satmıyor",
      "roas",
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
];

const SERVICE_AD_WORDS = [
  "we offer",
  "our agency",
  "book a call",
  "hire me",
  "for hire",
  "freelancer available",
  "hizmet veriyoruz",
  "ajansımız",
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

function containsAny(haystack: string, words: readonly string[]): boolean {
  for (const word of words) {
    if (haystack.includes(word)) return true;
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
  const combined = lowerTr(`${raw.title}\n${raw.text}`);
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
      score += 18;
      signals.push("fresh");
    } else if (ageHours <= 72) {
      score += 10;
      signals.push("fresh");
    } else if (ageHours <= 168) {
      score += 4;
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

  if (containsAny(padded, SELF_PROMO_WORDS)) {
    score -= 45;
    signals.push("self-promo");
  }
  if (containsAny(padded, SERVICE_AD_WORDS)) {
    score -= 30;
    signals.push("service-ad");
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    signals,
    angle: pickAngle(combined),
    language: detectLanguage(`${raw.title}\n${raw.text}`),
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
  const best = new Map<string, RawProspect & HunterScore>();
  for (const r of raw) {
    if (known.has(r.id)) continue;
    const scored = scoreProspect(r, now);
    if (scored.score < HUNTER_MIN_SCORE) continue;
    if (scored.signals.includes("old")) continue;
    if (scored.signals.includes("self-promo")) continue;
    const prev = best.get(r.id);
    if (!prev || scored.score > prev.score) best.set(r.id, { ...r, ...scored });
  }
  return [...best.values()]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const ca = Date.parse(a.createdAt) || 0;
      const cb = Date.parse(b.createdAt) || 0;
      if (cb !== ca) return cb - ca;
      return a.id.localeCompare(b.id);
    })
    .slice(0, Math.max(0, limit));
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
  const base = baseUrl.trim().replace(/\/+$/, "") || "https://aroless.tech";
  return `${base}${path}?utm_source=hunter&utm_medium=${medium}&utm_campaign=${source}`;
}

type AngleCopy = { intro: string; advice: string };

function angleCopyTr(angle: HunterAngle, baseUrl: string): AngleCopy {
  const base = baseUrl.trim().replace(/\/+$/, "") || "https://aroless.tech";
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
  const base = baseUrl.trim().replace(/\/+$/, "") || "https://aroless.tech";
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
  const base = opts.baseUrl.trim().replace(/\/+$/, "") || "https://aroless.tech";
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
  const base = opts.baseUrl.trim().replace(/\/+$/, "") || "https://aroless.tech";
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
  const source = asString(r["source"], 20);
  if (!id || (source !== "reddit" && source !== "hackernews" && source !== "bluesky")) return null;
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

/** Günlük otomatik e-posta tavanı (1..25). */
export function hunterDailyEmailLimit(
  env: Record<string, string | undefined> = process.env,
): number {
  const n = Number(String(env["HUNTER_DAILY_EMAIL_LIMIT"] ?? "").trim());
  if (!Number.isFinite(n) || n < 1) return HUNTER_DEFAULT_EMAIL_LIMIT;
  return Math.min(25, Math.round(n));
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
