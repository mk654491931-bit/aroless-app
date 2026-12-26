import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Bell,
  Check,
  Copy,
  Crosshair,
  ExternalLink,
  Loader2,
  Mail,
  Play,
  RefreshCw,
  Target,
} from "lucide-react";
import {
  getAdminHunterPanel,
  runAdminHunterNow,
  type AdminHunterPanel,
  type AdminHunterProspect,
} from "@/lib/growth/hunter.functions";

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  new: { label: "Yeni", cls: "border-white/15 bg-white/5 text-muted-foreground" },
  ready: { label: "Yanıt bekliyor", cls: "border-amber-400/40 bg-amber-400/10 text-amber-200" },
  emailed: {
    label: "E-posta gitti",
    cls: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
  },
  followup_sent: {
    label: "Takip gitti",
    cls: "border-brand/40 bg-brand/10 text-brand",
  },
};

const SOURCE_LABEL: Record<string, string> = {
  reddit: "Reddit",
  mastodon: "Mastodon",
  hackernews: "Hacker News",
  bluesky: "Bluesky",
  web: "Web araması",
  youtube: "YouTube",
  gumroad: "Gumroad",
  etsyforum: "Etsy Forumu",
  shopifyforum: "Shopify Forumu",
  wixforum: "Wix Forumu",
  wooforum: "WooCommerce Forumu",
};

function fmt(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });
}

