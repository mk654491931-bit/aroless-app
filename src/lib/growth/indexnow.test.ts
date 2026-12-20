import { describe, expect, it } from "vitest";
import {
  buildIndexNowPayload,
  fingerprintHub,
  fingerprintNichePage,
  fnv1a,
  indexNowKeyLocation,
  mergeIndexNowState,
  parseIndexNowState,
  planIndexNowUrls,
  validIndexNowKey,
} from "./indexnow";
import { buildNichePageData, type NicheRadarRow } from "./niche-page";
import { GROWTH_NICHES } from "./niches";
import type { NicheQueryInsight } from "./search-console";

const KEY = "a1b2c3d4e5f6a7b8";
const BASE = "https://aroless.tech";

describe("IndexNow anahtarı", () => {
  it("8-128 karakter, harf/rakam/tire kabul eder", () => {
    expect(validIndexNowKey(KEY)).toBe(true);
    expect(validIndexNowKey("abcd-1234")).toBe(true);
    expect(validIndexNowKey("kisa")).toBe(false);
    expect(validIndexNowKey("boşluk var 123")).toBe(false);
    expect(validIndexNowKey("eğik/çizgi/1234")).toBe(false);
    expect(validIndexNowKey("a".repeat(129))).toBe(false);
  });

  it("anahtar dosyası adresi taban + /<key>.txt olur", () => {
    expect(indexNowKeyLocation(`${BASE}/`, KEY)).toBe(`${BASE}/${KEY}.txt`);
  });
});

describe("IndexNow istek gövdesi", () => {
  it("host, key, keyLocation ve tekil adres listesini kurar", () => {
    const payload = buildIndexNowPayload({
      baseUrl: `${BASE}/`,
      key: KEY,
      urls: [
        `${BASE}/kazanan-urun`,
        `${BASE}/kazanan-urun/tasinabilir-boyun-fani`,
        `${BASE}/kazanan-urun`,
        "https://baska.site/x",
        "bozuk-adres",
      ],
    });
    expect(payload).toEqual({
      host: "aroless.tech",
      key: KEY,
      keyLocation: `${BASE}/${KEY}.txt`,
      urlList: [`${BASE}/kazanan-urun`, `${BASE}/kazanan-urun/tasinabilir-boyun-fani`],
    });
  });

  it("geçersiz anahtar, boş liste veya başka origin adresi → null", () => {
    expect(buildIndexNowPayload({ baseUrl: BASE, key: "kisa", urls: [`${BASE}/kazanan-urun`] })).toBeNull();
    expect(buildIndexNowPayload({ baseUrl: BASE, key: KEY, urls: [] })).toBeNull();
    expect(buildIndexNowPayload({ baseUrl: BASE, key: KEY, urls: ["https://baska.site/a"] })).toBeNull();
    expect(buildIndexNowPayload({ baseUrl: "bozuk", key: KEY, urls: ["bozuk/a"] })).toBeNull();
  });
});

