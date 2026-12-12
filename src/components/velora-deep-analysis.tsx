import { useEffect, useRef, useState, type JSX } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Activity, AlertTriangle, Layers, Loader2, Radar, Sparkles, Users } from "lucide-react";
import { runAgentPipeline } from "@/lib/velora-agents.functions";
import { apiGet, apiPost } from "@/lib/api-client";
import {
  SELLABILITY_BAND_LABELS,
  type Sellability,
  type SellabilityBand,
} from "@/lib/velora-sellability";
import {
  aiPoolNotice,
  noteLabel,
  veloraPollInterval,
  veloraStatusLabel,
  verificationChip,
  alignmentChip,
  trackRecordLabel,
  marketReachLabel,
  type OrchestratedDispatch,
  type RunStatusPayload,
} from "@/lib/velora-run-view";

/**
 * VELORA 14 AJAN DERİN ANALİZİ — ürün bulucunun içinden çağrılan ikinci görüş.
 *
 * Neden ayrı bir panel: ürün bulucu hattı AI Konsey karnesini süre bütçesine
 * sığdırmaya çalışır ve sığmadığında bazı ajanları atlar. Bu panel Velora
 * hattını (retriever + 14 üyenin TAMAMI: kısıtlı şemalı sıralı zincir) ayrıca
 * koşturur; hat trend radarı kazımalarını ve canlı piyasa kanıtını bulucuyla
 * ORTAK kullanır.
 *
 * ORTAK EN İYİ 3: tek bir `runId` altında İKİ BAĞIMSIZ sıralama kurulur —
 * analiz hattı (ürünün kendi kanıtı) ve 14 ajanın ürün başına puanları. Panel
 * yalnızca bu iki sıralamanın GERÇEK kesişimini gösterir; kesişim 3'ten azsa
 * eksik sıra doldurulmaz, kaç ortak ürün bulunduğu dürüstçe yazılır.
 *
 * Dürüstlük kuralları:
 *  - Skorlar yalnızca hat GERÇEKTEN koştuktan sonra gösterilir.
 *  - POST yalnızca ilk adımı tetikler; nihai karne `runId` ile YOKLANIR.
 *  - Kaç ajanın koştuğu, kaç trendin kazındığı ve neyin doğrulanamadığı yazılır.
 */
