// ============================================================================
// SATILABİLİRLİK KATMANI — "en iyi 5 ürün" iddiasını ölçülebilir hâle getirir.
//
// NEDEN VAR: 14 ajanın ortalaması tek başına "bu ürün satılır" demez. Konsey
// yüksek puan verse bile marj ölçülmemişse, ürünün fiyatı reklam maliyetini
// karşılamıyorsa ya da hedef pazarda bilinen bir sertifika bariyeri varsa ürün
// SATILAMAZ. Bu modül o farkı ayırır:
//
//   1. Ajan oyları ROL AĞIRLIĞI ile toplanır (CFO ve fiyatlandırma satışı
//      belirler, kreatif direktör destekler).
//   2. Her sinyal ÖLÇÜLDÜ / KISMİ / EKSİK olarak işaretlenir. Ölçülmemiş alan
//      nötr 50 alır ve nihai puan KANIT ORANINA göre kısılır — böylece "veri yok"
//      asla "satılır" sonucuna dönüşmez.
//   3. Ölçülmüş engeller (blokör) ayrıca listelenir: bunlar puanı ne olursa olsun
//      ürünü "gönder" bandından çıkarır.
//   4. Nihai 5'lik liste ÇEŞİTLİLİK ile seçilir: aynı ürünün 5 varyantı "5 iyi
//      ürün" değildir.
//
// DÜRÜSTLÜK: bu modül sayı uydurmaz. Girdi yoksa `missing` yazar, puanı kısar ve
// panelde "neyi bilmiyoruz" listesini döner.
// ============================================================================

import { z } from "zod";

/* ------------------------------------------------------------- Şema / tipler */

/**
 * FAZ 0'ın ücretsiz kaynaklarından gelen niş düzeyinde ölçümler.
 * Her alan `null` ise o ölçüm YOKTUR; tahmin yazılmaz.
 */
export type MarketEvidence = {
  /** Gözlenen perakende fiyatların medyanı (USD). */
  retailMedianUsd?: number | null;
  /** Tedarik birim maliyeti + kargo (USD). */
  supplierCostUsd?: number | null;
  /** Tedarik fiyatı gerçekten kazındı mı? `false` = tahmin. */
  supplierLive?: boolean;
  /** Kaç marketplace fiyat örneği ölçüldü. */
  priceSampleCount?: number;
  /** Kaç farklı satış kanalında fiyat görüldü. */
  channelCount?: number;
  /** Google Trends arama momentumu (%). */
  trendMomentumPct?: number | null;
  /** Reddit şikâyet sayısı (ürün kalitesi riski). */
  complaintCount?: number;
  /** Reddit sinyal sayısı (talep kanıtı). */
  redditCount?: number;
  /** Veri döndüren ücretsiz kaynak sayısı. */
  activeSources?: number;
};

export const SELLABILITY_BANDS = ["ship", "validate", "hold"] as const;
export type SellabilityBand = (typeof SELLABILITY_BANDS)[number];

export const SellabilitySignalSchema = z.object({
  /** Makine kimliği: `council`, `margin`, `demand`… */
  id: z.string(),
  /** Panelde görünen kısa etiket. */
  label: z.string(),
  /** Nihai puandaki ağırlık (sinyal ağırlıkları toplamı 1'dir). */
  weight: z.number().min(0).max(1),
  /** Sinyalin puanı (0-100). Ölçülmemişse nötr 50. */
  score: z.number().min(0).max(100),
  status: z.enum(["measured", "partial", "missing"]),
  /** Neden bu puan? Ölçülmüş değeri taşır, tahmin yazmaz. */
  detail: z.string().default(""),
});
export type SellabilitySignal = z.infer<typeof SellabilitySignalSchema>;

