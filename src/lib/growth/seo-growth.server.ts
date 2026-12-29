/**
 * BÜYÜME MOTORU — Search Console + IndexNow günlük işi.
 *
 * AKIŞ (günlük cron, `?job=seo-growth` ya da radar tazelemeden sonra):
 *  1. Google Search Console'dan son 28 günün (sorgu × sayfa) verisi çekilir
 *     (servis hesabı JWT'si ile; yalnız okuma yetkisi).
 *  2. Veri niş sayfalarına bağlanır ve `growth_state`e yazılır. Sayfalar bu
 *     gerçek sorguları gösterir; sorgular meta anahtar kelimelere de girer.
 *  3. İçeriği değişen `/kazanan-urun` adresleri IndexNow'a bildirilir
 *     (hub + niş sayfaları). Değişmeyen adres yeniden gönderilmez.
 *
 * GÜVENLİK: Sırlar yalnız ortam değişkeninden okunur, yanıtlara/loglara
 * yazılmaz. Ağ istekleri 20 sn zaman aşımına sahiptir. Hata fırlatmaz; neden
 * `note` alanında adıyla yazar.
 */

import { SignJWT, importPKCS8 } from "jose";
import { GROWTH_NICHES, nichePath } from "./niches";
import { buildNicheHub, buildNichePageData } from "./niche-page";
import {
  GSC_LOOKBACK_DAYS,
  GSC_QUERY_STATE_KEY,
  buildSeoQueryInsights,
  parseGscRows,
  parseSeoSnapshot,
  type NicheQueryInsight,
  type SeoQueriesSnapshot,
} from "./search-console";
import {
  INDEXNOW_ENDPOINT,
  INDEXNOW_STATE_KEY,
  buildIndexNowPayload,
  cleanBaseUrl,
  fingerprintHub,
  fingerprintNichePage,
  mergeIndexNowState,
  parseIndexNowState,
  planIndexNowUrls,
  validIndexNowKey,
  type IndexNowState,
} from "./indexnow";
import { readGrowthState, writeGrowthState } from "./growth-state.server";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const GSC_API_BASE = "https://www.googleapis.com/webmasters/v3/sites";
export const HTTP_TIMEOUT_MS = 20_000;

export type SearchConsoleEnv = {
  email: string;
  privateKey: string;
  siteUrl: string;
};

export type SeoGrowthResult = {
  ok: boolean;
  searchConsole: {
    ok: boolean;
    configured: boolean;
    missing: string[];
    rows: number;
    pages: number;
    stored: boolean;
    note: string | null;
  };
  indexNow: {
    ok: boolean;
    configured: boolean;
    /** Bu koşuda IndexNow'a gönderilen adres sayısı. */
    submitted: number;
    /** İçeriği değiştiği için gönderim adayı olan adres sayısı. */
    changed: number;
    skipped: boolean;
    note: string | null;
  };
  note: string | null;
};

function short(message: unknown, max = 180): string {
  const text =
    typeof message === "string" ? message : message instanceof Error ? message.message : "";
  return text.replace(/\s+/g, " ").trim().slice(0, max) || "bilinmeyen hata";
}

export function gscConfigStatus(env: Record<string, string | undefined> = process.env): {
  configured: boolean;
  missing: string[];
} {
  const missing: string[] = [];
  if (!String(env["GSC_SERVICE_ACCOUNT_EMAIL"] ?? "").trim()) missing.push("GSC_SERVICE_ACCOUNT_EMAIL");
  if (!String(env["GSC_PRIVATE_KEY"] ?? "").trim()) missing.push("GSC_PRIVATE_KEY");
  if (!String(env["GSC_SITE_URL"] ?? "").trim()) missing.push("GSC_SITE_URL");
  return { configured: missing.length === 0, missing };
}

