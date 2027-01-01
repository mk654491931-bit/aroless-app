import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { describeSearchFailure, type SearchErrorState } from "@/components/search-states";
import { countryName } from "@/lib/countries";
import { countryFit } from "@/lib/platform-market";
import type { WinningProduct, Platform, Budget } from "@/lib/gemini.functions";
import { generateProducts, getDiscoveryJob } from "@/lib/gemini.functions";
import {
  getDiscoveryPreflight,
  advanceDiscoveryRun,
  startDiscoveryRun,
  findMeasuredWinners,
  type DiscoveryWinner,
} from "@/lib/product-discovery.functions";
import type { EngineId, MarketplaceId } from "@/lib/engines";
import type { DeepSearchOptions } from "@/components/deep-search-panel";
import type { RejectedCandidate } from "@/components/winner-score-panel";
import type { FilterStats, ProductDiscoveryStatus } from "@/lib/product-discovery.types";
import { attachWinnerScores } from "@/lib/winner-score";
import { saveAnalysis } from "@/lib/analysis.functions";
import { insertProductsFromAnalysis } from "@/lib/products.functions";
import { toProductList } from "../utils/response";
import {
  toWinningProducts,
  describeDiscoveryFailure,
  hintsForFailure,
  blockingSetupIssues,
} from "../utils/discovery-result";
import { setDiscoveryPipelineActive } from "../utils/discovery-progress-store";

/** Sunucu plan göndermezse (eski build veya inline fallback) kullanılan varsayılanlar. */
/**
 * Sunucudan plan gelmeden önceki varsayılan bekleme penceresi.
 *
 * Sunucu sözü uçtan ucadır (tıkla → sonuç): `jobPollingPlan()` 280 sn döndürür
 * ve işçi hattı 260 sn'de bitirir. Bu sabit eskiden 360 sn'ydi; sunucu planı
 * gelmediği bir durumda kullanıcı 6 dakika boşuna bekliyordu.
 */
const DEFAULT_POLL_MAX_MS = 280_000;
const DEFAULT_POLL_INTERVAL_MS = 2_000;
/** İlk 30 sn sık, sonrası seyrek yoklanır: uzun Render işlerinde istek sayısı düşer. */
const POLL_BACKOFF_AFTER_MS = 30_000;
const POLL_SLOW_INTERVAL_MS = 5_000;

/**
 * YENİ HATIN YOKLAMA BÜTÇESİ.
 *
 * Dört adım Vercel'de QStash ile arka planda çalışır; tipik koşu 1-3
 * dakika sürer. Tavan eski hatla AYNI sözü tutar (280 sn) ki kullanıcı iki
 * yol arasında fark görmesin. Süre dolarsa eski hat devreye girer.
 */
const PIPELINE_MAX_WAIT_MS = DEFAULT_POLL_MAX_MS;
/**
 * ÖN PLAN BITTIĞINDEKİ ARKA PLAN DEVAMI.
 *
 * NEDEN VAR: kullanıcı "Arka plan analizi zaman aşımına uğradı" kartını GÖRÜNCE
 * iş bitmiş sayılıyordu. Oysa hat sunucuda kendi bütçesiyle çalışmaya devam
 * ediyor ve sonucu `searches.result`e yazıyor — yani ürünler birkaç saniye
 * sonra hazırdı ama istemci vazgeçmişti. Kullanıcı hem ürünü hem parasını
 * kaybediyordu.
 *
 * ÇÖZÜM: ön plan bittiğinde hat SÜREKLİ (yavaşlayan) yoklamayla arka planda
 * izlenir. İş terminal duruma geçtiği anda sonuç teslim edilir; yine de
 * kapanmadıysa bu bir HATA değil, dürüst bir "hâlâ çalışıyor" durumudur.
 */
const PIPELINE_BACKGROUND_WAIT_MS = 240_000;
/** Arka planda yoklama seyrek yapılır: iş zaten sunucuda ilerliyor. */
const PIPELINE_BACKGROUND_POLL_MS = 5_000;
/** Ön plan + arka plan pencerelerinin toplamı (güvenlik zamanlayıcısı için). */
const PIPELINE_TOTAL_WAIT_MS = PIPELINE_MAX_WAIT_MS + PIPELINE_BACKGROUND_WAIT_MS;
/** Adım adım ilerleme 1,5 sn'de bir görünür; yoklama bu sıklıkta yapılır. */
const PIPELINE_POLL_MS = 1_500;
/** Güvenlik zamanlayıcısı yoklama bütçesinin hemen üstünde kalsın ki mesajı yoklama üretsin. */
const SAFETY_GRACE_MS = 15_000;

/**
 * YOKLAMANIN GERÇEK TAVANI — ÖNCEKİ HATANIN ÖLDÜRDÜĞÜ YER.
 *
 * Ölçülen hata: döngü `PIPELINE_TOTAL_WAIT_MS` (280 + 240 = 520 sn ≈ 8,7 dk)
 * dolunca `still-running` dönüyor ve yoklama **tamamen** bitiyordu. Sonuç:
 *   • Kullanıcı ekranda "Analiz sunucuda çalışmaya devam ediyor" yazısını
 *     YARIM SAATTİR görüyordu (ölçüldü) ama o döngü çoktan ölmüştü.
 *   • `runId` hiçbir yerde saklanmadığı için sayfayı kapatıp geri dönmek de
 *     işe yaramıyordu: koşu kimliği kayboluyor, sonuç ASLA ekrana dönemiyordu.
 *   • QStash teslimatı bir kez takılsa (401, zaman aşımı, yeniden deneme
 *     bitmesi) istemcinin "bayat satırı devral" mekanizması ÇALIŞMAZ hale
 *     geliyordu — çünkü devralmayı yapan şey yoklamaydı ve o çoktan
 *     kapanmıştı. Zincir ölü kalıyordu.
 *
 * DÜZELTME: yoklama terminal duruma kadar SÜRER. Tavan kaldırılmadı, yalnızca
 * çok uzağa çekildi: sunucu tarafındaki watchdog (bkz. `advanceDiscoveryRun`)
 * bu tavanın ötesinde işi dürüstçe `failed` yapıp gerçek sebebi yazar, yani
 * istemci sonsuza kadar beklemez — ama SEBEP GÖRÜR.
 */
const PIPELINE_HARD_CAP_MS = 30 * 60_000;

/**
 * Sayfa yenilenince koşuyu kaldığı yerden sürdürmek için gereken bilgi.
 *
 * Neden `localStorage`: kullanıcı "sayfayı kapatıp birazdan geri dön" mesajını
 * görüyor — bu davet ancak koşu kimliği kalıcıysa yerine getirilebilir.
 * Kimlik kaybolursa davet boşa çıkar ve kullanıcı sonsuza kadar bekler.
 */