export function VeloraDeepAnalysis({
  niche,
  country,
  platforms,
  disabled = false,
}: {
  niche: string;
  country: string;
  platforms: string[];
  disabled?: boolean;
}): JSX.Element {
  const runFn = useServerFn(runAgentPipeline);
  const [runId, setRunId] = useState<string | null>(null);

  const run = useMutation({
    mutationFn: () =>
      runFn({
        data: {
          userQuery: niche.trim(),
          country,
          platform: platforms[0] ?? "global",
          language: "tr",
        },
      }),
    onError: (err: Error) => toast.error(err.message || "Velora analizi tamamlanamadı."),
  });

  // ORKESTRE KOŞU: 14 ajan 4 fazda; ajan fazı 60 sn tavanlı, QStash yalnız
  // Faz 0→1 devrini yapar. Yanıt ilk adımdır; karne durum ucundan gelir.
  const orchestrate = useMutation({
    mutationFn: () =>
      apiPost<OrchestratedDispatch>("/api/public/agent", {
        orchestrated: true,
        userQuery: niche.trim(),
        country,
        platform: platforms[0] ?? "global",
        language: "tr",
      }),
    onSuccess: (data) => {
      setRunId(data.runId ?? null);
      if (data.cached) {
        toast.info(
          "Bu niş 24 saat içinde çalıştırıldı — önceki karne gösteriliyor, jeton harcanmadı.",
        );
      }
    },
    onError: (err: Error) => toast.error(err.message || "Orkestre koşu tamamlanamadı."),
  });

  // KOŞU YOKLAMASI: nihai karne hazır olana kadar 2 sn'de bir `runId` sorgulanır.
  const status = useQuery({
    queryKey: ["velora-run", runId],
    queryFn: () =>
      apiGet<RunStatusPayload>(`/api/public/agent?runId=${encodeURIComponent(runId ?? "")}`),
    enabled: Boolean(runId),
    // Karne gelene kadar yokla, hazır/bayat olunca DUR (sonsuz yoklama yok).
    refetchInterval: (query) =>
      veloraPollInterval(query.state.data as RunStatusPayload | undefined),
  });

  // NİŞ DEĞİŞTİĞİNDE ESKİ KARNE GÖSTERİLMEZ. Önceden `runId` yalnızca
  // butona tıklanınca doluyordu; panel açıldığında boş kalıyor ve kullanıcı
  // "değişiklikler canlıda yok" izlenimiyle eski veriyi görüyordu.
  const nicheKey = `${country}|${platforms[0] ?? "global"}|${niche.trim().toLowerCase()}`;
  const lastNicheKey = useRef<string | null>(null);
  useEffect(() => {
    // Aynı niş için tekrar tetikleme: her render'da yeni koşu başlatmaz.
    if (lastNicheKey.current === nicheKey) return;
    lastNicheKey.current = nicheKey;
    setRunId(null);
    if (disabled) return;
    // YAZMA SÜRECİNDE TETİKLEME: kullanıcı nişi harf harf yazıyor ve her
    // tuşta bir koşu başlatmak jeton kapısını (6/dk) delip geçerdi. Metin
    // 1.2 saniye dinlenince ve anlamlı bir uzunluğa gelince tek koşu atılır.
    const trimmed = niche.trim();
    if (trimmed.length < 3) return;
    const timer = setTimeout(() => {
      if (!orchestrate.isPending) orchestrate.mutate();
    }, 1_200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nicheKey, disabled]);

  const ready = niche.trim().length >= 2;
  const result = run.data;
  const dossier = status.data?.dossier ?? null;
  const payload = status.data;
  const finished = payload ? veloraPollInterval(payload) === false : false;
  const statusLabel = veloraStatusLabel(payload, orchestrate.isPending);
  // Havuz uyarısı: "anahtar yok" ile "anahtar var ama beklemede" AYRI yazılır.
  const poolNotice = aiPoolNotice(payload?.aiPool);

  return (
    <section className="glass rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="glow flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[oklch(0.62_0.17_255)] to-[oklch(0.52_0.15_262)]">
          <Sparkles size={18} className="text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold">Velora 14 ajan derin analizi</div>
          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
            Niş yazılınca <strong>otomatik</strong> başlar. Faz 0 önce ücretsiz kaynaklardan kazıma
            yapar; bu kanıt iki hattın <strong>ortak</strong> verisidir. Ardından 14 ajanın tamamı
            taranan ürünleri <strong>ürün başına</strong> puanlar ve sonuç 14 ajan ortalamasıdır.
            Başarısız olursa jeton iade edilir.
          </p>
        </div>
        <button
          type="button"
          disabled={disabled || !ready || orchestrate.isPending}
          onClick={() => orchestrate.mutate()}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-500/12 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {orchestrate.isPending ? (
            <>
              <Loader2 size={13} className="animate-spin" /> 4 faz koşuyor…
            </>
          ) : (
            <>
              <Layers size={13} /> Yeniden koş
            </>
          )}
        </button>
        <button
          type="button"
          disabled={disabled || !ready || run.isPending}
          onClick={() => run.mutate()}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-[oklch(0.62_0.17_255)]/50 bg-[oklch(0.62_0.17_255)]/15 px-3.5 py-2 text-xs font-semibold text-[oklch(0.88_0.10_255)] transition hover:bg-[oklch(0.62_0.17_255)]/25 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {run.isPending ? (
            <>
              <Loader2 size={13} className="animate-spin" /> Analiz sürüyor…
            </>
          ) : (
            <>
              <Radar size={13} /> Bu nişteki en iyi ürünleri bul
            </>
          )}
        </button>
      </div>

      {!ready && (
        <p className="mt-3 text-[11px] text-muted-foreground">
          Analizi başlatmak için önce bir niş yazın (en az 2 karakter).
        </p>
      )}

      {run.error && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
          <AlertTriangle size={13} className="shrink-0" />
          <span>{(run.error as Error).message}</span>
        </div>
      )}

      {result && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat
              label="Ortak karar"
              value={`${result.metrics.jointScore}/100`}
              hint={result.metrics.jointSource}
            />
            <Stat
              label="Konsey ortalaması"
              value={`${result.metrics.councilAverage}/100`}
              hint="14 ajan"
            />
            <Stat
              label="Analiz paritesi"
              value={`${result.metrics.analysisScore}/100`}
              hint="retriever kanıtı"
            />
            <Stat
              label="Koşan ajan"
              value={`${result.metrics.agentCount}/${result.metrics.agentCount}`}
              hint={result.metrics.listed ? "listelendi" : "incelemeye"}
            />
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
              <Activity size={12} /> Ortak kanıt (trend radarı kazımaları + canlı piyasa)
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px]">
                {result.metrics.evidence.scrapedTrends} kazınmış trend
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px]">
                canlı piyasa: {result.metrics.evidence.live ? "var" : "yok"}
              </span>
              {result.metrics.evidence.sources.map((s) => (
                <span
                  key={s.name}
                  className={`rounded-full border px-2 py-0.5 text-[10px] ${
                    s.status === "active"
                      ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                      : "border-white/10 bg-white/5 text-muted-foreground"
                  }`}
                >
                  {s.name}: {s.items}
                </span>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
              <Users size={12} /> En iyi ürünler (kazanan puanına göre)
            </div>
            <ul className="space-y-2">
              {result.topProducts.map((p) => (
                <li
                  key={`${p.rank}-${p.name}`}
                  className="rounded-xl border border-white/10 bg-white/5 p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-white/15 text-[10px] font-bold">
                      {p.rank}
                    </span>
                    <span className="min-w-0 flex-1 text-xs font-semibold">{p.name}</span>
                    <span className="rounded-full border border-[oklch(0.62_0.17_255)]/40 bg-[oklch(0.62_0.17_255)]/12 px-2 py-0.5 text-[10px] font-semibold text-[oklch(0.88_0.10_255)]">
                      {p.winnerScore}/100
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] ${
                        p.source === "ai"
                          ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                          : p.source === "trend-radar"
                            ? "border-sky-400/30 bg-sky-500/10 text-sky-200"
                            : "border-white/10 bg-white/5 text-muted-foreground"
                      }`}
                    >
                      {p.source === "ai"
                        ? "model ürünü"
                        : p.source === "trend-radar"
                          ? "kazınmış trend"
                          : "genel yedek"}
                    </span>
                  </div>
                  {p.whyNow && (
                    <div className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                      {p.whyNow}
                    </div>
                  )}
                  {p.risks.length > 0 && (
                    <div className="mt-1 text-[10px] text-amber-200/80">
                      Risk: {p.risks.join(" · ")}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <p className="rounded-xl border border-white/10 bg-white/5 p-3 text-[11px] leading-snug text-muted-foreground">
            {result.executiveSummary}
          </p>
        </div>
      )}

      {orchestrate.error && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
          <AlertTriangle size={13} className="shrink-0" />
          <span>{(orchestrate.error as Error).message}</span>
        </div>
      )}

      {runId && (
        <div className="mt-4 space-y-4 rounded-2xl border border-emerald-400/25 bg-emerald-500/5 p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold">Orkestre koşu · 14 ajan / 4 faz</span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                payload?.status === "completed"
                  ? "border-emerald-400/40 bg-emerald-500/12 text-emerald-200"
                  : payload?.status === "failed" || payload?.status === "unknown"
                    ? "border-red-400/40 bg-red-500/12 text-red-200"
                    : "border-sky-400/40 bg-sky-500/12 text-sky-200"
              }`}
            >
              {statusLabel}
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-muted-foreground">
              {payload ? `${payload.completedPhases}/${payload.totalPhases}` : "0/4"} faz ·{" "}
              {orchestrate.data?.dispatch?.mode === "qstash" ? "QStash fan-out" : "istek içi"}
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-muted-foreground">
              runId: {runId.slice(0, 18)}
            </span>
            {payload?.recovered && (
              <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-200">
                kalıcı kazanan kaydından
              </span>
            )}
            {status.isFetching && !finished && (
              <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                <Loader2 size={11} className="animate-spin" /> yoklanıyor
              </span>
            )}
          </div>

          {orchestrate.data?.error && (
            <p className="rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-[11px] text-red-200">
              {orchestrate.data.error}
            </p>
          )}

          {status.error && (
            <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-[11px] text-amber-200">
              Koşu durumu okunamadı: {(status.error as Error).message}
            </p>
          )}

          {payload?.aiPool && (
            <div className="rounded-xl border border-violet-400/25 bg-violet-500/5 p-3">
              <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                <Activity size={12} /> Ücretsiz AI havuzu
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] ${
                    payload.aiPool.available > 0
                      ? "border-emerald-400/40 bg-emerald-500/12 text-emerald-200"
                      : payload.aiPool.total > 0
                        ? "border-amber-400/40 bg-amber-500/12 text-amber-200"
                        : "border-red-400/40 bg-red-500/12 text-red-200"
                  }`}
                >
                  {payload.aiPool.available}/{payload.aiPool.total} anahtar kullanılabilir
                </span>
                {(payload.aiPool.cooling ?? 0) > 0 && (
                  <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-200">
                    {payload.aiPool.cooling} beklemede
                  </span>
                )}
              </div>
              <p className="mb-2 text-[10px] leading-snug text-muted-foreground">
                14 ajan bu havuzdaki sağlayıcılara dağıtılır; 429 alan anahtar beklemeye alınır ve
                sıradakine geçilir. Anahtar değerleri asla gösterilmez.
              </p>
              <ul className="grid grid-cols-3 gap-1 sm:grid-cols-6">
                {payload.aiPool.groups.map((g) => (
                  <li
                    key={g.group}
                    className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-center text-[10px]"
                  >
                    <div className="truncate font-semibold uppercase">{g.group}</div>
                    <div
                      className={
                        g.available > 0
                          ? "text-emerald-300"
                          : g.configured === 0 || (g.cooling ?? 0) > 0
                            ? "text-amber-300" // tanımlı ama beklemede: hata değil
                            : "text-red-300"
                      }
                    >
                      {g.configured === 0 ? "yok" : `${g.available}/${g.configured}`}
                    </div>
                  </li>
                ))}
              </ul>
              {poolNotice && (
                <p
                  className={`mt-2 text-[10px] ${
                    poolNotice.tone === "error" ? "text-red-200" : "text-amber-200"
                  }`}
                >
                  {poolNotice.text}
                </p>
              )}
            </div>
          )}

          {payload?.harvest && (
            <div className="rounded-xl border border-sky-400/25 bg-sky-500/5 p-3">
              <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                <Radar size={12} /> Faz 0 · 14 ajandan ÖNCE niş kazıması
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] ${
                    payload.harvest.live
                      ? "border-emerald-400/40 bg-emerald-500/12 text-emerald-200"
                      : "border-amber-400/40 bg-amber-500/12 text-amber-200"
                  }`}
                >
                  {payload.harvest.live ? "canlı kanıt" : "canlı kanıt yok"}
                </span>
                {payload.harvest.complaints > 0 && (
                  <span className="rounded-full border border-red-400/30 bg-red-500/10 px-2 py-0.5 text-[10px] text-red-200">
                    {payload.harvest.complaints} şikâyet
                  </span>
                )}
                {payload.harvest.priceMedianUsd !== null && (
                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-muted-foreground">
                    gözlenen medyan ${payload.harvest.priceMedianUsd}
                  </span>
                )}
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-muted-foreground">
                  tedarik {payload.harvest.supplierLive ? "canlı" : "tahmin"}
                </span>
              </div>
              <p className="mb-2 text-[10px] leading-snug text-muted-foreground">
                Ajanlar kendi alanlarına düşen bu tabloyu okur. Bir kaynak{" "}
                <strong className="text-red-200">hata</strong> ise o alanda puan uydurmak yerine
                nötr puan verirler.
              </p>
              <ul className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                {payload.harvest.sources.map((source) => (
                  <li
                    key={source.name}
                    title={source.detail}
                    className="flex items-center justify-between gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px]"
                  >
                    <span className="truncate">{source.name}</span>
                    <span
                      className={
                        source.status === "active" && source.items > 0
                          ? "font-semibold text-emerald-300"
                          : "font-semibold text-amber-300"
                      }
                    >
                      {source.status === "active" ? `${source.items} satır` : "hata"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {payload && payload.phases.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                <Activity size={12} /> Faz performansı (ajan fazı 60 sn tavan)
              </div>
              <ul className="space-y-1">
                {payload.phases.map((phase) => (
                  <li key={phase.id} className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-semibold">
                      Faz {phase.id} · {phase.key}
                    </span>
                    <span className="text-muted-foreground">{phase.agents} ajan</span>
                    <span className="text-muted-foreground">{phase.ms} ms</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] ${
                        phase.withinCeiling
                          ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                          : "border-amber-400/30 bg-amber-500/10 text-amber-200"
                      }`}
                    >
                      {phase.withinCeiling ? "tavan içinde" : "tavan aşıldı"}
                    </span>
                    {phase.timedOut > 0 && (
                      <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-200">
                        {phase.timedOut} ajan zaman aşımı
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {payload.activePhase && (
                <p className="mt-1.5 text-[10px] text-muted-foreground">
                  Faz {payload.activePhase} koşuyor; kalan adımlar sırayla kuyruğa alınır.
                </p>
              )}
            </div>
          )}

          {!dossier && !finished && (
            <p className="text-[11px] text-muted-foreground">
              14 ajan 4 fazda koşuyor; ajan fazı 60 sn tavanlı ve adımlar arası durum ortak `runId`
              ile veritabanında taşınıyor. Karne hazır olduğunda bu panel otomatik güncellenir ve
              sonuç doğrulanır.
            </p>
          )}

          {!dossier && finished && (
            <p className="text-[11px] text-muted-foreground">
              Koşu bitti ama ortak karne üretilemedi
              {payload?.notes.length ? `: ${payload.notes.map(noteLabel).join(" · ")}` : "."}
            </p>
          )}

          {dossier && (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat
                  label="İki hattın ortak ürünü"
                  value={`${dossier.intersection_count}`}
                  hint={
                    dossier.rank_source === "analysis-only"
                      ? "yalnız analiz hattı"
                      : "iki bağımsız ilk 5 içinde"
                  }
                />
                <Stat
                  label="İlk ürünün puanı"
                  value={`${dossier.products[0]?.winnerScore ?? 0}/100`}
                  hint={dossier.listed ? "listelendi" : "incelemeye"}
                />
                <Stat
                  label="Konsey (run)"
                  value={`${dossier.council_average}/100`}
                  hint={`${dossier.evaluated} ürün oy aldı`}
                />
                <Stat
                  label="Kazınan trend"
                  value={`${dossier.evidence.scraped_trends}`}
                  hint={dossier.evidence.live ? "canlı piyasa var" : "canlı piyasa yok"}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[10px]">
                <span
                  className={`rounded-full border px-2 py-0.5 font-semibold ${
                    dossier.rank_source === "analysis-only"
                      ? "border-amber-400/40 bg-amber-500/12 text-amber-200"
                      : "border-emerald-400/40 bg-emerald-500/12 text-emerald-200"
                  }`}
                >
                  {dossier.rank_source === "analysis-only"
                    ? "yalnız analiz hattı (14 ajan oyu gelmedi)"
                    : "14 ajan ortalaması (katılım + uzlaşma düzeltmeli)"}
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-muted-foreground">
                  {dossier.finalists} ürün taranıp 14 ajana puanlatıldı
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-muted-foreground">
                  {dossier.products.length} ortak ürün
                </span>
              </div>

              {/* SATILABİLİRLİK ÖZETİ — "5 ürün bulundu" değil, "5 üründen kaçı
                  ölçülmüş kanıtla satılabilir". Sayı ürün raporlarından sayılır. */}
              {dossier.products.some((product) => product.sellability) && (
                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  {(
                    [
                      ["ship", "satılabilir"],
                      ["validate", "doğrula"],
                      ["hold", "beklet"],
                    ] as const
                  ).map(([band, label]) => {
                    const count = dossier.products.filter(
                      (product) => product.sellability?.band === band,
                    ).length;
                    if (count === 0) return null;
                    return (
                      <span
                        key={band}
                        className={`rounded-full border px-2 py-0.5 font-semibold ${SELLABILITY_CLASSES[band]}`}
                      >
                        {count} {label}
                      </span>
                    );
                  })}
                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-muted-foreground">
                    satılabilirlik = rol ağırlıklı ajan ortalaması × ölçülmüş kanıt oranı
                  </span>
                </div>
              )}

              {dossier.notes.length > 0 && (
                <ul className="space-y-0.5 rounded-xl border border-amber-400/25 bg-amber-500/5 p-3 text-[11px] text-amber-200/90">
                  {dossier.notes.map((note) => (
                    <li key={note}>• {noteLabel(note)}</li>
                  ))}
                </ul>
              )}

              <div>
                <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                  <Users size={12} /> En yüksek puanlı {dossier.requested_top} ürün — 14 ajan
                  ortalamasına göre
                </div>
                {dossier.products.length === 0 ? (
                  <p className="rounded-xl border border-white/10 bg-white/5 p-3 text-[11px] text-muted-foreground">
                    Bu koşuda puanlanabilir ürün adayı üretilemedi; uydurma sıra ile doldurulmadı.
                    Nişi daraltıp tekrar deneyin.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {dossier.products.map((product) => {
                      const chip = verificationChip(product.verification);
                      const agreement = alignmentChip(product);
                      const track = trackRecordLabel(product);
                      const reach = marketReachLabel(product);
                      return (
                        <li
                          key={`${product.rank}-${product.name}`}
                          className="rounded-xl border border-white/10 bg-white/5 p-3"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-white/15 text-[10px] font-bold">
                              {product.rank}
                            </span>
                            <span className="min-w-0 flex-1 text-xs font-semibold">
                              {product.name}
                            </span>
                            <span className="rounded-full border border-[oklch(0.62_0.17_255)]/40 bg-[oklch(0.62_0.17_255)]/12 px-2 py-0.5 text-[10px] font-semibold text-[oklch(0.88_0.10_255)]">
                              {product.winnerScore}/100
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] ${chip.cls}`}
                            >
                              {chip.label}
                            </span>
                            {agreement && (
                              <span
                                title={agreement.hint}
                                className={`rounded-full border px-2 py-0.5 text-[10px] ${agreement.cls}`}
                              >
                                {agreement.label}
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] text-muted-foreground">
                            <span className="rounded-full border border-white/10 px-2 py-0.5">
                              analiz: {product.analysisScore ?? 0}/100
                            </span>
                            <span className="rounded-full border border-white/10 px-2 py-0.5">
                              {product.councilVotes
                                ? `ajanlar: ${product.councilScore}/100 · ${product.councilVotes}/14 oy`
                                : "ajan oyu yok"}
                            </span>
                            <span className="rounded-full border border-white/10 px-2 py-0.5">
                              {product.source === "ai"
                                ? "model ürünü"
                                : product.source === "trend-radar"
                                  ? "kazınmış trend"
                                  : "genel yedek"}
                            </span>
                          </div>
                          {reach && (
                            <div className="mt-1 text-[10px] text-sky-200/80">Pazar: {reach}</div>
                          )}
                          {product.sellability && (
                            <SellabilityRow sellability={product.sellability} />
                          )}
                          {track && (
                            <div className="mt-1 text-[10px] text-emerald-200/80">
                              Geçmiş performans: {track}
                            </div>
                          )}
                          {product.agentEvidence && product.agentEvidence.length > 0 && (
                            <ul className="mt-1.5 space-y-0.5 text-[10px] text-muted-foreground">
                              {product.agentEvidence.slice(0, 3).map((line) => (
                                <li key={line}>• {line}</li>
                              ))}
                            </ul>
                          )}
                          {product.risks && product.risks.length > 0 && (
                            <div className="mt-1 text-[10px] text-amber-200/80">
                              Risk: {product.risks.join(" · ")}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {payload?.push && (
                <p className="text-[11px] text-muted-foreground">
                  Push: {payload.push.ok ? `${payload.push.ids.length} kayıt yazıldı` : "başarısız"}
                  {payload.push.fallback ? " · ai_cache yedeğine" : ""}
                  {payload.push.error ? ` · ${payload.push.error}` : ""}
                  {payload.push.warning ? ` · ${payload.push.warning}` : ""}
                  {payload.recovered ? " · kalıcı kayıttan geri kuruldu" : ""}
                </p>
              )}

              {payload?.selfTest && (
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold">
                    <Sparkles size={12} /> Otomatik self-test
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        payload.selfTest.verdict === "PASS"
                          ? "border-emerald-400/40 bg-emerald-500/12 text-emerald-200"
                          : "border-red-400/40 bg-red-500/12 text-red-200"
                      }`}
                    >
                      {payload.selfTest.verdict}
                    </span>
                  </div>
                  <ul className="space-y-0.5 text-[11px] text-muted-foreground">
                    <li>
                      DB geri okuma: {payload.selfTest.dbFetchVerified ? "doğrulandı" : "başarısız"}{" "}
                      · alan bütünlüğü: {payload.selfTest.payloadIntegrity ? "tam" : "eksik"}
                    </li>
                    <li>
                      Ajan alt çıktıları: {payload.selfTest.agentsLogged}/
                      {payload.selfTest.expectedAgents}
                    </li>
                    <li>
                      Durum: {payload.selfTest.status}
                      {payload.selfTest.notes.length > 0
                        ? ` · ${payload.selfTest.notes.join(", ")}`
                        : ""}
                    </li>
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

const SELLABILITY_CLASSES: Record<SellabilityBand, string> = {
  ship: "border-emerald-400/40 bg-emerald-500/12 text-emerald-200",
  validate: "border-amber-400/40 bg-amber-500/12 text-amber-200",
  hold: "border-rose-400/40 bg-rose-500/12 text-rose-200",
};

/**
 * SATILABİLİRLİK BLOĞU — "14 ajan iyi puan verdi" ile "bu ürün satılır"
 * arasındaki farkı gösterir. Ölçülmüş engeller ve BİLİNMEYEN alanlar ayrı
 * yazılır; hiçbir sayı tahminle doldurulmaz.
 */
function SellabilityRow({ sellability }: { sellability: Sellability }) {
  const meta = SELLABILITY_BAND_LABELS[sellability.band];
  return (
    <div className="mt-1.5 rounded-lg border border-white/10 bg-white/5 p-2">
      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
        <span
          title={meta.hint}
          className={`rounded-full border px-2 py-0.5 font-semibold ${SELLABILITY_CLASSES[sellability.band]}`}
        >
          satılabilirlik: {meta.label} · {sellability.score}/100
        </span>
        <span className="rounded-full border border-white/10 px-2 py-0.5 text-muted-foreground">
          kanıt {sellability.measured}/{sellability.total} sinyal
        </span>
        {sellability.weightedCouncil !== null && (
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-muted-foreground">
            rol ağırlıklı ajan ort. {sellability.weightedCouncil}/100
          </span>
        )}
      </div>
      {sellability.blockers.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-[10px] text-rose-200/90">
          {sellability.blockers.map((blocker) => (
            <li key={blocker}>⛔ {blocker}</li>
          ))}
        </ul>
      )}
      {sellability.unknowns.length > 0 && (
        <p className="mt-1 text-[10px] text-amber-200/80">
          Bilinmiyor: {sellability.unknowns.join(" · ")}
        </p>
      )}
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm font-bold">{value}</div>
      {hint && <div className="text-[10px] text-muted-foreground">{hint}</div>}
    </div>
  );
}
