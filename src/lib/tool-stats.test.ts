import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearPendingToolStats,
  flushToolStats,
  pendingToolStats,
  queueToolStat,
} from "./tool-stats";

describe("tool-stats kuyruğu", () => {
  beforeEach(() => {
    clearPendingToolStats();
    vi.unstubAllGlobals();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("aynı araç ve türdeki olayları sayaçta toplar", () => {
    queueToolStat("reverse-cost", "run");
    queueToolStat("reverse-cost", "run", 2);
    queueToolStat("reverse-cost", "feedback_up");
    queueToolStat("landed-cost", "report_download");
    const pending = pendingToolStats();
    expect(pending["reverse-cost"]).toEqual({ run: 3, feedback_up: 1 });
    expect(pending["landed-cost"]).toEqual({ report_download: 1 });
  });

  it("tek istekte toplu gönderir ve başarıda kuyruğu temizler", async () => {
    queueToolStat("reverse-cost", "run", 2);
    queueToolStat("reverse-cost", "report_download");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ saved: true }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await flushToolStats()).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/public/tool-stats");
    const body = JSON.parse(String(init.body));
    expect(body.events).toEqual([
      { toolId: "reverse-cost", type: "run", count: 2 },
      { toolId: "reverse-cost", type: "report_download", count: 1 },
    ]);
    expect(pendingToolStats()).toEqual({});
  });

  it("10 araçtan fazlasını parti parti gönderir, hiçbir sayaç kaybolmaz", async () => {
    const toolIds = [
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
    ];
    for (const toolId of toolIds) queueToolStat(toolId, "run");
    const sizes: number[] = [];
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as { events: unknown[] };
      sizes.push(body.events.length);
      return new Response(JSON.stringify({ saved: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await flushToolStats()).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sizes).toEqual([10, 2]);
    expect(pendingToolStats()).toEqual({});
  });

  it("25 olay satırı sınırını aşan paketi böler", async () => {
    const types = [
      "run",
      "report_download",
      "next_step_click",
      "tracker_added",
      "feedback_up",
      "feedback_down",
    ] as const;
    const toolIds = [
      "reverse-cost",
      "landed-cost",
      "consensus",
      "bundle-booster",
      "lead-time",
    ];
    for (const toolId of toolIds) for (const type of types) queueToolStat(toolId, type);
    const sizes: number[] = [];
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as { events: unknown[] };
      sizes.push(body.events.length);
      return new Response(JSON.stringify({ saved: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await flushToolStats()).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sizes).toEqual([25, 5]);
    expect(pendingToolStats()).toEqual({});
  });

  it("sunucu kaydetmezse kuyruğu korur", async () => {
    queueToolStat("reverse-cost", "run");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ saved: false }), { status: 200 })),
    );
    expect(await flushToolStats()).toBe(false);
    expect(pendingToolStats()["reverse-cost"]).toEqual({ run: 1 });
  });
});
