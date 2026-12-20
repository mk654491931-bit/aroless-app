/**
 * BÜYÜME MOTORU — IndexNow yardımcıları (saf; ağ YOK).
 *
 * IndexNow, içeriği değişen adresleri arama motorlarına (Bing, Yandex vb.)
 * doğrudan bildirir. Anahtar `INDEXNOW_KEY` ortam değişkeninden gelir ve
 * `https://<domain>/<key>.txt` adresinde yayınlanır.
 *
 * KURAL: Değişmeyen sayfa yeniden gönderilmez. Her adresin içerik parmak izi
 * (özet) saklanır; yalnız yeni veya değişmiş adresler gönderilir.
 */

import type { NichePageData } from "./niche-page";
import type { NicheHubCard } from "./niche-page";
import type { NicheQueryInsight } from "./search-console";

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
export const INDEXNOW_STATE_KEY = "growth:indexnow:v1";
export const INDEXNOW_MAX_URLS = 10_000;

export type IndexNowState = {
  submittedAt: string | null;
  /** Son başarılı gönderimde IndexNow'a bildirilen adres SAYISI (kayıtlı tüm adresler değil). */
  submittedCount: number | null;
  /** Adres → gönderildiği andaki içerik özeti. */
  urls: Record<string, string>;
};

export type IndexNowPayload = {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
};

/** IndexNow anahtarı: 8-128 karakter, harf/rakam/tire. */
export function validIndexNowKey(key: string): boolean {
  return /^[A-Za-z0-9-]{8,128}$/.test(String(key ?? ""));
}

export function cleanBaseUrl(baseUrl: string): string {
  return String(baseUrl ?? "")
    .trim()
    .replace(/\/+$/, "");
}

export function indexNowKeyLocation(baseUrl: string, key: string): string {
  return `${cleanBaseUrl(baseUrl)}/${key}.txt`;
}

/** IndexNow istek gövdesi. Geçerli adres yoksa null döner. */
export function buildIndexNowPayload(args: {
  baseUrl: string;
  key: string;
  urls: readonly string[];
}): IndexNowPayload | null {
  const base = cleanBaseUrl(args.baseUrl);
  if (!base || !validIndexNowKey(args.key)) return null;
  let host = "";
  try {
    host = new URL(base).host;
  } catch {
    return null;
  }
  const seen = new Set<string>();
  const urlList: string[] = [];
  for (const raw of args.urls) {
    const url = String(raw ?? "").trim();
    if (!url.startsWith(`${base}/`) && url !== base) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    urlList.push(url);
    if (urlList.length >= INDEXNOW_MAX_URLS) break;
  }
  if (urlList.length === 0) return null;
  return { host, key: args.key, keyLocation: indexNowKeyLocation(base, args.key), urlList };
}

/** Deterministik 32-bit FNV-1a özeti (hex). İçerik değişince değişir. */
export function fnv1a(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/** Hub sayfasının içerik özeti. */
export function fingerprintHub(cards: readonly NicheHubCard[]): string {
  return fnv1a(
    JSON.stringify(
      cards.map((c) => [c.niche.slug, c.measured, c.latestDay, c.momentumPct, c.winnerScore, c.countries]),
    ),
  );
}

/**
 * Niş sayfasının içerik özeti. Sayfada görünen veriler (ölçülmüş momentum,
 * kazanan puanı, fiyat bandı, geçmiş ve gerçek arama sorguları) özete girer;
 * başka bir şey değişmediyse adres yeniden gönderilmez.
 */
export function fingerprintNichePage(
  data: NichePageData,
  queries?: NicheQueryInsight | null,
): string {
  const body = {
    slug: data.niche.slug,
    latestDay: data.latestDay,
    measuredRows: data.measuredRows,
    snapshots: data.snapshots.map((s) => [
      s.country,
      s.latestDay,
      s.momentumPct,
      s.winnerScore,
      s.title,
      s.priceMinUsd,
      s.priceMaxUsd,
      s.marginPct,
      s.history.map((h) => [h.day, h.momentumPct]),
    ]),
    queries: queries ? queries.queries.map((q) => [q.query, q.impressions, q.clicks, q.position]) : null,
  };
  return fnv1a(JSON.stringify(body));
}

/** Önceki gönderim durumuna göre gönderilecek (yeni/değişmiş) adresler. */
export function planIndexNowUrls(
  fingerprints: Record<string, string>,
  state: IndexNowState | null,
): string[] {
  return Object.entries(fingerprints)
    .filter(([url, fp]) => !state || state.urls[url] !== fp)
    .map(([url]) => url)
    .sort();
}

/** Başarılı gönderimden sonra saklanacak yeni durum. */
export function mergeIndexNowState(
  previous: IndexNowState | null,
  fingerprints: Record<string, string>,
  submittedUrls: readonly string[],
  now: number,
): IndexNowState {
  const urls: Record<string, string> = { ...(previous?.urls ?? {}) };
  for (const url of submittedUrls) {
    const fp = fingerprints[url];
    if (fp) urls[url] = fp;
  }
  return {
    submittedAt: new Date(now).toISOString(),
    submittedCount: submittedUrls.length,
    urls,
  };
}

/** Depodan okunan durumu güvenle ayrıştırır. */
export function parseIndexNowState(value: unknown): IndexNowState | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const rawUrls = v["urls"];
  if (!rawUrls || typeof rawUrls !== "object" || Array.isArray(rawUrls)) return null;
  const urls: Record<string, string> = {};
  for (const [url, fp] of Object.entries(rawUrls as Record<string, unknown>)) {
    if (typeof fp === "string" && fp) urls[url] = fp;
  }
  const submittedAt = typeof v["submittedAt"] === "string" ? v["submittedAt"] : null;
  // Eski kayıtlarda bu alan yoktur; o durumda bilinmiyorsa null kalır (0 uydurulmaz).
  const rawCount = v["submittedCount"];
  const submittedCount =
    typeof rawCount === "number" && Number.isFinite(rawCount) && rawCount >= 0
      ? Math.floor(rawCount)
      : null;
  return { submittedAt, submittedCount, urls };
}