/** ADMIN — MÜŞTERİ AVCISI PANELİ: günlük hedef, adaylar, gönderimler ve bildirimler. */
export function AdminHunter(): React.JSX.Element {
  const qc = useQueryClient();
  const panelFn = useServerFn(getAdminHunterPanel);
  const runFn = useServerFn(runAdminHunterNow);
  const [filter, setFilter] = useState<"today" | "all">("today");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyDraft = async (x: AdminHunterProspect) => {
    const text = x.mailtoUrl ? `${x.draftSubject}\n\n${x.draftBody}` : x.draftBody;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(x.id);
      toast.success(x.mailtoUrl ? "E-posta taslağı kopyalandı." : "Mesaj taslağı kopyalandı.");
      setTimeout(() => setCopiedId((cur) => (cur === x.id ? null : cur)), 2000);
    } catch {
      toast.error("Kopyalanamadı; taslağı seçip elle kopyala.");
    }
  };

  const q = useQuery({
    queryKey: ["admin-hunter"],
    queryFn: () => panelFn(),
    refetchInterval: 60_000,
  });

  const runNow = useMutation({
    mutationFn: () => runFn(),
    onSuccess: (res) => {
      toast.success(
        `Avcı koştu: bugün ${res.dayCount}/${res.target} aday, ${res.newCount} yeni, ${res.emailed} e-posta.`,
      );
      void qc.invalidateQueries({ queryKey: ["admin-hunter"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const p = q.data;
  const target = p?.target ?? 150;
  const dailyMax = p?.dailyMax ?? 200;
  const count = p?.newCount ?? 0;
  const pct = Math.min(100, Math.round((count / Math.max(1, dailyMax)) * 100));
  const today = p?.day ?? new Date().toISOString().slice(0, 10);
  const prospects: AdminHunterProspect[] = (p?.prospects ?? []).filter((x) =>
    filter === "today" ? x.foundDay === today : true,
  );
  const unread = (p?.notifications ?? []).filter((n) => !n.read);

  return (
    <section id="admin-hunter" className="glass rounded-2xl overflow-hidden scroll-mt-24">
      <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold flex items-center gap-2">
            <Crosshair size={16} className="text-brand" /> Müşteri Avcısı
          </h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Gün boyu ve gece de çalışır (her saat başı): adayları bulur, puanlar, uygun adaylara ayrı
            gönderen adresiyle e-posta yazar. Günlük hedef en az {target}, günlük üst sınır {dailyMax}
            yeni adaydır.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void q.refetch()}
            disabled={q.isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw size={13} className={q.isFetching ? "animate-spin" : ""} /> Yenile
          </button>
          <button
            type="button"
            onClick={() => runNow.mutate()}
            disabled={runNow.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand to-brand-2 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            {runNow.isPending ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
            Şimdi tara
          </button>
        </div>
      </div>

      {q.isLoading && (
        <div className="py-10 text-center text-muted-foreground">
          <Loader2 className="inline animate-spin" />
        </div>
      )}
      {q.isError && <div className="px-5 py-6 text-xs text-rose-300">Panel verisi okunamadı.</div>}

      {p && (
        <>
          {/* GÜNLÜK HEDEF */}
          <div className="border-b border-white/10 px-5 py-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Target size={15} className="text-brand" /> Bugünün hedefi
              </div>
              <div className="text-sm tabular-nums">
                <b className="text-foreground">{count}</b>
                <span className="text-muted-foreground">
                  {" "}
                  / {target} hedef · üst sınır {dailyMax}
                </span>
                <span
                  className={`ml-2 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    p.targetReached
                      ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
                      : "border-amber-400/40 bg-amber-400/10 text-amber-200"
                  }`}
                >
                  {count >= dailyMax
                    ? "Üst sınır doldu"
                    : p.targetReached
                      ? "Hedef doldu · ek toplama sürüyor"
                      : `%${pct} · gün boyu sürüyor`}
                </span>
              </div>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand to-brand-2"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Bugün {p.scanned.toLocaleString("tr-TR")} paylaşım tarandı. Cron her saat başı koşar;
              hedef dolunca üst sınıra kadar ek aday toplamayı sürdürür (7/24). Günlük özet e-postası
              hedef dolmasa da günde bir kez gider.
            </p>
          </div>

          {/* BİLDİRİMLER */}
          {(p.notifications.length > 0 || unread.length > 0) && (
            <div className="border-b border-white/10 px-5 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Bell
                  size={13}
                  className={unread.length > 0 ? "text-brand" : "text-muted-foreground"}
                />
                <span className="font-medium">Admin bildirimleri</span>
                {unread.length > 0 && (
                  <span className="rounded-full border border-brand/40 bg-brand/15 px-2 py-0.5 text-[10px] font-semibold text-brand">
                    {unread.length} yeni
                  </span>
                )}
                <span className="text-muted-foreground">
                  En son: {p.notifications[0]?.title ?? unread[0]?.title ?? "—"}
                </span>
              </div>
              {unread[0] && (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {unread[0].body} · {fmt(unread[0].created_at)}
                </p>
              )}
            </div>
          )}

          {/* KPI */}
          <div className="grid gap-3 border-b border-white/10 p-4 sm:grid-cols-2 lg:grid-cols-5">
            <Kpi label="Bugün bulunan" value={count} sub={`Hedef ${target} · üst sınır ${dailyMax}`} />
            <Kpi
              label="Bugün gelen kayıt"
              value={p.signupsToday === null ? "—" : p.signupsToday}
              sub={`Hedef ${p.signupTarget}/gün · Aroless'e yeni hesap`}
            />
            <Kpi
              label="Bugün e-posta giden"
              value={p.emailedToday}
              sub={`Tavan ${p.dailyEmailLimit}/gün · ${p.outreachEnabled ? "otomatik açık" : "otomatik kapalı"}`}
            />
            <Kpi label="Yanıt bekleyen" value={p.readyToday} sub="Bugünkü adaylardan" />
            <Kpi
              label="Toplam aday"
              value={p.totalProspects}
              sub={`${p.followupsPending} takip bekliyor · ${p.optOuts} çıkış`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-white/10 bg-white/[0.02] px-5 py-2.5 text-[11px] text-muted-foreground">
            <span>
              Gönderen: <b className="text-foreground">{p.emailFrom}</b> (giriş/makbuzdan ayrı)
            </span>
            <span>
              Son koşu: <b className="text-foreground">{fmt(p.lastRun?.ranAt)}</b>
              {p.lastRun ? ` · ${p.lastRun.ok ? "tamam" : "notlu"}` : ""}
            </span>
            {p.lastRun?.note && <span className="text-amber-200">Not: {p.lastRun.note}</span>}
          </div>

          {/* ADAYLAR */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3">
            <div className="text-xs font-medium">
              Adaylar{" "}
              <span className="text-muted-foreground">
                ({prospects.length} gösteriliyor · son 120 kayıt)
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              {(["today", "all"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-lg border px-2.5 py-1 ${
                    filter === f
                      ? "border-brand/50 bg-brand/15 text-foreground"
                      : "border-white/10 bg-white/5 text-muted-foreground hover:bg-white/10"
                  }`}
                >
                  {f === "today" ? "Bugün" : "Tümü"}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wider text-muted-foreground bg-white/[0.02]">
                <tr>
                  <th className="px-5 py-3 text-left font-medium">Puan</th>
                  <th className="px-5 py-3 text-left font-medium">Paylaşım</th>
                  <th className="px-5 py-3 text-left font-medium">İletişim</th>
                  <th className="px-5 py-3 text-left font-medium">Durum</th>
                  <th className="px-5 py-3 text-left font-medium">Bulundu</th>
                  <th className="px-5 py-3 text-left font-medium">Taslak / İşlem</th>
                </tr>
              </thead>
              <tbody>
                {prospects.map((x) => {
                  const st = STATUS_LABEL[x.status] ?? STATUS_LABEL.new!;
                  return (
                    <tr key={x.id} className="border-t border-white/5 hover:bg-white/[0.02]">
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            x.score >= 70
                              ? "bg-emerald-400/15 text-emerald-200"
                              : "bg-white/10 text-foreground"
                          }`}
                        >
                          {x.score}
                        </span>
                      </td>
                      <td className="max-w-[360px] px-5 py-3">
                        <a
                          href={x.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="block truncate font-medium hover:underline"
                          title={x.title}
                        >
                          {x.title || "(başlıksız)"}
                        </a>
                        <div className="mt-0.5 truncate text-[10px] text-muted-foreground">
                          {SOURCE_LABEL[x.source] ?? x.source} · {x.community}
                          {x.author ? ` · @${x.author}` : ""}
                        </div>
                      </td>
                      <td className="max-w-[240px] px-5 py-3">
                        {x.contactEmail ? (
                          <a
                            href={x.mailtoUrl ?? `mailto:${x.contactEmail}`}
                            className="inline-flex items-center gap-1.5 text-xs text-brand hover:underline"
                            title={
                              x.mailtoUrl
                                ? "E-posta taslağını mail uygulamanda aç"
                                : x.contactEmail
                            }
                          >
                            <Mail size={12} /> <span className="truncate">{x.contactEmail}</span>
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground">bulunamadı</span>
                        )}
                        {x.contactSite && (
                          <a
                            href={x.contactSite}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="mt-1 block truncate text-[10px] text-muted-foreground hover:text-foreground hover:underline"
                            title={x.contactSite}
                          >
                            İletişim sayfası
                          </a>
                        )}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-xs text-muted-foreground">
                        {x.foundDay}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => void copyDraft(x)}
                            title={
                              x.mailtoUrl
                                ? `Konu: ${x.draftSubject}\n\n${x.draftBody}`
                                : x.draftBody
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-brand/40 bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand hover:bg-brand/20"
                          >
                            {copiedId === x.id ? <Check size={12} /> : <Copy size={12} />}
                            {copiedId === x.id ? "Kopyalandı" : "Taslağı kopyala"}
                          </button>
                          {x.mailtoUrl && (
                            <a
                              href={x.mailtoUrl}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-muted-foreground hover:bg-white/10 hover:text-foreground"
                              title="E-posta taslağını mail uygulamanda aç"
                            >
                              <Mail size={12} /> E-posta aç
                            </a>
                          )}
                          <a
                            href={x.contactLink}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-muted-foreground hover:bg-white/10 hover:text-foreground"
                            title={x.contactLink}
                          >
                            {x.contactSite ? "Siteyi aç" : "Paylaşımı aç"}
                            <ExternalLink size={12} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {prospects.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                      {filter === "today"
                        ? "Bugün henüz aday bulunmadı. Avcı gün içinde tekrar koşacak."
                        : "Henüz aday kaydı yok."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function Kpi({ label, value, sub }: { label: string; value: number | string; sub: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums">
        {typeof value === "number" ? value.toLocaleString("tr-TR") : value}
      </div>
      <div className="mt-0.5 text-[11px] text-muted-foreground">{sub}</div>
    </div>
  );
}

export type { AdminHunterPanel };
