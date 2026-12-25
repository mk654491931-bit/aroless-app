/**
 * /health BÜYÜME MOTORU BÖLÜMÜ TESTİ.
 *
 * Kilitlenen sözleşme: tek istekte takip kuyruğunda bekleyen kayıt sayısı, son
 * gönderim zamanı, ÖLÇÜLMÜŞ radar satırı sayısı ve SEO durumu (Search Console
 * yapılandırıldı mı, eksik env adları, son çekim zamanı, sayfa/sorgu sayısı;
 * IndexNow yapılandırıldı mı, son gönderim zamanı, gönderilen adres sayısı)
 * görünür. `estimated` radar satırı sayılmaz. Migration yoksa /health çökmez;
 * neden `note` alanında yazar. Sır değerleri çıktıya sızmaz.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Result = { data?: unknown; count?: number | null; error?: { message: string } | null };

type Call = { table: string; cols: string; opts?: { count?: string; head?: boolean }; filters: string[] };

const h = vi.hoisted(() => ({
  due: { count: 4, error: null } as Result,
  scheduled: { count: 9, error: null } as Result,
  last: { data: [{ followup_last_sent_at: "2026-12-18T06:00:00.000Z" }], error: null } as Result,
  radar: { data: [] as unknown[], error: null } as Result,
  growthState: { data: [] as unknown[], error: null } as Result,
  calls: [] as Call[],
}));

function resolveQuery(table: string, info: Call): Result {
  h.calls.push({ table, cols: info.cols, opts: info.opts, filters: [...info.filters] });
  if (table === "calculator_leads") {
    if (info.cols.includes("followup_last_sent_at")) return h.last;
    if (info.opts?.head) {
      return info.filters.some((f) => f.startsWith("lte:")) ? h.due : h.scheduled;
    }
    return { data: [], error: null };
  }
  if (table === "radar_items") return h.radar;
  if (table === "growth_state") return h.growthState;
  return { data: [], error: null };
}

const fakeClient = vi.hoisted(() => ({
  from(table: string) {
    const info: Call = { table, cols: "", filters: [] };
    const b: Record<string, unknown> = {
      select(cols: string, opts?: { count?: string; head?: boolean }) {
        info.cols = cols;
        info.opts = opts;
        return b;
      },
      is(c: string) {
        info.filters.push(`is:${c}`);
        return b;
      },
      not(c: string) {
        info.filters.push(`not:${c}`);
        return b;
      },
      lt(c: string) {
        info.filters.push(`lt:${c}`);
        return b;
      },
      lte(c: string) {
        info.filters.push(`lte:${c}`);
        return b;
      },
      gte(c: string) {
        info.filters.push(`gte:${c}`);
        return b;
      },
      in(c: string) {
        info.filters.push(`in:${c}`);
        return b;
      },
      order() {
        return b;
      },
      limit() {
        return b;
      },
      then(resolve: (v: Result) => unknown, reject: (e: unknown) => unknown) {
        return Promise.resolve(resolveQuery(table, info)).then(resolve, reject);
      },
    };
    return b;
  },
}));

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: fakeClient }));

import { growthHealth, GROWTH_HEALTH_LOOKBACK_DAYS } from "@/lib/growth/growth-health.server";
import { tokenFingerprint } from "@/lib/growth/instagram";

const NOW = Date.parse("2026-12-19T06:30:00Z");

const measuredRow = (day: string, source: string, momentum: number) => ({
  day,
  payload: { keyword: "neck fan", trend_source: source, trend_momentum_pct: momentum, series: [1, 2] },
});

const SEO_SNAPSHOT = {
  fetchedAt: "2026-12-19T05:00:00.000Z",
  days: 28,
  siteUrl: "sc-domain:aroless.tech",
  totalRows: 42,
  pages: [
    {
      slug: "tasinabilir-boyun-fani",
      path: "/kazanan-urun/tasinabilir-boyun-fani",
      clicks: 3,
      impressions: 150,
      ctr: 0.02,
      position: 10.5,
      queries: [{}, {}, {}],
      opportunities: [{}],
      updatedAt: "2026-12-19T05:00:00.000Z",
    },
    {
      slug: "celik-termos-bardak",
      path: "/kazanan-urun/celik-termos-bardak",
      clicks: 1,
      impressions: 40,
      ctr: 0.025,
      position: 14,
      queries: [{}],
      opportunities: [],
      updatedAt: "2026-12-19T05:00:00.000Z",
    },
  ],
  unmappedQueries: [],
};

const INDEXNOW_STATE = {
  submittedAt: "2026-12-19T05:01:00.000Z",
  submittedCount: 3,
  urls: {
    "https://aroless.tech/kazanan-urun": "aaaa",
    "https://aroless.tech/kazanan-urun/tasinabilir-boyun-fani": "bbbb",
  },
};

beforeEach(() => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-key");
  vi.stubEnv("GSC_SERVICE_ACCOUNT_EMAIL", "svc@test.iam.gserviceaccount.com");
  vi.stubEnv("GSC_PRIVATE_KEY", "test-private-pem-value");
  vi.stubEnv("GSC_SITE_URL", "sc-domain:aroless.tech");
  vi.stubEnv("INDEXNOW_KEY", "test-indexnow-key-123");
  vi.stubEnv("JSON2VIDEO_API_KEY", "j2v-secret-key");
  vi.stubEnv("INSTAGRAM_BUSINESS_ACCOUNT_ID", "17841400000000000");
  vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "ig-secret-token");
  vi.stubEnv("INSTAGRAM_TOKEN_ISSUED_AT", "");
  vi.stubEnv("SOCIAL_APPROVAL_SECRET", "test-social-secret");
  h.growthState = {
    data: [
      { key: "growth:seo:queries:v1", payload: SEO_SNAPSHOT },
      { key: "growth:indexnow:v1", payload: INDEXNOW_STATE },
    ],
    error: null,
  };
  h.due = { count: 4, error: null };
  h.scheduled = { count: 9, error: null };
  h.last = { data: [{ followup_last_sent_at: "2026-12-18T06:00:00.000Z" }], error: null };
  h.radar = {
    data: [
      measuredRow("2026-12-19", "google-trends", 12),
      measuredRow("2026-12-18", "wikipedia-views", 8),
      { day: "2026-12-18", payload: { keyword: "x", trend_source: "estimated", trend_momentum_pct: 99 } },
      { day: "2026-12-17", payload: null },
    ],
    error: null,
  };
  h.calls.length = 0;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("growthHealth — /health büyüme motoru bloğu", () => {
  it("cron sırlarının yalnız ADLARINI ve Vercel cron hazır olup olmadığını döner", async () => {
    vi.stubEnv("CRON_SECRET", "");
    vi.stubEnv("JOB_WORKER_SECRET", "worker-secret");
    const workerOnly = await growthHealth({ now: NOW });
    expect(workerOnly.cron.configured).toBe(true);
    expect(workerOnly.cron.secrets).toEqual(["JOB_WORKER_SECRET"]);
    expect(workerOnly.cron.vercelCronReady).toBe(false);
    expect(workerOnly.cron.fingerprints["JOB_WORKER_SECRET"]).toMatch(/^[0-9a-f]{8}$/);

    vi.stubEnv("CRON_SECRET", "cron-secret");
    const both = await growthHealth({ now: NOW });
    expect(both.cron.configured).toBe(true);
    expect(both.cron.secrets).toEqual(["CRON_SECRET", "JOB_WORKER_SECRET"]);
    expect(both.cron.vercelCronReady).toBe(true);
    expect(Object.keys(both.cron.fingerprints)).toEqual(["CRON_SECRET", "JOB_WORKER_SECRET"]);
    expect(both.cron.fingerprints["CRON_SECRET"]).not.toBe(
      both.cron.fingerprints["JOB_WORKER_SECRET"],
    );
    // Değerler yanıta sızmaz.
    expect(JSON.stringify(both)).not.toContain("cron-secret");
    expect(JSON.stringify(both)).not.toContain("worker-secret");
  });

  it("bekleyen kayıt, açık seri, son gönderim ve ölçülmüş radar satırı sayısını döner", async () => {
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(true);
    expect(res.note).toBeNull();
    expect(res.followups).toEqual({
      pending: 4,
      scheduled: 9,
      lastSentAt: "2026-12-18T06:00:00.000Z",
      note: null,
    });
    expect(res.radar).toEqual({
      lookbackDays: GROWTH_HEALTH_LOOKBACK_DAYS,
      measuredRows: 2,
      latestDay: "2026-12-19",
      note: null,
    });
    expect(res.seo).toEqual({
      ok: true,
      searchConsole: {
        configured: true,
        missing: [],
        fetchedAt: "2026-12-19T05:00:00.000Z",
        pages: 2,
        queries: 4,
        note: null,
      },
      indexNow: {
        configured: true,
        missing: [],
        lastSubmittedAt: "2026-12-19T05:01:00.000Z",
        // Son gönderim adedi 3; kayıtlı adres sayısı (2) DEĞİL.
        lastSubmittedCount: 3,
        note: null,
      },
      note: null,
    });
    const seoCall = h.calls.find((c) => c.table === "growth_state");
    expect(seoCall).toBeTruthy();
    expect(seoCall!.filters).toContain("in:key");

    // Kuyruk sorgusu doğru süzgeçlerle kurulmuş (çıkış yapan ve biten hariç).
    const queue = h.calls.find((c) => c.table === "calculator_leads" && c.opts?.head && c.filters.includes("lte:followup_next_at"));
    expect(queue).toBeTruthy();
    expect(queue!.filters).toEqual(
      expect.arrayContaining([
        "is:unsubscribed_at",
        "not:followup_next_at",
        "lt:followup_step",
        "lte:followup_next_at",
      ]),
    );
    const radarCall = h.calls.find((c) => c.table === "radar_items");
    expect(radarCall!.filters.some((f) => f.startsWith("gte:day"))).toBe(true);
  });

  it("estimated veya boş payload'lı satırlar ölçülmüş sayılmaz; hiç ölçüm yoksa latestDay null olur", async () => {
    h.radar = {
      data: [
        { day: "2026-12-19", payload: { trend_source: "estimated", trend_momentum_pct: 50 } },
        { day: "2026-12-19", payload: null },
      ],
      error: null,
    };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(true);
    expect(res.radar.measuredRows).toBe(0);
    expect(res.radar.latestDay).toBeNull();
  });

  it("migration uygulanmamışsa çökmez; neden note alanında yazar", async () => {
    h.due = { count: null, error: { message: 'column "followup_step" does not exist' } };
    h.scheduled = { count: null, error: { message: 'column "followup_step" does not exist' } };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(false);
    expect(res.followups.pending).toBeNull();
    expect(res.followups.scheduled).toBeNull();
    expect(res.followups.note).toContain("followup_step");
    // Radar tarafı yine okunur.
    expect(res.radar.measuredRows).toBe(2);
  });

  it("radar okunamazsa measuredRows null olur ve neden yazılır", async () => {
    h.radar = { data: null, error: { message: "permission denied" } };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(false);
    expect(res.radar.measuredRows).toBeNull();
    expect(res.radar.note).toContain("Radar satırları okunamadı");
    expect(res.followups.pending).toBe(4);
  });

  it("Supabase yapılandırılmamışsa hızlı ve açık bir note döner", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(false);
    expect(res.note).toContain("eksik");
    expect(res.followups.pending).toBeNull();
    expect(res.radar.measuredRows).toBeNull();
    expect(h.calls).toHaveLength(0);
    // SEO: env yapılandırılmış ama DB okunamadı → sayaçlar null, neden yazılı.
    expect(res.seo.searchConsole).toMatchObject({ configured: true, pages: null, queries: null, fetchedAt: null });
    expect(res.seo.indexNow).toMatchObject({ configured: true, lastSubmittedCount: null, lastSubmittedAt: null });
    expect(res.seo.note).toContain("SEO durumu okunamadı");
  });

  it("Search Console env eksikse adlarını, IndexNow anahtarı geçersizse nedenini yazar", async () => {
    vi.stubEnv("GSC_SERVICE_ACCOUNT_EMAIL", "");
    vi.stubEnv("GSC_SITE_URL", "");
    vi.stubEnv("INDEXNOW_KEY", "kisa");
    const res = await growthHealth({ now: NOW });

    expect(res.ok).toBe(false);
    expect(res.seo.searchConsole.configured).toBe(false);
    expect(res.seo.searchConsole.missing).toEqual(["GSC_SERVICE_ACCOUNT_EMAIL", "GSC_SITE_URL"]);
    expect(res.seo.searchConsole.note).toContain("GSC_SERVICE_ACCOUNT_EMAIL");
    expect(res.seo.searchConsole.note).toContain("GSC_SITE_URL");
    expect(res.seo.indexNow.configured).toBe(false);
    expect(res.seo.indexNow.missing).toEqual([]);
    expect(res.seo.indexNow.note).toContain("geçersiz");
    expect(res.seo.ok).toBe(false);
    // Kayıtlı veri okunabilir olduğu için sayımlar yine raporlanır.
    expect(res.seo.searchConsole.pages).toBe(2);
    expect(res.seo.searchConsole.queries).toBe(4);
    expect(res.seo.indexNow.lastSubmittedCount).toBe(3);
    // Sır değerleri çıktıya sızmaz.
    const text = JSON.stringify(res);
    expect(text).not.toContain("test-private-pem-value");
    expect(text).not.toContain("test-indexnow-key-123");
  });

  it("INDEXNOW_KEY hiç yoksa eksik env adı INDEXNOW_KEY yazılır", async () => {
    vi.stubEnv("INDEXNOW_KEY", "");
    const res = await growthHealth({ now: NOW });
    expect(res.seo.indexNow.configured).toBe(false);
    expect(res.seo.indexNow.missing).toEqual(["INDEXNOW_KEY"]);
    expect(res.seo.indexNow.note).toContain("INDEXNOW_KEY");
    expect(res.ok).toBe(false);
  });

  it("growth_state okunamazsa (migration yok) çökmez; SEO sayıları null olur ve neden yazılır", async () => {
    h.growthState = { data: null, error: { message: 'relation "public.growth_state" does not exist' } };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(false);
    expect(res.seo.ok).toBe(false);
    expect(res.seo.searchConsole.fetchedAt).toBeNull();
    expect(res.seo.searchConsole.pages).toBeNull();
    expect(res.seo.searchConsole.queries).toBeNull();
    expect(res.seo.indexNow.lastSubmittedAt).toBeNull();
    expect(res.seo.indexNow.lastSubmittedCount).toBeNull();
    expect(res.seo.searchConsole.note).toContain("growth_state");
    expect(res.seo.indexNow.note).toContain("growth_state");
    // Diğer bloklar etkilenmez.
    expect(res.followups.pending).toBe(4);
    expect(res.radar.measuredRows).toBe(2);
  });

  it("daha önce hiç veri çekilmemişse fetchedAt null, sayılar 0 ve ok true olur", async () => {
    h.growthState = { data: [], error: null };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(true);
    expect(res.seo.searchConsole).toMatchObject({ configured: true, fetchedAt: null, pages: 0, queries: 0, note: null });
    expect(res.seo.indexNow).toMatchObject({ configured: true, lastSubmittedAt: null, lastSubmittedCount: null, note: null });
  });

  it("eski IndexNow kaydında gönderim adedi yoksa null raporlanır (kayıtlı adres sayısı uydurulmaz)", async () => {
    h.growthState = {
      data: [
        { key: "growth:seo:queries:v1", payload: SEO_SNAPSHOT },
        {
          key: "growth:indexnow:v1",
          // Eski sürüm: submittedCount alanı yok, 11 kayıtlı adres var.
          payload: { submittedAt: "2026-12-18T05:01:00.000Z", urls: { "https://aroless.tech/a": "x", "https://aroless.tech/b": "y" } },
        },
      ],
      error: null,
    };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(true);
    expect(res.seo.indexNow.lastSubmittedAt).toBe("2026-12-18T05:01:00.000Z");
    expect(res.seo.indexNow.lastSubmittedCount).toBeNull();
  });

  it("social: onay bekleyen sayısı, son paylaşım, son hata ve jetonun kalan günü görünür", async () => {
    const id = "ig-secret-token";
    const hash = await tokenFingerprint(id);
    const base = { locale: "tr", slug: "tasinabilir-boyun-fani", caption: "açıklama" };
    h.growthState = {
      data: [
        { key: "growth:seo:queries:v1", payload: SEO_SNAPSHOT },
        { key: "growth:indexnow:v1", payload: INDEXNOW_STATE },
        {
          key: "growth:social:queue:v1",
          payload: {
            drafts: [
              {
                ...base,
                id: "2026-12-21-tr",
                day: "2026-12-21",
                status: "pending",
                createdAt: "2026-12-21T05:00:00.000Z",
                note: null,
              },
              {
                ...base,
                id: "2026-12-20-en",
                day: "2026-12-20",
                locale: "en",
                status: "published",
                createdAt: "2026-12-20T05:00:00.000Z",
                publishedAt: "2026-12-20T09:15:00.000Z",
                note: null,
              },
              {
                ...base,
                id: "2026-12-19-en",
                day: "2026-12-19",
                locale: "en",
                status: "failed",
                createdAt: "2026-12-19T05:00:00.000Z",
                note: "Video üretilemedi: ig-secret-token reddedildi",
              },
              {
                ...base,
                id: "2026-12-18-tr",
                day: "2026-12-18",
                status: "pending",
                createdAt: "2026-12-18T05:00:00.000Z",
                note: "eski hata",
              },
            ],
          },
        },
        {
          key: "growth:social:token:v1",
          payload: { tokenHash: hash, firstSeenAt: "2026-12-09T06:30:00.000Z" },
        },
      ],
      error: null,
    };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(true);
    expect(res.social.ok).toBe(true);
    expect(res.social.mode).toBe("instagram");
    expect(res.social.missing).toEqual([]);
    expect(res.social.awaitingApproval).toBe(2);
    expect(res.social.lastPublishedAt).toBe("2026-12-20T09:15:00.000Z");
    expect(res.social.lastErrorNote).toContain("2026-12-19-en");
    expect(res.social.lastErrorNote).toContain("***");
    expect(res.social.lastErrorNote).not.toContain(id);
    expect(res.social.instagram).toMatchObject({
      configured: true,
      missing: [],
      // İlk görülme 2026-12-09T06:30Z; +60 gün = 2027-02-07T06:30Z; NOW'a 50 gün.
      tokenDaysLeft: 50,
      tokenExpiresAt: "2027-02-07T06:30:00.000Z",
      tokenEstimateBasis: "first-seen",
      tokenNote: null,
      note: null,
    });
    expect(res.social.video).toEqual({ configured: true, missing: [], note: null });
    expect(res.social.note).toBeNull();
    const text = JSON.stringify(res);
    expect(text).not.toContain(id);
    expect(text).not.toContain("j2v-secret-key");
    expect(text).not.toContain(hash);
  });

  it("social: Instagram bağlı değilse manual mod geçerlidir; video eksikse adıyla uyarır", async () => {
    h.growthState = { data: [], error: null };
    vi.stubEnv("JSON2VIDEO_API_KEY", "");
    vi.stubEnv("INSTAGRAM_BUSINESS_ACCOUNT_ID", "");
    vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "");
    vi.stubEnv("SOCIAL_APPROVAL_SECRET", "");
    vi.stubEnv("CRON_SECRET", "");
    vi.stubEnv("JOB_WORKER_SECRET", "");
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(false);
    expect(res.social.ok).toBe(false);
    // Instagram env'leri ve onay sırrı manual modda gerekmez; yalnız video anahtarı eksik.
    expect(res.social.mode).toBe("manual");
    expect(res.social.missing).toEqual(["JSON2VIDEO_API_KEY"]);
    expect(res.social.instagram.configured).toBe(false);
    expect(res.social.instagram.missing).toEqual([
      "INSTAGRAM_BUSINESS_ACCOUNT_ID",
      "INSTAGRAM_ACCESS_TOKEN",
    ]);
    expect(res.social.video.missing).toEqual(["JSON2VIDEO_API_KEY"]);
    expect(res.social.instagram.tokenDaysLeft).toBeNull();
    // Instagram bağlı olmadığı için bu bir hata notu değildir.
    expect(res.social.instagram.note).toBeNull();
    expect(res.social.video.note).toContain("JSON2VIDEO_API_KEY");
    expect(res.social.note).toContain("JSON2VIDEO_API_KEY");
    // Kuyruk okunabildiği için sayaçlar 0 olur.
    expect(res.social.awaitingApproval).toBe(0);
  });

  it("social: Instagram env'leri yokken manual modda ok true olur; elle gönderilen taslak onay beklemez", async () => {
    vi.stubEnv("INSTAGRAM_BUSINESS_ACCOUNT_ID", "");
    vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "");
    vi.stubEnv("SOCIAL_APPROVAL_SECRET", "");
    vi.stubEnv("CRON_SECRET", "");
    vi.stubEnv("JOB_WORKER_SECRET", "");
    h.growthState = {
      data: [
        {
          key: "growth:social:queue:v1",
          payload: {
            drafts: [
              {
                id: "2026-12-21-tr",
                day: "2026-12-21",
                locale: "tr",
                slug: "tasinabilir-boyun-fani",
                caption: "açıklama",
                status: "manual",
                createdAt: "2026-12-21T05:00:00.000Z",
                note: null,
              },
            ],
          },
        },
      ],
      error: null,
    };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(true);
    expect(res.social.ok).toBe(true);
    expect(res.social.mode).toBe("manual");
    expect(res.social.missing).toEqual([]);
    expect(res.social.note).toBeNull();
    expect(res.social.instagram.configured).toBe(false);
    expect(res.social.instagram.note).toBeNull();
    expect(res.social.awaitingApproval).toBe(0);
    expect(res.social.lastErrorNote).toBeNull();
  });

  it("social: jetonun kalan günü ilk görülmeden ya da INSTAGRAM_TOKEN_ISSUED_AT'ten tahmin edilir", async () => {
    // Kayıt yok → tahmin yok, neden not edilir.
    let res = await growthHealth({ now: NOW });
    expect(res.social.instagram.tokenDaysLeft).toBeNull();
    expect(res.social.instagram.tokenExpiresAt).toBeNull();
    expect(res.social.instagram.tokenEstimateBasis).toBe("unknown");
    expect(res.social.instagram.tokenNote).toContain("ilk görülme");

    // Kayıtlı özet başka jetona ait → ilk görülme tarihi kullanılmaz.
    h.growthState = {
      data: [
        {
          key: "growth:social:token:v1",
          payload: { tokenHash: "baska-ozet", firstSeenAt: "2026-12-09T06:30:00.000Z" },
        },
      ],
      error: null,
    };
    res = await growthHealth({ now: NOW });
    expect(res.social.instagram.tokenDaysLeft).toBeNull();
    expect(res.social.instagram.tokenNote).toContain("farklı");

    // Veriliş tarihi girilmiş → 60 günlük ömür o tarihten sayılır.
    vi.stubEnv("INSTAGRAM_TOKEN_ISSUED_AT", "2026-12-01");
    res = await growthHealth({ now: NOW });
    expect(res.social.instagram).toMatchObject({
      tokenDaysLeft: 42,
      tokenExpiresAt: "2027-01-30T00:00:00.000Z",
      tokenEstimateBasis: "issued-at",
      tokenNote: null,
    });

    // Tahmini süre dolmuş → 0 gün ve yenileme notu.
    vi.stubEnv("INSTAGRAM_TOKEN_ISSUED_AT", "2026-10-01");
    res = await growthHealth({ now: NOW });
    expect(res.social.instagram.tokenDaysLeft).toBe(0);
    expect(res.social.instagram.tokenNote).toContain("süresi doldu");
  });

  it("dailyProduct: son gönderilen ürün, tarih, toplam sayı ve bugün gönderildi mi görünür", async () => {
    h.growthState = {
      data: [
        {
          key: "growth:daily-product:history:v1",
          payload: {
            sent: [
              { key: "portable neck fan", keyword: "neck fan", title: "Portable Neck Fan", day: "2026-12-18" },
              { key: "sunset projection lamp", keyword: "sunset lamp", title: "Sunset Projection Lamp", day: "2026-12-19" },
            ],
          },
        },
        {
          key: "growth:daily-product:last:v1",
          payload: {
            day: "2026-12-19",
            sentToday: true,
            generated: false,
            note: null,
            ranAt: "2026-12-19T06:02:00.000Z",
          },
        },
      ],
      error: null,
    };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(true);
    expect(res.dailyProduct).toEqual({
      ok: true,
      sentCount: 2,
      lastProduct: "Sunset Projection Lamp",
      lastSentDay: "2026-12-19",
      sentToday: true,
      lastRun: {
        day: "2026-12-19",
        sentToday: true,
        generated: false,
        ranAt: "2026-12-19T06:02:00.000Z",
      },
      note: null,
    });
    const stateCall = h.calls.find((c) => c.table === "growth_state");
    expect(stateCall!.filters).toContain("in:key");
  });

  it("dailyProduct: son koşuda mail gitmediyse neden görünür; adres ve sırlar maskelenir", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_secret_deger_123");
    h.growthState = {
      data: [
        { key: "growth:daily-product:history:v1", payload: { sent: [] } },
        {
          key: "growth:daily-product:last:v1",
          payload: {
            day: "2026-12-19",
            sentToday: false,
            generated: false,
            note: "Günün ürünü e-postası gönderilemedi (resend_send_failed): sahip@ornek.test adresine ulaşmadı. re_secret_deger_123",
            ranAt: "2026-12-19T06:02:00.000Z",
          },
        },
      ],
      error: null,
    };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(false);
    expect(res.dailyProduct.ok).toBe(false);
    expect(res.dailyProduct.sentCount).toBe(0);
    expect(res.dailyProduct.sentToday).toBe(false);
    expect(res.dailyProduct.note).toContain("resend_send_failed");
    expect(res.dailyProduct.note).not.toContain("sahip@ornek.test");
    expect(res.dailyProduct.note).not.toContain("re_secret_deger_123");
    expect(res.dailyProduct.note).toContain("***@***");
    // Değerler yanıta sızmaz.
    expect(JSON.stringify(res)).not.toContain("re_secret_deger_123");
  });

  it("dailyProduct: henüz koşu yoksa sayı 0, ok true ve açıklayıcı not döner", async () => {
    h.growthState = { data: [], error: null };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(true);
    expect(res.dailyProduct.ok).toBe(true);
    expect(res.dailyProduct.sentCount).toBe(0);
    expect(res.dailyProduct.lastProduct).toBeNull();
    expect(res.dailyProduct.lastSentDay).toBeNull();
    expect(res.dailyProduct.sentToday).toBe(false);
    expect(res.dailyProduct.lastRun).toBeNull();
    expect(res.dailyProduct.note).toContain("Henüz günlük ürün işi çalışmadı");
  });

  it("dailyProduct: growth_state okunamazsa sayaçlar null olur ve neden yazılır", async () => {
    h.growthState = { data: null, error: { message: 'relation "public.growth_state" does not exist' } };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(false);
    expect(res.dailyProduct.ok).toBe(false);
    expect(res.dailyProduct.sentCount).toBeNull();
    expect(res.dailyProduct.lastProduct).toBeNull();
    expect(res.dailyProduct.note).toContain("Günlük ürün durumu okunamadı");
    expect(res.dailyProduct.note).toContain("growth_state");
  });

  it("dailyProduct: Supabase yapılandırılmamışsa neden yazılır", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(false);
    expect(res.dailyProduct.ok).toBe(false);
    expect(res.dailyProduct.sentCount).toBeNull();
    expect(res.dailyProduct.note).toContain("günlük ürün durumu okunamadı");
  });

  it("social: growth_state okunamazsa sayaçlar null olur ve neden yazılır", async () => {
    h.growthState = { data: null, error: { message: 'relation "public.growth_state" does not exist' } };
    const res = await growthHealth({ now: NOW });
    expect(res.social.awaitingApproval).toBeNull();
    expect(res.social.lastPublishedAt).toBeNull();
    expect(res.social.lastErrorNote).toBeNull();
    expect(res.social.ok).toBe(false);
    expect(res.social.note).toContain("Sosyal durum okunamadı");
    expect(res.social.note).toContain("growth_state");
    expect(res.ok).toBe(false);
  });
});
