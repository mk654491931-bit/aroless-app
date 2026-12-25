/**
 * GET /api/cron/radar-refresh — GÜNLÜK BAKIM İŞİ (Vercel cron).
 *
 * ÜÇ İŞ, TEK ZAMANLAMA:
 *   1. Meta Conversions API outbox'ı işlenir (başarısız `Purchase` gönderimleri
 *      üstel geri çekilmeyle yeniden denenir) ve saklama sınırı temizlenir.
 *   1b. Büyüme motoru: hesaplayıcı kayıtlarının takip e-postaları gönderilir
 *      (zamanı gelen adım, en fazla 40 kayıt; gönderim başarısızsa ertesi gün
 *      yeniden denenir). `?job=followups` yalnız bu işi koşar.
 *   1c. Günün yükselen ve kârlı ürünü (radar tazelemeden SONRA): talebi
 *      ÖLÇÜLMÜŞ ve artan, tahmini marjı eşiğin üstündeki ürünlerden daha önce
 *      gönderilmemiş TEK ürün e-posta ile gider; her ürün en fazla bir kez.
 *      `?job=daily-product` yalnız bu işi koşar.
 *   1d. Müşteri Avcısı (radar/resimden BAĞIMSIZ, her gün): herkese açık
 *      kaynaklardan (Reddit, Hacker News, Bluesky) yüksek niyetli satıcı
 *      adayları bulunur, puanlanır, herkese açık iş iletişim adresine kişiye
 *      özel kısa e-posta gider (günlük tavanlı, çıkış bağlantılı), 4 gün sonra
 *      tek takip yapılır ve sahibe günlük özet e-postası gider. Otomatik
 *      gönderim varsayılan AÇIKTIR ve giriş/makbuz e-postalarından ayrı
 *      gönderen adresi kullanılır (`HUNTER_FROM_EMAIL`). Günlük hedef en az
 *      95 yeni adaydır; hedef dolmadıysa `/api/cron/hunter` koşuları gün boyu
 *      keşfi sürdürür.
 *      `?job=hunter` yalnız bu işi koşar; aynı gün elle gerçek koşu için
 *      `&force=1` eklenir.
 *   2. Radar günde bir kez tazelenir ve `trend_alert` açık kullanıcılara TEK
 *      özet bildirim yazar (kota koruması).
 *   3. SEO büyümesi (radar tazelemeden SONRA): Search Console'dan gerçek arama
 *      sorguları çekilip `growth_state`e yazılır ve içeriği değişen
 *      `/kazanan-urun` adresleri IndexNow'a bildirilir. `?job=seo-growth`
 *      yalnız bu işi koşar (elle test için).
 *   4. Instagram Reels taslakları (en son): bugün için TR + EN video taslağı
 *      üretilir, videolar JSON2Video'da hazırlanır ve onay e-postası gider.
 *      Paylaşım OTOMATİK DEĞİLDİR; onay sayfasındaki düğmeyle yapılır.
 *      `?job=social` yalnız bu işi koşar.
 *   5. Haftalık video karnesi (pazartesi): son 7 günün video başına ziyaret ve
 *      kayıt özeti e-posta ile gelir. `?job=video-report` hafta gününe bakmadan
 *      koşar (elle test).
 *
 * SIRA ÖNEMLİ: outbox işi ÖNCE ve kendi try/catch'inde koşar. Radar tarafı
 * hata verse bile CAPI kuyruğu işlenmiş olur. `?job=meta-capi` yalnız kuyruğu
 * işler (radar kotası harcamadan elle tekrar deneme için).
 *
 * NEDEN AYRI CRON YOK: Vercel Hobby cron'u günde 1 kez koşar; ikinci bir iş
 * ek frekans kazandırmaz, yalnız yapılandırma yüzeyini büyütürdü. Ayrıca her
 * `transaction.completed` webhook'u kendi kaydını hemen dener; buradaki koşu
 * kaçırılanlar için güvenlik ağıdır.
 *
 * VERCEL HOBBY GERÇEKLERİ (doğrulandı, 2026): cron var, proje başına 100 iş,
 * **en sık günde 1 kez**, saat ±59 dk sapabilir, başarısız koşu TEKRAR DENENMEZ,
 * fonksiyon tavanı 300 sn. Bu yüzden iki iş de idempotenttir ve AI kotası
 * harcamaz.
 *
 * GÜVENLİK: `CRON_SECRET` (ya da `JOB_WORKER_SECRET`) tanımlı DEĞİLSE uç 503
 * döner ve NEDENİNİ adıyla yazar; sır varken yalnız `Authorization: Bearer`
 * veya `x-cron-secret` eşleşirse çalışır.
 */
