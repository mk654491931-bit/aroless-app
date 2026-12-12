// SATILABİLİRLİK KATMANI TESTLERİ — "en iyi 5 ürün" iddiasının ölçülebilir
// olduğunu sabitler:
//   1. Rol ağırlıklı konsey ortalaması eşit ortalamadan farklıdır ve oy yoksa
//      `null` döner (uydurma 50 yok),
//   2. marj ölçülmemişse puan kanıt oranıyla kısılır — "veri yok" asla
//      "satılabilir" olmaz,
//   3. ölçülmüş engeller (düşük marj, düşük bilet, pazar bariyeri) bandı
//      "gönder"den çıkarır,
//   4. 5'lik liste ÇEŞİTLİLİKLE seçilir: aynı ürünün 5 varyantı listeye girmez,
//   5. tüm fonksiyonlar deterministiktir (aynı girdi → aynı çıktı).
import { describe, expect, it } from "vitest";

import {
  COUNCIL_SELLABILITY_WEIGHTS,
  SELLABILITY_BAND_LABELS,
  auditTopFive,
  marginScore,
  nameSimilarity,
  parsePriceBandUsd,
  priceHeadroomScore,
  selectDiverseTop,
  sellabilityReport,
  weightedCouncilScore,
} from "./velora-sellability";

describe("rol ağırlıklı konsey ortalaması", () => {
  it("eşit ağırlıklı ortalamadan farklıdır ve CFO ağırlığı daha yüksektir", () => {
    const equal = weightedCouncilScore(
      {
        cfo: 40,
        cmo: 90,
        cro: 90,
        trend_hunter: 90,
        competitor_intel: 90,
        ux_specialist: 90,
        supply_chain: 90,
        pricing_strategist: 40,
        logistics_cost: 90,
        compliance_officer: 90,
        retention_ltv: 90,
        creative_director: 90,
        channel_fit: 90,
        independent_data_auditor: 90,
      },
      // Tüm ağırlıkları 1 yapan test anahtarı: eşit ortalama = 80.
      Object.fromEntries(Object.keys(COUNCIL_SELLABILITY_WEIGHTS).map((k) => [k, 1])),
    );
    expect(equal.score).toBe(83);

    const weighted = weightedCouncilScore({
      cfo: 40,
      pricing_strategist: 40,
      cmo: 90,
      cro: 90,
      trend_hunter: 90,
      competitor_intel: 90,
      ux_specialist: 90,
      supply_chain: 90,
      logistics_cost: 90,
      compliance_officer: 90,
      retention_ltv: 90,
      creative_director: 90,
      channel_fit: 90,
      independent_data_auditor: 90,
    });
    expect(weighted.score).not.toBeNull();
    expect(weighted.score!).toBeLessThan(equal.score!);
    expect(weighted.votes).toBe(14);
  });

  it("hiç oy yoksa null döner — uydurma 50 üretmez", () => {
    const result = weightedCouncilScore({});
    expect(result.score).toBeNull();
    expect(result.votes).toBe(0);
  });

  it("geçersiz ve sıfır puanları saymaz", () => {
    const result = weightedCouncilScore({ cfo: 0, cmo: Number.NaN, cro: 70 });
    expect(result.votes).toBe(1);
    expect(result.score).toBe(70);
  });
});

describe("yardımcı ölçekler", () => {
  it("fiyat bandını okur, uydurmaz", () => {
    expect(parsePriceBandUsd("$39.99 - $59.99")).toEqual({ min: 39.99, max: 59.99 });
    expect(parsePriceBandUsd("1.299,00 TL")).toEqual({ min: 1299, max: 1299 });
    expect(parsePriceBandUsd("")).toEqual({ min: 0, max: 0 });
  });

  it("marj ve fiyat ölçekleri tek yönlüdür", () => {
    expect(marginScore(10)).toBe(0);
    expect(marginScore(55)).toBe(100);
    expect(marginScore(0)).toBe(50);
    expect(priceHeadroomScore(8)).toBeLessThan(priceHeadroomScore(25));
    expect(priceHeadroomScore(25)).toBeLessThan(priceHeadroomScore(80));
    expect(priceHeadroomScore(0)).toBe(50);
  });

  it("ad benzerliği kopyaları yakalar", () => {
    const a = "Portable Mini Ice Maker 12kg";
    const b = "Portable Mini Ice Maker 12 kg";
    const c = "Stainless Steel Dog Crate";
    expect(nameSimilarity(a, b)).toBeGreaterThan(0.6);
    expect(nameSimilarity(a, c)).toBeLessThan(0.2);
  });
});

