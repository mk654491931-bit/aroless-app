import { useMemo, useSyncExternalStore } from "react";
import { Activity, AlertTriangle, HelpCircle, ThumbsUp } from "lucide-react";
import { AI_TOOL_ENTRIES, ALL_TOOL_ENTRIES } from "@/lib/tools-catalog";
import {
  getToolFeedbackServerSnapshot,
  getToolFeedbackSnapshot,
  subscribeToolFeedback,
} from "@/lib/tool-feedback";
import {
  buildToolUsageReport,
  getToolEventsServerSnapshot,
  getToolEventsSnapshot,
  simplificationCandidates,
  subscribeToolEvents,
} from "@/lib/tool-metrics";
import {
  getToolRunsServerSnapshot,
  getToolRunsSnapshot,
  subscribeToolRuns,
} from "@/lib/tool-report";
import {
  getToolTrackersServerSnapshot,
  getToolTrackersSnapshot,
  subscribeToolTracking,
} from "@/lib/tool-tracking";

const LABELS = new Map<string, string>(
  ALL_TOOL_ENTRIES.map((entry) => [String(entry.id), entry.label]),
);

/**
 * ARAÇ KULLANIM VE DÖNÜŞÜM PANELİ — Faz 4.
 * Dashboard'da yerel çalışma, geri bildirim ve olay kayıtlarını tek tabloda
 * gösterir. Veri tarayıcıda kalır; sunucuya gönderilmez.
 */
export function ToolInsightsPanel() {
  const runs = useSyncExternalStore(
    subscribeToolRuns,
    getToolRunsSnapshot,
    getToolRunsServerSnapshot,
  );
  const feedback = useSyncExternalStore(
    subscribeToolFeedback,
    getToolFeedbackSnapshot,
    getToolFeedbackServerSnapshot,
  );
  const events = useSyncExternalStore(
    subscribeToolEvents,
    getToolEventsSnapshot,
    getToolEventsServerSnapshot,
  );
  const trackers = useSyncExternalStore(
    subscribeToolTracking,
    getToolTrackersSnapshot,
    getToolTrackersServerSnapshot,
  );

  const rows = useMemo(
    () =>
      buildToolUsageReport({
        runs,
        feedback,
        events,
        trackers,
        catalogToolIds: AI_TOOL_ENTRIES.map((entry) => String(entry.id)),
      }),
    [runs, feedback, events, trackers],
  );
  const used = useMemo(() => rows.filter((row) => row.runs > 0 || row.helpful + row.notHelpful > 0), [rows]);
  const candidates = useMemo(() => simplificationCandidates(rows), [rows]);
  const totalRuns = used.reduce((sum, row) => sum + row.runs, 0);
  const totalConversions = used.reduce(
    (sum, row) => sum + row.reports + row.nextSteps + row.trackers,
    0,
  );
  const up = feedback.filter((item) => item.rating === "up").length;
  const down = feedback.filter((item) => item.rating === "down").length;

  return (
    <section className="glass rounded-2xl p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 text-sm font-semibold">
          <Activity size={15} /> Araç kullanımı ve dönüşüm
        </span>
        <span className="text-[10px] text-muted-foreground">
          Bu tarayıcıda saklanır · {totalRuns} çalışma · {totalConversions} dönüşüm
          {up + down > 0 ? ` · ${up} işe yaradı / ${down} yaramadı` : ""}
        </span>
      </div>

      {used.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-muted-foreground">
          Henüz araç çalışması yok. Bir araç çalıştırınca kullanım, geri bildirim ve dönüşüm
          burada birikir.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[11px]">
            <thead className="text-[10px] uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-white/10">
                <th className="py-1.5 pr-2 font-medium">Araç</th>
                <th className="px-2 py-1.5 text-right font-medium">Çalışma</th>
                <th className="px-2 py-1.5 text-right font-medium">Güven</th>
                <th className="px-2 py-1.5 text-right font-medium">İşe yaradı</th>
                <th className="px-2 py-1.5 text-right font-medium">Rapor</th>
                <th className="px-2 py-1.5 text-right font-medium">Sonraki adım</th>
                <th className="px-2 py-1.5 text-right font-medium">Dönüşüm</th>
              </tr>
            </thead>
            <tbody>
              {used.map((row) => (
                <tr key={row.toolId} className="border-b border-white/5 last:border-0">
                  <td className="py-1.5 pr-2 font-medium">
                    {LABELS.get(row.toolId) ?? row.toolId}
                    {row.flag === "feedback-low" && (
                      <span className="ms-1.5 inline-flex items-center gap-0.5 rounded bg-[var(--warning)]/15 px-1 py-0.5 text-[9px] text-[var(--warning)]">
                        <AlertTriangle size={9} /> geri bildirim düşük
                      </span>
                    )}
                    {row.flag === "unused" && row.helpful + row.notHelpful > 0 && (
                      <span className="ms-1.5 rounded bg-white/10 px-1 py-0.5 text-[9px] text-muted-foreground">
                        kayıt silinmiş
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono">{row.runs}</td>
                  <td className="px-2 py-1.5 text-right font-mono">
                    {row.avgConfidence !== null ? `%${row.avgConfidence}` : "—"}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono">
                    {row.helpfulPct !== null ? (
                      <span
                        className={
                          row.helpfulPct >= 50 ? "text-[var(--profit)]" : "text-[var(--warning)]"
                        }
                      >
                        {row.helpfulPct}% ({row.helpful + row.notHelpful})
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono">{row.reports}</td>
                  <td className="px-2 py-1.5 text-right font-mono">{row.nextSteps}</td>
                  <td className="px-2 py-1.5 text-right font-mono">
                    {row.conversionPct !== null ? `${row.conversionPct}%` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {candidates.length > 0 && (
        <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            <HelpCircle size={11} /> Sadeleştirme adayları ({candidates.length})
            <span className="font-normal normal-case tracking-normal text-muted-foreground/70">
              Hiç kullanılmayan araçlar ya da yardım oranı %50 altı olanlar
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {candidates.slice(0, 10).map((row) => (
              <span
                key={row.toolId}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-muted-foreground"
              >
                {row.flag === "feedback-low" ? (
                  <ThumbsUp size={9} className="rotate-180 text-[var(--warning)]" />
                ) : (
                  <HelpCircle size={9} />
                )}
                {LABELS.get(row.toolId) ?? row.toolId}
                <span className="text-[9px] text-muted-foreground/70">
                  {row.flag === "feedback-low" ? `%${row.helpfulPct}` : "0 çalışma"}
                </span>
              </span>
            ))}
            {candidates.length > 10 && (
              <span className="text-[10px] text-muted-foreground/70">
                +{candidates.length - 10} araç daha
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
