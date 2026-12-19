import { describe, expect, it } from "vitest";
import { GROWTH_NICHES, nicheBySlug, nichePath } from "./niches";
import {
  buildNicheHub,
  buildNichePageData,
  parseMeasuredEvidence,
  type NicheRadarRow,
} from "./niche-page";
import {
  FOLLOWUP_STEP_COUNT,
  isLeadDue,
  nextGapDaysAfter,
  planAfterFailure,
  planAfterSend,
  type FollowupLead,
} from "./followup";
import { buildFollowupEmail } from "./followup-email";
import {
  normalizeEmail,
  signUnsubscribeToken,
  unsubscribeUrl,
  verifyUnsubscribeToken,
} from "./unsubscribe";

const niche = GROWTH_NICHES[0]!;

function row(overrides: Partial<NicheRadarRow> = {}): NicheRadarRow {
  return {
    day: "2026-12-18",
    title: "Portable Neck Fan",
    niche: niche.radarNiche,
    category: "Tech Accessories",
    country: "US",
    platform: "TikTok Shop",
    winner_score: 71,
    momentum: 25,
    price_min: 19,
    price_max: 39,
    est_margin_pct: 42,
    reason: "Yaz sezonu + Google Trends \"neck fan\": +25% / 30 gün.",
    payload: {
      keyword: "neck fan",
      trend_source: "google-trends",
      trend_momentum_pct: 25,
      series: [40, 45, 50],
      generated_by: "trends",
    },
    ...overrides,
  };
}

const estimatedRow = row({
  day: "2026-12-19",
  payload: { keyword: "neck fan", trend_source: "estimated", trend_momentum_pct: 99 },
});

describe("niş tanımları", () => {
  it("10–20 arası benzersiz niş vardır ve slug'lar tekil", () => {
    expect(GROWTH_NICHES.length).toBeGreaterThanOrEqual(10);
    expect(GROWTH_NICHES.length).toBeLessThanOrEqual(20);
    const slugs = new Set(GROWTH_NICHES.map((n) => n.slug));
    const radarNiches = new Set(GROWTH_NICHES.map((n) => n.radarNiche));
    expect(slugs.size).toBe(GROWTH_NICHES.length);
    expect(radarNiches.size).toBe(GROWTH_NICHES.length);
    expect(nicheBySlug(niche.slug)?.slug).toBe(niche.slug);
    expect(nicheBySlug("yok-boyle-nis")).toBeUndefined();
    expect(nichePath("abc")).toBe("/kazanan-urun/abc");
  });
});

describe("ölçülmüş kanıt ayrıştırma", () => {
  it("yalnız google-trends ve wikipedia-views ölçüm sayılır", () => {
    expect(parseMeasuredEvidence(row().payload)?.momentumPct).toBe(25);
    expect(
      parseMeasuredEvidence({
        keyword: "x",
        trend_source: "wikipedia-views",
        trend_momentum_pct: 12.34,
      })?.sourceLabel,
    ).toBe("Wikipedia görüntülenme");
    expect(parseMeasuredEvidence({ trend_source: "estimated", trend_momentum_pct: 99 })).toBeNull();
    expect(parseMeasuredEvidence(null)).toBeNull();
    expect(parseMeasuredEvidence({ trend_source: "google-trends" })).toBeNull();
  });
});

