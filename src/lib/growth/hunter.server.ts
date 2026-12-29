/**
 * BÜYÜME MOTORU — MÜŞTERİ AVCISI (sunucu işleyicisi).
 *
 * Günlük cron (`/api/cron/radar-refresh`) bu işi HER GÜN koşar; ayrıca gün
 * boyunca `/api/cron/hunter` koşar (her saat başı, Vercel cron) ve günlük
 * hedefe (varsayılan 150 yeni aday) ulaşana kadar keşfi sürdürür. Elle denemek
 * için: `GET /api/cron/radar-refresh?job=hunter` (force=1 gün kilidini atlar).
 *
 * AKIŞ:
 *  1. Herkese açık kaynaklardan (web araması, YouTube, Etsy Forumu, Shopify
 *     Forumu, Wix Forumu, WooCommerce Forumu) yeni paylaşımlar/mağaza sayfaları paralel çekilir;
 *     turlar sayfa/sıralama çeşitlendirir, hepsi tek zaman
 *     bütçesiyle sınırlıdır. Günlük ilerleme `growth:hunter:day:v1` içinde
 *     tutulur; hedefe ulaşılmadıysa sonraki koşu kaldığı yerden sürer.
 *  2. Paylaşımlar niyet puanına göre süzülür ( `hunter.ts` ), bilinen adaylar
 *     ve eşik altı paylaşımlar elenir.
 *  3. Seçilen adayların iletişim adresi aranır: önce paylaşımın kendisinde,
 *     yoksa paylaşımda verilen herkese açık sitede YALNIZ rol adresleri
 *     (info@, hello@, contact@, sales@, destek@ ...). Site okuması SSRF'e karşı
 *     korumalıdır (yalnız http/https, özel IP yasak, yönlendirme takip edilmez,
 *     boyut ve süre sınırlı).
 *  4. E-posta sağlayıcısı açıksa uygun adaylara kişiye özel kısa e-posta
 *     gönderilir (günlük tavan: `HUNTER_DAILY_EMAIL_LIMIT`, varsayılan 95;
 *     otomatik gönderim varsayılan AÇIK). Bu e-postalar giriş/makbuz
 *     e-postalarından AYRI gönderen adresiyle gider (`HUNTER_FROM_EMAIL`,
 *     varsayılan `merhaba@aroless.tech`). Her e-postada imzalı çıkış bağlantısı
 *     vardır; çıkış yapan adrese bir daha yazılmaz. Aynı adrese ikinci kez yazılmaz.
 *  5. Otomatik e-posta almış adaylara 4 gün sonra TEK takip gider.
 *  6. Sahibe günlük özet e-postası günde EN FAZLA BİR KEZ ve HER GÜN gider:
 *     ana günlük koşu (06:00) hedef dolmasa da `digest: "always"` ile gönderir;
 *     gün içi koşular hedefe ulaşılınca ya da 22:00 UTC sonrası gönderir.
 *     E-posta sağlayıcısı yoksa özet gönderilemez; sonuç ve neden `/health` ve
 *     cron yanıtında yazılıdır. Ayrıca admin hesabına günde bir kez panel
 *     bildirimi (`notifications`, type `hunter_daily`) yazılır.
 *
 * Hata fırlatmaz; her sorun `notes` / `note` alanında adıyla yazılır.
 */

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import type { SendEmailArgs, SendEmailResult } from "@/lib/email-service";
import {
  HUNTER_AUTO_EMAIL_MIN_SCORE,
  HUNTER_DAY_KEY,
  HUNTER_DIGEST_LIMIT,
  HUNTER_FOLLOWUP_DAYS,
  HUNTER_LAST_RUN_KEY,
  HUNTER_LOCK_KEY,
  HUNTER_MAX_ROUNDS,
  HUNTER_MIN_SCORE,
  HUNTER_OPTOUT_KEY,
  HUNTER_SOURCE_LABEL,
  HUNTER_STATE_KEY,
  SIGNUP_DAILY_TARGET,
  buildHunterRequests,
  buildProspect,
  composeFollowup,
  composeOutreach,
  extractBusinessEmails,
  extractEmailFromText,
  extractExternalLinks,
  hashEmail,
  hunterDailyEmailLimit,
  hunterDailyMax,
  hunterDailyTarget,
  hunterFromEmail,
  hunterOutreachEnabled,
  hunterRecipient,
  hunterSenderName,
  isFollowupDue,
  parseHunterDayState,
  parseHunterLastRun,
  parseHunterPayload,
  parseHunterState,
  parseOptOutHashes,
  selectNewProspects,
  trimHunterState,
  type HunterDayState,
  type HunterMessage,
  type HunterRequest,
  type HunterSource,
  type Prospect,
  type RawProspect,
} from "./hunter";
import {
  buildHunterDigestEmail,
  buildMailtoUrl,
  buildProspectEmail,
  type HunterDigestItem,
} from "./hunter-email";
import { readGrowthState, writeGrowthState } from "./growth-state.server";
import {
  normalizeEmail,
  signUnsubscribeToken,
  unsubscribeSecret,
  unsubscribeUrl,
} from "./unsubscribe";

/** Tek keşif turu için toplam süre bütçesi (paralel koşarlar). */
const DISCOVERY_BUDGET_MS = 30_000;
/** İletişim sayfası okumaları için toplam bütçe. */
const ENRICH_BUDGET_MS = 30_000;
/** Tek site okuması için süre sınırı (ana sayfa + iletişim/hakkında sayfası). */
const ENRICH_PER_SITE_MS = 8_000;
/** Ana sayfada e-posta yoksa denenecek iletişim sayfası yolları. */
const CONTACT_PATHS = [
  "/pages/contact",
  "/pages/contact-us",
  "/contact",
  "/contact-us",
  "/about",
  "/pages/about",
  "/about-us",
  "/support",
  "/pages/faq",
  "/faq",
  "/imprint",
];
/** Site/ürün/video sayfasında bulunan iletişim adresi için otomatik e-posta alt puanı. */
const SITE_CONTACT_MIN_SCORE = 30;
/** Bir turda okunacak en fazla herkese açık site. */
const ENRICH_MAX_SITES = 50;
/** Koşu kilidinin ömrü: bu süre içinde ikinci koşu beklemeden çıkar. */
const LOCK_TTL_MS = 6 * 60_000;
/** Ayrı cron koşusunun varsayılan toplam süre bütçesi (Vercel tavanı 300 sn). */
const DEFAULT_RUN_BUDGET_MS = 240_000;
/** Tek e-posta gönderimi için bekleme sınırı (email-service içinde 10 sn var). */
const SEND_TIMEOUT_MS = 12_000;
/** Bir koşuda gönderilecek en fazla takip. */
const FOLLOWUP_LIMIT = 20;
/** Okunacak en fazla site boyutu (karakter). */
const PAGE_MAX_CHARS = 400_000;
const PAGE_MAX_BYTES = 1_000_000;
const USER_AGENT = "aroless-customer-hunter/1.0 (+https://aroless.tech)";

export type HunterRunOptions = {
  now?: number;
  baseUrl?: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  /** Test için enjekte edilebilir gönderici; varsayılan `trySendEmail`. */
  sendEmail?: (args: SendEmailArgs) => Promise<SendEmailResult>;
  /** Aynı gün ikinci kez gerçek koşu (elle test). */
  force?: boolean;
  /** Günlük özet ne zaman gönderilsin: "auto" (hedef/gün sonu), "always" (ilk koşu), "never". */
  digest?: "auto" | "always" | "never";
  /** Koşunun toplam süre bütçesi (ms). */
  timeBudgetMs?: number;
};

