import { z } from "zod";
import {
  DEEP_CHAIN,
  executeAgentWithFallback,
  parseAgentJson,
  type AgentRunLog,
} from "./ai-router.server";
import { withDeadline } from "./ai.server";
import { createAgentBus } from "./agent-bus.server";
import { combineJointScores } from "./consensus-types";
import { collectSignals, signalsBlock } from "./data-pipeline.server";
import { buildLiveEvidenceBlock } from "./market-verify.server";
import {
  COUNCIL_AGENTS,
  emitDebugLog,
  makeDebugLog,
  runStrictCouncilChain,
  type CouncilDebugLog,
} from "./council-chain.server";
import { normalizeProductIdentity } from "./product-identity";
import { SellabilitySchema } from "./velora-sellability";

export const PipelineInputSchema = z.object({
  userQuery: z.string().trim().min(2).max(2000),
  country: z.string().trim().max(60).optional(),
  platform: z.string().trim().max(60).optional(),
  language: z.string().max(10).default("tr"),
});
export type PipelineInput = z.infer<typeof PipelineInputSchema>;

export const ProductSchema = z.object({
  name: z.string(),
  category: z.string().default(""),
  priceRange: z.string().default(""),
  estimatedMarginPct: z.number().default(0),
  demandScore: z.number().min(0).max(100).default(0),
  competitionScore: z.number().min(0).max(100).default(0),
  sentiment: z.string().default(""),
  whyNow: z.string().default(""),
  risks: z.array(z.string()).default([]),
  councilScore: z.number().min(0).max(100).default(50),
  councilDecision: z.string().default("NEUTRAL"),
  /** Açıklanabilir Velora kazanan puanı (talep + marj + rekabet + ortak karar + kanıt). */
  winnerScore: z.number().min(0).max(100).default(0),
  /** 1 = bu nişteki en iyi aday. */
  rank: z.number().int().min(1).default(1),
  /** Adayın kaynağı: modelin adlandırdığı gerçek ürün, kazınmış trend adı ya da genel yedek. */
  source: z.enum(["ai", "trend-radar", "fallback"]).default("ai"),
  /** Adayın koşu içindeki sabit kimliği (`C1`…). Ajan oyları bu kimlikle eşleşir. */
  candidateId: z.string().optional(),
  /**
   * İki bağımsız hattı AYNI ürün üzerinde buluşturan normalize kimlik
   * (`normalizeProductIdentity`). Kesişim bu anahtarla hesaplanır.
   */
  identity: z.string().optional(),
  /**
   * Analiz hattının BU ÜRÜN için verdiği puan (konsey/aJan girdisi olmadan).
   * Run geneli parmak izi DEĞİLDİR; her ürün kendi kanıtıyla puanlanır.
   */
  analysisScore: z.number().min(0).max(100).optional(),
  /** Bu ürünü puanlayan ajan sayısı (0-14). */
  councilVotes: z.number().int().min(0).optional(),
  /** Bu ürünü puanlayan ajan oranı (0-1). */
  councilCoverage: z.number().min(0).max(1).optional(),
  /** Ajanların bu ürün için verdiği gerekçeler (kanıt referansları). */
  agentEvidence: z.array(z.string()).optional(),
  /**
   * Dürüst doğrulama durumu: canlı piyasa kanıtı VAR ve ürünü en az yarısı
   * puanladıysa `verified`, kanıt yoksa `unverified`, ajan oyu yetersizse `unknown`.
   */
  verification: z.enum(["verified", "unverified", "unknown"]).optional(),
  /**
   * SATILABİLİRLİK RAPORU — "bu ürün gerçekten satılır mı?".
   *
   * 14 ajanın rol ağırlıklı ortalaması, ölçülmüş marj/talep/rekabet/fiyat/
   * uyum sinyalleri ve ölçülmüş engellerin (blokör) özeti. Ölçülmemiş alan
   * `unknowns` içinde açıkça listelenir; puan kanıt oranıyla kısılır. Eski
   * kayıtlar bu alanı taşımaz (`optional`), kart o zaman rozeti göstermez.
   */
  sellability: SellabilitySchema.optional(),
  /** Ajan oylarının YAYILIMI (standart sapma): konsey ne kadar hemfikir? */
  councilSpread: z.number().min(0).optional(),
  /** Bu ürüne verilen EN DÜŞÜK / EN YÜKSEK ajan puanı. */
  councilMin: z.number().min(0).max(100).optional(),
  councilMax: z.number().min(0).max(100).optional(),
  /** Yayılımdan türeyen katılım etiketi (panelde rozet). */
  councilAlignment: z.enum(["unanimous", "strong", "split", "contested", "none"]).optional(),
  /**
   * 14 ajan ortalamasına uygulanan GÜVEN çarpanı (katılım × uzlaşma, 0-1).
   * Az ajanın oyu ya da bölünmüş bir konsey bu çarpanı düşürür; panelde
   * "ortalama 74 ama yalnız 4 ajan oyladı" ayrımı görünür kılınır.
   */
  councilConfidence: z.number().min(0).max(1).optional(),
  /**
   * Bu ürünün kanal bazında pazar erişimi (hangi ülkede satılabilir / bariyerli).
   * Kural tabanlıdır; vergi-gümrük hesabı YAPILMAZ.
   */
  marketReach: z
    .object({
      country: z.string(),
      openMarkets: z.number().int().min(0),
      entries: z.array(
        z.object({
          country: z.string(),
          fit: z.enum(["native", "cross-border", "unavailable"]),
          barrier: z.string().nullable(),
          verdict: z.enum(["open", "cross-border", "barrier", "unavailable"]),
        }),
      ),
    })
    .optional(),
  /**
   * Geçmiş performans (sonuç geri besleme): bu ürün KAÇ KOŞUDA kaç kez çıktı,
   * ortalama puanı ve en son ne zaman görüldü. Satış ölçümü DEĞİLDİR —
   * bağımsız koşuların birbirini doğrulamasıdır.
   */
  trackRecord: z
    .object({
      title: z.string(),
      appearances: z.number().int().min(0),
      avgScore: z.number().min(0).max(100),
      bestRank: z.number().int().min(1),
      lastSeenDay: z.string(),
      daysSinceSeen: z.number().int().min(0),
    })
    .optional(),
});
export type Product = z.infer<typeof ProductSchema>;

