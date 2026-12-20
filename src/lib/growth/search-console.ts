/**
 * BÜYÜME MOTORU — Search Console verisi (saf; ağ/DB YOK).
 *
 * Google Search Console "searchAnalytics.query" yanıtındaki (sorgu × sayfa)
 * satırlarını niş sayfalarına bağlar. Sayfada gösterilen her sayı gerçek
 * aramadan gelir; uydurma/örnek satır YOKTUR.
 *
 * "Fırsat sorgusu": sayfa 2-3'te (8-30. sıra) duran ve yeterli gösterim alan
 * sorgu. Bunlar ilk sayfaya taşınabilecek gerçek aramalardır.
 */

export const GSC_LOOKBACK_DAYS = 28;
export const GSC_MAX_QUERIES_PER_PAGE = 10;
export const GSC_MAX_OPPORTUNITIES_PER_PAGE = 6;
export const GSC_MAX_UNMAPPED_QUERIES = 20;
export const GSC_MIN_OPPORTUNITY_IMPRESSIONS = 20;
export const GSC_OPPORTUNITY_POSITION_MIN = 8;
export const GSC_OPPORTUNITY_POSITION_MAX = 30;
export const GSC_QUERY_STATE_KEY = "growth:seo:queries:v1";

export type GscQueryRow = {
  query: string;
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

export type NicheQueryStat = {
  query: string;
  clicks: number;
  impressions: number;
  position: number;
};

export type NicheQueryInsight = {
  slug: string;
  path: string;
  clicks: number;
  impressions: number;
  ctr: number;
  /** Gösterimle ağırlıklandırılmış ortalama sıra. */
  position: number;
  /** En çok gösterim alan gerçek sorgular (sayfada gösterilir). */
  queries: NicheQueryStat[];
  /** 8-30. sırada, yeterli gösterimli sorgular (büyüme fırsatı). */
  opportunities: NicheQueryStat[];
  updatedAt: string;
};

export type SeoQueriesSnapshot = {
  fetchedAt: string;
  days: number;
  siteUrl: string;
  /** API'den ayrıştırılan sorgu-sayfa satırı sayısı. */
  totalRows: number;
  pages: NicheQueryInsight[];
  /** Niş sayfası OLMAYAN sayfalara gelen sorgular (yeni sayfa adayları). */
  unmappedQueries: (NicheQueryStat & { page: string })[];
};

function round(value: number, digits: number): number {
  const p = 10 ** digits;
  return Math.round(value * p) / p;
}

function nonNegative(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/** API satırlarını güvenli biçime çevirir; bozuk satırları atar. */
export function parseGscRows(rows: unknown): GscQueryRow[] {
  if (!Array.isArray(rows)) return [];
  const out: GscQueryRow[] = [];
  for (const raw of rows.slice(0, 5000)) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const keys = Array.isArray(r["keys"]) ? r["keys"] : [];
    const query = String(keys[0] ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
    const page = String(keys[1] ?? "")
      .trim()
      .slice(0, 500);
    if (!query || !page) continue;
    const clicks = Math.round(nonNegative(r["clicks"]));
    const impressions = Math.round(nonNegative(r["impressions"]));
    const rawCtr = Number(r["ctr"]);
    const ctr = Number.isFinite(rawCtr) && rawCtr >= 0
      ? round(Math.min(1, rawCtr), 4)
      : impressions > 0
        ? round(Math.min(1, clicks / impressions), 4)
        : 0;
    out.push({
      query,
      page,
      clicks,
      impressions,
      ctr,
      position: round(nonNegative(r["position"]), 1),
    });
  }
  return out;
}

/**
 * Sayfa adresini bilinen niş slug'ına çevirir. Yalnız tam `/kazanan-urun/<slug>`
 * yolu kabul edilir (hub, blog veya başka sayfalar null döner). Tam URL, http/https,
 * www ve sondaki eğik çizgi farkları tolere edilir.
 */
export function nicheSlugFromPageUrl(page: string, slugs: readonly string[]): string | null {
  let pathname = String(page ?? "").trim();
  if (!pathname) return null;
  try {
    pathname = new URL(pathname).pathname;
  } catch {
    /* zaten yol */
  }
  pathname = pathname.replace(/\/+$/, "");
  const match = /^\/kazanan-urun\/([^/]+)$/.exec(pathname);
  if (!match) return null;
  let slug = match[1]!;
  try {
    slug = decodeURIComponent(slug);
  } catch {
    return null;
  }
  return slugs.includes(slug) ? slug : null;
}

/** Fırsat sorgusu: yeterli gösterim + sayfa 2-3 (8-30. sıra) aralığı. */
export function isOpportunityQuery(q: { impressions: number; position: number }): boolean {
  return (
    q.impressions >= GSC_MIN_OPPORTUNITY_IMPRESSIONS &&
    q.position >= GSC_OPPORTUNITY_POSITION_MIN &&
    q.position <= GSC_OPPORTUNITY_POSITION_MAX
  );
}

type Acc = { clicks: number; impressions: number; weightedPos: number };

function emptyAcc(): Acc {
  return { clicks: 0, impressions: 0, weightedPos: 0 };
}

function addToAcc(acc: Acc, clicks: number, impressions: number, position: number): void {
  acc.clicks += clicks;
  acc.impressions += impressions;
  // Gösterimi olmayan satır sıralamayı bozmasın diye en az 1 ağırlık kullanılır.
  acc.weightedPos += position * Math.max(1, impressions);
}

function avgPosition(acc: Acc): number {
  const weight = Math.max(1, acc.impressions);
  return round(acc.weightedPos / weight, 1);
}

/**
 * GSC satırlarını niş sayfalarına göre özetler.
 *
 * - Aynı sorgunun farklı URL varyantları (http/https, www, sondaki /) tek satırda birleşir.
 * - Bilinen niş slug'ına düşmeyen sayfaların sorguları `unmappedQueries`e girer.
 */
export function buildSeoQueryInsights(
  rows: readonly GscQueryRow[],
  opts: { slugs: readonly string[]; now?: number; days?: number; siteUrl?: string },
): SeoQueriesSnapshot {
  const now = opts.now ?? Date.now();
  const fetchedAt = new Date(now).toISOString();
  const slugSet = new Set(opts.slugs);

  const bySlug = new Map<string, Map<string, Acc>>();
  const bySlugTotals = new Map<string, Acc>();
  const unmappedByQuery = new Map<string, Acc & { page: string }>();

  for (const row of rows) {
    const slug = nicheSlugFromPageUrl(row.page, opts.slugs);
    if (slug) {
      let queries = bySlug.get(slug);
      if (!queries) {
        queries = new Map();
        bySlug.set(slug, queries);
      }
      const qAcc = queries.get(row.query) ?? emptyAcc();
      addToAcc(qAcc, row.clicks, row.impressions, row.position);
      queries.set(row.query, qAcc);
      const total = bySlugTotals.get(slug) ?? emptyAcc();
      addToAcc(total, row.clicks, row.impressions, row.position);
      bySlugTotals.set(slug, total);
      continue;
    }
    // Bilinen niş sayfası olmayan adres → yeni sayfa adayı.
    void slugSet;
    const uAcc = unmappedByQuery.get(row.query) ?? { ...emptyAcc(), page: row.page };
    addToAcc(uAcc, row.clicks, row.impressions, row.position);
    unmappedByQuery.set(row.query, uAcc);
  }

  const pages: NicheQueryInsight[] = [];
  for (const slug of opts.slugs) {
    const queries = bySlug.get(slug);
    const total = bySlugTotals.get(slug);
    if (!queries || !total || queries.size === 0) continue;
    const stats: NicheQueryStat[] = [...queries.entries()].map(([query, acc]) => ({
      query,
      clicks: acc.clicks,
      impressions: acc.impressions,
      position: avgPosition(acc),
    }));
    const sorted = [...stats].sort(
      (a, b) =>
        b.impressions - a.impressions ||
        b.clicks - a.clicks ||
        a.position - b.position ||
        a.query.localeCompare(b.query, "tr"),
    );
    const opportunities = sorted
      .filter(isOpportunityQuery)
      .slice(0, GSC_MAX_OPPORTUNITIES_PER_PAGE);
    pages.push({
      slug,
      path: `/kazanan-urun/${slug}`,
      clicks: total.clicks,
      impressions: total.impressions,
      ctr: total.impressions > 0 ? round(total.clicks / total.impressions, 4) : 0,
      position: avgPosition(total),
      queries: sorted.slice(0, GSC_MAX_QUERIES_PER_PAGE),
      opportunities,
      updatedAt: fetchedAt,
    });
  }

  const unmappedQueries = [...unmappedByQuery.entries()]
    .map(([query, acc]) => ({
      query,
      page: acc.page,
      clicks: acc.clicks,
      impressions: acc.impressions,
      position: avgPosition(acc),
    }))
    .sort(
      (a, b) =>
        b.impressions - a.impressions ||
        b.clicks - a.clicks ||
        a.query.localeCompare(b.query, "tr"),
    )
    .slice(0, GSC_MAX_UNMAPPED_QUERIES);

  return {
    fetchedAt,
    days: opts.days ?? GSC_LOOKBACK_DAYS,
    siteUrl: opts.siteUrl ?? "",
    totalRows: rows.length,
    pages,
    unmappedQueries,
  };
}

/** Depodan okunan anlık görüntüyü güvenle ayrıştırır. */
export function parseSeoSnapshot(value: unknown): SeoQueriesSnapshot | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (!Array.isArray(v["pages"])) return null;
  if (typeof v["fetchedAt"] !== "string") return null;
  return v as unknown as SeoQueriesSnapshot;
}

/** `/health` ve teşhis için sayaç özeti (sır yok). */
export function summarizeSeoSnapshot(snapshot: SeoQueriesSnapshot | null): {
  fetchedAt: string | null;
  rows: number;
  pages: number;
  queries: number;
  opportunities: number;
  unmapped: number;
} {
  if (!snapshot) {
    return { fetchedAt: null, rows: 0, pages: 0, queries: 0, opportunities: 0, unmapped: 0 };
  }
  return {
    fetchedAt: snapshot.fetchedAt,
    rows: snapshot.totalRows,
    pages: snapshot.pages.length,
    queries: snapshot.pages.reduce((n, p) => n + p.queries.length, 0),
    opportunities: snapshot.pages.reduce((n, p) => n + p.opportunities.length, 0),
    unmapped: snapshot.unmappedQueries.length,
  };
}
