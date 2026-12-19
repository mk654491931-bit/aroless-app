// Server-only multi-provider AI router for the 22 Aroless tools.
// Hybrid mode: several engines answer the same prompt in parallel and their
// outputs are fused into one richer, cross-checked result.
import {
  callGemini,
  callGroq,
  callLovableAI,
  callSweepProvider,
  extractJson,
  geminiKeyPool,
  hasGateway,
  isQuotaError,
} from "./ai.server";
import { openRouterEnvKeys } from "./ai-keys.server";
import { poolGroupAvailable } from "./ai-pool.server";
import { withEstimationRules } from "./ai-guidance";
import { ensureEvidence } from "./tools-evidence";
import { validateToolResult } from "./tools-schema";

export type ToolSource = {
  label: string;
  url?: string;
  fetchedAt?: string;
};

export type ToolResult = {
  headline: string;
  metrics: { label: string; value: string; tone?: "profit" | "warning" | "action" | "neutral" }[];
  bullets: string[];
  table: { columns: string[]; rows: string[][] } | null;
  document: string | null;
  /** Concrete risks / traps found by the critic pass. */
  risks?: string[];
  /** Prioritised next actions. */
  actions?: string[];
  /** Assumptions the numbers depend on. */
  assumptions?: string[];
  /** One-line verdict (go / dikkat / kaçın …). */
  verdict?: string;
  /** 0-100 opportunity/quality score. */
  score?: number;
  provider: string;
  /** Engines that actually contributed to this fused answer. */
  providers?: string[];
  /** 0-100 — engine agreement + coverage based confidence. */
  confidence?: number;
  /** Prompt'a enjekte edilen canlı/ücretsiz kaynaklar (RSS, FX, tedarikçi sayfası). */
  sources?: ToolSource[];
  /** Çıktının/verinin ait olduğu tarih (YYYY-MM-DD) — kanıt katmanı doldurur. */
  asOf?: string;
};

const EMPTY: Omit<ToolResult, "provider"> = {
  headline: "",
  metrics: [],
  bullets: [],
  table: null,
  document: null,
  risks: [],
  actions: [],
  assumptions: [],
  verdict: "",
  score: 0,
};

export const SCHEMA_HINT = `Think step by step internally (unit economics, benchmarks, worst case) but output ONLY minified JSON with this exact shape:
{"headline": string (max 120 chars; MUST contain at least one number AND the decision, e.g. "Marj %31 ile girer, 420 adet MOQ'te kırılır"),
 "verdict": string (max 60 chars, e.g. "GİRİLİR — marj %31" / "DİKKAT — kur riski" / "KAÇIN — kargo/desi kademesi"),
 "score": number 0-100 (opportunity/quality score for this specific case),
 "metrics": [{"label": string, "value": string, "tone": "profit"|"warning"|"action"|"neutral"}] (4-8 items covering: the headline money figure, the risk figure, the decision trigger, and the timing; every value is a realistic ESTIMATION RANGE with units, e.g. "$1,200 - $1,800" / "%18 - %24" / "42-58 gün"),
 "bullets": [string] (5-10 concrete insights — each one states a finding AND its number; no generic advice, no repeated idea twice),
 "risks": [string] (3-5 specific failure modes, each with the numeric trigger AND the mitigation),
 "actions": [string] (4-6 prioritised next steps; each starts with a verb and includes a quantity, a cost or a deadline),
 "assumptions": [string] (2-4 assumptions the numbers depend on, plus how to verify each one),
 "table": {"columns": [string], "rows": [[string]]} | null — when the task compares options, costs or scenarios, ALWAYS provide a table with 4-8 rows and at least two numeric columns,
 "document": string | null (full ready-to-send text when the task asks for a letter/pitch/spec/sheet; markdown with headings, ready to copy without edits)}
Quality bar: a senior operator must be able to act on this answer without asking a follow-up question.`;

/** All configured OpenRouter keys, de-duplicated, in rotation order. */
function openRouterKeyPool(): string[] {
  return openRouterEnvKeys();
}

