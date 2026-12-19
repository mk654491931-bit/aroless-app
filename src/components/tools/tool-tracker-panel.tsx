import { useState, useSyncExternalStore } from "react";
import { Bell, BellRing, Check, Trash2, X } from "lucide-react";
import {
  clearTrackerAlerts,
  getToolAlertsServerSnapshot,
  getToolAlertsSnapshot,
  getToolTrackersServerSnapshot,
  getToolTrackersSnapshot,
  markAlertRead,
  removeTracker,
  subscribeToolTracking,
} from "@/lib/tool-tracking";

/**
 * TAKİP VE UYARI PANELİ — modül ekranlarının üstünde görünür.
 * Kullanıcı bir aracın sonucunu takibe aldıysa ürün/skor listesini ve eşik
 * aşıldığında üretilen uyarıları gösterir. Veri tarayıcıda saklanır.
 */
export function ToolTrackerPanel() {
  const trackers = useSyncExternalStore(
    subscribeToolTracking,
    getToolTrackersSnapshot,
    getToolTrackersServerSnapshot,
  );
  const alerts = useSyncExternalStore(
    subscribeToolTracking,
    getToolAlertsSnapshot,
    getToolAlertsServerSnapshot,
  );
  const [showAll, setShowAll] = useState(false);
  const unread = alerts.filter((alert) => !alert.read);
  if (trackers.length === 0 && alerts.length === 0) return null;
  const visibleAlerts = showAll ? alerts : alerts.slice(0, 6);

  return (
    <section className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-active)]">
          <Bell size={12} /> Takip listesi
        </span>
        <span className="text-[10px] text-muted-foreground">
          {trackers.length} takip · {unread.length} yeni uyarı
        </span>
        {alerts.length > 0 && (
          <button
            type="button"
            onClick={() => clearTrackerAlerts()}
            className="ms-auto inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-white/10"
          >
            <X size={10} /> Uyarıları temizle
          </button>
        )}
      </div>

      {alerts.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {visibleAlerts.map((alert) => (
            <li
              key={alert.id}
              className={`flex items-start gap-2 rounded-lg border p-2 text-[11px] ${
                alert.read
                  ? "border-white/10 bg-white/[0.02] text-muted-foreground"
                  : "border-[var(--warning)]/25 bg-[var(--warning)]/10 text-[var(--warning)]"
              }`}
            >
              {alert.read ? (
                <Check size={12} className="mt-0.5 shrink-0 text-muted-foreground" />
              ) : (
                <BellRing size={12} className="mt-0.5 shrink-0" />
              )}
              <span className="min-w-0 flex-1">
                {alert.message}
                {alert.read && (
                  <span className="ms-1.5 text-[10px] text-muted-foreground/70">okundu</span>
                )}
              </span>
              {!alert.read && (
                <button
                  type="button"
                  onClick={() => markAlertRead(alert.id)}
                  aria-label="Uyarıyı okundu işaretle"
                  title="Okundu işaretle (uyarı listede kalır)"
                  className="rounded p-0.5 text-[var(--warning)]/80 hover:bg-white/10"
                >
                  <Check size={11} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {alerts.length > 6 && (
        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          className="mt-1.5 text-[10px] text-muted-foreground hover:text-foreground"
        >
          {showAll ? "Daha az göster" : `Tüm uyarıları göster (${alerts.length})`}
        </button>
      )}

      {trackers.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {trackers.map((tracker) => (
            <span
              key={tracker.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-muted-foreground"
              title={`${tracker.toolLabel} · eşik %${tracker.thresholdPct}`}
            >
              <span className="text-foreground/80">{tracker.product}</span>
              <span>· {tracker.toolLabel}</span>
              <span className="font-mono">
                {tracker.baselineValue}→{tracker.lastValue}
              </span>
              <button
                type="button"
                onClick={() => removeTracker(tracker.id)}
                aria-label="Takibi kaldır"
                className="rounded p-0.5 hover:bg-white/10 hover:text-red-300"
              >
                <Trash2 size={9} />
              </button>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
