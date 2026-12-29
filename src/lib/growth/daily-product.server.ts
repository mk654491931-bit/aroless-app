/**
 * BÜYÜME MOTORU — günün yükselen ve kârlı ürünü işi (sunucu).
 *
 * Günlük cron (`/api/cron/radar-refresh`) radar tazelemeden SONRA bu işi koşar;
 * elle denemek için: `GET /api/cron/radar-refresh?job=daily-product`.
 *
 * AKIŞ:
 *  1. Bugünün ürünü zaten gönderildiyse dur (gün başına tek e-posta, idempotent).
 *  2. Son 14 günün `radar_items` satırlarından ÖLÇÜLMÜŞ talebi artan ve tahmini
 *     marjı eşiğin üstünde olan, DAHA ÖNCE GÖNDERİLMEMİŞ en iyi ürün seçilir.
 *  3. Havuzdaki uygun ürünlerin hepsi gönderilmişse AI'dan yeni adaylar istenir
 *     (AI anahtarı varsa); adayların talebi Google Trends / Wikipedia ile
 *     ÖLÇÜLÜR, yalnız ölçülenler `radar_items`'a yazılır ve havuz büyür.
 *  4. E-posta tek alıcıya gider; başarılıysa ürün kalıcı geçmişe yazılır ve bir
 *     daha gönderilmez. Gönderim başarısızsa kayıt yazılmaz; sonraki koşu aynı
 *     ürünü yeniden dener.
 *
 * KURAL: Hata fırlatmaz; eksik yapılandırmayı / sebebi `note` ile adıyla yazar.
 */

import type { Json } from "@/integrations/supabase/types";
import {
  applyTrendEvidence,
  radarPrompt,
  sanitizeRadar,
  type RadarEvidence,
} from "@/lib/radar.server";
import { readGrowthState, writeGrowthState } from "./growth-state.server";
import {
  DAILY_PRODUCT_LAST_RUN_KEY,
  DAILY_PRODUCT_LOOKBACK_DAYS,
  DAILY_PRODUCT_STATE_KEY,
  dailyProductRecipient,
  normalizeProductKey,
  parseDailyProductHistory,
  rankDailyProducts,
  sentToday,
  type DailyProductCandidate,
  type DailyProductHistory,
} from "./daily-product";
import { buildDailyProductEmail } from "./daily-product-email";
import type { NicheRadarRow } from "./niche-page";

/** Havuz tükendiğinde AI'dan yeni aday isteme süre sınırları (fonksiyon tavanı 300 sn). */
const AI_DEADLINE_MS = 45_000;
const ENRICH_TOTAL_MS = 40_000;
const ENRICH_PER_ITEM_MS = 10_000;

const RADAR_COLUMNS =
  "day,title,niche,category,country,platform,winner_score,momentum,price_min,price_max,est_margin_pct,reason,payload";

export type DailyProductSummary = {
  title: string;
  displayName: string;
  niche: string;
  category: string;
  country: string;
  platform: string;
  day: string;
  momentumPct: number;
  marginPct: number;
  priceMinUsd: number;
  priceMaxUsd: number;
  keyword: string;
  sourceLabel: string;
  slug: string | null;
};

export type DailyProductRunResult = {
  ok: boolean;
  day: string;
  sent: boolean;
  /** Bugünün ürünü bu koşudan önce zaten gönderilmişti (ikinci koşu e-posta atmaz). */
  alreadySentToday: boolean;
  product: DailyProductSummary | null;
  email: { sent: boolean; note: string | null };
  /** Havuz tükenmişti ve AI'dan yeni aday üretildi mi? */
  generated: boolean;
  /** Gönderimden sonra havuzda bekleyen başka uygun ürün sayısı. */
  remainingPool: number;
  note: string | null;
};

export type DailyProductRunOptions = {
  now?: number;
  baseUrl?: string;
  env?: Record<string, string | undefined>;
};

function defaultBaseUrl(env: Record<string, string | undefined>): string {
  return (
    env["APP_URL"] ?? env["PUBLIC_APP_URL"] ?? env["VITE_APP_URL"] ?? "https://www.aroless.tech"
  ).trim();
}