/**
 * ÜRÜN KİMLİĞİ — iki bağımsız hattı aynı ürün üzerinde buluşturur.
 *
 * Analiz hattı ürünü "Mini Ice Maker XR-500", ajan fazı "mini ice maker xr 500"
 * yazdığında ikisi FARKLI ürün sayılırsa kesişim sahte biçimde boş kalır. Bu
 * yüzden karşılaştırma ham ad üzerinden değil, normalize edilmiş kimlik üzerinden
 * yapılır. Saf ve deterministiktir.
 *
 * Tanım `product-identity.ts`te yaşar; kazanan hattı ve koşular arası geçmiş
 * performans eşleştirmesi aynı fonksiyonu paylaşır. Buradan yeniden dışa
 * aktarılır: mevcut import yolları bozulmaz.
 */
export { normalizeProductIdentity } from "./product-identity";

export const PipelineOutputSchema = z.object({
  topProducts: z.array(ProductSchema).max(5),
  executiveSummary: z.string(),
  metrics: z.object({
    totalLatencyMs: z.number(),
    agentCount: z.number(),
    succeeded: z.number(),
    failed: z.number(),
    providerHits: z.record(z.string(), z.number()),
    tierLatencyMs: z.record(z.string(), z.number()),
    logs: z.array(
      z.object({
        agent: z.string(),
        provider: z.string(),
        attempts: z.number(),
        latencyMs: z.number(),
        ok: z.boolean(),
        error: z.string().optional(),
      }),
    ),
    councilLogs: z.array(
      z.object({
        step: z.string(),
        input: z.string(),
        output: z.string(),
        item_count: z.number(),
        status: z.enum(["SUCCESS", "EMPTY", "FALLBACK_TRIGGERED"]),
      }),
    ),
    councilAverage: z.number().min(0).max(100),
    productFingerprint: z.number().min(0).max(100),
    finalScore: z.number().min(0).max(100),
    listed: z.boolean(),
    councilOutputs: z.string(),
    retrieverAttempts: z.number().int().min(0),
    /** Analiz hattı tarafı: retriever'ın kanıt/çeşitlilik parmak izi. */
    analysisScore: z.number().min(0).max(100),
    /** ORTAK KARAR: analiz hattı ⊕ 14'lü konsey (eşit ortaklık). */
    jointScore: z.number().min(0).max(100),
    jointSource: z.enum(["joint", "analysis", "council", "none"]),
    /** Hattın gerçekten kullandığı ORTAK kanıt (trend radarı + canlı piyasa). */
    evidence: z.object({
      live: z.boolean(),
      scrapedTrends: z.number().int().min(0),
      radar: z.array(z.string()),
      sources: z.array(
        z.object({
          name: z.string(),
          status: z.enum(["active", "error"]),
          items: z.number(),
        }),
      ),
    }),
  }),
});
export type PipelineOutput = z.infer<typeof PipelineOutputSchema>;

export type RetrieverCandidate = {
  name: string;
  /** "ai" = modelin adlandırdığı ürün, "trend-radar" = kazınmış trend adı. */
  source?: string;
  category?: string;
  priceRange?: string;
  estimatedMarginPct?: number;
  demandScore?: number;
  competitionScore?: number;
  sentiment?: string;
  whyNow?: string;
  risks?: string[];
  [key: string]: unknown;
};

/** Trend radarı kazımaları + canlı piyasa kanıtı için ayrılan süre (ms). */
export const VELORA_EVIDENCE_BUDGET_MS = 20_000;

export type VeloraEvidence = {
  /** Retriever'a ve 14 üyenin TAMAMINA giren ortak kanıt bloğu. */
  block: string;
  /** Trend radarı kazımalarından gelen tekil trend adları. */
  radar: string[];
  /** Hangi kaynak kaç satır verdi — dürüst raporlama. */
  sources: { name: string; status: "active" | "error"; items: number }[];
  /** Canlı piyasa kanıtı (Google Trends + tedarik fiyatı + ilanlar) geldi mi? */
  live: boolean;
};

export const EMPTY_VELORA_EVIDENCE: VeloraEvidence = {
  block: "",
  radar: [],
  sources: [],
  live: false,
};

/**
 * Velora hattının ORTAK kanıtı.
 *
 * Ürün bulucu ve 14'lü AI Konsey, trend radarının kazımalarını
 * (`data-pipeline.server.ts` → Google/Amazon/TikTok/Yandex/RSS/GitHub) ve canlı
 * piyasa kanıtını ortak veri olarak kullanıyor. Velora hattı daha önce YALNIZCA
 * AI'ya soruyordu; aynı soruya iki farklı gerçeklik üretiliyordu. Artık aynı
 * kazımalar çekiliyor ve retriever ile 14 üyenin HEPSİ aynı bloğu görüyor →
 * hat gerekirse scraping yapar ve konsey ile bulucu ORTAK karar verir.
 *
 * Her kaynak süre sınırlıdır: yavaş bir kaynak hattı bekletemez. Kanıt gelmezse
 * hat kanıtsız (ama dürüst) devam eder; hiçbir koşulda fırlatmaz.
 */
