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
