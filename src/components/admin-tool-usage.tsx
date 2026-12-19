import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Activity, RefreshCw } from "lucide-react";
import { getAdminToolUsage } from "@/lib/admin.functions";
import { ALL_TOOL_ENTRIES } from "@/lib/tools-catalog";

const LABELS = new Map<string, string>(
  ALL_TOOL_ENTRIES.map((entry) => [String(entry.id), entry.label]),
);

function pct(value: number | null): string {
  return value === null ? "—" : `%${value}`;
}

/**
 * Sunucudaki anonim günlük araç sayaçlarının son 30 gün özeti.
 * Yalnız admin görür; kişisel veri yoktur.
 */
export function AdminToolUsage() {
  const fn = useServerFn(getAdminToolUsage);
  const q = useQuery({
    queryKey: ["admin-tool-usage"],
    queryFn: () => fn(),
    refetchInterval: 60_000,
  });
  const rows = useMemo(() => q.data?.rows ?? [], [q.data]);

  return (
    <section id="admin-tool-usage" className="glass rounded-2xl overflow-hidden scroll-mt-24">
      <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold flex items-center gap-2">
            <Activity size={16} className="text-brand" /> Araç Kullanımı (sunucu)
          </h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Son 30 gün · tüm kullanıcıların anonim toplu sayaçları · kişisel veri yok
          </p>
        </div>
        <button
          type="button"
          onClick={() => void q.refetch()}
          disabled={q.isFetching}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10 disabled:opacity-60"
        >
          <RefreshCw size={13} className={q.isFetching ? "animate-spin" : ""} /> Yenile
        </button>
      </div>

      {q.isLoading ? (
        <p className="p-4 text-xs text-muted-foreground">Yükleniyor…</p>
      ) : q.isError ? (
        <p className="p-4 text-xs text-[var(--warning)]">İstatistikler okunamadı.</p>
      ) : !q.data?.available ? (
        <p className="p-4 text-xs text-muted-foreground">
          Sunucu istatistik tablosu henüz hazır değil. `20261219120000_tool_usage_daily.sql` ve
          `20261219130000_tool_usage_batch_rpc.sql` migration'larını uygulayın.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 border-b border-white/10 p-4 sm:grid-cols-4">
            <Summary label="Çalışma" value={String(q.data.totals.runs)} />
            <Summary label="İşe yaradı oranı" value={pct(q.data.totals.helpfulPct)} />
            <Summary label="Dönüşüm" value={pct(q.data.totals.conversionPct)} />
            <Summary label="Takip" value={String(q.data.totals.trackers)} />
          </div>
          {rows.length === 0 ? (
            <p className="p-4 text-xs text-muted-foreground">Son 30 günde kayıtlı kullanım yok.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-white/10 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-medium">Araç</th>
                    <th className="px-3 py-2 text-right font-medium">Çalışma</th>
                    <th className="px-3 py-2 text-right font-medium">Rapor</th>
                    <th className="px-3 py-2 text-right font-medium">Sonraki adım</th>
                    <th className="px-3 py-2 text-right font-medium">Takip</th>
                    <th className="px-3 py-2 text-right font-medium">İşe yaradı</th>
                    <th className="px-3 py-2 text-right font-medium">Dönüşüm</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.toolId} className="border-b border-white/5 last:border-0">
                      <td className="px-4 py-2 font-medium">
                        {LABELS.get(row.toolId) ?? row.toolId}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">{row.runs}</td>
                      <td className="px-3 py-2 text-right font-mono">{row.reports}</td>
                      <td className="px-3 py-2 text-right font-mono">{row.nextSteps}</td>
                      <td className="px-3 py-2 text-right font-mono">{row.trackers}</td>
                      <td className="px-3 py-2 text-right font-mono">{pct(row.helpfulPct)}</td>
                      <td className="px-3 py-2 text-right font-mono">{pct(row.conversionPct)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 text-lg font-bold">{value}</div>
    </div>
  );
}