export async function collectVeloraEvidence(
  input: PipelineInput,
  budgetMs: number = VELORA_EVIDENCE_BUDGET_MS,
): Promise<VeloraEvidence> {
  const country = (input.country ?? "GLOBAL").toUpperCase();
  try {
    const [signalsOutcome, liveOutcome] = await Promise.allSettled([
      withDeadline(
        collectSignals(input.userQuery, country, input.platform ?? "General"),
        budgetMs,
        "velora:signals",
      ),
      withDeadline(buildLiveEvidenceBlock(input.userQuery, country), budgetMs, "velora:live"),
    ]);
    const signals = signalsOutcome.status === "fulfilled" ? signalsOutcome.value.data : null;
    const liveBlock = liveOutcome.status === "fulfilled" ? (liveOutcome.value ?? "") : "";
    const scrapedBlock = signals ? signalsBlock(signals) : "";
    return {
      block: [scrapedBlock, liveBlock].filter(Boolean).join("\n\n"),
      radar: signals?.radar ?? [],
      sources: signals?.sources ?? [],
      live: liveBlock.trim().length > 0,
    };
  } catch {
    // Kazıma hattı tamamen düşse bile Velora hattı çalışmaya devam eder.
    return EMPTY_VELORA_EVIDENCE;
  }
}

/**
 * Trend radarı kazımalarından gelen GERÇEK trend adlarını aday ürüne çevirir.
 *
 * AI retriever boş dönerse hat uydurma isim yerine kazınmış gerçek sinyali
 * kullanır (`"TikTok: mini ice maker"` → `mini ice maker`). Kaynak etiketi
 * adayın üzerinde kalır; kanıtın nereden geldiği kaybolmaz.
 */
export function scrapedCandidates(radar: string[]): RetrieverCandidate[] {
  const seen = new Set<string>();
  const out: RetrieverCandidate[] = [];
  for (const line of radar) {
    const raw = String(line ?? "").trim();
    if (!raw) continue;
    const [maybeSource, ...rest] = raw.split(":");
    const source = (rest.length ? (maybeSource ?? "").trim() : "") || "Trend Radar";
    const name = (rest.length ? rest.join(":") : raw).trim();
    if (name.length < 3) continue;
    const identity = name.toLocaleLowerCase("tr-TR");
    if (seen.has(identity)) continue;
    seen.add(identity);
    out.push({
      source: "trend-radar",
      name: name.slice(0, 180),
      category: "Trend radar (scraped)",
      priceRange: "",
      estimatedMarginPct: 0,
      // Kazıma adın GERÇEK olduğunu söyler, talebi ÖLÇMEZ: talep nötr kalır.
      demandScore: 50,
      competitionScore: 50,
      sentiment: `Kazınmış trend sinyali (${source}); manuel doğrulama gerekir.`,
      whyNow: `Trend radarı kazımasında canlı sinyal: ${raw.slice(0, 200)}`,
      risks: ["Canlı kazıma sinyali; tedarik/fiyat doğrulanmadı"],
    });
    if (out.length >= 12) break;
  }
  return out;
}

function normalizeRetrieverCandidates(raw: unknown, limit = 12): RetrieverCandidate[] {
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as { candidates?: unknown[] })
      : {};
  if (!Array.isArray(source.candidates)) return [];
  return source.candidates
    .flatMap((item): RetrieverCandidate[] => {
      if (!item || typeof item !== "object") return [];
      const value = item as Record<string, unknown>;
      const name = String(value.name ?? value.title ?? "").trim();
      if (!name) return [];
      return [
        {
          ...value,
          // Modelin adlandırdığı gerçek ürün: kaynak "ai".
          source: "ai",
          name: name.slice(0, 180),
          category: String(value.category ?? "").slice(0, 80),
          priceRange: String(value.priceRange ?? value.price_band_usd ?? "").slice(0, 80),
          estimatedMarginPct: Number.isFinite(Number(value.estimatedMarginPct))
            ? Number(value.estimatedMarginPct)
            : 0,
          demandScore: Number.isFinite(Number(value.demandScore)) ? Number(value.demandScore) : 50,
          competitionScore: Number.isFinite(Number(value.competitionScore))
            ? Number(value.competitionScore)
            : 50,
          sentiment: String(value.sentiment ?? "").slice(0, 240),
          whyNow: String(value.whyNow ?? value.why_now ?? "").slice(0, 400),
          risks: Array.isArray(value.risks) ? value.risks.slice(0, 5).map(String) : [],
        },
      ];
    })
    .slice(0, limit);
}

/**
 * Tek bir adayın açıklanabilir Velora kazanan puanı (0-100).
 *
 * "En iyi ürün" kararı uydurma değil, ÖLÇÜLEBİLİR bileşenlerden çıkar:
 *  - talep (modelin `demandScore`'u),
 *  - net marj (60%+ tam puan),
 *  - rekabetin TERSİ (düşük rekabet yüksek puan),
 *  - ORTAK KARAR puanı (analiz hattı ⊕ 14'lü konsey),
 *  - kanıt kalitesi (`whyNow` + risk sayısı + fiyat bandı),
 *  - kaynak (modelin adlandırdığı gerçek ürün > ham kazınmış trend adı).
 */