/** OpenAI-compatible OpenRouter call with key rotation and gateway fallback (12s per attempt). */
export async function callOpenRouter(prompt: string, temperature = 0.4): Promise<string> {
  prompt = withEstimationRules(prompt);
  const keys = openRouterKeyPool();
  if (!keys.length) return callLovableAI(prompt, temperature);
  // `:free` eki olmadan OpenRouter ücretli modele gider ve 402 döner.
  const models = [
    "meta-llama/llama-3.3-70b-instruct:free",
    "mistralai/mistral-small-3.1-24b-instruct:free",
  ];
  let lastErr: unknown = null;
  for (const key of keys) {
    for (const model of models) {
      // Bazı ücretsiz modeller `response_format` desteklemez ve 400 döner.
      // İlk deneme JSON modunda; 400 gelirse aynı model JSON modu OLMADAN
      // bir kez daha denenir. Böylece ücretsiz model yüzünden konsey düşmez.
      for (let attempt = 0; attempt < 2; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12_000);
        try {
          const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            signal: controller.signal,
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
            body: JSON.stringify({
              model,
              temperature,
              messages: [{ role: "user", content: prompt }],
              ...(attempt === 0 ? { response_format: { type: "json_object" } } : {}),
            }),
          });
          if (!resp.ok) {
            const body = (await resp.text()).slice(0, 180);
            lastErr = new Error(`OpenRouter ${resp.status}: ${body}`);
            if (isQuotaError(resp.status, body)) break; // key spent — rotate
            if (resp.status === 400 && attempt === 0) continue;
            break; // this model failed — try the next one
          }
          const json = (await resp.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          return json.choices?.[0]?.message?.content ?? "{}";
        } catch (e) {
          if (e instanceof Error && e.name === "AbortError")
            lastErr = new Error("OpenRouter timeout");
          else lastErr = e;
          break;
        } finally {
          clearTimeout(timer);
        }
      }
    }
  }
  try {
    return await callLovableAI(prompt, temperature);
  } catch {
    throw lastErr instanceof Error ? lastErr : new Error("OpenRouter request failed");
  }
}

export async function callGroq2(prompt: string, temperature = 0.3): Promise<string> {
  prompt = withEstimationRules(prompt);
  return callGroq(prompt, temperature);
}

export type Provider =
  "gemini" | "groq" | "openrouter" | "hf" | "cerebras" | "sambanova" | "lovable";

/**
 * Motor sırası — "hangisi müsaitse ondan alsın".
 *
 * Tercih edilen motor (araç kartının seçimi) başta kalır; kalanlar MÜSAİT olan
 * önce gelecek şekilde sıralanır. Müsaitlik `ai-pool` registry'sinden gelir:
 * anahtarı tanımlı olmayan ya da devre dışı (cooldown) bir sağlayıcıya ilk
 * dalgada sıra harcamayız. `lovable` her zaman son çaredir: ağ geçidi + tüm
 * anahtar havuzunu süpüren yoldur.
 */
export function orderToolProviders(
  preferred: Provider,
  isAvailable: (p: Provider) => boolean = (p) => p === "lovable" || poolGroupAvailable(p),
): Provider[] {
  const rest = PROVIDER_ORDER.filter((p) => p !== preferred);
  const ranked = [...rest].sort((a, b) => Number(isAvailable(b)) - Number(isAvailable(a)));
  return [preferred, ...ranked];
}

/**
 * Motorları dalgalara böler: 3 + 3 + 1.
 *
 * Dalga = paralel çağrılan motor grubu. 3'lü gruplar hem yeterli çapraz
 * doğrulama sağlar hem de sağlayıcı kotalarını aynı anda yakmaz; son dalga
 * ağ geçidi/tam havuz süpürmesi içindir.
 */
export function toolProviderWaves(
  order: Provider[],
  size = 3,
  maxProviders = order.length,
): Provider[][] {
  const limit = Math.max(0, Math.min(order.length, Math.floor(maxProviders)));
  const waves: Provider[][] = [];
  for (let i = 0; i < limit; i += size) waves.push(order.slice(i, Math.min(i + size, limit)));
  return waves;
}

/** Eşit müsaitlikte korunan sabit güvenilirlik sırası. */
export const PROVIDER_ORDER: Provider[] = [
  "gemini",
  "groq",
  "openrouter",
  "hf",
  "cerebras",
  "sambanova",
  "lovable",
];

let geminiCursor = 0;
/** Round-robin over every configured Gemini key so no single key is drained. */
function geminiKey(slot: 1 | 2 = 1) {
  const pool = geminiKeyPool();
  if (!pool.length) return undefined;
  const idx = (geminiCursor++ + (slot - 1)) % pool.length;
  return pool[idx];
}

