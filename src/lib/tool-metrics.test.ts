import { beforeEach, describe, expect, it } from "vitest";
import {
  buildToolUsageReport,
  clearToolEvents,
  listToolEvents,
  recordToolEvent,
  simplificationCandidates,
} from "./tool-metrics";

describe("tool-metrics", () => {
  beforeEach(() => clearToolEvents());

  it("olay kaydeder, tekrar eden aynı olayı çoğaltmaz", () => {
    recordToolEvent("reverse-cost", "run", { now: "2026-12-01T10:00:00.000Z" });
    recordToolEvent("reverse-cost", "run", { now: "2026-12-01T10:00:00.000Z" });
    recordToolEvent("reverse-cost", "report_download", { now: "2026-12-01T10:01:00.000Z" });
    expect(listToolEvents()).toHaveLength(2);
  });

  it("araç başına kullanım, yardım oranı ve dönüşümü hesaplar", () => {
    const rows = buildToolUsageReport({
      runs: [
        { toolId: "reverse-cost", result: { confidence: 70 } },
        { toolId: "reverse-cost", result: { confidence: 90 } },
        { toolId: "landed-cost", result: { confidence: 60 } },
      ],
      feedback: [
        { toolId: "reverse-cost", rating: "up" },
        { toolId: "reverse-cost", rating: "up" },
        { toolId: "landed-cost", rating: "down" },
      ],
      events: [
        { id: "e1", toolId: "reverse-cost", type: "report_download", at: "2026-12-01" },
        { id: "e2", toolId: "reverse-cost", type: "next_step_click", at: "2026-12-01" },
      ],
      trackers: [{ toolId: "reverse-cost", count: 1 }],
      catalogToolIds: ["reverse-cost", "landed-cost", "consensus"],
    });

    const reverse = rows.find((row) => row.toolId === "reverse-cost")!;
    expect(reverse.runs).toBe(2);
    expect(reverse.avgConfidence).toBe(80);
    expect(reverse.helpfulPct).toBe(100);
    expect(reverse.conversionPct).toBe(100);
    expect(reverse.flag).toBe("ok");

    const landed = rows.find((row) => row.toolId === "landed-cost")!;
    expect(landed.helpfulPct).toBe(0);
    expect(landed.conversionPct).toBe(0);
    expect(landed.flag).toBe("feedback-low");

    const consensus = rows.find((row) => row.toolId === "consensus")!;
    expect(consensus.runs).toBe(0);
    expect(consensus.flag).toBe("unused");

    const candidates = simplificationCandidates(rows).map((row) => row.toolId);
    expect(candidates).toContain("consensus");
    expect(candidates).toContain("landed-cost");
    expect(candidates).not.toContain("reverse-cost");
  });

  it("çalışma defteri silinse bile olay kaydındaki çalışmayı sayar", () => {
    const rows = buildToolUsageReport({
      runs: [],
      feedback: [],
      events: [{ id: "e1", toolId: "news", type: "run", at: "2026-12-01" }],
    });
    expect(rows[0]).toMatchObject({ toolId: "news", runs: 1 });
  });
});