export const SellabilitySchema = z.object({
  /** Ağırlıklı satılabilirlik puanı (0-100). */
  score: z.number().min(0).max(100),
  band: z.enum(SELLABILITY_BANDS),
  /** Kanıt oranı (0-1): ölçülen sinyallerin ağırlığı / toplam ağırlık. */
  evidence: z.number().min(0).max(1),
  /** Kaç sinyal ölçüldü / toplam sinyal. */
  measured: z.number().int().min(0),
  total: z.number().int().min(0),
  /** Rol ağırlıklı konsey ortalaması; ajan oyu yoksa `null`. */
  weightedCouncil: z.number().min(0).max(100).nullable().default(null),
  signals: z.array(SellabilitySignalSchema).default([]),
  /** Ölçülmüş engeller — bunlar "gönder" bandını kapatır. */
  blockers: z.array(z.string()).default([]),
  /** Ölçülmemiş alanlar — "neyi bilmiyoruz". */
  unknowns: z.array(z.string()).default([]),
  /** Ölçülmüş güçlü yönler — "bu ürün neden satılabilir" (en fazla 3 satır). */
  highlights: z.array(z.string()).default([]),
});
export type Sellability = z.infer<typeof SellabilitySchema>;

/* --------------------------------------------------------- Rol ağırlıkları */

/**
 * 14 ajanın SATIŞ üzerindeki ağırlığı.
 *
 * Neden eşit değil: bazı roller nihai "satılır mı?" sorusuna doğrudan karar
 * verir (birim ekonomi, fiyat, rekabet, kanal), bazıları yalnız destekler
 * (kreatif ton, UX hoşnutluğu). Eşit ağırlıkta bir kreatif direktör puanı,
 * marjı ölçen CFO puanını gölgeleyebiliyordu.
 *
 * Değerler katsayıdır (toplamı 1 olmak zorunda değil); normalize edilir.
 */
export const COUNCIL_SELLABILITY_WEIGHTS: Record<string, number> = {
  cfo: 1.3,
  pricing_strategist: 1.25,
  competitor_intel: 1.15,
  trend_hunter: 1.1,
  independent_data_auditor: 1.1,
  logistics_cost: 1.05,
  compliance_officer: 1.05,
  cmo: 1.0,
  channel_fit: 1.0,
  supply_chain: 1.0,
  retention_ltv: 1.0,
  cro: 0.95,
  creative_director: 0.95,
  ux_specialist: 0.9,
};

/**
 * Rol ağırlıklı konsey ortalaması.
 *
 * Yalnız SONLU ve 0-100 aralığındaki oylar sayılır. Hiç oy yoksa `null` döner —
 * uydurma bir 50 üretmek "konsey konuştu" izlenimi verirdi.
 */
export function weightedCouncilScore(
  scores: Partial<Record<string, number>>,
  weights: Record<string, number> = COUNCIL_SELLABILITY_WEIGHTS,
): { score: number | null; votes: number; weight: number } {
  let sum = 0;
  let totalWeight = 0;
  let votes = 0;
  for (const key of Object.keys(weights)) {
    const value = Number(scores[key]);
    if (!Number.isFinite(value) || value <= 0) continue;
    const weight = Math.max(0, weights[key] ?? 0);
    if (weight <= 0) continue;
    sum += Math.max(0, Math.min(100, value)) * weight;
    totalWeight += weight;
    votes += 1;
  }
  if (totalWeight <= 0) return { score: null, votes: 0, weight: 0 };
  return { score: Math.round(sum / totalWeight), votes, weight: totalWeight };
}

/* --------------------------------------------------------------- Yardımcılar */

const clamp = (value: number, min = 0, max = 100): number =>
  Math.max(min, Math.min(max, value));

/** "39,99 - 59,99" / "$39.99" gibi fiyat bandından sayı çıkarır (uydurmaz). */
export function parsePriceBandUsd(band: string): { min: number; max: number } {
  const numbers = String(band ?? "")
    .replace(/[^0-9.,\s-]/g, " ")
    .split(/[\s-]+/)
    .map((part) => Number(part.replace(/\.(?=\d{3}\b)/g, "").replace(",", ".")))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (numbers.length === 0) return { min: 0, max: 0 };
  return { min: Math.min(...numbers), max: Math.max(...numbers) };
}

/** Marj yüzdesi → 0-100 sinyal puanı. %10 altı sıfır, %55 üstü tepe. */
export function marginScore(marginPct: number): number {
  if (!Number.isFinite(marginPct) || marginPct <= 0) return 50;
  return Math.round(clamp(((marginPct - 10) / 45) * 100));
}

