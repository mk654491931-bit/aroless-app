/**
 * İSİM VE LİNK BİRLİĞİ — katalog, menü ve araç kartları aynı adı kullanır.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { TOOL_HUBS, catalogLabelFor } from "./tools-catalog";

const read = (rel: string) =>
  readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

const ROUTE_FILES: Record<string, string> = {
  "/tools/sourcing": "../routes/tools/sourcing.tsx",
  "/tools/finance": "../routes/tools/finance.tsx",
  "/tools/growth": "../routes/tools/growth.tsx",
  "/tools/listing": "../routes/tools/listing.tsx",
};

describe("araç adı birliği", () => {
  it("menü başlığı her araç için katalog etiketini verir", () => {
    for (const hub of TOOL_HUBS) {
      for (const tool of hub.tools) {
        if (hub.route.startsWith("/tools/")) {
          expect(catalogLabelFor({ url: hub.route, hash: String(tool.id) }), String(tool.id)).toBe(
            tool.label,
          );
        } else {
          const url = tool.href ?? hub.route;
          expect(catalogLabelFor({ url }), String(tool.id)).toBe(tool.label);
        }
      }
    }
  });

  it("katalogdaki AI aracının etiketi kendi route kartında birebir geçer", () => {
    const drift: string[] = [];
    for (const hub of TOOL_HUBS) {
      const file = ROUTE_FILES[hub.route];
      if (!file) continue;
      const source = read(file);
      for (const tool of hub.tools) {
        if (!source.includes(tool.label)) drift.push(`${String(tool.id)} → ${tool.label}`);
      }
    }
    expect(drift).toEqual([]);
  });
});