describe("niş sayfası verisi", () => {
  it("tahmini satırları sayfaya hiç almaz", () => {
    const data = buildNichePageData(niche, [row(), estimatedRow]);
    expect(data.measuredRows).toBe(1);
    expect(data.latestDay).toBe("2026-12-18");
    expect(data.snapshots).toHaveLength(1);
    expect(data.snapshots[0]!.momentumPct).toBe(25);
  });

  it("başka nişin satırını karıştırmaz", () => {
    const data = buildNichePageData(niche, [row({ niche: "Pet Care" })]);
    expect(data.measuredRows).toBe(0);
    expect(data.snapshots).toEqual([]);
    expect(data.headline).toBeNull();
  });

  it("ülke başına en yeni günü alır, geçmişi 14 günle sınırlar", () => {
    const rows: NicheRadarRow[] = [];
    for (let i = 1; i <= 20; i += 1) {
      const day = `2026-11-${String(i).padStart(2, "0")}`;
      rows.push(
        row({
          day,
          payload: {
            keyword: "neck fan",
            trend_source: "google-trends",
            trend_momentum_pct: i,
          },
        }),
      );
    }
    rows.push(row({ day: "2026-12-01", country: "TR", winner_score: 64 }));
    const data = buildNichePageData(niche, rows);
    expect(data.snapshots.map((s) => s.country)).toEqual(["US", "TR"]);
    const us = data.snapshots[0]!;
    expect(us.latestDay).toBe("2026-11-20");
    expect(us.momentumPct).toBe(20);
    expect(us.history).toHaveLength(14);
    expect(us.history[0]!.day).toBe("2026-11-07");
    expect(data.snapshots[1]!.countryLabel).toBe("Türkiye");
    expect(data.latestDay).toBe("2026-12-01");
  });

  it("aynı gün + ülke için en yüksek kazanan puanlı satırı seçer", () => {
    const data = buildNichePageData(niche, [
      row({ winner_score: 50 }),
      row({ winner_score: 88, payload: { trend_source: "google-trends", trend_momentum_pct: 30, keyword: "neck fan" } }),
    ]);
    expect(data.measuredRows).toBe(2);
    expect(data.snapshots[0]!.winnerScore).toBe(88);
    expect(data.snapshots[0]!.momentumPct).toBe(30);
  });

  it("hub ölçülmüş ve ölçülmemiş nişleri doğru işaretler", () => {
    const cards = buildNicheHub(GROWTH_NICHES, [row()]);
    expect(cards).toHaveLength(GROWTH_NICHES.length);
    expect(cards[0]!.measured).toBe(true);
    expect(cards[0]!.momentumPct).toBe(25);
    expect(cards.filter((c) => c.measured)).toHaveLength(1);
    expect(cards[1]!.momentumPct).toBeNull();
  });
});

describe("takip serisi zamanlaması", () => {
  it("4 adım vardır ve aralıklar 2, 3, 3 gündür", () => {
    expect(FOLLOWUP_STEP_COUNT).toBe(4);
    expect(nextGapDaysAfter(0)).toBe(2);
    expect(nextGapDaysAfter(1)).toBe(3);
    expect(nextGapDaysAfter(2)).toBe(3);
    expect(nextGapDaysAfter(3)).toBeNull();
  });

  it("başarılı gönderim adımı ilerletir, son adımda seriyi bitirir", () => {
    const now = Date.parse("2026-12-19T06:00:00Z");
    const after0 = planAfterSend(0, now);
    expect(after0.followup_step).toBe(1);
    expect(Date.parse(after0.followup_next_at!)).toBe(now + 2 * 86_400_000);
    const after3 = planAfterSend(3, now);
    expect(after3.followup_step).toBe(4);
    expect(after3.followup_next_at).toBeNull();
  });

  it("başarısız gönderim adımı ilerletmez, ertesi güne erteler", () => {
    const now = Date.parse("2026-12-19T06:00:00Z");
    const after = planAfterFailure(now);
    expect(Date.parse(after.followup_next_at)).toBe(now + 86_400_000);
  });

  it("zamanı gelmemiş, bitmiş ve çıkış yapmış kayıtlar due sayılmaz", () => {
    const now = Date.parse("2026-12-19T06:00:00Z");
    const base: FollowupLead = {
      email: "a@b.com",
      calculator: "profit",
      locale: "tr",
      inputs: {},
      result: {},
      followup_step: 1,
      followup_next_at: "2026-12-19T05:00:00.000Z",
      unsubscribed_at: null,
    };
    expect(isLeadDue(base, now)).toBe(true);
    expect(isLeadDue({ ...base, followup_next_at: "2026-12-20T05:00:00.000Z" }, now)).toBe(false);
    expect(isLeadDue({ ...base, followup_next_at: null }, now)).toBe(true);
    expect(isLeadDue({ ...base, unsubscribed_at: "2026-12-18T00:00:00.000Z" }, now)).toBe(false);
    expect(isLeadDue({ ...base, followup_step: 4 }, now)).toBe(false);
  });
});

