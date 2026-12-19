/**
 * BÜYÜME MOTORU — niş sayfası verisi (saf; ağ/DB YOK).
 *
 * KURAL: Sayfada "ölçülmüş" etiketi taşıyan tek şey, kaynağı gerçekten
 * ölçülmüş trend satırlarıdır (`payload.trend_source` = google-trends veya
 * wikipedia-views). `estimated` satırlar sayfaya HİÇ girmez; ölçülmemiş veri
 * ölçüm gibi sunulmaz.
 *
 * Fiyat bandı, marj ve kazanan puanı radarın tahminidir; sayfada ayrıca
 * "tahmini" olarak etiketlenir.
 */

import type { GrowthNiche } from "./niches";

export type NicheRadarRow = {
  day: string;
  title: string;
  niche: string;
  category: string;
  country: string;
  platform: string;
  winner_score: number;
  momentum: number;
  price_min: number;
  price_max: number;
  est_margin_pct: number;
  reason: string | null;
  payload: unknown;
};

export type MeasuredEvidence = {
  source: "google-trends" | "wikipedia-views";
  sourceLabel: string;
  /** Ölçülmüş 30 günlük talep değişimi (%). */
  momentumPct: number;
  keyword: string;
  series: number[];
};

export type CountrySnapshot = {
  country: string;
  countryLabel: string;
  latestDay: string;
  momentumPct: number;
  winnerScore: number;
  title: string;
  platform: string;
  priceMinUsd: number;
  priceMaxUsd: number;
  marginPct: number;
  reason: string;
  sourceLabel: string;
  keyword: string;
  /** Gün gün ölçülmüş 30 günlük değişim (eskiden yeniye, en fazla 14 gün). */
  history: { day: string; momentumPct: number }[];
};

export type NichePageData = {
  niche: GrowthNiche;
  snapshots: CountrySnapshot[];
  /** Ölçülmüş satır sayısı (sayfadaki şeffaflık notu için). */
  measuredRows: number;
  /** En yeni ölçülmüş gün (YYYY-MM-DD) ya da veri yoksa null. */
  latestDay: string | null;
  /** Ülke başına en yeni ölçülmüş ortalama (ana kart için). */
  headline: { momentumPct: number; day: string; countryLabel: string } | null;
};

export type NicheHubCard = {
  niche: GrowthNiche;
  measured: boolean;
  latestDay: string | null;
  momentumPct: number | null;
  winnerScore: number | null;
  countries: number;
};

const COUNTRY_LABEL: Record<string, string> = {
  US: "ABD",
  TR: "Türkiye",
  DE: "Almanya",
  GB: "Birleşik Krallık",
  AE: "BAE",
  FR: "Fransa",
};

const COUNTRY_ORDER = ["US", "TR", "DE", "GB", "AE", "FR"];

const SOURCE_LABEL: Record<MeasuredEvidence["source"], string> = {
  "google-trends": "Google Trends",
  "wikipedia-views": "Wikipedia görüntülenme",
};

export function countryLabel(code: string): string {
  return COUNTRY_LABEL[code.toUpperCase()] ?? code.toUpperCase();
}

/**
 * Payload içindeki kanıtı okur. Yalnız ÖLÇÜLMÜŞ kaynakları kabul eder;
 * `estimated`, bozuk veya eksik payload → null.
 */
