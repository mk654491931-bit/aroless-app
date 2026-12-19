import { describe, expect, it } from "vitest";
import { validateToolResult } from "./tools-schema";

const VALID = {
  headline: "Marj %31 ile girilir",
  verdict: "GİRİLİR",
  score: 78,
  metrics: [{ label: "Maks. COGS", value: "$9.40", tone: "profit" }],
  bullets: ["Amazon komisyonu %15."],
  risks: ["Kur riski."],
  actions: ["Numune sipariş et."],
  assumptions: ["FBA ücreti 2026 tarifesi."],
  table: { columns: ["Kanal", "Marj"], rows: [["Amazon US", "%31"]] },
  document: null,
};

describe("tools-schema", () => {
  it("geçerli sonucu kabul eder ve alanları temizler", () => {
    const res = validateToolResult({ ...VALID, headline: "  Marj %31  ", score: 140 });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value.headline).toBe("Marj %31");
    expect(res.value.score).toBe(100);
    expect(res.value.metrics).toHaveLength(1);
    expect(res.value.table?.rows).toHaveLength(1);
  });

  it("boş veya yalnız başlıklı yanıtı reddeder", () => {
    expect(validateToolResult({}).ok).toBe(false);
    expect(validateToolResult({ headline: "Sadece başlık" }).ok).toBe(false);
    expect(validateToolResult(null).ok).toBe(false);
    expect(validateToolResult("metin").ok).toBe(false);
  });

  it("yanlış tipte yapıyı reddeder (yedek motor tetiklenir)", () => {
    expect(validateToolResult({ ...VALID, metrics: { label: "x" } }).ok).toBe(false);
    expect(validateToolResult({ ...VALID, bullets: "madde" }).ok).toBe(false);
    expect(validateToolResult({ ...VALID, table: { columns: "A", rows: [] } }).ok).toBe(false);
    expect(validateToolResult({ ...VALID, metrics: [{ label: "x" }] }).ok).toBe(false);
    expect(validateToolResult({ ...VALID, score: "yüksek" }).ok).toBe(false);
  });

  it("eksik isteğe bağlı alanları boş listelerle tamamlar", () => {
    const res = validateToolResult({
      headline: "Sonuç",
      document: "Hazır metin",
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value.metrics).toEqual([]);
    expect(res.value.bullets).toEqual([]);
    expect(res.value.document).toBe("Hazır metin");
  });
});
