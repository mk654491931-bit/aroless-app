import { describe, expect, it } from "vitest";
import {
  GSC_MAX_QUERIES_PER_PAGE,
  buildSeoQueryInsights,
  isOpportunityQuery,
  nicheSlugFromPageUrl,
  parseGscRows,
  summarizeSeoSnapshot,
} from "./search-console";
import { GROWTH_NICHES } from "./niches";

const SLUGS = GROWTH_NICHES.map((n) => n.slug);
const FAN = "tasinabilir-boyun-fani";
const PET = "evcil-hayvan-tuy-toplayici";

describe("Search Console satır ayrıştırma", () => {
  it("bozuk satırları atar, sayıları güvenli biçime çevirir", () => {
    const rows = parseGscRows([
      { keys: ["boyun fanı", "https://aroless.tech/kazanan-urun/tasinabilir-boyun-fani"], clicks: 3, impressions: 120, ctr: 0.025, position: 11.26 },
      { keys: ["  "], clicks: 1, impressions: 1 },
      { keys: ["sorgu"], clicks: 1 },
      { keys: ["negatif", "https://aroless.tech/kazanan-urun/tasinabilir-boyun-fani"], clicks: -5, impressions: "x", position: -2 },
      null,
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      query: "boyun fanı",
      page: "https://aroless.tech/kazanan-urun/tasinabilir-boyun-fani",
      clicks: 3,
      impressions: 120,
      ctr: 0.025,
      position: 11.3,
    });
    expect(rows[1]).toMatchObject({ query: "negatif", clicks: 0, impressions: 0, position: 0, ctr: 0 });
    expect(parseGscRows("bozuk")).toEqual([]);
  });
});

describe("sayfa adresi → niş slug", () => {
  it("tam URL, www, http ve sondaki eğik çizgi farklarını tolere eder", () => {
    expect(nicheSlugFromPageUrl(`https://aroless.tech/kazanan-urun/${FAN}`, SLUGS)).toBe(FAN);
    expect(nicheSlugFromPageUrl(`https://www.aroless.tech/kazanan-urun/${FAN}/`, SLUGS)).toBe(FAN);
    expect(nicheSlugFromPageUrl(`http://aroless.tech/kazanan-urun/${FAN}?utm=1`, SLUGS)).toBe(FAN);
    expect(nicheSlugFromPageUrl(`/kazanan-urun/${FAN}`, SLUGS)).toBe(FAN);
  });

  it("hub, bilinmeyen slug ve başka sayfalar null döner", () => {
    expect(nicheSlugFromPageUrl("https://aroless.tech/kazanan-urun", SLUGS)).toBeNull();
    expect(nicheSlugFromPageUrl("https://aroless.tech/kazanan-urun/yok-boyle-nis", SLUGS)).toBeNull();
    expect(nicheSlugFromPageUrl("https://aroless.tech/tools/profit-calculator", SLUGS)).toBeNull();
    expect(nicheSlugFromPageUrl("", SLUGS)).toBeNull();
  });
});

describe("fırsat sorgusu ölçütü", () => {
  it("yeterli gösterim + 8-30. sıra aralığında true", () => {
    expect(isOpportunityQuery({ impressions: 20, position: 8 })).toBe(true);
    expect(isOpportunityQuery({ impressions: 20, position: 30 })).toBe(true);
    expect(isOpportunityQuery({ impressions: 19, position: 12 })).toBe(false);
    expect(isOpportunityQuery({ impressions: 500, position: 3.2 })).toBe(false);
    expect(isOpportunityQuery({ impressions: 500, position: 31 })).toBe(false);
  });
});

