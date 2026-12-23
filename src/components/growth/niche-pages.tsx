import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Calculator,
  Check,
  Info,
  Mail,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { subscribeNicheLeadFn } from "@/lib/growth/niche-leads.functions";
import { isVideoDraftId } from "@/lib/growth/social-post";
import type { NicheHubResult } from "@/lib/growth/niche-pages.server";
import type { NichePageData } from "@/lib/growth/niche-page";
import type { NicheQueryInsight } from "@/lib/growth/search-console";
import { GROWTH_NICHES, NICHE_BASE_PATH, nichePath } from "@/lib/growth/niches";
import { canonicalUrl, SITE_NAME } from "@/lib/seo";

function fmtPct(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? "+" : ""}${rounded}%`;
}

function fmtBand(min: number, max: number): string {
  return `$${Math.round(min)} – $${Math.round(max)}`;
}

function fmtNumber(value: number): string {
  return new Intl.NumberFormat("tr-TR").format(Math.round(value));
}

/** Search Console gerçek arama sorguları: sayfanın zamanla büyüyen kısmı. */
function SearchQueriesSection({ insight }: { insight: NicheQueryInsight }) {
  return (
    <section className="mt-8 rounded-2xl border border-border/70 bg-card p-5">
      <h2 className="text-lg font-bold tracking-tight">Bu sayfa gerçek aramalarda nasıl görünüyor?</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Google Search Console · son 28 gün ·{" "}
        {fmtNumber(insight.impressions)} gösterim · {fmtNumber(insight.clicks)} tıklama · ortalama
        sıra {insight.position} · güncelleme {insight.updatedAt.slice(0, 10)}
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[460px] text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
              <th className="py-2 pr-3 font-semibold">Gerçek arama sorgusu</th>
              <th className="py-2 pr-3 font-semibold">Gösterim</th>
              <th className="py-2 pr-3 font-semibold">Tıklama</th>
              <th className="py-2 font-semibold">Ort. sıra</th>
            </tr>
          </thead>
          <tbody>
            {insight.queries.map((q) => (
              <tr key={q.query} className="border-b border-border/40">
                <td className="py-2.5 pr-3 font-medium">{q.query}</td>
                <td className="py-2.5 pr-3">{fmtNumber(q.impressions)}</td>
                <td className="py-2.5 pr-3">{fmtNumber(q.clicks)}</td>
                <td className="py-2.5 text-muted-foreground">{q.position}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {insight.opportunities.length > 0 && (
        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Yükselme fırsatı (8–30. sıra)
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {insight.opportunities.map((q) => (
              <span
                key={q.query}
                className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium"
              >
                {q.query} · {fmtNumber(q.impressions)} gösterim · sıra {q.position}
              </span>
            ))}
          </div>
        </div>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        Bu sorgular Google Search Console'dan otomatik gelir; sayfa her gün gerçek aramalarla
        büyür.
      </p>
    </section>
  );
}

function MomentumBadge({ value }: { value: number }) {
  const up = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        up
          ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
          : "bg-rose-500/12 text-rose-700 dark:text-rose-300"
      }`}
    >
      {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
      {fmtPct(value)} / 30 gün
    </span>
  );
}