export function veloraProductScore(
  candidate: RetrieverCandidate,
  jointScore: number,
): { score: number; components: Record<string, number> } {
  const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
  const number = (value: unknown, fallback: number) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  };
  const demand = clamp(number(candidate.demandScore, 50));
  const margin = clamp((number(candidate.estimatedMarginPct, 0) / 60) * 100);
  const competition = clamp(100 - number(candidate.competitionScore, 50));
  const council = clamp(number(jointScore, 0));
  const risks = Array.isArray(candidate.risks) ? candidate.risks.length : 0;
  // Kanıt kalitesi: gerekçe + risk sayısı + fiyat bandı + kategori. Belirsiz/
  // dolgu adaylar ("için alternatif") burada düşük puan alır.
  const evidence = clamp(
    (String(candidate.whyNow ?? "").trim() ? 40 : 0) +
      (risks <= 2 ? 20 : 0) +
      (String(candidate.priceRange ?? "").trim() ? 25 : 0) +
      (String(candidate.category ?? "").trim() ? 15 : 0),
  );
  // Kaynak ağırlığı: modelin adlandırdığı gerçek ürün > ham kazınmış trend adı >
  // genel yedek. Böylece "en iyi ürün" sıralaması yedek metinle doldurulmaz.
  const source =
    candidate.source === "trend-radar" ? 40 : candidate.source === "fallback" ? 20 : 100;
  const components = { demand, margin, competition, council, evidence, source };
  const score = clamp(
    demand * 0.28 +
      margin * 0.22 +
      competition * 0.15 +
      council * 0.15 +
      evidence * 0.1 +
      source * 0.1,
  );
  return { score, components };
}

/**
 * ANALİZ HATTI PUANI — konsey girdisi OLMADAN, yalnızca ürünün kendi kanıtı.
 *
 * İki bağımsız hat karşılaştırılırken analiz tarafının `jointScore`u kullanılırsa
 * karşılaştırma döngüsel olur (konsey kendi kendini doğrular). Bu yüzden analiz
 * sıralaması `veloraProductScore(candidate, 0)` ile üretilir: talep, marj, rekabet,
 * kanıt kalitesi ve kaynak güvenilirliği — konsey ağırlığı sıfır.
 */
export function analysisOnlyScore(candidate: RetrieverCandidate): number {
  return veloraProductScore(candidate, 0).score;
}

/** Adayın kaynağı — ham kazınmış trend adları ve genel yedekler modelin ürünlerinden sonra sıralanır. */
function candidateSource(candidate: RetrieverCandidate): "ai" | "trend-radar" | "fallback" {
  if (candidate.source === "trend-radar") return "trend-radar";
  if (candidate.source === "fallback") return "fallback";
  return "ai";
}

