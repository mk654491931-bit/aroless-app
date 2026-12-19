/**
 * GÜNLÜK RADAR CRON — ÖLÇÜLMÜŞ KANIT PAYLOAD'I TESTİ.
 *
 * Ölçülen hata: cron `radar_items` satırlarını `payload` alanı OLMADAN
 * yazıyordu. `/kazanan-urun` sayfaları yalnız `payload.trend_source`
 * google-trends / wikipedia-views olan satırları kullandığı için sayfalar
 * sonsuza kadar boş kalıyordu. Bu test yazılan her satırın payload taşıdığını
 * ve sayfa verisinin bu satırlardan dolduğunu kilitler.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  const inserted: Record<string, unknown>[] = [];
  const table = {
    select: () => table,
    eq: () => table,
    gte: () => table,
    order: () => table,
    limit: () => Promise.resolve({ data: [], error: null }),
    insert: (rows: Record<string, unknown> | Record<string, unknown>[]) => {
      inserted.push(...(Array.isArray(rows) ? rows : [rows]));
      return Promise.resolve({ error: null });
    },
  };
  return { inserted, table };
});

const trends = vi.hoisted(() => ({
  impl: (_keyword: string, _country: string): Promise<unknown> => Promise.reject(new Error("not set")),
}));

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => h.table },
}));

vi.mock("@/lib/market-data.server", () => ({
  getGoogleTrends: (keyword: string, country: string) => trends.impl(keyword, country),
}));

import { runRadarRefresh } from "@/lib/radar-refresh.server";
import { buildNicheHub, type NicheRadarRow } from "@/lib/growth/niche-page";
import { GROWTH_NICHES } from "@/lib/growth/niches";

const NOW = Date.parse("2026-12-19T06:00:00Z");

function trendResult(keyword: string, source: "google-trends" | "wikipedia-views") {
  return {
    keyword,
    geo: "US",
    yearly: Array.from({ length: 30 }, (_, i) => i + 1),
    monthly: Array.from({ length: 30 }, (_, i) => i + 1),
    momentum_pct: 42,
    source,
  };
}

beforeEach(() => {
  h.inserted.length = 0;
  trends.impl = async (keyword: string) => trendResult(keyword, "google-trends");
});

describe("radar-refresh — ölçülmüş kanıt payload'ı", () => {
  it("yazılan her satır payload taşır ve /kazanan-urun sayfalarını doldurur", async () => {
    const result = await runRadarRefresh({ now: NOW, countries: ["US"] });
    expect(result.ok).toBe(true);
    expect(result.countries[0]).toMatchObject({ country: "US", inserted: 10, error: null });
    expect(h.inserted).toHaveLength(10);

    for (const row of h.inserted) {
      expect(row["day"]).toBe("2026-12-19");
      expect(row["country"]).toBe("US");
      const payload = row["payload"] as Record<string, unknown>;
      expect(payload).toBeTruthy();
      expect(payload["trend_source"]).toBe("google-trends");
      expect(payload["trend_momentum_pct"]).toBe(42);
      expect(payload["keyword"]).toBeTruthy();
      expect(Array.isArray(payload["series"])).toBe(true);
      expect((payload["series"] as number[]).length).toBe(26);
    }

    // Sayfa verisi bu satırlardan üretilir: 10 nişin tamamı ölçülmüş sayılır.
    const cards = buildNicheHub(GROWTH_NICHES, h.inserted as unknown as NicheRadarRow[]);
    expect(cards.filter((c) => c.measured)).toHaveLength(GROWTH_NICHES.length);
    expect(cards.every((c) => c.momentumPct === 42)).toBe(true);
  });

  it("Trends yanıt vermezse satır yine yazılır ama payload 'estimated' olur; sayfa onu ölçüm saymaz", async () => {
    trends.impl = async (keyword: string) => {
      if (keyword === "Portable Neck Fan") throw new Error("429");
      return trendResult(keyword, "wikipedia-views");
    };
    const result = await runRadarRefresh({ now: NOW, countries: ["US"] });
    expect(result.ok).toBe(true);
    expect(h.inserted).toHaveLength(10);

    const fan = h.inserted.find((r) => r["title"] === "Portable Neck Fan");
    expect(fan).toBeTruthy();
    const fanPayload = fan!["payload"] as Record<string, unknown>;
    expect(fanPayload["trend_source"]).toBe("estimated");

    const others = h.inserted.filter((r) => r["title"] !== "Portable Neck Fan");
    for (const row of others) {
      expect((row["payload"] as Record<string, unknown>)["trend_source"]).toBe("wikipedia-views");
    }

    const cards = buildNicheHub(GROWTH_NICHES, h.inserted as unknown as NicheRadarRow[]);
    const fanCard = cards.find((c) => c.niche.slug === "tasinabilir-boyun-fani")!;
    expect(fanCard.measured).toBe(false);
    expect(fanCard.momentumPct).toBeNull();
    expect(cards.filter((c) => c.measured)).toHaveLength(GROWTH_NICHES.length - 1);
  });
});
