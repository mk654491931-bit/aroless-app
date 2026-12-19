/**
 * KURAL TABLOLARI — finans, gümrük ve uyum araçlarının yerel referans katmanı.
 *
 * NEDEN VAR: AI'dan "ABD'de ithalat KDV'si kaç?" diye sormak yerine bu bilgi
 * tarihli bir tablodan gelir; model yalnız yorum ve aksiyon ekler. Tablo
 * değerleri resmi kaynağın özetidir ve her satırda doğrulama bağlantısı vardır.
 * Oranlar değişebilir; bu yüzden `RULE_TABLE_DATE` açıkça taşınır ve prompt'a
 * "yerel kural tablosu, resmi kaynaktan doğrula" etiketiyle girer.
 */
import type { ToolId } from "./tools-prompts.server";

export const RULE_TABLE_DATE = "2026-12-01";

export type MarketRule = {
  id: string;
  label: string;
  matches: string[];
  /** İthalat KDV/VAT oranı özeti. */
  importVat: string;
  /** Gümrük vergisi yaklaşımı. */
  dutyNote: string;
  /** Ürüne göre zorunlu olabilecek belgeler. */
  certificates: string[];
  notes: string;
  officialUrl: string;
};

export const MARKET_RULES: readonly MarketRule[] = [
  {
    id: "us",
    label: "ABD",
    matches: ["us", "usa", "united states", "amerika", "amazon us", "tiktok us", "walmart"],
    importVat: "Federal KDV yok; eyalet satış vergisi (sales tax) %0-10 aralığında değişir",
    dutyNote: "HTS koduna göre genel vergi; Çin menşeli ürünlerde 301 ek vergisi ve anti-damping riski ayrıca kontrol edilir",
    certificates: ["FCC (elektronik)", "CPC (12 yaş altı çocuk ürünü)", "FDA (gıda/temas/kozmetik)", "UL/ETL (elektrikli)"],
    notes: "Satış vergisi nexus eşiğini geçince ayrı beyan gerekir; ithalatçı kaydı ve gümrük müşaviri doğrulaması önerilir.",
    officialUrl: "https://hts.usitc.gov/",
  },
  {
    id: "eu",
    label: "AB",
    matches: ["eu", "ab", "de", "fr", "it", "es", "nl", "germany", "france", "amazon eu", "amazon.de"],
    importVat: "Ülkeye göre ithalat KDV'si %17-27 (ör. Almanya %19)",
    dutyNote: "TARIC/GTİP koduna göre gümrük vergisi; 150 € altı gönderilerde IOSS kuralı geçerli",
    certificates: ["CE + DoC", "GPSR + AB sorumlusu", "REACH/RoHS", "WEEE", "EPR/packaging"],
    notes: "GPSR sorumlu kişi bilgisi etikette ve ilanda zorunludur; ülke bazlı KDV oranı ayrıca doğrulanır.",
    officialUrl: "https://taxation-customs.ec.europa.eu/",
  },
  {
    id: "uk",
    label: "Birleşik Krallık",
    matches: ["uk", "gb", "britain", "england", "amazon uk", "amazon.co.uk"],
    importVat: "İthalat KDV'si standart oran %20 (indirimli oranlar ürüne göre)",
    dutyNote: "UK Global Tariff koduna göre gümrük vergisi; 135 £ altı gönderilerde satıcı KDV'si",
    certificates: ["UKCA", "GPSR benzeri güvenlik beyanı", "WEEE", "Plastics Packaging Tax (eşik üstü)"],
    notes: "CE belgeleri UKCA'ya geçişte kabul edilebilir; ürün grubuna göre geçerlilik süresi doğrulanır.",
    officialUrl: "https://www.gov.uk/trade-tariff",
  },
  {
    id: "tr",
    label: "Türkiye",
    matches: ["tr", "turkiye", "türkiye", "trendyol", "hepsiburada", "n11"],
    importVat: "İthalatta KDV ürün grubuna göre %1/%10/%20",
    dutyNote: "GTİP koduna göre gümrük vergisi; AB menşeli ürünlerde indirimli oranlar",
    certificates: ["TSE/CE uygunluk", "Kozmetik bildirimi", "Gıda takviyesi izni (Tarım Bakanlığı)", "Pil/elektronik atık beyanı"],
    notes: "Pazaryeri komisyonu ve stopaj kesintisi ürün grubuna göre değişir; GTİP için müşavir onayı alın.",
    officialUrl: "https://www.ticaret.gov.tr/gumruk-islemleri",
  },
];

export function marketRule(countryOrChannel?: string): MarketRule | null {
  const raw = (countryOrChannel ?? "").trim().toLocaleLowerCase("tr-TR");
  if (!raw) return null;
  const exact = MARKET_RULES.find((rule) => rule.matches.includes(raw));
  if (exact) return exact;
  return (
    MARKET_RULES.find((rule) =>
      rule.matches.some((token) => token.length >= 2 && raw.includes(token)),
    ) ?? null
  );
}

export type FreightLane = {
  id: string;
  label: string;
  matches: string[];
  seaPerKgUsd: [number, number];
  airPerKgUsd: [number, number];
  days: [number, number];
  note: string;
};