export function indexNowConfigStatus(env: Record<string, string | undefined> = process.env): {
  configured: boolean;
  missing: string[];
  note: string | null;
} {
  const key = String(env["INDEXNOW_KEY"] ?? "").trim();
  if (!key) return { configured: false, missing: ["INDEXNOW_KEY"], note: "INDEXNOW_KEY tanımlı değil." };
  if (!validIndexNowKey(key)) {
    return {
      configured: false,
      missing: [],
      note: "INDEXNOW_KEY geçersiz: 8-128 karakter; yalnız harf, rakam ve tire kullanın.",
    };
  }
  return { configured: true, missing: [], note: null };
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  ms = HTTP_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Servis hesabı JWT'si ile Google erişim jetonu alır (RS256). */
export async function googleAccessToken(
  fetchImpl: typeof fetch,
  creds: { email: string; privateKey: string },
): Promise<string> {
  const pem = creds.privateKey.replace(/\\n/g, "\n").trim();
  const key = await importPKCS8(pem, "RS256");
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: GSC_SCOPE })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(creds.email)
    .setAudience(GOOGLE_TOKEN_URL)
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);

  const res = await fetchWithTimeout(fetchImpl, GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }).toString(),
  });
  if (!res.ok) throw new Error(`Google token isteği başarısız (${res.status})`);
  const json = (await res.json()) as { access_token?: unknown };
  if (typeof json.access_token !== "string" || !json.access_token) {
    throw new Error("Google token yanıtında access_token yok");
  }
  return json.access_token;
}

/** Search Analytics API'den (sorgu × sayfa) satırlarını çeker. */
export async function fetchGscQueryRows(args: {
  fetchImpl: typeof fetch;
  token: string;
  siteUrl: string;
  now: number;
  days?: number;
}): Promise<unknown[]> {
  const days = Math.max(1, Math.min(180, args.days ?? GSC_LOOKBACK_DAYS));
  // GSC verisi 1-2 gün gecikmeli gelir; pencereyi dün bitecek şekilde kur.
  const end = new Date(args.now - 86_400_000);
  const start = new Date(end.getTime() - (days - 1) * 86_400_000);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const url = `${GSC_API_BASE}/${encodeURIComponent(args.siteUrl)}/searchAnalytics/query`;
  const res = await fetchWithTimeout(args.fetchImpl, url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${args.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      startDate: iso(start),
      endDate: iso(end),
      dimensions: ["query", "page"],
      rowLimit: 1000,
      dataState: "final",
    }),
  });
  if (!res.ok) throw new Error(`Search Console isteği başarısız (${res.status})`);
  const json = (await res.json()) as { rows?: unknown };
  return Array.isArray(json.rows) ? json.rows : [];
}

/** Son kaydedilmiş Search Console anlık görüntüsü (yoksa null). */
export async function readSeoQueriesSnapshot(): Promise<SeoQueriesSnapshot | null> {
  return parseSeoSnapshot(await readGrowthState<unknown>(GSC_QUERY_STATE_KEY));
}

async function collectSearchConsole(
  fetchImpl: typeof fetch,
  now: number,
): Promise<{
  result: SeoGrowthResult["searchConsole"];
  snapshot: SeoQueriesSnapshot | null;
}> {
  const status = gscConfigStatus(process.env);
  const base = {
    ok: false,
    configured: status.configured,
    missing: status.missing,
    rows: 0,
    pages: 0,
    stored: false,
    note: null as string | null,
  };
  if (!status.configured) {
    return {
      result: {
        ...base,
        note: `Search Console yapılandırılmadı: eksik ${status.missing.join(", ")}.`,
      },
      snapshot: null,
    };
  }
  try {
    const creds: SearchConsoleEnv = {
      email: String(process.env["GSC_SERVICE_ACCOUNT_EMAIL"] ?? "").trim(),
      privateKey: String(process.env["GSC_PRIVATE_KEY"] ?? "").trim(),
      siteUrl: String(process.env["GSC_SITE_URL"] ?? "").trim(),
    };
    const token = await googleAccessToken(fetchImpl, creds);
    const rawRows = await fetchGscQueryRows({ fetchImpl, token, siteUrl: creds.siteUrl, now });
    const rows = parseGscRows(rawRows);
    const snapshot = buildSeoQueryInsights(rows, {
      slugs: GROWTH_NICHES.map((n) => n.slug),
      now,
      days: GSC_LOOKBACK_DAYS,
      siteUrl: creds.siteUrl,
    });
    const stored = await writeGrowthState(GSC_QUERY_STATE_KEY, snapshot);
    return {
      result: {
        ok: true,
        configured: true,
        missing: [],
        rows: snapshot.totalRows,
        pages: snapshot.pages.length,
        stored,
        note: stored ? null : "growth_state tablosuna yazılamadı (migration uygulandı mı?).",
      },
      snapshot,
    };
  } catch (err) {
    return {
      result: { ...base, ok: false, note: `Search Console verisi alınamadı: ${short(err)}` },
      snapshot: null,
    };
  }
}