describe("sellabilityReport", () => {
  const strongScores = {
    cfo: 82,
    pricing_strategist: 80,
    competitor_intel: 76,
    trend_hunter: 78,
    independent_data_auditor: 74,
    logistics_cost: 72,
    compliance_officer: 80,
    cmo: 74,
    channel_fit: 76,
    supply_chain: 70,
    retention_ltv: 72,
    cro: 78,
    creative_director: 70,
    ux_specialist: 72,
  };

  it("ölçülmüş güçlü kanıtla 'ship' bandına çıkar", () => {
    const report = sellabilityReport({
      name: "Countertop Nugget Ice Maker",
      category: "Kitchen Appliances",
      priceRange: "$129 - $189",
      marginPct: 48,
      demandScore: 78,
      competitionScore: 72,
      agentScores: strongScores,
      votes: 14,
      spread: 6,
      barrierCount: 0,
      verified: true,
    });
    expect(report.band).toBe("ship");
    expect(report.blockers).toHaveLength(0);
    expect(report.evidence).toBeGreaterThan(0.9);
    expect(report.weightedCouncil).not.toBeNull();
  });

  it("kanıt yokken puan kısılır ve 'ship' denmez", () => {
    const report = sellabilityReport({ name: "Mystery Gadget" });
    expect(report.band).toBe("hold");
    expect(report.evidence).toBe(0);
    expect(report.unknowns.length).toBeGreaterThan(2);
  });

  it("düşük marj ölçülmüş engeldir ve bandı 'gönder'den çıkarır", () => {
    const report = sellabilityReport({
      name: "Countertop Nugget Ice Maker",
      priceRange: "$129 - $189",
      marginPct: 12,
      demandScore: 78,
      competitionScore: 72,
      agentScores: strongScores,
      votes: 14,
      spread: 6,
      verified: true,
    });
    expect(report.blockers.some((b) => b.includes("Marj"))).toBe(true);
    expect(report.band).not.toBe("ship");
  });

  it("düşük bilet ve pazar bariyeri ayrı ayrı engeldir", () => {
    const cheap = sellabilityReport({
      name: "Phone Stand",
      priceRange: "$6 - $9",
      marginPct: 45,
      demandScore: 70,
      competitionScore: 60,
      agentScores: strongScores,
      votes: 12,
      verified: true,
    });
    expect(cheap.blockers.some((b) => b.includes("Düşük bilet"))).toBe(true);

    const barrier = sellabilityReport({
      name: "Vitamin Gummy Supplement",
      category: "Supplement",
      priceRange: "$39 - $49",
      marginPct: 50,
      demandScore: 80,
      competitionScore: 60,
      agentScores: strongScores,
      votes: 12,
      barrierCount: 2,
      verified: true,
    });
    expect(barrier.blockers.some((b) => b.includes("bariyer"))).toBe(true);
  });

  it("bölünmüş konsey engel olarak yazılır", () => {
    const report = sellabilityReport({
      name: "Robot Vacuum",
      priceRange: "$199 - $249",
      marginPct: 40,
      demandScore: 80,
      competitionScore: 70,
      agentScores: strongScores,
      votes: 14,
      spread: 32,
      verified: true,
    });
    expect(report.blockers.some((b) => b.includes("bölünmüş"))).toBe(true);
  });

  it("deterministiktir: aynı girdi aynı raporu verir", () => {
    const input = {
      name: "Robot Vacuum",
      priceRange: "$199 - $249",
      marginPct: 40,
      demandScore: 80,
      competitionScore: 70,
      agentScores: strongScores,
      votes: 14,
      verified: true,
    };
    expect(JSON.stringify(sellabilityReport(input))).toBe(JSON.stringify(sellabilityReport(input)));
  });

  it("her bandın okunabilir etiketi vardır", () => {
    for (const key of ["ship", "validate", "hold"] as const) {
      expect(SELLABILITY_BAND_LABELS[key].label.length).toBeGreaterThan(0);
    }
  });
});

describe("5'lik liste çeşitliliği", () => {
  const rows = [
    "Roborock Q7 L5 Robot Vacuum",
    "Roborock Q7 L5 Robot Vacuum Pro",
    "Roborock Q7 L5 Robot Vacuum Max",
    "Dreame L10s Robot Vacuum",
    "Nugget Ice Maker Countertop",
    "Stainless Dog Crate Large",
  ];

  it("aynı ürünün varyantlarını listeye doldurmaz", () => {
    const { picked } = selectDiverseTop(rows, 5, (row) => row);
    const vacuums = picked.filter((row) => row.includes("Robot Vacuum")).length;
    // 3 temiz varyant ertelenir; ilk 3 sıraya farklı markalar girer.
    expect(new Set(picked.slice(0, 3).map((row) => row.split(" ")[0])).size).toBe(3);
    expect(vacuums).toBeLessThan(4);
    expect(picked).toHaveLength(5);
  });

  it("benzersiz aday sayısı azsa listeyi UYDURMAZ, kısa bırakır", () => {
    const only = ["Robot Vacuum A", "Robot Vacuum A Plus", "Robot Vacuum A Max"];
    const { picked, similarDeferred } = selectDiverseTop(only, 5, (row) => row);
    expect(picked).toHaveLength(3);
    expect(similarDeferred).toBe(0);
  });

  it("boş havuzda boş liste döner", () => {
    const { picked } = selectDiverseTop([], 5, (row) => String(row));
    expect(picked).toEqual([]);
  });
});

