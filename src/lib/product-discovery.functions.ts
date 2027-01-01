// ============================================================================
// PRODUCT DISCOVERY — ARAYÜZ SUNUCU FONKSİYONLARI.
//
// Neden HTTP ucu değil de sunucu fonksiyonu:
//   `/api/product-discovery/stream` bir `EventSource` tüketicisi için
//   tasarlanmıştı; ancak `requireUser` `Authorization: Bearer` başlığı
//   zorunlu kılıyor ve tarayıcı `EventSource`'ı BAŞLIK GÖNDEREMEZ. Bu yüzden
//   tarayıcı yolu iki sunucu fonksiyonu üzerinden kurulur: oturum jetonu
//   sunucuda zaten mevcut, kimlik doğrulama otomatik.
//
// HAT NEREDE? Değişen bir şey yok: başlatma bu fonksiyondan yapılır, dört
// adımın tamamı `/api/product-discovery/step` üzerinden QStash'e yayınlanır.
// Yani ağır iş sunucusuz sınırına girmez; burada yalnız iki hızlı istek var.
//
// GERİ DÜŞME: `startDiscoveryRun` kuyruğa alamazsa işi `failed` yapıp krediyi
// iade eder ve `queue-failed` döner; çağıran (arayüz) ölçülmüş kaynak yoluna
// düşer. Böylece yeni hat bir nedenle kurulamazsa kullanıcı kredisini kaybetmez.
// ============================================================================

import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  chargeOnce,
  noCreditsResponse,
  creditUnavailableResponse,
  refundFeatureCredits,
} from "@/lib/credit-charge.server";
import { appOrigin, DISCOVERY_MAX_BUDGET_MS } from "@/lib/discovery-jobs.server";
import { planLimitMessage } from "@/lib/plan-usage";
import { backgroundJobTimeoutMs, platformDurationSeconds } from "@/lib/host-runtime.server";
import { isBackgroundJobRunning, runInBackground } from "@/lib/job-runner.server";
import {
  createDiscoveryJob,
  failAndRefund,
  readDiscoveryInput,
  readDiscoveryJob,
  readDiscoveryResult,
} from "@/lib/product-discovery-jobs.server";
import { enqueueDiscoveryStep } from "@/lib/product-discovery-qstash.server";
import {
  clientDrivesChain,
  discoveryRunnerMode,
  MIN_SLICE_BUDGET_MS,
  runDiscoveryChain,
} from "@/lib/product-discovery-runner.server";
import { discoverySliceMs } from "@/lib/product-discovery-slices.server";
import { LaunchReadinessSchema } from "@/lib/launch-readiness";
import {
  ConsensusSchema,
  ProductDiscoveryInputSchema,
  TopProductSchema,
  discoveryBriefLine,
  type FilterStats,
  type NormalizedProduct,
  type TopProduct,
} from "@/lib/product-discovery.types";
import { SupplierEvidenceSchema } from "@/lib/supplier-economics";

/**
 * Sunucu fonksiyonu JSON'a çevrilmek ZORUNDA olduğu için sonuç `unknown`
 * olamaz. Bu yüzden veritabanındaki serbest JSON, TEK bir şemaya eşlenir.
 *
 * Bu sadece tip zorunluluğu değil, güvenlik sınırıdır: `searches.result`
 * sütunu ham JSON'dur ve şema burada elenir. Tanınmayan alan düşürülür, hatalı
 * tipler `.catch()` ile varsayılana düşer — arayüz ASLA patlamaz, en kötü
 * eksik alan görür.
 */
const SignalsSchema = z
  .object({
    demand: z.number().catch(50),
    competition: z.number().catch(50),
    margin: z.number().catch(50),
    rating: z.number().catch(50),
    availability: z.number().catch(50),
  })
  .catch({ demand: 50, competition: 50, margin: 50, rating: 50, availability: 50 });