const ACTIVE_RUN_KEY = "aroless.activeDiscoveryRun";

type StoredActiveRun = {
  runId: string;
  vars: GenVars;
  startedAt: number;
};

function readStoredRun(): StoredActiveRun | null {
  try {
    const raw = globalThis.localStorage?.getItem(ACTIVE_RUN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredActiveRun;
    if (typeof parsed?.runId !== "string" || !parsed.vars) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredRun(entry: StoredActiveRun | null): void {
  try {
    if (entry) globalThis.localStorage?.setItem(ACTIVE_RUN_KEY, JSON.stringify(entry));
    else globalThis.localStorage?.removeItem(ACTIVE_RUN_KEY);
  } catch {
    /* Gizli sekme / kota dolu: sessizce yok sayılır, akış yine çalışır. */
  }
}

function positiveNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

type GenVars = {
  niche: string;
  category: string;
  audience: string;
  platforms: Platform[];
  budget: Budget;
  target_country: string;
  min_score: number;
  marketplace: MarketplaceId;
  lang: string;
  use_github_trends: boolean;
} & DeepSearchOptions;

export function useFinderSearch(opts: {
  platforms: Platform[];
  effectiveCountry: string;
  engine: EngineId;
  t: (k: string) => string;
  profileCredits: number | undefined;
  profileIsSuccess: boolean;
  niche: string;
  category: string;
  audience: string;
  budget: Budget;
  targetCountry: string;
  minScore: number;
  marketplace: MarketplaceId;
  lang: string;
  useGithubTrends: boolean;
  deepSearch: DeepSearchOptions;
  pushRecent: (q: string) => void;
  onNeedUpgrade: () => void;
  onResults: (
    products: WinningProduct[],
    rejected: RejectedCandidate[],
    fallback: string | null,
    /**
     * `true` ise bu ÖN sonuçtur: canlı doğrulanmış ürünler hazır, AI Konsey
     * karneleri arka planda üretiliyor. İstemci ürünleri hemen gösterir ve
     * yoklamaya devam eder; nihai sonuç geldiğinde `false` ile tekrar çağrılır.
     */
    enriching?: boolean,
  ) => void;
  onClearResults: () => void;
}) {
  const qc = useQueryClient();
  const generateFn = useServerFn(generateProducts);
  const getDiscoveryJobFn = useServerFn(getDiscoveryJob);
  const saveAnalysisFn = useServerFn(saveAnalysis);
  const insertProductsFn = useServerFn(insertProductsFromAnalysis);
  const startDiscoveryFn = useServerFn(startDiscoveryRun);
  // DB/AI kurulumu yoksa çalışan ölçülmüş yol: iş kaydı açmaz, kazınmış
  // ürünleri doğrudan döndürür. "Boş sonuç" yerine gerçek kaynak satırı verir.
  const measuredFn = useServerFn(findMeasuredWinners);
  // SÜRÜCÜ: yoklama aynı zamanda zinciri ilerletir. Kuyruk yoksa iş bu şekilde
  // ilerler; kuyruk/arka plan varsa çağrı atomik sahiplenme sayesinde hiçbir
  // şeyi ikiye katlamaz, yalnız güncel durumu döner.
  const getDiscoveryRunFn = useServerFn(advanceDiscoveryRun);
  const getPreflightFn = useServerFn(getDiscoveryPreflight);

  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<SearchErrorState | null>(null);
  const [searchAttempt, setSearchAttempt] = useState<string | null>(null);
  const [stalled, setStalled] = useState(false);
  /**
   * İstemci ön planı bitti ama hat sunucuda hâlâ çalışıyor.
   *
   * HATA DEĞİLDİR: ekranda kırmızı bir "zaman aşımı" kartı yerine bilgi
   * şeridi gösterilir, çünkü iş gerçekten sürüyor ve sonucu yazılıyor.
   */
  const [stillRunning, setStillRunning] = useState(false);
  /**
   * Ön sonuç EKRANDA ve hat hâlâ sürüyor.
   *
   * Bu bayrak sonuç listesinin gösterilmesini açar: `searching` true olsa bile
   * ürünler varsa kullanıcı onları görür (eskiden 280 sn boyunca hiçbir şey
   * görünmüyordu).
   */
  const [enriching, setEnriching] = useState(false);
  /**
   * AI Konsey karneleri hâlâ bekleniyor (`council_pending`).
   *
   * `enriching`den ayrıdır: fast profilde ön sonuç gelebilir ama karne hiç
   * çalışmıyor olabilir. UI yalnızca bu bayrak true iken "karneler tamamlanıyor"
   * der — aksi halde olmayan bir işi varmış gibi göstermiş olurdu.
   */
  const [councilPending, setCouncilPending] = useState(false);
  /**
   * Ana Ürün Bulucu'nun sonuç ekranında gösterilen GERÇEK tarama özeti.
   *
   * `getDiscoveryRun` her yoklamada ilk adımın kaynak/filtre sayaçlarını
   * döndürür. Burada tutulmazsa kartlar yalnız ürün listesini gösterir ve
   * kullanıcı "hangi kaynak çalıştı, kaç satır elendi?" sorusunun cevabını
   * yalnız `/discover` ekranında görebilir. Değer yalnızca sunucunun yazdığı
   * gerçek rapordur; tahmin/üretim yoktur.
   */
  const [scanStats, setScanStats] = useState<FilterStats | null>(null);
  const [scanStatus, setScanStatus] = useState<ProductDiscoveryStatus>("queued");
  const [scanStep, setScanStep] = useState<string | null>(null);
  /**
   * Hangi hat koşuyor? Arayüzün bekleme adımlarını HATTA GÖRE değiştirmesi
   * için gerekir: yeni hatta "kazıma → 75 → Gemini 25 → 14 ajan → ilk 5",
   * klasik hatta eski metin. Değer ayrı bir depoda tutulur çünkü tüketicisi
   * başka bir bileşen (bekleme modalı); prop zinciri kurmak yerine tek
   * satırlık yayın/abone bağı kurmak daha dayanıklı. Bkz.
   * `discovery-progress-store.ts`.
   */
  /** Ön sonuç teslim edildi mi? (hata anında sonuçları korumak için senkron ref) */
  const partialDeliveredRef = useRef(false);
  const searchSafetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchNicheRef = useRef<string>("");

  /**
   * "Bu iş çok uzadı" kartını gösteren güvenlik zamanlayıcısı. Süre sunucunun
   * yoklama bütçesinden türetilir; böylece Render'ın uzun işi 7. dakikada
   * yanlışlıkla zaman aşımı hatası olarak gösterilmez.
   */
  const armSafetyTimer = useCallback((maxWaitMs: number) => {
    if (searchSafetyTimerRef.current) clearTimeout(searchSafetyTimerRef.current);
    searchSafetyTimerRef.current = setTimeout(() => {
      // GÜVENLİK ZAMANLAYICISI HATA ÜRETMEZ — ARTık.
      //
      // Ölçülen hata: bu zamanlayıcı söndüğünde "Arka plan analizi zaman aşımına
      // uğradı" KIRMIZI HATA KARTI gösteriyordu. Ama o an iş sunucuda çalışmaya
      // devam ediyor ve sonucunu `searches.result`e yazıyordu; kullanıcı hem
      // ürünü hem parasını kaybediyordu. Zamanlayıcı yalnız istemcinin UYGULAMA
      // bütçesidir, sunucunun değil — bu yüzden hata üretemez.
      //
      // Yeni davranış: “hâlâ çalışıyor” durumu. Yoklama döngüleri kendi
      // bütçelerinde çalışmaya devam eder, terminal durumda sonucu teslim eder.
      setStalled(false);
      setStillRunning(true);
    }, maxWaitMs);
  }, []);

  const gen = useMutation({
    mutationFn: async (vars: GenVars) => {
      const response = await generateFn({ data: vars });
      const queued = response as {
        jobId?: unknown;
        status?: unknown;
        pollMaxMs?: unknown;
        pollIntervalMs?: unknown;
      } | null;
      if (typeof queued?.jobId !== "string") return response;

      // Bekleme bütçesi sunucudan gelir; ürün bulucu tek bir söz verir:
      // uçtan uca 280 sn (`jobPollingPlan`). Ön sonuç mekanizması sayesinde bu
      // pencere yalnızca ÜST SINIRdır: ürünler tipik olarak ~1,5-2 dk'da görünür.
      const jobId = queued.jobId;
      const maxWaitMs = positiveNumber(queued.pollMaxMs) ?? DEFAULT_POLL_MAX_MS;
      const intervalMs = positiveNumber(queued.pollIntervalMs) ?? DEFAULT_POLL_INTERVAL_MS;
      armSafetyTimer(maxWaitMs + SAFETY_GRACE_MS);

      const deadline = Date.now() + maxWaitMs;
      let elapsedMs = 0;
      /**
       * ÖN SONUÇ TESLİMİ.
       *
       * Hat, canlı doğrulanmış ürünleri AI Konsey karnelerinden ÖNCE
       * `searches.result` alanına yazar (status hâlâ `processing`). Biz de
       * burada o kaydı ilk gördüğümüzde kullanıcıya gösteriyoruz: kullanıcı
       * 4-5 dakika yerine tipik olarak ~1,5-2 dakikada ürünleri görür.
       * Yoklama durmaz; karne gelince nihai sonuç üzerine yazılır.
       */
      const deliverPartial = (payload: unknown): boolean => {
        if (partialDeliveredRef.current) return false;
        try {
          const partialProducts = toProductList(payload);
          if (partialProducts.length === 0) return false;
          partialDeliveredRef.current = true;
          const notice =
            (payload as { fallback?: { message?: string } | null } | undefined)?.fallback
              ?.message ?? null;
          // Sunucu `council_pending: false` derse (fast profil) karne beklenmiyor
          // demektir: kullanıcıya "karne tamamlanıyor" demeyiz.
          const pending =
            (payload as { council_pending?: boolean } | undefined)?.council_pending === true;
          setEnriching(true);
          setCouncilPending(pending);
          opts.onResults(
            attachWinnerScores(partialProducts),
            (payload as { rejected?: RejectedCandidate[] } | undefined)?.rejected ?? [],
            notice,
            pending,
          );
          setFallbackNotice(notice);
          setSearchError(null);
          setStalled(false);
          if (pending) {
            toast.info(
              `${partialProducts.length} canlı doğrulanmış ürün hazır — AI Konsey karneleri arka planda tamamlanıyor.`,
            );
          }
          return true;
        } catch {
          return false;
        }
      };

      while (Date.now() < deadline) {
        const job = await getDiscoveryJobFn({ data: { jobId } });
        if (job.status === "failed") {
          // Ön sonuç zaten gösterildiyse kullanıcıyı sonuçsuz bırakma: hata
          // yalnızca karne turuna aittir, ürünler canlı doğrulanmıştır.
          if (partialDeliveredRef.current) {
            throw new Error(
              `DISCOVERY_JOB_COUNCIL_TAIL_FAILED: ${job.error || "konsey karnesi tamamlanamadı"}`,
            );
          }
          throw new Error(job.error || "Arama tamamlanamadı.");
        }
        if (job.result) {
          if (job.status === "completed") return job.result;
          // `status: processing` + `result` dolu = ön sonuç.
          deliverPartial(job.result);
        }
        const waitMs =
          elapsedMs < POLL_BACKOFF_AFTER_MS
            ? intervalMs
            : Math.max(intervalMs, POLL_SLOW_INTERVAL_MS);
        if (Date.now() + waitMs >= deadline) break;
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        elapsedMs += waitMs;
      }
      if (partialDeliveredRef.current) {
        throw new Error(
          `DISCOVERY_JOB_COUNCIL_TAIL_TIMEOUT: konsey karneleri ${Math.round(maxWaitMs / 60_000)} dakikalık pencere içinde yetişmedi.`,
        );
      }
      throw new Error(
        `DISCOVERY_JOB_TIMEOUT: Arka plan analizi ${Math.round(maxWaitMs / 60_000)} dakika içinde tamamlanmadı.`,
      );
    },
    onSuccess: (res, vars) => {
      partialDeliveredRef.current = false;
      setEnriching(false);
      setCouncilPending(false);
      try {
        const products = toProductList(res);
        const fallbackMessage =
          (res as { fallback?: { message?: string } | null } | undefined)?.fallback?.message ??
          null;
        // Hat 280 sn ile sınırlı: konsey karneye yer kalmadıysa bunu dürüstçe
        // söyle ("neden bazı ürünlerde konsey kartı yok?" sorusunun cevabı).
        const councilSkipped = Boolean(
          (res as { skipped_council?: boolean } | undefined)?.skipped_council,
        );
        opts.onResults(
          products.length > 0 ? attachWinnerScores(products) : [],
          (res as { rejected?: RejectedCandidate[] } | undefined)?.rejected ?? [],
          fallbackMessage,
        );
        setFallbackNotice(
          fallbackMessage ??
            (councilSkipped
              ? "AI Konsey karneye bu koşuda yer kalmadı (280 sn hat sınırı). Ürünler hibrit motorla puanlandı; aynı nişi tekrar aradığında karne önbellekten daha hızlı gelir."
              : null),
        );
        setSearchError(null);
        setStalled(false);
        qc.invalidateQueries({ queryKey: ["profile"] });
        if (products.length === 0) {
          toast.error("Aradığınız kriterlere uygun ürün bulunamadı.");
          return;
        }
        toast.success(`${products.length} winning products generated!`);
        saveAnalysisFn({
          data: {
            search_query: `${vars.niche} · ${vars.category} · ${vars.budget}`,
            results: products,
          },
        }).catch(() => {});
        insertProductsFn({ data: { products, target_country: vars.target_country } }).catch(
          () => {},
        );
      } catch (err) {
        console.error("Ürün arama sonucu işlenirken hata:", err);
        toast.error("Sonuçlar işlenirken bir sorun oluştu. Lütfen tekrar dene.");
      }
    },
    onError: (err: Error) => {
      if (err.message.includes("NO_CREDITS")) {
        toast.error("Out of credits — upgrade to keep going.");
        opts.onNeedUpgrade();
      } else if (partialDeliveredRef.current) {
        // Ön sonuç ekranda: hata yalnızca konsey karne turuna ait. Ürünleri
        // silmek kullanıcıyı haksız yere sonuçsuz bırakırdı.
        partialDeliveredRef.current = false;
        setEnriching(false);
        setCouncilPending(false);
        setStalled(false);
        toast.warning(
          "AI Konsey karneleri tamamlanamadı. Canlı doğrulanmış ürünler ve puanları korundu.",
        );
      } else {
        opts.onClearResults();
        setFallbackNotice(null);
        setStalled(false);
        setSearchError({ ...describeSearchFailure(err.message), raw: err.message });
      }
    },
    onSettled: () => {
      setEnriching(false);
      setCouncilPending(false);
      setStalled(false);
      if (searchSafetyTimerRef.current) clearTimeout(searchSafetyTimerRef.current);
    },
  });

  // HuggingFace yolu (Llama/Qwen/Hybrid) KALDIRILDI: bu seçenekler seçiliyken
  // ürün arama Product Discovery hattını hiç denemeden klasik üretime geçiyordu.
  // `hfFn`, `storedHfToken` ve `hfGen` referansları da aynı sebepten kaldırıldı.

  /**
   * ESKİ HATA: YENİ HAT — BİRİNCİL YOL.
   *
   * Kazıma → deterministik filtre (Top 75) → Gemini kısa liste (25) → 14 ajan →
   * Top 5. Dört adım QStash'e bölünmüş hâlde arka planda çalışır; bu
   * fonksiyon yalnız başlatır ve yoklar.
   *
   * GERİ DÜŞME SÖZLEŞMESİ: yeni hat kurulamazsa (kuyruk yok, QStash yok,
   * zaman aşımı) `fallback` döner ve ÖLÇÜLMÜŞ yola (`measured.mutate`) geçilir.
   * Eski AI ürün-planı hattına (`gen`) ARTIK otomatik dönülmez: o yol gerçek
   * kaynak satırı değil, modelin yazdığı planı döndürüyordu ve kullanıcı bunu
   * "uydurma" olarak görüyordu.
   *
   * Kredi: yeni hat krediyi kendi düşer (`startDiscoveryRun`). Düşülemezse
   * `no-credits` döner ve hiçbir ikinci yol DENENMEZ — yoksa kullanıcı iki kez
   * ücret öderdi. Kuyruk/timeout gibi "para alındı ama iş yapılmadı"
   * durumlarında yeni hat krediyi tam bir kez iade eder; ölçülmüş yol kendi
   * jetonunu düşer: net bir kredi.
   */
  const pipeline = useMutation({
    mutationFn: async (
      vars: GenVars,
    ): Promise<
      | { ok: true; rows: DiscoveryWinner[] }
      // YALNIZ ALTYAPI YOK: klasik hat denenir.
      | { ok: false; fallback: true; reason: string; paid: boolean }
      // HAT GERÇEKTEN KOŞTU VE BAŞARISIZ OLDU: klasik hat DENEMEZ, sebep
      // kullanıcıya gösterilir.
      | { ok: false; fallback: false; reason: string; paid: boolean }
    > => {
      const country =
        vars.target_country === "GLOBAL"
          ? "US"
          : vars.target_country.slice(0, 2).toUpperCase() || "US";
      const started = await startDiscoveryFn({
        data: {
          niche: vars.niche,
          country,
          platform: (vars.platforms[0] ?? "General").slice(0, 40),
          topN: 5,
          // Seçilen arayüz dili hattın AI adımlarına taşınır: kart gerekçeleri
          // ve konsey notları kullanıcının dilinde yazılır.
          lang: opts.lang.slice(0, 2) || "en",
          // GELİŞMİŞ ALANLAR — daha önce yalnız klasik hatta kullanılıyordu.
          // Artık kanıtlı hattın AI kısa listesi ve 14 ajanı da bu brief'i görür.
          category: vars.category,
          audience: vars.audience,
          budget: vars.budget,
        },
      });
      if (!started.ok) {
        // Aylık paket limiti: bakiye var ama hak bitti → yükseltme mesajı.
        if (started.reason === "plan-limit") {
          const detail = "message" in started ? String(started.message ?? "") : "";
          throw new Error(detail || "PLAN_LIMIT");
        }
        // Kredi bittiyse düşme: kullanıcıya yükseltme gösterilir.
        if (started.reason === "no-credits" || started.reason === "credit-unavailable") {
          throw new Error(started.reason === "no-credits" ? "NO_CREDITS" : "CREDIT_UNAVAILABLE");
        }
        return { ok: false, fallback: true, reason: started.detail ?? "queue_failed", paid: false };
      }

      // Kredi başlatma anında düştüğü için bakiyeyi hemen tazele.
      qc.invalidateQueries({ queryKey: ["profile"] });
      // Güvenlik zamanlayıcısı ÖN PLAN + ARKA PLAN penceresini kapsasın: eskiden
      // 280. saniyede kendiliğinden patlayıp aynı anda hem hata kartını hem
      // zaman aşımı mesajını üretiyordu (yoklama döngüsü daha bitmemişti bile).
      armSafetyTimer(PIPELINE_TOTAL_WAIT_MS + SAFETY_GRACE_MS);
      // Yeni hat GERÇEKTEN kuruldu (kredi düşüldü, iş kaydı açıldı, ilk adım
      // kuyruğa alındı). Bundan sonra modal doğru adımları göstermeli.
      setDiscoveryPipelineActive(true);
      // Koşu kimliği KALICI: kullanıcı sayfayı kapatıp geri dönerse de
      // sonuç ekrana dönebilsin. Önceden runId yalnız bu döngünün yerel
      // değişkeniydi; döngü bitince ya da sayfa kapanınca KALICI OLMAYAN
      // tek şeydi ve "yarım saat" boyunca ekranda dönen mesajın tek
      // güvencesiydi — ama o mesajın gösterdiği işe bir daha ulaşılamıyordu.
      writeStoredRun({ runId: started.runId, vars, startedAt: Date.now() });
      const foregroundDeadline = Date.now() + PIPELINE_MAX_WAIT_MS;
      const hardDeadline = Date.now() + PIPELINE_HARD_CAP_MS;
      let background = false;
      for (;;) {
        const state = await getDiscoveryRunFn({ data: { runId: started.runId } });
        // Sahiplik reddi (başkasının runId'si) veya satırın kaybolması.
        if (!state.ok) return { ok: false, fallback: true, reason: "run_not_visible", paid: false };
        setScanStats(state.stats ?? null);
        setScanStatus(state.status as ProductDiscoveryStatus);
        setScanStep(state.step ?? null);
        if (state.status === "failed") {
          // HAT KOŞTU VE GERÇEKTEN BAŞARISIZ OLDU.
          //
          // Ölçülen hata: burada `fallback: true` dönüyordu, yani kullanıcı
          // HATIN GERÇEK HATASI yerine ikinci bir tam aramayı (klasik hat,
          // 280 sn) izliyordu. Arama sonunda "zaman aşımına uğradı" kartı
          // çıkıyor ve sunucudaki gerçek hata metni HİÇ görünmüyordu.
          //
          // Doğrusu: kuyruk/erişim gibi ALTYAPI sorunlarında klasik hat
          // devreye girer; hat koşup başarısız olduğunda ise sebep
          // söylenmelidir. İkinci bir tam arama hem 280 sn kaybettirir hem
          // de gerçek hatayı maskeler.
          return {
            ok: false,
            fallback: false,
            reason: state.error ?? "pipeline_failed",
            paid: false,
          };
        }
        if (state.status === "completed") {
          const rows = state.result?.products ?? [];
          if (rows.length === 0) {
            // Sonuç boş: bu bir HATA değil, dürüst bir "bulunamadı" cevabıdır.
            // İkinci bir tam arama çalıştırmak aynı sonucu verir ve yalnız
            // 280 sn daha yakar. Kredi sunucuda iade edilir.
            return { ok: false, fallback: false, reason: "empty_result", paid: false };
          }
          return { ok: true, rows };
        }
        if (Date.now() >= hardDeadline) {
          // Tavan GERÇEKTEN doldu (sunucu watchdog'u devreye girmemişse).
          // Dürüst davranış: sebebi oku ve kullanıcıya GERÇEK HATA olarak yaz.
          // Eskiden bu dal yoktu ve döngü burada sessizce ölüyordu.
          return {
            ok: false,
            fallback: false,
            reason: state.error ?? "pipeline_stalled",
            paid: true,
          };
        }
        // Ön plan bitti → kullanıcıya "hâlâ çalışıyor" bilgisi ver, yoklamayı
        // yavaşlatıp SÜRDÜR. Zaman aşımı HATA KARTI üretmez ve döngü ÖLMEZ:
        // QStash teslimatı takılırsa istemcinin "bayat satırı devral"
        // mekanizması ancak bu devam eden yoklama sayesinde çalışır.
        if (!background && Date.now() >= foregroundDeadline) {
          background = true;
          setStillRunning(true);
          armSafetyTimer(PIPELINE_BACKGROUND_WAIT_MS + SAFETY_GRACE_MS);
        }
        await new Promise((resolve) =>
          setTimeout(resolve, background ? PIPELINE_BACKGROUND_POLL_MS : PIPELINE_POLL_MS),
        );
      }
    },
    onSuccess: (outcome, vars) => {
      if (!outcome.ok) {
        if (!outcome.fallback) {
          // HAT KOŞTU VE BAŞARISIZ OLDU — gerçek sebep gösterilir.
          setScanStats(null);
          setScanStep(null);
          setScanStatus("failed");
          //
          // Önceden bu dal yoktu: sunucudaki hata metni atılıp kullanıcı
          // ikinci bir tam aramayı izliyor, o da bittiğinde ekranda yalnız
          // "zaman aşımına uğradı" yazıyordu. Kullanıcı hatın neden çalışmadığını
          // hiçbir zaman öğrenemiyordu.
          setStalled(false);
          setStillRunning(false);
          // Başarısız/boş koşuda kredi iadesi olabileceği için bakiyeyi tazele.
          qc.invalidateQueries({ queryKey: ["profile"] });
          const explained = describeDiscoveryFailure(outcome.reason);
          setSearchError({
            kind: outcome.reason === "empty_result" ? "unknown" : "server",
            title:
              outcome.reason === "empty_result"
                ? "Bu nişte ölçülebilir ürün bulunamadı"
                : "Arama motoru çalışamadı",
            body: explained,
            // İPUCU ARTIK KOŞULU: anahtar/migration eksikliği yalnız HATA
            // metni gerçekten onu söylüyorsa gösterilir. Ölçülen canlı hat
            // (2026-10-01, "LED masa lambası") bu ipucunu YANLIŞ çıkarıyordu:
            // 13 kaynak koşmuş, 15 satır dönmüş, yani ağ/anahtar/migration
            // TÜMÜ sağlıklıydı; yalnız ilk aşama elemesi hepsini düşürmüştü.
            // Sabit metin, gerçek sebebi gizleyip kullanıcıyı saatlerce yanlış
            // yere (Supabase ayarları) bakmaya itiyordu.
            hint: hintsForFailure(outcome.reason),
            niche: vars.niche,
          });
          void getPreflightFn({ data: {} })
            .then((report) => {
              const blocking = blockingSetupIssues(report);
              if (blocking.length) setFallbackNotice(blocking.join(" · "));
            })
            .catch(() => {
              /* teşhis alınamazsa yukarıdaki mesaj kalır */
            });
          return;
        }
        if (outcome.reason === "still-running") {
          // HATA DEĞİL. Hat sunucuda çalışmaya devam ediyor ve sonucu
          // kalıcı yazıyor; ekranda kırmızı bir "zaman aşımı" kartı göstermek
          // hem yanlış hem de kullanıcıyı sonucu göremeyeceği bir ölü noktaya
          // iterdi. Sonuç hazır olduğunda sayfa yeniden okununca görünür.
          //
          // NOT: yoklama döngüsü artık terminal duruma kadar SÜRDÜĞÜ için bu
          // dal yalnız zincirin istemci yoklamasından bağımsız ilerlediği
          // güvenlik halinde devreye girer.
          setStillRunning(true);
          setStalled(false);
          setFallbackNotice(
            "Analiz hâlâ arka planda çalışıyor. Sonuç hazır olduğunda burada görünecek — sayfayı kapatıp birazdan geri dönebilirsin.",
          );
          toast.info("Analiz sunucuda çalışmaya devam ediyor. Sonuç birazdan hazır.");
          return;
        }
        if (outcome.paid) {
          qc.invalidateQueries({ queryKey: ["profile"] });
          // Kredi harcanmış durumda: eski hat KENDİ kredisini düşeceği için
          // düşmek, kullanıcıyı aynı arama için İKİ KEZ ücretlendirmek demek.
          // Kullanıcı dürüstçe bilgilendirilir; ikinci kez denemesi yeterli.
          toast.error(
            "Arama zaman aşımına uğradı ve kredi bu çalışma için kullanıldı. Tekrar denemek istersen kredi düşülecek.",
          );
          setStalled(false);
          return;
        }
        // Kredi İADE EDİLMİŞ durumda (kuyruk/hata) → AI üretimine değil, canlı
        // kaynaklardan ÖLÇÜLEN yola geçilir. Eski klasik hat AI'ın yazdığı
        // ürün planlarını döndürüyordu; kullanıcı bunları "uydurma" olarak
        // görüyordu. Ölçülmüş yol gerçek fiyat/puan/satış satırı verir.
        console.warn(
          `[finder] yeni hat düştü (${outcome.reason}) — ölçülmüş kaynak yoluna geçiliyor`,
        );
        // DÜRÜST BİLDİRİM: eskiden tek satırlık genel bir mesaj vardı ve kullanıcı
        // hatta ne olduğunu öğrenemiyordu. "5 ürün" gördüğü için hattın hiç
        // çalışmadığını fark etmiyordu. Artık ekranda: sebep + eksik olan şey +
        // ÇÖZÜM yazıyor. Teşhis `getDiscoveryPreflight` sunucu fonksiyonuyla
        // çekilir (HTTP ucu tarayıcıdan açılamaz: Bearer başlığı ister).
        setFallbackNotice(
          "Kalıcı iş kaydı kurulumu tamam değil; arama canlı kaynaklardan ölçülerek yapılıyor. AI Konsey koşmayacak.",
        );
        setScanStats(null);
        setScanStep(null);
        measured.mutate({ ...vars, requestId: crypto.randomUUID() });
        return;
      }
      const products = attachWinnerScores(toWinningProducts(outcome.rows, outcome.rows));
      // Koşu bitti: kalıcı kaydı temizle ki sayfa yenilendiğinde "bitmiş bir
      // koşuyu bekleme" durumu oluşmasın.
      writeStoredRun(null);
      partialDeliveredRef.current = false;
      setEnriching(false);
      setCouncilPending(false);
      setStillRunning(false);
      opts.onResults(products, [], null);
      setStalled(false);
      setSearchError(null);
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success(`${products.length} ürün 14 ajan konsesiyle seçildi.`);
      saveAnalysisFn({
        data: {
          search_query: `${vars.niche} · ${vars.category} · ${vars.budget}`,
          results: products,
        },
      }).catch(() => {});
      insertProductsFn({
        data: { products, target_country: vars.target_country },
      }).catch(() => {});
    },
    onError: (err: Error) => {
      setStalled(false);
      if (err.message.includes("NO_CREDITS")) {
        toast.error("Out of credits — upgrade to keep going.");
        opts.onNeedUpgrade();
        return;
      }
      if (err.message.includes("CREDIT_UNAVAILABLE")) {
        opts.onClearResults();
        setSearchError({
          kind: "auth",
          title: "Kredi alınamadı",
          body: err.message,
          hint: "",
          raw: err.message,
        });
        return;
      }
      if (/DISCOVERY_JOB_(COUNCIL_TAIL_)?TIMEOUT/.test(err.message)) {
        // Klasik hattın bekleme penceresi doldu. İş sunucuda çalışıyor olabilir:
        // hata kartı yerine “hâlâ çalışıyor” durumu gösterilir.
        setStillRunning(true);
        setStalled(false);
        return;
      }
      opts.onClearResults();
      setSearchError({ ...describeSearchFailure(err.message), raw: err.message });
    },
    onSettled: () => {
      setStalled(false);
      setDiscoveryPipelineActive(false);
      if (searchSafetyTimerRef.current) clearTimeout(searchSafetyTimerRef.current);
    },
  });
  /**
   * ÖLÇÜLMÜŞ YEDEK YOL — DB/AI kurulumu olmadan gerçek ürün satırları.
   *
   * `startDiscoveryRun` servis rolü/migration istiyor; bunlar yoksa ürün
   * bulucu daha önce hiç arama yapmıyordu. Bu yol kazıma + sert filtreyi
   * doğrudan koşturur, 1 jeton düşer, sonuç boşsa iade eder. 14 ajan oyu
   * YOKTUR; kart `scoreSource: "measured"` sayesinde bunu açıkça söyler.
   */
  // Retry aynı `requestId` ile gider: sunucu aynı işi ikinci kez ücretlendirmez.
  type MeasuredVars = GenVars & { requestId: string };
  const measured = useMutation({
    mutationFn: async (vars: MeasuredVars) => {
      const country =
        vars.target_country === "GLOBAL"
          ? "US"
          : vars.target_country.slice(0, 2).toUpperCase() || "US";
      return await measuredFn({
        data: {
          niche: vars.niche,
          country,
          platform: (vars.platforms[0] ?? "General").slice(0, 40),
          topN: 5,
          requestId: vars.requestId,
          category: vars.category,
          audience: vars.audience,
          budget: vars.budget,
        },
      });
    },
    onSuccess: (res, vars) => {
      setStalled(false);
      setStillRunning(false);
      setEnriching(false);
      setCouncilPending(false);
      // Ölçülmüş yedek yol kaynak/filtre raporu taşımaz: önceki hattın
      // raporunu bu sonuçla eşleştirmek yanlış olur.
      setScanStats(null);
      setScanStep(null);
      setScanStatus("queued");
      if (!res.ok) {
        if (res.reason === "no-credits") {
          toast.error("Kredi yok — paketini yükseltip devam edebilirsin.");
          opts.onNeedUpgrade();
          return;
        }
        if (res.reason === "plan-limit") {
          toast.error(res.message || "Paketinin aylık kullanım hakkı doldu.");
          return;
        }
        if (res.reason === "credit-unavailable") {
          opts.onClearResults();
          setSearchError({
            kind: "auth",
            title: "Kredi doğrulanamadı",
            body: "Kredi servisi şu an yanıt vermiyor; istek başlatılmadı ve jeton düşülmedi.",
            hint: "Birkaç saniye sonra tekrar dene.",
            niche: vars.niche,
          });
          return;
        }
        opts.onClearResults();
        if (res.reason === "empty") {
          setSearchError({
            kind: "unknown",
            title: "Bu nişte ölçülebilir ürün bulunamadı",
            body: describeDiscoveryFailure("empty_result"),
            hint: "Farklı bir niş ifadesi dene; kaynaklar ürün döndürdüyse sert filtre hepsini elemiş olabilir.",
            niche: vars.niche,
          });
          return;
        }
        setSearchError({
          kind: "server",
          title: "Canlı kaynak taraması başarısız",
          body: `Kaynaklar taranamadı: ${res.detail || "bilinmeyen hata"}`,
          hint: "Bu bir AI hatası değil; kaynak ağlarına erişilemedi. Tekrar dene.",
          niche: vars.niche,
        });
        return;
      }

      const products = attachWinnerScores(toWinningProducts(res.rows, res.rows)).filter(
        (p) =>
          p.name.trim().length > 0 &&
          (p.selling_price_usd !== "" ||
            p.measured?.rating !== null ||
            p.measured?.salesVolume !== null ||
            p.image_url ||
            p.source_url),
      );
      if (!products.length) {
        opts.onClearResults();
        setSearchError({
          kind: "unknown",
          title: "Bu nişte ölçülebilir ürün bulunamadı",
          body: describeDiscoveryFailure("empty_result"),
          hint: "Farklı bir niş ifadesi dene.",
          niche: vars.niche,
        });
        return;
      }

      opts.onResults(products, [], null, false);
      setFallbackNotice(
        "Ürünler canlı kaynaklardan ölçüldü. AI Konsey bu aramada koşmadı; puanlar ölçülmüş sinyallerden (fiyat, puan, satış, kaynak) hesaplandı.",
      );
      setSearchError(null);
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success(`${products.length} ürün canlı kaynaklardan ölçüldü.`);
      saveAnalysisFn({
        data: {
          search_query: `${vars.niche} · ${vars.category} · ${vars.budget}`,
          results: products,
        },
      }).catch(() => {});
      insertProductsFn({ data: { products, target_country: vars.target_country } }).catch(() => {});
    },
    onError: (err: Error) => {
      setStalled(false);
      setStillRunning(false);
      opts.onClearResults();
      setSearchError({ ...describeSearchFailure(err.message), raw: err.message });
    },
    onSettled: () => {
      // Ölçülmüş yol da kredi düşer/iade eder: bakiyeyi her durumda tazele.
      qc.invalidateQueries({ queryKey: ["profile"] });
      // Güvenlik zamanlayıcısı ölçülmüş yol için de temizlenmeli: aksi hâlde
      // sonuç teslim edildikten dakikalar sonra "hâlâ çalışıyor" şeridi açılırdı.
      setStalled(false);
      setDiscoveryPipelineActive(false);
      if (searchSafetyTimerRef.current) {
        clearTimeout(searchSafetyTimerRef.current);
        searchSafetyTimerRef.current = null;
      }
    },
  });

  /**
   * Bekleme göstergesi: 14 ajanlı hat + ölçülmüş yedek + klasik yedek.
   * `pipeline` YUKARIDA tanımlıdır; aşağıda yazmak TDZ hatası verirdi.
   */
  const searching = gen.isPending || pipeline.isPending || measured.isPending;

  const runSearch = useCallback(
    (nicheValue: string, resultQuerySetter?: (v: string) => void) => {
      // Arama sürerken ikinci bir arama başlatma: iki kez kredi düşmesin.
      if (searching) return;
      if (!nicheValue.trim()) return toast.error(opts.t("ui.enter_niche"));
      if (opts.platforms.length === 0) return toast.error(opts.t("ui.select_platform"));
      if (opts.profileIsSuccess && (opts.profileCredits ?? 0) <= 0) {
        opts.onNeedUpgrade();
        return;
      }
      opts.pushRecent(nicheValue);
      resultQuerySetter?.("");
      setSearchError(null);
      setSearchAttempt(nicheValue);
      setStalled(false);
      setStillRunning(false);
      // Yeni arama: önceki koşunun kaynak/filtre raporu yeni sonuca karışmasın.
      setScanStats(null);
      setScanStep(null);
      setScanStatus("queued");
      // Yeni arama başlatılıyor: önceki koşunun kalıcı kaydı temizlenir,
      // yoksa sayfa yenilenince YANLIŞ koşu devam ettirilirdi.
      writeStoredRun(null);
      setEnriching(false);
      setCouncilPending(false);
      partialDeliveredRef.current = false;
      searchNicheRef.current = nicheValue;

      const effectivePlatforms = (() => {
        const allBlocked = opts.platforms.every(
          (p) => countryFit(p, opts.effectiveCountry) === "unavailable",
        );
        if (!allBlocked) return opts.platforms;
        const cb = opts.platforms
          .filter((p) => countryFit(p, opts.effectiveCountry) === "cross-border")
          .slice(0, 3);
        if (cb.length > 0) {
          toast.info(
            `All selected platforms are unavailable in ${countryName(opts.effectiveCountry)}. Using cross-border options.`,
          );
          return cb;
        }
        const globalFallback = ["Amazon", "Shopify", "eBay"].filter(
          (p) => countryFit(p as Platform, opts.effectiveCountry) !== "unavailable",
        ) as Platform[];
        if (globalFallback.length > 0) {
          toast.info(
            `Switching to global platforms for ${countryName(opts.effectiveCountry)} market.`,
          );
          return globalFallback;
        }
        return opts.platforms;
      })();

      // İş kuyruğa alınana kadar geçerli varsayılan; sunucudan plan gelince
      // mutationFn içinde gerçek bütçeyle yeniden kurulur.
      armSafetyTimer(DEFAULT_POLL_MAX_MS + SAFETY_GRACE_MS);

      // ── HAT ÖNCE DENETİMİ ────────────────────────────────────────────────
      //
      // Ölçülen hata: arama DÜZGÜN kurulmamış bir ortamda başlatılıyordu.
      // İş kaydı açılamayınca zincin `ok:false` dönüyor, arayüz sessizce
      // klasik hatta düşüyor ve kullanıcı 280 sn sonra "Arka plan analizi
      // zaman aşımına uğradı" kartını görüyordu. Gerçek sebep (eksik servis
      // rolü anahtarı / uygulanmamış migration) ekranda HİÇ görünmüyordu.
      //
      // Şimdi denetim ÖNCE yapılır: veritabanı tarafı eksikse 4 adımlı hat
      // hiç başlatılmaz. Bunun yerine kazıma + sert filtreyi doğrudan koşan
      // ölçülmüş yola geçilir; kullanıcı 280 sn beklemez ve boş/uydurma ürün
      // yerine gerçek kaynak satırı görür. QStash eksikliği engel DEĞİLDİR
      // (`inline` yolu çalışır); yalnız veritabanı tarafı engeldir.
      const vars: GenVars = {
        niche: nicheValue,
        category: opts.category,
        audience: opts.audience,
        platforms: effectivePlatforms,
        budget: opts.budget,
        target_country: opts.marketplace === "turkey" ? "TR" : opts.targetCountry,
        min_score: opts.minScore,
        marketplace: opts.marketplace,
        lang: opts.lang.slice(0, 2) ?? "en",
        use_github_trends: opts.useGithubTrends,
        ...opts.deepSearch,
      };

      void getPreflightFn({ data: {} })
        .then((report) => {
          const blocking = blockingSetupIssues(report);
          if (blocking.length === 0) {
            pipeline.mutate(vars);
            return;
          }
          // Kalıcı iş kaydı kurulumu yok (servis rolü/migration): aramayı
          // ENGELLEME. Kazıma + sert filtre veritabanı olmadan da çalışır;
          // kullanıcı boş ekran yerine gerçek, ölçülmüş ürün satırları görür.
          setFallbackNotice(
            "Kalıcı iş kaydı kurulumu tamam değil; arama canlı kaynaklardan ölçülerek yapılıyor. AI Konsey koşmayacak.",
          );
          setSearchError(null);
          setStalled(false);
          measured.mutate({ ...vars, requestId: crypto.randomUUID() });
        })
        .catch(() => {
          // Denetim alınamazsa eski yolla devam: kontrol, aramayı ASLA engellemez.
          pipeline.mutate(vars);
        });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      opts.platforms,
      opts.effectiveCountry,
      opts.engine,
      opts.t,
      opts.profileCredits,
      opts.profileIsSuccess,
      opts.category,
      opts.audience,
      opts.budget,
      opts.targetCountry,
      opts.minScore,
      opts.marketplace,
      opts.lang,
      opts.useGithubTrends,
      opts.deepSearch,
      opts.pushRecent,
      opts.onNeedUpgrade,
      opts.niche,
      armSafetyTimer,
      searching,
      gen,
    ],
  );

  useEffect(() => {
    return () => {
      if (searchSafetyTimerRef.current) clearTimeout(searchSafetyTimerRef.current);
    };
  }, []);

  /**
   * SAYFA YENİLENİNCE BEKLEYEN KOŞUYU SÜRDÜR.
   *
   * Ölçülen hata: kullanıcı ekranda "Analiz sunucuda çalışmaya devam ediyor…
   * sayfayı kapatıp birazdan geri dönebilirsin" yazısını YARIM SAAT gördü.
   * Bu davet işe yaramıyordu: `runId` yalnız yoklama döngüsünün yerel
   * değişkeniydi, döngü bittiğinde kayboluyordu. Sayfa yenilendiğinde
   * istemci yeni bir döngü açmıyor, terminal durumu hiç okunmuyor ve
   * `stillRunning` bayrağı da kaybolduğu için kullanıcı ne ürün ne de hata
   * görüyordu — yalnızca dönen bir yazı.
   *
   * DÜZELTME: koşu kimliği `localStorage`'da durur ve sayfa yüklendiğinde
   * terminal duruma kadar yeniden yoklanır. Böylece mesaj verilen söz tutulur.
   */
  useEffect(() => {
    const stored = readStoredRun();
    if (!stored) return;
    // Çok eski bir kayıt (sunucu watchdog'u çoktan devreye girmiş olmalı):
    // istemci onu sürdürmez, doğrudan sunucunun dürüst hatasını okur.
    if (Date.now() - stored.startedAt > PIPELINE_HARD_CAP_MS + SAFETY_GRACE_MS) {
      writeStoredRun(null);
      return;
    }

    let cancelled = false;
    setSearchAttempt(stored.vars.niche);
    setStillRunning(true);
    setDiscoveryPipelineActive(true);
    // `pipeline` henüz tanımlı değil — yalnız YOKLAMA yapacağımız için
    // `getDiscoveryRunFn`i doğrudan kullanırız (döngüyü çalıştırmadan).
    const poll = async () => {
      while (!cancelled) {
        try {
          const state = await getDiscoveryRunFn({ data: { runId: stored.runId } });
          if (cancelled) return;
          if (!state.ok) break;
          setScanStats(state.stats ?? null);
          setScanStatus(state.status as ProductDiscoveryStatus);
          setScanStep(state.step ?? null);
          if (state.status === "failed") {
            writeStoredRun(null);
            setStillRunning(false);
            setDiscoveryPipelineActive(false);
            qc.invalidateQueries({ queryKey: ["profile"] });
            setSearchError({
              kind: "server",
              title: "Arama motoru çalışamadı",
              body: describeDiscoveryFailure(state.error ?? "pipeline_failed"),
              hint: hintsForFailure(state.error ?? "pipeline_failed"),
              niche: stored.vars.niche,
            });
            return;
          }
          if (state.status === "completed") {
            const rows = state.result?.products ?? [];
            writeStoredRun(null);
            setStillRunning(false);
            setDiscoveryPipelineActive(false);
            qc.invalidateQueries({ queryKey: ["profile"] });
            if (rows.length > 0) {
              const products = attachWinnerScores(toWinningProducts(rows, rows));
              opts.onResults(products, [], null);
              toast.success(`${products.length} ürün 14 ajan konsesiyle seçildi.`);
            } else {
              setSearchError({
                kind: "unknown",
                title: "Bu nişte ölçülebilir ürün bulunamadı",
                body: describeDiscoveryFailure("empty_result"),
                hint: "",
                niche: stored.vars.niche,
              });
            }
            return;
          }
        } catch {
          // Ağ tekrarı: sessizce yeniden dene, koşu sunucuda yaşıyor.
        }
        await new Promise((resolve) => setTimeout(resolve, PIPELINE_BACKGROUND_POLL_MS));
      }
    };
    void poll();
    return () => {
      cancelled = true;
    };
    // Kasıtlı olarak yalnız bir kez: koşu kimliği mount'ta bir kez okunur.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    searching,
    /** Ön sonuç ekranda, hat hâlâ sürüyor (sonuç listesini gösterir). */
    enriching,
    /** AI Konsey karne turu hâlâ bekleniyor (yalnızca dürüst durum rozetini açar). */
    councilPending,
    fallbackNotice,
    searchError,
    searchAttempt,
    stalled,
    /** Hat sunucuda çalışmaya devam ediyor — hata değil, bilgi durumu. */
    stillRunning,
    /** İlk adımın GERÇEK kaynak/filtre raporu; yoksa null (uydurulmaz). */
    scanStats,
    scanStatus,
    scanStep,
    gen,
    runSearch,
    setSearchError,
    setStalled,
  };
}
