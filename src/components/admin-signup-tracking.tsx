import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RefreshCw, UserPlus } from "lucide-react";
import { getAdminSignupTracking } from "@/lib/admin.functions";

function fmtDay(day: string): string {
  const d = new Date(`${day}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return day;
  return d.toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });
}

function fmtDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });
}

/** ADMIN — KAYIT TAKİBİ PANELİ: son 14 günün gerçek kayıt sayısı ve 150 hedefi. */
export function AdminSignupTracking(): React.JSX.Element {
  const fn = useServerFn(getAdminSignupTracking);
  const q = useQuery({
    queryKey: ["admin-signup-tracking"],
    queryFn: () => fn(),
    refetchInterval: 60_000,
  });
  const p = q.data;
  const target = p?.target ?? 150;
  const todayPct = p ? Math.min(100, Math.round((p.todayCount / Math.max(1, target)) * 100)) : 0;
  const maxBar = Math.max(target, ...(p?.days ?? []).map((d) => d.count), 1);
  const isRefreshing = q.isFetching;

  return (
    <section id="admin-signups" className="glass rounded-2xl overflow-hidden scroll-mt-24">
      <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold flex items-center gap-2">
            <UserPlus size={16} className="text-brand" /> Kayıt takibi
          </h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Aroless'e gelen gerçek yeni hesaplar · son 14 gün · günlük hedef {target}. Sayılar
            veritabanından canlı okunur.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void q.refetch()}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10 disabled:opacity-60"
        >
          <RefreshCw size={13} className={isRefreshing ? "animate-spin" : ""} /> Yenile
        </button>
      </div>

      {q.isLoading && (
        <div className="py-10 text-center text-muted-foreground">
          <Loader2 className="inline animate-spin" />
        </div>
      )}
      {q.isError && (
        <div className="px-5 py-6 text-sm text-rose-300">
          Kayıt verisi okunamadı: {(q.error as Error).message}
        </div>
      )}

      {p && (
        <div className="space-y-5 p-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Box
              label="Bugün gelen kayıt"
              value={`${p.todayCount} / ${target}`}
              sub={
                p.gapToday > 0
                  ? `Hedefe ${p.gapToday} kayıt kaldı`
                  : "Günlük hedef doldu"
              }
              tone={p.gapToday === 0 ? "good" : "warn"}
            />
            <Box
              label="Son 7 gün ortalama"
              value={`${p.avg7} / gün`}
              sub={`Hedefin %${Math.round((p.avg7 / Math.max(1, target)) * 100)}'i`}
            />
            <Box
              label="Son 14 gün toplam"
              value={`${p.total14}`}
              sub={`Hedef ${target * 14} olsaydı`}
            />
            <Box
              label="Hedefi tutan gün"
              value={`${p.daysMet14} / 14`}
              sub={`Son kayıt: ${fmtDateTime(p.lastSignupAt)}`}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Bugünkü ilerleme</span>
              <span>%{todayPct}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/5">
              <div
                className={`h-full rounded-full ${
                  p.gapToday === 0
                    ? "bg-emerald-400"
                    : "bg-gradient-to-r from-brand to-brand-2"
                }`}
                style={{ width: `${Math.max(2, todayPct)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="mb-2 text-[11px] text-muted-foreground">
              Günlük kayıt (son 14 gün) · çizgi = hedef {target}
            </div>
            <div className="relative rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <div
                className="pointer-events-none absolute inset-x-3 border-t border-dashed border-brand/50"
                style={{ bottom: `calc(0.75rem + ${(target / maxBar) * 100}% * 0.82)` }}
              />
              <div className="flex h-40 items-end gap-1.5">
                {p.days.map((d) => {
                  const h = Math.max(2, Math.round((d.count / maxBar) * 100));
                  const isToday = d.day === p.today;
                  return (
                    <div key={d.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                      <span
                        className={`text-[10px] tabular-nums ${
                          d.count > 0 ? "text-foreground" : "text-muted-foreground"
                        }`}
                      >
                        {d.count}
                      </span>
                      <div className="flex h-28 w-full items-end">
                        <div
                          title={`${d.day}: ${d.count} kayıt`}
                          className={`w-full rounded-t ${
                            d.met
                              ? "bg-emerald-400"
                              : isToday
                                ? "bg-gradient-to-t from-brand to-brand-2"
                                : "bg-white/20"
                          }`}
                          style={{ height: `${h}%` }}
                        />
                      </div>
                      <span
                        className={`truncate text-[9px] ${
                          isToday ? "text-brand" : "text-muted-foreground"
                        }`}
                      >
                        {fmtDay(d.day)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground">
            Not: Bu sayı yalnızca gerçek yeni hesapları gösterir. Hedef bir takip hedefidir; 150
            kaydı kod tek başına garanti edemez. Trafik ve dönüşüm artırılınca sayı yükselir.
          </p>
        </div>
      )}
    </section>
  );
}

function Box({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "good" | "warn";
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div
        className={`mt-2 text-xl font-bold tabular-nums ${
          tone === "good" ? "text-emerald-300" : tone === "warn" ? "text-amber-200" : ""
        }`}
      >
        {value}
      </div>
      {sub && <div className="mt-1 text-[11px] text-muted-foreground">{sub}</div>}
    </div>
  );
}