export type HunterRunResult = {
  ok: boolean;
  day: string;
  alreadyRanToday: boolean;
  found: number;
  newCount: number;
  emailed: number;
  followups: number;
  ready: number;
  digestSent: boolean;
  notes: string[];
  note: string | null;
  /** Bugün toplam bulunan yeni aday. */
  dayCount: number;
  /** Bugünkü hedef. */
  target: number;
  /** Günlük hedefe ulaşıldı mı? */
  targetReached: boolean;
  /** Bu koşuda tamamlanan keşif turu sayısı. */
  rounds: number;
  /** Başka bir koşu sürüyordu, iş yapılmadı. */
  busy?: boolean;
  /** Bugün Aroless'e gelen yeni kayıt sayısı (okunamadıysa null). */
  signupsToday: number | null;
  /** Günlük kayıt hedefi (varsayılan 150). */
  signupTarget: number;
};

function defaultBaseUrl(env: Record<string, string | undefined>): string {
  return (
    env["APP_URL"] ??
    env["PUBLIC_APP_URL"] ??
    env["VITE_APP_URL"] ??
    "https://www.aroless.tech"
  ).trim();
}

function short(err: unknown, max = 120): string {
  const text =
    err instanceof Error ? err.message : typeof err === "string" ? err : "bilinmeyen hata";
  return text.replace(/\s+/g, " ").trim().slice(0, max) || "bilinmeyen hata";
}

function localEmailConfigured(env: Record<string, string | undefined>): boolean {
  const resend = ["RESEND_API_KEY", "RESEND_API_KEY_2", "RESEND_API_KEY_3"].some((k) =>
    Boolean(String(env[k] ?? "").trim()),
  );
  if (resend) return true;
  return Boolean(
    String(env["AWS_ACCESS_KEY_ID"] ?? "").trim() &&
    String(env["AWS_SECRET_ACCESS_KEY"] ?? "").trim(),
  );
}

