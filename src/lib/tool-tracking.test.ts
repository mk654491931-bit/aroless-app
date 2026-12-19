import { beforeEach, describe, expect, it } from "vitest";
import {
  addTracker,
  clearToolTracking,
  clearTrackerAlerts,
  listAlerts,
  listTrackers,
  markAlertRead,
  recordToolRun,
  removeTracker,
} from "./tool-tracking";

describe("tool-tracking", () => {
  beforeEach(() => clearToolTracking());

  it("aynı ürün + araç için tek takip kaydı oluşturur", () => {
    const a = addTracker({
      toolId: "reverse-cost",
      toolLabel: "Reverse Cost Engineer",
      product: "Vakumlu termos",
      value: 70,
      now: "2026-12-01T10:00:00.000Z",
    });
    const b = addTracker({
      toolId: "reverse-cost",
      toolLabel: "Reverse Cost Engineer",
      product: "vakumlu termos",
      value: 80,
      now: "2026-12-01T11:00:00.000Z",
    });
    expect(a?.id).toBe(b?.id);
    expect(listTrackers()).toHaveLength(1);
    expect(listTrackers()[0].baselineValue).toBe(80);
  });

  it("küçük değişimde uyarı üretmez, eşik aşılınca uyarı üretir", () => {
    addTracker({
      toolId: "reverse-cost",
      toolLabel: "Reverse Cost Engineer",
      product: "Vakumlu termos",
      value: 60,
      thresholdPct: 10,
    });
    // %5 değişim → eşik altında
    expect(
      recordToolRun({
        toolId: "reverse-cost",
        product: "Vakumlu termos",
        result: { score: 63 },
      }),
    ).toHaveLength(0);
    expect(listTrackers()[0].lastValue).toBe(63);
    // 63 → 75 = %19, eşik üstünde
    const alerts = recordToolRun(
      {
        toolId: "reverse-cost",
        product: "vakumlu termos",
        result: { score: 75 },
      },
      "2026-12-02T10:00:00.000Z",
    );
    expect(alerts).toHaveLength(1);
    expect(alerts[0].message).toContain("Skor 63 → 75");
    expect(listAlerts()).toHaveLength(1);
    expect(listTrackers()[0].lastValue).toBe(75);
  });

  it("farklı araç veya ürün için uyarı üretmez", () => {
    addTracker({
      toolId: "reverse-cost",
      toolLabel: "Reverse Cost Engineer",
      product: "Vakumlu termos",
      value: 50,
    });
    expect(
      recordToolRun({ toolId: "landed-cost", product: "Vakumlu termos", result: { score: 90 } }),
    ).toHaveLength(0);
    expect(
      recordToolRun({ toolId: "reverse-cost", product: "Pilates minderi", result: { score: 90 } }),
    ).toHaveLength(0);
    expect(listAlerts()).toHaveLength(0);
  });

  it("yalnız düşüş yönünde takip yalnız düşüşte uyarır", () => {
    addTracker({
      toolId: "landed-cost",
      toolLabel: "Landed Cost Calculator",
      product: "Termos",
      metric: "confidence",
      value: 70,
      thresholdPct: 10,
      direction: "down",
    });
    expect(
      recordToolRun({ toolId: "landed-cost", product: "Termos", result: { confidence: 90 } }),
    ).toHaveLength(0);
    const alerts = recordToolRun({
      toolId: "landed-cost",
      product: "Termos",
      result: { confidence: 55 },
    });
    expect(alerts).toHaveLength(1);
    expect(alerts[0].message).toContain("Güven");
  });

  it("uyarıyı okundu işaretler, temizler ve takibi kaldırır", () => {
    addTracker({
      toolId: "reverse-cost",
      toolLabel: "Reverse Cost Engineer",
      product: "Termos",
      value: 50,
    });
    recordToolRun({ toolId: "reverse-cost", product: "Termos", result: { score: 80 } });
    const alert = listAlerts()[0];
    markAlertRead(alert.id);
    expect(listAlerts()[0].read).toBe(true);
    clearTrackerAlerts();
    expect(listAlerts()).toHaveLength(0);
    removeTracker(listTrackers()[0].id);
    expect(listTrackers()).toHaveLength(0);
  });
});