function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
      {items.map((item, i) => (
        <span key={`${item.label}-${i}`}>
          {i > 0 && <span className="mx-1.5 text-muted-foreground/50">/</span>}
          {item.to ? (
            <Link to={item.to} className="transition hover:text-foreground">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-foreground">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

/* ------------------------------------------------------------------ HUB */

export function NicheHubView({ data }: { data: NicheHubResult }) {
  const measuredCount = data.cards.filter((c) => c.measured).length;
  const title = "Kazanan ürün analizleri — ölçülmüş talep ve kâr verileri";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    url: canonicalUrl(NICHE_BASE_PATH) ?? undefined,
    isPartOf: { "@type": "WebSite", name: SITE_NAME },
    hasPart: data.cards.map((c) => ({
      "@type": "WebPage",
      name: c.niche.name,
      url: canonicalUrl(nichePath(c.niche.slug)) ?? undefined,
    })),
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana sayfa", item: canonicalUrl("/") ?? undefined },
      { "@type": "ListItem", position: 2, name: "Kazanan ürün analizleri" },
    ],
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6 md:py-12" data-no-translate>
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbLd} />
      <Breadcrumb items={[{ label: "Ana sayfa", to: "/" }, { label: "Kazanan ürün analizleri" }]} />

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          <BarChart3 size={12} className="text-primary" /> Ölçülmüş veri · her gün tazelenir
        </p>
        <h1 className="mt-4 text-balance text-3xl font-extrabold leading-[1.1] tracking-tight md:text-4xl">
          Kazanan ürün analizleri
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
          Her niş için talep değişimi gerçek arama verisinden (Google Trends veya Wikipedia
          görüntülenme) ölçülür. Sayfalar bu ölçümlere göre kendiliğinden güncellenir; uydurma
          rakam yazılmaz. Fiyat bandı ve marj radarın tahminidir ve ayrıca etiketlenir.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          {measuredCount}/{data.cards.length} nişte ölçülmüş veri var
          {data.latestDay ? ` · son ölçüm: ${data.latestDay}` : ""}.
        </p>
      </header>

      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        {data.cards.map((card) => (
          <Link
            key={card.niche.slug}
            to="/kazanan-urun/$slug"
            params={{ slug: card.niche.slug }}
            className="group rounded-2xl border border-border/70 bg-card p-5 transition hover:border-primary/40"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {card.niche.category} · {card.niche.platform}
                </p>
                <h2 className="mt-1 text-lg font-bold tracking-tight">{card.niche.name}</h2>
              </div>
              <ArrowRight
                size={16}
                className="mt-1 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary"
              />
            </div>
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {card.niche.intro}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              {card.momentumPct !== null ? (
                <MomentumBadge value={card.momentumPct} />
              ) : (
                <span className="rounded-full border border-border/70 px-2 py-0.5">
                  Ölçülmüş veri bekleniyor
                </span>
              )}
              {card.winnerScore !== null && (
                <span className="rounded-full border border-border/70 px-2 py-0.5">
                  Kazanan puanı {card.winnerScore}/100
                </span>
              )}
              <span className="rounded-full border border-border/70 px-2 py-0.5">
                {fmtBand(card.niche.priceMinUsd, card.niche.priceMaxUsd)} · tahmini
              </span>
            </div>
          </Link>
        ))}
      </section>

      <section className="mt-10 rounded-2xl border border-border/70 bg-card p-6">
        <h2 className="text-lg font-bold tracking-tight">Ürün fikrini bedavaya test et</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Bir niş seç, kâr hesaplayıcıya satış fiyatını ve maliyetini gir. Kayıt gerekmez; sonucu
          e-posta ile de alabilirsin.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to="/tools/profit-calculator"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            <Calculator size={15} /> Kâr hesapla
          </Link>
          <Link
            to="/tools/landed-cost-calculator"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 px-4 py-2 text-sm font-semibold transition hover:border-primary/40"
          >
            Landed cost hesapla
          </Link>
        </div>
      </section>
    </div>
  );
}

/* --------------------------------------------------------------- DETAIL */

/** Sunucu yanıt vermezse ziyaretçiyi sonsuza kadar bekletmemek için üst sınır. */
const LEAD_REQUEST_TIMEOUT_MS = 12_000;

/** URL'deki video kaynak etiketi (`utm_campaign`) geçerliyse döner. */
function readVideoCampaign(): string | null {
  if (typeof window === "undefined") return null;
  const value = new URLSearchParams(window.location.search).get("utm_campaign");
  return isVideoDraftId(value) ? value : null;
}

/** Aynı oturumda aynı video için ziyareti bir kez say (StrictMode çift çağrısı dahil). */
let lastTrackedCampaign: string | null = null;
function trackVideoVisitOnce(campaign: string): void {
  if (lastTrackedCampaign === campaign) return;
  lastTrackedCampaign = campaign;
  void fetch("/api/growth/video-event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ draft: campaign, kind: "visit" }),
    keepalive: true,
  }).catch(() => {
    /* sayaç yazılamazsa sayfa etkilenmez */
  });
}

function withLeadTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * Niş sayfası e-posta kayıt formu.
 *
 * E-posta sunucuya gider, `calculator_leads` tablosuna `calculator = 'niche'`
 * olarak yazılır ve mevcut 4 adımlı takip serisine girer. Onay kutusu işaretli
 * değilse form gönderilmez (ticari e-posta için açık onay).
 */
function NicheLeadForm({ slug, name }: { slug: string; name: string }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (status === "sending" || status === "done" || !consent) return;
    setStatus("sending");
    try {
      const response = await withLeadTimeout(
        subscribeNicheLeadFn({
          data: {
            email,
            slug,
            sourcePath: typeof window === "undefined" ? undefined : window.location.pathname,
            ...(readVideoCampaign() ? { video: readVideoCampaign()! } : {}),
          },
        }),
        LEAD_REQUEST_TIMEOUT_MS,
      );
      setStatus(response.ok ? "done" : "error");
    } catch {
      setStatus("error");
    }
  };

  if (status === "done") {
    return (
      <div
        className="mt-8 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.08] p-5"
        role="status"
      >
        <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-500/15">
            <Check size={14} />
          </span>
          Kaydınız alındı
        </p>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {name} analizinin yeni ölçümlerini ve kısa büyüme ipuçlarını e-posta ile göndereceğiz.
          İlk e-posta yolda; istediğiniz an her e-postanın altındaki bağlantıyla çıkabilirsiniz.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="mt-8 rounded-2xl border border-primary/25 bg-primary/[0.04] p-5"
      aria-label={`${name} nişini e-posta ile takip et`}
    >
      <p className="flex items-center gap-2 text-sm font-semibold tracking-tight">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-primary/10 text-primary">
          <Mail size={13} />
        </span>
        Bu nişin yeni ölçümlerini e-postana al
      </p>
      <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
        E-postanı bırak; {name} nişinin ölçülmüş talep güncellemelerini ve bu analizi kâra çeviren
        kısa ipuçlarını birkaç e-postayla gönderelim. Kayıt ücretsiz, çıkış tek tıkla.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (status === "error") setStatus("idle");
          }}
          placeholder="ornek@eposta.com"
          aria-label="E-posta adresi"
          autoComplete="email"
          className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
        <button
          type="submit"
          disabled={status === "sending" || !consent}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
        >
          {status === "sending" ? "Gönderiliyor…" : "Ücretsiz takip et"} <ArrowRight size={15} />
        </button>
      </div>
      <label className="mt-3 flex cursor-pointer items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
        <input
          type="checkbox"
          required
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[hsl(var(--primary))]"
        />
        <span>
          Bana bu niş analizi ve e-ticaret büyüme ipuçları için e-posta gönderilmesini kabul
          ediyorum. E-posta adresim yalnız bu amaçla kullanılır; istediğim zaman çıkabilirim.
        </span>
      </label>
      <div aria-live="polite">
        {status === "error" && (
          <p className="mt-2 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
            Kayıt şu anda tamamlanamadı. Lütfen biraz sonra tekrar deneyin ya da{" "}
            <a className="font-semibold underline" href="mailto:destek@aroless.tech">
              destek@aroless.tech
            </a>{" "}
            adresine yazın.
          </p>
        )}
      </div>
    </form>
  );
}

