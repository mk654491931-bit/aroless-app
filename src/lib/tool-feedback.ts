/**
 * ARAÇ GERİ BİLDİRİMİ — "işe yaradı / yaramadı" sinyali.
 *
 * NEDEN VAR: Hangi aracın gerçekten karar ürettiği, hangisinin boş tavsiye
 * verdiği ölçülmüyordu. Bu kayıt tarayıcıda saklanır; Dashboard'daki araç
 * kullanım paneli yardım oranını buradan okur. Sunucuya kişisel veri gitmez.
 */

export type ToolFeedbackRating = "up" | "down";

export type ToolFeedback = {
  id: string;
  toolId: string;
  runKey: string;
  rating: ToolFeedbackRating;
  note?: string;
  createdAt: string;
};

const STORAGE_KEY = "aroless:tool-feedback:v1";
const CHANGE_EVENT = "aroless:tool-feedback-changed";
const MAX_ITEMS = 200;
const EMPTY: readonly ToolFeedback[] = Object.freeze([]);
let memory: readonly ToolFeedback[] | null = null;

function storageAvailable(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

function normalize(raw: unknown): ToolFeedback | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const id = String(value.id ?? "").slice(0, 200);
  const toolId = String(value.toolId ?? "").slice(0, 80);
  const rating = value.rating === "up" || value.rating === "down" ? value.rating : null;
  if (!id || !toolId || !rating) return null;
  return {
    id,
    toolId,
    runKey: String(value.runKey ?? "current").slice(0, 120),
    rating,
    ...(typeof value.note === "string" && value.note.trim()
      ? { note: value.note.trim().slice(0, 400) }
      : {}),
    createdAt:
      typeof value.createdAt === "string" && !Number.isNaN(new Date(value.createdAt).getTime())
        ? value.createdAt
        : new Date().toISOString(),
  };
}

function read(): readonly ToolFeedback[] {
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
          .filter((item): item is ToolFeedback => item !== null)
          .slice(0, MAX_ITEMS)
      : EMPTY;
  } catch {
    memory = EMPTY;
  }
  return memory;
}

function publish(next: readonly ToolFeedback[]): void {
  memory = next.slice(0, MAX_ITEMS);
  if (!storageAvailable()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    /* kota / gizli mod: bellek içi devam */
  }
}

export function listToolFeedback(): readonly ToolFeedback[] {
  return read();
}

export function getToolFeedbackSnapshot(): readonly ToolFeedback[] {
  return read();
}

export function getToolFeedbackServerSnapshot(): readonly ToolFeedback[] {
  return EMPTY;
}

export function subscribeToolFeedback(listener: () => void): () => void {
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

/** Aynı araç + çalışma için önceki puanı değiştirir; yeni kayıt eklemez. */
export function submitToolFeedback(input: {
  toolId: string;
  runKey?: string;
  rating: ToolFeedbackRating;
  note?: string;
  now?: string;
}): ToolFeedback | null {
  const toolId = String(input.toolId ?? "").trim().slice(0, 80);
  const rating: ToolFeedbackRating | null =
    input.rating === "up" || input.rating === "down" ? input.rating : null;
  if (!toolId || !rating) return null;
  const runKey = String(input.runKey ?? "current").slice(0, 120);
  const id = `${toolId}:${runKey}`;
  const entry: ToolFeedback = {
    id,
    toolId,
    runKey,
    rating,
    ...(input.note?.trim() ? { note: input.note.trim().slice(0, 400) } : {}),
    createdAt: input.now ?? new Date().toISOString(),
  };
  const next = [entry, ...read().filter((item) => item.id !== id)];
  publish(next);
  return entry;
}

export function getToolFeedback(toolId: string, runKey = "current"): ToolFeedback | null {
  const id = `${toolId}:${runKey}`;
  return read().find((item) => item.id === id) ?? null;
}

export function removeToolFeedback(id: string): void {
  publish(read().filter((item) => item.id !== id));
}

export function clearToolFeedback(): void {
  publish(EMPTY);
}

export type FeedbackSummary = { up: number; down: number; total: number; helpfulPct: number | null };

/** Araç bazında yardım oranı özeti. */
export function feedbackSummaries(
  entries: readonly ToolFeedback[],
): Record<string, FeedbackSummary> {
  const map: Record<string, FeedbackSummary> = {};
  for (const entry of entries) {
    const row = map[entry.toolId] ?? { up: 0, down: 0, total: 0, helpfulPct: null };
    if (entry.rating === "up") row.up += 1;
    else row.down += 1;
    row.total += 1;
    map[entry.toolId] = row;
  }
  for (const row of Object.values(map)) {
    row.helpfulPct = row.total > 0 ? Math.round((row.up / row.total) * 100) : null;
  }
  return map;
}