async function sendWithTimeout(
  send: (args: SendEmailArgs) => Promise<SendEmailResult>,
  args: SendEmailArgs,
): Promise<SendEmailResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      send(args),
      new Promise<SendEmailResult>((resolve) => {
        timer = setTimeout(() => resolve({ sent: false, reason: "send_timeout" }), SEND_TIMEOUT_MS);
      }),
    ]);
  } catch (err) {
    return { sent: false, reason: short(err, 60) };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/* --------------------------------------------------------- Kaynak çekimi */

/** Kaynak yanıt hatası; 429'da sunucunun önerdiği bekleme süresini taşır. */
class HunterHttpError extends Error {
  readonly status: number;
  readonly retryAfterMs: number;
  constructor(status: number, retryAfterMs = 0) {
    super(`HTTP ${status}`);
    this.name = "HunterHttpError";
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

/** Retry-After başlığı (saniye ya da tarih) → bekleme süresi (en fazla 10 sn). */
function retryAfterMsFrom(res: Response): number {
  const raw = res.headers.get("retry-after");
  if (!raw) return 0;
  const sec = Number(raw);
  if (Number.isFinite(sec) && sec > 0) return Math.min(10_000, sec * 1000);
  const at = Date.parse(raw);
  if (!Number.isFinite(at)) return 0;
  return Math.max(0, Math.min(10_000, at - Date.now()));
}

async function fetchText(
  fetchImpl: typeof fetch,
  req: HunterRequest,
  timeoutMs: number,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(500, timeoutMs));
  try {
    const res = await fetchImpl(req.url, {
      method: "GET",
      headers: { Accept: "text/html, text/plain;q=0.9", ...(req.headers ?? {}) },
      signal: controller.signal,
    });
    if (!res.ok) throw new HunterHttpError(res.status, retryAfterMsFrom(res));
    return await res.text();
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") throw new Error("timeout");
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(
  fetchImpl: typeof fetch,
  req: HunterRequest,
  timeoutMs: number,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(500, timeoutMs));
  try {
    const res = await fetchImpl(req.url, {
      method: "GET",
      headers: { Accept: "application/json, text/plain;q=0.9", ...(req.headers ?? {}) },
      signal: controller.signal,
    });
    if (!res.ok) throw new HunterHttpError(res.status, retryAfterMsFrom(res));
    return await res.json();
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") throw new Error("timeout");
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/* ---------------------------------------------------- Güvenli sayfa okuma */

/** Özel / ayrılmış IP mi? (SSRF koruması) */
export function isPrivateIp(ip: string): boolean {
  const v = ip.trim().toLowerCase();
  const kind = isIP(v);
  if (kind === 4) {
    const p = v.split(".").map((n) => Number(n));
    if (p.length !== 4 || p.some((n) => !Number.isFinite(n))) return true;
    const [a, b] = p as [number, number, number, number];
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (kind === 6) {
    return (
      v === "::" ||
      v === "::1" ||
      v.startsWith("fc") ||
      v.startsWith("fd") ||
      v.startsWith("fe80") ||
      v.startsWith("::ffff:") ||
      v.startsWith("ff")
    );
  }
  return true;
}

/** Herkese açık http(s) adresi mi? DNS sonucu da kontrol edilir. */
export async function isPublicHttpUrl(url: URL): Promise<boolean> {
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  if (url.username || url.password) return false;
  if (url.port && !["80", "443", "8080", "8443"].includes(url.port)) return false;
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    return false;
  }
  if (isIP(host)) return !isPrivateIp(host);
  try {
    const results = await lookup(host, { all: true, verbatim: true });
    if (results.length === 0) return false;
    return results.every((r) => !isPrivateIp(r.address));
  } catch {
    return false;
  }
}

type SafePage = { status: number; text: string; finalUrl: string };

/**
 * Güvenli sayfa okuma: her yönlendirme adımında SSRF kontrolü yeniden yapılır
 * (en fazla 4 adım). 3xx yanıtı boş sayılmaz; hedef herkese açıksa izlenir.
 */
async function fetchSafePage(
  fetchImpl: typeof fetch,
  start: URL,
  timeoutMs: number,
  limits?: { maxChars?: number; maxBytes?: number },
): Promise<SafePage | null> {
  const maxChars = limits?.maxChars ?? PAGE_MAX_CHARS;
  const maxBytes = limits?.maxBytes ?? PAGE_MAX_BYTES;
  let current = start;
  for (let hop = 0; hop < 4; hop += 1) {
    if (!(await isPublicHttpUrl(current))) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(500, timeoutMs));
    try {
      const res = await fetchImpl(current.toString(), {
        method: "GET",
        redirect: "manual",
        headers: { "User-Agent": USER_AGENT, Accept: "text/html, text/plain;q=0.8" },
        signal: controller.signal,
      });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) return { status: res.status, text: "", finalUrl: current.toString() };
        let next: URL;
        try {
          next = new URL(loc, current);
        } catch {
          return null;
        }
        if (next.protocol !== "https:" && next.protocol !== "http:") return null;
        current = next;
        continue;
      }
      if (res.status < 200 || res.status >= 300) {
        return { status: res.status, text: "", finalUrl: current.toString() };
      }
      const len = Number(res.headers.get("content-length") ?? "");
      if (Number.isFinite(len) && len > maxBytes) {
        return { status: res.status, text: "", finalUrl: current.toString() };
      }
      const text = (await res.text()).slice(0, maxChars);
      return { status: res.status, text, finalUrl: current.toString() };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

/** Sayfa HTML'inden iletişim/hakkında bağlantılarını çıkarır (en fazla 4). */
function htmlContactLinks(html: string, base: URL): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const re = /href\s*=\s*["']([^"'#]+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && out.length < 4) {
    const href = m[1] ?? "";
    if (!/contact|about|destek|ileti[sş]im|support|help|faq|imprint|impressum/i.test(href)) continue;
    if (/^(mailto:|tel:|javascript:)/i.test(href)) continue;
    let u: URL;
    try {
      u = new URL(href, base);
    } catch {
      continue;
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") continue;
    const key = `${u.origin}${u.pathname}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

/**
 * Ana sayfa + iletişim/hakkında sayfalarında iş e-postası arar. Ana sayfada
 * bulunan iletişim bağlantıları sabit yollardan önce denenir; yönlendirmeler
 * güvenli biçimde izlenir; bir sitede en fazla 6 sayfa okunur.
 */
async function fetchPageBusinessEmails(
  fetchImpl: typeof fetch,
  rawUrl: string,
  timeoutMs: number,
): Promise<string[]> {
  let base: URL;
  try {
    base = new URL(rawUrl);
  } catch {
    return [];
  }
  const deadline = Date.now() + Math.max(500, timeoutMs);
  const queue: string[] = [base.toString()];
  for (const path of CONTACT_PATHS) queue.push(new URL(path, base.origin).toString());
  const seen = new Set<string>();
  let tried = 0;
  while (queue.length > 0 && tried < 6) {
    const remaining = deadline - Date.now();
    if (remaining < 300) break;
    const target = queue.shift()!;
    let url: URL;
    try {
      url = new URL(target);
    } catch {
      continue;
    }
    const key = `${url.origin}${url.pathname}`;
    if (seen.has(key)) continue;
    seen.add(key);
    tried += 1;
    const page = await fetchSafePage(fetchImpl, url, Math.min(3000, remaining));
    if (!page) continue;
    const emails = extractBusinessEmails(page.text).slice(0, 2);
    if (emails.length > 0) return emails;
    if (tried === 1 && page.text) {
      const extra = htmlContactLinks(page.text, new URL(page.finalUrl));
      for (const link of extra.reverse()) queue.unshift(link);
    }
  }
  return [];
}

/* ------------------------------------------------------------ İşleyici */

type Contact = {
  email: string | null;
  source: "post" | "site" | null;
  site: string | null;
};

/** Platform sayfasında (Gumroad ürün sayfası vb.) satıcının yazdığı adres. */
function extractPublishedEmails(raw: string, skipDomains: readonly string[]): string[] {
  const matches = String(raw ?? "").match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}/gi) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of matches) {
    const email = normalizeEmail(m);
    if (!email || seen.has(email)) continue;
    if (extractEmailFromText(email) !== email) continue;
    const domain = email.split("@")[1] ?? "";
    if (skipDomains.some((d) => domain === d || domain.endsWith(`.${d}`))) continue;
    seen.add(email);
    out.push(email);
    if (out.length >= 2) break;
  }
  return out;
}

/** YouTube izleme sayfasındaki açıklama metni (JSON kaçışları çözülür). */
function htmlYouTubeDescription(html: string): string {
  const match =
    html.match(/"attributedDescription":\{"content":"((?:[^"\\]|\\.)*)"/) ??
    html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/);
  const raw = match?.[1] ?? "";
  if (!raw) return "";
  try {
    return JSON.parse(`"${raw}"`);
  } catch {
    return raw.replace(/\\n/g, "\n").replace(/\\"/g, '"');
  }
}

/**
 * YouTube videosunda satıcı iletişimi: önce açıklamadaki e-posta, yoksa
 * açıklamadaki kendi mağaza bağlantısının iletişim sayfası taranır.
 */
async function findYouTubeContact(
  fetchImpl: typeof fetch,
  videoUrl: string,
  timeoutMs: number,
): Promise<{ email: string; site: string } | null> {
  const deadline = Date.now() + Math.max(500, timeoutMs);
  let url: URL;
  try {
    url = new URL(videoUrl);
  } catch {
    return null;
  }
  const page = await fetchSafePage(fetchImpl, url, Math.min(6000, timeoutMs), {
    maxChars: 1_900_000,
    maxBytes: 2_600_000,
  });
  if (!page || page.status < 200 || page.status >= 300) return null;
  const desc = htmlYouTubeDescription(page.text);
  if (!desc) return null;
  const direct = extractEmailFromText(desc);
  if (direct) return { email: direct, site: videoUrl };
  const link = extractExternalLinks(desc)[0];
  if (!link) return null;
  const remaining = deadline - Date.now();
  if (remaining < 800) return null;
  const emails = await fetchPageBusinessEmails(fetchImpl, link, Math.min(6000, remaining));
  return emails[0] ? { email: emails[0], site: link } : null;
}

/**
 * Gumroad ürün sayfasında satıcı iletişimi: sayfadaki rol adresi ya da satıcının
 * ürün açıklamasında yazdığı adres (Gumroad'ın kendi adresleri hariç). Yoksa
 * satıcının profil sayfası taranır.
 */
async function findGumroadContact(
  fetchImpl: typeof fetch,
  productUrl: string,
  timeoutMs: number,
): Promise<{ email: string; site: string } | null> {
  const deadline = Date.now() + Math.max(500, timeoutMs);
  let url: URL;
  try {
    url = new URL(productUrl);
  } catch {
    return null;
  }
  const page = await fetchSafePage(fetchImpl, url, Math.min(6000, timeoutMs));
  if (page && page.status >= 200 && page.status < 300) {
    const role = extractBusinessEmails(page.text);
    if (role[0]) return { email: role[0], site: productUrl };
    const published = extractPublishedEmails(page.text, ["gumroad.com", "gumroad.org"]);
    if (published[0]) return { email: published[0], site: productUrl };
  }
  const remaining = deadline - Date.now();
  if (remaining < 800) return null;
  const profile = await fetchSafePage(
    fetchImpl,
    new URL("/", url),
    Math.min(4000, remaining),
  );
  if (!profile || profile.status < 200 || profile.status >= 300) return null;
  const role = extractBusinessEmails(profile.text);
  if (role[0]) return { email: role[0], site: url.origin };
  const published = extractPublishedEmails(profile.text, ["gumroad.com", "gumroad.org"]);
  if (published[0]) return { email: published[0], site: url.origin };
  return null;
}

/** HTML'deki dış bağlantılardan mağaza/kişisel site adaylarını süzer. */
function htmlOwnSiteLinks(html: string, skipHostPattern: RegExp): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const re = /href="(https?:\/\/[^"#]+)"/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && out.length < 5) {
    const raw = m[1]!.replace(/&amp;/g, "&");
    let host = "";
    try {
      host = new URL(raw).hostname.toLowerCase();
    } catch {
      continue;
    }
    if (skipHostPattern.test(host)) continue;
    const ext = extractExternalLinks(raw)[0];
    if (!ext || seen.has(ext)) continue;
    seen.add(ext);
    out.push(ext);
  }
  return out;
}

/**
 * Shopify Forumu konusu (Discourse JSON): ilk gönderideki e-posta ya da
 * satıcının mağaza bağlantısı taranır.
 */
async function findShopifyForumContact(
  fetchImpl: typeof fetch,
  topicUrl: string,
  timeoutMs: number,
): Promise<{ email: string; site: string } | null> {
  const deadline = Date.now() + Math.max(500, timeoutMs);
  let url: URL;
  try {
    url = new URL(topicUrl);
  } catch {
    return null;
  }
  const jsonUrl = new URL(url.pathname.replace(/\/+$/, "") + ".json", url);
  const page = await fetchSafePage(fetchImpl, jsonUrl, Math.min(6000, timeoutMs));
  if (!page || page.status < 200 || page.status >= 300) return null;
  let data: unknown;
  try {
    data = JSON.parse(page.text);
  } catch {
    return null;
  }
  const root = data as Record<string, unknown>;
  const stream = root["post_stream"] as Record<string, unknown> | undefined;
  const posts = Array.isArray(stream?.["posts"]) ? (stream!["posts"] as unknown[]) : [];
  const first = posts[0] as Record<string, unknown> | undefined;
  const cooked = typeof first?.["cooked"] === "string" ? (first["cooked"] as string) : "";
  if (!cooked) return null;
  const direct = extractEmailFromText(cooked.replace(/<[^>]+>/g, " "));
  if (direct) return { email: direct, site: topicUrl };
  const link = extractExternalLinks(cooked)[0];
  if (!link) return null;
  const remaining = deadline - Date.now();
  if (remaining < 800) return null;
  const emails = await fetchPageBusinessEmails(fetchImpl, link, Math.min(6000, remaining));
  return emails[0] ? { email: emails[0], site: link } : null;
}

/** Etsy Forumu konusu: satıcının konuda verdiği mağaza/dış site bağlantısı taranır. */
async function findEtsyForumContact(
  fetchImpl: typeof fetch,
  topicUrl: string,
  timeoutMs: number,
): Promise<{ email: string; site: string } | null> {
  const deadline = Date.now() + Math.max(500, timeoutMs);
  let url: URL;
  try {
    url = new URL(topicUrl);
  } catch {
    return null;
  }
  const page = await fetchSafePage(fetchImpl, url, Math.min(6000, timeoutMs));
  if (!page || page.status < 200 || page.status >= 300) return null;
  const direct = extractPublishedEmails(page.text, [
    "etsy.com",
    "etsystatic.com",
    "bevylabs.com",
    "cloudinary.com",
  ]);
  if (direct[0]) return { email: direct[0], site: topicUrl };
  const link = htmlOwnSiteLinks(
    page.text,
    /etsy\.com|etsystatic|bevy|cloudinary|posthog|google|gstatic|googleapis|cloudflare|schema\.org|w3\.org|facebook|twitter|instagram|pinterest|youtube|tiktok|linkedin/i,
  )[0];
  if (!link) return null;
  const remaining = deadline - Date.now();
  if (remaining < 800) return null;
  const emails = await fetchPageBusinessEmails(fetchImpl, link, Math.min(6000, remaining));
  return emails[0] ? { email: emails[0], site: link } : null;
}

type EnrichTask = {
  id: string;
  kind: "site" | "gumroad" | "youtube" | "etsyforum" | "shopifyforum" | "wixforum" | "wooforum";
  target: string;
};

/**
 * WooCommerce Forumu konusu (WordPress.org HTML): gönderideki e-posta ya da
 * satıcının mağaza bağlantısı taranır (WordPress.org bağlantıları atlanır).
 */
async function findWooForumContact(
  fetchImpl: typeof fetch,
  topicUrl: string,
  timeoutMs: number,
): Promise<{ email: string; site: string } | null> {
  const deadline = Date.now() + Math.max(500, timeoutMs);
  let url: URL;
  try {
    url = new URL(topicUrl);
  } catch {
    return null;
  }
  const page = await fetchSafePage(fetchImpl, url, Math.min(6000, timeoutMs));
  if (!page || page.status < 200 || page.status >= 300) return null;
  const direct = extractPublishedEmails(page.text, [
    "wordpress.org",
    "w.org",
    "gravatar.com",
    "automattic.com",
  ]);
  if (direct[0]) return { email: direct[0], site: topicUrl };
  const link = htmlOwnSiteLinks(
    page.text,
    /wordpress\.org|w\.org|gravatar|automattic|wp\.com|jetpack|google|gstatic|googleapis|cloudflare|schema\.org|w3\.org|facebook|twitter|instagram|pinterest|youtube|tiktok|linkedin/i,
  )[0];
  if (!link) return null;
  const remaining = deadline - Date.now();
  if (remaining < 800) return null;
  const emails = await fetchPageBusinessEmails(fetchImpl, link, Math.min(6000, remaining));
  return emails[0] ? { email: emails[0], site: link } : null;
}

/** Adayların iletişim adresini bulur (paylaşım metni, mağaza/iletişim sayfası, video). */
export async function enrichContacts(
  candidates: readonly (RawProspect & { score: number })[],
  fetchImpl: typeof fetch,
): Promise<Map<string, Contact>> {
  const out = new Map<string, Contact>();
  const tasks: EnrichTask[] = [];
  for (const c of candidates) {
    const direct = extractEmailFromText(`${c.title}\n${c.text}`);
    if (direct) {
      out.set(c.id, { email: direct, source: "post", site: null });
      continue;
    }
    out.set(c.id, { email: null, source: null, site: null });
    if (tasks.length >= ENRICH_MAX_SITES) continue;
    if (c.source === "web") {
      tasks.push({ id: c.id, kind: "site", target: c.url });
      continue;
    }
    if (
      c.source === "gumroad" ||
      c.source === "youtube" ||
      c.source === "etsyforum" ||
      c.source === "shopifyforum" ||
      c.source === "wixforum" ||
      c.source === "wooforum"
    ) {
      tasks.push({ id: c.id, kind: c.source, target: c.url });
      continue;
    }
    const link = extractExternalLinks(c.text)[0];
    if (link) tasks.push({ id: c.id, kind: "site", target: link });
  }
  if (tasks.length === 0) return out;
  const deadline = Date.now() + ENRICH_BUDGET_MS;
  await Promise.all(
    tasks.map(async ({ id, kind, target }) => {
      const remaining = deadline - Date.now();
      if (remaining < 800) return;
      const timeout = Math.min(ENRICH_PER_SITE_MS, remaining);
      if (kind === "gumroad") {
        const found = await findGumroadContact(fetchImpl, target, timeout);
        if (found) out.set(id, { email: found.email, source: "site", site: found.site });
        return;
      }
      if (kind === "youtube") {
        const found = await findYouTubeContact(fetchImpl, target, timeout);
        if (found) out.set(id, { email: found.email, source: "site", site: found.site });
        return;
      }
      if (kind === "etsyforum") {
        const found = await findEtsyForumContact(fetchImpl, target, timeout);
        if (found) out.set(id, { email: found.email, source: "site", site: found.site });
        return;
      }
      if (kind === "shopifyforum" || kind === "wixforum") {
        const found = await findShopifyForumContact(fetchImpl, target, timeout);
        if (found) out.set(id, { email: found.email, source: "site", site: found.site });
        return;
      }
      if (kind === "wooforum") {
        const found = await findWooForumContact(fetchImpl, target, timeout);
        if (found) out.set(id, { email: found.email, source: "site", site: found.site });
        return;
      }
      const emails = await fetchPageBusinessEmails(fetchImpl, target, timeout);
      if (emails.length > 0) out.set(id, { email: emails[0]!, source: "site", site: target });
    }),
  );
  return out;
}

/**
 * Admin hesabına günlük Müşteri Avcısı bildirimi yazar (`notifications`,
 * type: hunter_daily). Hata fırlatmaz; admin yoksa ya da tablo yazılamazsa false.
 */
async function notifyHunterAdmins(args: {
  day: string;
  scanned: number;
  newCount: number;
  emailed: number;
  ready: number;
  target: number;
  targetReached: boolean;
  signupsToday: number | null;
  signupTarget: number;
}): Promise<boolean> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: admins, error } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin");
    if (error) return false;
    const ids = [
      ...new Set(
        ((admins ?? []) as { user_id?: string }[])
          .map((a) => a.user_id)
          .filter((v): v is string => Boolean(v)),
      ),
    ];
    if (ids.length === 0) return false;
    const title = args.targetReached
      ? `Müşteri Avcısı: ${args.newCount} yeni aday (hedef ${args.target} doldu)`
      : `Müşteri Avcısı: bugün ${args.newCount}/${args.target} aday`;
    const signupLine =
      args.signupsToday === null
        ? `Günlük kayıt hedefi ${args.signupTarget}.`
        : `Bugün Aroless'e gelen yeni kayıt: ${args.signupsToday}/${args.signupTarget}.`;
    const body = `${args.scanned} paylaşım tarandı; ${args.newCount} yeni aday seçildi, ${args.emailed} adaya otomatik e-posta gitti, ${args.ready} aday yanıt bekliyor. ${signupLine}`;
    const { error: insertError } = await supabaseAdmin.from("notifications").insert(
      ids.map((id) => ({
        user_id: id,
        type: "hunter_daily",
        title,
        body,
        data: {
          day: args.day,
          newCount: args.newCount,
          target: args.target,
          emailed: args.emailed,
          ready: args.ready,
          targetReached: args.targetReached,
          signupsToday: args.signupsToday,
          signupTarget: args.signupTarget,
        },
      })) as never,
    );
    return !insertError;
  } catch {
    return false;
  }
}

/** Sınırlı paralellikle iş çalıştırır; sonuçlar giriş sırasıyla döner. */
async function runPooled<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let next = 0;
  const run = async (): Promise<void> => {
    while (next < items.length) {
      const i = next;
      next += 1;
      try {
        results[i] = { status: "fulfilled", value: await worker(items[i]!) };
      } catch (reason) {
        results[i] = { status: "rejected", reason };
      }
    }
  };
  const size = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: size }, () => run()));
  return results;
}

/**
 * Bugün Aroless'e gelen yeni kayıt sayısı (`profiles.created_at` bugün, UTC).
 * Okunamazsa null döner; koşu sonucu bu yüzden değişmez.
 */
async function countSignupsToday(now: number): Promise<number | null> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const day = new Date(now).toISOString().slice(0, 10);
    const { count, error } = await supabaseAdmin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .gte("created_at", `${day}T00:00:00.000Z`);
    if (error) return null;
    return typeof count === "number" && Number.isFinite(count) ? Math.max(0, count) : null;
  } catch {
    return null;
  }
}