export const DiscoveryWinnerSchema = z.object({
  name: z.string().catch(""),
  brand: z.string().catch(""),
  seller: z.string().catch(""),
  category: z.string().catch(""),
  priceUsd: z.number().nullable().catch(null),
  rating: z.number().nullable().catch(null),
  ratingCount: z.number().nullable().catch(null),
  inStock: z.boolean().nullable().catch(null),
  /**
   * ÖLÇÜLMÜŞ TALEP SİNYALLERİ — kazıma satırından AYNEN gelir.
   *
   * NEDEN EKLENDİ (ölçülen kayıp, 2026-10-14): bu iki alan kaynaklarda
   * ÖLÇÜLÜYOR (AliExpress kartı "N sold" → `salesVolume`, Bing Shopping kartı
   * "N görüntülenme" → `viewed90d`), `filter` + `council` katmanlarında
   * taşınıyor, `final` adımının ürün kaydında duruyor — ama ŞEMADA OLMADIĞI
   * İÇİN zod onları OKURKEN DÜŞÜRÜYORDU (`imageUrl` de aynı sebeple düşüyordu).
   * Ölçülen sonuç: ölçülmüş 294 satışı olan bir ürün kartında "Satış" kanıtı
   * "—" görünüyor, talep kanıtı puanlamaya girmiyordu.
   *
   * `nullish()` BİLEREK: alanları taşımayan ESKİ kayıtlar da parse edilebilir
   * kalmalı; zorunlu alan olsaydı tüm `products` dizisi düşerdi.
   */
  salesVolume: z
    .number()
    .int()
    .min(0)
    .nullable()
    .optional()
    .catch(null)
    .transform((value) => value ?? null),
  viewed90d: z
    .number()
    .int()
    .min(0)
    .nullable()
    .optional()
    .catch(null)
    .transform((value) => value ?? null),
  sources: z.array(z.string()).catch([]),
  url: z.string().catch(""),
  // Ölçülen ürün görseli (kaynak JSON-LD/Steam/Bing kartı). Eksik olabilir;
  // bu yüzden çıktı tipi opsiyonel — mevcut kayıtların sözleşmesi bozulmaz.
  imageUrl: z.string().optional().catch(undefined),
  // ÖLÇÜLMÜŞ TEDARİK KANITI. Zod tanınmayan alanı DÜŞÜRÜDÜĞÜ için şemada
  // tanımlanmadığı sürece arayüze ulaşamaz (ölçülen hata: `imageUrl` de aynı
  // sebeple düşüyordu ve kart ürünle alakasız fotoğraf arıyordu).
  supplier: SupplierEvidenceSchema.nullish().catch(null),
  // ÖLÇÜLMÜŞ brüt marj (%) — kargo + komisyon ÖNCESİ. "Net marj" değildir.
  grossMarginPct: z.number().nullish().catch(null),
  // Kargo + komisyon için kalan pay (USD).
  feeBudgetUsd: z.number().nullish().catch(null),
  // AYNI HAVUZDA ÖLÇÜLEN BENZER RAKİP SAYISI (kohort) — rekabet kapısının
  // girdisi. Şemada tanımlanmazsa karar katmanına ulaşamaz (bu dosyadaki
  // `salesVolume` notuyla aynı sebep).
  cohortCompetitors: z
    .number()
    .int()
    .min(0)
    .nullable()
    .optional()
    .catch(null)
    .transform((value) => value ?? null),
  // LANSMAN KARARI — ölçülen tedarik/marj/MOQ kanıtından türetilir. Eski
  // kayıtlarda yoktur; `null` kalır ve kart "karar yok" der (0/isim uydurmaz).
  launch: LaunchReadinessSchema.nullish().catch(null),
  notes: z.string().catch(""),
  preScore: z.number().catch(0),
  dataCompleteness: z.number().catch(0),
  fingerprint: z.string().catch(""),
  signals: SignalsSchema,
  // 14 ajan konsesyinden gelen alanlar (`final` adımı bunları üstüne yazar).
  councilScore: z.number().catch(0),
  confidenceScore: z.number().catch(0),
  votes: z.number().catch(0),
  agreement: z.number().catch(0),
  evidence: z.array(z.string()).catch([]),
  /**
   * KALİTE KAPISI DURUMU — "bu kayıt listede neden var?"
   *
   * `passed`  → konsey oyu kalite eşiğini geçti (bkz. `WINNER_MIN_COUNCIL_SCORE`).
   * `rescued` → eşiği GEÇMEDİ; yalnızca liste boş kalmasın diye gösteriliyor.
   * Kart bunu açıkça yazar, yani kullanıcı zayıf kaydı "kazanan" sanmaz.
   *
   * ESKİ KAYITLAR: alan yoktu → `null` kalır ve arayüz hiçbir rozet basmaz
   * (varsayılan `passed` yazmak, hiç ölçülmemiş bir kaydı "eşiği geçti" diye
   * beyan etmek olurdu).
   */
  qualityGate: z
    .enum(["passed", "rescued"])
    .nullable()
    .optional()
    .catch(null)
    .transform((value) => value ?? null),
  /**
   * PUANIN KAYNAĞI — "14 ajan mı oyladı, yoksa ölçülmüş sinyaller mi?".
   *
   * Ölçülen arıza: AI/veritabanı kurulumu yokken canlı kaynaklardan bulunan
   * ürünler de "14 ajan puanı" etiketiyle sunuluyordu. `measured` bu durumda
   * arayüzün doğru cümleyi kurmasını sağlar; eski kayıtlarda `null` kalır ve
   * hiçbir rozet basılmaz (varsayılan uydurulmaz).
   */
  scoreSource: z
    .enum(["council", "measured"])
    .nullable()
    .optional()
    .catch(null)
    .transform((value) => value ?? null),
});
export type DiscoveryWinner = z.infer<typeof DiscoveryWinnerSchema>;

