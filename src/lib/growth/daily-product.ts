/**
 * BÜYÜME MOTORU — günün yükselen ve kârlı ürünü (saf mantık; ağ/DB YOK).
 *
 * MANTIK: Her sabah radar satırları arasından (1) talebi ÖLÇÜLMÜŞ ve artan
 * (`google-trends` / `wikipedia-views`, 30 günlük değişim > 0), (2) tahmini
 * marjı eşiğin üstünde olan ve (3) daha önce e-posta ile GÖNDERİLMEMİŞ
 * ürünlerden en iyisi seçilir. Aynı ürün (başlık ya da arama kelimesi aynı)
 * ikinci kez gönderilmez; her ürün en fazla bir kez gider.
 *
 * DÜRÜSTLÜK: Talep yüzdesi ölçülmüştür; fiyat bandı, marj ve kazanan puanı
 * radar TAHMİNİDİR ve e-postada "tahmini" diye etiketlenir. Tahmini satırlar
 * (`estimated`) aday havuzuna hiç girmez.
 */

import { GROWTH_NICHES, nichePath } from "./niches";
import { parseMeasuredEvidence, type NicheRadarRow } from "./niche-page";
import { formatDelta, socialEmailRecipient } from "./social-post";

/** Gönderilen ürünlerin kalıcı kaydı (`growth_state` anahtarı). */
export const DAILY_PRODUCT_STATE_KEY = "growth:daily-product:history:v1";
/** Son koşunun sonucu (`growth_state` anahtarı; `/health` bunu okur). */
export const DAILY_PRODUCT_LAST_RUN_KEY = "growth:daily-product:last:v1";
/** Aday havuzuna giren en eski ölçüm (gün). */
export const DAILY_PRODUCT_LOOKBACK_DAYS = 14;
/** "Kârlı" eşiği: tahmini brüt marj (%). Politika eşiğidir, ölçüm değildir. */
export const DAILY_PRODUCT_MIN_MARGIN_PCT = 35;

export type DailyProductSent = {
  /** Başlığın normalize hâli (tekrar engeli). */
  key: string;
  /** Arama kelimesinin normalize hâli (aynı talebi ikinci kez göndermemek için). */
  keyword: string;
  title: string;
  /** Gönderildiği gün (YYYY-MM-DD, UTC). */
  day: string;
};

export type DailyProductHistory = { sent: DailyProductSent[] };

/** Son koşunun /health için özeti. */
export type DailyProductLastRun = {
  /** Koşunun günü (YYYY-MM-DD, UTC). */
  day: string;
  /** O günün ürünü gönderildi mi? (zaten gönderilmişse de true.) */
  sentToday: boolean;
  /** Havuz tükenmişti ve AI'dan yeni aday üretildi mi? */
  generated: boolean;
  /** Gönderilemediyse / sorun varsa neden. */
  note: string | null;
  ranAt: string | null;
};

export type DailyProductCandidate = {
  key: string;
  title: string;
  /** E-postada gösterilen ad: niş sayfası eşleşirse Türkçe ad, yoksa ürün başlığı. */
  displayName: string;
  niche: string;
  category: string;
  country: string;
  platform: string;
  day: string;
  winnerScore: number;
  /** Ölçülmüş 30 günlük talep değişimi (%). */
  momentumPct: number;
  /** Tahmini brüt marj (%). */
  marginPct: number;
  priceMinUsd: number;
  priceMaxUsd: number;
  keyword: string;
  keywordKey: string;
  source: "google-trends" | "wikipedia-views";
  sourceLabel: string;
  reason: string;
  /** Eşleşen niş sayfası adresi (slug); yoksa null. */
  slug: string | null;
};

/** Başlık/kelime karşılaştırması için sade anahtar: küçük harf, boşluksuz. */
export function normalizeProductKey(value: unknown): string {
  return String(value ?? "")
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Kayıtlı geçmişi güvenle okur; bozuk/eksik veri boş listeye düşer. */
export function parseDailyProductHistory(raw: unknown): DailyProductHistory {
  const list =
    raw && typeof raw === "object" && Array.isArray((raw as { sent?: unknown }).sent)
      ? (raw as { sent: unknown[] }).sent
      : [];
  const sent: DailyProductSent[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const it = item as Record<string, unknown>;
    const key = normalizeProductKey(it["key"] ?? it["title"]);
    if (!key) continue;
    sent.push({
      key,
      keyword: normalizeProductKey(it["keyword"]),
      title: String(it["title"] ?? "").trim(),
      day: String(it["day"] ?? "").slice(0, 10),
    });
  }
  return { sent };
}

/** O gün için ürün zaten gönderildi mi? (Gün başına tek e-posta.) */
export function sentToday(history: DailyProductHistory, day: string): DailyProductSent | null {
  return history.sent.find((s) => s.day === day) ?? null;
}

/** Kayıtlı son koşu özetini güvenle okur; bozuk/eksik veri null olur. */
export function parseDailyProductLastRun(raw: unknown): DailyProductLastRun | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const day = String(r["day"] ?? "").slice(0, 10);
  if (day.length !== 10) return null;
  const note = typeof r["note"] === "string" ? r["note"].trim() : "";
  return {
    day,
    sentToday: r["sentToday"] === true,
    generated: r["generated"] === true,
    note: note ? note.slice(0, 400) : null,
    ranAt: typeof r["ranAt"] === "string" && r["ranAt"] ? r["ranAt"] : null,
  };
}

