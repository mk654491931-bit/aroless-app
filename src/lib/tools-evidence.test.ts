import { describe, expect, it } from "vitest";
import {
  ensureEvidence,
  evidenceSummary,
  inferConfidence,
  latestSourceDate,
} from "./tools-evidence";

describe("tools-evidence", () => {
  it("canlı kaynak yoksa varsayım ekler ve model tahmini olarak işaretler", () => {
    const out = ensureEvidence(
      { headline: "Marj %31", metrics: [], confidence: undefined, assumptions: [] },
      { ranAt: "2026-12-20T10:00:00.000Z" },
    );
    expect(out.asOf).toBe("2026-12-20");
    expect(out.confidence).toBeGreaterThan(0);
    expect(out.assumptions.length).toBeGreaterThanOrEqual(2);
    expect(out.assumptions.join(" ")).toMatch(/doğrulanmalı/);
    const summary = evidenceSummary(out);
    expect(summary.level).toBe("model");
    expect(summary.sourceCount).toBe(0);
    expect(summary.label).toContain("model tahmini");
  });

  it("canlı kaynak varsa kaynak tarihini ve sayısını özetler", () => {
    const out = ensureEvidence({
      headline: "Kur güncel",
      score: 70,
      assumptions: ["Kur 2026-12-19 tarihli kaynaktan alındı."],
      sources: [
        { label: "Canlı FX", url: "https://example.com", fetchedAt: "2026-12-18T09:00:00.000Z" },
        { label: "Tedarikçi sayfası", fetchedAt: "2026-12-19T08:00:00.000Z" },
      ],
    });
    expect(out.asOf).toBe("2026-12-19");
    expect(out.sources).toHaveLength(2);
    const summary = evidenceSummary(out);
    expect(summary.level).toBe("live");
    expect(summary.sourceCount).toBe(2);
    expect(summary.label).toContain("2 canlı kaynak");
    // Mevcut varsayım korunur, gereksiz yere çoğaltılmaz.
    expect(out.assumptions).toHaveLength(1);
  });

  it("güven puanını 0-100 aralığına sabitler, yoksa skordan türetir", () => {
    expect(ensureEvidence({ confidence: 250 }).confidence).toBe(100);
    expect(ensureEvidence({ confidence: -5 }).confidence).toBe(0);
    expect(ensureEvidence({ score: 80 }).confidence).toBe(inferConfidence(80, 0));
    expect(ensureEvidence({}).confidence).toBeGreaterThan(0);
    expect(inferConfidence(80, 2)).toBeGreaterThan(inferConfidence(80, 0));
  });

  it("yerel kural tablosunu canlı kaynak saymaz", () => {
    const out = ensureEvidence({
      headline: "Kural özeti",
      sources: [
        {
          label: "Kural tablosu (yerel) · ABD",
          url: "https://hts.usitc.gov/",
          fetchedAt: "2026-12-01",
        },
      ],
    });
    const summary = evidenceSummary(out);
    expect(summary.level).toBe("model");
    expect(summary.label).toContain("kural tablosu");
    expect(summary.label).not.toContain("canlı ağ");
    expect(summary.label).not.toContain("canlı kaynak");
  });

  it("kaynak tarihlerinden en yenisini seçer", () => {
    expect(
      latestSourceDate([
        { label: "a", fetchedAt: "2026-12-18T09:00:00.000Z" },
        { label: "b", fetchedAt: "2026-12-19T08:00:00.000Z" },
        { label: "c", fetchedAt: "bozuk" },
      ]),
    ).toBe("2026-12-19");
  });
});