describe("takip e-postası içeriği", () => {
  const baseArgs = {
    calculator: "profit",
    locale: "tr",
    inputs: { price: 39, cost: 12 },
    result: { profit: 14.5, margin: 37 },
    baseUrl: "https://ornek.test/",
  };

  it("her adım konu, gövde ve çıkış bağlantısı taşır", () => {
    for (let step = 0; step < FOLLOWUP_STEP_COUNT; step += 1) {
      const mail = buildFollowupEmail({
        ...baseArgs,
        step,
        unsubscribeUrl: "https://ornek.test/api/unsubscribe?e=a%40b.com&t=abc",
      });
      expect(mail.subject.length).toBeGreaterThan(5);
      expect(mail.html).toContain("https://ornek.test/api/unsubscribe");
      expect(mail.text).toContain("https://ornek.test/api/unsubscribe");
      // Sabit domain yazılmaz: bağlantılar çağıranın verdiği tabandan kurulur.
      expect(mail.html).not.toContain("https://aroless.tech/tools");
    }
  });

  it("gün 0 e-postası hesap özetini ve doğru hesaplayıcı bağlantısını içerir", () => {
    const mail = buildFollowupEmail({ ...baseArgs, step: 0 });
    expect(mail.subject).toContain("Kâr hesaplayıcı");
    expect(mail.html).toContain("39");
    expect(mail.html).toContain("/tools/profit-calculator");
    const landed = buildFollowupEmail({
      ...baseArgs,
      calculator: "landed-cost",
      step: 0,
    });
    expect(landed.subject).toContain("Landed cost hesaplayıcı");
  });

  it("dil seçimi içeriği değiştirir; bilinmeyen dil Türkçeye düşer", () => {
    const en = buildFollowupEmail({ ...baseArgs, locale: "en", step: 3 });
    const es = buildFollowupEmail({ ...baseArgs, locale: "es", step: 3 });
    const fallback = buildFollowupEmail({ ...baseArgs, locale: "de", step: 3 });
    expect(en.subject).toContain("free");
    expect(es.subject).toContain("gratis");
    expect(fallback.subject).toBe(buildFollowupEmail({ ...baseArgs, locale: "tr", step: 3 }).subject);
  });

  it("gün 5 e-postası ölçülmüş niş sayfalarına bağlantı verir", () => {
    const mail = buildFollowupEmail({ ...baseArgs, step: 2 });
    expect(mail.html).toContain("/kazanan-urun");
  });
});

describe("çıkış bağlantısı imzası", () => {
  it("doğru imza geçer, değiştirilmiş adres veya imza geçmez", async () => {
    const secret = "test-secret";
    const email = normalizeEmail("  Kullanici@Ornek.COM ")!
    expect(email).toBe("kullanici@ornek.com");
    const token = await signUnsubscribeToken(email, secret);
    expect(await verifyUnsubscribeToken(email, token, secret)).toBe(true);
    expect(await verifyUnsubscribeToken("baska@ornek.com", token, secret)).toBe(false);
    expect(await verifyUnsubscribeToken(email, `${token}x`, secret)).toBe(false);
    expect(await verifyUnsubscribeToken(email, token, "baska-secret")).toBe(false);
  });

  it("adres biçimi geçersizse null döner", () => {
    expect(normalizeEmail("yok")).toBeNull();
    expect(normalizeEmail("a@b")).toBeNull();
    expect(normalizeEmail("")).toBeNull();
  });

  it("çıkış adresi e-posta ve imzayı URL-güvenli taşır", () => {
    const url = unsubscribeUrl("https://ornek.test/", "a+b@c.com", "tok_en");
    expect(url).toBe("https://ornek.test/api/unsubscribe?e=a%2Bb%40c.com&t=tok_en");
  });
});