/** DB'deki ham sonucu arayüze gönderilebilir tek şemaya indirger. */
export function parseDiscoveryResult(raw: unknown): {
  products: DiscoveryWinner[];
  consensus: z.infer<typeof ConsensusSchema>[];
  /**
   * Nihai 5 ürünün sözleşmesi.
   *
   * ZORUNLU DEĞİL: `final` adımından ÖNCE yazılmış satırlarda ve eski
   * koşularda bu alan yoktur. O durumda boş liste döner (arayüz gerekçeyi
   * göstermek yerine ürün kartlarını olduğu gibi basar), hata fırlatmaz —
   * bir sonuç okunamadığında kullanıcı hata görür, boş gerekçe görmez.
   */
  topProducts: TopProduct[];
} {
  const record = (raw ?? {}) as Record<string, unknown>;
  const products = z.array(DiscoveryWinnerSchema).safeParse(record["products"]);
  const consensus = z.array(ConsensusSchema).safeParse(record["consensus"]);
  const topProducts = z.array(TopProductSchema).safeParse(record["topProducts"]);
  return {
    products: products.success ? products.data : [],
    consensus: consensus.success ? consensus.data : [],
    topProducts: topProducts.success ? topProducts.data : [],
  };
}

/** Bu özellik hangi kredi kovalından düşüyor? Mevcut `generateProducts` ile aynı. */
const FEATURE = "agent-pipeline" as const;

/**
 * Bir yoklamanın sürücüye verebileceği en uzun süre — KAÇ DİLİM.
 *
 * NEDEN ARTIK SABİT 150 SN DEĞİL: eskiden adım başına TEK bir uzun koşu vardı ve
 * `deep`in 14 rolüne yer açmak için yoklamaya 150 sn veriliyordu. Artık iş
 * dilimlidir (varsayılan 15 sn): aynı ilerleme birkaç dilimde elde edilir ve
 * devralma yapan yoklama isteği de kısa kalır. Kullanıcının kuralı burada da
 * geçerlidir — platformu zorlamayız; sekme açık kaldığı sürece yoklamalar
 * zinciri dilim dilim ilerletir.
 */
const DRIVER_SLICE_COUNT = 3;

/**
 * HİÇBİR TAŞIYICI İLERLEME KAYDETMEDEN GEÇEBİLECEĞİ EN UZUN SÜRE.
 *
 * NEDEN VAR: zincirin sahibi QStash'tir ve bir adım teslimatı başarısız
 * olduğunda (401, zaman aşımı, yeniden denemelerin bitmesi) SATIR HİÇBİR
 * ZAMAN GÜNCELLENMEZ — `processing`e takılı kalır. Ölçülen belirti: kullanıcı
 * "Analiz sunucuda çalışmaya devam ediyor" yazısını yarım saat gördü.
 *
 * Değer `STALE_STEP_TAKEOVER_MS`in birçok katıdır: o eşik, yoklamanın
 * "kuyruk ölmüş olabilir, devral" demesi için gereken süredir; bu eşik ise
 * devralma da yetmezse işin GERÇEKTEN ölü sayılacağı noktadır. Aradaki
 * fark dürüstlük payıdır: adımlar kuyrukta beklerken satır güncellenmez.
 */
const STALLED_RUN_ABANDON_MS = 20 * 60_000;

/**
 * Sürücü bütçesi: platformun istek tavanından türetilir (yanıt için 20 sn pay).
 *
 * NEDEN `interactiveRequestBudgetMs` DEĞİL: o bütçe etkileşimli (hızlı) uçlar
 * içindir ve kalıcı süreçte 45 sn'dir. Bu yoklama ise doğrudan "ağır adımı
 * koştur" çağrısıdır; sınırı platformun kendi tavanıdır — Vercel'de 300 sn,
 * kalıcı süreçte 900 sn. Kısa bir bütçe vermek 14 ajanın yalnız birkaçının
 * konuşmasına yol açardı (yani özellik "çalışıyor ama eksik" görünürdü).
 */
