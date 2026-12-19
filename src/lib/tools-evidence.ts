/**
 * KANIT KATMANI — her AI aracı çıktısını kaynak, tarih, varsayım ve güvenle
 * birlikte teslim etmek için tek sözleşme.
 *
 * NEDEN VAR: Araç çıktıları karar için kullanılıyor; çıplak bir "skor 78" ya da
 * kaynaksız bir dolar rakamı kullanıcıyı yanlış karara götürür. Sunucu bu
 * katmanı çalıştırarak:
 *   1. canlı kaynak varsa tarihini ve sayısını kayda geçirir,
 *   2. hiç canlı kaynak yoksa "model tahmini" olduğunu açıkça yazar,
 *   3. varsayım listesi boş kalmışsa doğrulama notu ekler,
 *   4. güven puanını 0-100 aralığına sabitler (yoksa skordan türetir).
 *
 * Bu dosya React'ten ve sunucuya özel modüllerden bağımsızdır; hem araç
 * sunucusu, hem arayüz, hem rapor üretici aynı özeti okur.
 */

export type EvidenceSource = {
  label: string;
  url?: string;
  fetchedAt?: string;
};

export type EvidenceInput = {
  sources?: EvidenceSource[];
  assumptions?: string[];
  confidence?: number;
  score?: number;
  asOf?: string;
  ranAt?: string;
};

export type EvidenceSummary = {
  level: "live" | "model";
  sourceCount: number;
  /** Verinin/çıktının ait olduğu tarih (YYYY-MM-DD). */
  asOf: string;
  confidence: number | null;
  /** Arayüzde tek satırda gösterilecek kısa etiket. */
  label: string;
  assumptions: string[];
};

function isoDate(value?: string): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString().slice(0, 10);
}

/** Canlı kaynakların en yeni alınma tarihi (YYYY-MM-DD). */
export function latestSourceDate(sources?: readonly EvidenceSource[]): string | undefined {
  let latest: string | undefined;
  for (const source of sources ?? []) {
    const day = isoDate(source.fetchedAt);
    if (day && (!latest || day > latest)) latest = day;
  }
  return latest;
}

function cleanList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) =>
      String(item ?? "")
        .trim()
        .slice(0, 500),
    )
    .filter(Boolean)
    .slice(0, limit);
}

function clampConfidence(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/** Model çıktısı güven vermediyse skordan dürüst bir aralık türetir. */
export function inferConfidence(score?: number, sourceCount = 0): number {
  const base =
    Number.isFinite(score) && (score ?? 0) > 0
      ? Math.round(35 + Math.min(100, Number(score)) * 0.5)
      : 50;
  const withEvidence = sourceCount > 0 ? base + 5 : base;
  return Math.max(20, Math.min(95, withEvidence));
}

/** Yerel kural/navlun tablosu kaynağı canlı ağ verisi sayılmaz. */
export function isReferenceSource(source: EvidenceSource): boolean {
  return /^(Kural tablosu|Navlun hattı tablosu)/i.test(String(source.label ?? ""));
}

export function evidenceSummary(input: EvidenceInput): EvidenceSummary {
  const sources = Array.isArray(input.sources) ? input.sources : [];
  const liveCount = sources.filter((source) => !isReferenceSource(source)).length;
  const referenceCount = sources.length - liveCount;
  const asOf =
    isoDate(input.asOf) ??
    latestSourceDate(sources) ??
    isoDate(input.ranAt) ??
    new Date().toISOString().slice(0, 10);
  const level: EvidenceSummary["level"] = liveCount > 0 ? "live" : "model";
  const confidence = clampConfidence(input.confidence);
  const label =
    liveCount > 0
      ? `${liveCount} canlı kaynak${referenceCount > 0 ? ` · ${referenceCount} kural tablosu` : ""} · ${asOf}`
      : referenceCount > 0
        ? `Canlı ağ verisi yok · ${referenceCount} kural tablosu · model tahmini · ${asOf}`
        : `Canlı kaynak yok · model tahmini · ${asOf}`;
  return {
    level,
    sourceCount: sources.length,
    asOf,
    confidence,
    label,
    assumptions: cleanList(input.assumptions, 8),
  };
}

/**
 * Araç sonucunu kanıt sözleşmesine tamamlar. Mevcut alanları bozmaz; yalnız
 * eksik olan varsayım/güven/tarih alanlarını doldurur. Birden fazla çağrıda
 * aynı sonucu üretir (idempotent).
 */
export function ensureEvidence<T extends EvidenceInput>(
  result: T,
  options: { ranAt?: string } = {},
): Omit<T, "sources" | "assumptions" | "confidence" | "asOf"> & {
  sources: EvidenceSource[];
  assumptions: string[];
  confidence: number;
  asOf: string;
} {
  const existingSources = Array.isArray(result.sources) ? result.sources : [];
  const sources = existingSources
    .filter((s) => s && typeof s === "object" && String(s.label ?? "").trim())
    .map((s) => ({
      label: String(s.label).trim().slice(0, 160),
      ...(s.url ? { url: String(s.url).slice(0, 500) } : {}),
      ...(s.fetchedAt ? { fetchedAt: String(s.fetchedAt).slice(0, 80) } : {}),
    }));
  const asOf =
    isoDate(result.asOf) ??
    latestSourceDate(sources) ??
    isoDate(options.ranAt) ??
    new Date().toISOString().slice(0, 10);

  const assumptions = cleanList(result.assumptions, 8);
  if (assumptions.length === 0) {
    assumptions.push("Girdiler kullanıcı tarafından sağlandı; dış kaynak doğrulaması yapılmadı.");
    assumptions.push(
      "Sayılar model tahminidir; sipariş veya fiyat kararından önce resmi kaynaktan doğrulanmalıdır.",
    );
  } else if (
    sources.length > 0 &&
    !assumptions.some((item) => /kaynak|tarih|doğrula|güncel/i.test(item))
  ) {
    assumptions.push(
      `Canlı kaynak verisi ${asOf} tarihlidir; kur, vergi ve komisyon oranları değişebilir.`,
    );
  }

  const confidence =
    clampConfidence(result.confidence) ??
    inferConfidence(Number(result.score), sources.length);

  return {
    ...result,
    sources,
    assumptions: assumptions.slice(0, 8),
    confidence,
    asOf,
  };
}
