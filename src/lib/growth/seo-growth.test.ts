/**
 * Search Console + IndexNow günlük işi testleri (sahte ağ + sahte depo).
 *
 * Kilitlenen sözleşme:
 *  - GSC'den çekilen gerçek sorgular niş sayfasına bağlanıp `growth_state`e yazılır.
 *  - İlk koşu tüm /kazanan-urun adreslerini IndexNow'a bildirir; değişmeyen
 *    adres sonraki koşuda TEKRAR gönderilmez; içeriği değişen adres gönderilir.
 *  - Eksik yapılandırma veya ağ hatası çökertmez; `note` alanında adıyla yazar.
 *  - Sonuç nesnesine özel anahtar / erişim jetonu sızmaz.
 */
import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { privateKey: TEST_PRIVATE_KEY } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const TEST_PEM = TEST_PRIVATE_KEY.export({ type: "pkcs8", format: "pem" }).toString();
const INDEXNOW_KEY = "test-indexnow-key-123";
const BASE = "https://aroless.tech";
const FAN_SLUG = "tasinabilir-boyun-fani";

const h = vi.hoisted(() => {
  const store = new Map<string, unknown>();
  const state = {
    store,
    upsertFails: false,
    radarRows: [] as unknown[],
  };
  const client = {
    from(table: string) {
      if (table !== "growth_state") throw new Error(`unexpected table: ${table}`);
      return {
        select(_cols: string) {
          const info: { key?: string } = {};
          const builder = {
            eq(_col: string, value: string) {
              info.key = value;
              return builder;
            },
            maybeSingle() {
              const has = info.key !== undefined && state.store.has(info.key);
              return Promise.resolve({
                data: has ? { payload: state.store.get(info.key!) } : null,
                error: null,
              });
            },
          };
          return builder;
        },
        upsert(row: { key: string; payload: unknown }) {
          if (state.upsertFails) return Promise.resolve({ error: { message: "growth_state yok" } });
          state.store.set(row.key, row.payload);
          return Promise.resolve({ error: null });
        },
      };
    },
  };
  return { state, client };
});

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: h.client }));

vi.mock("@/lib/growth/niche-pages.server", () => ({
  loadNicheRadarRows: async () => h.state.radarRows,
}));

import { runSeoGrowth } from "./seo-growth.server";
import { GSC_QUERY_STATE_KEY, type SeoQueriesSnapshot } from "./search-console";
import { INDEXNOW_ENDPOINT, INDEXNOW_STATE_KEY, type IndexNowState } from "./indexnow";
import { GROWTH_NICHES } from "./niches";

const NOW = Date.parse("2026-12-19T06:00:00Z");
const fan = GROWTH_NICHES[0]!;