function HistoryBars({ history }: { history: { day: string; momentumPct: number }[] }) {
  const max = Math.max(1, ...history.map((h) => Math.abs(h.momentumPct)));
  return (
    <div className="mt-3 flex items-end gap-1.5" role="img" aria-label="Son 14 günlük ölçülmüş talep değişimi">
      {history.map((h) => {
        const height = Math.max(8, Math.round((Math.abs(h.momentumPct) / max) * 56));
        const up = h.momentumPct >= 0;
        return (
          <div key={h.day} className="flex flex-1 flex-col items-center gap-1">
            <div
              title={`${h.day}: ${fmtPct(h.momentumPct)}`}
              className={`w-full rounded-t ${up ? "bg-emerald-500/70" : "bg-rose-500/70"}`}
              style={{ height }}
            />
            <span className="text-[9px] text-muted-foreground">{h.day.slice(8, 10)}</span>
          </div>
        );
      })}
    </div>
  );
}

export function NicheDetailView({
  data,
  searchQueries,
}: {
  data: NichePageData;
  searchQueries?: NicheQueryInsight | null;
}) {
  const { niche, snapshots } = data;
  const primary = snapshots[0] ?? null;

  // Video açıklamasındaki kaynak etiketli bağlantıyla gelindiyse ziyareti say.
  useEffect(() => {
    const campaign = readVideoCampaign();
    if (campaign) trackVideoVisitOnce(campaign);
  }, []);
  const related = GROWTH_NICHES.filter((n) => n.slug !== niche.slug).slice(0, 5);
  const status = primary
    ? primary.momentumPct >= 0
      ? "yükselişte"
      : "düşüşte"
    : null;
  const title = `${niche.name} — ölçülmüş talep, fiyat bandı ve kâr analizi`;
  const path = nichePath(niche.slug);

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description: `${niche.name} nişinde ölçülmüş 30 günlük talep değişimi, fiyat bandı ve kâr analizi.`,
    inLanguage: "tr",
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME },
    mainEntityOfPage: canonicalUrl(path) ?? undefined,
    ...(data.latestDay ? { dateModified: data.latestDay } : {}),
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana sayfa", item: canonicalUrl("/") ?? undefined },
      {
        "@type": "ListItem",
        position: 2,
        name: "Kazanan ürün analizleri",
        item: canonicalUrl(NICHE_BASE_PATH) ?? undefined,
      },
      { "@type": "ListItem", position: 3, name: niche.name },
    ],
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6 md:py-12" data-no-translate>
      <JsonLd data={articleLd} />
      <JsonLd data={breadcrumbLd} />
      <Breadcrumb
        items={[
          { label: "Ana sayfa", to: "/" },
          { label: "Kazanan ürün analizleri", to: NICHE_BASE_PATH },
          { label: niche.name },
        ]}
      />

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          <TrendingUp size={12} className="text-primary" /> {niche.category} · {niche.platform}
        </p>
        <h1 className="mt-4 text-balance text-3xl font-extrabold leading-[1.1] tracking-tight md:text-4xl">
          {niche.name}: ölçülmüş talep ve kâr analizi
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
          {niche.intro}
        </p>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {primary ? (
            <>
              <MomentumBadge value={primary.momentumPct} />
              <span>
                Talep {status} · son ölçüm {data.latestDay} · kaynak: {primary.sourceLabel}
              </span>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <Info size={13} /> Bu niş için henüz ölçülmüş tarama kaydı yok.
            </span>
          )}
        </p>
      </header>

      <NicheLeadForm slug={niche.slug} name={niche.name} />

      {snapshots.length > 0 ? (
        <>
          <section className="mt-8 grid gap-4 md:grid-cols-2">
            {snapshots.map((s) => (
              <article key={s.country} className="rounded-2xl border border-border/70 bg-card p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold tracking-tight">{s.countryLabel} pazarı</h2>
                  <span className="text-[11px] text-muted-foreground">{s.latestDay}</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border/60 bg-background/40 p-3">
                    <p className="text-[11px] text-muted-foreground">Talep değişimi (ölçülmüş)</p>
                    <p
                      className={`mt-1 text-xl font-bold ${
                        s.momentumPct >= 0
                          ? "text-emerald-600 dark:text-emerald-300"
                          : "text-rose-600 dark:text-rose-300"
                      }`}
                    >
                      {fmtPct(s.momentumPct)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      30 gün · {s.sourceLabel} · “{s.keyword}”
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-background/40 p-3">
                    <p className="text-[11px] text-muted-foreground">Kazanan puanı (tahmini)</p>
                    <p className="mt-1 text-xl font-bold">{s.winnerScore}/100</p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      Radar değerlendirmesi
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-background/40 p-3">
                    <p className="text-[11px] text-muted-foreground">Fiyat bandı (tahmini)</p>
                    <p className="mt-1 text-base font-bold">
                      {fmtBand(s.priceMinUsd, s.priceMaxUsd)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-background/40 p-3">
                    <p className="text-[11px] text-muted-foreground">Brüt marj (tahmini)</p>
                    <p className="mt-1 text-xl font-bold">%{Math.round(s.marginPct)}</p>
                  </div>
                </div>

                <p className="mt-4 text-sm font-medium">{s.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {s.reason || "Radar bu ürünü ölçülmüş talep artışıyla listeledi."}
                </p>

                {s.history.length > 1 && (
                  <div className="mt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Son {s.history.length} ölçüm
                    </p>
                    <HistoryBars history={s.history} />
                  </div>
                )}
              </article>
            ))}
          </section>

          <section className="mt-8 rounded-2xl border border-border/70 bg-card p-5">
            <h2 className="text-lg font-bold tracking-tight">Ölçülmüş talep tablosu</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {data.measuredRows} ölçülmüş satır · en yeni {data.latestDay}
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-border/60 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3 font-semibold">Pazar</th>
                    <th className="py-2 pr-3 font-semibold">Ürün</th>
                    <th className="py-2 pr-3 font-semibold">Talep (30 gün)</th>
                    <th className="py-2 pr-3 font-semibold">Fiyat bandı</th>
                    <th className="py-2 font-semibold">Kaynak</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshots.map((s) => (
                    <tr key={s.country} className="border-b border-border/40">
                      <td className="py-2.5 pr-3 font-medium">{s.countryLabel}</td>
                      <td className="py-2.5 pr-3">{s.title}</td>
                      <td className="py-2.5 pr-3 font-semibold">{fmtPct(s.momentumPct)}</td>
                      <td className="py-2.5 pr-3 text-muted-foreground">
                        {fmtBand(s.priceMinUsd, s.priceMaxUsd)} · tahmini
                      </td>
                      <td className="py-2.5 text-muted-foreground">{s.sourceLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section className="mt-8 rounded-2xl border border-border/70 bg-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <Info size={17} className="text-primary" /> Henüz ölçülmüş veri yok
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Bu sayfa, günlük tarama bu niş için gerçek arama verisi (Google Trends veya Wikipedia
            görüntülenme) ölçtüğünde kendiliğinden dolar. O güne kadar buraya tahmini bir rakam
            yazılmaz. Aşağıdaki ücretsiz hesaplayıcılarla kendi marjını şimdi çıkarabilirsin.
          </p>
        </section>
      )}

      {searchQueries && searchQueries.queries.length > 0 && (
        <SearchQueriesSection insight={searchQueries} />
      )}

      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-border/70 bg-card p-5">
          <h2 className="text-sm font-bold tracking-tight">Bu veri ne anlatıyor?</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li className="flex gap-2">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-500" />
              <span>
                <strong className="text-foreground">Ölçülmüş:</strong> 30 günlük talep değişimi
                doğrudan arama verisinden gelir. Kaynak ve aranan terim her satırda yazılıdır.
              </span>
            </li>
            <li className="flex gap-2">
              <Info size={15} className="mt-0.5 shrink-0 text-amber-500" />
              <span>
                <strong className="text-foreground">Tahmini:</strong> fiyat bandı, brüt marj ve
                kazanan puanı radarın değerlendirmesidir; kesin ölçüm değildir. Kargo, komisyon,
                vergi ve iade hesaplayıcıda ayrıca düşülür.
              </span>
            </li>
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Hedef kitle: {niche.audience}. Bu sayfa yatırım ya da kâr garantisi değildir; karar
            öncesi tedarikçi ve maliyet doğrulaması gerekir.
          </p>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card p-5">
          <h2 className="text-sm font-bold tracking-tight">Sıradaki adım</h2>
          <ol className="mt-3 space-y-3 text-sm">
            <li className="flex gap-2.5">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">
                1
              </span>
              <span>
                <Link to="/tools/landed-cost-calculator" className="font-semibold underline">
                  Landed cost hesapla
                </Link>{" "}
                <span className="text-muted-foreground">
                  — ürün, kargo ve gümrük dahil gerçek maliyeti gör.
                </span>
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">
                2
              </span>
              <span>
                <Link to="/tools/profit-calculator" className="font-semibold underline">
                  Kâr hesapla
                </Link>{" "}
                <span className="text-muted-foreground">
                  — komisyon, kargo ve iade sonrası net kârı kanal kanal karşılaştır.
                </span>
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">
                3
              </span>
              <span>
                <Link to="/auth" className="font-semibold underline">
                  Ücretsiz hesap aç
                </Link>{" "}
                <span className="text-muted-foreground">
                  — 2 ürün bulucu taraması ve 3 araç çalıştırma ile nişini gerçek kaynaklardan
                  tara.
                </span>
              </span>
            </li>
          </ol>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold tracking-tight">Diğer niş analizleri</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {related.map((n) => (
            <Link
              key={n.slug}
              to="/kazanan-urun/$slug"
              params={{ slug: n.slug }}
              className="rounded-full border border-border/70 bg-card px-3 py-1.5 text-xs font-medium transition hover:border-primary/40"
            >
              {n.name}
            </Link>
          ))}
          <Link
            to="/kazanan-urun"
            className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/15"
          >
            Tümü <ArrowRight size={12} />
          </Link>
        </div>
      </section>
    </div>
  );
}