export function parseMeasuredEvidence(payload: unknown): MeasuredEvidence | null {
  if (!payload || typeof payload !== "object") return null;
  const p = payload as Record<string, unknown>;
  const source = String(p["trend_source"] ?? "");
  if (source !== "google-trends" && source !== "wikipedia-views") return null;
  const momentum = Number(p["trend_momentum_pct"]);
  if (!Number.isFinite(momentum)) return null;
  const series = Array.isArray(p["series"])
    ? p["series"]
        .map((v) => Number(v))
        .filter((v) => Number.isFinite(v))
        .slice(-26)
    : [];
  return {
    source,
    sourceLabel: SOURCE_LABEL[source],
    momentumPct: Math.round(momentum * 10) / 10,
    keyword: String(p["keyword"] ?? "").trim().slice(0, 80),
    series,
  };
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function normalizeRow(row: NicheRadarRow) {
  return {
    day: String(row.day).slice(0, 10),
    title: String(row.title ?? "").trim(),
    niche: String(row.niche ?? "").trim(),
    country: String(row.country ?? "").toUpperCase().slice(0, 2),
    platform: String(row.platform ?? "").trim(),
    winnerScore: isFiniteNumber(Number(row.winner_score)) ? Number(row.winner_score) : 0,
    priceMinUsd: isFiniteNumber(Number(row.price_min)) ? Number(row.price_min) : 0,
    priceMaxUsd: isFiniteNumber(Number(row.price_max)) ? Number(row.price_max) : 0,
    marginPct: isFiniteNumber(Number(row.est_margin_pct)) ? Number(row.est_margin_pct) : 0,
    reason: String(row.reason ?? "").trim().slice(0, 400),
    evidence: parseMeasuredEvidence(row.payload),
  };
}

/** Nişe ait ÖLÇÜLMÜŞ satırlar (ülke → gün sırasıyla). */
export function measuredRowsForNiche(
  niche: Pick<GrowthNiche, "radarNiche">,
  rows: readonly NicheRadarRow[],
) {
  return rows
    .map(normalizeRow)
    .filter((r) => r.niche === niche.radarNiche && r.evidence !== null && r.day.length === 10)
    .sort((a, b) => a.day.localeCompare(b.day));
}

/**
 * Bir nişin sayfa verisini üretir.
 *
 * Ülke başına: en yeni ölçülmüş gün "anlık" değer olur; son 14 ölçülmüş gün
 * geçmiş listesine girer. Aynı gün + ülke için birden fazla satır varsa en
 * yüksek kazanan puanlı satır seçilir (kopya ölçüm gürültüsü sayfaya taşınmaz).
 */
export function buildNichePageData(
  niche: GrowthNiche,
  rows: readonly NicheRadarRow[],
): NichePageData {
  const measured = measuredRowsForNiche(niche, rows);
  const byCountry = new Map<string, Map<string, ReturnType<typeof normalizeRow>>>();

  for (const row of measured) {
    let days = byCountry.get(row.country);
    if (!days) {
      days = new Map();
      byCountry.set(row.country, days);
    }
    const existing = days.get(row.day);
    if (!existing || row.winnerScore > existing.winnerScore) days.set(row.day, row);
  }

  const snapshots: CountrySnapshot[] = [];
  const countries = [...byCountry.keys()].sort((a, b) => {
    const ia = COUNTRY_ORDER.indexOf(a);
    const ib = COUNTRY_ORDER.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.localeCompare(b);
  });

  for (const country of countries) {
    const days = [...byCountry.get(country)!.values()].sort((a, b) => a.day.localeCompare(b.day));
    const latest = days[days.length - 1]!;
    const e = latest.evidence!;
    snapshots.push({
      country,
      countryLabel: countryLabel(country),
      latestDay: latest.day,
      momentumPct: e.momentumPct,
      winnerScore: latest.winnerScore,
      title: latest.title,
      platform: latest.platform,
      priceMinUsd: latest.priceMinUsd,
      priceMaxUsd: latest.priceMaxUsd,
      marginPct: latest.marginPct,
      reason: latest.reason,
      sourceLabel: e.sourceLabel,
      keyword: e.keyword || niche.searchTerm,
      history: days.slice(-14).map((d) => ({
        day: d.day,
        momentumPct: d.evidence!.momentumPct,
      })),
    });
  }

  const latestDay = measured.length
    ? measured[measured.length - 1]!.day
    : null;
  const primary = snapshots[0] ?? null;

  return {
    niche,
    snapshots,
    measuredRows: measured.length,
    latestDay,
    headline: primary
      ? { momentumPct: primary.momentumPct, day: primary.latestDay, countryLabel: primary.countryLabel }
      : null,
  };
}

/** Hub sayfası: her niş için tek satırlık özet (ölçüm varsa dolu). */
export function buildNicheHub(
  niches: readonly GrowthNiche[],
  rows: readonly NicheRadarRow[],
): NicheHubCard[] {
  return niches.map((niche) => {
    const data = buildNichePageData(niche, rows);
    const primary = data.snapshots[0] ?? null;
    return {
      niche,
      measured: data.measuredRows > 0,
      latestDay: data.latestDay,
      momentumPct: primary ? primary.momentumPct : null,
      winnerScore: primary ? primary.winnerScore : null,
      countries: data.snapshots.length,
    };
  });
}
