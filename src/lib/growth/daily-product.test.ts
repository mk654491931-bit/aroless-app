/**
 * Günün yükselen ve kârlı ürünü testleri (saf mantık + sahte DB/ağ).
 *
 * Kilitlenen sözleşme:
 *  - Aday yalnız ÖLÇÜLMÜŞ talebi artan (30 günlük değişim > 0) ve tahmini
 *    marjı eşiğin (varsayılan %35) üstündeki satırlardan seçilir; tahmini
 *    (`estimated`) satır aday olamaz.
 *  - En yüksek ölçülmüş talep artışı olan ürün önce gelir.
 *  - Gönderilen ürün (başlık ya da arama kelimesi) ikinci kez gönderilmez.
 *  - Gün başına en fazla bir e-posta gider; aynı gün ikinci koşu e-posta atmaz.
 *  - Gönderim başarısızsa ürün geçmişe yazılmaz ve hata sebebi `note`a yazılır.
 *  - Havuz tükenince AI'dan yeni aday istenir; yalnız ÖLÇÜLMÜŞ olanlar
 *    `radar_items`'a yazılır ve gönderilir. AI yoksa/başarısızsa çökmez,
 *    `note` nedeni yazar.
 *  - Talep "ölçülmüş", fiyat/marj/skor "tahmini" olarak etiketlenir.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type AnyRecord = Record<string, unknown>;

const h = vi.hoisted(() => {
  const store = new Map<string, unknown>();
  const state = {
    store,
    writeFails: false,
    radarRows: [] as AnyRecord[],
    radarReadFails: false,
    inserted: [] as AnyRecord[],
    mailFail: false,
    mail: [] as { to: string; subject: string; html: string; text: string }[],
    aiConfigured: false,
    aiFails: false,
    aiItems: [] as AnyRecord[],
    trends: new Map<
      string,
      { source: "google-trends" | "wikipedia-views" | "estimated"; momentum_pct: number; yearly: number[] }
    >(),
  };

  const client = {
    from(table: string) {
      if (table === "growth_state") {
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
            if (state.writeFails) {
              return Promise.resolve({ error: { message: "growth_state yok" } });
            }
            state.store.set(row.key, row.payload);
            return Promise.resolve({ error: null });
          },
        };
      }
      if (table === "radar_items") {
        return {
          select(_cols: string) {
            const chain = {
              gte(_col: string, _value: string) {
                return chain;
              },
              order(_col: string, _opts: { ascending: boolean }) {
                return chain;
              },
              limit(_n: number) {
                return Promise.resolve(
                  state.radarReadFails
                    ? { data: null, error: { message: "radar_items yok" } }
                    : { data: state.radarRows, error: null },
                );
              },
            };
            return chain;
          },
          insert(row: AnyRecord | AnyRecord[]) {
            state.inserted.push(...(Array.isArray(row) ? row : [row]));
            return Promise.resolve({ error: null });
          },
        };
      }
      throw new Error(`unexpected table: ${table}`);
    },
  };

  return { state, client };
});

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: h.client }));
vi.mock("@/lib/email-service", () => ({
  trySendEmail: async (args: { to: string; subject: string; html: string; text: string }) => {
    if (h.state.mailFail) return { sent: false, reason: "resend_send_failed" };
    h.state.mail.push(args);
    return { sent: true };
  },
}));
vi.mock("@/lib/ai-keys.server", () => ({ anyAiKeyConfigured: () => h.state.aiConfigured }));
vi.mock("@/lib/ai.server", () => ({
  callAiMesh: async () => {
    if (h.state.aiFails) throw new Error("ai down");
    return JSON.stringify({ items: h.state.aiItems });
  },
  extractJson: <T,>(text: string, fallback: T): T => {
    try {
      return JSON.parse(text) as T;
    } catch {
      return fallback;
    }
  },
}));
vi.mock("@/lib/market-data.server", () => ({
  getGoogleTrends: async (keyword: string) => {
    const t = h.state.trends.get(keyword);
    if (!t) {
      return {
        keyword,
        geo: "US",
        yearly: [] as number[],
        monthly: [] as number[],
        momentum_pct: Number.NaN,
        source: "estimated" as const,
      };
    }
    return {
      keyword,
      geo: "US",
      yearly: t.yearly,
      monthly: [] as number[],
      momentum_pct: t.momentum_pct,
      source: t.source,
    };
  },
}));

import {
  DAILY_PRODUCT_LAST_RUN_KEY,
  DAILY_PRODUCT_MIN_MARGIN_PCT,
  DAILY_PRODUCT_STATE_KEY,
  dailyProductRecipient,
  parseDailyProductLastRun,
  normalizeProductKey,
  parseDailyProductHistory,
  rankDailyProducts,
  selectDailyProduct,
  type DailyProductCandidate,
  type DailyProductHistory,
} from "./daily-product";
import { buildDailyProductEmail } from "./daily-product-email";
import { runDailyProduct } from "./daily-product.server";
import type { NicheRadarRow } from "./niche-page";

const DAY1 = Date.UTC(2026, 11, 25, 6, 0, 0);
const DAY2 = Date.UTC(2026, 11, 26, 6, 0, 0);
const DAY3 = Date.UTC(2026, 11, 27, 6, 0, 0);

function row(opts: {
  title: string;
  momentum?: number;
  margin?: number;
  day?: string;
  country?: string;
  niche?: string;
  source?: string;
  keyword?: string;
  priceMin?: number;
  priceMax?: number;
  winnerScore?: number;
}): AnyRecord {
  const momentum = opts.momentum ?? 40;
  return {
    day: opts.day ?? "2026-12-25",
    title: opts.title,
    niche: opts.niche ?? "Summer Gadgets",
    category: "Tech Accessories",
    country: opts.country ?? "US",
    platform: "TikTok Shop",
    winner_score: opts.winnerScore ?? 70,
    momentum,
    price_min: opts.priceMin ?? 19,
    price_max: opts.priceMax ?? 39,
    est_margin_pct: opts.margin ?? 42,
    reason: "Yaz sezonu.",
    payload: {
      keyword: opts.keyword ?? opts.title.toLowerCase(),
      trend_source: opts.source ?? "google-trends",
      trend_momentum_pct: momentum,
      series: [10, 30],
      generated_by: "trends",
    },
  };
}

function asRows(list: AnyRecord[]): NicheRadarRow[] {
  return list as unknown as NicheRadarRow[];
}

function sentHistory(...entries: { title: string; keyword?: string; day?: string }[]): DailyProductHistory {
  return {
    sent: entries.map((e) => ({
      key: normalizeProductKey(e.title),
      keyword: normalizeProductKey(e.keyword ?? e.title),
      title: e.title,
      day: e.day ?? "2026-12-24",
    })),
  };
}

beforeEach(() => {
  h.state.store.clear();
  h.state.writeFails = false;
  h.state.radarRows = [];
  h.state.radarReadFails = false;
  h.state.inserted = [];
  h.state.mailFail = false;
  h.state.mail = [];
  h.state.aiConfigured = false;
  h.state.aiFails = false;
  h.state.aiItems = [];
  h.state.trends.clear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("normalizeProductKey", () => {
  it("küçük harfe indirir, noktalama/boşluk farkını yok sayar", () => {
    expect(normalizeProductKey("  Portable Neck-Fan!! ")).toBe("portable neck fan");
    expect(normalizeProductKey("Portable  Neck Fan")).toBe("portable neck fan");
    expect(normalizeProductKey("Taşınabilir Boyun Fanı")).toBe("tasinabilir boyun fani");
    expect(normalizeProductKey(null)).toBe("");
  });
});

describe("parseDailyProductHistory", () => {
  it("eksik/bozuk veriyi boş geçmişe indirir", () => {
    expect(parseDailyProductHistory(null).sent).toEqual([]);
    expect(parseDailyProductHistory({ sent: "x" }).sent).toEqual([]);
    expect(parseDailyProductHistory({ sent: [{}, null, { title: "Portable Neck Fan" }] }).sent).toEqual([
      { key: "portable neck fan", keyword: "", title: "Portable Neck Fan", day: "" },
    ]);
  });

  it("kayıtlı gönderimleri normalize eder", () => {
    const parsed = parseDailyProductHistory({
      sent: [
        {
          key: "Sunset Projection Lamp",
          keyword: "Sunset Lamp",
          title: "Sunset Projection Lamp",
          day: "2026-12-24",
        },
      ],
    });
    expect(parsed.sent).toEqual([
      {
        key: "sunset projection lamp",
        keyword: "sunset lamp",
        title: "Sunset Projection Lamp",
        day: "2026-12-24",
      },
    ]);
  });
});

describe("selectDailyProduct", () => {
  it("ölçülmüş talebi en çok artan uygun ürünü seçer", () => {
    const rows = asRows([
      row({ title: "Portable Neck Fan", momentum: 40, margin: 42 }),
      row({ title: "Sunset Projection Lamp", momentum: 70, margin: 40 }),
      row({ title: "Posture Corrector Brace", momentum: 70, margin: 60 }),
    ]);
    const ranked = rankDailyProducts(rows, { sent: [] });
    expect(ranked.map((r) => r.title)).toEqual([
      "Posture Corrector Brace",
      "Sunset Projection Lamp",
      "Portable Neck Fan",
    ]);
    expect(selectDailyProduct(rows, { sent: [] })?.title).toBe("Posture Corrector Brace");
  });

  it("tahmini, düşen, düşük marjlı ve fiyatsız satırları eler", () => {
    const rows = asRows([
      row({ title: "Estimated Product", momentum: 99, source: "estimated" }),
      row({ title: "Falling Product", momentum: -12 }),
      row({ title: "Low Margin Product", momentum: 80, margin: DAILY_PRODUCT_MIN_MARGIN_PCT - 1 }),
      row({ title: "No Price Product", momentum: 80, priceMin: 0 }),
      row({ title: "Wrong Max Price Product", momentum: 80, priceMin: 30, priceMax: 10 }),
      row({ title: "Portable Neck Fan", momentum: 30 }),
    ]);
    const ranked = rankDailyProducts(rows, { sent: [] });
    expect(ranked.map((r) => r.title)).toEqual(["Portable Neck Fan"]);
  });

  it("gönderilen ürünü başlık ya da arama kelimesiyle atlar", () => {
    const rows = asRows([
      row({ title: "Portable Neck Fan", momentum: 80, keyword: "neck fan" }),
      row({ title: "Mini Neck Fan", momentum: 79, keyword: "neck fan" }),
      row({ title: "Sunset Lamp", momentum: 50, keyword: "sunset lamp" }),
    ]);
    const history = sentHistory(
      { title: "Portable Neck Fan", keyword: "neck fan" },
      { title: "Sunset Lamp", keyword: "sunset lamp" },
    );
    expect(rankDailyProducts(rows, history)).toEqual([]);
  });

  it("aynı ürünün iki ülke satırından yüksek momentumlusunu alır ve niş sayfasına eşler", () => {
    const rows = asRows([
      row({ title: "Portable Neck Fan", momentum: 30, country: "US", niche: "Summer Gadgets" }),
      row({ title: "portable neck fan", momentum: 55, country: "TR", niche: "Summer Gadgets" }),
    ]);
    const picked = selectDailyProduct(rows, { sent: [] })!;
    expect(picked.momentumPct).toBe(55);
    expect(picked.country).toBe("TR");
    expect(picked.displayName).toBe("Taşınabilir boyun fanı");
    expect(picked.slug).toBe("tasinabilir-boyun-fani");
  });
});

describe("buildDailyProductEmail", () => {
  const product: DailyProductCandidate = {
    key: "portable neck fan",
    title: "Portable Neck Fan",
    displayName: "Taşınabilir boyun fanı",
    niche: "Summer Gadgets",
    category: "Tech Accessories",
    country: "US",
    platform: "TikTok Shop",
    day: "2026-12-25",
    winnerScore: 70,
    momentumPct: 40,
    marginPct: 42,
    priceMinUsd: 19,
    priceMaxUsd: 39,
    keyword: "neck fan",
    keywordKey: "neck fan",
    source: "google-trends",
    sourceLabel: "Google Trends",
    reason: "Yaz sezonu.",
    slug: "tasinabilir-boyun-fani",
  };

  it("ölçülmüş talebi ve tahmini değerleri etiketler, bağlantıları verir", () => {
    const mail = buildDailyProductEmail({
      day: "2026-12-25",
      product,
      baseUrl: "https://ornek.test/",
      sentCount: 3,
    });
    expect(mail.subject).toContain("Taşınabilir boyun fanı");
    expect(mail.subject).toContain("2026-12-25");
    expect(mail.html).toContain("+40%");
    expect(mail.html).toContain("30 GÜNLÜK TALEP (ÖLÇÜLMÜŞ)");
    expect(mail.html).toContain("FİYAT BANDI (TAHMİNİ)");
    expect(mail.html).toContain("%42");
    expect(mail.html).toContain("https://ornek.test/kazanan-urun/tasinabilir-boyun-fani");
    expect(mail.html).toContain("https://ornek.test/tools/profit-calculator");
    expect(mail.html).not.toContain("aroless.tech");
    expect(mail.text).toContain("30 günlük talep (ölçülmüş): +40%");
    expect(mail.text).toContain("Tahmini marj: %42");
    expect(mail.text).toContain("3 farklı ürün gönderildi");
  });

  it("niş eşleşmesi yoksa ürün başlığını gösterir ve radara bağlar; HTML kaçırır", () => {
    const mail = buildDailyProductEmail({
      day: "2026-12-25",
      product: {
        ...product,
        title: "<script>alert(1)</script> Solar Lamp",
        displayName: "<script>alert(1)</script> Solar Lamp",
        niche: "Outdoor Lighting",
        slug: null,
      },
      baseUrl: "https://ornek.test",
      sentCount: 1,
    });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("https://ornek.test/radar");
    expect(mail.text).toContain("Solar Lamp");
  });

  it("alıcı sırası: DAILY_PRODUCT_EMAIL → SOCIAL_APPROVAL_EMAIL → LEADS_NOTIFICATION_EMAIL → varsayılan", () => {
    expect(
      dailyProductRecipient({
        DAILY_PRODUCT_EMAIL: "gunluk@ornek.test",
        SOCIAL_APPROVAL_EMAIL: "sosyal@ornek.test",
      }),
    ).toBe("gunluk@ornek.test");
    expect(dailyProductRecipient({ SOCIAL_APPROVAL_EMAIL: "sosyal@ornek.test" })).toBe(
      "sosyal@ornek.test",
    );
    expect(dailyProductRecipient({ LEADS_NOTIFICATION_EMAIL: "lead@ornek.test" })).toBe(
      "lead@ornek.test",
    );
    expect(dailyProductRecipient({})).toBe("destek@aroless.tech");
  });
});

describe("runDailyProduct", () => {
  it("en iyi yeni ürünü seçer, tek e-posta gönderir ve gönderildi olarak kaydeder", async () => {
    h.state.radarRows = [
      row({ title: "Portable Neck Fan", momentum: 40, keyword: "neck fan" }),
      row({ title: "Sunset Projection Lamp", momentum: 25, keyword: "sunset lamp", niche: "Room Decor" }),
    ];
    const env = { SOCIAL_APPROVAL_EMAIL: "sahip@ornek.test" };
    const res = await runDailyProduct({ now: DAY1, baseUrl: "https://ornek.test", env });

    expect(res.ok).toBe(true);
    expect(res.sent).toBe(true);
    expect(res.alreadySentToday).toBe(false);
    expect(res.generated).toBe(false);
    expect(res.product?.title).toBe("Portable Neck Fan");
    expect(res.product?.momentumPct).toBe(40);
    expect(res.remainingPool).toBe(1);
    expect(h.state.mail).toHaveLength(1);
    expect(h.state.mail[0]!.to).toBe("sahip@ornek.test");
    expect(h.state.mail[0]!.subject).toContain("Taşınabilir boyun fanı");
    expect(h.state.mail[0]!.html).toContain("+40%");
    const saved = h.state.store.get(DAILY_PRODUCT_STATE_KEY) as DailyProductHistory;
    expect(saved.sent).toHaveLength(1);
    expect(saved.sent[0]).toMatchObject({
      key: "portable neck fan",
      keyword: "neck fan",
      day: "2026-12-25",
    });
  });

  it("aynı gün ikinci koşu e-posta göndermez", async () => {
    h.state.radarRows = [
      row({ title: "Portable Neck Fan", momentum: 40 }),
      row({ title: "Sunset Projection Lamp", momentum: 25 }),
    ];
    const env = { SOCIAL_APPROVAL_EMAIL: "sahip@ornek.test" };
    const first = await runDailyProduct({ now: DAY1, baseUrl: "https://ornek.test", env });
    const second = await runDailyProduct({ now: DAY1 + 3600_000, baseUrl: "https://ornek.test", env });
    expect(first.sent).toBe(true);
    expect(second.ok).toBe(true);
    expect(second.sent).toBe(false);
    expect(second.alreadySentToday).toBe(true);
    expect(second.note).toContain("zaten gönderildi");
    expect(h.state.mail).toHaveLength(1);
  });

  it("ertesi gün farklı ürün gönderir; aynı ürünü ikinci kez göndermez", async () => {
    h.state.radarRows = [
      row({ title: "Portable Neck Fan", momentum: 40, keyword: "neck fan" }),
      row({
        title: "Sunset Projection Lamp",
        momentum: 25,
        keyword: "sunset lamp",
        niche: "Room Decor",
      }),
    ];
    const env = { SOCIAL_APPROVAL_EMAIL: "sahip@ornek.test" };
    const d1 = await runDailyProduct({ now: DAY1, baseUrl: "https://ornek.test", env });
    const d2 = await runDailyProduct({ now: DAY2, baseUrl: "https://ornek.test", env });
    const d3 = await runDailyProduct({ now: DAY3, baseUrl: "https://ornek.test", env });

    expect(d1.product?.title).toBe("Portable Neck Fan");
    expect(d2.sent).toBe(true);
    expect(d2.product?.title).toBe("Sunset Projection Lamp");
    expect(h.state.mail).toHaveLength(2);
    expect(h.state.mail[1]!.subject).toContain("Gün batımı projeksiyon lambası");

    // Üçüncü gün havuz bitti, AI anahtarı yok: e-posta yok, neden yazılır.
    expect(d3.ok).toBe(true);
    expect(d3.sent).toBe(false);
    expect(d3.product).toBeNull();
    expect(d3.note).toContain("AI anahtarı");
    expect(h.state.mail).toHaveLength(2);
  });

  it("gönderim başarısızsa geçmişe yazmaz, sebebi yazar ve sonraki koşu aynı ürünü dener", async () => {
    h.state.radarRows = [row({ title: "Portable Neck Fan", momentum: 40 })];
    const env = { SOCIAL_APPROVAL_EMAIL: "sahip@ornek.test" };
    h.state.mailFail = true;
    const failed = await runDailyProduct({ now: DAY1, baseUrl: "https://ornek.test", env });

    expect(failed.ok).toBe(true);
    expect(failed.sent).toBe(false);
    expect(failed.email.sent).toBe(false);
    expect(failed.email.note).toContain("gönderilemedi");
    expect(failed.email.note).toContain("resend_send_failed");
    expect(failed.email.note).toContain("sahip@ornek.test");
    expect(failed.note).toContain("gönderilemedi");
    expect(h.state.store.has(DAILY_PRODUCT_STATE_KEY)).toBe(false);
    expect(h.state.mail).toHaveLength(0);

    h.state.mailFail = false;
    const retried = await runDailyProduct({ now: DAY1 + 60_000, baseUrl: "https://ornek.test", env });
    expect(retried.sent).toBe(true);
    expect(retried.product?.title).toBe("Portable Neck Fan");
    expect(h.state.mail).toHaveLength(1);
  });

  it("havuz tükenince AI'dan yeni aday ister, ölçüleni radara yazar ve gönderir", async () => {
    h.state.radarRows = [row({ title: "Portable Neck Fan", momentum: 40, keyword: "neck fan" })];
    h.state.store.set(DAILY_PRODUCT_STATE_KEY, sentHistory({ title: "Portable Neck Fan", keyword: "neck fan" }));
    h.state.aiConfigured = true;
    h.state.aiItems = [
      {
        title: "Solar Powered Camp Lantern",
        niche: "Outdoor Lighting",
        category: "Outdoor",
        platform: "Shopify",
        keyword: "solar camp lantern",
        winner_score: 78,
        momentum: 20,
        price_min: 24,
        price_max: 49,
        est_margin_pct: 45,
        reason: "Kamp sezonu.",
      },
      {
        title: "Unmeasured Gadget",
        niche: "Gadgets",
        category: "Tech Accessories",
        platform: "Shopify",
        keyword: "unmeasured gadget",
        winner_score: 90,
        momentum: 60,
        price_min: 20,
        price_max: 40,
        est_margin_pct: 50,
        reason: "Ölçülemeyen.",
      },
    ];
    h.state.trends.set("solar camp lantern", {
      source: "google-trends",
      momentum_pct: 55,
      yearly: [20, 40, 60],
    });

    const env = { SOCIAL_APPROVAL_EMAIL: "sahip@ornek.test" };
    const res = await runDailyProduct({ now: DAY2, baseUrl: "https://ornek.test", env });

    expect(res.ok).toBe(true);
    expect(res.generated).toBe(true);
    expect(res.sent).toBe(true);
    expect(res.product?.title).toBe("Solar Powered Camp Lantern");
    expect(res.product?.momentumPct).toBe(55);
    // Yalnız ÖLÇÜLMÜŞ aday radara yazılır; ölçülemeyen yazılmaz.
    expect(h.state.inserted).toHaveLength(1);
    expect(h.state.inserted[0]).toMatchObject({
      title: "Solar Powered Camp Lantern",
      day: "2026-12-26",
      country: "US",
    });
    expect((h.state.inserted[0]!.payload as AnyRecord)["trend_source"]).toBe("google-trends");
    expect((h.state.inserted[0]!.payload as AnyRecord)["momentum_pct"]).toBeUndefined();
    expect(h.state.mail).toHaveLength(1);
    expect(h.state.mail[0]!.html).toContain("+55%");
    const saved = h.state.store.get(DAILY_PRODUCT_STATE_KEY) as DailyProductHistory;
    expect(saved.sent.map((s) => s.key)).toContain("solar powered camp lantern");
  });

  it("AI yeni aday döndürmezse / hata verirse çökmez, neden yazar", async () => {
    h.state.radarRows = [row({ title: "Portable Neck Fan", momentum: 40 })];
    h.state.store.set(DAILY_PRODUCT_STATE_KEY, sentHistory({ title: "Portable Neck Fan", keyword: "portable neck fan" }));
    h.state.aiConfigured = true;
    h.state.aiFails = true;
    const env = { SOCIAL_APPROVAL_EMAIL: "sahip@ornek.test" };

    const res = await runDailyProduct({ now: DAY2, baseUrl: "https://ornek.test", env });
    expect(res.ok).toBe(true);
    expect(res.sent).toBe(false);
    expect(res.generated).toBe(false);
    expect(res.note).toContain("AI'dan yeni aday alınamadı");
    expect(h.state.mail).toHaveLength(0);

    h.state.aiFails = false;
    h.state.aiItems = [];
    const empty = await runDailyProduct({ now: DAY2 + 60_000, baseUrl: "https://ornek.test", env });
    expect(empty.sent).toBe(false);
    expect(empty.note).toContain("AI yeni aday döndürmedi");
  });

  it("her koşunun sonucunu /health için son koşu kaydına yazar", async () => {
    h.state.radarRows = [row({ title: "Portable Neck Fan", momentum: 40, keyword: "neck fan" })];
    const env = { SOCIAL_APPROVAL_EMAIL: "sahip@ornek.test" };
    h.state.mailFail = true;
    await runDailyProduct({ now: DAY1, baseUrl: "https://ornek.test", env });
    const failedRun = h.state.store.get(DAILY_PRODUCT_LAST_RUN_KEY) as AnyRecord;
    expect(failedRun).toMatchObject({
      day: "2026-12-25",
      sentToday: false,
      generated: false,
    });
    expect(String(failedRun.note)).toContain("gönderilemedi");
    expect(parseDailyProductLastRun(failedRun)).toMatchObject({
      day: "2026-12-25",
      sentToday: false,
    });

    h.state.mailFail = false;
    await runDailyProduct({ now: DAY1 + 60_000, baseUrl: "https://ornek.test", env });
    const okRun = h.state.store.get(DAILY_PRODUCT_LAST_RUN_KEY) as AnyRecord;
    expect(okRun).toMatchObject({ day: "2026-12-25", sentToday: true });

    // Aynı gün ikinci koşu da "bugün gönderildi" olarak kalır.
    await runDailyProduct({ now: DAY1 + 120_000, baseUrl: "https://ornek.test", env });
    const again = h.state.store.get(DAILY_PRODUCT_LAST_RUN_KEY) as AnyRecord;
    expect(again).toMatchObject({ day: "2026-12-25", sentToday: true });
    expect(String(again.note)).toContain("zaten gönderildi");
  });

  it("radar okunamazsa çökmez, neden yazar", async () => {
    h.state.radarReadFails = true;
    const res = await runDailyProduct({
      now: DAY1,
      baseUrl: "https://ornek.test",
      env: { SOCIAL_APPROVAL_EMAIL: "sahip@ornek.test" },
    });
    expect(res.ok).toBe(false);
    expect(res.sent).toBe(false);
    expect(res.note).toContain("Radar satırları okunamadı");
    expect(h.state.mail).toHaveLength(0);
  });
});