/**
 * Her motor için çağrıcı.
 *
 * Altı sağlayıcının HEPSİ kendi anahtar havuzunu sırayla döner — Gemini 5,
 * Groq 5, OpenRouter 5, HuggingFace 5 token, Cerebras 1, SambaNova 1. Bir
 * anahtar kotaya takılırsa sıradaki denenir; hiçbiri yanıt vermezse `lovable`
 * yolu ağ geçidini ve tüm havuzu süpürer (araç asla boş dönmez).
 */
function buildRunners(full: string, temperature: number): Record<Provider, () => Promise<string>> {
  return {
    gemini: () => callGemini(full, geminiKey(1), temperature, true),
    groq: () => callGroq(full, temperature),
    openrouter: () => callOpenRouter(full, temperature),
    hf: () => callSweepProvider("hf", full, temperature),
    cerebras: () => callSweepProvider("cerebras", full, temperature),
    sambanova: () => callSweepProvider("sambanova", full, temperature),
    lovable: () => callLovableAI(full, temperature),
  };
}

function parseResult(text: string): Partial<ToolResult> | null {
  const parsed = extractJson<unknown>(text, null);
  if (!parsed) return null;
  // Şema doğrulaması: yanlış tipte/yapıda gelen taslak kabul edilmez; çağıran
  // taraf sıradaki motoru dener (yedek motor).
  const checked = validateToolResult(parsed);
  return checked.ok ? checked.value : null;
}

/**
 * Hybrid execution — süre bütçesi korumalı, araç profiline göre ölçeklenen:
 *  1) Dalga 1: `maxDrafts` kadar motor PARALEL (fast=1, balanced=2, deep=3).
 *  2) Dalga 2/3: yeterli taslak çıkmadıysa sıradaki gruplar; her dalga
 *     `budgetMs`e sığmıyorsa hiç başlatılmaz (beklemek 504 demektir).
 *  3) Sentez: profil istiyorsa, en az 2 taslak varsa ve süre kaldıysa tek editör turu.
 * En geniş halinde 5+ anahtar havuzlu 6 sağlayıcı + ağ geçidi denenir; yani
 * hangi motor/anahtar o an müsaitse cevabı o verir.
 */
export type ToolRunOptions = {
  /** Hedef bağımsız taslak sayısı (fast=1, balanced=2, deep=3); varsayılan 3. */
  maxDrafts?: number;
  /** En az iki taslak varsa editör/sentez turu çalışsın mı? Varsayılan true. */
  synthesize?: boolean;
};