function driverBudgetMs(): number {
  const usable = platformDurationSeconds() * 1000 - 20_000;
  return Math.min(discoverySliceMs() * DRIVER_SLICE_COUNT, Math.max(MIN_SLICE_BUDGET_MS, usable));
}

// TEK KAYNAK: aynı şema QStash gövdesi, HTTP başlatma ucu ve sunucu
// fonksiyonu tarafından kullanılır. Böylece yeni bir alan (kategori, hedef
// kitle, bütçe) eklendiğinde biri güncellenip diğeri unutulamaz.
const StartSchema = ProductDiscoveryInputSchema;

const StatusSchema = z.object({ runId: z.string().uuid() });

/** İstekten ham erişim jetonunu okur (kredi düşme sunucu tarafında çalışır). */
function bearerToken(): string {
  try {
    const request = getRequest();
    return (request?.headers?.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  } catch {
    return "";
  }
}

export type DiscoveryRunStatus = {
  ok: true;
  runId: string;
  status: string;
  progress: number;
  step: string;
  /**
   * Satırın son yazılma anı (ms) — ÇALIŞAN ADIMIN KALP ATIŞI.
   *
   * NEDEN İSTEMCİYE VERİLİR: uzun bir adım (14 ajanın konseyi dakikalar sürer)
   * boyunca `progress`/`step` DEĞİŞMEZ. İstemci yalnız durum değişimini
   * saydığı için sağlıklı bir turu "ilerlemedi" sanıp vazgeçiyordu — ürünler
   * sunucuda hazırlanırken ekranda hata kalıyordu. Kalp atışı (20 sn) bu
   * alanda görünür; istemci işi bırakmadan önce sunucunun NEFES ALDIĞINI
   * ölçebilir.
   */
  updatedAt: number | null;
  /**
   * İlk adımın kaynak/filtre sayaçları. Terminal sonuçta da korunur; böylece
   * "hangi kaynak çağrıldı, hangisi anahtarsız, hangisi gerçekten hata verdi"
   * sonuç ekranında görünür. Eski koşularda null olabilir; arayüz paneli
   * gizler ve ölçüm uydurmaz.
   */
  stats: FilterStats | null;
  /** Yalnız terminal durumda dolar: kazanan ürünler + uzlaşma + nihai 5'in gerekçesi. */
  result: {
    products: DiscoveryWinner[];
    consensus: z.infer<typeof ConsensusSchema>[];
    topProducts: TopProduct[];
  } | null;
  error: string | null;
};

/* --------------------------------------------------------------- Başlat */

/**
 * Yeni hatta bir koşu başlatır.
 *
 * KREDİ SIRASI (para kaybını önleyen sıra): düş → kayıt aç → ZİNCİRİ TAŞI.
 *   • kredi düşüldü ama kayıt açılamadıysa → hemen iade
 *   • kayıt açıldı ama zincir hiçbir taşıyıcıyla kurulamadıysa → `failAndRefund`
 *
 * TAŞIYICI SEÇİMİ (`discoveryRunnerMode`) — ÖNCEKİ HATANIN KÖKÜ BURASIYDI:
 * zincir yalnız QStash'e bağlıydı ve üç anahtardan biri eksikse hat sessizce
 * ölüyordu. Artık:
 *   • `qstash`     → anahtarlar tam: adım kuyruğa yayınlanır (en verimli yol).
 *   • `in-process` → kalıcı süreç: zincir arka planda koşar; istemci sekmeyi
 *                    kapatsa bile iş biter.
 *   • `inline`     → ikisi de yok: zinciri istemcinin yoklaması sürer
 *                    (`advanceDiscoveryRun`). Yalnız kuyruk yapılandırılmışken
 *                    yayın başarısız olursa iş `failed` yapılır ve kredi iade
 *                    edilir (`queue-failed`); yarım kalan `queued` satır bırakılmaz.
 */
export const startDiscoveryRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(StartSchema)
  .handler(async ({ data, context }) => {
    const token = bearerToken();
    const runId = crypto.randomUUID();

    const charge = await chargeOnce({
      userId: context.userId,
      token,
      feature: FEATURE,
      chargeKey: `discovery:${runId}`,
    });
    if (!charge.ok) {
      // AYLIK PAKET LİMİTİ: bakiye vardır, tükenen şey paketin aylık hakkıdır.
      // "Kredi yok" demek yanlış yönlendirme olurdu; hangi hak/kaç adet yazılır.
      if (charge.reason === "PLAN_LIMIT") {
        return {
          ok: false,
          reason: "plan-limit",
          message: planLimitMessage(
            charge.kind ?? "credits",
            charge.limit ?? 0,
            charge.tier ?? null,
          ),
        };
      }
      // Kredi uçları 403/402 döner; arayüz bu iki durumu zaten tanıyor.
      if (charge.reason === "NO_CREDITS") {
        noCreditsResponse(1, FEATURE);
        return { ok: false, reason: "no-credits" };
      }
      creditUnavailableResponse();
      return { ok: false, reason: "credit-unavailable" };
    }

    try {
      await createDiscoveryJob({
        runId,
        userId: context.userId,
        input: data,
        chargedCredits: charge.charged,
      });
    } catch (error) {
      await refundFeatureCredits(
        context.userId,
        charge.charged,
        "job_row_failed",
        // Aynı koşu için iki ayrı hata yolu çalışsa (kayıt + kuyruk) kredi
        // bir kez iade edilir: anahtar veritabanında tekilleştirilir.
        `discovery:${runId}:job_row_failed`,
        FEATURE,
      );
      return {
        ok: false,
        reason: "queue-failed",
        detail: error instanceof Error ? error.message : "job_row_failed",
      };
    }

    const mode = discoveryRunnerMode();

    if (mode === "in-process") {
      // Kalıcı süreçte iş arka planda koşar: istek ANINDA döner, kullanıcı
      // sekmesini kapatsa bile zincir tamamlanır.
      const started = runInBackground(
        "product-discovery",
        () =>
          runDiscoveryChain({
            runId,
            userId: context.userId,
            input: data,
            budgetMs: backgroundJobTimeoutMs(),
          }),
        { key: runId },
      );
      if (!started.started && started.reason !== "duplicate") {
        // Arka plan kuyruğu yok → istek içi yol devralır (istemci yoklar).
        console.warn(`[discovery] arka plan başlatılamadı: ${started.reason}`);
        return { ok: true, runId, charged: charge.charged, mode: "inline" };
      }
      return { ok: true, runId, charged: charge.charged, mode };
    }

    if (mode === "qstash") {
      let origin = "";
      try {
        const request = getRequest();
        if (request) origin = appOrigin(request);
      } catch {
        origin = "";
      }
      const queued = await enqueueDiscoveryStep({
        runId,
        userId: context.userId,
        input: data,
        step: "scrape_filter",
        products: [],
        progress: 10,
        origin,
        // BÜTÜN ZİNCİRİN BİTİŞ ANI — SÖZ BURADA VERİLİR.
        //
        // Tek bir yerde hesaplanır (`DISCOVERY_MAX_BUDGET_MS` = 280 sn söz −
        // 20 sn dönüş payı) ve her adımın gövdesiyle taşınır. Aksi hâlde her
        // adım yalnız kendi teslimat penceresini bilir ve zincir toplamda sözü
        // aşar: ölçülen belirti "300 saniyeden fazla dönüyor".
        deadlineAtMs: Date.now() + DISCOVERY_MAX_BUDGET_MS,
      });
      if (queued.ok) return { ok: true, runId, charged: charge.charged, mode };

      // Kuyruk yapılandırılmış ama ilk adım yayınlanamadı. Satırı `queued` ve
      // krediyi düşmüş hâlde bırakmak, hiçbir taşıyıcı yokken kullanıcıya
      // "hazırlanıyor" göstermek demekti (sekme kapanınca iş sonsuza kadar
      // takılı kalıyordu). `/api/product-discovery/start` ile aynı sözleşme:
      // işi `failed` yap, krediyi TAM BİR KEZ iade et, ölçülmüş yola düş.
      console.warn(`[discovery] QStash yayını başarısız, iş iade ediliyor: ${queued.error}`);
      await failAndRefund(runId, `queue_failed: ${queued.error}`, (amount) =>
        refundFeatureCredits(
          context.userId,
          amount,
          "queue_failed",
          `discovery:${runId}:queue_failed`,
          FEATURE,
        ),
      );
      return {
        ok: false,
        reason: "queue-failed",
        detail: `Kuyruk yayını başarısız: ${queued.error}`,
      };
    }

    // `inline`: zinciri istemci yoklaması sürer. Kayıt zaten açıldı.
    return { ok: true, runId, charged: charge.charged, mode: "inline" };
  });

/* ------------------------------------------- Ölçülmüş kazananlar (DB'siz) */

const MeasuredInput = ProductDiscoveryInputSchema.extend({
  topN: z.number().int().min(3).max(10).default(5),
  /**
   * İstemci retry'ında AYNI değer gönderilir. Ölçülmüş arama 1 jetonluk
   * olduğundan ağ hatası/yeniden deneme aynı işi iki kez ücretlendirmemeli.
   */
  requestId: z.string().uuid().optional(),
});

/**
 * KALICI İŞ KAYDI OLMADAN kazıma + filtre + sıralama.
 *
 * NEDEN AYRI YOL: `startDiscoveryRun` iş kaydını `searches` tablosuna yazar ve
 * bu tablo yalnız servis rolüyle yazılabilir. Servis rolü tanımlı değilse ürün
 * bulucu daha ilk adımda duruyordu ("Arama motoru kurulmamış"). Oysa kazıma
 * hattının ilk aşaması saf koddur ve veritabanına ihtiyaç duymaz. Bu fonksiyon
 * o gerçek satırları döndürür; 14 ajan/karne YOKTUR ve arayüz bunu açıkça
 * "ölçülmüş sinyaller" olarak etiketler.
 *
 * KREDİ: iş başlamadan 1 jeton düşer; sonuç boşsa veya hata olursa iade edilir.
 * Yani kullanıcı boş bir tur için ödeme yapmaz.
 */
export const findMeasuredWinners = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(MeasuredInput)
  .handler(async ({ data, context }) => {
    const token = bearerToken();
    const charge = await chargeOnce({
      userId: context.userId,
      token,
      feature: FEATURE,
      chargeKey: data.requestId ? `measured:${data.requestId}` : undefined,
    });
    if (!charge.ok) {
      if (charge.reason === "PLAN_LIMIT") {
        return {
          ok: false as const,
          reason: "plan-limit" as const,
          message: planLimitMessage(
            charge.kind ?? "credits",
            charge.limit ?? 0,
            charge.tier ?? null,
          ),
        };
      }
      if (charge.reason === "NO_CREDITS") {
        noCreditsResponse(1, FEATURE);
        return { ok: false as const, reason: "no-credits" as const };
      }
      creditUnavailableResponse();
      return { ok: false as const, reason: "credit-unavailable" as const };
    }

    try {
      const { runScrapeFilterStep } = await import("./product-discovery-pipeline.server");
      const { measuredWinnerRows } = await import("./measured-winners");
      const { rerankMeasuredWithAi } = await import("./measured-rerank.server");
      // Kaynaklar paralel koşar; 25 sn tavanı tek bir kaynağın isteği
      // kilitlemesini engeller. Filtre çıktısı 75 adayla sınırlıdır.
      const result = await runScrapeFilterStep(
        data.niche,
        data.country,
        data.platform,
        Math.max(20, data.topN * 5),
        { sourceCapMs: 25_000 },
      );
      // AI SIRALAMASI (isteğe bağlı): aynı gerçek satırlar arasından seçim.
      // Anahtar yoksa/çağrı düşerse `null` döner ve deterministik sıralama
      // aynen kalır. Modelin başlık/fiyat üretmesine izin verilmez.
      const aiRerank = await rerankMeasuredWithAi(
        (result.products ?? []) as NormalizedProduct[],
        data.niche,
        data.topN,
        Date.now() + 12_000,
        discoveryBriefLine(data),
      ).catch(() => null);
      const rows = measuredWinnerRows(
        (result.products ?? []) as NormalizedProduct[],
        data.topN,
        aiRerank ?? undefined,
      );
      if (!rows.length) {
        await refundFeatureCredits(
          context.userId,
          charge.charged,
          "measured_empty",
          null,
          FEATURE,
        );
        return {
          ok: false as const,
          reason: "empty" as const,
          detail: (result.notes ?? []).join(" ").slice(0, 400),
        };
      }
      return {
        ok: true as const,
        rows,
        charged: charge.charged,
        mode: "measured" as const,
      };
    } catch (error) {
      await refundFeatureCredits(context.userId, charge.charged, "measured_failed", null, FEATURE);
      return {
        ok: false as const,
        reason: "failed" as const,
        detail: (error instanceof Error ? error.message : "measured_failed").slice(0, 300),
      };
    }
  });

/* ------------------------------------------------------------- Teşhis */

/**
 * Hat çalışmaya hazır mı? (tarayıcıdan çağrılabilen TEK yol)
 *
 * NEDEN SUNUCU FONKSİYONU ve neden ayrıca bir HTTP ucu yetmiyor: bu projenin
 * `requireUser`/`requireSupabaseAuth` koruması `Authorization: Bearer <jeton>`
 * başlığını ZORUNLU tutuyor. Bir tarayıcı adres çubuğu bu başlığı gönderemez
 * (gönderirse sayfa geçersiz olur). Yani aynı bilgiyi döndüren bir
 * `GET /api/...` ucu kurmak, kullanıcıya "giriş yapmalısınız" cevabından başka
 * bir şey göstermiyor — ölçüldü: kullanıcı adresi açtı ve tam olarak bu cevabı
 * aldı. Sunucu fonksiyonu ise oturum jetonunu sunucuda okur, bu yüzden
 * uygulamanın İÇİNDEN çağrılabilir.
 *
 * Hata YUTMAZ: teşhis aracının kendisi çökerse `ok:false` döner; çağıran yine
 * de ham sebebi gösterebilir.
 */
export const getDiscoveryPreflight = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({}))
  .handler(async () => {
    const { runDiscoveryPreflight } = await import("@/lib/product-discovery-preflight.server");
    try {
      return await runDiscoveryPreflight();
    } catch (error) {
      return {
        ok: false as const,
        checks: [],
        summary: "Kurulum durumu okunamadı",
        error: error instanceof Error ? error.message.slice(0, 200) : "unknown",
      };
    }
  });