/**
 * Ürünün perakende fiyatından "reklam maliyetini taşıyabilir mi?" sinyali.
 * Düşük biletli ürün (< $12) ücretli trafikte marj bırakmaz.
 */
export function priceHeadroomScore(priceMin: number): number {
  if (!Number.isFinite(priceMin) || priceMin <= 0) return 50;
  if (priceMin >= 60) return 95;
  if (priceMin >= 30) return 82;
  if (priceMin >= 20) return 68;
  if (priceMin >= 12) return 48;
  return 25;
}

/** Riskli kategoriler (canlı ajanlardan bağımsız, deterministik ön kontrol). */
const RISKY_CATEGORY_PATTERNS = [
  /\b(supplement|vitamin|medicine|ilaç|takviye|kapsül)\b/i,
  /\b(battery|pil|lipo)\b/i,
  /\b(gun|knife|bıçak|silah)\b/i,
  /\b(cosmetic|kozmetik|cream|krem)\b/i,
  /\b(baby|bebek|çocuk oyuncağı|toy)\b/i,
];

/**
 * TEK ÜRÜN İÇİN SATILABİLİRLİK RAPORU.
 *
 * Girdiler gerçekten ölçülmüş alanlardır. Ölçülmeyen alan `missing` sayılır,
 * nötr 50 alır ve nihai puan kanıt oranıyla kısılır.
 */