/**
 * Günlük müşteri avcısı işi. Gün boyunca birden çok kez çağrılabilir: günlük
 * hedefe (varsayılan 150 yeni aday) ulaşılana kadar keşif sürer. Hedef dolduysa,
 * özet gönderildiyse ve takip bekleyen yoksa (force yokken) hiçbir şey yapmaz.
 */
export async function runCustomerHunter(opts: HunterRunOptions = {}): Promise<HunterRunResult> {
  const env = opts.env ?? process.env;
  const now = opts.now ?? Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const baseUrl =
    (opts.baseUrl ?? defaultBaseUrl(env)).trim().replace(/\/+$/, "") || "https://www.aroless.tech";
  const fetchImpl = opts.fetchImpl ?? fetch;
  const sendEmail =
    opts.sendEmail ??
    (async (args: SendEmailArgs) => {
      const { trySendEmail } = await import("@/lib/email-service");
      return trySendEmail(args);
    });
  const recipient = hunterRecipient(env);
  const dailyLimit = hunterDailyEmailLimit(env);
  const outreachEnabled = hunterOutreachEnabled(env);
  const senderName = hunterSenderName(env);
  // Otomatik e-postalar giriş/makbuz e-postalarından AYRI gönderen adresiyle gider.
  const outreachFrom = hunterFromEmail(env, senderName);
  const emailConfigured = localEmailConfigured(env);
  const secret = unsubscribeSecret(env);
  const target = hunterDailyTarget(env);
  const dailyMax = hunterDailyMax(env, target);
  const digestMode = opts.digest ?? "auto";
  const budgetMs = Math.max(5_000, opts.timeBudgetMs ?? DEFAULT_RUN_BUDGET_MS);
  const deadline = Date.now() + budgetMs;

  const notes: string[] = [];
  const result: HunterRunResult = {
    ok: false,
    day,
    alreadyRanToday: false,
    found: 0,
    newCount: 0,
    emailed: 0,
    followups: 0,
    ready: 0,
    digestSent: false,
    notes,
    note: null,
    dayCount: 0,
    target,
    targetReached: false,
    rounds: 0,
    signupsToday: null,
    signupTarget: SIGNUP_DAILY_TARGET,
  };

  let dayState: HunterDayState = {
    day,
    scanned: 0,
    newCount: 0,
    emailed: 0,
    followups: 0,
    rounds: 0,
    digestSent: false,
    notified: false,
  };

  const persistLastRun = async (): Promise<void> => {
    result.note = notes.length > 0 ? notes.join(" ").slice(0, 400) : null;
    const payload = {
      ok: result.ok,
      day,
      found: result.found,
      newCount: result.newCount,
      emailed: result.emailed,
      followups: result.followups,
      ready: result.ready,
      digestSent: result.digestSent,
      note: result.note,
      ranAt: new Date(now).toISOString(),
      dayCount: dayState.newCount,
      target,
      signupsToday: result.signupsToday,
      signupTarget: result.signupTarget,
    };
    try {
      await writeGrowthState(HUNTER_LAST_RUN_KEY, payload);
    } catch {
      /* teşhis kaydı yazılamazsa iş sonucu değişmez */
    }
  };
  const persistDay = async (): Promise<void> => {
    try {
      await writeGrowthState(HUNTER_DAY_KEY, dayState);
    } catch {
      /* günlük ilerleme yazılamazsa gün kilidi sonraki koşuda yeniden okunur */
    }
  };

  // 0) Durum, çıkış listesi, günlük ilerleme (sırayla: aynı tablodan kısa okumalar).
  const stateRaw = await readGrowthState<unknown>(HUNTER_STATE_KEY);
  const optOutRaw = await readGrowthState<unknown>(HUNTER_OPTOUT_KEY);
  const dayRaw = await readGrowthState<unknown>(HUNTER_DAY_KEY);
  const last = parseHunterLastRun(await readGrowthState<unknown>(HUNTER_LAST_RUN_KEY));
  let nextState = parseHunterState(stateRaw);
  const optOuts = new Set(parseOptOutHashes(optOutRaw));
  dayState = parseHunterDayState(dayRaw, day);
  result.dayCount = dayState.newCount;
  result.targetReached = dayState.newCount >= target;
  // Günlük kayıt hedefi: Aroless'e bugün gelen yeni hesap sayısı rapora girer.
  const signupsNow = await countSignupsToday(now);
  if (signupsNow !== null) {
    dayState.signups = signupsNow;
    result.signupsToday = signupsNow;
    notes.push(
      `Bugün Aroless'e gelen yeni kayıt: ${signupsNow}/${SIGNUP_DAILY_TARGET} (gerçek kayıt sayısı; avcının günlük aday hedefi ayrıdır).`,
    );
  } else {
    result.signupsToday = dayState.signups ?? null;
  }

  const hourUtc = new Date(now).getUTCHours();
  const digestTimeReached = digestMode === "always" || (digestMode === "auto" && hourUtc >= 22);
  // Hedef (95) en az; günlük üst sınıra (varsayılan 300) kadar ek aday toplanır.
  const needsDiscovery = dayState.newCount < dailyMax;
  // Bugünkü e-posta hakkı dolmadıysa ve gönderilmeyi bekleyen hazır aday varsa
  // (ör. önceki koşuda sağlayıcı hatası ya da önceki günden kalan aday) sonraki
  // koşu gönderimi tamamlamayı dener. Bekleyen aday yoksa boşuna çalışmaz.
  const outreachCutoffDay = new Date(now - 7 * 86_400_000).toISOString().slice(0, 10);
  const needsOutreach =
    outreachEnabled &&
    emailConfigured &&
    Boolean(secret) &&
    dayState.emailed < dailyLimit &&
    nextState.prospects.some(
      (p) =>
        p.status === "ready" &&
        Boolean(p.contactEmail) &&
        p.score >= HUNTER_MIN_SCORE &&
        (!p.foundDay || p.foundDay >= outreachCutoffDay),
    );
  const needsDigest =
    emailConfigured &&
    digestMode !== "never" &&
    !dayState.digestSent &&
    (digestTimeReached || result.targetReached || opts.force === true);
  const maybeFollowups = nextState.prospects.some(
    (p) =>
      p.status === "emailed" &&
      Boolean(p.emailTo) &&
      Boolean(p.followupDueAt) &&
      Date.parse(p.followupDueAt!) <= now,
  );

  if (
    !opts.force &&
    last &&
    last.day === day &&
    !needsDiscovery &&
    !needsOutreach &&
    !needsDigest &&
    !maybeFollowups
  ) {
    result.ok = last.ok;
    result.alreadyRanToday = true;
    result.found = last.found;
    result.newCount = last.newCount;
    result.emailed = last.emailed;
    result.followups = last.followups;
    result.ready = last.ready;
    result.digestSent = last.digestSent;
    result.note = last.note;
    result.signupsToday = result.signupsToday ?? last.signupsToday ?? null;
    // Erken çıkışta da son koşu kaydı tazelenir: /health bugünkü kayıt sayısını görsün.
    if (last.note) notes.push(last.note);
    await persistLastRun();
    return result;
  }

  // 0b) Koşu kilidi: aynı anda iki koşu (ana iş + ayrı cron) çakışırsa biri çıkar.
  const lockToken = `${now}:${Math.random().toString(36).slice(2, 10)}`;
  let lockAcquired = false;
  try {
    await writeGrowthState(HUNTER_LOCK_KEY, { token: lockToken, until: now + LOCK_TTL_MS });
    await new Promise((resolve) => setTimeout(resolve, 120));
    const seen = await readGrowthState<{ token?: string; until?: number }>(HUNTER_LOCK_KEY);
    const until = Number(seen?.until ?? 0);
    lockAcquired = seen?.token === lockToken || !(until > now);
  } catch {
    lockAcquired = true;
  }
  if (!lockAcquired) {
    result.busy = true;
    result.ok = last?.ok ?? false;
    result.note = "Başka bir Müşteri Avcısı koşusu sürüyor; bu koşu atlandı.";
    return result;
  }

  try {
    // 1) Keşif: hedefe ulaşana ya da tur/süre bitene kadar turlar.
    let okResponsesTotal = 0;
    const failNotes = new Set<string>();
    let rounds = 0;

    for (let round = 0; round < HUNTER_MAX_ROUNDS; round += 1) {
      if (dayState.newCount >= dailyMax) break;
      const remainingBudget = deadline - Date.now();
      if (remainingBudget < 6_000) break;
      const requests = buildHunterRequests(round);
      const discoveryDeadline =
        Date.now() + Math.min(DISCOVERY_BUDGET_MS, Math.max(2_000, remainingBudget - 2_000));
      // Kaynaklar toplu istekte 429 (hız sınırı) verir: web/forum istekleri az
      // paralellikle ve 429'da kısa bekleme + tek tekrar ile çekilir.
      const isSeznam = (req: HunterRequest): boolean => req.url.includes("search.seznam.cz");
      const isDiscourse = (req: HunterRequest): boolean =>
        req.source === "shopifyforum" || req.source === "wixforum";
      const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
      // Bir forum kaynağı ısrarla 429 (hız sınırı) verirse o turda o kaynağa
      // daha fazla istek atılmaz; kalan istekler boş sonuçla atlanır.
      const rateLimited = new Set<HunterSource>();
      const runOne = async (req: HunterRequest) => {
        if (rateLimited.has(req.source)) return { req, items: [] as RawProspect[] };
        const attempt = async () => {
          const remaining = discoveryDeadline - Date.now();
          if (remaining < 500) throw new Error("timeout");
          const payload =
            req.format === "html"
              ? await fetchText(fetchImpl, req, remaining)
              : await fetchJson(fetchImpl, req, remaining);
          return { req, items: parseHunterPayload(req.source, payload) };
        };
        const tries = isDiscourse(req) ? 2 : 3;
        let lastErr: unknown;
        for (let tryNo = 0; tryNo < tries; tryNo += 1) {
          try {
            const res = await attempt();
            if (isSeznam(req)) await pause(120);
            return res;
          } catch (err) {
            lastErr = err;
            if (isSeznam(req)) await pause(120);
            const retryable = err instanceof Error && err.message.includes("HTTP 429");
            if (retryable && tryNo < tries - 1) {
              const wait =
                err instanceof HunterHttpError && err.retryAfterMs > 0
                  ? err.retryAfterMs
                  : (isDiscourse(req) ? 3000 : 1500) * (tryNo + 1);
              await pause(wait);
              continue;
            }
            if (retryable) rateLimited.add(req.source);
            throw err;
          }
        }
        throw lastErr instanceof Error ? lastErr : new Error("timeout");
      };
      type Settled = PromiseSettledResult<{ req: HunterRequest; items: RawProspect[] }>;
      const settled: Settled[] = new Array(requests.length);
      const fastIdx: number[] = [];
      const webIdx: number[] = [];
      const shopifyIdx: number[] = [];
      const wixIdx: number[] = [];
      requests.forEach((req, idx) => {
        if (req.source === "web" || req.source === "etsyforum") webIdx.push(idx);
        else if (req.source === "shopifyforum") shopifyIdx.push(idx);
        else if (req.source === "wixforum") wixIdx.push(idx);
        else fastIdx.push(idx);
      });
      // Forum aramaları tek tek ve aralıklı çekilir: Discourse uçları toplu
      // istekte 429 verir. Web/YouTube istekleri paralel kalır.
      const forumPool = async (idx: number) => {
        const req = requests[idx]!;
        const res = await runOne(req);
        if (!rateLimited.has(req.source)) await pause(800);
        return res;
      };
      const fastSettled = await Promise.allSettled(
        fastIdx.map((idx) => runOne(requests[idx]!)),
      );
      fastIdx.forEach((idx, k) => {
        settled[idx] = fastSettled[k]!;
      });
      const [webSettled, shopifySettled, wixSettled] = await Promise.all([
        runPooled(webIdx, 2, (idx) => runOne(requests[idx]!) as Promise<{ req: HunterRequest; items: RawProspect[] }>),
        runPooled(shopifyIdx, 1, forumPool as (idx: number) => Promise<{ req: HunterRequest; items: RawProspect[] }>),
        runPooled(wixIdx, 1, forumPool as (idx: number) => Promise<{ req: HunterRequest; items: RawProspect[] }>),
      ]);
      webIdx.forEach((idx, k) => {
        settled[idx] = webSettled[k]!;
      });
      shopifyIdx.forEach((idx, k) => {
        settled[idx] = shopifySettled[k]!;
      });
      wixIdx.forEach((idx, k) => {
        settled[idx] = wixSettled[k]!;
      });

      const rawAll: RawProspect[] = [];
      let okResponses = 0;
      const failures: Record<HunterSource, string[]> = {
        reddit: [],
        hackernews: [],
        bluesky: [],
        mastodon: [],
        web: [],
        youtube: [],
        gumroad: [],
        etsyforum: [],
        shopifyforum: [],
        wixforum: [],
        wooforum: [],
      };
      for (let i = 0; i < settled.length; i += 1) {
        const req = requests[i]!;
        const s = settled[i]!;
        if (s.status === "fulfilled") {
          okResponses += 1;
          rawAll.push(...s.value.items);
        } else {
          failures[req.source].push(short(s.reason, 60));
        }
      }
      okResponsesTotal += okResponses;
      for (const source of [
        "reddit",
        "hackernews",
        "bluesky",
        "mastodon",
        "web",
        "youtube",
        "gumroad",
        "etsyforum",
        "shopifyforum",
        "wixforum",
        "wooforum",
      ] as HunterSource[]) {
        const errs = failures[source];
        if (errs.length === 0) continue;
        const unique = Array.from(new Set(errs)).slice(0, 2).join(", ");
        const only429 = errs.every((e) => e.includes("HTTP 429"));
        failNotes.add(
          only429
            ? `${HUNTER_SOURCE_LABEL[source]}: hız sınırı (429); ${errs.length} istek atlandı, sonraki koşuda yeniden denenecek.`
            : `${HUNTER_SOURCE_LABEL[source]}: ${errs.length} istek başarısız (${unique}).`,
        );
      }
      result.found += rawAll.length;
      dayState.scanned += rawAll.length;
      dayState.rounds += 1;
      rounds += 1;

      if (okResponses === 0) {
        if (round === 0) break;
        continue;
      }

      const remainingTarget = Math.max(0, dailyMax - dayState.newCount);
      const selected = selectNewProspects(rawAll, nextState, now, remainingTarget);
      if (selected.length > 0) {
        const contacts = await enrichContacts(selected, fetchImpl);
        const fresh: Prospect[] = selected.map((raw) => {
          const contact = contacts.get(raw.id) ?? { email: null, source: null, site: null };
          const prospect = buildProspect(
            raw,
            { score: raw.score, signals: raw.signals, angle: raw.angle, language: raw.language },
            contact,
            day,
          );
          prospect.status = "ready";
          return prospect;
        });
        nextState = trimHunterState({
          prospects: [...fresh, ...nextState.prospects],
          contactedEmails: nextState.contactedEmails,
        });
        dayState.newCount += fresh.length;
        result.newCount += fresh.length;
        result.dayCount = dayState.newCount;
        result.targetReached = dayState.newCount >= target;
        const saved = await writeGrowthState(HUNTER_STATE_KEY, nextState);
        if (!saved) {
          notes.push(
            "Aday kuyruğu yazılamadı (growth_state tablosu yok ya da Supabase yapılandırılmadı); gönderim yapılmadı.",
          );
          await persistDay();
          await persistLastRun();
          return result;
        }
        await persistDay();
      }

      if (round === 0 && rawAll.length === 0) break;
      if (Date.now() > deadline - 4_000) break;
    }

    result.rounds = rounds;
    result.dayCount = dayState.newCount;
    result.targetReached = dayState.newCount >= target;
    for (const n of failNotes) notes.push(n);
    if (okResponsesTotal === 0) {
      notes.push("Hiçbir kaynaktan yanıt alınamadı; sonraki koşuda tekrar denenecek.");
    }

    const updateProspect = (id: string, patch: Partial<Prospect>): void => {
      nextState = {
        ...nextState,
        prospects: nextState.prospects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      };
    };

    const tokenFor = async (email: string): Promise<string | null> => {
      if (!secret) return null;
      try {
        return await signUnsubscribeToken(email, secret);
      } catch {
        return null;
      }
    };
    const unsubscribeFor = async (email: string, token: string): Promise<string> =>
      unsubscribeUrl(baseUrl, email, token);

    // 2) Otomatik ilk e-postalar (bugünün yüksek puanlı, iletişimi bulunan adayları).
    const contactedHashes = new Set(nextState.contactedEmails.map((c) => c.hash));
    const sentTodayBefore = nextState.contactedEmails.filter(
      (c) => c.at.slice(0, 10) === day,
    ).length;
    const capacity = Math.max(0, dailyLimit - sentTodayBefore);
    if (!outreachEnabled) {
      notes.push(
        "Otomatik gönderim kapalı (HUNTER_OUTREACH=off): adaylar yalnız özet e-postasında hazır.",
      );
    } else if (!emailConfigured) {
      notes.push(
        "E-posta sağlayıcısı tanımlı değil (RESEND_API_KEY / AWS SES): otomatik gönderim ve özet e-postası yapılamadı.",
      );
    } else if (!secret) {
      notes.push(
        "Çıkış bağlantısı imzalanamıyor (UNSUBSCRIBE_SECRET / CRON_SECRET yok): otomatik gönderim yapılmadı.",
      );
    }

    if (outreachEnabled && emailConfigured && secret && capacity > 0) {
      const eligible: Prospect[] = [];
      const pickedIds = new Set<string>();
      const pickedHashes = new Set<string>();
      // Son 7 günden kalan hazır adaylar da bugünkü 95'lik hakkı doldurmak için
      // kullanılır; eski paylaşımlara yazılmaz. Bugünün adayları önce gelir.
      const cutoffDay = outreachCutoffDay;
      const ordered = [...nextState.prospects].sort((a, b) => {
        const at = a.foundDay === day ? 0 : 1;
        const bt = b.foundDay === day ? 0 : 1;
        if (at !== bt) return at - bt;
        return b.score - a.score;
      });
      // İlk tur: yüksek niyetli adaylar (mevcut eşik). Yetmezse ikinci tur:
      // aday havuzuna girmiş (HUNTER_MIN_SCORE üstü) diğer hazır adaylar.
      for (const pass of [0, 1]) {
        if (eligible.length >= capacity) break;
        for (const p of ordered) {
          if (eligible.length >= capacity) break;
          if (pickedIds.has(p.id)) continue;
          if (p.status !== "ready" || !p.contactEmail) continue;
          if (p.foundDay && p.foundDay < cutoffDay) continue;
          const minScore =
            pass === 1
              ? HUNTER_MIN_SCORE
              : p.contactSource === "site"
                ? Math.min(HUNTER_AUTO_EMAIL_MIN_SCORE, SITE_CONTACT_MIN_SCORE)
                : HUNTER_AUTO_EMAIL_MIN_SCORE;
          if (p.score < minScore) continue;
          const hash = await hashEmail(p.contactEmail);
          if (optOuts.has(hash) || contactedHashes.has(hash) || pickedHashes.has(hash)) continue;
          pickedIds.add(p.id);
          pickedHashes.add(hash);
          eligible.push(p);
        }
      }

      await Promise.all(
        eligible.map(async (p) => {
          const email = p.contactEmail!;
          const token = await tokenFor(email);
          if (!token) return;
          const unsub = await unsubscribeFor(email, token);
          const message = composeOutreach(p, {
            baseUrl,
            senderName,
            forEmail: true,
            unsubscribeUrl: unsub,
          });
          const mail = buildProspectEmail(message);
          const res = await sendWithTimeout(sendEmail, {
            to: email,
            from: outreachFrom,
            subject: mail.subject,
            html: mail.html,
            text: mail.text,
          });
          const hash = await hashEmail(email);
          if (res.sent) {
            const at = new Date(now).toISOString();
            updateProspect(p.id, {
              status: "emailed",
              emailedAt: at,
              emailTo: email,
              followupDueAt: new Date(now + HUNTER_FOLLOWUP_DAYS * 86_400_000).toISOString(),
              note: null,
            });
            nextState = {
              ...nextState,
              contactedEmails: [...nextState.contactedEmails, { hash, at }],
            };
            contactedHashes.add(hash);
            result.emailed += 1;
          } else {
            updateProspect(p.id, {
              note: `Otomatik e-posta gönderilemedi (${res.reason ?? "bilinmeyen hata"}).`,
            });
          }
        }),
      );
      dayState.emailed += result.emailed;
    }

    // 3) Takipler (otomatik e-posta almış, 4 günü dolmuş, çıkış yapmamış adaylar).
    if (emailConfigured && secret && outreachEnabled) {
      const dueList: Prospect[] = [];
      for (const p of nextState.prospects) {
        if (dueList.length >= FOLLOWUP_LIMIT) break;
        if (p.status !== "emailed" || !p.emailTo) continue;
        const hash = await hashEmail(p.emailTo);
        if (!isFollowupDue(p, now, optOuts, hash)) continue;
        dueList.push(p);
      }
      await Promise.all(
        dueList.map(async (p) => {
          const email = p.emailTo!;
          const token = await tokenFor(email);
          if (!token) return;
          const unsub = await unsubscribeFor(email, token);
          const message = composeFollowup(p, {
            baseUrl,
            senderName,
            forEmail: true,
            unsubscribeUrl: unsub,
          });
          const mail = buildProspectEmail(message);
          const res = await sendWithTimeout(sendEmail, {
            to: email,
            from: outreachFrom,
            subject: mail.subject,
            html: mail.html,
            text: mail.text,
          });
          if (res.sent) {
            updateProspect(p.id, {
              status: "followup_sent",
              followupSentAt: new Date(now).toISOString(),
            });
            result.followups += 1;
          } else {
            updateProspect(p.id, {
              note: `Takip e-postası gönderilemedi (${res.reason ?? "bilinmeyen hata"}).`,
            });
          }
        }),
      );
      dayState.followups += result.followups;
    }

    const savedAfter = await writeGrowthState(HUNTER_STATE_KEY, nextState);
    if (!savedAfter) notes.push("Gönderim sonrası aday durumu kaydedilemedi; tekrar riski var.");

    result.ready = nextState.prospects.filter(
      (p) => p.foundDay === day && (p.status === "ready" || p.status === "new"),
    ).length;

    // 4) Sahibe günlük özet e-postası: günde EN FAZLA BİR KEZ (hedef/gün sonu).
    const digestWanted =
      emailConfigured &&
      digestMode !== "never" &&
      !dayState.digestSent &&
      (digestTimeReached || result.targetReached || opts.force === true);
    if (digestWanted) {
      const todayProspects = nextState.prospects
        .filter((p) => p.foundDay === day)
        .sort((a, b) => b.score - a.score);
      const items: HunterDigestItem[] = [];
      for (const p of todayProspects.slice(0, HUNTER_DIGEST_LIMIT)) {
        const email = p.contactEmail;
        let message: HunterMessage;
        let mailtoUrl: string | null = null;
        if (email && secret) {
          const token = await tokenFor(email);
          const unsub = token ? await unsubscribeFor(email, token) : undefined;
          message = composeOutreach(p, {
            baseUrl,
            senderName,
            forEmail: true,
            unsubscribeUrl: unsub,
          });
          if (p.status === "ready") mailtoUrl = buildMailtoUrl(email, message);
        } else {
          message = composeOutreach(p, { baseUrl, senderName });
        }
        items.push({ prospect: p, message, mailtoUrl });
      }
      const followupsSent = nextState.prospects
        .filter((p) => p.followupSentAt && p.followupSentAt.slice(0, 10) === day)
        .map((p) => ({ title: p.title, email: p.emailTo ?? p.contactEmail ?? "", url: p.url }));
      const digest = buildHunterDigestEmail({
        day,
        baseUrl,
        found: dayState.scanned,
        newCount: dayState.newCount,
        emailed: dayState.emailed,
        followups: dayState.followups,
        ready: result.ready,
        items,
        followupsSent,
        notes: [...notes],
        dailyLimit,
        outreachEnabled,
        signupsToday: result.signupsToday,
        signupTarget: result.signupTarget,
      });
      const sent = await sendWithTimeout(sendEmail, {
        to: recipient,
        subject: digest.subject,
        html: digest.html,
        text: digest.text,
      });
      if (sent.sent) {
        result.digestSent = true;
        dayState.digestSent = true;
      } else {
        notes.push(`Günlük özet e-postası gönderilemedi (${sent.reason ?? "bilinmeyen hata"}).`);
      }
    } else if (!emailConfigured && digestMode !== "never") {
      notes.push("E-posta sağlayıcısı tanımlı değil: günlük özet e-postası gönderilemedi.");
    }

    // 5) Admin paneline günlük bildirim (günde en fazla bir kez; e-posta gerekmez).
    const notifyWanted =
      !dayState.notified &&
      (result.targetReached || result.digestSent || digestTimeReached || opts.force === true);
    if (notifyWanted) {
      const notified = await notifyHunterAdmins({
        day,
        scanned: dayState.scanned,
        newCount: dayState.newCount,
        emailed: dayState.emailed,
        ready: result.ready,
        target,
        targetReached: result.targetReached,
        signupsToday: result.signupsToday,
        signupTarget: result.signupTarget,
      });
      if (notified) dayState.notified = true;
    }

    result.ok = okResponsesTotal > 0 && emailConfigured && (!digestWanted || result.digestSent);
    await persistDay();
    await persistLastRun();
    return result;
  } finally {
    try {
      await writeGrowthState(HUNTER_LOCK_KEY, { token: "", until: 0 });
    } catch {
      /* kilit temizlenemezse TTL sonunda düşer */
    }
  }
}

/**
 * Çıkış (unsubscribe) kaydı: e-postanın yalnız SHA-256 özeti saklanır.
 * `/api/unsubscribe` çağırır; hata fırlatmaz.
 */
export async function recordHunterOptOut(email: string): Promise<boolean> {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  try {
    const hash = await hashEmail(normalized);
    const hashes = parseOptOutHashes(await readGrowthState<unknown>(HUNTER_OPTOUT_KEY));
    if (hashes.includes(hash)) return true;
    return await writeGrowthState(HUNTER_OPTOUT_KEY, { hashes: [...hashes, hash].slice(-2000) });
  } catch {
    return false;
  }
}
