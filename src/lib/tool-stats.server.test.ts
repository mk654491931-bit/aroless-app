import { describe, expect, it } from "vitest";
import {
  aggregateDailyToolUsage,
  aggregateToolStatEvents,
  normalizeToolStatCount,
  saveToolStatEvents,
} from "./tool-stats.server";

describe("tool-stats.server", () => {
  it("adetleri sınırlar ve geçersiz sayıyı atar", () => {
    expect(normalizeToolStatCount(5)).toBe(5);
    expect(normalizeToolStatCount("7")).toBe(7);
    expect(normalizeToolStatCount(0)).toBe(0);
    expect(normalizeToolStatCount(-3)).toBe(0);
    expect(normalizeToolStatCount("abc")).toBe(0);
    expect(normalizeToolStatCount(99999)).toBe(1000);
  });

  it("geçerli olayları araç başına toplar, bilinmeyen aracı ve türü atar", () => {
    const map = aggregateToolStatEvents([
      { toolId: "reverse-cost", type: "run", count: 2 },
      { toolId: "reverse-cost", type: "run" },
      { toolId: "reverse-cost", type: "feedback_up", count: 3 },
      { toolId: "landed-cost", type: "report_download" },
      { toolId: "bilinmeyen-arac", type: "run" },
      { toolId: "reverse-cost", type: "hack" },
      { toolId: "reverse-cost", type: "run", count: 0 },
      null,
      "bozuk",
    ]);
    expect(map.get("reverse-cost")).toEqual({
      runs: 3,
      reports: 0,
      next_steps: 0,
      trackers: 0,
      helpful: 3,
      not_helpful: 0,
    });
    expect(map.get("landed-cost")?.reports).toBe(1);
    expect(map.has("bilinmeyen-arac")).toBe(false);
    expect(map.size).toBe(2);
  });

  it("satır ve araç sayısı üst sınırını uygular", () => {
    const many = Array.from({ length: 40 }, () => ({
      toolId: "reverse-cost",
      type: "run",
    }));
    expect(aggregateToolStatEvents(many).get("reverse-cost")?.runs).toBe(25);

    const tools = [
      "reverse-cost",
      "landed-cost",
      "consensus",
      "bundle-booster",
      "lead-time",
      "arbitrage-matrix",
      "ad-hook-extractor",
      "competitor-intel",
      "growth-plan",
      "listing-seo",
      "listing-visual",
      "review-sentiment",
    ].map((toolId) => ({ toolId, type: "run" }));
    expect(aggregateToolStatEvents(tools).size).toBe(10);
  });

  it("günlük satırları araç başına toplar ve oranları hesaplar", () => {
    const rows = aggregateDailyToolUsage([
      {
        day: "2026-12-18",
        tool_id: "reverse-cost",
        runs: 2,
        reports: 1,
        next_steps: 0,
        trackers: 0,
        helpful: 2,
        not_helpful: 0,
      },
      {
        day: "2026-12-19",
        tool_id: "reverse-cost",
        runs: 1,
        reports: 0,
        next_steps: 1,
        trackers: 1,
        helpful: 0,
        not_helpful: 0,
      },
      {
        day: "2026-12-17",
        tool_id: "landed-cost",
        runs: 1,
        reports: 0,
        next_steps: 0,
        trackers: 0,
        helpful: 0,
        not_helpful: 1,
      },
    ]);
    expect(rows.map((row) => row.toolId)).toEqual(["reverse-cost", "landed-cost"]);
    expect(rows[0]).toMatchObject({
      runs: 3,
      reports: 1,
      nextSteps: 1,
      trackers: 1,
      helpful: 2,
      notHelpful: 0,
      helpfulPct: 100,
      conversionPct: 100,
      lastDay: "2026-12-19",
    });
    expect(rows[1]).toMatchObject({ helpfulPct: 0, conversionPct: 0 });
  });

  it("boş liste kayıt gerektirmez; Supabase yoksa sessizce başarısız döner", async () => {
    expect(await saveToolStatEvents([])).toEqual({ saved: true, toolsUpdated: 0 });
    const saved = await saveToolStatEvents([{ toolId: "reverse-cost", type: "run" }]);
    expect(saved.saved).toBe(false);
    expect(saved.toolsUpdated).toBe(0);
  });
});
