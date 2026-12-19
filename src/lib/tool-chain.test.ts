import { describe, expect, it } from "vitest";
import { TOOL_PROVIDER, type ToolId } from "./tools-prompts.server";
import { NEXT_STEPS, findToolLocation, nextStepsFor, toolHref } from "./tool-chain";

describe("tool-chain", () => {
  it("her AI aracı en az bir sonraki adıma sahiptir", () => {
    for (const tool of Object.keys(TOOL_PROVIDER) as ToolId[]) {
      expect(NEXT_STEPS[tool]?.length ?? 0, tool).toBeGreaterThan(0);
    }
  });

  it("sonraki adımlar gerçek, kendine dönmeyen araçlardır", () => {
    for (const [tool, next] of Object.entries(NEXT_STEPS)) {
      expect(next).not.toContain(tool);
      for (const target of next) {
        expect(findToolLocation(target), `${tool} → ${target}`).not.toBeNull();
      }
    }
  });

  it("bağlantı ürün bağlamını ve bölümü taşır", () => {
    const steps = nextStepsFor("landed-cost", "Vakumlu termos");
    expect(steps.length).toBeGreaterThan(0);
    const first = steps[0];
    expect(first.href).toContain("/tools/");
    expect(first.href).toContain("?product=Vakumlu%20termos");
    expect(first.href).toContain("#");
    expect(first.label.length).toBeGreaterThan(2);
  });

  it("ürün yoksa yalın bağlantı üretir", () => {
    expect(toolHref({ url: "/tools/finance", hash: "landed-cost" })).toBe(
      "/tools/finance#landed-cost",
    );
    expect(toolHref({ url: "/tools/finance", hash: "landed-cost" }, "  ")).toBe(
      "/tools/finance#landed-cost",
    );
  });
});