async function runIndexNow(
  fetchImpl: typeof fetch,
  now: number,
  baseUrl: string,
  queriesSnapshot: SeoQueriesSnapshot | null,
): Promise<SeoGrowthResult["indexNow"]> {
  const status = indexNowConfigStatus(process.env);
  const base = { ok: false, configured: status.configured, submitted: 0, changed: 0, skipped: false };
  if (!status.configured) return { ...base, note: status.note };
  const key = String(process.env["INDEXNOW_KEY"] ?? "").trim();

  try {
    const { loadNicheRadarRows } = await import("./niche-pages.server");
    const rows = await loadNicheRadarRows(now);
    const queryBySlug = new Map<string, NicheQueryInsight>(
      (queriesSnapshot?.pages ?? []).map((p) => [p.slug, p]),
    );

    // İçerik özetleri: hub + her niş sayfası (sayfada görünen veri neyse o).
    const fingerprints: Record<string, string> = {
      [`${baseUrl}/kazanan-urun`]: fingerprintHub(buildNicheHub(GROWTH_NICHES, rows)),
    };
    for (const niche of GROWTH_NICHES) {
      fingerprints[`${baseUrl}${nichePath(niche.slug)}`] = fingerprintNichePage(
        buildNichePageData(niche, rows),
        queryBySlug.get(niche.slug) ?? null,
      );
    }

    const previous = parseIndexNowState(await readGrowthState<unknown>(INDEXNOW_STATE_KEY));
    const changed = planIndexNowUrls(fingerprints, previous);
    if (changed.length === 0) {
      return { ...base, ok: true, skipped: true, note: null };
    }

    const payload = buildIndexNowPayload({ baseUrl, key, urls: changed });
    if (!payload) throw new Error("IndexNow isteği kurulamadı: BASE adresi ya da anahtar geçersiz.");
    const res = await fetchWithTimeout(fetchImpl, INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`IndexNow isteği başarısız (${res.status})`);

    const nextState = mergeIndexNowState(previous, fingerprints, changed, now);
    const stored = await writeGrowthState(INDEXNOW_STATE_KEY, nextState satisfies IndexNowState);
    return {
      ...base,
      ok: true,
      submitted: changed.length,
      changed: changed.length,
      note: stored
        ? null
        : "IndexNow gönderimi yapıldı ama durum kaydedilemedi (migration uygulandı mı?); sonraki koşu aynı adresleri tekrar gönderir.",
    };
  } catch (err) {
    return { ...base, ok: false, note: `IndexNow gönderimi başarısız: ${short(err)}` };
  }
}

/**
 * Günlük SEO büyüme işi. Hata fırlatmaz; alt adımlar birbirinden bağımsızdır
 * (Search Console düşse bile IndexNow, IndexNow düşse bile sorgu verisi işlenir).
 */
export async function runSeoGrowth(
  opts: { now?: number; fetchImpl?: typeof fetch; baseUrl?: string } = {},
): Promise<SeoGrowthResult> {
  const now = opts.now ?? Date.now();
  const fetchImpl = opts.fetchImpl ?? fetch;
  const baseUrl = cleanBaseUrl(
    opts.baseUrl ??
      process.env["APP_URL"] ??
      process.env["PUBLIC_APP_URL"] ??
      process.env["VITE_APP_URL"] ??
      "https://www.aroless.tech",
  );

  const gsc = await collectSearchConsole(fetchImpl, now);
  // Search Console bu koşuda alınamadıysa IndexNow özetleri son kaydı kullanır.
  const queriesSnapshot = gsc.snapshot ?? (await readSeoQueriesSnapshot());
  const indexNow = await runIndexNow(fetchImpl, now, baseUrl, queriesSnapshot);

  const note = gsc.result.note ?? indexNow.note ?? null;
  return {
    ok: gsc.result.ok && indexNow.ok,
    searchConsole: gsc.result,
    indexNow,
    note,
  };
}
