/**
 * WIKIPEDIA TALEP ÖLÇÜMÜ — kimlik ve başlık eşleşmesi testleri.
 *
 * Ölçülen hata: Wikimedia araması tarayıcı taklidi User-Agent'a 429 veriyordu;
 * bu yüzden her anahtar kelime `estimated` düşüyor ve video motoru ölçülmüş
 * talep bulamıyordu. Ayrıca ilk arama sonucu alakasız olabiliyor
 * ("neck fan" → "Polo neck"); ölçüm sayılmadan önce başlık doğrulanır.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { getWikipediaDemand, wikiTitleMatches } from "@/lib/market-data.server";

describe("wikiTitleMatches", () => {
  it("anahtar kelimenin tüm anlamlı kelimeleri başlıkta olmalı", () => {
    expect(wikiTitleMatches("posture corrector", "Posture_corrector")).toBe(true);
    expect(wikiTitleMatches("resistance bands set", "Resistance_band")).toBe(true);
    expect(wikiTitleMatches("neck fan", "Polo_neck")).toBe(false);
    expect(wikiTitleMatches("led wall mirror", "Led_Zeppelin")).toBe(false);
    expect(wikiTitleMatches("silicone utensils", "Silicone")).toBe(false);
    expect(wikiTitleMatches("set", "Set")).toBe(false);
  });
});

describe("getWikipediaDemand", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("tanıtıcı kimlik gönderir ve alakasız başlığı ölçüme katmaz", async () => {
    const calls: { url: string; ua: string | null }[] = [];
    const items = Array.from({ length: 30 }, (_, i) => ({
      timestamp: `202612${String((i % 28) + 1).padStart(2, "0")}00`,
      views: 100 + i,
    }));
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const ua = new Headers(init?.headers).get("user-agent");
      calls.push({ url, ua });
      if (url.includes("api.wikimedia.org")) {
        return new Response(
          JSON.stringify({ pages: [{ title: "Polo neck" }, { title: "Posture corrector" }] }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(JSON.stringify({ items }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    const res = await getWikipediaDemand("posture corrector");
    expect(res).not.toBeNull();
    expect(res?.title).toBe("Posture_corrector");
    expect(calls[0]?.url).toContain("api.wikimedia.org");
    expect(calls[0]?.ua).toContain("ArolessBot/");
    expect(calls.some((c) => c.url.includes("Polo_neck"))).toBe(false);
    expect(calls.every((c) => (c.ua ?? "").includes("ArolessBot/"))).toBe(true);
  });

  it("uyuşan başlık yoksa ölçüm uydurmaz, null döner", async () => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (url.includes("api.wikimedia.org")) {
        return new Response(JSON.stringify({ pages: [{ title: "Polo neck" }] }), { status: 200 });
      }
      return new Response(JSON.stringify({ items: [] }), { status: 404 });
    });

    expect(await getWikipediaDemand("neck fan")).toBeNull();
    expect(calls.some((u) => u.includes("Polo_neck"))).toBe(false);
  });
});