function short(err: unknown): string {
  return err instanceof Error ? err.message.slice(0, 140) : String(err).slice(0, 140);
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p,
    new Promise<never>((_, rej) => {
      timer = setTimeout(() => rej(new Error("TREND_TIMEOUT")), ms);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function summarize(p: DailyProductCandidate): DailyProductSummary {
  return {
    title: p.title,
    displayName: p.displayName,
    niche: p.niche,
    category: p.category,
    country: p.country,
    platform: p.platform,
    day: p.day,
    momentumPct: p.momentumPct,
    marginPct: Math.round(p.marginPct),
    priceMinUsd: p.priceMinUsd,
    priceMaxUsd: p.priceMaxUsd,
    keyword: p.keyword,
    sourceLabel: p.sourceLabel,
    slug: p.slug,
  };
}

/**
 * Havuz tükendiğinde AI'dan yeni aday ister, talebi ÖLÇER ve yalnız ölçülmüş
 * satırları `radar_items`'a yazar. Ölçülemeyen aday kullanılmaz.
 */
async function replenishCandidates(args: {
  day: string;
  rows: readonly NicheRadarRow[];
  history: DailyProductHistory;
  supabaseAdmin: typeof import("@/integrations/supabase/client.server").supabaseAdmin;
}): Promise<{ rows: NicheRadarRow[]; generated: boolean; note: string | null }> {
  const { anyAiKeyConfigured } = await import("@/lib/ai-keys.server");
  if (!anyAiKeyConfigured()) {
    return {
      rows: [],
      generated: false,
      note: "Havuzdaki uygun ürünlerin hepsi daha önce gönderildi ve AI anahtarı tanımlı değil; yeni ürün bulunamadı.",
    };
  }

  // AI'ya tekrar etmemesi gereken ürünler: gönderilenler + radarda zaten olanlar.
  const knownTitles = Array.from(
    new Set([
      ...args.history.sent.map((s) => s.title).filter(Boolean),
      ...args.rows.map((r) => String(r.title ?? "").trim()).filter(Boolean),
    ]),
  ).slice(0, 40);

  let raw: unknown[] = [];
  try {
    const { callAiMesh, extractJson } = await import("@/lib/ai.server");
    const text = await callAiMesh(radarPrompt("US", 10, knownTitles), {
      temperature: 0.85,
      grounded: true,
      deadlineAt: Date.now() + AI_DEADLINE_MS,
    });
    const parsed = extractJson<{ items?: unknown[] }>(text, { items: [] });
    raw = Array.isArray(parsed.items) ? parsed.items : [];
  } catch (err) {
    return {
      rows: [],
      generated: false,
      note: `Havuzdaki uygun ürünlerin hepsi gönderildi; AI'dan yeni aday alınamadı (${short(err)}).`,
    };
  }

  const seeds = sanitizeRadar(raw, "US");
  if (seeds.length === 0) {
    return {
      rows: [],
      generated: false,
      note: "Havuzdaki uygun ürünlerin hepsi gönderildi; AI yeni aday döndürmedi.",
    };
  }

  // AI'nın önerdiği doğrulama kelimesi (yoksa ürün başlığı).
  const kwByTitle = new Map<string, string>();
  for (const item of raw) {
    const it = item as Record<string, unknown>;
    const title = String(it?.["title"] ?? "")
      .trim()
      .toLowerCase();
    const kw = String(it?.["keyword"] ?? "").trim();
    if (title && kw) kwByTitle.set(title, kw.slice(0, 80));
  }

  const sentKeys = new Set(args.history.sent.map((s) => s.key));
  const sentKeywords = new Set(args.history.sent.map((s) => s.keyword).filter(Boolean));
  const radarKeys = new Set(args.rows.map((r) => normalizeProductKey(r.title)));

  const { getGoogleTrends } = await import("@/lib/market-data.server");
  const rows: NicheRadarRow[] = [];
  const deadline = Date.now() + ENRICH_TOTAL_MS;
  for (const seed of seeds) {
    const key = normalizeProductKey(seed.title);
    if (!key || sentKeys.has(key) || radarKeys.has(key)) continue;
    const keyword = kwByTitle.get(seed.title.toLowerCase()) || seed.keyword?.trim() || seed.title;
    const keywordKey = normalizeProductKey(keyword);
    if (keywordKey && sentKeywords.has(keywordKey)) continue;
    if (Date.now() > deadline) break;

    const evidence: RadarEvidence = {
      keyword,
      trend_source: "estimated",
      trend_momentum_pct: seed.momentum,
      series: [],
      generated_by: "ai",
    };
    try {
      const t = await withTimeout(getGoogleTrends(keyword, "US"), ENRICH_PER_ITEM_MS);
      evidence.trend_source = t.source;
      if (Number.isFinite(t.momentum_pct)) evidence.trend_momentum_pct = t.momentum_pct;
      evidence.series = t.yearly.slice(-26);
    } catch {
      // Ölçülemedi → aday kullanılamaz (tahmini talep aday olamaz).
    }
    if (evidence.trend_source !== "google-trends" && evidence.trend_source !== "wikipedia-views") {
      continue;
    }

    const enriched = applyTrendEvidence(seed, evidence);
    const { keyword: _query, ...base } = enriched;
    const insertRow = { ...base, day: args.day, country: "US", payload: evidence as unknown as Json };
    try {
      await args.supabaseAdmin.from("radar_items").insert(insertRow);
    } catch {
      // Satır yazılamasa da bu koşuda aday kullanılabilir.
    }
    rows.push(insertRow as unknown as NicheRadarRow);
  }

  if (rows.length === 0) {
    return {
      rows: [],
      generated: false,
      note: "Havuzdaki uygun ürünlerin hepsi gönderildi; AI'nın yeni adaylarından hiçbiri ölçülmüş taleple doğrulanamadı.",
    };
  }
  return { rows, generated: true, note: null };
}

/**
 * Günlük cron işi: yükselen ve kârlı, daha önce gönderilmemiş TEK ürünü
 * e-posta ile gönderir. Aynı gün ikinci kez çalıştırılırsa e-posta göndermez.
 */
export async function runDailyProduct(
  opts: DailyProductRunOptions = {},
): Promise<DailyProductRunResult> {
  const env = opts.env ?? process.env;
  const now = opts.now ?? Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const baseUrl = (opts.baseUrl ?? defaultBaseUrl(env)).trim() || "https://www.aroless.tech";
  const recipient = dailyProductRecipient(env);
  const result: DailyProductRunResult = {
    ok: false,
    day,
    sent: false,
    alreadySentToday: false,
    product: null,
    email: { sent: false, note: null },
    generated: false,
    remainingPool: 0,
    note: null,
  };

  // Son koşunun özeti /health için her koşulda yazılır (mail gelmediyse neden).
  const finish = async (): Promise<DailyProductRunResult> => {
    try {
      await writeGrowthState(DAILY_PRODUCT_LAST_RUN_KEY, {
        day,
        sentToday: result.sent || result.alreadySentToday,
        generated: result.generated,
        note: result.note,
        ranAt: new Date(now).toISOString(),
      });
    } catch {
      /* teşhis kaydı yazılamazsa iş sonucu değişmez */
    }
    return result;
  };

  const history = parseDailyProductHistory(
    await readGrowthState<unknown>(DAILY_PRODUCT_STATE_KEY),
  );
  const todayEntry = sentToday(history, day);
  if (todayEntry) {
    result.ok = true;
    result.alreadySentToday = true;
    result.note = `Bugünün ürünü zaten gönderildi: ${todayEntry.title || todayEntry.key} (${day}).`;
    return finish();
  }

  let supabaseAdmin: typeof import("@/integrations/supabase/client.server").supabaseAdmin;
  try {
    ({ supabaseAdmin } = await import("@/integrations/supabase/client.server"));
  } catch {
    result.note = "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY eksik: günlük ürün okunamıyor.";
    return finish();
  }

  const since = new Date(now - DAILY_PRODUCT_LOOKBACK_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10);
  let rows: NicheRadarRow[];
  try {
    const { data, error } = await supabaseAdmin
      .from("radar_items")
      .select(RADAR_COLUMNS)
      .gte("day", since)
      .order("day", { ascending: false })
      .limit(1000);
    if (error) {
      result.note = `Radar satırları okunamadı: ${short(error.message ?? "bilinmeyen hata")}`;
      return finish();
    }
    rows = Array.isArray(data) ? (data as unknown as NicheRadarRow[]) : [];
  } catch (err) {
    result.note = `Radar satırları okunamadı: ${short(err)}`;
    return finish();
  }

  let ranked = rankDailyProducts(rows, history);
  let generatedNote: string | null = null;
  if (ranked.length === 0) {
    const fresh = await replenishCandidates({ day, rows, history, supabaseAdmin });
    result.generated = fresh.generated;
    generatedNote = fresh.note;
    if (fresh.rows.length > 0) {
      rows = [...rows, ...fresh.rows];
      ranked = rankDailyProducts(rows, history);
    }
  }

  const product = ranked[0] ?? null;
  if (!product) {
    result.ok = true;
    result.remainingPool = 0;
    result.note =
      generatedNote ??
      "Bugün yükselen ve kârlı yeni ürün yok: ölçülmüş talep artışı ve tahmini marj eşiğini geçen, daha önce gönderilmemiş ürün bulunamadı.";
    return finish();
  }

  const sentCount = history.sent.length + 1;
  const mail = buildDailyProductEmail({ day, product, baseUrl, sentCount });
  try {
    const { trySendEmail } = await import("@/lib/email-service");
    const sent = await trySendEmail({
      to: recipient,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    });
    result.email.sent = Boolean(sent.sent);
    if (sent.sent) {
      const nextHistory: DailyProductHistory = {
        sent: [
          ...history.sent,
          { key: product.key, keyword: product.keywordKey, title: product.title, day },
        ],
      };
      const saved = await writeGrowthState(DAILY_PRODUCT_STATE_KEY, nextHistory);
      result.sent = true;
      result.product = summarize(product);
      result.remainingPool = Math.max(0, ranked.length - 1);
      if (!saved) {
        result.note =
          "Ürün e-posta ile gönderildi ama gönderim kaydı yazılamadı (growth_state); aynı ürün başka bir gün yeniden seçilebilir.";
      }
    } else {
      result.remainingPool = ranked.length;
      result.email.note = `Günün ürünü e-postası gönderilemedi (${sent.reason ?? "bilinmeyen hata"}): ${recipient} adresine ulaşmadı. RESEND_API_KEY / SES ayarını ve gönderen adresinin doğrulanmış olduğunu kontrol et.`;
      result.note = result.email.note;
    }
  } catch {
    result.remainingPool = ranked.length;
    result.email.note = "Günün ürünü e-postası gönderilirken beklenmeyen hata oluştu.";
    result.note = result.email.note;
  }
  result.ok = true;
  return finish();
}