export async function runTool(
  prompt: string,
  preferred: Provider = "gemini",
  temperature = 0.5,
  budgetMs = 38_000,
  options: ToolRunOptions = {},
): Promise<ToolResult> {
  const started = Date.now();
  const budgetLeft = () => budgetMs - (Date.now() - started);
  /** Sentez turuna her zaman bu kadar yer bırakılır. */
  const SYNTHESIS_RESERVE_MS = 10_000;
  const full = `${prompt}\n\n${SCHEMA_HINT}`;
  const runners = buildRunners(full, temperature);
  // Tercih edilen motor + MÜSAİT olanlar öne: tanımlı anahtarı olmayan veya
  // devre dışı kalmış bir sağlayıcıya ilk dalgada sıra harcamayız.
  const maxDrafts = Math.max(
    1,
    Math.min(PROVIDER_ORDER.length, Math.floor(options.maxDrafts ?? 3)),
  );
  // Tercih edilen sağlayıcının anahtarı yoksa onu ilk sıraya koymak, fast'te
  // aracı boş bırakır; deep/balanced'da ise değerli bir paralel slotu boşa
  // harcar. Bu yüzden tercih yalnız gerçekten müsaitse korunur.
  const preferredAvailable = preferred === "lovable" || poolGroupAvailable(preferred);
  const effectivePreferred = preferredAvailable
    ? preferred
    : (PROVIDER_ORDER.find((p) => p !== "lovable" && poolGroupAvailable(p)) ?? preferred);
  const order = orderToolProviders(effectivePreferred);
  const perCallMs = Math.min(14_000, Math.max(8_000, Math.round(budgetMs / 3)));
  const runSynthesis = options.synthesize !== false;
  // Dalga boyu = hedef taslak sayısı: dengeli araç 2, derin araç 3 paralel çağrı
  // yapar; fast yalnız 1. Sağlayıcı düşerse sonraki dalga hedefi tamamlar, ama
  // başarılı taslak sayısı profildeki sınırı geçmez. Fast'te ek dalga yoktur:
  // tek hızlı cevap, ardından kullanıcıya anlaşılır hata.
  const waves = toolProviderWaves(order, maxDrafts, maxDrafts === 1 ? 1 : order.length);

  const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T> =>
    Promise.race([
      p,
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)),
    ]);

  const good: { provider: Provider; data: Partial<ToolResult> }[] = [];
  let lastErr: unknown = null;
  for (let w = 0; w < waves.length; w++) {
    const wave = waves[w];
    if (!wave.length) continue;
    // Hedef taslak sayısına ulaştıysak sonraki dalgayı bekleme. `fast` profilde
    // hedef 1'dir; `deep` profilde 3'e kadar çıkabilir.
    if (good.length >= maxDrafts) break;
    // İlk dalga her zaman denenir; sonrakiler yalnızca süre kalırsa.
    if (w > 0 && budgetLeft() < perCallMs + SYNTHESIS_RESERVE_MS) break;
    const settled = await Promise.allSettled(wave.map((p) => withTimeout(runners[p](), perCallMs)));
    settled.forEach((s, i) => {
      if (s.status === "fulfilled") {
        const data = parseResult(s.value);
        if (data) good.push({ provider: wave[i], data });
      } else if (!lastErr) lastErr = s.reason;
    });
  }
  if (!good.length) {
    void lastErr;
    const msg = lastErr instanceof Error ? lastErr.message : "";
    if (/AI anahtarı|not configured|no api key/i.test(msg)) throw lastErr;
    if (/quota|429|RESOURCE_EXHAUSTED|timeout/i.test(msg)) {
      throw new Error("AI motorları kotalı / yavaş yanıt verdi. 20-30 sn sonra tekrar deneyin.");
    }
    throw new Error("Tüm motorlar şu anda yoğun. Birkaç saniye içinde tekrar deneyin.");
  }

  const fused = fuse(good);
  if (!runSynthesis || good.length < 2) return ensureEvidence(fused);
  // Sentez bütçe kaldıysa tek deneme — yoksa fuse yeterli, 504'ten iyidir.
  if (budgetLeft() < SYNTHESIS_RESERVE_MS) return ensureEvidence(fused);

  const critic = await withTimeout(synthesize(prompt, good, order), SYNTHESIS_RESERVE_MS).catch(
    () => null,
  );
  if (!critic) return ensureEvidence(fused);

  return ensureEvidence({
    ...fused,
    ...critic,
    metrics: critic.metrics.length ? critic.metrics : fused.metrics,
    bullets: critic.bullets.length ? critic.bullets : fused.bullets,
    table: critic.table ?? fused.table,
    document: critic.document ?? fused.document,
    provider: `hibrit: ${good.map((g) => g.provider).join(" + ")} \u2192 sentez`,
    providers: good.map((g) => g.provider),
    confidence: scoreConfidence(good, true),
  });
}