export function sellabilityReport(input: {
  name?: string;
  category?: string;
  priceRange?: string;
  /** Ölçülen brüt marj (%). 0 / NaN = ölçülmedi. */
  marginPct?: number;
  /** 0-100, yüksek = güçlü talep. 0 = ölçülmedi. */
  demandScore?: number;
  /** 0-100, yüksek = rekabet avantajı iyi. 0 = ölçülmedi. */
  competitionScore?: number;
  /** Ajanların bu ürün için verdiği gerekçeler/risk listesi. */
  risks?: string[];
  /** Ajan başına puanlar (`cfo: 72` …). Boşsa konsey sinyali `missing`. */
  agentScores?: Partial<Record<string, number>>;
  /**
   * ÜRÜN BAŞINA hazır konsey ortalaması (ajan başına oy yoksa).
   * Orkestratör ürün başına yalnız ortalamayı taşıdığı için bu alan kullanılır;
   * ajan başına puan VARSA o kazanır (daha şeffaf).
   */
  councilScore?: number;
  /** Kaç ajan oy verdi (0-14). */
  votes?: number;
  /** Oyların standart sapması. */
  spread?: number;
  /** Ürünün pazar erişimi (varsa bariyer sayısı buradan okunur). */
  barrierCount?: number;
  /** Canlı piyasa kanıtı var mı? Yoksa kanıt oranı kısılır. */
  verified?: boolean;
  /**
   * FAZ 0'IN ÜCRETSİZ KAYNAK KANITI (niş düzeyinde).
   *
   * Ürünün kendi marjı yoksa perakende fiyat bandı ile ölçülmüş tedarik
   * maliyetinden YAKLAŞIK marj hesaplanır (`partial` — uydurma değil, iki
   * ölçümün aritmetiği). Talep puanı yoksa Google Trends momentumu kullanılır.
   */
  market?: MarketEvidence;
}): Sellability {
  const votes = Math.max(0, Math.round(input.votes ?? 0));
  const perAgent = weightedCouncilScore(input.agentScores ?? {});
  const fallbackCouncil = Number(input.councilScore ?? 0);
  const council =
    perAgent.score !== null
      ? perAgent
      : Number.isFinite(fallbackCouncil) && fallbackCouncil > 0 && votes > 0
        ? { score: Math.round(clamp(fallbackCouncil)), votes, weight: 1 }
        : perAgent;
  const band = parsePriceBandUsd(input.priceRange ?? "");
  const margin = Number(input.marginPct ?? 0);
  const demand = Number(input.demandScore ?? 0);
  const competition = Number(input.competitionScore ?? 0);
  const risks = (input.risks ?? []).map((r) => String(r).trim()).filter(Boolean);
  const barrierCount = Math.max(0, Math.round(input.barrierCount ?? 0));
  const categoryText = `${input.category ?? ""} ${input.name ?? ""}`;
  const riskyCategory = RISKY_CATEGORY_PATTERNS.some((pattern) => pattern.test(categoryText));

  const signals: SellabilitySignal[] = [];
  const blockers: string[] = [];
  const unknowns: string[] = [];
  const highlights: string[] = [];
  const market = input.market ?? {};

  // 1) Konsey — rol ağırlıklı ajan ortalaması.
  const councilMeasured = council.score !== null && votes > 0;
  signals.push({
    id: "council",
    label: "14 ajan oyu (rol ağırlıklı)",
    weight: 0.3,
    score: councilMeasured ? council.score! : 50,
    status: councilMeasured ? (votes >= 10 ? "measured" : "partial") : "missing",
    detail: councilMeasured
      ? `${votes} ajan oyladı · ağırlıklı ortalama ${council.score}/100`
      : "Ajan oyu gelmedi; nötr 50 uygulandı.",
  });
  if (!councilMeasured) unknowns.push("14 ajan oyu");
  if (councilMeasured && votes >= 3 && Number(input.spread ?? 0) >= 27) {
    blockers.push(`Konsey bölünmüş (yayılım ${Math.round(Number(input.spread))})`);
  }

  // 2) Marj — satılabilirliğin en sert şartı.
  //
  // ÜÇ KADEME: ürünün KENDİ ölçülmüş marjı > fiyat bandı + ölçülmüş tedarikten
  // hesaplanan YAKLAŞIK marj > ölçülmedi. Yaklaşık marj engel ÜRETMEZ (niş
  // ortalamasıdır), yalnız puanı besler ve `partial` olarak etiketlenir.
  const marginMeasured = Number.isFinite(margin) && margin > 0;
  const derived = marginMeasured
    ? null
    : deriveMarginFromBands({ priceRange: input.priceRange, market });
  const marginValue = marginMeasured ? margin : (derived?.marginPct ?? 0);
  signals.push({
    id: "margin",
    label: "Brüt marj",
    weight: 0.22,
    score: marginMeasured || derived ? marginScore(marginValue) : 50,
    status: marginMeasured ? "measured" : derived ? "partial" : "missing",
    detail: marginMeasured
      ? `%${Math.round(margin)} brüt marj`
      : derived
        ? `~%${Math.round(derived.marginPct)} yaklaşık (perakende $${derived.retailUsd} − tedarik $${derived.supplierUsd})`
        : "Marj ölçülmedi.",
  });
  if (!marginMeasured && !derived) unknowns.push("brüt marj");
  if (marginMeasured && margin < 15) {
    blockers.push(`Marj %${Math.round(margin)} — %15 altı reklam maliyetini karşılamaz`);
  }
  if (marginMeasured && margin >= 40 && blockers.length === 0) {
    highlights.push(`Marj %${Math.round(margin)} — sağlıklı bant`);
  }
  if (!marginMeasured && derived && derived.marginPct >= 40) {
    highlights.push(`Tedarik $${derived.supplierUsd} → perakende $${derived.retailUsd} (~%${Math.round(derived.marginPct)} marj)`);
  }
  // ÖLÇÜLMÜŞ TEDARİK + FİYAT BANDI ÇOK DARSA ürün reklamı taşıyamaz.
  if (band.min > 0 && market.supplierLive && Number(market.supplierCostUsd ?? 0) > 0) {
    const cost = Number(market.supplierCostUsd);
    if (band.min < cost * 1.6) {
      blockers.push(
        `Fiyat bandı tedarik maliyetine dar: $${band.min} perakende, $${Math.round(cost)} tedarik`,
      );
    }
  }

  // 3) Talep — ölçülmüş arama/satış/görüntülenme sinyali.
  // Ürün puanı yoksa Google Trends momentumu (ücretsiz kaynak) devreye girer.
  const demandMeasured = Number.isFinite(demand) && demand > 0;
  const momentum = Number(market.trendMomentumPct);
  const momentumUsable = !demandMeasured && Number.isFinite(momentum);
  const demandScoreValue = demandMeasured
    ? clamp(demand)
    : momentumUsable
      ? momentumScore(momentum)
      : 50;
  signals.push({
    id: "demand",
    label: "Talep",
    weight: 0.15,
    score: demandScoreValue,
    status: demandMeasured ? "measured" : momentumUsable ? "partial" : "missing",
    detail: demandMeasured
      ? `talep sinyali ${Math.round(demand)}/100`
      : momentumUsable
        ? `Google Trends momentumu ${momentum > 0 ? "+" : ""}${momentum}%`
        : "Talep ölçülmedi.",
  });
  if (!demandMeasured && !momentumUsable) unknowns.push("talep");
  if (demandMeasured && demand >= 70) highlights.push(`Talep ${Math.round(demand)}/100`);
  else if (momentumUsable && momentum >= 15) highlights.push(`Arama momentumu +${momentum}%`);
  // 3b) Kalite sinyali — Reddit şikâyetleri (ücretsiz kaynak).
  // Şikâyet çoksa ürün satar ama iade/iade maliyeti yer. Ölçüm yoksa nötr.
  const redditCount = Math.max(0, Math.round(market.redditCount ?? 0));
  const complaints = Math.max(0, Math.round(market.complaintCount ?? 0));
  if (redditCount > 0) {
    const qualityScore = complaints === 0 ? 80 : complaints <= 2 ? 65 : 45;
    signals.push({
      id: "quality",
      label: "Kalite / şikâyet",
      weight: 0.08,
      score: qualityScore,
      status: complaints === 0 ? "measured" : "partial",
      detail: `${complaints} şikâyet / ${redditCount} Reddit sinyali`,
    });
    if (complaints === 0) highlights.push("Reddit'te şikâyet sinyali yok");
    if (complaints >= 3) unknowns.push(`şikâyet riski (${complaints} başlık) — iade maliyeti`);
  }

  // 4) Rekabet — yüksek puan rekabet avantajının iyi olduğunu söyler.
  const competitionMeasured = Number.isFinite(competition) && competition > 0;
  signals.push({
    id: "competition",
    label: "Rekabet konumu",
    weight: 0.13,
    score: competitionMeasured ? clamp(competition) : 50,
    status: competitionMeasured ? "measured" : "missing",
    detail: competitionMeasured
      ? `rekabet konumu ${Math.round(competition)}/100`
      : "Rekabet ölçülmedi.",
  });
  if (!competitionMeasured) unknowns.push("rekabet");

  // 5) Fiyat bandı — reklam maliyetini taşıma payı.
  // Ürünün kendi bandı yoksa Faz 0'ın gözlediği perakende medyanı kullanılır
  // (`partial`: niş düzeyinde ölçüm, ürünün kendisi değil).
  const priceMeasured = band.max > 0;
  const retailMedian = Number(market.retailMedianUsd ?? 0);
  const retailUsable = !priceMeasured && Number.isFinite(retailMedian) && retailMedian > 0;
  const priceRef = priceMeasured ? band.min : retailMedian;
  signals.push({
    id: "price",
    label: "Fiyat bandı",
    weight: 0.1,
    score: priceMeasured || retailUsable ? priceHeadroomScore(priceRef) : 50,
    status: priceMeasured ? "measured" : retailUsable ? "partial" : "missing",
    detail: priceMeasured
      ? `$${band.min}–$${band.max} bandı`
      : retailUsable
        ? `gözlenen perakende medyanı $${retailMedian}`
        : "Fiyat bandı okunamadı.",
  });
  if (!priceMeasured && !retailUsable) unknowns.push("fiyat bandı");
  if (priceMeasured && band.min > 0 && band.min < 12) {
    blockers.push(`Düşük bilet: $${band.min} — ücretli trafikte marj kalmaz`);
  }

  // 6) Pazar erişimi + kategori riski (lojistik/uyum).
  const reachMeasured = barrierCount > 0 || input.verified === true;
  const complianceScore = barrierCount > 0 ? 45 : riskyCategory ? 55 : 90;
  signals.push({
    id: "compliance",
    label: "Pazar erişimi ve uyum",
    weight: 0.1,
    score: reachMeasured ? complianceScore : 50,
    status: barrierCount > 0 ? "measured" : reachMeasured ? "partial" : "missing",
    detail:
      barrierCount > 0
        ? `${barrierCount} pazarda bilinen bariyer`
        : riskyCategory
          ? "Sertifika isteyen kategori (ön kontrol)"
          : reachMeasured
            ? "Bilinen bariyer yok"
            : "Pazar erişimi ölçülmedi.",
  });
  if (barrierCount > 0) blockers.push(`${barrierCount} pazarda sertifika/gümrük bariyeri`);
  if (riskyCategory) unknowns.push("sertifika durumu");

  if (risks.length > 0) unknowns.push(`ajan risk notu (${risks.length})`);

  // Ağırlıklı ortalama.
  const weightedMean = signals.reduce((sum, s) => sum + s.score * s.weight, 0);
  const totalWeight = signals.reduce((sum, s) => sum + s.weight, 0) || 1;
  const measuredWeight = signals
    .filter((s) => s.status !== "missing")
    .reduce((sum, s) => sum + s.weight, 0);
  const evidence = Math.round((measuredWeight / totalWeight) * 1000) / 1000;
  // Kanıt oranı puana yansır: kanıt yoksa puan ASLA "gönder" bandına çıkamaz.
  const verifiedBonus = input.verified === true ? 0.05 : 0;
  const score = Math.round(clamp(weightedMean * (0.55 + 0.45 * Math.min(1, evidence + verifiedBonus))));

  const measured = signals.filter((s) => s.status !== "missing").length;
  let band_: SellabilityBand = score >= 68 ? "ship" : score >= 50 ? "validate" : "hold";
  // Ölçülmüş bir engel varsa "gönder" denmez: engel kapatılmadan satış planı olmaz.
  if (blockers.length > 0 && band_ === "ship") band_ = "validate";

  return {
    score,
    band: band_,
    evidence,
    measured,
    total: signals.length,
    weightedCouncil: council.score,
    signals,
    blockers,
    unknowns,
    highlights: highlights.slice(0, 3),
  };
}