/* ---------------------------------------------------------------- Durum */

/**
 * Koşunun durumunu (ve terminal ise sonucunu) okur.
 *
 * SAHİPLİK KONTROLÜ ZORUNLU: `runId` gövdeden gelir, bu yüzden satırın
 * `user_id`'si çağıran kullanıcıyla karşılaştırılır. Başkasının koşusu okunamaz
 * (403) — sonuçta onun satın alma verisi de vardır.
 */
export const getDiscoveryRun = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(StatusSchema)
  .handler(async ({ data, context }) => {
    const snapshot = await readRunSnapshot(data.runId, context.userId);
    return snapshot ?? { ok: false as const };
  });

/**
 * Koşunun durumunu (ve terminal ise sonucunu) TEK biçimde okur.
 *
 * İki sunucu fonksiyonu da (`getDiscoveryRun`, `advanceDiscoveryRun`) aynı
 * gövdeyi döndürür; arayüzün yoklama döngüsü hangisini çağırdığını bilmek
 * zorunda kalmasın diye tek yerde tutulur.
 */
async function readRunSnapshot(
  runId: string,
  userId: string,
): Promise<DiscoveryRunStatus | { ok: false } | null> {
  const job = await readDiscoveryJob(runId);
  // SAHİPLİK: `runId` gövdeden gelir, satırın sahibi karşılaştırılır.
  if (!job || job.userId !== userId) return null;

  const result =
    job.discoveryStatus === "completed"
      ? parseDiscoveryResult(await readDiscoveryResult(runId))
      : null;

  return {
    ok: true,
    runId: job.id,
    status: job.discoveryStatus,
    progress: job.discoveryProgress,
    step: job.discoveryStep,
    updatedAt: job.updatedAt,
    stats: job.stats,
    result,
    error: job.error,
  };
}

