/**
 * Instagram Reels taslakları testleri (saf mantık + sahte DB/ağ).
 *
 * Kilitlenen sözleşme:
 *  - Yalnız ÖLÇÜLMÜŞ veri taslağa girer; en yüksek 30 günlük talep seçilir.
 *  - Günde 2 taslak (TR + EN) üretilir, ikisi de aynı ölçülmüş nişi anlatır.
 *  - Taslaklar kendiliğinden PAYLAŞILMAZ; onay e-postası gider, onay sayfası
 *    imzalı jeton ister. Yayınlanan taslak ikinci kez yayınlanmaz.
 *  - Instagram bağlı değilse (elle paylaşım modu) tek e-posta videoyu indirme
 *    bağlantısı ve hazır açıklamayla birlikte gönderir; taslak `manual` olur
 *    ve Instagram'a hiç çağrı gitmez.
 *  - Render/Instagram hataları çökertmez; `note` alanına neden yazılır.
 *  - API anahtarları ve token'lar sonuç, kuyruk veya nota sızmaz.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type AnyRecord = Record<string, unknown>;

const h = vi.hoisted(() => {
  const store = new Map<string, unknown>();
  const state = {
    store,
    writeFails: false,
    radarRows: [] as unknown[],
    renderMode: "done" as "done" | "running" | "error",
    igMode: "ok" as "ok" | "container_error" | "poll_forever",
    renderCalls: 0,
    igCalls: [] as { url: string; method: string; body: string }[],
    igPolls: 0,
  };
  const client = {
    from(table: string) {
      if (table !== "growth_state") throw new Error(`unexpected table: ${table}`);
      return {
        select(_cols: string) {
          const info: { key?: string } = {};
          const builder = {
            eq(_col: string, value: string) {
              info.key = value;
              return builder;
            },
            maybeSingle() {
              const has = info.key !== undefined && state.store.has(info.key);
              return Promise.resolve({
                data: has ? { payload: state.store.get(info.key!) } : null,
                error: null,
              });
            },
          };
          return builder;
        },
        upsert(row: { key: string; payload: unknown }) {
          if (state.writeFails) {
            return Promise.resolve({ error: { message: "growth_state yok" } });
          }
          state.store.set(row.key, row.payload);
          return Promise.resolve({ error: null });
        },
      };
    },
  };

  function jsonRes(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }

  const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method ?? "GET").toUpperCase();
    const body = typeof init?.body === "string" ? init.body : "";

    if (url.startsWith("https://api.json2video.com/v2/movies")) {
      state.renderCalls += 1;
      if (method === "POST") {
        const payload = JSON.parse(body) as { "client-data"?: { draft?: string } };
        const draft = payload["client-data"]?.draft ?? "x";
        // Anahtar istek gövdesine yazılmamalı.
        expect(body).not.toContain("j2v-secret-key");
        return jsonRes({ success: true, project: `PRJ${draft.replace(/[^a-z0-9]/gi, "")}` });
      }
      const project = new URL(url).searchParams.get("project") ?? "";
      if (state.renderMode === "error") {
        return jsonRes({ success: true, movie: { status: "error", message: "render failed" } });
      }
      if (state.renderMode === "running") {
        return jsonRes({ success: true, movie: { status: "running" } });
      }
      return jsonRes({
        success: true,
        movie: {
          status: "done",
          url: `https://cdn.test/${project}.mp4`,
          thumbnail: `https://cdn.test/${project}.jpg`,
        },
      });
    }

    if (url.startsWith("https://graph.instagram.com/")) {
      state.igCalls.push({ url, method, body });
      if (url.includes("/media_publish")) return jsonRes({ id: "ig-media-123" });
      if (method === "POST" && url.endsWith("/media")) {
        if (state.igMode === "container_error") {
          return jsonRes({ error: { message: "Invalid token: ig-secret-token" } }, 400);
        }
        return jsonRes({ id: "container-1" });
      }
      state.igPolls += 1;
      if (state.igMode === "poll_forever") return jsonRes({ status_code: "IN_PROGRESS" });
      return jsonRes({ status_code: state.igPolls >= 2 ? "FINISHED" : "IN_PROGRESS" });
    }

    throw new Error(`unexpected fetch: ${url}`);
  });

  return { state, client, fetchImpl };
});

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: h.client }));
vi.mock("@/lib/growth/niche-pages.server", () => ({
  loadNicheRadarRows: async () => h.state.radarRows,
  resetNicheCacheForTests: () => {},
}));

const mail = vi.hoisted(() => ({
  sent: [] as { to: string; subject: string; html: string; text: string }[],
  fail: false,
}));

vi.mock("@/lib/email-service", () => ({
  trySendEmail: async (args: { to: string; subject: string; html: string; text: string }) => {
    if (mail.fail) return { sent: false };
    mail.sent.push(args);
    return { sent: true };
  },
}));

import {
  GROWTH_NICHES,
  nichePath,
} from "./niches";
import type { NicheRadarRow } from "./niche-page";
import {
  SOCIAL_STATE_KEY,
  SOCIAL_VOICE_TR,
  addSocialDraft,
  buildMovieJson,
  buildSocialDraft,
  buildSocialDrafts,
  escapeMovieText,
  findSocialDraft,
  formatDelta,
  movieDateLabel,
  parseSocialQueue,
  pickBestMeasuredNiche,
  signSocialToken,
  updateSocialDraft,
  verifySocialToken,
  type SocialDraft,
} from "./social-post";
import { buildSocialApprovalEmail } from "./social-approval-email";
import { INSTAGRAM_TOKEN_STATE_KEY } from "./instagram";
import { runSocialDrafts, decideSocialDraft, readSocialQueue } from "./social-drafts.server";

const NOW = Date.parse("2026-12-21T06:00:00Z");
const DAY = "2026-12-21";
const BASE = "https://ornek.test";
const SECRET = "test-social-secret";
const fan = GROWTH_NICHES[0]!;
const second = GROWTH_NICHES[1]!;

function row(niche = fan, momentum = 25, day = "2026-12-20"): NicheRadarRow {
  return {
    day,
    title: niche.productTitle,
    niche: niche.radarNiche,
    category: niche.category,
    country: "US",
    platform: niche.platform,
    winner_score: 71,
    momentum,
    price_min: 19,
    price_max: 39,
    est_margin_pct: 42,
    reason: "radar",
    payload: {
      keyword: niche.searchTerm,
      trend_source: "google-trends",
      trend_momentum_pct: momentum,
      series: [40, 45, 50],
    },
  };
}

const fastOpts = { pollIntervalMs: 0, maxPolls: 3, sleep: async () => {} };

beforeEach(() => {
  h.state.store.clear();
  h.state.writeFails = false;
  h.state.radarRows = [row()];
  h.state.renderMode = "done";
  h.state.igMode = "ok";
  h.state.renderCalls = 0;
  h.state.igCalls.length = 0;
  h.state.igPolls = 0;
  mail.sent.length = 0;
  mail.fail = false;
  vi.stubEnv("SOCIAL_APPROVAL_SECRET", SECRET);
  vi.stubEnv("JSON2VIDEO_API_KEY", "j2v-secret-key");
  vi.stubEnv("INSTAGRAM_BUSINESS_ACCOUNT_ID", "17841400000000000");
  vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "ig-secret-token");
  vi.stubEnv("APP_URL", BASE);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("ölçülmüş niş seçimi ve taslak metinleri (saf)", () => {
  it("en yüksek ölçülmüş talebi seçer; tahmini satırı yok sayar", () => {
    const estimated: NicheRadarRow = {
      ...row(second, 999),
      payload: { keyword: "x", trend_source: "estimated", trend_momentum_pct: 999 },
    };
    const best = pickBestMeasuredNiche([row(fan, 25), row(second, 42, "2026-12-19"), estimated]);
    expect(best?.niche.slug).toBe(second.slug);
    expect(best?.momentumPct).toBe(42);
    expect(pickBestMeasuredNiche([])).toBeNull();
    expect(pickBestMeasuredNiche([estimated])).toBeNull();
  });

  it("TR ve EN taslak aynı nişi anlatır, ölçülmüş rakamı ve doğru adresi taşır", () => {
    const [tr, en] = buildSocialDrafts([row(fan, 25)], DAY, BASE, NOW);
    expect(tr).toBeDefined();
    expect(en).toBeDefined();
    expect(tr!.locale).toBe("tr");
    expect(en!.locale).toBe("en");
    expect(tr!.id).toBe(`${DAY}-tr`);
    expect(en!.id).toBe(`${DAY}-en`);
    expect(tr!.slug).toBe(fan.slug);
    expect(en!.slug).toBe(fan.slug);
    expect(tr!.stat).toBe("+25%");
    // Kanca merak uyandıran bir sorudur.
    expect(tr!.hook.endsWith("?")).toBe(true);
    expect(en!.hook.endsWith("?")).toBe(true);
    expect(tr!.caption).toContain("+25%");
    expect(tr!.caption).toContain(fan.name);
    expect(en!.caption).toContain(fan.productTitle);
    // Adres çağıranın tabanından kurulur; sabit domain yok.
    expect(tr!.caption).toContain(`${BASE}${nichePath(fan.slug)}`);
    expect(en!.caption).toContain(`${BASE}${nichePath(fan.slug)}`);
    expect(tr!.caption).not.toContain("https://aroless.tech");
    // Açıklamadaki bağlantı video kaynak etiketi taşır (haftalık karne bu etikete bakar).
    expect(tr!.caption).toContain(`utm_campaign=${tr!.id}`);
    expect(en!.caption).toContain(`utm_campaign=${en!.id}`);
    expect(tr!.caption).toContain("utm_source=instagram");
    expect(en!.caption).toContain("utm_source=instagram");
    expect(tr!.hashtags).toContain("eticaret");
    expect(en!.hashtags).toContain("ecommerce");
    expect(tr!.status).toBe("rendering");
    expect(tr!.videoUrl).toBeNull();
  });

  it("düşen talepte kanca ve işaret doğru yazılır", () => {
    const [tr, en] = buildSocialDrafts([row(fan, -8.5)], "2026-12-23", BASE, NOW);
    expect(tr!.stat).toBe("-8.5%");
    expect(tr!.hook).toBe("TALEBİ -8.5% DÜŞEN ÜRÜN HANGİSİ?");
    expect(en!.hook).toBe("WHICH PRODUCT DROPPED -8.5%?");
    expect(formatDelta(0)).toBe("0%");
    expect(formatDelta(25)).toBe("+25%");
  });

  it("kanca soru biçimleri güne göre değişir; hepsi soru sorar", () => {
    const days = ["2026-12-21", "2026-12-22", "2026-12-23"];
    const hooks = days.map((d) => {
      const [tr, en] = buildSocialDrafts([row(fan, 25)], d, BASE, NOW);
      expect(tr!.hook.endsWith("?")).toBe(true);
      expect(en!.hook.endsWith("?")).toBe(true);
      return tr!.hook;
    });
    expect(hooks[0]).toContain("AROLESS YAPAY ZEKASI BUGÜN NE BULDU?");
    expect(hooks[1]).toContain("BUGÜN AROLESS'TE NE VAR?");
    expect(hooks[2]).toContain("+25%");
    expect(new Set(hooks).size).toBe(3);
    const en = buildSocialDrafts([row(fan, 25)], "2026-12-21", BASE, NOW)[1]!;
    expect(en.hook).toBe("WHAT DID AROLESS AI FIND TODAY?");
  });

  it("ölçülmüş veri yoksa taslak üretilmez", () => {
    expect(buildSocialDrafts([], DAY, BASE, NOW)).toEqual([]);
  });

  it("v5 geliştirmeleri: fiyat etiketi, ön izleme, adım göstergesi, yön ve kaydet çağrısı", () => {
    const [tr, en] = buildSocialDrafts([row(fan, 25)], DAY, BASE, NOW);
    expect(tr!.priceLine).toBe("FİYAT $19–39 · TAHMİNİ MARJ %42");
    expect(en!.priceLine).toBe("PRICE $19–39 · EST. MARGIN 42%");
    expect(tr!.narration?.[1]).toContain("tahmini marj yüzde 42");
    expect(en!.narration?.[1]).toContain("estimated margin 42 percent");
    // Açıklama kanca sorusuyla başlar ve kaydet çağrısı taşır.
    expect(tr!.caption.startsWith(tr!.hook)).toBe(true);
    expect(en!.caption.startsWith(en!.hook)).toBe(true);
    expect(tr!.caption).toContain("Kaydet");
    expect(en!.caption).toContain("Save this video");

    const movie = buildMovieJson(tr!);
    const json = JSON.stringify(movie);
    const scenes = movie["scenes"] as AnyRecord[];
    // Fiyat ve marj artık ürün sahnesindeki veri tablosunda gösterilir.
    expect(json).toContain("$19–39");
    expect(json).toContain("%42");
    expect(json).toContain("1/3 · İŞTE ÜRÜN");
    expect(json).toContain("2/3 · SON 30 GÜN");
    expect(json).toContain("3/3 · ARAMA VERİSİ");
    expect(json).toContain("30 GÜNDE TALEP ARTTI");
    expect(json).toContain("KAYDET · PAYLAŞ");
    // 1. sahnede ürünün bulanık ön izlemesi var.
    const hookImage = (scenes[0]!["elements"] as AnyRecord[]).find((e) => e["type"] === "image");
    expect(hookImage).toBeDefined();
    expect(hookImage!["src"]).toBe(`${BASE}${fan.photo}`);
    const hookFrames = hookImage!["keyframes"] as AnyRecord[];
    expect(Number(hookFrames[1]!["opacity"])).toBeLessThanOrEqual(0.4);
    expect(Number(hookFrames[0]!["blur"])).toBeGreaterThanOrEqual(12);
    // İngilizce video da aynı geliştirmeleri taşır.
    const enJson = JSON.stringify(buildMovieJson(en!));
    expect(enJson).toContain("PRICE BAND");
    expect(enJson).toContain("EST. MARGIN");
    expect(enJson).toContain("$19–39");
    expect(enJson).toContain("42%");
    expect(enJson).toContain("1/3 · MEET THE PRODUCT");
    expect(enJson).toContain("SAVE &amp; SHARE");
    expect(enJson).toContain("DEMAND UP IN 30 DAYS");
    // Düşen talepte yön etiketi de "düştü" der.
    const [downTr] = buildSocialDrafts([row(fan, -12)], DAY, BASE, NOW);
    expect(JSON.stringify(buildMovieJson(downTr!))).toContain("30 GÜNDE TALEP DÜŞTÜ");
    // Eski kuyruk kaydında priceLine null olur.
    const old = parseSocialQueue({ drafts: [{ ...tr!, priceLine: undefined }] }).drafts[0]!;
    expect(old.priceLine).toBeNull();
  });

  it("v6: Türkçe erkek ses, sayısal veri tablosu, çubuk grafik ve çıkartmalar", () => {
    const [tr, en] = buildSocialDrafts([row(fan, 25)], DAY, BASE, NOW);
    expect(tr!.tableRows?.map((r) => r.label)).toEqual([
      "30 GÜNLÜK TALEP",
      "FİYAT BANDI",
      "TAHMİNİ MARJ",
    ]);
    expect(tr!.tableRows?.map((r) => r.value)).toEqual(["+25%", "$19–39", "%42"]);
    expect(en!.tableRows?.map((r) => r.label)).toEqual(["30-DAY DEMAND", "PRICE BAND", "EST. MARGIN"]);
    expect(en!.tableRows?.map((r) => r.value)).toEqual(["+25%", "$19–39", "42%"]);
    // Veri yoksa tablo yalnız ölçülmüş talep satırını taşır.
    const noPrice = buildSocialDraft(
      { ...pickBestMeasuredNiche([row(fan, 25)])!, priceMinUsd: 0, priceMaxUsd: 0 },
      "tr",
      DAY,
      BASE,
      NOW,
    );
    expect(noPrice.tableRows).toHaveLength(1);

    const movie = buildMovieJson(tr!);
    const json = JSON.stringify(movie);
    const scenes = movie["scenes"] as AnyRecord[];
    const htmlOf = (scene: AnyRecord) =>
      (scene["elements"] as AnyRecord[])
        .filter((e) => e["type"] === "html")
        .map((e) => String(e["html"] ?? ""))
        .join("\n");
    // Ürün sahnesinde sayısal veri tablosu var.
    const productHtml = htmlOf(scenes[1]!);
    expect(productHtml).toContain("SAYILARLA ÜRÜN");
    expect(productHtml).toContain("30 GÜNLÜK TALEP");
    expect(productHtml).toContain("+25%");
    expect(productHtml).toContain("$19–39");
    expect(productHtml).toContain("%42");
    expect(productHtml).toContain("Talep ölçüldü · fiyat ve marj tahmini");
    // Yüzde sahnesinde çubuk grafik var; çubuk yüzdeyle orantılı.
    const statHtml = htmlOf(scenes[2]!);
    expect(statHtml).toContain("width:25%");
    expect(statHtml).toContain("TALEBİN 30 GÜNLÜK DEĞİŞİMİ");
    // 1. ve son sahnede çıkartma var.
    expect(htmlOf(scenes[0]!)).toContain("BUGÜN");
    expect(htmlOf(scenes[4]!)).toContain("HER GÜN");
    expect(json).toContain(SOCIAL_VOICE_TR);
    // Kötü niyetli metin HTML'e kaçırılır.
    const unsafe = buildMovieJson({ ...tr!, tableRows: [{ label: "<b>x</b>", value: "<script>" }] });
    const unsafeHtml = htmlOf((unsafe["scenes"] as AnyRecord[])[1]!);
    expect(unsafeHtml).not.toContain("<script>");
    expect(unsafeHtml).toContain("&lt;b&gt;x&lt;/b&gt;");
    // Eski kuyruk kaydında tablo satırı yok (null) → yalnız talep satırına düşer.
    const old = parseSocialQueue({ drafts: [{ ...tr!, tableRows: undefined }] }).drafts[0]!;
    expect(old.tableRows).toBeNull();
    const fallback = JSON.stringify(buildMovieJson(old));
    expect(fallback).toContain("30 GÜNLÜK TALEP");
    expect(fallback).not.toContain("$19–39");
  });

  it("v10: arka plan sade, ses yumuşak, videonun başında tarih var", () => {
    const [tr, en] = buildSocialDrafts([row(fan, 25)], DAY, BASE, NOW);
    const trScenes = buildMovieJson(tr!)["scenes"] as AnyRecord[];
    const enScenes = buildMovieJson(en!)["scenes"] as AnyRecord[];
    const htmlEls = (scene: AnyRecord) =>
      (scene["elements"] as AnyRecord[]).filter((e) => e["type"] === "html");
    // Hareketli arka plan ışık lekeleri, sürekli kayan şerit ve titreme kaldırıldı.
    for (const scene of [...trScenes, ...enScenes]) {
      const elements = scene["elements"] as AnyRecord[];
      expect(
        elements.some(
          (e) => e["type"] === "html" && String(e["html"]).includes("radial-gradient"),
        ),
      ).toBe(false);
      expect(
        elements.some((e) => e["type"] === "text" && String(e["text"]).includes("AROLESS ·")),
      ).toBe(false);
      expect(elements.some((e) => e["wiggle"] !== undefined)).toBe(false);
    }
    // 1. sahnede bilgi çipleri (talep + fiyat) ve büyüyen çubuk duruyor.
    const hookJson = JSON.stringify(trScenes[0]);
    expect(hookJson).toContain("+25%");
    expect(hookJson).toContain("$19–39");
    const bar = htmlEls(trScenes[2]!).find((e) =>
      (e["keyframes"] as AnyRecord[] | undefined)?.some((f) => Number(f["scale"]) === 0.02),
    );
    expect(bar).toBeDefined();
    expect((bar!["anchor"] as AnyRecord)["x"]).toBe("left");
    // Tarih etiketi ilk sahnede, en üstte yazıyla durur (TR ve EN).
    const trDate = (trScenes[0]!["elements"] as AnyRecord[]).find(
      (e) => e["type"] === "text" && e["text"] === "21 ARALIK 2026",
    );
    expect(trDate).toBeDefined();
    expect(trDate!["y"]).toBe("3.5%");
    const enDate = (enScenes[0]!["elements"] as AnyRecord[]).find(
      (e) => e["type"] === "text" && e["text"] === "DECEMBER 21, 2026",
    );
    expect(enDate).toBeDefined();
    expect(enDate!["y"]).toBe("3.5%");
    expect(movieDateLabel("2026-12-24", "tr")).toBe("24 ARALIK 2026");
    expect(movieDateLabel("2026-01-05", "en")).toBe("JANUARY 5, 2026");
    expect(movieDateLabel("bozuk", "tr")).toBe("bozuk");
    // Türkçe ses artık hızlı ve abartılı değil: normal hız, yüksek stabilite, düşük stil.
    const voice = (trScenes[0]!["elements"] as AnyRecord[]).find((e) => e["type"] === "voice")!;
    expect(Number(voice["speed"])).toBe(1);
    const vs = (voice["model-settings"] as AnyRecord)["voice_settings"] as AnyRecord;
    expect(Number(vs["stability"])).toBeGreaterThanOrEqual(0.5);
    expect(Number(vs["style"])).toBeLessThanOrEqual(0.2);
    expect(vs["use_speaker_boost"]).toBe(false);
  });

  it("v8: süre karşılaştırması (elle ~6 saat, Aroless ~5 dakika) kancada ve kanıt sahnesinde grafikle var", () => {
    const [tr, en] = buildSocialDrafts([row(fan, 25)], DAY, BASE, NOW);
    const htmlEls = (scene: AnyRecord) =>
      (scene["elements"] as AnyRecord[]).filter((e) => e["type"] === "html");
    const htmlOf = (scene: AnyRecord) =>
      htmlEls(scene)
        .map((e) => String(e["html"] ?? ""))
        .join("\n");
    const trScenes = buildMovieJson(tr!)["scenes"] as AnyRecord[];
    const enScenes = buildMovieJson(en!)["scenes"] as AnyRecord[];
    // Kancada karşılaştırma rozeti var.
    const hookPill = (trScenes[0]!["elements"] as AnyRecord[]).find(
      (e) => e["type"] === "text" && String(e["text"]).includes("ELLE 6 SAAT · AROLESS'TE 5 DAKİKA"),
    );
    expect(hookPill).toBeDefined();
    expect(Array.isArray(hookPill!["keyframes"])).toBe(true);
    expect(JSON.stringify(enScenes[0])).toContain("6 HOURS MANUAL · 5 MIN ON AROLESS");
    // Açıklamada da süre karşılaştırması yazılı.
    expect(tr!.caption).toContain("~6 saat");
    expect(tr!.caption).toContain("~5 dakika");
    expect(en!.caption).toContain("~6 hours");
    expect(en!.caption).toContain("~5 minutes");
    // Seslendirmede kanıt satırı karşılaştırmayı anlatır; marka okunuşu korunur.
    expect(tr!.narration?.[3]).toContain("6 saat sürerdi");
    expect(tr!.narration?.[3]).toContain("Aroless ile 5 dakikada");
    expect(tr!.narration?.[3]).not.toContain("Aroless AI");
    expect(en!.narration?.[3]).toContain("about 6 hours");
    expect(en!.narration?.[3]).toContain("5 minutes");
    expect(en!.narration?.[3]).toContain("Aroless ay eye");
    expect(en!.narration?.[3]).not.toContain("Aroless AI");
    // 4. sahne (kanıt): karşılaştırma kartı + dönen 5 DK çıkartması.
    const trEvidenceHtml = htmlOf(trScenes[3]!);
    expect(trEvidenceHtml).toContain("NE KADAR SÜRER?");
    expect(trEvidenceHtml).toContain("ELLE ARAŞTIRMA");
    expect(trEvidenceHtml).toContain("~6 SAAT");
    expect(trEvidenceHtml).toContain("line-through");
    expect(trEvidenceHtml).toContain("AROLESS AI");
    expect(trEvidenceHtml).toContain("5 DAKİKA");
    expect(trEvidenceHtml).toContain("5\nDK");
    const card = htmlEls(trScenes[3]!).find((e) => String(e["html"]).includes("NE KADAR SÜRER?"));
    expect(card).toBeDefined();
    const cardFrames = card!["keyframes"] as AnyRecord[];
    expect(cardFrames.length).toBeGreaterThanOrEqual(3);
    expect(cardFrames.some((f) => Number(f["scale"]) < 1)).toBe(true);
    const sticker = htmlEls(trScenes[3]!).find((e) => String(e["html"]).includes("5\nDK"));
    expect(sticker).toBeDefined();
    expect((sticker!["keyframes"] as AnyRecord[]).some((f) => f["rotate"] !== undefined)).toBe(true);
    // İngilizce kanıt sahnesi de aynı kartı ve çıkartmayı İngilizce taşır.
    const enEvidenceHtml = htmlOf(enScenes[3]!);
    expect(enEvidenceHtml).toContain("HOW LONG DOES IT TAKE?");
    expect(enEvidenceHtml).toContain("MANUAL RESEARCH");
    expect(enEvidenceHtml).toContain("~6 HOURS");
    expect(enEvidenceHtml).toContain("5 MINUTES");
    expect(enEvidenceHtml).toContain("5\nMIN");
  });

  it("v9: kanca seslendirmesi süre farkını söyler; yüzde sahnesinde platform kâr grafiği var", () => {
    const [tr, en] = buildSocialDrafts([row(fan, 25)], DAY, BASE, NOW);
    const htmlEls = (scene: AnyRecord) =>
      (scene["elements"] as AnyRecord[]).filter((e) => e["type"] === "html");
    const htmlOf = (scene: AnyRecord) =>
      htmlEls(scene)
        .map((e) => String(e["html"] ?? ""))
        .join("\n");
    const trScenes = buildMovieJson(tr!)["scenes"] as AnyRecord[];
    const enScenes = buildMovieJson(en!)["scenes"] as AnyRecord[];

    // 1. sahne seslendirmesi: süre karşılaştırması sözlü kancada geçer.
    const trHookVoice = (trScenes[0]!["elements"] as AnyRecord[]).find((e) => e["type"] === "voice")!;
    expect(String(trHookVoice["text"])).toContain("Bunu bulmak 6 saat sürerdi, Aroless'te 5 dakika!");
    expect(String(trHookVoice["text"])).not.toContain("Aroless AI");
    const enHookVoice = (enScenes[0]!["elements"] as AnyRecord[]).find((e) => e["type"] === "voice")!;
    expect(String(enHookVoice["text"])).toContain("Finding this takes 6 hours by hand");
    expect(String(enHookVoice["text"])).toContain("On Aroless: 5 minutes!");
    expect(String(enHookVoice["text"])).toContain("Aroless ay eye");
    expect(String(enHookVoice["text"])).not.toContain("Aroless AI");

    // Türkçe ses ayarları: normal hız, sakin ve doğal (yüksek stabilite, düşük stil).
    expect(trHookVoice["model"]).toBe("elevenlabs");
    expect(Number(trHookVoice["speed"])).toBe(1);
    const settings = trHookVoice["model-settings"] as AnyRecord;
    expect(settings["language_code"]).toBe("tr");
    const voiceSettings = settings["voice_settings"] as AnyRecord;
    expect(Number(voiceSettings["stability"])).toBeGreaterThanOrEqual(0.5);
    expect(Number(voiceSettings["style"])).toBeLessThanOrEqual(0.2);
    expect(Number(voiceSettings["similarity_boost"])).toBeGreaterThan(0.7);

    // Platform listesi: TR Trendyol/Hepsiburada/Amazon/Etsy, EN eBay/Etsy/Shopify.
    expect(tr!.platforms?.map((p) => p.name)).toEqual(["Trendyol", "Hepsiburada", "Amazon", "Etsy"]);
    expect(en!.platforms?.map((p) => p.name)).toEqual(["eBay", "Etsy", "Shopify"]);
    expect(tr!.platforms?.map((p) => p.profitUsd)).toEqual([7, 7, 8, 9]);
    expect(en!.platforms?.map((p) => p.profitUsd)).toEqual([8, 9, 11]);
    // Seslendirme: talep artışı + platform kârı birlikte anlatılır.
    expect(tr!.narration?.[2]).toContain("30 günde talep yüzde 25 arttı.");
    expect(tr!.narration?.[2]).toContain("Trendyol, Hepsiburada, Amazon ya da Etsy'de satsan");
    expect(tr!.narration?.[2]).toContain("tahmini 7 ile 9 dolar");
    expect(en!.narration?.[2]).toContain("Sell it on eBay, Etsy or Shopify");
    expect(en!.narration?.[2]).toContain("an estimated 8 to 11 dollars per sale");

    // 2. sahne (yüzde): platform kâr paneli; satırlar sırayla belirir.
    const trStatHtml = htmlOf(trScenes[2]!);
    expect(trStatHtml).toContain("BU PLATFORMDA SATSAN NE KALIR?");
    expect(trStatHtml).toContain("tahmini · komisyon düşülmüş");
    expect(trStatHtml).toContain("TRENDYOL");
    expect(trStatHtml).toContain("HEPSİBURADA");
    expect(trStatHtml).toContain("AMAZON");
    expect(trStatHtml).toContain("ETSY");
    expect(trStatHtml).toContain("~$7");
    expect(trStatHtml).toContain("~$9");
    expect(trStatHtml).toContain("/ satış");
    expect(trStatHtml).toContain("width:100%");
    const rows = htmlEls(trScenes[2]!).filter((e) => String(e["html"]).includes("/ satış"));
    expect(rows).toHaveLength(4);
    const starts = rows.map((r) => Number((r["keyframes"] as AnyRecord[])[0]!["time"]));
    expect(new Set(starts).size).toBe(4);
    expect(Math.max(...starts)).toBeGreaterThan(Math.min(...starts));
    // En yüksek kârlı satır (Etsy) sarı çerçeveyle vurgulanır.
    expect(String(rows[3]!["html"])).toContain("rgba(255,225,77,0.14)");
    // İngilizce panelde eBay, Etsy, Shopify var.
    const enStatHtml = htmlOf(enScenes[2]!);
    expect(enStatHtml).toContain("WHAT DO YOU KEEP PER SALE?");
    expect(enStatHtml).toContain("EBAY");
    expect(enStatHtml).toContain("ETSY");
    expect(enStatHtml).toContain("SHOPIFY");
    expect(enStatHtml).toContain("/ sale");
    // Fiyat verisi yoksa platform paneli çizilmez; sahne yine çalışır.
    const noPrice = buildSocialDraft(
      { ...pickBestMeasuredNiche([row(fan, 25)])!, priceMinUsd: 0, priceMaxUsd: 0 },
      "tr",
      DAY,
      BASE,
      NOW,
    );
    expect(noPrice.platforms).toBeNull();
    expect(noPrice.narration?.[2]).toBe("30 günde talep yüzde 25 arttı.");
    const noPriceHtml = htmlOf((buildMovieJson(noPrice)["scenes"] as AnyRecord[])[2]!);
    expect(noPriceHtml).not.toContain("BU PLATFORMDA SATSAN NE KALIR?");
    expect(noPriceHtml).toContain("TALEBİN 30 GÜNLÜK DEĞİŞİMİ");
    // Eski kuyruk kaydında platformlar yoksa null olur; bozuk satırlar atılır.
    const parsedOld = parseSocialQueue({ drafts: [{ ...tr!, platforms: undefined }] }).drafts[0]!;
    expect(parsedOld.platforms).toBeNull();
    const parsedBad = parseSocialQueue({
      drafts: [{ ...tr!, platforms: [{ name: "Trendyol", profitUsd: 7 }, { name: "X", profitUsd: -2 }, null] }],
    }).drafts[0]!;
    expect(parsedBad.platforms).toEqual([{ name: "Trendyol", profitUsd: 7 }]);
  });

  it("video JSON'u dikey 5 sahne, ürün fotoğrafı, seslendirme ve animasyon içerir", () => {
    const draft = buildSocialDraft(pickBestMeasuredNiche([row(fan, 25)])!, "tr", DAY, BASE, NOW);
    const unsafe: SocialDraft = { ...draft, hook: "<b>TEST & DENEME</b>" };
    const movie = buildMovieJson(unsafe);
    expect(movie["resolution"]).toBe("instagram-story");
    const scenes = movie["scenes"] as AnyRecord[];
    expect(scenes).toHaveLength(5);
    expect(scenes.map((s) => s["transition"]).filter(Boolean)).toHaveLength(4);
    expect(scenes[0]!["background-color"]).toBe("#0B0F1A");
    // 2. sahne ürün fotoğrafı + ad, 3. sahne yüzde.
    expect(scenes[1]!["background-color"]).toBe("#111827");
    expect(scenes[2]!["background-color"]).toBe("#7AA2FF");
    const productElements = scenes[1]!["elements"] as AnyRecord[];
    const imageEl = productElements.find((e) => e["type"] === "image");
    expect(imageEl?.["src"]).toBe(`${BASE}${fan.photo}`);
    expect(fan.photo).toBe("/growth/products/tasinabilir-boyun-fani.jpg");
    expect(Array.isArray(imageEl?.["keyframes"])).toBe(true);
    for (const scene of scenes) {
      const elements = scene["elements"] as AnyRecord[];
      const voice = elements.find((e) => e["type"] === "voice");
      expect(voice).toBeDefined();
      // Türkçe ses doğal erkek ElevenLabs sesi (Jason).
      expect(voice!["model"]).toBe("elevenlabs");
      expect(voice!["voice"]).toBe(SOCIAL_VOICE_TR);
      expect(Number(voice!["speed"])).toBe(1);
      const voiceText = String(voice!["text"]);
      // ElevenLabs SSML okumaz: metin düz gider.
      expect(voiceText.startsWith("<prosody ")).toBe(false);
      expect(voiceText.length).toBeGreaterThan(20);
      // "AI" harf harf okunmasın: seslendirmede okunuşu yazılır.
      expect(voiceText).not.toContain("Aroless AI");
      expect(scene["duration"]).toBe(-1);
    }
    expect(draft.narration?.some((n) => n.includes("Aroless yapay zekası"))).toBe(true);
    expect(draft.narration?.[0]).toContain("Aroless yapay zekası bugün ne buldu?");
    expect(draft.narration?.[4]).toContain("Aroless nokta tek");
    // Arka plan müziği film düzeyinde, sesin altında kısık çalar.
    const movieElements = movie["elements"] as AnyRecord[];
    const music = movieElements.find((e) => e["type"] === "audio");
    expect(music).toBeDefined();
    expect(music!["src"]).toBe("https://cdn.json2video.com/assets/audios/uplifting-cinematic.mp3");
    expect(music!["loop"]).toBe(-1);
    expect(music!["duration"]).toBe(-2);
    expect(Number(music!["volume"])).toBeLessThanOrEqual(0.2);
    const productText = productElements.find((e) => e["type"] === "text")!;
    expect(Array.isArray(productText["keyframes"])).toBe(true);
    // Kanca ve yüzde sahnelerinde bol animasyon (çok sayıda keyframe).
    const hookText = (scenes[0]!["elements"] as AnyRecord[]).find(
      (e) => e["type"] === "text" && e["style"] === "005",
    )!;
    expect(hookText).toBeDefined();
    expect((hookText["keyframes"] as unknown[]).length).toBeGreaterThanOrEqual(6);
    const statText = (scenes[2]!["elements"] as AnyRecord[]).find(
      (e) => e["type"] === "text" && e["text"] === draft.stat,
    )!;
    expect((statText["keyframes"] as unknown[]).length).toBeGreaterThanOrEqual(6);
    // Her sahnede en az 4 öğe (etiket + içerik + ses) vardır.
    for (const scene of scenes) {
      expect((scene["elements"] as AnyRecord[]).length).toBeGreaterThanOrEqual(4);
    }
    const json = JSON.stringify(movie);
    expect(json).toContain("&lt;b&gt;TEST &amp; DENEME&lt;/b&gt;");
    expect(json).not.toContain("<b>TEST");
    expect(json).toContain(draft.stat);
    expect(json).toContain("ornek.test");
    expect(json).toContain("AROLESS AI BULDU");
    expect(json).toContain("BUNUN GİBİ DAHA FAZLA ÜRÜN İÇİN");
    expect(json.toLowerCase()).not.toContain("wikipedia");
    expect(json.toLowerCase()).not.toContain("google trends");
    expect(movie["client-data"]).toEqual({ draft: draft.id, locale: "tr" });
    expect(escapeMovieText("a < b & c")).toBe("a &lt; b &amp; c");
  });

  it("İngilizce taslakta ses, çağrı ve açıklama İngilizce; kaynak adı geçmez", () => {
    const en = buildSocialDraft(pickBestMeasuredNiche([row(fan, 25)])!, "en", DAY, BASE, NOW);
    const movie = buildMovieJson(en);
    const scenes = movie["scenes"] as AnyRecord[];
    const voices = scenes.map(
      (s) => (s["elements"] as AnyRecord[]).find((e) => e["type"] === "voice")!,
    );
    expect(voices.every((v) => v["voice"] === "en-US-EmmaMultilingualNeural")).toBe(true);
    expect(voices.every((v) => v["model"] === "azure")).toBe(true);
    // İngilizce ses daha canlı olsun diye SSML hız + perde ayarı taşır.
    expect(String(voices[0]!["text"]).startsWith("<prosody ")).toBe(true);
    expect(String(voices[0]!["text"])).toContain('rate="+12%"');
    expect(voices[0]!["text"]).toContain("Aroless ay eye");
    expect(voices.every((v) => !String(v["text"]).includes("Aroless AI"))).toBe(true);
    expect(en.narration?.[4]).toContain("Aroless dot tech");
    const json = JSON.stringify(movie);
    expect(json).toContain("MORE PRODUCTS LIKE THIS AT");
    expect(json).toContain("FOUND BY AROLESS AI");
    expect(en.caption).toContain("Aroless AI");
    expect(en.caption.toLowerCase()).not.toContain("wikipedia");
    expect(en.caption.toLowerCase()).not.toContain("google trends");
  });

  it("onay e-postası iki taslağı, açıklamayı ve imzalı bağlantıları içerir", () => {
    const drafts = buildSocialDrafts([row(fan, 25)], DAY, BASE, NOW);
    const mailContent = buildSocialApprovalEmail({
      day: DAY,
      baseUrl: BASE,
      items: drafts.map((draft) => ({
        draft,
        publishUrl: `${BASE}/api/social/approve?t=pub-${draft.locale}`,
        rejectUrl: `${BASE}/api/social/approve?t=rej-${draft.locale}`,
      })),
    });
    expect(mailContent.subject).toContain(DAY);
    expect(mailContent.html).toContain("api/social/approve?t=pub-tr");
    expect(mailContent.html).toContain("api/social/approve?t=rej-en");
    expect(mailContent.html).toContain(fan.name);
    expect(mailContent.text).toContain("+25%");
    expect(mailContent.html).toContain("#eticaret");
  });
});

describe("kuyruk ve onay jetonu (saf)", () => {
  it("kuyruk ayrıştırma bozuk kayıtları atar; ekleme tekrar etmez ve budanır", () => {
    expect(parseSocialQueue(null)).toEqual({ drafts: [] });
    expect(parseSocialQueue({ drafts: [{ id: "x" }, 5] })).toEqual({ drafts: [] });
    const draft = buildSocialDraft(pickBestMeasuredNiche([row()])!, "tr", DAY, BASE, NOW);
    let queue = addSocialDraft({ drafts: [] }, draft);
    queue = addSocialDraft(queue, draft);
    expect(queue.drafts).toHaveLength(1);
    queue = updateSocialDraft(queue, draft.id, { status: "pending", videoUrl: "https://cdn.test/a.mp4" });
    expect(findSocialDraft(queue, draft.id)?.videoUrl).toBe("https://cdn.test/a.mp4");
    for (let i = 0; i < 45; i += 1) {
      queue = addSocialDraft(queue, {
        ...draft,
        id: `day-${i}-tr`,
        createdAt: new Date(NOW + i * 1000).toISOString(),
      });
    }
    expect(queue.drafts.length).toBeLessThanOrEqual(40);
    expect(parseSocialQueue(queue).drafts).toHaveLength(queue.drafts.length);
  });

  it("jeton id + karar + süre taşır; kurcalama, yanlış sır ve süre dolması reddedilir", async () => {
    const exp = NOW + 60_000;
    for (const action of ["publish", "reject"] as const) {
      const token = await signSocialToken(`${DAY}-tr`, action, exp, SECRET);
      const parsed = await verifySocialToken(token, SECRET, NOW);
      expect(parsed).toEqual({ id: `${DAY}-tr`, action, exp });
      expect(await verifySocialToken(token, "baska-sir", NOW)).toBeNull();
      expect(await verifySocialToken(token, SECRET, exp + 1)).toBeNull();
      expect(await verifySocialToken(`${token}x`, SECRET, NOW)).toBeNull();
      expect(await verifySocialToken("bozuk", SECRET, NOW)).toBeNull();
    }
    const publishToken = await signSocialToken(`${DAY}-tr`, "publish", exp, SECRET);
    expect((await verifySocialToken(publishToken, SECRET, NOW))?.action).toBe("publish");
  });
});

describe("günlük taslak işi (sahte DB + sahte ağ)", () => {
  it("TR + EN taslak üretir, iki videoyu hazırlar ve tek onay e-postası gönderir", async () => {
    const res = await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(res.ok).toBe(true);
    expect(res.day).toBe(DAY);
    expect(res.created.sort()).toEqual([`${DAY}-en`, `${DAY}-tr`]);
    expect(res.ready.sort()).toEqual([`${DAY}-en`, `${DAY}-tr`]);
    expect(res.failed).toEqual([]);
    expect(res.email.sent).toBe(true);

    const stored = h.state.store.get(SOCIAL_STATE_KEY) as { drafts: SocialDraft[] };
    expect(stored.drafts).toHaveLength(2);
    for (const draft of stored.drafts) {
      expect(draft.status).toBe("pending");
      expect(draft.videoUrl).toContain("https://cdn.test/");
      expect(draft.thumbnailUrl).toContain("https://cdn.test/");
      expect(draft.renderProjectId).toContain("PRJ");
      expect(draft.approvalEmailSentAt).toBe(new Date(NOW).toISOString());
    }

    expect(mail.sent).toHaveLength(1);
    const email = mail.sent[0]!;
    expect(email.to).toBe("destek@aroless.tech");
    expect(email.html).toContain("api/social/approve?t=");
    expect(email.html).toContain(fan.name);
    expect(email.html).toContain(fan.productTitle);
    expect(email.html).toContain("Onayla ve Instagram'da paylaş");

    // Paylaşım kendiliğinden yapılmadı: Instagram'a hiç çağrı gitmedi.
    expect(h.state.igCalls).toHaveLength(0);

    // Sırlar sonuçta veya kuyrukta yok.
    const serialized = JSON.stringify(res) + JSON.stringify(stored);
    expect(serialized).not.toContain("j2v-secret-key");
    expect(serialized).not.toContain("ig-secret-token");
  });

  it("jetonun ilk görülme zamanı özetiyle kaydedilir; aynı jeton korunur, değişen jeton yenilenir", async () => {
    await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    const first = h.state.store.get(INSTAGRAM_TOKEN_STATE_KEY) as {
      tokenHash: string;
      firstSeenAt: string;
    };
    expect(first.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(first.tokenHash).not.toContain("ig-secret-token");
    expect(first.firstSeenAt).toBe(new Date(NOW).toISOString());
    expect(JSON.stringify(first)).not.toContain("ig-secret-token");

    // Aynı jetonla sonraki koşu ilk görülme zamanını değiştirmez.
    await runSocialDrafts({ now: NOW + 3_600_000, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(
      (h.state.store.get(INSTAGRAM_TOKEN_STATE_KEY) as { firstSeenAt: string }).firstSeenAt,
    ).toBe(new Date(NOW).toISOString());

    // Jeton değişince ilk görülme zamanı sıfırlanır.
    vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "ig-new-secret-token");
    await runSocialDrafts({ now: NOW + 7_200_000, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    const changed = h.state.store.get(INSTAGRAM_TOKEN_STATE_KEY) as {
      tokenHash: string;
      firstSeenAt: string;
    };
    expect(changed.firstSeenAt).toBe(new Date(NOW + 7_200_000).toISOString());
    expect(changed.tokenHash).not.toBe(first.tokenHash);
    expect(JSON.stringify(changed)).not.toContain("ig-new-secret-token");
  });

  it("aynı gün ikinci koşu yeni taslak üretmez, e-postayı tekrarlamaz", async () => {
    await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    const callsAfterFirst = h.state.renderCalls;
    const second = await runSocialDrafts({ now: NOW + 3_600_000, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(second.created).toEqual([]);
    expect(second.email.sent).toBe(false);
    expect(mail.sent).toHaveLength(1);
    expect(h.state.renderCalls).toBe(callsAfterFirst);
    expect((h.state.store.get(SOCIAL_STATE_KEY) as { drafts: SocialDraft[] }).drafts).toHaveLength(2);
  });

  it("eski şablon taslağı yeni videoyla yenilenir ve e-posta yeniden gider", async () => {
    await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    const queue = await readSocialQueue();
    h.client.from("growth_state").upsert({
      key: SOCIAL_STATE_KEY,
      payload: {
        drafts: queue.drafts.map((d) => ({
          ...d,
          movieVersion: 1,
          narration: [],
          productImageUrl: null,
        })),
      },
    });
    mail.sent.length = 0;
    const callsBefore = h.state.renderCalls;
    const res = await runSocialDrafts({
      now: NOW + 60_000,
      baseUrl: BASE,
      fetchImpl: h.fetchImpl,
      ...fastOpts,
    });
    expect(res.created.sort()).toEqual([`${DAY}-en`, `${DAY}-tr`]);
    expect(h.state.renderCalls).toBeGreaterThan(callsBefore);
    expect(mail.sent).toHaveLength(1);
    const stored = h.state.store.get(SOCIAL_STATE_KEY) as { drafts: SocialDraft[] };
    for (const draft of stored.drafts) {
      expect(draft.movieVersion).toBe(10);
      expect(draft.productImageUrl).toContain("/growth/products/");
      expect(draft.narration).toHaveLength(5);
      expect(draft.status).toBe("pending");
      expect(draft.approvalEmailSentAt).toBe(new Date(NOW + 60_000).toISOString());
    }
  });

  it("ertesi gün yeni iki taslak üretir", async () => {
    await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    const next = await runSocialDrafts({ now: NOW + 86_400_000, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(next.day).toBe("2026-12-22");
    expect(next.created.sort()).toEqual(["2026-12-22-en", "2026-12-22-tr"]);
    expect(mail.sent).toHaveLength(2);
  });

  it("render hatası taslakları failed yapar, e-posta göndermez, çökmez", async () => {
    h.state.renderMode = "error";
    const res = await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(res.ok).toBe(true);
    expect(res.failed.sort()).toEqual([`${DAY}-en`, `${DAY}-tr`]);
    expect(res.email.sent).toBe(false);
    expect(res.note).toContain("Video üretilemedi");
    const stored = h.state.store.get(SOCIAL_STATE_KEY) as { drafts: SocialDraft[] };
    expect(stored.drafts.every((d) => d.status === "failed" && d.note)).toBe(true);
    expect(mail.sent).toHaveLength(0);
  });

  it("render sürerken taslak rendering kalır; sonraki koşu tamamlar ve e-posta gönderir", async () => {
    h.state.renderMode = "running";
    const first = await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(first.ready).toEqual([]);
    expect(first.rendering.sort()).toEqual([`${DAY}-en`, `${DAY}-tr`]);
    expect(first.email.sent).toBe(false);
    expect(mail.sent).toHaveLength(0);

    h.state.renderMode = "done";
    const done = await runSocialDrafts({ now: NOW + 120_000, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(done.created).toEqual([]);
    expect(done.ready.sort()).toEqual([`${DAY}-en`, `${DAY}-tr`]);
    expect(done.email.sent).toBe(true);
    expect(mail.sent).toHaveLength(1);
  });

  it("JSON2VIDEO_API_KEY yoksa adıyla uyarır, render çağrısı yapmaz", async () => {
    vi.stubEnv("JSON2VIDEO_API_KEY", "");
    const res = await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(res.ok).toBe(false);
    expect(res.note).toContain("JSON2VIDEO_API_KEY");
    expect(h.state.renderCalls).toBe(0);
  });

  it("onay sırrı yoksa taslak hazırlamaz", async () => {
    vi.stubEnv("SOCIAL_APPROVAL_SECRET", "");
    vi.stubEnv("CRON_SECRET", "");
    vi.stubEnv("JOB_WORKER_SECRET", "");
    const res = await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(res.ok).toBe(false);
    expect(res.note).toContain("SOCIAL_APPROVAL_SECRET");
    expect(h.state.renderCalls).toBe(0);
  });

  it("ölçülmüş veri yoksa taslak üretmez ve not yazar", async () => {
    h.state.radarRows = [];
    const res = await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(res.ok).toBe(true);
    expect(res.created).toEqual([]);
    expect(res.note).toContain("Ölçülmüş talep verisi yok");
    expect(mail.sent).toHaveLength(0);
  });

  it("growth_state yazılamazsa render kredisi harcamadan durur", async () => {
    h.state.writeFails = true;
    const res = await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(res.ok).toBe(false);
    expect(res.note).toContain("growth_state");
    expect(h.state.renderCalls).toBe(0);
  });

  it("onay e-postası gönderilemezse taslak pending kalır ve tekrar denenir", async () => {
    mail.fail = true;
    const res = await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(res.ok).toBe(true);
    expect(res.email.sent).toBe(false);
    expect(res.email.note).toContain("Onay e-postası gönderilemedi");
    const stored = h.state.store.get(SOCIAL_STATE_KEY) as { drafts: SocialDraft[] };
    expect(stored.drafts.every((d) => d.status === "pending" && d.approvalEmailSentAt === null)).toBe(true);

    mail.fail = false;
    const retry = await runSocialDrafts({ now: NOW + 60_000, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(retry.email.sent).toBe(true);
    expect(mail.sent).toHaveLength(1);
  });
});

describe("onay kararı ve Instagram yayını (sahte DB + sahte ağ)", () => {
  async function seedPending() {
    await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    mail.sent.length = 0;
  }

  it("publish: Reels kabı oluşturur, FINISHED bekler, yayınlar ve durumu kaydeder", async () => {
    await seedPending();
    const before = h.state.igCalls.length;
    expect(before).toBe(0);
    const res = await decideSocialDraft(`${DAY}-tr`, "publish", {
      now: NOW + 5_000,
      fetchImpl: h.fetchImpl,
      ...fastOpts,
    });
    expect(res.ok).toBe(true);
    expect(res.status).toBe("published");
    expect(res.mediaId).toBe("ig-media-123");

    const igCalls = h.state.igCalls;
    expect(igCalls).toHaveLength(4); // container + 2 durum + publish
    expect(igCalls[0]!.url).toBe("https://graph.instagram.com/v27.0/17841400000000000/media");
    const createBody = new URLSearchParams(igCalls[0]!.body);
    expect(createBody.get("media_type")).toBe("REELS");
    expect(createBody.get("video_url")).toContain("https://cdn.test/");
    expect(createBody.get("caption")).toContain(fan.name);
    expect(igCalls[3]!.url).toContain("/media_publish");
    expect(new URLSearchParams(igCalls[3]!.body).get("creation_id")).toBe("container-1");

    const stored = (h.state.store.get(SOCIAL_STATE_KEY) as { drafts: SocialDraft[] }).drafts;
    const draft = stored.find((d) => d.id === `${DAY}-tr`)!;
    expect(draft.status).toBe("published");
    expect(draft.instagramMediaId).toBe("ig-media-123");
    expect(draft.publishedAt).toBe(new Date(NOW + 5_000).toISOString());

    // İkinci kez publish: Instagram'a tekrar gitmez.
    const again = await decideSocialDraft(`${DAY}-tr`, "publish", {
      now: NOW + 6_000,
      fetchImpl: h.fetchImpl,
      ...fastOpts,
    });
    expect(again.ok).toBe(true);
    expect(again.note).toContain("zaten paylaşıldı");
    expect(h.state.igCalls).toHaveLength(4);

    const rejectAfter = await decideSocialDraft(`${DAY}-tr`, "reject", {
      now: NOW + 7_000,
      fetchImpl: h.fetchImpl,
      ...fastOpts,
    });
    expect(rejectAfter.ok).toBe(false);
    expect(rejectAfter.note).toContain("reddedilemez");
  });

  it("reject: hiçbir şey paylaşmaz; reddedilen taslak sonradan yayınlanmaz", async () => {
    await seedPending();
    const res = await decideSocialDraft(`${DAY}-en`, "reject", {
      now: NOW + 5_000,
      fetchImpl: h.fetchImpl,
      ...fastOpts,
    });
    expect(res.ok).toBe(true);
    expect(res.status).toBe("rejected");
    expect(h.state.igCalls).toHaveLength(0);

    const publish = await decideSocialDraft(`${DAY}-en`, "publish", {
      now: NOW + 6_000,
      fetchImpl: h.fetchImpl,
      ...fastOpts,
    });
    expect(publish.ok).toBe(false);
    expect(publish.status).toBe("rejected");
    expect(h.state.igCalls).toHaveLength(0);
  });

  it("Instagram hatası çökertmez; token sonuç ve nota sızmaz; taslak pending kalır", async () => {
    await seedPending();
    h.state.igMode = "container_error";
    const res = await decideSocialDraft(`${DAY}-tr`, "publish", {
      now: NOW + 5_000,
      fetchImpl: h.fetchImpl,
      ...fastOpts,
    });
    expect(res.ok).toBe(false);
    expect(res.status).toBe("pending");
    expect(res.note).toContain("Instagram medya kabı oluşturulamadı");
    expect(res.note).toContain("***");
    expect(res.note).not.toContain("ig-secret-token");
    const draft = (h.state.store.get(SOCIAL_STATE_KEY) as { drafts: SocialDraft[] }).drafts.find(
      (d) => d.id === `${DAY}-tr`,
    )!;
    expect(draft.status).toBe("pending");
    expect(draft.note).not.toContain("ig-secret-token");
    expect(draft.instagramMediaId).toBeNull();
  });

  it("video işlemesi bitmezse zaman aşımı notu döner", async () => {
    await seedPending();
    h.state.igMode = "poll_forever";
    const res = await decideSocialDraft(`${DAY}-tr`, "publish", {
      now: NOW + 5_000,
      fetchImpl: h.fetchImpl,
      pollIntervalMs: 0,
      maxPolls: 2,
      sleep: async () => {},
    });
    expect(res.ok).toBe(false);
    expect(res.note).toContain("zaman aşımına");
    // media_publish çağrısı yapılmadı.
    expect(h.state.igCalls.some((c) => c.url.includes("/media_publish"))).toBe(false);
  });

  it("Instagram yapılandırılmadıysa eksik adları yazar, taslağı değiştirmez", async () => {
    await seedPending();
    vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "");
    const res = await decideSocialDraft(`${DAY}-tr`, "publish", {
      now: NOW + 5_000,
      fetchImpl: h.fetchImpl,
      ...fastOpts,
    });
    expect(res.ok).toBe(false);
    expect(res.note).toContain("INSTAGRAM_ACCESS_TOKEN");
    expect(h.state.igCalls).toHaveLength(0);
    expect((await readSocialQueue()).drafts.find((d) => d.id === `${DAY}-tr`)?.status).toBe("pending");
  });

  it("video hazır değilken (rendering) publish ve reject sırası beklenir", async () => {
    await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    // Yeni bir koşuda render'ı süren bir taslak taklit et.
    const queue = await readSocialQueue();
    const stored = updateSocialDraft(queue, `${DAY}-tr`, { status: "rendering", videoUrl: null });
    h.client.from("growth_state").upsert({ key: SOCIAL_STATE_KEY, payload: stored });
    const res = await decideSocialDraft(`${DAY}-tr`, "publish", {
      now: NOW + 5_000,
      fetchImpl: h.fetchImpl,
      ...fastOpts,
    });
    expect(res.ok).toBe(false);
    expect(res.status).toBe("rendering");
    expect(res.note).toContain("henüz hazır değil");
  });

  it("olmayan taslak için missing döner", async () => {
    const res = await decideSocialDraft("yok-tr", "publish", { now: NOW, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(res.ok).toBe(false);
    expect(res.status).toBe("missing");
  });
});

describe("elle paylaşım modu (Instagram bağlı değil)", () => {
  function stubNoInstagram() {
    vi.stubEnv("INSTAGRAM_BUSINESS_ACCOUNT_ID", "");
    vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "");
    vi.stubEnv("SOCIAL_APPROVAL_SECRET", "");
    vi.stubEnv("CRON_SECRET", "");
    vi.stubEnv("JOB_WORKER_SECRET", "");
  }

  it("iki videoyu üretir, tek e-postada indirme bağlantısı ve açıklama gönderir; Instagram'a çağrı yapmaz", async () => {
    stubNoInstagram();
    const res = await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(res.ok).toBe(true);
    expect(res.mode).toBe("manual");
    expect(res.created.sort()).toEqual([`${DAY}-en`, `${DAY}-tr`]);
    expect(res.ready.sort()).toEqual([`${DAY}-en`, `${DAY}-tr`]);
    expect(res.email.sent).toBe(true);
    expect(res.email.note).toBeNull();
    expect(h.state.igCalls).toHaveLength(0);

    expect(mail.sent).toHaveLength(1);
    const email = mail.sent[0]!;
    expect(email.subject).toContain("indir ve paylaş");
    expect(email.html).toContain("Videoyu indir (MP4)");
    expect(email.html).toContain("https://cdn.test/PRJ20261221tr.mp4");
    expect(email.html).toContain("https://cdn.test/PRJ20261221en.mp4");
    expect(email.html).toContain(fan.name);
    expect(email.html).toContain("#eticaret");
    // Elle paylaşım e-postasında onay/red düğmesi ve imzalı bağlantı yoktur.
    expect(email.html).not.toContain("/api/social/approve");
    expect(email.text).toContain("https://cdn.test/PRJ20261221tr.mp4");
    expect(email.text).toContain("Açıklama:");

    const stored = h.state.store.get(SOCIAL_STATE_KEY) as { drafts: SocialDraft[] };
    expect(stored.drafts).toHaveLength(2);
    for (const draft of stored.drafts) {
      expect(draft.status).toBe("manual");
      expect(draft.videoUrl).toContain("https://cdn.test/");
      expect(draft.approvalEmailSentAt).toBe(new Date(NOW).toISOString());
    }

    // Aynı gün ikinci koşu e-postayı tekrarlamaz.
    const again = await runSocialDrafts({ now: NOW + 3_600_000, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    expect(again.mode).toBe("manual");
    expect(again.email.sent).toBe(false);
    expect(mail.sent).toHaveLength(1);
  });

  it("manual taslak Instagram'a yayınlanmaz; reddedilebilir; reddedilen elle taslak yeniden işlenmez", async () => {
    stubNoInstagram();
    await runSocialDrafts({ now: NOW, baseUrl: BASE, fetchImpl: h.fetchImpl, ...fastOpts });
    const pub = await decideSocialDraft(`${DAY}-tr`, "publish", {
      now: NOW + 5_000,
      fetchImpl: h.fetchImpl,
      ...fastOpts,
    });
    expect(pub.ok).toBe(false);
    expect(pub.status).toBe("manual");
    expect(pub.note).toContain("elle paylaşım");
    expect(h.state.igCalls).toHaveLength(0);

    const rej = await decideSocialDraft(`${DAY}-tr`, "reject", {
      now: NOW + 6_000,
      fetchImpl: h.fetchImpl,
      ...fastOpts,
    });
    expect(rej.ok).toBe(true);
    expect(rej.status).toBe("rejected");
    expect(h.state.igCalls).toHaveLength(0);
  });
});