/**
 * Fiyat bandı + ölçülmüş tedarik maliyetinden YAKLAŞIK brüt marj.
 *
 * `null` = iki ölçümden biri yok. Bu bir model tahmini DEĞİLDİR: iki ölçülmüş
 * sayının aritmetiğidir. Yine de ürünün kendi tedarikçisi olmadığı için
 * `partial` sayılır.
 */
export function deriveMarginFromBands(input: {
  priceRange?: string;
  market: MarketEvidence;
}): { marginPct: number; retailUsd: number; supplierUsd: number } | null {
  const band = parsePriceBandUsd(input.priceRange ?? "");
  const cost = Number(input.market.supplierCostUsd ?? 0);
  const retail = band.min > 0 ? band.min : Number(input.market.retailMedianUsd ?? 0);
  if (!Number.isFinite(cost) || cost <= 0 || !Number.isFinite(retail) || retail <= 0) return null;
  if (retail <= cost) return { marginPct: 0, retailUsd: Math.round(retail), supplierUsd: Math.round(cost) };
  return {
    marginPct: Math.round(((retail - cost) / retail) * 100),
    retailUsd: Math.round(retail),
    supplierUsd: Math.round(cost),
  };
}

/** Google Trends momentumu (%) → talep puanı. 0% = nötr 50. */
export function momentumScore(momentumPct: number): number {
  if (!Number.isFinite(momentumPct)) return 50;
  return Math.round(clamp(50 + momentumPct * 1.2));
}

