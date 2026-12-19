/**
 * ARAÇ İSTATİSTİK KUYRUĞU — istemci tarafı toplu gönderim.
 *
 * NEDEN VAR: Her tıklamada ayrı istek atmak yerine olaylar tarayıcıda küçük
 * sayaçlara toplanır ve birkaç saniye içinde TEK istekle sunucuya yazılır.
 * Sunucu erişilemezse sayaçlar kaybolmaz; sonraki denemede yeniden gönderilir.
 *
 * GİZLİLİK: Kuyrukta yalnız araç kimliği, olay türü ve adet vardır. Ürün adı,
 * girdi, kullanıcı kimliği gönderilmez.
 */

export type ToolStatType =
  | "run"
  | "report_download"
  | "next_step_click"
  | "tracker_added"
  | "feedback_up"
  | "feedback_down";

type PendingMap = Record<string, Partial<Record<ToolStatType, number>>>;

const STORAGE_KEY = "aroless:tool-stats-queue:v1";
const MAX_ENTRIES = 40;
const MAX_PER_COUNT = 500;
const FLUSH_DELAY_MS = 2500;
const RETRY_DELAY_MS = 20000;
// Sunucu sınırları: istek başına en fazla 10 araç ve 25 olay satırı.
const MAX_TOOLS_PER_BATCH = 10;
const MAX_ROWS_PER_BATCH = 25;

let pendingMemory: PendingMap | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;

function storageAvailable(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

function readPending(): PendingMap {
  if (pendingMemory) return pendingMemory;
  if (!storageAvailable()) {
    pendingMemory = {};
    return pendingMemory;
  }
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    pendingMemory = parsed && typeof parsed === "object" ? (parsed as PendingMap) : {};
  } catch {
    pendingMemory = {};
  }
  return pendingMemory;
}

function writePending(next: PendingMap): void {
  pendingMemory = next;
  if (!storageAvailable()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* kota / gizli mod: bellek içi devam */
  }
}

function schedule(delay = FLUSH_DELAY_MS): void {
  if (typeof window === "undefined" || flushTimer !== null) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushToolStats().then((ok) => {
      if (!ok && Object.keys(readPending()).length > 0) schedule(RETRY_DELAY_MS);
    });
  }, delay);
}

/** Bir olayı kuyruğa ekler; gerçek gönderim kısa süre sonra toplu yapılır. */
export function queueToolStat(toolId: string, type: ToolStatType, count = 1): void {
  const tool = String(toolId ?? "").trim().slice(0, 80);
  const n = Math.max(1, Math.min(MAX_PER_COUNT, Math.trunc(count)));
  if (!tool) return;
  const pending = { ...readPending() };
  if (!pending[tool] && Object.keys(pending).length >= MAX_ENTRIES) return;
  const row = { ...(pending[tool] ?? {}) };
  row[type] = Math.min(MAX_PER_COUNT, (row[type] ?? 0) + n);
  pending[tool] = row;
  writePending(pending);
  schedule();
}

export function pendingToolStats(): PendingMap {
  return readPending();
}

export function clearPendingToolStats(): void {
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  writePending({});
}

type StatRow = { toolId: string; type: ToolStatType; count: number };

/** Sunucunun kabul sınırına uyan bir sonraki paketi seçer. */
function takeNextBatch(): StatRow[] {
  const pending = readPending();
  const tools = Object.keys(pending).slice(0, MAX_TOOLS_PER_BATCH);
  const events: StatRow[] = [];
  for (const toolId of tools) {
    const row = pending[toolId] ?? {};
    for (const [type, count] of Object.entries(row)) {
      if (events.length >= MAX_ROWS_PER_BATCH) return events;
      if (count && count > 0) events.push({ toolId, type: type as ToolStatType, count });
    }
  }
  return events;
}

/** Yalnız gönderilen satırları düşer; uçuş sırasında eklenen sayaçlar korunur. */
function subtractSent(events: readonly StatRow[]): void {
  const current = { ...readPending() };
  for (const event of events) {
    const row = { ...(current[event.toolId] ?? {}) };
    const left = (row[event.type] ?? 0) - event.count;
    if (left > 0) row[event.type] = left;
    else delete row[event.type];
    if (Object.keys(row).length > 0) current[event.toolId] = row;
    else delete current[event.toolId];
  }
  writePending(current);
}

/**
 * Kuyruktaki sayaçları parti parti gönderir. Bir parti başarısız olursa
 * durur; gönderilen partiler kuyruktan düşer, kalanlar sonra yeniden denenir.
 */
export async function flushToolStats(): Promise<boolean> {
  if (flushing || typeof fetch === "undefined") return false;
  flushing = true;
  try {
    for (let round = 0; round < 10; round += 1) {
      const events = takeNextBatch();
      if (events.length === 0) return true;
      const response = await fetch("/api/public/tool-stats", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ events }),
        keepalive: true,
      });
      if (!response.ok) return false;
      const data = (await response.json().catch(() => null)) as { saved?: boolean } | null;
      if (!data?.saved) return false;
      subtractSent(events);
      if (takeNextBatch().length === 0) return true;
    }
    // Tek turda bitmediyse kalanı kısa süre sonra gönder.
    schedule(300);
    return true;
  } catch {
    return false;
  } finally {
    flushing = false;
  }
}