/** Critic/editor pass — tek editör, 12sn timeout, en fazla 2 deneme (504 korumalı). */
async function synthesize(
  prompt: string,
  drafts: { provider: Provider; data: Partial<ToolResult> }[],
  order: Provider[],
): Promise<ToolResult | null> {
  const used = new Set(drafts.map((d) => d.provider));
  const editor = order.find((p) => !used.has(p)) ?? order[0];
  const body = drafts
    .map(
      (d, i) =>
        `### TASLAK ${i + 1} (motor: ${d.provider})\n${JSON.stringify(d.data).slice(0, 4000)}`,
    )
    .join("\n\n");
  const criticPrompt = `${prompt}\n\nA\u015fa\u011f\u0131da ayn\u0131 g\u00f6reve verilmi\u015f ${drafts.length} ba\u011f\u0131ms\u0131z AI tasla\u011f\u0131 var. Sen ba\u015f analistsin (edit\u00f6r/ele\u015ftirmen):\n${body}\n\nG\u00f6revin:\n1. Say\u0131sal \u00e7eli\u015fkileri tespit et; en ger\u00e7ek\u00e7i/muhafazak\u00e2r olan\u0131 se\u00e7 ve gerekiyorsa kendin yeniden hesapla.\n2. Genel ge\u00e7er, dolgu c\u00fcmleleri at. Sadece bu vakaya \u00f6zg\u00fc, \u00f6l\u00e7\u00fclebilir \u00e7\u0131kt\u0131lar b\u0131rak.\n3. Taslaklar\u0131n atlad\u0131\u011f\u0131 riskleri, gizli maliyetleri ve aksiyonlar\u0131 ekle.\n4. Dok\u00fcman istenen g\u00f6revlerde en iyi tasla\u011f\u0131 temel al ama yeniden yazarak g\u00fc\u00e7lendir.\nTek ve nihai cevab\u0131 \u00fcret.\n\n${SCHEMA_HINT}`;
  // Editör de aynı çok sağlayıcılı havuzdan çağrılır (düşük sıcaklık = daha kararlı).
  const runnerFor = buildRunners(criticPrompt, 0.25);
  const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T> =>
    Promise.race([
      p,
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)),
    ]);
  // En fazla 2 editör dene, her biri 8sn — fazlası 504 demek.
  const editors = [editor, ...order.filter((o) => o !== editor)].slice(0, 2);
  for (const p of editors) {
    try {
      const data = parseResult(await withTimeout(runnerFor[p](), 8_000));
      if (data) return normalize(data, p);
    } catch {
      /* try next editor */
    }
  }
  return null;
}

function scoreConfidence(good: { data: Partial<ToolResult> }[], synthesized: boolean): number {
  const scores = good.map((g) => Number(g.data.score)).filter((n) => Number.isFinite(n) && n > 0);
  const spread = scores.length > 1 ? Math.max(...scores) - Math.min(...scores) : 25;
  const agreement = Math.max(0, 100 - spread * 1.5);
  const coverage = Math.min(100, good.length * 28);
  return Math.round(Math.min(98, agreement * 0.45 + coverage * 0.45 + (synthesized ? 10 : 0)));
}

/** Merges several engine answers into a single, richer result. */
function fuse(parts: { provider: Provider; data: Partial<ToolResult> }[]): ToolResult {
  const normalized = parts.map((p) => normalize(p.data, p.provider));
  const providers = parts.map((p) => p.provider);
  const base = [...normalized].sort(
    (a, b) => b.bullets.length + b.metrics.length - (a.bullets.length + a.metrics.length),
  )[0];

  const metrics: ToolResult["metrics"] = [];
  const seenLabel = new Set<string>();
  for (const r of normalized) {
    for (const m of r.metrics) {
      const k = m.label.toLowerCase().trim();
      if (k && !seenLabel.has(k)) {
        seenLabel.add(k);
        metrics.push(m);
      }
    }
  }

  const uniq = (lists: (string[] | undefined)[], limit: number) => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const list of lists) {
      for (const item of list ?? []) {
        const k = item
          .toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, "")
          .slice(0, 60);
        if (k && !seen.has(k)) {
          seen.add(k);
          out.push(item);
        }
      }
    }
    return out.slice(0, limit);
  };

  const table =
    normalized
      .map((r) => r.table)
      .filter(Boolean)
      .sort((a, b) => b!.rows.length - a!.rows.length)[0] ?? null;
  const document =
    normalized
      .map((r) => r.document)
      .filter(Boolean)
      .sort((a, b) => b!.length - a!.length)[0] ?? null;
  const scores = normalized.map((r) => r.score ?? 0).filter((n) => n > 0);

  return {
    headline: base.headline || normalized.find((r) => r.headline)?.headline || "",
    verdict: base.verdict || normalized.find((r) => r.verdict)?.verdict || "",
    score: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
    metrics: metrics.slice(0, 10),
    bullets: uniq(
      normalized.map((r) => r.bullets),
      12,
    ),
    risks: uniq(
      normalized.map((r) => r.risks),
      8,
    ),
    actions: uniq(
      normalized.map((r) => r.actions),
      8,
    ),
    assumptions: uniq(
      normalized.map((r) => r.assumptions),
      5,
    ),
    table,
    document,
    provider: providers.length > 1 ? `hibrit: ${providers.join(" + ")}` : providers[0],
    providers,
    confidence: scoreConfidence(parts, false),
  };
}

