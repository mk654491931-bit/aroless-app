/**
 * ARAÇ ZİNCİRİ — bir aracın çıktısını doğal sonraki adıma bağlar.
 *
 * NEDEN VAR: Kullanıcı "maliyeti hesapladım, şimdi ne yapacağım?" sorusunun
 * cevabını kendisi aramak zorundaydı. Her AI aracı için sıradaki 1-2 araç
 * burada tanımlıdır; bağlantı aktif ürünü (`?product=`) ve doğru bölümü
 * (`#hash`) taşır. Etiket ve rota katalogdan okunur; elle ad tutulmaz.
 */
import { TOOL_HUBS, type ToolRoute } from "./tools-catalog";
import type { ToolId } from "./tools-prompts.server";

export type ToolLocation = {
  toolId: string;
  label: string;
  url: ToolRoute;
  hash?: string;
};

export type NextStep = ToolLocation & { href: string };

/** Araç → sıradaki araçlar. Tüm AI araçları en az bir sonraki adıma sahiptir. */
export const NEXT_STEPS: Record<ToolId, ToolId[]> = {
  "supplier-negotiator": ["offer-analyzer", "legitimacy-detector"],
  "offer-analyzer": ["reverse-cost", "landed-cost"],
  "legitimacy-detector": ["compliance-check", "milestone-shield"],
  "review-spec-sheet": ["listing-seo", "growth-plan"],
  "compliance-check": ["landed-cost", "listing-seo"],
  "reverse-cost": ["landed-cost", "price-strategy"],
  "landed-cost": ["capital-planner", "price-strategy"],
  "capital-planner": ["growth-plan", "milestone-shield"],
  "desi-optimizer": ["landed-cost", "price-strategy"],
  "milestone-shield": ["legitimacy-detector", "capital-planner"],
  "hs-classifier": ["landed-cost", "compliance-check"],
  consensus: ["growth-plan", "bundle-booster"],
  "bundle-booster": ["price-strategy", "listing-seo"],
  "lead-time": ["capital-planner", "growth-plan"],
  "arbitrage-matrix": ["price-strategy", "landed-cost"],
  "ad-hook-extractor": ["listing-visual", "listing-seo"],
  "competitor-intel": ["price-strategy", "review-spec-sheet"],
  "growth-plan": ["listing-seo", "bundle-booster"],
  "listing-seo": ["listing-visual", "price-strategy"],
  "listing-visual": ["review-sentiment", "listing-seo"],
  "review-sentiment": ["review-spec-sheet", "listing-seo"],
  "price-strategy": ["bundle-booster", "growth-plan"],
  news: ["consensus", "growth-plan"],
};

/** Katalogdan aracın ekranını ve etiketini bulur. */
export function findToolLocation(toolId: string): ToolLocation | null {
  for (const hub of TOOL_HUBS) {
    const tool = hub.tools.find((item) => item.id === toolId);
    if (!tool) continue;
    const hash = tool.href
      ? undefined
      : hub.route.startsWith("/tools/")
        ? String(tool.id)
        : undefined;
    return {
      toolId: String(tool.id),
      label: tool.label,
      url: tool.href ?? hub.route,
      ...(hash ? { hash } : {}),
    };
  }
  return null;
}

/** Rota + ürün bağlamı + bölüm bağlantısını tek URL'de birleştirir. */
export function toolHref(
  location: Pick<ToolLocation, "url" | "hash">,
  product?: string,
): string {
  const query = product?.trim() ? `?product=${encodeURIComponent(product.trim().slice(0, 120))}` : "";
  const hash = location.hash ? `#${location.hash}` : "";
  return `${location.url}${query}${hash}`;
}

export function nextStepsFor(toolId: string, product?: string): NextStep[] {
  const ids = NEXT_STEPS[toolId as ToolId];
  if (!Array.isArray(ids)) return [];
  const out: NextStep[] = [];
  for (const id of ids) {
    const location = findToolLocation(id);
    if (!location) continue;
    out.push({ ...location, href: toolHref(location, product) });
  }
  return out;
}