describe("ücretsiz kaynak kanıtı (Faz 0) satılabilirliğe girer", () => {
  it("ürünün kendi marjı yoksa perakende + canlı tedarikten YAKLAŞIK marj hesaplar", () => {
    const report = sellabilityReport({
      name: "Countertop Nugget Ice Maker",
      priceRange: "$149 - $199",
      demandScore: 70,
      competitionScore: 60,
      votes: 12,
      councilScore: 72,
      verified: true,
      market: { supplierCostUsd: 32, supplierLive: true, retailMedianUsd: 159 },
    });
    const margin = report.signals.find((signal) => signal.id === "margin")!;
    expect(margin.status).toBe("partial");
    expect(margin.detail).toContain("yaklaşık");
    expect(report.highlights.some((line) => line.includes("Tedarik"))).toBe(true);
    // Yaklaşık marj engel ÜRETMEZ (niş ortalamasıdır).
    expect(report.blockers.some((b) => b.includes("Marj"))).toBe(false);
  });

  it("canlı tedarik fiyatına göre çok dar fiyat bandı engeldir", () => {
    const report = sellabilityReport({
      name: "Phone Stand",
      priceRange: "$18 - $24",
      demandScore: 70,
      votes: 12,
      councilScore: 70,
      market: { supplierCostUsd: 15, supplierLive: true },
    });
    expect(report.blockers.some((b) => b.includes("tedarik maliyetine dar"))).toBe(true);
  });

  it("ürün talep puanı yoksa Google Trends momentumu kullanılır", () => {
    const rising = sellabilityReport({
      name: "Mini Ice Maker",
      votes: 12,
      councilScore: 60,
      market: { trendMomentumPct: 25 },
    });
    const falling = sellabilityReport({
      name: "Mini Ice Maker",
      votes: 12,
      councilScore: 60,
      market: { trendMomentumPct: -20 },
    });
    const demandOf = (report: ReturnType<typeof sellabilityReport>) =>
      report.signals.find((signal) => signal.id === "demand")!;
    expect(demandOf(rising).status).toBe("partial");
    expect(demandOf(rising).score).toBeGreaterThan(demandOf(falling).score);
    expect(demandOf(rising).detail).toContain("Google Trends");
  });

  it("Reddit şikâyetleri kalite sinyali üretir, uydurma yapmaz", () => {
    const clean = sellabilityReport({
      name: "Ice Maker",
      votes: 12,
      councilScore: 70,
      market: { redditCount: 5, complaintCount: 0 },
    });
    const noisy = sellabilityReport({
      name: "Ice Maker",
      votes: 12,
      councilScore: 70,
      market: { redditCount: 5, complaintCount: 4 },
    });
    expect(clean.signals.some((s) => s.id === "quality")).toBe(true);
    expect(clean.score).toBeGreaterThan(noisy.score);
    expect(noisy.unknowns.some((line) => line.includes("şikâyet riski"))).toBe(true);
    // Kanıt yoksa kalite sinyali hiç eklenmez.
    const none = sellabilityReport({ name: "Ice Maker" });
    expect(none.signals.some((s) => s.id === "quality")).toBe(false);
  });
});

describe("5'lik liste denetimi", () => {
  const report = (band: "ship" | "validate" | "hold", score: number, evidence: number) => ({
    ...sellabilityReport({ name: "X" }),
    band,
    score,
    evidence,
  });

  it("band dağılımını, kanıt ortalamasını ve aile tekrarını sayar", () => {
    const audit = auditTopFive([
      { name: "Roborock Q7 Robot Vacuum", sellability: report("ship", 78, 0.9) },
      { name: "Roborock Q7 Robot Vacuum Pro", sellability: report("validate", 62, 0.6) },
      { name: "Nugget Ice Maker", sellability: report("ship", 74, 0.8) },
    ]);
    expect(audit.count).toBe(3);
    expect(audit.ship).toBe(2);
    expect(audit.validate).toBe(1);
    expect(audit.hold).toBe(0);
    expect(audit.averageScore).toBe(71);
    expect(audit.averageEvidence).toBe(77);
    expect(audit.duplicateFamilies).toBeGreaterThan(0);
  });

  it("boş listede sıfır döner, uydurma yapmaz", () => {
    expect(auditTopFive([])).toMatchObject({ count: 0, ship: 0, averageEvidence: 0 });
  });
});

describe("fiyat kanıtı yedeği", () => {
  it("ürün bandı yoksa gözlenen perakende medyanı `partial` olarak kullanılır", () => {
    const report = sellabilityReport({
      name: "Countertop Ice Maker",
      votes: 10,
      councilScore: 65,
      market: { retailMedianUsd: 89 },
    });
    const price = report.signals.find((signal) => signal.id === "price")!;
    expect(price.status).toBe("partial");
    expect(price.detail).toContain("89");
    expect(report.unknowns).not.toContain("fiyat bandı");
  });

  it("hiç fiyat kanıtı yoksa alan eksik kalır", () => {
    const report = sellabilityReport({ name: "Countertop Ice Maker" });
    expect(report.signals.find((signal) => signal.id === "price")!.status).toBe("missing");
    expect(report.unknowns).toContain("fiyat bandı");
  });
});