/** Konseyde konuşan motorlar — kullanıcının 22 ücretsiz anahtarının tamamı. */
const CONSENSUS_PROVIDERS: Exclude<Provider, "lovable">[] = [
  "gemini",
  "groq",
  "openrouter",
  "hf",
  "cerebras",
  "sambanova",
];

/** Motor adlarının kullanıcıya görünen kısa etiketleri. */
export const CONSENSUS_PROVIDER_LABELS: Record<Provider, string> = {
  gemini: "Gemini",
  groq: "Groq",
  openrouter: "OpenRouter",
  hf: "Hugging Face",
  cerebras: "Cerebras",
  sambanova: "SambaNova",
  lovable: "AI Gateway",
};

export type ConsensusEntry = { provider: Provider; score: number; note: string };

/**
 * Motor yanıtlarını ağırlıklı tek skora indirger — SAF, test edilebilir.
 *
 * Ağırlıklar sağlayıcının bağlam kalitesine göre sabittir; yalnız GERÇEKTEN
 * yanıt veren (score > 0) motorlar paydaya girer. Hiç motor konuşmazsa
 * `hybrid: 0`, `engines: 0` ve `agreement: 0` döner — uydurma skor yok.
 */
export function aggregateConsensus(entries: readonly ConsensusEntry[]): {
  hybrid: number;
  agreement: number;
  engines: number;
} {
  const weights: Record<Provider, number> = {
    gemini: 0.24,
    groq: 0.18,
    openrouter: 0.14,
    hf: 0.12,
    cerebras: 0.12,
    sambanova: 0.12,
    lovable: 0.08,
  };
  const answered = entries.filter((e) => e.score > 0);
  const wSum = answered.reduce((s, e) => s + (weights[e.provider] ?? 0), 0);
  const hybrid = wSum
    ? Math.round(answered.reduce((s, e) => s + e.score * (weights[e.provider] ?? 0), 0) / wSum)
    : 0;
  const scores = answered.map((e) => e.score);
  const spread = scores.length > 1 ? Math.max(...scores) - Math.min(...scores) : 0;
  const agreement = scores.length > 1 ? Math.max(0, 100 - spread * 2) : 0;
  return { hybrid, agreement, engines: answered.length };
}

/**
 * ÇOK MOTORLU KONSEY — tek bir sağlayıcıya bağlı değildir.
 *
 * Eski sürüm yalnız Gemini + Groq + OpenRouter + Gateway çağırıyordu; HF,
 * Cerebras ve SambaNova anahtarları hiç kullanılmıyordu. Artık yapılandırılmış
 * altı ücretsiz sağlayıcı PARALEL koşar (her biri kendi 5'li/1'lik anahtar
 * havuzunu döner). Gateway yalnız tanımlıysa yedek olarak eklenir; tanımlı
 * değilse 22 anahtarlık doğrudan havuz zaten çağrılmış olur.
 */