const GSC_ROWS = [
  {
    keys: ["boyun fanı", `${BASE}/kazanan-urun/${FAN_SLUG}`],
    clicks: 3,
    impressions: 120,
    ctr: 0.025,
    position: 11.2,
  },
  {
    keys: ["taşınabilir boyun fanı sessiz", `${BASE}/kazanan-urun/${FAN_SLUG}/`],
    clicks: 1,
    impressions: 30,
    ctr: 0.0333,
    position: 9.5,
  },
  {
    keys: ["hangi boyun fanı iyi", `${BASE}/blog/hangi-boyun-fani`],
    clicks: 0,
    impressions: 25,
    ctr: 0,
    position: 15,
  },
];

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function setupFetch(overrides: { gscStatus?: number; indexNowStatus?: number; rows?: unknown[] } = {}) {
  const calls: { url: string; body: string; auth: string | null }[] = [];
  const impl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = typeof init?.body === "string" ? init.body : "";
    const headers = new Headers(init?.headers as HeadersInit | undefined);
    calls.push({ url, body, auth: headers.get("authorization") });
    if (url === "https://oauth2.googleapis.com/token") {
      if (overrides.gscStatus) return new Response("err", { status: overrides.gscStatus });
      const params = new URLSearchParams(body);
      expect(params.get("grant_type")).toBe("urn:ietf:params:oauth:grant-type:jwt-bearer");
      expect(params.get("assertion")).toBeTruthy();
      return jsonRes({ access_token: "test-access-token" });
    }
    if (url.includes("/searchAnalytics/query")) {
      return jsonRes({ rows: overrides.rows ?? GSC_ROWS });
    }
    if (url === INDEXNOW_ENDPOINT) {
      if (overrides.indexNowStatus) return new Response("err", { status: overrides.indexNowStatus });
      return new Response("", { status: 200 });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
  return { impl: impl as unknown as typeof fetch, calls };
}

beforeEach(() => {
  h.state.store.clear();
  h.state.upsertFails = false;
  h.state.radarRows = [
    {
      day: "2026-12-19",
      title: "Portable Neck Fan",
      niche: fan.radarNiche,
      category: "Tech Accessories",
      country: "US",
      platform: "TikTok Shop",
      winner_score: 70,
      momentum: 20,
      price_min: 19,
      price_max: 39,
      est_margin_pct: 42,
      reason: "ölçülmüş",
      payload: { keyword: "neck fan", trend_source: "google-trends", trend_momentum_pct: 20, series: [1, 2] },
    },
  ];
  vi.stubEnv("GSC_SERVICE_ACCOUNT_EMAIL", "svc@test.iam.gserviceaccount.com");
  vi.stubEnv("GSC_PRIVATE_KEY", TEST_PEM);
  vi.stubEnv("GSC_SITE_URL", "sc-domain:aroless.tech");
  vi.stubEnv("INDEXNOW_KEY", INDEXNOW_KEY);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("runSeoGrowth — Search Console + IndexNow", () => {
  it("gerçek sorguları niş sayfasına bağlar ve ilk koşuda tüm adresleri IndexNow'a bildirir", async () => {
    const { impl, calls } = setupFetch();
    const res = await runSeoGrowth({ now: NOW, fetchImpl: impl, baseUrl: BASE });

    expect(res.ok).toBe(true);
    expect(res.searchConsole).toEqual({
      ok: true,
      configured: true,
      missing: [],
      rows: 3,
      pages: 1,
      stored: true,
      note: null,
    });
    expect(res.indexNow).toEqual({
      ok: true,
      configured: true,
      submitted: GROWTH_NICHES.length + 1,
      changed: GROWTH_NICHES.length + 1,
      skipped: false,
      note: null,
    });

    // 1) Search Console anlık görüntüsü depoya yazıldı.
    const snapshot = h.state.store.get(GSC_QUERY_STATE_KEY) as SeoQueriesSnapshot;
    expect(snapshot.pages).toHaveLength(1);
    const page = snapshot.pages[0]!;
    expect(page.slug).toBe(FAN_SLUG);
    expect(page.impressions).toBe(150);
    expect(page.clicks).toBe(4);
    expect(page.queries.map((q) => q.query)).toEqual(["boyun fanı", "taşınabilir boyun fanı sessiz"]);
    expect(page.opportunities.map((q) => q.query)).toEqual(["boyun fanı", "taşınabilir boyun fanı sessiz"]);
    expect(snapshot.unmappedQueries.map((q) => q.query)).toEqual(["hangi boyun fanı iyi"]);

    // 2) GSC çağrısı doğru adres + tarih penceresi + jetonla yapıldı.
    const gscCall = calls.find((c) => c.url.includes("/searchAnalytics/query"))!;
    expect(gscCall.url).toContain(encodeURIComponent("sc-domain:aroless.tech"));
    expect(gscCall.auth).toBe("Bearer test-access-token");
    const gscBody = JSON.parse(gscCall.body) as { startDate: string; endDate: string; dimensions: string[] };
    expect(gscBody.endDate).toBe("2026-12-18");
    expect(gscBody.startDate).toBe("2026-11-21");
    expect(gscBody.dimensions).toEqual(["query", "page"]);

    // 3) IndexNow isteği: hub + 10 niş; değişmeyen/eksik adres yok.
    const indexCall = calls.find((c) => c.url === INDEXNOW_ENDPOINT)!;
    const payload = JSON.parse(indexCall.body) as {
      host: string;
      key: string;
      keyLocation: string;
      urlList: string[];
    };
    expect(payload.host).toBe("aroless.tech");
    expect(payload.key).toBe(INDEXNOW_KEY);
    expect(payload.keyLocation).toBe(`${BASE}/${INDEXNOW_KEY}.txt`);
    expect(payload.urlList).toHaveLength(GROWTH_NICHES.length + 1);
    expect(payload.urlList).toContain(`${BASE}/kazanan-urun`);
    expect(payload.urlList).toContain(`${BASE}/kazanan-urun/${FAN_SLUG}`);
    expect(payload.urlList).toContain(`${BASE}/kazanan-urun/celik-termos-bardak`);

    // 4) Gönderim kaydı depoya yazıldı.
    const state = h.state.store.get(INDEXNOW_STATE_KEY) as IndexNowState;
    expect(Object.keys(state.urls)).toHaveLength(GROWTH_NICHES.length + 1);
    expect(state.submittedAt).toBe(new Date(NOW).toISOString());
    expect(state.submittedCount).toBe(GROWTH_NICHES.length + 1);

    // 5) Sonuca sır sızmaz.
    const text = JSON.stringify(res);
    expect(text).not.toContain("test-access-token");
    expect(text).not.toContain("PRIVATE KEY");
    expect(text).not.toContain(INDEXNOW_KEY);
  });

  it("ikinci koşuda veri değişmediyse IndexNow isteği ATILMAZ", async () => {
    const first = setupFetch();
    await runSeoGrowth({ now: NOW, fetchImpl: first.impl, baseUrl: BASE });

    const second = setupFetch();
    const res = await runSeoGrowth({ now: NOW + 86_400_000, fetchImpl: second.impl, baseUrl: BASE });
    expect(res.ok).toBe(true);
    expect(res.indexNow).toMatchObject({ ok: true, submitted: 0, changed: 0, skipped: true });
    expect(second.calls.some((c) => c.url === INDEXNOW_ENDPOINT)).toBe(false);

    const state = h.state.store.get(INDEXNOW_STATE_KEY) as IndexNowState;
    expect(state.submittedAt).toBe(new Date(NOW).toISOString());
  });

  it("gerçek sorgu verisi değişince yalnız o niş sayfası IndexNow'a bildirilir", async () => {
    const first = setupFetch();
    await runSeoGrowth({ now: NOW, fetchImpl: first.impl, baseUrl: BASE });

    const changedRows = GSC_ROWS.map((r, i) =>
      i === 0 ? { ...r, impressions: 260, clicks: 9 } : r,
    );
    const second = setupFetch({ rows: changedRows });
    const res = await runSeoGrowth({ now: NOW + 86_400_000, fetchImpl: second.impl, baseUrl: BASE });

    expect(res.ok).toBe(true);
    expect(res.indexNow).toMatchObject({ ok: true, submitted: 1, changed: 1, skipped: false });
    const indexCall = second.calls.find((c) => c.url === INDEXNOW_ENDPOINT)!;
    const payload = JSON.parse(indexCall.body) as { urlList: string[] };
    expect(payload.urlList).toEqual([`${BASE}/kazanan-urun/${FAN_SLUG}`]);

    // Kayıtlı adres sayısı 11 kalır ama son gönderim adedi 1 olarak saklanır.
    const state = h.state.store.get(INDEXNOW_STATE_KEY) as IndexNowState;
    expect(Object.keys(state.urls)).toHaveLength(GROWTH_NICHES.length + 1);
    expect(state.submittedCount).toBe(1);
    expect(state.submittedAt).toBe(new Date(NOW + 86_400_000).toISOString());
  });

  it("yapılandırma eksikse çökmez, eksik adları ve notu döner; ağa çıkmaz", async () => {
    vi.stubEnv("GSC_SERVICE_ACCOUNT_EMAIL", "");
    vi.stubEnv("GSC_PRIVATE_KEY", "");
    vi.stubEnv("GSC_SITE_URL", "");
    vi.stubEnv("INDEXNOW_KEY", "");
    const { impl, calls } = setupFetch();
    const res = await runSeoGrowth({ now: NOW, fetchImpl: impl, baseUrl: BASE });

    expect(res.ok).toBe(false);
    expect(res.searchConsole.configured).toBe(false);
    expect(res.searchConsole.missing).toEqual([
      "GSC_SERVICE_ACCOUNT_EMAIL",
      "GSC_PRIVATE_KEY",
      "GSC_SITE_URL",
    ]);
    expect(res.searchConsole.note).toContain("GSC_SERVICE_ACCOUNT_EMAIL");
    expect(res.indexNow.configured).toBe(false);
    expect(res.indexNow.note).toContain("INDEXNOW_KEY");
    expect(calls).toHaveLength(0);
  });

  it("IndexNow isteği başarısızsa durum yazılmaz; sorgu verisi yine kaydedilir", async () => {
    const { impl } = setupFetch({ indexNowStatus: 500 });
    const res = await runSeoGrowth({ now: NOW, fetchImpl: impl, baseUrl: BASE });
    expect(res.ok).toBe(false);
    expect(res.searchConsole.ok).toBe(true);
    expect(res.indexNow.ok).toBe(false);
    expect(res.indexNow.submitted).toBe(0);
    expect(res.indexNow.note).toContain("IndexNow");
    expect(h.state.store.has(GSC_QUERY_STATE_KEY)).toBe(true);
    expect(h.state.store.has(INDEXNOW_STATE_KEY)).toBe(false);
  });

  it("Search Console düşse bile IndexNow çalışır; neden notta yazar", async () => {
    const { impl, calls } = setupFetch({ gscStatus: 403 });
    const res = await runSeoGrowth({ now: NOW, fetchImpl: impl, baseUrl: BASE });
    expect(res.ok).toBe(false);
    expect(res.searchConsole.ok).toBe(false);
    expect(res.searchConsole.note).toContain("Search Console");
    expect(res.indexNow.ok).toBe(true);
    expect(res.indexNow.submitted).toBe(GROWTH_NICHES.length + 1);
    expect(calls.some((c) => c.url === INDEXNOW_ENDPOINT)).toBe(true);
  });

  it("depo yazamazsa (migration yok) iş çökmez, not düşer", async () => {
    h.state.upsertFails = true;
    const { impl } = setupFetch();
    const res = await runSeoGrowth({ now: NOW, fetchImpl: impl, baseUrl: BASE });
    expect(res.searchConsole.ok).toBe(true);
    expect(res.searchConsole.stored).toBe(false);
    expect(res.searchConsole.note).toContain("growth_state");
    expect(res.indexNow.note).toContain("durum kaydedilemedi");
  });
});
