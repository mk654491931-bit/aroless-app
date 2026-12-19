import { describe, expect, it } from "vitest";
import {
  FREIGHT_LANES,
  MARKET_RULES,
  buildRuleTableContext,
  freightLane,
  freightLaneHint,
  marketRule,
} from "./tool-rule-tables";

describe("tool-rule-tables", () => {
  it("ülke ve kanal adından pazar kuralını bulur", () => {
    expect(marketRule("US")?.id).toBe("us");
    expect(marketRule("Amazon EU")?.id).toBe("eu");
    expect(marketRule("Amazon.de")?.id).toBe("eu");
    expect(marketRule("UK")?.id).toBe("uk");
    expect(marketRule("Trendyol")?.id).toBe("tr");
    expect(marketRule("bilinmeyen")).toBeNull();
    expect(marketRule("")).toBeNull();
  });

  it("rota metninden navlun hattını bulur ve özet üretir", () => {
    expect(freightLane("CN → US")?.id).toBe("cn-us");
    expect(freightLane("CN -> EU")?.id).toBe("cn-eu");
    expect(freightLane("bilinmeyen rota")).toBeNull();
    const hint = freightLaneHint("CN → US");
    expect(hint).toContain("Çin → ABD");
    expect(hint).toContain("/kg");
    expect(hint).toContain("model");
  });

  it("her kural ve hattın resmi/doğrulama bilgisi vardır", () => {
    for (const rule of MARKET_RULES) {
      expect(rule.certificates.length).toBeGreaterThan(0);
      expect(rule.officialUrl.startsWith("https://")).toBe(true);
      expect(rule.importVat.length).toBeGreaterThan(4);
    }
    for (const lane of FREIGHT_LANES) {
      expect(lane.seaPerKgUsd[0]).toBeLessThan(lane.seaPerKgUsd[1]);
      expect(lane.airPerKgUsd[0]).toBeGreaterThan(0);
    }
  });

  it("AI prompt bağlamı ilgili araçta kural bloğu ve kaynak üretir", () => {
    const hs = buildRuleTableContext("hs-classifier", {
      product: "termos",
      destination: "US",
    });
    expect(hs?.text).toContain("PAZAR KURAL TABLOSU");
    expect(hs?.text).toContain("FCC");
    expect(hs?.sources[0].label).toContain("Kural tablosu");
    expect(hs?.sources[0].url).toContain("hts.usitc.gov");

    const finance = buildRuleTableContext("landed-cost", {
      route: "CN → US",
    });
    expect(finance?.text).toContain("NAVLUN HATTI TABLOSU");
    expect(finance?.text).toContain("PAZAR KURAL TABLOSU");
    expect(finance?.sources.length).toBeGreaterThanOrEqual(1);

    // Kural tablosu olmayan araçta bağlam eklenmez.
    expect(buildRuleTableContext("listing-visual", { product: "x" })).toBeNull();
  });
});
