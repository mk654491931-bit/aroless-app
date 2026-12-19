/**
 * ARAÇ TAKİBİ VE UYARILAR — bir ürün + araç çifti için skor/güven değişimini izle.
 *
 * NEDEN VAR: Kullanıcı bir ürünü bir kez analiz edip bırakıyordu; fiyat, skor
 * veya güven değişince haberi olmuyordu. Takip listesi tarayıcıda saklanır;
 * aynı araç aynı ürün için yeniden çalıştığında değişim eşiği aşarsa uyarı
 * üretilir. Sunucuya kişisel veri gönderilmez.
 */

export type TrackerMetric = "score" | "confidence";
export type TrackerDirection = "up" | "down" | "both";

export type ToolTracker = {
  id: string;
  toolId: string;
  toolLabel: string;
  product: string;
  metric: TrackerMetric;
  baselineValue: number;
  lastValue: number;
  thresholdPct: number;
  direction: TrackerDirection;
  createdAt: string;
  updatedAt: string;
};

export type TrackerAlert = {
  id: string;
  trackerId: string;
  toolId: string;
  toolLabel: string;
  product: string;
  message: string;
  from: number;
  to: number;
  changePct: number;
  createdAt: string;
  read: boolean;
};

export type TrackerRunInput = {
  toolId: string;
  toolLabel?: string;
  product?: string;
  result: { score?: number; confidence?: number };
};

const TRACKERS_KEY = "aroless:tool-trackers:v1";
const ALERTS_KEY = "aroless:tool-alerts:v1";
const CHANGE_EVENT = "aroless:tool-tracking-changed";
const MAX_TRACKERS = 40;
const MAX_ALERTS = 30;

const EMPTY_TRACKERS: readonly ToolTracker[] = Object.freeze([]);
const EMPTY_ALERTS: readonly TrackerAlert[] = Object.freeze([]);
let trackersMemory: readonly ToolTracker[] | null = null;
let alertsMemory: readonly TrackerAlert[] | null = null;

function storageAvailable(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

function clampPct(value: unknown, fallback = 10): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(100, Math.round(n)));
}

function normProduct(value: unknown): string {
  return String(value ?? "")
    .trim()
    .slice(0, 120);
}

function trackerKey(toolId: string, product: string): string {
  return `${toolId}::${product.toLocaleLowerCase("tr-TR")}`;
}

function normalizeTracker(raw: unknown): ToolTracker | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const id = String(value.id ?? "").slice(0, 200);
  const toolId = String(value.toolId ?? "").slice(0, 80);
  const product = normProduct(value.product);
  const metric: TrackerMetric = value.metric === "confidence" ? "confidence" : "score";
  const baseline = Number(value.baselineValue);
  const last = Number(value.lastValue);
  if (!id || !toolId || !product || !Number.isFinite(baseline) || !Number.isFinite(last)) return null;
  const direction: TrackerDirection =
    value.direction === "up" || value.direction === "down" ? value.direction : "both";
  return {
    id,
    toolId,
    toolLabel: String(value.toolLabel ?? toolId).slice(0, 120),
    product,
    metric,
    baselineValue: Math.max(0, Math.min(100, baseline)),
    lastValue: Math.max(0, Math.min(100, last)),
    thresholdPct: clampPct(value.thresholdPct),
    direction,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : new Date().toISOString(),
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : new Date().toISOString(),
  };
}

function normalizeAlert(raw: unknown): TrackerAlert | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const id = String(value.id ?? "").slice(0, 200);
  const trackerId = String(value.trackerId ?? "").slice(0, 200);
  const message = String(value.message ?? "").slice(0, 400);
  if (!id || !trackerId || !message) return null;
  return {
    id,
    trackerId,
    toolId: String(value.toolId ?? "").slice(0, 80),
    toolLabel: String(value.toolLabel ?? "").slice(0, 120),
    product: normProduct(value.product),
    message,
    from: Number(value.from) || 0,
    to: Number(value.to) || 0,
    changePct: Number(value.changePct) || 0,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : new Date().toISOString(),
    read: Boolean(value.read),
  };
}

function readTrackers(): readonly ToolTracker[] {
  if (trackersMemory) return trackersMemory;
  if (!storageAvailable()) {
    trackersMemory = EMPTY_TRACKERS;
    return trackersMemory;
  }
  try {
    const parsed = JSON.parse(window.localStorage.getItem(TRACKERS_KEY) ?? "[]");
    trackersMemory = Array.isArray(parsed)
      ? parsed
          .map(normalizeTracker)
          .filter((item): item is ToolTracker => item !== null)
          .slice(0, MAX_TRACKERS)
      : EMPTY_TRACKERS;
  } catch {
    trackersMemory = EMPTY_TRACKERS;
  }
  return trackersMemory;
}

function readAlerts(): readonly TrackerAlert[] {
  if (alertsMemory) return alertsMemory;
  if (!storageAvailable()) {
    alertsMemory = EMPTY_ALERTS;
    return alertsMemory;
  }
  try {
    const parsed = JSON.parse(window.localStorage.getItem(ALERTS_KEY) ?? "[]");
    alertsMemory = Array.isArray(parsed)
      ? parsed
          .map(normalizeAlert)
          .filter((item): item is TrackerAlert => item !== null)
          .slice(0, MAX_ALERTS)
      : EMPTY_ALERTS;
  } catch {
    alertsMemory = EMPTY_ALERTS;
  }
  return alertsMemory;
}

function publish(): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.setItem(TRACKERS_KEY, JSON.stringify(readTrackers()));
    window.localStorage.setItem(ALERTS_KEY, JSON.stringify(readAlerts()));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    /* kota / gizli mod: bellek içi devam */
  }
}