/** E-posta alıcısı: DAILY_PRODUCT_EMAIL → SOCIAL_APPROVAL_EMAIL → LEADS_NOTIFICATION_EMAIL → varsayılan. */
export function dailyProductRecipient(
  env: Record<string, string | undefined> = process.env,
): string {
  return String(env["DAILY_PRODUCT_EMAIL"] || socialEmailRecipient(env)).trim();
}

function rowToCandidate(row: NicheRadarRow, minMarginPct: number): DailyProductCandidate | null {
  const day = String(row.day ?? "").slice(0, 10);
  if (day.length !== 10) return null;
  const title = String(row.title ?? "").trim();
  const key = normalizeProductKey(title);
  if (!key) return null;

  // Talep yalnız ÖLÇÜLMÜŞ satırdan gelir; tahmini satır aday olamaz.
  const evidence = parseMeasuredEvidence(row.payload);
  if (!evidence) return null;
  if (!Number.isFinite(evidence.momentumPct) || evidence.momentumPct <= 0) return null;

  const marginPct = Number(row.est_margin_pct);
  if (!Number.isFinite(marginPct) || marginPct < minMarginPct) return null;

  const priceMinUsd = Number(row.price_min);
  const priceMaxUsd = Number(row.price_max);
  if (!Number.isFinite(priceMinUsd) || !Number.isFinite(priceMaxUsd)) return null;
  if (priceMinUsd <= 0 || priceMaxUsd < priceMinUsd) return null;

  const niche = String(row.niche ?? "").trim();
  const matched = GROWTH_NICHES.find(
    (n) => normalizeProductKey(n.radarNiche) === normalizeProductKey(niche),
  );
  const keyword = evidence.keyword || matched?.searchTerm || title;

  return {
    key,
    title,
    displayName: matched?.name ?? title,
    niche,
    category: String(row.category ?? "").trim(),
    country: String(row.country ?? "").toUpperCase().slice(0, 2),
    platform: String(row.platform ?? "").trim(),
    day,
    winnerScore: Number.isFinite(Number(row.winner_score)) ? Number(row.winner_score) : 0,
    momentumPct: evidence.momentumPct,
    marginPct,
    priceMinUsd,
    priceMaxUsd,
    keyword,
    keywordKey: normalizeProductKey(keyword),
    source: evidence.source,
    sourceLabel: evidence.sourceLabel,
    reason: String(row.reason ?? "").trim().slice(0, 400),
    slug: matched?.slug ?? null,
  };
}

function betterCandidate(a: DailyProductCandidate, b: DailyProductCandidate): boolean {
  if (a.momentumPct !== b.momentumPct) return a.momentumPct > b.momentumPct;
  if (a.marginPct !== b.marginPct) return a.marginPct > b.marginPct;
  if (a.winnerScore !== b.winnerScore) return a.winnerScore > b.winnerScore;
  if (a.day !== b.day) return a.day > b.day;
  return a.key < b.key;
}

/**
 * Gönderilmemiş uygun ürünleri sıraya koyar: ölçülmüş talep artışı yüksek
 * olan önce, eşitlikte tahmini marj, kazanan puanı, yeni ölçüm günü.
 */
export function rankDailyProducts(
  rows: readonly NicheRadarRow[],
  history: DailyProductHistory,
  opts: { minMarginPct?: number } = {},
): DailyProductCandidate[] {
  const minMarginPct = opts.minMarginPct ?? DAILY_PRODUCT_MIN_MARGIN_PCT;
  const sentKeys = new Set(history.sent.map((s) => s.key));
  const sentKeywords = new Set(history.sent.map((s) => s.keyword).filter(Boolean));
  const best = new Map<string, DailyProductCandidate>();
  for (const row of rows) {
    const cand = rowToCandidate(row, minMarginPct);
    if (!cand) continue;
    if (sentKeys.has(cand.key)) continue;
    if (cand.keywordKey && sentKeywords.has(cand.keywordKey)) continue;
    const prev = best.get(cand.key);
    if (!prev || betterCandidate(cand, prev)) best.set(cand.key, cand);
  }
  return [...best.values()].sort((a, b) => (betterCandidate(a, b) ? -1 : betterCandidate(b, a) ? 1 : 0));
}

/** Bugün gönderilecek tek ürün; uygun ve yeni ürün yoksa null. */
export function selectDailyProduct(
  rows: readonly NicheRadarRow[],
  history: DailyProductHistory,
  opts: { minMarginPct?: number } = {},
): DailyProductCandidate | null {
  return rankDailyProducts(rows, history, opts)[0] ?? null;
}

/** E-postadaki analiz bağlantısı: niş sayfası varsa oraya, yoksa radara. */
export function dailyProductAnalysisUrl(baseUrl: string, product: Pick<DailyProductCandidate, "slug">): string {
  const base = baseUrl.trim().replace(/\/+$/, "") || "https://www.aroless.tech";
  return product.slug ? `${base}${nichePath(product.slug)}` : `${base}/radar`;
}

export { formatDelta };