export async function runConsensus(prompt: string) {
  /** Growth kartı 30 sn'lik bütçede kalmalı; tek motor onu kilitleyemez. */
  const withConsensusTimeout = <T>(p: Promise<T>, ms = 18_000): Promise<T> =>
    Promise.race([
      p,
      new Promise<never>((_, rej) =>
        setTimeout(() => rej(new Error("consensus provider timeout")), ms),
      ),
    ]);
  const ask = async (fn: () => Promise<string>) => {
    const parsed = extractJson<{ score?: number; note?: string }>(await fn(), {});
    return {
      score: clampNum(parsed.score, 0, 100, 0),
      note: String(parsed.note ?? "").slice(0, 400),
    };
  };
  const scoring = `${prompt}\n\nReturn ONLY JSON: {"score": number 0-100, "note": string (max 2 sentences, concrete)}`;
  const settle = async (fn: () => Promise<string>) => {
    try {
      return await ask(fn);
    } catch {
      return { score: 0, note: "Bu motor şu anda yanıt vermedi." };
    }
  };
  const settleNamed = async (
    provider: Provider,
    fn: () => Promise<string>,
  ): Promise<ConsensusEntry> => {
    const result = await settle(() => withConsensusTimeout(fn()));
    return { provider, ...result };
  };

  const allRunners: Array<[Exclude<Provider, "lovable">, () => Promise<string>]> = [
    ["gemini", () => callGemini(scoring, geminiKey(1), 0.4, false)],
    ["groq", () => callGroq(scoring, 0.3)],
    ["openrouter", () => callOpenRouter(scoring, 0.4)],
    ["hf", () => callSweepProvider("hf", scoring, 0.4)],
    ["cerebras", () => callSweepProvider("cerebras", scoring, 0.3)],
    ["sambanova", () => callSweepProvider("sambanova", scoring, 0.4)],
  ];
  // Yalnız GERÇEKTEN anahtarı olan (ve cooldown'da olmayan) motorları çağır.
  // Anahtarsız sağlayıcıyı denemek 6 boş gauge üretir ve kullanıcıya "çalışmıyor"
  // görüntüsü verir; oysa olan anahtarlar sorunsuz cevap verebilir.
  const runners: Array<[Provider, () => Promise<string>]> = allRunners.filter(([provider]) =>
    poolGroupAvailable(provider),
  );
  // Gateway varsa son çare olarak ekle; yoksa çağrı zaten doğrudan havuzu süpürür.
  if (hasGateway()) runners.push(["lovable", () => callLovableAI(scoring, 0.4)]);

  const results = await Promise.all(runners.map(([provider, fn]) => settleNamed(provider, fn)));
  const aggregate = aggregateConsensus(results);

  const byProvider = new Map(results.map((r) => [r.provider, r]));
  const fallback = (provider: Provider): ConsensusEntry => ({
    provider,
    score: 0,
    note: `${CONSENSUS_PROVIDER_LABELS[provider]} yapılandırılmadı veya yanıt vermedi.`,
  });
  const pick = (provider: Provider) => byProvider.get(provider) ?? fallback(provider);

  return {
    ...aggregate,
    /** Kaç motorun gerçekten çağrıldığı — 0 ise anahtar yoktur. */
    attempted: runners.length,
    // Legacy alanlar: mevcut arayüz/API sözleşmesi bozulmasın.
    gemini: pick("gemini"),
    groq: pick("groq"),
    openrouter: pick("openrouter"),
    lovable: pick("lovable"),
    // Yeni sözleşme: arayüz hangi motorların gerçekten konuştuğunu gösterir.
    results,
  };
}

/** Konseyin çağırdığı sağlayıcılar (UI/teşhis için tek kaynak). */
export function consensusProviderLabels(): Array<{ id: Provider; label: string }> {
  return CONSENSUS_PROVIDERS.map((id) => ({ id, label: CONSENSUS_PROVIDER_LABELS[id] }));
}

function clampNum(v: unknown, min: number, max: number, fb: number) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fb;
}

function strList(v: unknown, limit: number): string[] {
  return Array.isArray(v)
    ? v
        .slice(0, limit)
        .map((x) => String(x).slice(0, 400))
        .filter(Boolean)
    : [];
}

function normalize(p: Partial<ToolResult>, provider: string): ToolResult {
  const tones = new Set(["profit", "warning", "action", "neutral"]);
  return {
    ...EMPTY,
    headline: String(p.headline ?? "").slice(0, 160),
    verdict: String(p.verdict ?? "").slice(0, 80),
    score: clampNum(p.score, 0, 100, 0),
    metrics: Array.isArray(p.metrics)
      ? p.metrics.slice(0, 8).map((m) => ({
          label: String((m as { label?: string })?.label ?? "").slice(0, 40),
          value: String((m as { value?: string })?.value ?? "").slice(0, 40),
          tone: tones.has(String((m as { tone?: string })?.tone))
            ? (m as ToolResult["metrics"][number]).tone
            : "neutral",
        }))
      : [],
    bullets: strList(p.bullets, 12),
    risks: strList(p.risks, 6),
    actions: strList(p.actions, 8),
    assumptions: strList(p.assumptions, 5),

    table:
      p.table && Array.isArray(p.table.columns) && Array.isArray(p.table.rows)
        ? {
            columns: p.table.columns.slice(0, 10).map(String),
            rows: p.table.rows
              .slice(0, 24)
              .map((r) => (Array.isArray(r) ? r.slice(0, 10).map(String) : [])),
          }
        : null,
    document: p.document ? String(p.document).slice(0, 12_000) : null,
    provider,
  };
}
