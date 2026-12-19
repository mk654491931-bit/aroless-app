/**
 * ARAÇ KULLANIM İSTATİSTİKLERİ — sunucu tarafı toplu sayaç kaydı.
 *
 * NEDEN VAR: Tarayıcıdaki kullanım paneli yalnız o cihazı gösteriyordu.
 * Bu modül olayları günlük + araç başına toplu sayaçlara çevirir ve
 * `tool_usage_daily` tablosuna yazar (bkz. migration 20261219120000).
 *
 * GİZLİLİK: Yalnız araç kimliği, olay türü ve adet gider. Kullanıcı kimliği,
 * IP, ürün adı, girdi veya serbest metin saklanmaz.
 *
 * GÜVENLİK: Araç kimliği katalogla doğrulanır; olay türü ve adet beyaz listeye
 * tabidir. En fazla 25 olay satırı ve 10 farklı araç kabul edilir; adetler
 * 1000 ile sınırlanır. RPC yalnız service_role ile çağrılır.
 */
import { ALL_TOOL_ENTRIES } from "./tools-catalog";

export const TOOL_STAT_EVENT_TYPES = [
  "run",
  "report_download",
  "next_step_click",
  "tracker_added",
  "feedback_up",
  "feedback_down",
] as const;

export type ToolStatEventType = (typeof TOOL_STAT_EVENT_TYPES)[number];

export type ToolStatEventInput = { toolId: string; type: ToolStatEventType; count?: number };

export type ToolStatCounters = {
  runs: number;
  reports: number;
  next_steps: number;
  trackers: number;
  helpful: number;
  not_helpful: number;
};

const EVENT_TO_FIELD: Record<ToolStatEventType, keyof ToolStatCounters> = {
  run: "runs",
  report_download: "reports",
  next_step_click: "next_steps",
  tracker_added: "trackers",
  feedback_up: "helpful",
  feedback_down: "not_helpful",
};

const KNOWN_TOOL_IDS = new Set(ALL_TOOL_ENTRIES.map((entry) => String(entry.id)));
const MAX_BATCH_ROWS = 25;
const MAX_TOOLS_PER_REQUEST = 10;
const MAX_COUNT_PER_ROW = 1000;

function emptyCounters(): ToolStatCounters {
  return { runs: 0, reports: 0, next_steps: 0, trackers: 0, helpful: 0, not_helpful: 0 };
}

export function normalizeToolStatCount(value: unknown): number {
  const n = Math.trunc(Number(value ?? 1));
  if (!Number.isFinite(n) || n < 1) return 0;
  return Math.min(MAX_COUNT_PER_ROW, n);
}

/**
 * İstemciden gelen ham listeyi doğrular ve araç başına sayaçlara toplar.
 * Geçersiz satırlar sessizce atılır; bozuk istek sunucuyu meşgul etmez.
 */
export function aggregateToolStatEvents(raw: unknown): Map<string, ToolStatCounters> {
  const result = new Map<string, ToolStatCounters>();
  const list = Array.isArray(raw) ? raw.slice(0, MAX_BATCH_ROWS) : [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const value = item as Record<string, unknown>;
    const toolId = String(value.toolId ?? "").trim();
    const type = String(value.type ?? "") as ToolStatEventType;
    if (!KNOWN_TOOL_IDS.has(toolId)) continue;
    if (!(TOOL_STAT_EVENT_TYPES as readonly string[]).includes(type)) continue;
    const count = normalizeToolStatCount(value.count);
    if (count <= 0) continue;
    let counters = result.get(toolId);
    if (!counters) {
      if (result.size >= MAX_TOOLS_PER_REQUEST) continue;
      counters = emptyCounters();
      result.set(toolId, counters);
    }
    counters[EVENT_TO_FIELD[type]] += count;
  }
  return result;
}

export type SaveToolStatsResult = { saved: boolean; toolsUpdated: number; reason?: string };

/** Toplu sayaçları Supabase'e yazar. Yapılandırma yoksa sessizce başarısız olur. */
export async function saveToolStatEvents(
  raw: unknown,
  options: { day?: string; now?: Date } = {},
): Promise<SaveToolStatsResult> {
  const counters = aggregateToolStatEvents(raw);
  if (counters.size === 0) return { saved: true, toolsUpdated: 0 };
  const day = options.day ?? (options.now ?? new Date()).toISOString().slice(0, 10);
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let toolsUpdated = 0;
    for (const [toolId, c] of counters) {
      const { error } = await supabaseAdmin.rpc("bump_tool_usage_daily", {
        _day: day,
        _tool_id: toolId,
        _runs: c.runs,
        _reports: c.reports,
        _next_steps: c.next_steps,
        _trackers: c.trackers,
        _helpful: c.helpful,
        _not_helpful: c.not_helpful,
      });
      if (error) {
        console.warn("[tool-stats] RPC hatası:", error.message);
        return { saved: false, toolsUpdated, reason: "rpc_error" };
      }
      toolsUpdated += 1;
    }
    return { saved: true, toolsUpdated };
  } catch (error) {
    console.warn(
      "[tool-stats] kayıt yapılamadı:",
      error instanceof Error ? error.message : String(error),
    );
    return { saved: false, toolsUpdated: 0, reason: "not_configured" };
  }
}