import { createFileRoute } from "@tanstack/react-router";

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function run(request: Request): Promise<Response> {
  const { cronAuthorized, cronConfigured, cronSecretNames } = await import("@/lib/cron-auth");

  if (!cronConfigured()) {
    return json(
      {
        ok: false,
        error: "cron_not_configured",
        message:
          "Zamanlanmış iş için CRON_SECRET (veya JOB_WORKER_SECRET) tanımlı olmalı. Vercel cron bu sırrı `Authorization: Bearer` başlığıyla gönderir.",
      },
      503,
    );
  }
  if (!cronAuthorized(request.headers)) {
    return json({ ok: false, error: "forbidden" }, 403);
  }

  const url = new URL(request.url);
  const requested = (url.searchParams.get("countries") ?? "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  const onlyMetaCapi = url.searchParams.get("job") === "meta-capi";
  const started = Date.now();

  // --- 1) Meta CAPI outbox (radar hatasından BAĞIMSIZ) -------------------
  let metaCapi: Record<string, unknown> | null = null;
  try {
    const { createSupabaseMetaCapiOutbox } = await import("@/lib/meta-capi-outbox.server");
    const outbox = createSupabaseMetaCapiOutbox();
    // Her olay en fazla 10 sn sürebilir. Vercel'in 300 sn fonksiyon tavanı
    // içinde radar işine de yer kalsın diye: en fazla 25 kayıt VE en fazla
    // 60 sn. Meta sağlıklıyken 25 kayıt saniyeler içinde biter; yavaş/hatalı
    // yanıtlarda süre bütçesi radar işini korur.
    const drained = await outbox.drain(25, { deadlineMs: 60_000 });
    const cleaned = await outbox.cleanup();
    metaCapi = { ...drained, cleaned };
  } catch (err) {
    // Outbox tablosu/migration henüz yoksa radar işi YİNE koşmalıdır.
    console.warn(
      "[cron] Meta CAPI outbox işlenemedi:",
      err instanceof Error ? err.message : String(err),
    );
    metaCapi = { error: "outbox_failed" };
  }

  if (onlyMetaCapi) {
    return json({
      ok: true,
      metaCapi,
      secrets: cronSecretNames(process.env),
      ms: Date.now() - started,
    });
  }

  // --- 1d) Müşteri Avcısı (günlük yeni müşteri adayları; radar hatasından BAĞIMSIZ) --
  const onlyHunter = url.searchParams.get("job") === "hunter";
  const forceHunter = url.searchParams.get("force") === "1";
  const runHunter = async (
    budgetMs: number,
    digest: "auto" | "always",
  ): Promise<Record<string, unknown>> => {
    try {
      const { runCustomerHunter } = await import("@/lib/growth/hunter.server");
      return {
        ...(await runCustomerHunter({
          force: forceHunter,
          timeBudgetMs: budgetMs,
          digest,
        })),
      };
    } catch (err) {
      console.warn(
        "[cron] Müşteri Avcısı işi işlenemedi:",
        err instanceof Error ? err.message : String(err),
      );
      return { ok: false, error: "hunter_failed" };
    }
  };
  if (onlyHunter) {
    return json({
      ok: true,
      hunter: await runHunter(240_000, "always"),
      secrets: cronSecretNames(process.env),
      ms: Date.now() - started,
    });
  }

  // --- 1b) Hesaplayıcı takip serisi (radar hatasından BAĞIMSIZ) ----------
  const onlyFollowups = url.searchParams.get("job") === "followups";
  const onlySeoGrowth = url.searchParams.get("job") === "seo-growth";
  const onlySocial = url.searchParams.get("job") === "social";
  const onlyDailyProduct = url.searchParams.get("job") === "daily-product";
  const onlyVideoReport = url.searchParams.get("job") === "video-report";
  let followups: Record<string, unknown> | null = null;
  try {
    const { runCalculatorFollowups } = await import("@/lib/growth/followup.server");
    followups = { ...(await runCalculatorFollowups()) };
  } catch (err) {
    console.warn(
      "[cron] Hesaplayıcı takip serisi işlenemedi:",
      err instanceof Error ? err.message : String(err),
    );
    followups = { error: "followups_failed" };
  }

  if (onlyFollowups) {
    return json({
      ok: true,
      followups,
      secrets: cronSecretNames(process.env),
      ms: Date.now() - started,
    });
  }

  // --- 3) SEO büyümesi (Search Console + IndexNow; radar/resimden bağımsız) --
  const runSeo = async (): Promise<Record<string, unknown> | null> => {
    try {
      const { runSeoGrowth } = await import("@/lib/growth/seo-growth.server");
      return { ...(await runSeoGrowth()) };
    } catch (err) {
      console.warn(
        "[cron] SEO büyüme işi işlenemedi:",
        err instanceof Error ? err.message : String(err),
      );
      return { error: "seo_growth_failed" };
    }
  };

  if (onlySeoGrowth) {
    return json({
      ok: true,
      seoGrowth: await runSeo(),
      secrets: cronSecretNames(process.env),
      ms: Date.now() - started,
    });
  }

  // --- 3b) Instagram Reels taslakları (onaylı paylaşım; radar/resimden bağımsız) --
  const runSocial = async (): Promise<Record<string, unknown>> => {
    try {
      const { runSocialDrafts } = await import("@/lib/growth/social-drafts.server");
      return { ...(await runSocialDrafts()) };
    } catch (err) {
      console.warn(
        "[cron] Sosyal taslak işi işlenemedi:",
        err instanceof Error ? err.message : String(err),
      );
      return { ok: false, error: "social_drafts_failed" };
    }
  };

  if (onlySocial) {
    return json({
      ok: true,
      social: await runSocial(),
      secrets: cronSecretNames(process.env),
      ms: Date.now() - started,
    });
  }

  // --- 3bd) Günün yükselen ve kârlı ürünü (günlük e-posta; radar/resimden bağımsız) --
  const runDailyProductJob = async (): Promise<Record<string, unknown>> => {
    try {
      const { runDailyProduct } = await import("@/lib/growth/daily-product.server");
      return { ...(await runDailyProduct()) };
    } catch (err) {
      console.warn(
        "[cron] Günün ürünü işi işlenemedi:",
        err instanceof Error ? err.message : String(err),
      );
      return { ok: false, error: "daily_product_failed" };
    }
  };

  if (onlyDailyProduct) {
    return json({
      ok: true,
      dailyProduct: await runDailyProductJob(),
      secrets: cronSecretNames(process.env),
      ms: Date.now() - started,
    });
  }

  // --- 3c) Haftalık video karnesi (pazartesi; elle test için force) ----------
  const runVideoReport = async (force: boolean): Promise<Record<string, unknown>> => {
    try {
      const { runWeeklyVideoReport } = await import("@/lib/growth/video-report.server");
      return { ...(await runWeeklyVideoReport({ force })) };
    } catch (err) {
      console.warn(
        "[cron] Haftalık video karnesi işlenemedi:",
        err instanceof Error ? err.message : String(err),
      );
      return { ok: false, error: "video_report_failed" };
    }
  };

  if (onlyVideoReport) {
    return json({
      ok: true,
      videoReport: await runVideoReport(true),
      secrets: cronSecretNames(process.env),
      ms: Date.now() - started,
    });
  }

  // Müşteri Avcısı: radar tazelemesinden ve diğer işlerden bağımsız koşar;
  // radar hata verse bile günlük müşteri avı tamamlanmış olur. Ana iş
  // diğer görevlere süre bırakmak için daha kısa bütçeyle koşar; günlük
  // hedef dolmadıysa gün içindeki `/api/cron/hunter` koşuları devam eder.
  // Ana günlük koşu özeti HER GÜN mutlaka bir kez gönderir (`digest: "always"`).
  const hunter = await runHunter(90_000, "always");

  const { runRadarRefresh } = await import("@/lib/radar-refresh.server");
  try {
    const result = await runRadarRefresh({ countries: requested.length ? requested : undefined });
    // Radar yazıldıktan SONRA: yeni ölçülmüş günün sayfaları değiştiyse IndexNow bilir.
    const seoGrowth = await runSeo();
    // Radar yazıldıktan SONRA: bugünün ölçülmüş satırlarından yeni ürün seçilir.
    const dailyProduct = await runDailyProductJob();
    // En son: iki video render'ı bekleme bütçesi (fonksiyon tavanı 300 sn).
    const social = await runSocial();
    // Haftalık karne yalnız pazartesi gönderilir; diğer günlerde iş yapmaz.
    const videoReport = await runVideoReport(false);
    return json({
      ...result,
      metaCapi,
      followups,
      hunter,
      seoGrowth,
      dailyProduct,
      social,
      videoReport,
      secrets: cronSecretNames(process.env),
      ms: Date.now() - started,
    });
  } catch (err) {
    return json(
      {
        ok: false,
        error: "refresh_failed",
        message: err instanceof Error ? err.message.slice(0, 200) : "bilinmeyen hata",
        metaCapi,
        followups,
        hunter,
        ms: Date.now() - started,
      },
      500,
    );
  }
}

export const Route = createFileRoute("/api/cron/radar-refresh")({
  server: {
    handlers: {
      // Vercel cron GET atar; elle tetikleme için POST da aynı kapıdan geçer.
      GET: async ({ request }) => run(request),
      POST: async ({ request }) => run(request),
    },
  },
});