export const FREIGHT_LANES: readonly FreightLane[] = [
  {
    id: "cn-us",
    label: "Çin → ABD",
    matches: ["cn → us", "cn->us", "cn -> us", "cn to us", "china to us", "çin abd"],
    seaPerKgUsd: [0.8, 1.6],
    airPerKgUsd: [4.5, 8.5],
    days: [25, 45],
    note: "Deniz LCL/FCL karışık ortalama; hava kargo 5-10 gün. Liman/terminal ve iç nakliye hariçtir.",
  },
  {
    id: "cn-eu",
    label: "Çin → AB",
    matches: ["cn → eu", "cn->eu", "cn -> eu", "cn to eu", "china to eu", "çin ab"],
    seaPerKgUsd: [0.9, 1.8],
    airPerKgUsd: [4.8, 9.0],
    days: [28, 50],
    note: "AB liman girişi; gümrük müşavirliği ve karayolu iç taşıma ayrı eklenir.",
  },
  {
    id: "cn-uk",
    label: "Çin → Birleşik Krallık",
    matches: ["cn → uk", "cn->uk", "cn -> uk", "cn to uk", "china to uk"],
    seaPerKgUsd: [0.9, 1.8],
    airPerKgUsd: [4.8, 9.0],
    days: [28, 50],
    note: "UK Global Tariff girişi; liman sonrası iç dağıtım ayrıdır.",
  },
  {
    id: "cn-tr",
    label: "Çin → Türkiye",
    matches: ["cn → tr", "cn->tr", "cn -> tr", "cn to tr", "china to tr", "çin türkiye"],
    seaPerKgUsd: [0.7, 1.4],
    airPerKgUsd: [4.0, 7.5],
    days: [22, 40],
    note: "İstanbul/Avrupa liman girişi; gümrük vergisi ve KDV ayrıca eklenir.",
  },
];

export function freightLane(route?: string): FreightLane | null {
  const raw = (route ?? "").trim().toLocaleLowerCase("tr-TR");
  if (!raw) return null;
  return FREIGHT_LANES.find((lane) => lane.matches.some((token) => raw.includes(token))) ?? null;
}

/** Landed cost formundaki rota için kısa insan-okur özet. */
export function freightLaneHint(route?: string): string | null {
  const lane = freightLane(route);
  if (!lane) return null;
  return `${lane.label} · Deniz $${lane.seaPerKgUsd[0]}-$${lane.seaPerKgUsd[1]}/kg · Hava $${lane.airPerKgUsd[0]}-$${lane.airPerKgUsd[1]}/kg · ${lane.days[0]}-${lane.days[1]} gün (model)`;
}

export type RuleContext = { text: string; sources: { label: string; url?: string; fetchedAt?: string }[] };

const RULE_TOOLS = new Set<ToolId>([
  "hs-classifier",
  "compliance-check",
  "landed-cost",
  "reverse-cost",
  "price-strategy",
  "arbitrage-matrix",
]);

/**
 * AI prompt'una girecek yerel kural bloğu. İlgili araç değilse `null`; hiçbir
 * zaman fırlatmaz.
 */
export function buildRuleTableContext(
  tool: ToolId,
  input: Record<string, string>,
): RuleContext | null {
  if (!RULE_TOOLS.has(tool)) return null;
  const destination =
    input["destination"] || input["country"] || input["route"] || input["channel"] || "";
  const rule = marketRule(destination);
  const lane = tool === "landed-cost" ? freightLane(input["route"]) : null;
  if (!rule && !lane) return null;

  const lines: string[] = [];
  const sources: RuleContext["sources"] = [];
  if (rule) {
    lines.push(
      `PAZAR KURAL TABLOSU — ${rule.label} (yerel referans, sürüm ${RULE_TABLE_DATE}; model özeti, resmi kaynaktan doğrula):`,
      `- İthalat KDV/VAT: ${rule.importVat}`,
      `- Gümrük vergisi: ${rule.dutyNote}`,
      `- Olası zorunlu belgeler: ${rule.certificates.join(", ")}`,
      `- Not: ${rule.notes}`,
    );
    sources.push({
      label: `Kural tablosu (yerel) · ${rule.label}`,
      url: rule.officialUrl,
      fetchedAt: RULE_TABLE_DATE,
    });
  }
  if (lane) {
    lines.push(
      `NAVLUN HATTI TABLOSU — ${lane.label} (yerel model, sürüm ${RULE_TABLE_DATE}):`,
      `- Deniz: $${lane.seaPerKgUsd[0]}-$${lane.seaPerKgUsd[1]}/kg · Hava: $${lane.airPerKgUsd[0]}-$${lane.airPerKgUsd[1]}/kg · Süre: ${lane.days[0]}-${lane.days[1]} gün`,
      `- Not: ${lane.note}`,
    );
    sources.push({
      label: `Navlun hattı tablosu (yerel) · ${lane.label}`,
      fetchedAt: RULE_TABLE_DATE,
    });
  }

  return {
    text: `${lines.join("\n")}\nBu tabloyu güncel varsayım kaynağı olarak kullan; oranı resmi sayfadan doğrulanması gereken kalem olarak varsayımlarda belirt.`,
    sources,
  };
}
