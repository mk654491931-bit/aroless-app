// Sunucu girişi — 504'ü kapatan kesme noktasının GERÇEKTEN bağlı olduğunun kanıtı.
//
// Bu testler saf fonksiyonları değil, `src/server.ts` giriş noktasını çağırır:
// böylece "fonksiyon doğru hesaplıyor ama sunucuya bağlanmamış" hatası
// yakalanır. `/health` yolu kasıtlı seçildi; uygulama runtime'ını (TanStack
// server-entry) yüklemez, dolayısıyla test hızlı ve bağımsızdır.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import serverEntry from "./server";

// /health artık büyüme motoru için veritabanına bakar. Testler ağa çıkmasın:
// Supabase anahtarları boş → blok anında `note` ile döner (davranış ayrıca
// growth-health.test.ts içinde sahte istemciyle test edilir).
beforeEach(() => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("VITE_SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function healthRequest(): Request {
  return new Request("https://aroless.tech/health");
}

describe("sunucu girişi / /health", () => {
  it("kalıcı/dev süreçte global kesmenin KAPALI olduğunu bildirir", async () => {
    // Dev sunucusu ve Render kalıcıdır; orada 45 sn'lik global bir tavan uzun
    // analizleri haksız yere keserdi.
    vi.stubEnv("NITRO_PRESET", "node-server");
    vi.stubEnv("VERCEL", "");
    const res = await serverEntry.fetch(healthRequest(), {}, {});
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      requestDeadlineMs: number | null;
      serverless: boolean;
    };
    expect(body.serverless).toBe(false);
    expect(body.requestDeadlineMs).toBeNull();
  });

  it("Vercel'de 504'ü kapatan kesme noktasını bildirir", async () => {
    // Üç girdiyi de sabitliyoruz: ortam değişkenlerinden bağımsız, deterministik
    // bir doğrulama olsun (aksi halde çalışma alanındaki bir değişken testi
    // sessizce zayıflatabilirdi).
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_URL", "aroless.vercel.app");
    vi.stubEnv("NITRO_PRESET", "vercel");
    vi.stubEnv("VERCEL_FUNCTION_MAX_DURATION", "300");

    const res = await serverEntry.fetch(healthRequest(), {}, {});
    const body = (await res.json()) as {
      requestDeadlineMs: number | null;
      platformSeconds: number;
      serverless: boolean;
    };

    expect(body.serverless).toBe(true);
    expect(body.requestDeadlineMs).toBe(292_000);
    // Sözleşme: yanıt, platform işi öldürmeden ÖNCE çıkmalı.
    expect(body.requestDeadlineMs!).toBeLessThan(body.platformSeconds * 1000);
  });

  it("daraltılmış fonksiyon limitini de izler (eski 60 sn kurulumu)", async () => {
    // `VERCEL_FUNCTION_MAX_DURATION=60` kalmış bir projede kesme noktası 52 sn
    // olur. Yanlış olsa da tutarlıdır: hat 44 sn alır ve 504 üretilmez.
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("NITRO_PRESET", "vercel");
    vi.stubEnv("VERCEL_FUNCTION_MAX_DURATION", "60");
    const res = await serverEntry.fetch(healthRequest(), {}, {});
    const body = (await res.json()) as { requestDeadlineMs: number | null };
    expect(body.requestDeadlineMs).toBe(52_000);
  });

  it("sağlık yanıtı sır sızdırmaz ve önbellek durumunu raporlar", async () => {
    const res = await serverEntry.fetch(healthRequest(), {}, {});
    const text = JSON.stringify(await res.json());
    expect(text).toContain("caches");
    expect(text).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}/); // JWT benzeri parça yok
    expect(res.headers.get("cache-control")).toContain("no-store");
  });

  it("ürün kaynağı anahtarlarını var/yok olarak raporlar, değer sızdırmaz", async () => {
    vi.stubEnv("SERPER_API_KEY", "health-source-secret");
    vi.stubEnv("BESTBUY_API_KEY", "");
    vi.stubEnv("YOUTUBE_API_KEY", "");
    const res = await serverEntry.fetch(healthRequest(), {}, {});
    const text = JSON.stringify(await res.json());

    expect(text).toContain("sourceKeys");
    expect(text).toContain("google-shopping");
    expect(text).not.toContain("health-source-secret");
  });

  it("büyüme motoru bloğu takip kuyruğu, ölçülmüş radar ve SEO durumunu raporlar", async () => {
    // Supabase anahtarları yok: /health yine 200 döner, alanlar null ve note açıklar.
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    // SEO env'leri de yok: eksik adlar tek tek yazılır.
    vi.stubEnv("GSC_SERVICE_ACCOUNT_EMAIL", "");
    vi.stubEnv("GSC_PRIVATE_KEY", "");
    vi.stubEnv("GSC_SITE_URL", "");
    vi.stubEnv("INDEXNOW_KEY", "");
    const res = await serverEntry.fetch(healthRequest(), {}, {});
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      growth?: {
        ok: boolean;
        note: string | null;
        followups: { pending: number | null; scheduled: number | null; lastSentAt: string | null };
        radar: { measuredRows: number | null; latestDay: string | null; lookbackDays: number };
        seo: {
          ok: boolean;
          searchConsole: {
            configured: boolean;
            missing: string[];
            fetchedAt: string | null;
            pages: number | null;
            queries: number | null;
            note: string | null;
          };
          indexNow: {
            configured: boolean;
            missing: string[];
            lastSubmittedAt: string | null;
            lastSubmittedCount: number | null;
            note: string | null;
          };
        };
      };
    };
    expect(body.growth).toBeTruthy();
    expect(body.growth!.followups).toMatchObject({ pending: null, scheduled: null, lastSentAt: null });
    expect(body.growth!.radar).toMatchObject({ measuredRows: null, latestDay: null, lookbackDays: 21 });
    expect(body.growth!.seo.searchConsole).toMatchObject({
      configured: false,
      missing: ["GSC_SERVICE_ACCOUNT_EMAIL", "GSC_PRIVATE_KEY", "GSC_SITE_URL"],
      fetchedAt: null,
      pages: null,
      queries: null,
    });
    expect(body.growth!.seo.searchConsole.note).toContain("GSC_SERVICE_ACCOUNT_EMAIL");
    expect(body.growth!.seo.indexNow).toMatchObject({
      configured: false,
      missing: ["INDEXNOW_KEY"],
      lastSubmittedAt: null,
      lastSubmittedCount: null,
    });
    expect(body.growth!.seo.indexNow.note).toContain("INDEXNOW_KEY");
    expect(body.growth!.ok).toBe(false);
    expect(body.growth!.note).toContain("eksik");
  });

  it("/health SEO durumunu raporlar ama anahtar DEĞERLERİNİ sızdırmaz", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("GSC_SERVICE_ACCOUNT_EMAIL", "svc-sentinel@example.com");
    vi.stubEnv("GSC_PRIVATE_KEY", "gsc-private-sentinel");
    vi.stubEnv("GSC_SITE_URL", "sc-domain:sentinel.example");
    vi.stubEnv("INDEXNOW_KEY", "indexnow-sentinel-123");
    const res = await serverEntry.fetch(healthRequest(), {}, {});
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      growth: {
        seo: {
          searchConsole: { configured: boolean; missing: string[] };
          indexNow: { configured: boolean; missing: string[] };
        };
      };
    };
    expect(json.growth.seo.searchConsole).toMatchObject({ configured: true, missing: [] });
    expect(json.growth.seo.indexNow).toMatchObject({ configured: true, missing: [] });
    const text = JSON.stringify(json);
    expect(text).not.toContain("svc-sentinel@example.com");
    expect(text).not.toContain("gsc-private-sentinel");
    expect(text).not.toContain("sc-domain:sentinel.example");
    expect(text).not.toContain("indexnow-sentinel-123");
  });

  it("AI havuzu sayaçlarını raporlar, anahtar değeri sızdırmaz", async () => {
    const res = await serverEntry.fetch(healthRequest(), {}, {});
    const body = (await res.json()) as {
      aiPool?: {
        total: number;
        configured: number;
        available: number;
        byGroup: Record<string, { configured: number; available: number }>;
      };
    };
    expect(body.aiPool).toBeTruthy();
    expect(body.aiPool!.configured).toBe(body.aiPool!.total);
    expect(typeof body.aiPool!.available).toBe("number");
    // Yalnız grup adları ve sayılar; gizli anahtar metni yok.
    for (const group of Object.keys(body.aiPool!.byGroup)) {
      expect(group).toMatch(/^[a-z_]+$/);
    }
    expect(JSON.stringify(body.aiPool)).not.toMatch(/[A-Za-z0-9_-]{32,}/);
  });
});
