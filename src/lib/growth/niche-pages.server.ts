/**
 * BÜYÜME MOTORU — niş sayfaları için sunucu veri yükleyici.
 *
 * KAYNAK: `radar_items` (günlük cron bu tabloyu tazeler). Sayfa isteği sırasında
 * AI, kazıma veya dış ağ çağrısı YAPILMAZ; yalnız tablo okunur.
 *
 * ERİŞİM: önce servis rolü (`supabaseAdmin`). Servis anahtarı yoksa (ör. yalnız
 * yayınlanabilir anahtarla çalışan kurulum) anon istemciyle denenir; bunun
 * çalışması için migration `radar_items` tablosuna anon SELECT izni verir.
 * İkisi de olmazsa boş liste döner — sayfa "henüz ölçülmüş veri yok" durumunu
 * gösterir, uydurma satır ÜRETİLMEZ.
 *
 * ÖNBELLEK: 10 dakika bellek içi. Günlük veri için fazlasıyla taze; soğuk
 * başlangıçta tek sorgu.
 */

import { nicheBySlug, GROWTH_NICHES, type GrowthNiche } from "./niches";
import {
  buildNicheHub,
  buildNichePageData,
  type NicheHubCard,
  type NichePageData,
  type NicheRadarRow,
} from "./niche-page";
import {
  GSC_QUERY_STATE_KEY,
  parseSeoSnapshot,
  type NicheQueryInsight,
  type SeoQueriesSnapshot,
} from "./search-console";
import { readGrowthState } from "./growth-state.server";

const CACHE_TTL_MS = 10 * 60_000;
const LOOKBACK_DAYS = 21;

type CacheEntry = { at: number; rows: NicheRadarRow[] };

// Sunucusuz ortamda örnek başına önbellek; sıcak örnekte sorgu tekrarlanmaz.
let cache: CacheEntry | null = null;
let inflight: Promise<NicheRadarRow[]> | null = null;

type LooseClient = {
  from: (table: string) => {
    select: (columns: string) => {
      gte: (
        column: string,
        value: string,
      ) => {
        order: (column: string, opts: { ascending: boolean }) => {
          limit: (n: number) => Promise<{ data: unknown; error: { message?: string } | null }>;
        };
      };
    };
  };
};

async function readClient(): Promise<LooseClient | null> {
  // Servis rolü YALNIZ tanımlıysa kullanılır. Proxy'yi çağırmak anahtar
  // yokken hata fırlatır; bu yüzden önce ortam değişkenine bakılır ve anon
  // yedeğe düşülür (anon okuma izni migration ile verilir).
  if (String(process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "").trim()) {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      return supabaseAdmin as unknown as LooseClient;
    } catch {
      // servis istemcisi kurulamadı → anon istemci
    }
  }
  const url = (process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "").trim();
  const key = (
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
    ""
  ).trim();
  if (!url || !key) return null;
  try {
    const { createClient } = await import("@supabase/supabase-js");
    return createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    }) as unknown as LooseClient;
  } catch {
    return null;
  }
}

async function fetchMeasuredRows(now: number): Promise<NicheRadarRow[]> {
  const client = await readClient();
  if (!client) return [];
  const since = new Date(now - LOOKBACK_DAYS * 86_400_000).toISOString().slice(0, 10);
  const { data, error } = await client
    .from("radar_items")
    .select(
      "day,title,niche,category,country,platform,winner_score,momentum,price_min,price_max,est_margin_pct,reason,payload",
    )
    .gte("day", since)
    .order("day", { ascending: true })
    .limit(1000);
  if (error) {
    console.warn("[growth] radar_items okunamadı:", error.message ?? "bilinmeyen hata");
    return [];
  }
  return Array.isArray(data) ? (data as NicheRadarRow[]) : [];
}

/** Son 21 günün radar satırları (önbellekli). Hata durumunda boş liste. */
export async function loadNicheRadarRows(now = Date.now()): Promise<NicheRadarRow[]> {
  if (cache && now - cache.at < CACHE_TTL_MS) return cache.rows;
  if (inflight) return inflight;
  inflight = fetchMeasuredRows(now)
    .then((rows) => {
      cache = { at: now, rows };
      return rows;
    })
    .catch((err) => {
      console.warn(
        "[growth] radar satırları yüklenemedi:",
        err instanceof Error ? err.message : String(err),
      );
      return [];
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Testler için önbelleği sıfırlar. */
export function resetNicheCacheForTests(): void {
  cache = null;
  inflight = null;
}

export type NicheHubResult = {
  cards: NicheHubCard[];
  latestDay: string | null;
  measuredRows: number;
};

export async function getNicheHubData(): Promise<NicheHubResult> {
  const rows = await loadNicheRadarRows();
  const cards = buildNicheHub(GROWTH_NICHES, rows);
  const dated = cards.map((c) => c.latestDay).filter((d): d is string => Boolean(d));
  return {
    cards,
    latestDay: dated.length ? dated.sort()[dated.length - 1]! : null,
    measuredRows: rows.length,
  };
}

export async function getNichePageData(slug: string): Promise<NichePageData | null> {
  const niche: GrowthNiche | undefined = nicheBySlug(slug);
  if (!niche) return null;
  const rows = await loadNicheRadarRows();
  return buildNichePageData(niche, rows);
}

/* ------------------------------------------- Search Console gerçek sorgular */

const SEO_CACHE_TTL_MS = 5 * 60_000;
let seoCache: { at: number; snapshot: SeoQueriesSnapshot | null } | null = null;

/**
 * Son Search Console anlık görüntüsü (günlük cron yazar). Önbellek 5 dakika.
 * Tablo yoksa/veri yoksa null döner; sayfa sorgu bölümü göstermez.
 */
export async function loadSeoQueriesSnapshot(now = Date.now()): Promise<SeoQueriesSnapshot | null> {
  if (seoCache && now - seoCache.at < SEO_CACHE_TTL_MS) return seoCache.snapshot;
  const snapshot = parseSeoSnapshot(await readGrowthState<unknown>(GSC_QUERY_STATE_KEY));
  seoCache = { at: now, snapshot };
  return snapshot;
}

/** Tek niş sayfasının gerçek arama sorgusu özeti (yoksa null). */
export async function getNicheQueryInsight(slug: string): Promise<NicheQueryInsight | null> {
  const snapshot = await loadSeoQueriesSnapshot();
  return snapshot?.pages.find((p) => p.slug === slug) ?? null;
}

/** Testler için Search Console önbelleğini sıfırlar. */
export function resetSeoCacheForTests(): void {
  seoCache = null;
}