/* --------------------------------------------------------------- Sürücü */

/**
 * Zinciri BİR ADIM İLERLETİR ve güncel durumu döner.
 *
 * NEDEN AYRI FONKSİYON: kuyruk (QStash) yapılandırılmamış bir kurulumda
 * ağır işi taşıyacak başka bir şey yoktur. Ağır işi istek İÇİNDE bir kerede
 * koşturmak sunucusuz süre tavanına dayanır; bunun yerine iş PARÇALARA
 * bölünür ve her yoklama bir parça ilerletir. İlerleme veritabanındaki ara
 * noktada tutulduğu için sekme kapansa da kalan yoklamalar/kurulum devam eder.
 *
 * `runDiscoveryChain` sahiplemeyi compare-and-swap ile yapar: adımı başka bir
 * taşıyıcı (ör. aynı anda gelen bir QStash teslimatı) aldıysa bu çağrı hiçbir
 * şey yapmaz. Yani iki yol birlikte açıkken bile iş iki kez koşmaz.
 */
export const advanceDiscoveryRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(StatusSchema)
  .handler(async ({ data, context }) => {
    const job = await readDiscoveryJob(data.runId);
    if (!job || job.userId !== context.userId) return { ok: false as const };

    const terminal = job.status === "completed" || job.status === "failed";
    // Arka plan işi (kalıcı süreç) bu koşuyu zaten sürüyorsa ikinci bir
    // sürücü başlatmayız: iş ikiye katlanır ve gereksiz AI maliyeti doğar.
    const backgroundOwned = isBackgroundJobRunning(data.runId);

    // SUNUCU WATCHDOG'U — ÖLÜ NOKTANIN KAPANMASI.
    //
    // Ölçülen hata: bir koşu `processing` durumunda KALICI olarak takılabiliyor
    // (QStash teslimatı 401 alır, yeniden denemeler biter, bir adım çöküp
    // zincir sonraki adımı yayınlamaz). Ölçülen belirti: kullanıcı EKRANDA
    // "Analiz sunucuda çalışmaya devam ediyor" yazısını YARIM SAAT gördü ve
    // mesaj asla değişmedi — çünkü satır ne `completed` ne `failed` oluyordu.
    // Yani bu bir "yavaşlık" değil, sessiz bir ÖLÜM'dü ve kullanıcıya
    // ne sebep ne de sonuç gösteriliyordu.
    //
    // DÜZELTME: hiçbir taşıyıcı ilerleme kaydetmemişse iş dürüstçe `failed`
    // yapılır ve kredi bir kez iade edilir. Böylece "yarım saat" yerine
    // kullanıcı GERÇEK SEBEBİ görür.
    if (!terminal && !backgroundOwned && job.updatedAt !== null) {
      if (Date.now() - job.updatedAt > STALLED_RUN_ABANDON_MS) {
        await failAndRefund(data.runId, "stalled_no_carrier", (amount) =>
          refundFeatureCredits(job.userId, amount, "stalled", null, FEATURE),
        );
        return (await readRunSnapshot(data.runId, context.userId)) ?? { ok: false as const };
      }
    }

    // QSTASH SAHİPLERİNİ, YOKLAMA DEĞİL.
    //
    // Ölçülen hata: yoklama isteği zinciri KOŞUDUĞU için QStash'e yayınlanan
    // adımlar kuyrukta beklerken aynı adım tarayıcının isteği içinde
    // çalışıyordu. Yani kuyruk kurulu olmasına rağmen ağır iş yine tek bir
    // HTTP isteğinde bitiyor, o istek platform tavanına dayanıyor ve kullanıcı
    // "Arka plan analizi zaman aşımına uğradı" kartını görüyordu.
    //
    // DÜZELTME: kuyruk yapılandırılmışsa yoklama yalnız DURUMU okur
    // (`clientDrivesChain`). Zinciri kuyruğun taşıması için istemci sekmesinin
    // açık kalmasına gerek yok. Satır bayatladığında yoklama devralır, yani
    // kuyruk sessizce ölürse iş yine bırakılmaz.
    const queueDrives = !clientDrivesChain(discoveryRunnerMode(), job.updatedAt);

    if (!terminal && !backgroundOwned && !queueDrives) {
      try {
        // Girdi (niş/ülke/platform/topN) `/start`ta `searches.params`e yazıldı:
        // istemciden yeniden almak, her yoklamada gövde taşımak ve gövdeye
        // güvenmek demek olurdu. Hat kendi girdisini kendi deposundan okur.
        const input = await readDiscoveryInput(data.runId);
        if (input) {
          await runDiscoveryChain({
            runId: data.runId,
            userId: job.userId,
            input,
            budgetMs: driverBudgetMs(),
          });
        } else {
          // Girdi okunamıyorsa hat koşturulamaz. İşi sonsuza kadar "kuyrukta"
          // bırakmak, kullanıcının ödediği krediyi sessizce yakmak olurdu:
          // dürüst bir hata + TAM BİR KEZ iade.
          await failAndRefund(data.runId, "discovery_input_unreadable", (amount) =>
            refundFeatureCredits(job.userId, amount, "input_unreadable", null, FEATURE),
          );
        }
      } catch (error) {
        // Sürücü çökerse istemcinin yoklaması DURMAZ: durum yine okunur ve
        // kullanıcı gerçek durumu görür (sessizce "takılı" ekran yerine).
        console.warn(
          `[discovery] sürücü hatası: ${error instanceof Error ? error.message : "unknown"}`,
        );
      }
    }

    return (await readRunSnapshot(data.runId, context.userId)) ?? { ok: false as const };
  });