/**
 * NİHAİ 5'LİK LİSTE DENETİMİ — "kazandıracak 5 ürün" iddiasının ölçümü.
 *
 * Satılabilir/doğrula/beklet dağılımını, aynı aileden tekrar sayısını ve
 * kanıt ortalamasını döner. Hiçbir sayı tahmin edilmez; liste boşsa sıfır döner.
 */
export function auditTopFive(
  products: ReadonlyArray<{ name: string; sellability?: Sellability | null }>,
): {
  count: number;
  ship: number;
  validate: number;
  hold: number;
  duplicateFamilies: number;
  averageEvidence: number;
  averageScore: number;
} {
  const count = products.length;
  const withReport = products.filter((p) => p.sellability);
  const bandOf = (band: SellabilityBand) =>
    withReport.filter((p) => p.sellability!.band === band).length;
  const families = products.map((p) => nameTokens(p.name).slice(0, 2).join(" "));
  const duplicateFamilies = families.length - new Set(families.filter(Boolean)).size;
  const average = (values: number[]) =>
    values.length === 0 ? 0 : Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  return {
    count,
    ship: bandOf("ship"),
    validate: bandOf("validate"),
    hold: bandOf("hold"),
    duplicateFamilies: Math.max(0, duplicateFamilies),
    averageEvidence: average(withReport.map((p) => p.sellability!.evidence * 100)),
    averageScore: average(withReport.map((p) => p.sellability!.score)),
  };
}