describe("içerik özeti ve değişen adres planı", () => {
  const niche = GROWTH_NICHES[0]!;
  const row: NicheRadarRow = {
    day: "2026-12-19",
    title: "Portable Neck Fan",
    niche: niche.radarNiche,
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
  };
  const page = buildNichePageData(niche, [row]);

  it("aynı veri aynı özeti, değişen veri farklı özeti üretir", () => {
    expect(fnv1a("abc")).toBe(fnv1a("abc"));
    expect(fnv1a("abc")).not.toBe(fnv1a("abd"));
    expect(fingerprintNichePage(page)).toBe(fingerprintNichePage(page));
    const changed = buildNichePageData(niche, [
      row,
      { ...row, day: "2026-12-20", payload: { keyword: "neck fan", trend_source: "google-trends", trend_momentum_pct: 33 } },
    ]);
    expect(fingerprintNichePage(changed)).not.toBe(fingerprintNichePage(page));
    const hubBefore = fingerprintHub([{ niche, measured: false, latestDay: null, momentumPct: null, winnerScore: null, countries: 0 }]);
    const hubAfter = fingerprintHub([{ niche, measured: true, latestDay: "2026-12-19", momentumPct: 20, winnerScore: 70, countries: 1 }]);
    expect(hubBefore).not.toBe(hubAfter);
  });

  it("gerçek arama sorguları değişince sayfa özeti değişir", () => {
    const insight: NicheQueryInsight = {
      slug: niche.slug,
      path: `/kazanan-urun/${niche.slug}`,
      clicks: 3,
      impressions: 120,
      ctr: 0.025,
      position: 11,
      queries: [{ query: "boyun fanı", clicks: 3, impressions: 120, position: 11 }],
      opportunities: [],
      updatedAt: "2026-12-19T06:00:00.000Z",
    };
    expect(fingerprintNichePage(page, insight)).not.toBe(fingerprintNichePage(page, null));
    const moved = { ...insight, queries: [{ ...insight.queries[0]!, impressions: 150 }] };
    expect(fingerprintNichePage(page, moved)).not.toBe(fingerprintNichePage(page, insight));
  });

  it("ilk koşuda tüm adresler, sonraki koşuda yalnız değişenler seçilir", () => {
    const fingerprints = {
      [`${BASE}/kazanan-urun`]: "aaaa",
      [`${BASE}/kazanan-urun/tasinabilir-boyun-fani`]: "bbbb",
      [`${BASE}/kazanan-urun/celik-termos-bardak`]: "cccc",
    };
    const first = planIndexNowUrls(fingerprints, null);
    expect(first).toEqual(Object.keys(fingerprints).sort());

    const state = mergeIndexNowState(null, fingerprints, first, Date.parse("2026-12-19T06:00:00Z"));
    expect(state.submittedAt).toBe("2026-12-19T06:00:00.000Z");
    expect(state.submittedCount).toBe(3);
    expect(Object.keys(state.urls)).toHaveLength(3);
    expect(planIndexNowUrls(fingerprints, state)).toEqual([]);

    const changed = { ...fingerprints, [`${BASE}/kazanan-urun/tasinabilir-boyun-fani`]: "dddd" };
    expect(planIndexNowUrls(changed, state)).toEqual([`${BASE}/kazanan-urun/tasinabilir-boyun-fani`]);
    const next = mergeIndexNowState(state, changed, [`${BASE}/kazanan-urun/tasinabilir-boyun-fani`], Date.parse("2026-12-20T06:00:00Z"));
    expect(next.urls[`${BASE}/kazanan-urun/tasinabilir-boyun-fani`]).toBe("dddd");
    expect(next.urls[`${BASE}/kazanan-urun`]).toBe("aaaa");
    // Kayıtlı adres sayısı 3 kalsa da son gönderim adedi 1'dir.
    expect(Object.keys(next.urls)).toHaveLength(3);
    expect(next.submittedCount).toBe(1);
  });

  it("bozuk depo değeri null döner; eski kayıtta gönderim adedi bilinmiyorsa null kalır", () => {
    expect(parseIndexNowState(null)).toBeNull();
    expect(parseIndexNowState({ urls: [] })).toBeNull();
    expect(parseIndexNowState({ submittedAt: "x", urls: { a: "1", b: 2 } })).toEqual({
      submittedAt: "x",
      submittedCount: null,
      urls: { a: "1" },
    });
    expect(parseIndexNowState({ submittedAt: "x", submittedCount: 7, urls: { a: "1" } })).toEqual({
      submittedAt: "x",
      submittedCount: 7,
      urls: { a: "1" },
    });
    expect(parseIndexNowState({ submittedAt: "x", submittedCount: -2, urls: { a: "1" } })?.submittedCount).toBeNull();
    expect(parseIndexNowState({ submittedAt: "x", submittedCount: "7", urls: { a: "1" } })?.submittedCount).toBeNull();
  });
});
