/**
 * ARAÇ KULLANIM VE DÖNÜŞÜM ÖLÇÜMÜ — Faz 4.
 *
 * NEDEN VAR: Hangi araçların gerçekten kullanıldığı, çıktının rapora veya
 * sonraki araca dönüştüğü ölçülmüyordu. Bu olay kaydı tarayıcıda tutulur:
 *   run → araç çalıştı,
 *   report_download → sonuç rapora dönüştü,
 *   next_step_click → kullanıcı sonraki araca geçti,
 *   tracker_added → çıktı takip listesine alındı.
 * Dashboard paneli bu kayıtları çalışma defteri ve geri bildirimlerle birleştirir.
 */

export type ToolEventType = "run" | "report_download" | "next_step_click" | "tracker_added";

export type ToolEvent = {
  id: string;
  toolId: string;
  type: ToolEventType;
  at: string;
  target?: string;
};

const STORAGE_KEY = "aroless:tool-events:v1";
const CHANGE_EVENT = "aroless:tool-events-changed";
const MAX_EVENTS = 500;
const EMPTY: readonly ToolEvent[] = Object.freeze([]);
let memory: readonly ToolEvent[] | null = null;

function storageAvailable(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

function normalize(raw: unknown): ToolEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const id = String(value.id ?? "").slice(0, 200);
  const toolId = String(value.toolId ?? "").slice(0, 80);
  const type = value.type;
  if (
    !id ||
    !toolId ||
    (type !== "run" &&
      type !== "report_download" &&
      type !== "next_step_click" &&
      type !== "tracker_added")
  )
    return null;
  return {
    id,
    toolId,
    type,
    at: typeof value.at === "string" ? value.at : new Date().toISOString(),
    ...(typeof value.target === "string" && value.target.trim()
      ? { target: value.target.trim().slice(0, 120) }
      : {}),
  };
}

function read(): readonly ToolEvent[] {
  if (memory) return memory;
  if (!storageAvailable()) {
    memory = EMPTY;
    return memory;
  }
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    memory = Array.isArray(parsed)
      ? parsed
          .map(normalize)
          .filter((item): item is ToolEvent => item !== null)
          .slice(0, MAX_EVENTS)
      : EMPTY;
  } catch {
    memory = EMPTY;
  }
  return memory;
}

function publish(next: readonly ToolEvent[]): void {
  memory = next.slice(0, MAX_EVENTS);
  if (!storageAvailable()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    /* kota / gizli mod */
  }
}

export function listToolEvents(): readonly ToolEvent[] {
  return read();
}

export function getToolEventsSnapshot(): readonly ToolEvent[] {
  return read();
}

export function getToolEventsServerSnapshot(): readonly ToolEvent[] {
  return EMPTY;
}

