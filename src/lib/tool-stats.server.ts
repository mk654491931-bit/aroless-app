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

export type DailyToolUsageRow = {
  day: string;
  tool_id: string;
  runs: number;
  reports: number;
  next_steps: number;
  trackers: number;
  helpful: number;
  not_helpful: number;
};

export type AggregatedToolUsageRow = {
  toolId: string;
  runs: number;
  reports: number;
  nextSteps: number;
  trackers: number;
  helpful: number;
  notHelpful: number;
  helpfulPct: number | null;
  conversionPct: number | null;
  lastDay: string;
};

/** Günlük satırları araç başına toplar; admin özeti bunu kullanır. */
export function aggregateDailyToolUsage(
  rows: readonly DailyToolUsageRow[],
): AggregatedToolUsageRow[] {
  const map = new Map<string, AggregatedToolUsageRow>();
  for (const row of rows) {
    const toolId = String(row.tool_id ?? "").trim();
    if (!toolId) continue;
    const existing = map.get(toolId) ?? {
      toolId,
      runs: 0,
      reports: 0,
      nextSteps: 0,
      trackers: 0,
      helpful: 0,
      notHelpful: 0,
      helpfulPct: null,
      conversionPct: null,
      lastDay: "",
    };
    existing.runs += Math.max(0, Number(row.runs ?? 0));
    existing.reports += Math.max(0, Number(row.reports ?? 0));
    existing.nextSteps += Math.max(0, Number(row.next_steps ?? 0));
    existing.trackers += Math.max(0, Number(row.trackers ?? 0));
    existing.helpful += Math.max(0, Number(row.helpful ?? 0));
    existing.notHelpful += Math.max(0, Number(row.not_helpful ?? 0));
    const day = String(row.day ?? "");
    if (day > existing.lastDay) existing.lastDay = day;
    map.set(toolId, existing);
  }
  for (const row of map.values()) {
    const feedback = row.helpful + row.notHelpful;
    row.helpfulPct = feedback > 0 ? Math.round((row.helpful / feedback) * 100) : null;
    const conversions = row.reports + row.nextSteps + row.trackers;
    row.conversionPct = row.runs > 0 ? Math.min(100, Math.round((conversions / row.runs) * 100)) : null;
  }
  return [...map.values()].sort((a, b) => {
    if (a.runs !== b.runs) return b.runs - a.runs;
    return a.toolId.localeCompare(b.toolId);
  });
}

export type SaveToolStatsResult = { saved: boolean; toolsUpdated: number; reason?: string };

/** Toplu sayaçları Supabase'e tek RPC çağrısıyla yazar (atomik). */
export async function saveToolStatEvents(
  raw: unknown,
  options: { day?: string; now?: Date } = {},
): Promise<SaveToolStatsResult> {
  const counters = aggregateToolStatEvents(raw);
  if (counters.size === 0) return { saved: true, toolsUpdated: 0 };
  const day = options.day ?? (options.now ?? new Date()).toISOString().slice(0, 10);
  const entries = [...counters.entries()].map(([toolId, c]) => ({
    tool_id: toolId,
    runs: c.runs,
    reports: c.reports,
    next_steps: c.next_steps,
    trackers: c.trackers,
    helpful: c.helpful,
    not_helpful: c.not_helpful,
  }));
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Tek çağrı = tek işlem: paket ya tamamen yazılır ya hiç yazılmaz.
    // Böylece kısmi hata sonrası yeniden deneme sayaçları iki kez artırmaz.
    const { data, error } = await supabaseAdmin.rpc("bump_tool_usage_daily_batch", {
      _day: day,
      _entries: entries,
    });
    if (error) {
      console.warn("[tool-stats] RPC hatası:", error.message);
      return { saved: false, toolsUpdated: 0, reason: "rpc_error" };
    }
    return { saved: true, toolsUpdated: Number(data ?? entries.length) };
  } catch (error) {
    console.warn(
      "[tool-stats] kayıt yapılamadı:",
      error instanceof Error ? error.message : String(error),
    );
    return { saved: false, toolsUpdated: 0, reason: "not_configured" };
  }
}