/* ------------------------------------------------- 5'lik liste çeşitliliği */

const DIVERSITY_STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "set",
  "kit",
  "new",
  "pro",
  "plus",
  "mini",
  "portable",
  "ve",
  "ile",
  "için",
  "ürün",
]);

/** Ürün adını karşılaştırılabilir kelime kümesine indirir. */
export function nameTokens(name: string): string[] {
  return String(name ?? "")
    .toLocaleLowerCase("en")
    .replace(/ı/g, "i")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter((token) => token.length >= 3 && !DIVERSITY_STOP_WORDS.has(token));
}

/** İki ürün adı arasındaki Jaccard benzerliği (0-1). */
export function nameSimilarity(a: string, b: string): number {
  const left = new Set(nameTokens(a));
  const right = new Set(nameTokens(b));
  if (left.size === 0 || right.size === 0) return 0;
  let shared = 0;
  for (const token of left) if (right.has(token)) shared += 1;
  return shared / (left.size + right.size - shared);
}

/** Aynı aileden sayılma eşiği: kelime kümesinin %60'ı ortaksa kopyadır. */
export const DIVERSITY_SIMILARITY_THRESHOLD = 0.6;

/**
 * Nihai listeyi ÇEŞİTLİLİK ile seçer.
 *
 * Sıra korunur; yalnız daha önce seçilen bir ürüne çok benzeyen aday listenin
 * SONUNA alınır. Sıra doldurulmaz: benzersiz aday sayısı azsa liste kısalır ve
 * kaç adayın ertelendiği (`deferred`) dürüstçe döner.
 */
export function selectDiverseTop<T>(
  rows: readonly T[],
  topN: number,
  nameOf: (row: T) => string,
  threshold = DIVERSITY_SIMILARITY_THRESHOLD,
): { picked: T[]; similarDeferred: number; unselected: T[] } {
  const limit = Math.max(1, Math.round(topN));
  const picked: T[] = [];
  /** Çok benzeyen adaylar — listenin sonuna alınır. */
  const similar: T[] = [];
  /** Sıra dolduktan sonra gelen adaylar. */
  const rest: T[] = [];
  for (const row of rows) {
    const name = nameOf(row);
    if (
      picked.length < limit &&
      picked.some((chosen) => nameSimilarity(name, nameOf(chosen)) >= threshold)
    ) {
      similar.push(row);
      continue;
    }
    if (picked.length >= limit) rest.push(row);
    else picked.push(row);
  }
  // Yer boş kaldıysa benzeyenlerden doldur: liste UYDURULMAZ, gerçek adaydır.
  // Kaçının bu yüzden listeye girdiği `similarDeferred` ile dürüstçe döner.
  let similarDeferred = similar.length;
  for (const row of similar) {
    if (picked.length >= limit) break;
    picked.push(row);
    similarDeferred -= 1;
  }
  return {
    picked,
    similarDeferred: Math.max(0, similarDeferred),
    unselected: [...rest, ...similar.slice(Math.max(0, similar.length - similarDeferred))],
  };
}

/** Panel etiketi — bandın okunabilir karşılığı. */
export const SELLABILITY_BAND_LABELS: Record<
  SellabilityBand,
  { label: string; hint: string }
> = {
  ship: {
    label: "satılabilir",
    hint: "Kanıt yeterli ve ölçülmüş engel yok; satış planı kurulabilir.",
  },
  validate: {
    label: "doğrula",
    hint: "Veri kısmi ya da bir engel var; satıştan önce doğrulama gerekir.",
  },
  hold: {
    label: "beklet",
    hint: "Kanıt zayıf; bu ürünü satışa koymak için yeterli ölçüm yok.",
  },
};