function setTrackers(next: readonly ToolTracker[]): void {
  trackersMemory = next.slice(0, MAX_TRACKERS);
  publish();
}

function setAlerts(next: readonly TrackerAlert[]): void {
  alertsMemory = next.slice(0, MAX_ALERTS);
  publish();
}

export function listTrackers(): readonly ToolTracker[] {
  return readTrackers();
}

export function listAlerts(): readonly TrackerAlert[] {
  return readAlerts();
}

export function getToolTrackersSnapshot(): readonly ToolTracker[] {
  return readTrackers();
}

export function getToolAlertsSnapshot(): readonly TrackerAlert[] {
  return readAlerts();
}

export function getToolTrackersServerSnapshot(): readonly ToolTracker[] {
  return EMPTY_TRACKERS;
}

export function getToolAlertsServerSnapshot(): readonly TrackerAlert[] {
  return EMPTY_ALERTS;
}

export function subscribeToolTracking(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key !== TRACKERS_KEY && event.key !== ALERTS_KEY) return;
    trackersMemory = null;
    alertsMemory = null;
    listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function addTracker(input: {
  toolId: string;
  toolLabel: string;
  product: string;
  metric?: TrackerMetric;
  value: number;
  thresholdPct?: number;
  direction?: TrackerDirection;
  now?: string;
}): ToolTracker | null {
  const toolId = String(input.toolId ?? "").slice(0, 80);
  const product = normProduct(input.product);
  const value = Number(input.value);
  if (!toolId || !product || !Number.isFinite(value) || value <= 0) return null;
  const now = input.now ?? new Date().toISOString();
  const id = trackerKey(toolId, product);
  const tracker: ToolTracker = {
    id,
    toolId,
    toolLabel: String(input.toolLabel ?? toolId).slice(0, 120),
    product,
    metric: input.metric === "confidence" ? "confidence" : "score",
    baselineValue: Math.max(0, Math.min(100, Math.round(value))),
    lastValue: Math.max(0, Math.min(100, Math.round(value))),
    thresholdPct: clampPct(input.thresholdPct),
    direction:
      input.direction === "up" || input.direction === "down" ? input.direction : "both",
    createdAt: now,
    updatedAt: now,
  };
  const next = [tracker, ...readTrackers().filter((item) => item.id !== id)];
  setTrackers(next);
  return tracker;
}

export function removeTracker(id: string): void {
  setTrackers(readTrackers().filter((item) => item.id !== id));
}

export function clearTrackerAlerts(trackerId?: string): void {
  setAlerts(
    trackerId ? readAlerts().filter((alert) => alert.trackerId !== trackerId) : EMPTY_ALERTS,
  );
}

export function markAlertRead(id: string): void {
  setAlerts(readAlerts().map((alert) => (alert.id === id ? { ...alert, read: true } : alert)));
}

/** Test ve sıfırlama için tüm takip verisini temizler. */
export function clearToolTracking(): void {
  trackersMemory = EMPTY_TRACKERS;
  alertsMemory = EMPTY_ALERTS;
  publish();
}

/**
 * Bir araç çalışmasını takip listesine işler. Eşiği aşan her takip için uyarı
 * üretir ve `lastValue` alanını günceller.
 */
export function recordToolRun(run: TrackerRunInput, now?: string): TrackerAlert[] {
  const trackers = readTrackers();
  if (!trackers.length) return [];
  const product = normProduct(run.product);
  if (!product) return [];
  const productKey = product.toLocaleLowerCase("tr-TR");
  const createdAt = now ?? new Date().toISOString();
  const fired: TrackerAlert[] = [];
  const updated: ToolTracker[] = [];

  for (const tracker of trackers) {
    const matches =
      tracker.toolId === run.toolId &&
      tracker.product.toLocaleLowerCase("tr-TR") === productKey;
    if (!matches) {
      updated.push(tracker);
      continue;
    }
    const rawValue =
      tracker.metric === "confidence" ? run.result.confidence : run.result.score;
    const value = Number(rawValue);
    if (!Number.isFinite(value) || value <= 0) {
      updated.push(tracker);
      continue;
    }
    const nextValue = Math.max(0, Math.min(100, Math.round(value)));
    const delta = nextValue - tracker.lastValue;
    const changePct =
      tracker.lastValue > 0 ? Math.round((delta / tracker.lastValue) * 1000) / 10 : 0;
    const directionOk =
      tracker.direction === "both" ||
      (tracker.direction === "up" && delta > 0) ||
      (tracker.direction === "down" && delta < 0);
    if (delta !== 0 && Math.abs(changePct) >= tracker.thresholdPct && directionOk) {
      const arrow = delta > 0 ? "↑" : "↓";
      const metricLabel = tracker.metric === "score" ? "Skor" : "Güven";
      fired.push({
        id: `${tracker.id}:${createdAt}`,
        trackerId: tracker.id,
        toolId: tracker.toolId,
        toolLabel: tracker.toolLabel,
        product: tracker.product,
        message: `${tracker.product} · ${tracker.toolLabel}: ${metricLabel} ${tracker.lastValue} → ${nextValue} ${arrow} (%${Math.abs(changePct)})`,
        from: tracker.lastValue,
        to: nextValue,
        changePct,
        createdAt,
        read: false,
      });
    }
    updated.push({ ...tracker, lastValue: nextValue, updatedAt: createdAt });
  }

  if (fired.length) {
    trackersMemory = updated;
    const alerts = [...fired, ...readAlerts()].slice(0, MAX_ALERTS);
    alertsMemory = alerts;
    publish();
  } else if (updated.some((item, i) => item.lastValue !== trackers[i]?.lastValue)) {
    trackersMemory = updated;
    publish();
  }
  return fired;
}