export function subscribeToolEvents(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    memory = null;
    listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function recordToolEvent(
  toolId: string,
  type: ToolEventType,
  options: { target?: string; now?: string; idSuffix?: string } = {},
): ToolEvent | null {
  const tool = String(toolId ?? "").trim().slice(0, 80);
  if (!tool) return null;
  const at = options.now ?? new Date().toISOString();
  const id = `${tool}:${type}:${at}${options.idSuffix ? `:${options.idSuffix}` : ""}`;
  const event: ToolEvent = {
    id,
    toolId: tool,
    type,
    at,
    ...(options.target?.trim() ? { target: options.target.trim().slice(0, 120) } : {}),
  };
  publish([event, ...read().filter((item) => item.id !== id)]);
  return event;
}

export function clearToolEvents(): void {
  publish(EMPTY);
}

export type ToolUsageRow = {
  toolId: string;
  runs: number;
  reports: number;
  nextSteps: number;
  trackers: number;
  helpful: number;
  notHelpful: number;
  helpfulPct: number | null;
  avgConfidence: number | null;
  /** Sonuç rapora veya sonraki araca dönüşme oranı (%). */
  conversionPct: number | null;
  flag: "ok" | "feedback-low" | "unused";
};

export type UsageRun = {
  toolId: string;
  result?: { confidence?: number };
};

export type UsageFeedback = { toolId: string; rating: "up" | "down" };
export type UsageTracker = { toolId: string; count?: number };

/**
 * Çalışma defteri + geri bildirim + olaylardan araç başına kullanım tablosu
 * üretir. `catalogToolIds` verilirse hiç çalıştırılmamış araçlar da "unused"
 * olarak listelenir (sadeleştirme adayı).
 */
export function buildToolUsageReport(input: {
  runs: readonly UsageRun[];
  feedback: readonly UsageFeedback[];
  events: readonly ToolEvent[];
  trackers?: readonly UsageTracker[];
  catalogToolIds?: readonly string[];
}): ToolUsageRow[] {
  const rows = new Map<string, ToolUsageRow>();
  const ensure = (toolId: string): ToolUsageRow => {
    let row = rows.get(toolId);
    if (!row) {
      row = {
        toolId,
        runs: 0,
        reports: 0,
        nextSteps: 0,
        trackers: 0,
        helpful: 0,
        notHelpful: 0,
        helpfulPct: null,
        avgConfidence: null,
        conversionPct: null,
        flag: "ok",
      };
      rows.set(toolId, row);
    }
    return row;
  };

  const confidenceSums = new Map<string, { sum: number; count: number }>();
  for (const run of input.runs) {
    const row = ensure(run.toolId);
    row.runs += 1;
    const conf = Number(run.result?.confidence);
    if (Number.isFinite(conf) && conf > 0) {
      const acc = confidenceSums.get(run.toolId) ?? { sum: 0, count: 0 };
      acc.sum += conf;
      acc.count += 1;
      confidenceSums.set(run.toolId, acc);
    }
  }
  for (const item of input.feedback) {
    const row = ensure(item.toolId);
    if (item.rating === "up") row.helpful += 1;
    else row.notHelpful += 1;
  }

  // Çalışma olayı, çalışma defterindeki kaydın kopyasıdır: ikisi birden
  // sayılmaz. Defterde kaydı olan araçta olay yok sayılır; defter boşsa
  // (ör. tek kayıt silinmişse) benzersiz olay kimlikleri sayılır.
  const loggedTools = new Set(input.runs.map((run) => run.toolId));
  const runEventIds = new Map<string, Set<string>>();
  const trackerEventCounts = new Map<string, number>();
  for (const event of input.events) {
    const row = ensure(event.toolId);
    if (event.type === "run") {
      if (loggedTools.has(event.toolId)) continue;
      const ids = runEventIds.get(event.toolId) ?? new Set<string>();
      ids.add(event.id);
      runEventIds.set(event.toolId, ids);
    } else if (event.type === "report_download") row.reports += 1;
    else if (event.type === "next_step_click") row.nextSteps += 1;
    else if (event.type === "tracker_added") {
      trackerEventCounts.set(event.toolId, (trackerEventCounts.get(event.toolId) ?? 0) + 1);
    }
  }
  for (const [toolId, ids] of runEventIds) {
    ensure(toolId).runs = Math.max(ensure(toolId).runs, ids.size);
  }

  // Takibe alma hem olay hem takip listesi olarak gelir; ikisi toplanmaz,
  // aynı olgunun iki kaynağından büyüğü alınır.
  const trackerListCounts = new Map<string, number>();
  for (const tracker of input.trackers ?? []) {
    trackerListCounts.set(tracker.toolId, (trackerListCounts.get(tracker.toolId) ?? 0) + (tracker.count ?? 1));
  }
  const trackerToolIds = new Set([...trackerEventCounts.keys(), ...trackerListCounts.keys()]);
  for (const toolId of trackerToolIds) {
    const row = ensure(toolId);
    row.trackers = Math.max(trackerEventCounts.get(toolId) ?? 0, trackerListCounts.get(toolId) ?? 0);
  }

  for (const toolId of input.catalogToolIds ?? []) ensure(toolId);

  for (const [toolId, row] of rows) {
    const totalFeedback = row.helpful + row.notHelpful;
    row.helpfulPct = totalFeedback > 0 ? Math.round((row.helpful / totalFeedback) * 100) : null;
    const conf = confidenceSums.get(toolId);
    row.avgConfidence = conf && conf.count > 0 ? Math.round(conf.sum / conf.count) : null;
    const conversions = row.reports + row.nextSteps + row.trackers;
    row.conversionPct = row.runs > 0 ? Math.min(100, Math.round((conversions / row.runs) * 100)) : null;
    if (row.runs === 0) row.flag = "unused";
    else if (row.helpfulPct !== null && row.helpfulPct < 50) row.flag = "feedback-low";
  }

  return [...rows.values()].sort((a, b) => {
    if (a.runs !== b.runs) return b.runs - a.runs;
    return a.toolId.localeCompare(b.toolId);
  });
}

/** Sadeleştirme adayları: hiç kullanılmayan veya geri bildirimi düşük araçlar. */
export function simplificationCandidates(rows: readonly ToolUsageRow[]): ToolUsageRow[] {
  return rows.filter((row) => row.flag !== "ok");
}