describe("buildSeoQueryInsights", () => {
  const NOW = Date.parse("2026-12-19T06:00:00Z");
  const rows = parseGscRows([
    // Aynı sorgu iki URL varyantında → birleşmeli
    { keys: ["boyun fanı", `https://aroless.tech/kazanan-urun/${FAN}`], clicks: 4, impressions: 100, position: 12 },
    { keys: ["boyun fanı", `https://www.aroless.tech/kazanan-urun/${FAN}/`], clicks: 2, impressions: 50, position: 14 },
    { keys: ["taşınabilir boyun fanı", `https://aroless.tech/kazanan-urun/${FAN}`], clicks: 10, impressions: 300, position: 4, ctr: 0.0333 },
    // Fırsat: 40 gösterim, 9. sıra
    { keys: ["boyun fanı sessiz", `https://aroless.tech/kazanan-urun/${FAN}`], clicks: 1, impressions: 40, position: 9 },
    // Başka niş
    { keys: ["tüy toplayıcı", `https://aroless.tech/kazanan-urun/${PET}`], clicks: 5, impressions: 80, position: 6 },
    // Niş sayfası olmayan adres → yeni sayfa adayı
    { keys: ["hangi boyun fanı iyi", "https://aroless.tech/blog/hangi-boyun-fani"], clicks: 2, impressions: 60, position: 18 },
  ]);
  const snapshot = buildSeoQueryInsights(rows, { slugs: SLUGS, now: NOW, days: 28, siteUrl: "sc-domain:aroless.tech" });

  it("anlık görüntü alanları ve sayfa toplamları doğru", () => {
    expect(snapshot.fetchedAt).toBe("2026-12-19T06:00:00.000Z");
    expect(snapshot.days).toBe(28);
    expect(snapshot.siteUrl).toBe("sc-domain:aroless.tech");
    expect(snapshot.totalRows).toBe(6);
    const fan = snapshot.pages.find((p) => p.slug === FAN)!;
    expect(fan.path).toBe(`/kazanan-urun/${FAN}`);
    expect(fan.clicks).toBe(17);
    expect(fan.impressions).toBe(490);
    expect(fan.ctr).toBeCloseTo(17 / 490, 3);
    // Gösterimle ağırlıklı ortalama sıra: (12*100 + 14*50 + 4*300 + 9*40) / 490
    expect(fan.position).toBeCloseTo((1200 + 700 + 1200 + 360) / 490, 0);
    expect(fan.updatedAt).toBe(snapshot.fetchedAt);
  });

  it("sorgular gösterime göre sıralanır, URL varyantları tek satırda birleşir", () => {
    const fan = snapshot.pages.find((p) => p.slug === FAN)!;
    expect(fan.queries.map((q) => q.query)).toEqual([
      "taşınabilir boyun fanı",
      "boyun fanı",
      "boyun fanı sessiz",
    ]);
    const merged = fan.queries.find((q) => q.query === "boyun fanı")!;
    expect(merged.clicks).toBe(6);
    expect(merged.impressions).toBe(150);
    expect(fan.queries.length).toBeLessThanOrEqual(GSC_MAX_QUERIES_PER_PAGE);
  });

  it("fırsat sorguları yalnız 8-30. sıra + yeterli gösterim olanlardır", () => {
    const fan = snapshot.pages.find((p) => p.slug === FAN)!;
    expect(fan.opportunities.map((q) => q.query)).toEqual(["boyun fanı", "boyun fanı sessiz"]);
    expect(fan.opportunities.every((q) => q.position >= 8 && q.position <= 30)).toBe(true);
  });

  it("niş sayfası olmayan adreslerin sorguları unmappedQueries'e girer", () => {
    expect(snapshot.pages.map((p) => p.slug)).toEqual([FAN, PET]);
    expect(snapshot.unmappedQueries).toEqual([
      { query: "hangi boyun fanı iyi", page: "https://aroless.tech/blog/hangi-boyun-fani", clicks: 2, impressions: 60, position: 18 },
    ]);
  });

  it("hiç satır yoksa boş anlık görüntü ve sıfır özet döner", () => {
    const empty = buildSeoQueryInsights([], { slugs: SLUGS, now: NOW, days: 28 });
    expect(empty.pages).toEqual([]);
    expect(empty.unmappedQueries).toEqual([]);
    const summary = summarizeSeoSnapshot(empty);
    expect(summary).toEqual({ fetchedAt: snapshot.fetchedAt, rows: 0, pages: 0, queries: 0, opportunities: 0, unmapped: 0 });
    expect(summarizeSeoSnapshot(null).fetchedAt).toBeNull();
  });
});