function retrieverPrompt(
  input: PipelineInput,
  query: string,
  evidenceBlock = "",
  want = RETRIEVER_ROUND_SIZE,
): string {
  return `You are the Product Retriever for Aroless. Search broadly for real, specific, nameable products related to the query.

QUERY: ${query}
COUNTRY: ${input.country ?? "GLOBAL"}
PLATFORM: ${input.platform ?? "any"}
${
  evidenceBlock
    ? `\nSHARED LIVE EVIDENCE (trend radar scrapings + live market verification — the SAME data the finder's analysis pipeline and the 14-member council use). Treat it as ground truth and prefer products that appear here:\n${evidenceBlock.slice(0, 4_000)}\n`
    : "\nSHARED LIVE EVIDENCE: none available for this run.\n"
}
OUTPUT SIZE: return up to ${want} DISTINCT candidates. The council needs breadth, not five near-duplicates: cover different segments, price tiers, formats and use cases of this niche. Do not return the same product twice, and do not pad the list with minor wording variants of one product.
QUALITY BAR: return only REAL, specific, buyable products (e.g. "katlanabilir silikon su şişesi 750ml"), never vague categories ("ev gereçleri") or filler like "... için alternatif". No invented brand/model names and no unverifiable precision — give ranges. Each product needs a plausible price band, a concrete reason it is winning NOW tied to the shared evidence, and at least one real risk. Prefer products visible in the shared evidence. Returning fewer, stronger products beats inventing any. Never return markdown. Return ONLY JSON:
{"candidates":[{"name":string,"category":string,"priceRange":string,"estimatedMarginPct":number,"demandScore":number 0-100,"competitionScore":number 0-100,"sentiment":string,"whyNow":string,"risks":string[]}],"search_note":string}`;
}

/**
 * Bir tarama turunun ADAY BÜTÇESİ.
 *
 * Niş "tam taranmalı" olduğu için tek turda 3 ürün yetmez. 12, modelin hem
 * hızını hem de bir turda gerçekçi bulabildiği ürün sayısını ölçülmüş
 * dengeler. 14 ajan bu havuzun tamamını puanlayacak; dar havuz "en iyi 5"
 * dediğimiz hâlde ilk gelen 5'i seçmekten ibaret kalırdı.
 */
export const RETRIEVER_ROUND_SIZE = 12;

/** Turların toplam aday bütçesi — tavan, hedef değil. */
export const RETRIEVER_MAX_CANDIDATES = 60;

/**
 * Retriever'ın toplam duvar saati bütçesi (ms).
 *
 * ÖLÇÜM: Groq ücretsiz katmanı tek ürün-retriever çağrısını ~1.5-2.5 sn'de
 * tamamlıyor. 14 tur sıralı ≈ 25-35 sn, bu da Vercel Hobby fonksiyon
 * payını ve QStash adım penceresini zorlar. 18 saniye, 6-8 turu garanti
 * eder; kalan turlar süre dolunca atlanır ve o ana dek toplanan adaylar
 * kullanılır. KALİTE BÜTÇEDEN ÖNCE GELMEZ, ama süre bütçeden önce gelir:
 * tavan aşmak 429 üretir, 429 da tüm koşuyu düşürür.
 */
export const RETRIEVER_DEADLINE_MS = 18_000;

/**
 * Tarama sorgusu tavanı — bir koşuda denenebilecek AZAMİ tur sayısı.
 *
 * 18 saniyelik süre bütçesinde ~2 sn/tur ölçülüyle 8-9 tur garantidir.
 * Tavan 14'tür: süre dolmadan tüm çeşitlilik denenebilsin, ama kota israfi
 * olmasın. Türkçe nişlerde sorgular iki dala (Türkçe + İngilizce) paylaştığı
 * için bu sayı ikisini de kapsar.
 */
export const EXPANSION_QUERY_LIMIT = 14;

/**
 * Bir çağrının kota sınırına çarptığını (429/402) anlama yardımcısı.
 *
 * NEDEN: ücretsiz katmanlarda bir sağlayıcı tıktığında zincir içindeki her
 * sağlayıcıya sırayla uğramak dakikalarca sürebilir ve ücretsiz başka
 * sağlayıcı varken boşa yener. Bu yüzden turlar arasında kısa bir bekleme
 * konur ve "tüm zincirde kota" durumunda tarama erken sonlanır.
 */
export function isQuotaError(log: { ok: boolean; attempts: number } | undefined): boolean {
  if (!log) return false;
  // Birden çok deneme yapılıp da hiçbiri olmadıysa kota tükenmiş demektir.
  return !log.ok && log.attempts >= 3;
}

/**
 * Nişin dilini tahmin eder — Türkçe mi, İngilizce mi?
 *
 * NEDEN GEREKLİ: Faz 0'daki tüm bedava kaynaklar (Google News, Hacker News,
 * Reddit, Bing, Amazon) İNGİLİZCE ağırlıklıdır. "robot süpürge" gibi bir Türkçe
 * nişte İngilizce açı eklemek (*"robot süpürge premium"*) hiç sonuç üretmez.
 * Bu yüzden açı seti dile göre seçilir ve Türkçe nişe İngilizce karşılığı da
 * denenir — çünkü asıl satış verisi İngilizce kaynaklarda duruyor.
 */
function isTurkish(text: string): boolean {
  const turkish = text.match(/[çğıöşü]/gi)?.length ?? 0;
  return turkish > 0;
}

/** Sık kullanılan Türkçe niş terimlerinin İngilizce karşılığı (genişletme için). */
const TR_TO_EN: [RegExp, string][] = [
  [/süpürge/i, "vacuum cleaner"],
  [/robot/i, "robot"],
  [/telefon/i, "phone"],
  [/telefon kılıf|kılıf/i, "phone case"],
  [/kulaklık/i, "headphones"],
  [/laptop| dizüstü/i, "laptop"],
  [/saat/i, "watch"],
  [/ayakkabı/i, "shoes"],
  [/çanta/i, "bag"],
  [/televizyon/i, "tv"],
  [/yatak| yastık/i, "bedding"],
  [/mutfak/i, "kitchen"],
  [/dekorasyon/i, "home decor"],
  [/bahçe/i, "garden"],
  [/egzersiz| fitness/i, "fitness"],
  [/spor/i, "sports"],
  [/kedi| köpek| evcil/i, "pet"],
  [/oyuncak/i, "toys"],
  [/hediye/i, "gift"],
  [/takı/i, "jewelry"],
  [/saç| saç bakımı/i, "hair care"],
  [/cilt| kozmetik/i, "skincare"],
  [/çocuk| bebek/i, "baby"],
  [/oyun/i, "gaming"],
  [/ofis/i, "office"],
  [/seyahat/i, "travel"],
  [/balık| av/i, "fishing"],
  [/bisiklet/i, "cycling"],
  [/drone| drone/i, "drone"],
  [/kamera/i, "camera"],
  [/hoparlör/i, "speaker"],
  [/powerbank| şarj/i, "charger"],
  [/kablosuz| bluetooth/i, "wireless"],
];

/** Türkçe niş terimlerini İngilizceye çevirir; çeviri yoksa girdiyi döner. */
function toEnglishHint(niche: string): string {
  let out = niche;
  for (const [tr, en] of TR_TO_EN) out = out.replace(tr, en);
  return out.trim();
}

/**
 * Tarama turunu genişleten sorgular — nişin TAMAMINI taramak için.
 *
 * `relaxSearchQuery` yalnızca 3 varyant üretiyordu (tam ifade, ilk 3 kelime,
 * ilk kelime) ve `collected.length >= 3` koşulunda tur kesiliyordu. Yani
 * kullanıcı "robot vacuum" yazdığında sistem yalnızca 3 ürün görüyordu.
 * Burada her kelime, kelime çifti ve niş-genişletme sorguları üretilir; her
 * turda modele FARKLI bir açı verilir, yeni adaylar birikir.
 */
export function expansionQueries(query: string): string[] {
  const stopWords = new Set([
    "en",
    "iyi",
    "best",
    "ürün",
    "product",
    "ürünleri",
    "listesi",
    "list",
    "için",
    "ile",
    "veya",
    "or",
    "the",
    "a",
    "an",
    "for",
    "of",
    "with",
    "and",
    "bul",
    "find",
    "nasıl",
    "how",
    "en iyi",
    "kaç",
    "ne",
    "var",
  ]);
  const normalized = query.trim().replace(/\s+/g, " ").slice(0, 200);
  if (!normalized) return [];

  const words = normalized
    .split(/[\s,;|/]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !stopWords.has(w.toLocaleLowerCase("tr-TR")));

  const out: string[] = [normalized];
  const add = (value: string) => {
    const v = value.trim();
    if (v.length >= 2 && !out.includes(v)) out.push(v);
  };

  // 1) Geniş ifadeler (ilk 3, ilk 2, ilk kelime) — nişin alt türleri.
  add(words.slice(0, 3).join(" "));
  add(words.slice(0, 2).join(" "));
  for (const w of words.slice(0, 4)) add(w);

  // 2) AÇI DEĞİŞTİREN ekler: her turda model başka bir kesit arar.
  //    AÇI SETİ DİLE GÖRE SEÇİLİR — Türkçe nişe İngilizce ek ("kompakt")
  //    hiç sonuç üretmez. Buna karşılık Türkçe nişin İngilizce karşılığı da
  //    denenir, çünkü gerçek satış verisi İngilizce kaynaklarda duruyor.
  const TURKISH_ANGLES = [
    "en çok satan",
    "yeni çıkan",
    "profesyonel",
    "kompakt",
    "premium",
    "bütçe dostu",
    "çocuklar için",
    "evde kullanım",
    "seyahat için",
    "hediye",
    "spor",
    "ofis",
    "mutfak",
    "bahçe",
    "araç için",
  ];
  const ENGLISH_ANGLES = [
    "best selling",
    "new release",
    "professional",
    "compact",
    "premium",
    "budget",
    "for kids",
    "home use",
    "for travel",
    "gift",
    "sports",
    "office",
    "kitchen",
    "garden",
    "for car",
  ];
  const turkish = isTurkish(normalized);
  const angles = turkish ? TURKISH_ANGLES : ENGLISH_ANGLES;

  const base = words.slice(0, 2).join(" ");

  // 3) TÜRKÇE NİŞ → İNGİLİZCE KARŞILIK: bedava kaynaklar (Google News, HN,
  //    Reddit, Bing) İngilizce ağırlıklı olduğu için terim karşılığı bilinen
  //    nişlerde İngilizce tarama da yapılır. "robot süpürge" arayan kullanıcıya
  //    İngilizce pazar verisi (asıl satış verisi) böylece açılır.
  const englishBase = turkish ? toEnglishHint(base || normalized) : "";
  const hasEnglish = Boolean(englishBase) && englishBase.toLowerCase() !== base.toLowerCase();

  // Bütçe iki dala DENGELİ dağıtılır. Önceki hâlde 15 Türkçe açı tüm yeri
  // dolduruyor ve İngilizce karşılık hiç sorguya giremiyordu.
  if (base) {
    if (hasEnglish) {
      for (let i = 0; i < angles.length; i++) {
        add(`${base} ${angles[i]!}`);
        if (i < 6) add(`${englishBase} ${ENGLISH_ANGLES[i]!}`);
      }
    } else {
      for (const angle of angles) add(`${base} ${angle}`);
    }
  }
  if (hasEnglish) add(englishBase);

  return out.slice(0, EXPANSION_QUERY_LIMIT);
}

async function retrieveCandidates(
  input: PipelineInput,
  logs: AgentRunLog[],
  councilLogs: CouncilDebugLog[],
  evidence: VeloraEvidence,
): Promise<{ candidates: RetrieverCandidate[]; attempts: number }> {
  const queries = expansionQueries(input.userQuery);
  let attempts = 0;
  const collected: RetrieverCandidate[] = [];
  const seen = new Set<string>();

  // ZAMAN TAVANI — zorunludur. Vercel Hobby'nin fonksiyon payı sınırlıdır ve
  // 14 tur sıralı gidecekse ~28 sn sürebilir. Tarama "tüm niş" olmalı ama
  // tavanı da AŞMAMALIDIR: süre dolunca o an elimizde olan adayla devam eder.
  // Tur sayısı sabit olmadığı için burada gerçek ölçüm kullanılır.
  const deadlineAt = Date.now() + RETRIEVER_DEADLINE_MS;
  const controller = new AbortController();
  // 429 farkındalıklı duraklama: zincir boyunca tüm sağlayıcılar tıkıyorsa
  // (Gemini 15 RPM gibi) kalan turları yapmak boşuna çağrıdır.
  let quotaStrikes = 0;
  for (const query of queries) {
    // Bütçe veya süre dolduysa daha fazla tur YAPILMAZ (ücretsiz kota israfı).
    if (collected.length >= RETRIEVER_MAX_CANDIDATES) break;
    if (Date.now() >= deadlineAt) break;
    // Üst üste 2 tam-kota turu olduysa bu koşuda sağlayıcı yok demektir.
    if (quotaStrikes >= 2) break;
    attempts++;
    const remaining = RETRIEVER_MAX_CANDIDATES - collected.length;
    const result = await executeAgentWithFallback(
      `Product Retriever (${attempts})`,
      retrieverPrompt(input, query, evidence.block, Math.min(RETRIEVER_ROUND_SIZE, remaining)),
      DEEP_CHAIN,
      { temperature: 0.35, retries: 1, signal: controller.signal },
    );
    logs.push(result.log);
    if (isQuotaError(result.log)) quotaStrikes++;
    else if (result.log.ok) quotaStrikes = 0;
    const parsed = parseAgentJson<{ candidates?: unknown[] }>(result.text, {});
    const candidates = normalizeRetrieverCandidates(
      parsed,
      Math.min(RETRIEVER_ROUND_SIZE, remaining),
    );
    let added = 0;
    for (const candidate of candidates) {
      // Parmak izi yalnız küçük harfe indirgenerek değil, normalize de
      // edilerek karşılaştırılır: "Xiaomi Vacuum S11" ile "xiaomi  vacuum
      // s11" aynı üründür ve havuzu şişirmez.
      const identity = normalizeProductIdentity(candidate.name);
      if (seen.has(identity)) continue;
      seen.add(identity);
      collected.push(candidate);
      added++;
    }
    const status =
      added > 0 ? "SUCCESS" : attempts < queries.length ? "FALLBACK_TRIGGERED" : "EMPTY";
    const debug = makeDebugLog(
      "Product Retriever",
      { query, attempt: attempts, added, total: collected.length },
      parsed,
      added,
      status,
    );
    councilLogs.push(debug);
    emitDebugLog(debug);
    // ESKİ DAVRANIŞ: `if (collected.length >= 3) break;` — tarama 3 üründe
    // bitiyordu. Artık yalnızca BÜTÇE, SÜRE veya sorgular tükenince durulur.
  }
  // Uzun süren tur varsa kalan çağrılar iptal edilir; kaynak temiz bırakılır.
  controller.abort();

  const queryLabel = input.userQuery.trim();
  const fallbackNames = [
    queryLabel,
    `${queryLabel} için taşınabilir alternatif`,
    `${queryLabel} için premium alternatif`,
  ];
  const fallbackAlternatives = fallbackNames.slice(1).map((name) => ({
    name,
    source: "fallback",
    category: "Broad match",
    priceRange: "",
    estimatedMarginPct: 0,
    demandScore: 50,
    competitionScore: 50,
    sentiment: "Neutral fallback; manual validation required.",
    whyNow: "Alternative retained for manual validation after broad query relaxation.",
    risks: ["Live evidence unavailable"],
  }));

  // ---- ORTAK ADAY HAVUZU ----
  // Havuz üç kaynaktan beslenir ve TEK havuzda birleşir:
  //  1) modelin adlandırdığı gerçek ürünler,
  //  2) trend radarı kazımalarından gelen GERÇEK trend adları (ortak scraping),
  //  3) hiçbiri yoksa sorgunun kendisi (dürüst son çare).
  // Sıralama `veloraProductScore` ile yapılır: "en iyi ürün" ilk gelen 5 kayıt
  // değil, ölçülebilir bileşenlerin toplamı en yüksek olan adaydır.
  const merged: RetrieverCandidate[] = [...collected];
  const pushUnique = (candidate: RetrieverCandidate) => {
    // Aynı ürün farklı yazımlarla gelebilir; normalize parmak izi tekilleştirir.
    const identity = normalizeProductIdentity(candidate.name);
    if (seen.has(identity)) return;
    seen.add(identity);
    merged.push(candidate);
  };
  const scraped = scrapedCandidates(evidence.radar);
  for (const candidate of scraped) pushUnique(candidate);
  if (merged.length < 3) {
    for (const candidate of fallbackAlternatives) {
      if (merged.length >= 3) break;
      pushUnique(candidate as RetrieverCandidate);
    }
  }
  if (merged.length === 0) {
    pushUnique({
      name: queryLabel,
      source: "fallback",
      category: "Broad match",
      priceRange: "",
      estimatedMarginPct: 0,
      demandScore: 50,
      competitionScore: 50,
      sentiment: "Neutral fallback; manual validation required.",
      whyNow: "Exact live match unavailable; retained as the closest query candidate.",
      risks: ["Live evidence unavailable"],
    });
  }
  const debug = makeDebugLog(
    "Product Retriever",
    {
      queries,
      attempts,
      collected: collected.length,
      scraped: scraped.length,
      pool: merged.length,
    },
    merged.slice(0, 8),
    merged.length,
    collected.length ? "SUCCESS" : "FALLBACK_TRIGGERED",
  );
  councilLogs.push(debug);
  emitDebugLog(debug);
  // Havuz tavanı 24 → RETRIEVER_MAX_CANDIDATES. 14 ajanın tamamı bu havuzu
  // puanlayacak; havuz daraldığında "nişin tamamı taranmış" iddiası doğru
  // olmazdı, çünkü gerçekte ilk 3 üründe durulmuş olurdu.
  return { candidates: merged.slice(0, RETRIEVER_MAX_CANDIDATES), attempts };
}

/**
 * Aday havuzunu bu nişteki EN İYİ ürünler sırasına dizer ve ilk 5'i döner.
 *
 * Ortak karar puanı her ürüne işlenir ve sıralamaya girer; böylece konsey
 * "etiket" değil kararın kendisidir. Sıralama tamamen deterministiktir (aynı
 * aday → aynı sıra), sunucu ve istemci aynı sonucu görür.
 */
function toPipelineProducts(
  candidates: RetrieverCandidate[],
  jointScore: number,
  councilAverage: number,
  listed: boolean,
): Product[] {
  const ranked = candidates
    .map((candidate) => ({ candidate, score: veloraProductScore(candidate, jointScore).score }))
    .sort((a, b) => b.score - a.score || a.candidate.name.localeCompare(b.candidate.name));
  // KALİTE KAPISI: yedek/dolgu metinleri, GERÇEK aday varsa listeye alınmaz —
  // uydurma ürün adı göstermek yerine daha az ama gerçek ürün gösterilir.
  const real = ranked.filter((row) => candidateSource(row.candidate) !== "fallback");
  return (real.length > 0 ? real : ranked).slice(0, 5).map(({ candidate, score }, index) =>
    ProductSchema.parse({
      name: candidate.name,
      category: candidate.category ?? "",
      priceRange: candidate.priceRange ?? "",
      estimatedMarginPct: Number(candidate.estimatedMarginPct ?? 0),
      demandScore: Math.max(0, Math.min(100, Number(candidate.demandScore ?? 50))),
      competitionScore: Math.max(0, Math.min(100, Number(candidate.competitionScore ?? 50))),
      sentiment: candidate.sentiment ?? "",
      whyNow: candidate.whyNow ?? "",
      risks: candidate.risks ?? [],
      councilScore: jointScore,
      councilDecision: listed ? "LISTED" : `REVIEW_${councilAverage}`,
      winnerScore: score,
      rank: index + 1,
      source: candidateSource(candidate),
    }),
  );
}

/** 14 agents receive the prior JSON state sequentially; no member can erase it. */
export async function runVeloraAgentPipeline(rawInput: unknown): Promise<PipelineOutput> {
  const input = PipelineInputSchema.parse(rawInput);
  const traceId = `velora_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const bus = createAgentBus(traceId);
  const started = Date.now();
  const logs: AgentRunLog[] = [];
  const councilLogs: CouncilDebugLog[] = [];
  const tierLatencyMs: Record<string, number> = {};

  bus.emit("pipeline:start", { traceId, query: input.userQuery.slice(0, 120) });

  // ORTAK KANIT: trend radarı kazımaları + canlı piyasa kanıtı. Bulucu ve 14'lü
  // konsey aynı bloğu kullanır; Velora hattı da artık aynı veriye bakar.
  const evidenceStart = Date.now();
  const evidence = await collectVeloraEvidence(input);
  bus.emit("evidence:collected", {
    traceId,
    ms: Date.now() - evidenceStart,
    scraped: evidence.radar.length,
    live: evidence.live,
  });

  const retrievalStart = Date.now();
  bus.emit("tier:start", { traceId, tier: 1 });
  const retrieval = await retrieveCandidates(input, logs, councilLogs, evidence);
  tierLatencyMs.tier1 = Date.now() - retrievalStart;
  bus.emit("tier:complete", { traceId, tier: 1, ms: tierLatencyMs.tier1 });

  const councilStart = Date.now();
  bus.emit("tier:start", { traceId, tier: 2 });
  // 14 üyenin HEPSİ aynı kanıt bloğunu görür: konsey ile analiz hattı ayrı
  // gerçeklik üretmez; aynı kazınmış veriye bakıp ORTAK karar verir.
  const sharedContext = [
    input.country ? `COUNTRY: ${input.country}` : "",
    input.platform ? `PLATFORM: ${input.platform}` : "",
    evidence.block
      ? `SHARED LIVE EVIDENCE (trend radar scrapings + live market verification):\n${evidence.block}`
      : "SHARED LIVE EVIDENCE: none available for this run; score neutrally where it matters.",
  ]
    .filter(Boolean)
    .join("\n");
  const chain = await runStrictCouncilChain({
    query: input.userQuery,
    context: sharedContext,
    candidates: retrieval.candidates,
    run: async (agent, prompt) => {
      bus.emit("agent:start", { traceId, agent: agent.name, tier: 2 });
      const agentStart = Date.now();
      const result = await executeAgentWithFallback(`Council ${agent.name}`, prompt, DEEP_CHAIN, {
        temperature: 0.3,
        retries: 2,
      });
      logs.push(result.log);
      bus.emit("agent:complete", {
        traceId,
        agent: agent.name,
        ok: result.log.ok,
        ms: Date.now() - agentStart,
      });
      if (!result.log.ok) {
        bus.emit("agent:error", {
          traceId,
          agent: agent.name,
          error: result.log.error ?? "unknown",
        });
      }
      return {
        raw: parseAgentJson<Record<string, unknown>>(result.text, {}),
        ok: result.log.ok,
        error: result.log.error,
      };
    },
  });
  councilLogs.push(...chain.logs);
  tierLatencyMs.tier2 = Date.now() - councilStart;
  bus.emit("tier:complete", { traceId, tier: 2, ms: tierLatencyMs.tier2 });

  /**
   * ORTAK KARAR — Velora hattı da bulucuyla AYNI formülü kullanır: analiz hattı
   * (retriever'ın kanıt/çeşitlilik parmak izi) ⊕ 14'lü konsey ortalaması, eşit
   * ortaklık. Böylece hat "konsey puanı" ile "analiz puanı" arasında seçim
   * yapmaz; ikisini birlikte karara çevirir.
   */
  const joint = combineJointScores({
    analysisScore: chain.productFingerprint,
    councilScore: chain.councilAverage,
  });
  const listed = joint.score >= 60;
  const products = toPipelineProducts(
    retrieval.candidates,
    joint.score,
    chain.councilAverage,
    listed,
  );
  const executiveSummary = `14-agent council tamamlandı. Council average: ${chain.councilAverage}/100, product fingerprint: ${chain.productFingerprint}/100, ortak karar (analiz ⊕ konsey): ${joint.score}/100 (${joint.source}). ${listed ? "Ürünler listeleniyor." : "Nötr sonuçlar korunarak incelemeye bırakıldı."}`;
  const providerHits: Record<string, number> = {};
  for (const log of logs) {
    providerHits[log.provider] = (providerHits[log.provider] ?? 0) + 1;
  }
  const succeeded = logs.filter((log) => log.ok).length;

  bus.emit("pipeline:complete", { traceId, ok: true, ms: Date.now() - started });
  return PipelineOutputSchema.parse({
    topProducts: products,
    executiveSummary,
    metrics: {
      totalLatencyMs: Date.now() - started,
      agentCount: COUNCIL_AGENTS.length,
      succeeded,
      failed: logs.length - succeeded,
      providerHits,
      tierLatencyMs,
      logs,
      councilLogs,
      councilAverage: chain.councilAverage,
      productFingerprint: chain.productFingerprint,
      finalScore: joint.score,
      listed,
      councilOutputs: JSON.stringify(chain.outputs),
      retrieverAttempts: retrieval.attempts,
      analysisScore: chain.productFingerprint,
      jointScore: joint.score,
      jointSource: joint.source,
      evidence: {
        live: evidence.live,
        scrapedTrends: evidence.radar.length,
        radar: evidence.radar.slice(0, 16),
        sources: evidence.sources,
      },
    },
  });
}
