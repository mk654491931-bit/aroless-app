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
  writePending({});
}

/** Kuyruktaki sayaçları tek istekte sunucuya gönderir. Başarıda düşer. */
export async function flushToolStats(): Promise<boolean> {
  if (flushing || typeof fetch === "undefined") return false;
  const snapshot = readPending();
  const tools = Object.keys(snapshot);
  if (tools.length === 0) return true;
  const events: { toolId: string; type: ToolStatType; count: number }[] = [];
  for (const toolId of tools) {
    for (const [type, count] of Object.entries(snapshot[toolId] ?? {})) {
      if (count && count > 0) events.push({ toolId, type: type as ToolStatType, count });
    }
  }
  if (events.length === 0) return true;

  flushing = true;
  try {
    const response = await fetch("/api/public/tool-stats", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ events }),
      keepalive: true,
    });
    if (!response.ok) return false;
    const data = (await response.json().catch(() => null)) as { saved?: boolean } | null;
    if (!data?.saved) return false;
    // Uçuş sırasında eklenen sayaçları koru: yalnız gönderilen kadarını düş.
    const current = { ...readPending() };
    for (const toolId of tools) {
      const row = { ...(current[toolId] ?? {}) };
      for (const [type, count] of Object.entries(snapshot[toolId] ?? {})) {
        const key = type as ToolStatType;
        const left = (row[key] ?? 0) - (count ?? 0);
        if (left > 0) row[key] = left;
        else delete row[key];
      }
      if (Object.keys(row).length > 0) current[toolId] = row;
      else delete current[toolId];
    }
    writePending(current);
    return true;
  } catch {
    return false;
  } finally {
    flushing = false;
  }
}
