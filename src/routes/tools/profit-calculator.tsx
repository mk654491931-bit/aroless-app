import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Calculator, Lock, TrendingUp, Zap } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CalculatorLeadForm } from "@/components/tools/calculator-lead-form";
import { CHANNEL_PROFILES, channelMarginPlan, formatUsd } from "@/lib/tool-calculators";
import { canonicalUrl, publicPageHead, SITE_NAME } from "@/lib/seo";

const TITLE = "Kâr Hesaplayıcı — Kanala göre net kâr ve marj | Aroless";
const DESCRIPTION =
  "Satış fiyatı ve landed maliyeti girin; komisyon, kargo, iade ve reklam düşüldükten sonra kanal kanal net kârı, marjı ve başabaş fiyatı görün. Ücretsiz, kayıt gerekmez.";

export const Route = createFileRoute("/tools/profit-calculator")({
  head: () => {
    const shared = publicPageHead({ path: "/tools/profit-calculator", title: TITLE, description: DESCRIPTION });
    return {
      meta: [
        { title: TITLE },
        { name: "description", content: DESCRIPTION },
        { property: "og:type", content: "website" },
        { property: "og:title", content: TITLE },
        { property: "og:description", content: DESCRIPTION },
        { property: "og:site_name", content: SITE_NAME },
        { name: "twitter:card", content: "summary_large_image" },
        ...shared.meta,
      ],
      links: shared.links,
    };
  },
  component: ProfitPage,
});

const pct = (value: number) => value.toLocaleString("tr-TR", { maximumFractionDigits: 1 });

const FAQ = [
  {
    q: "Kâr nasıl hesaplanıyor?",
    a: "Satış fiyatından ürün maliyeti, kanal komisyonu, kargo, ödeme masrafı, iade rezervi ve reklam payı düşülür. Kalan tutar birim net kârdır.",
  },
  {
    q: "Marj ile kâr aynı şey mi?",
    a: "Hayır. Kâr tutardır, marj oranıdır. 30 dolarlık üründe 9 dolar kâr, %30 marj demektir.",
  },
  {
    q: "Kırılma noktası ROAS nedir?",
    a: "Reklamın başabaş kaldığı reklam getirisi. 3,0 ise her 1 dolar reklam 3 dolar ciro getirmeli; altında kalırsanız o satış zarar yazar.",
  },
  {
    q: "Oranlar kesin mi?",
    a: "Hayır. Kanalların yayınlanmış komisyon oranlarına dayanan modeldir. Kargo, iade ve reklam sizin ölçümünüze göre değişir.",
  },
];

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-foreground/80">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

function ProfitPage() {
  const [form, setForm] = useState({ price: "32", cost: "8.95", channel: "amazon" });

  const plan = channelMarginPlan({
    price: form.price,
    cost: form.cost,
    channels: CHANNEL_PROFILES.map((profile) => profile.id),
  });
  const selected = plan.rows.find((row) => row.id === form.channel) ?? plan.rows[0] ?? null;
  const valid = plan.price > 0 && plan.cost > 0 && selected !== null;
  const breakEvenRoas =
    selected && selected.netProfit > 0 ? Math.round((plan.price / selected.netProfit) * 100) / 100 : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
  const webAppLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Kâr Hesaplayıcı",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    url: canonicalUrl("/tools/profit-calculator") ?? undefined,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12" data-no-translate>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppLd) }} />

      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <Link to="/" className="transition hover:text-foreground">
          Ana sayfa
        </Link>
        <span className="mx-1.5 text-muted-foreground/50">/</span>
        <Link to="/tools" className="transition hover:text-foreground">
          Araçlar
        </Link>
        <span className="mx-1.5 text-muted-foreground/50">/</span>
        <span className="font-medium text-foreground">Kâr</span>
      </nav>

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          <TrendingUp size={12} className="text-primary" /> Ücretsiz hesaplayıcı
        </p>
        <h1 className="mt-4 text-balance text-3xl font-extrabold leading-[1.1] tracking-tight md:text-4xl">
          Kâr hesaplayıcı
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
          Satış fiyatı ve landed maliyeti girin. Komisyon, kargo, iade ve reklam düştükten sonra kalan net
          kârı ve marjı görün.
        </p>
        <ul className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
          <li className="inline-flex items-center gap-1.5">
            <Zap size={12} className="text-emerald-500" /> Anında sonuç
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Lock size={12} className="text-emerald-500" /> Kayıt gerekmez
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Calculator size={12} className="text-primary" /> 8 kanal karşılaştırması
          </li>
        </ul>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <section className="rounded-2xl border border-border/70 bg-card p-5 md:p-6">
          <h2 className="text-sm font-semibold tracking-tight">Girdiler</h2>
          <p className="mt-1 text-xs text-muted-foreground">Tutarlar ABD doları cinsindendir.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Satış fiyatı ($)">
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </Field>
            <Field label="Landed birim maliyet ($)" hint="Navlun ve gümrük dahil.">
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: e.target.value })}
              />
            </Field>
            <Field label="Kanal">
              <select
                value={form.channel}
                onChange={(e) => setForm({ ...form, channel: e.target.value })}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
              >
                {CHANNEL_PROFILES.map((profile) => (
                  <option key={profile.id} value={profile.id} className="bg-background text-foreground">
                    {profile.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="mt-6 overflow-hidden rounded-xl border border-border/60">
            <table className="w-full text-[13px]">
              <thead className="bg-muted/50">
                <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-3 py-2 font-semibold">Kanal</th>
                  <th className="px-3 py-2 text-right font-semibold">Net kâr</th>
                  <th className="px-3 py-2 text-right font-semibold">Marj</th>
                </tr>
              </thead>
              <tbody>
                {plan.rows.map((row) => (
                  <tr
                    key={row.id}
                    className={`border-t border-border/60 ${
                      row.id === selected?.id ? "bg-primary/[0.06] font-semibold" : "text-muted-foreground"
                    }`}
                  >
                    <td className="px-3 py-2">{row.label}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">{formatUsd(row.netProfit)}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">%{pct(row.marginPct)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Oranlar kanalların yayınlanmış komisyonlarına dayanan modeldir; kargo, iade ve reklam sizin
            ölçümünüze göre değişir.
          </p>
        </section>

        <div className="lg:sticky lg:top-24">
          <section aria-live="polite" className="rounded-2xl border border-border/70 bg-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight">Sonuç</h2>
              <span className="rounded-full border border-border/70 bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                {selected?.label ?? "—"}
              </span>
            </div>

            {!valid ? (
              <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                Sonuç için satış fiyatı ve maliyet girin.
              </p>
            ) : (
              <>
                <div
                  className={`mt-4 rounded-xl border p-4 ${
                    selected.netProfit > 0
                      ? "border-emerald-500/30 bg-emerald-500/[0.08]"
                      : "border-amber-500/30 bg-amber-500/[0.08]"
                  }`}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Net kâr / birim
                  </p>
                  <p className="mt-1 text-3xl font-extrabold tracking-tight">{formatUsd(selected.netProfit)}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Marj %{pct(selected.marginPct)} ·{" "}
                    {breakEvenRoas
                      ? `kırılma noktası ROAS ${breakEvenRoas}`
                      : "bu fiyatta kâr yok"}
                  </p>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                    <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Kanal gideri</dt>
                    <dd className="mt-0.5 text-lg font-bold">{formatUsd(selected.fees)}</dd>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                    <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Başabaş fiyat</dt>
                    <dd className="mt-0.5 text-lg font-bold">{formatUsd(selected.breakEvenPrice)}</dd>
                  </div>
                </dl>

                <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                  {selected.netProfit > 0
                    ? `Bu kanalda her satış ${formatUsd(selected.netProfit)} bırakır.`
                    : "Bu fiyat ve maliyetle kâr yok. Fiyatı yükseltin, maliyeti düşürün veya daha düşük komisyonlu kanal seçin."}
                </p>
              </>
            )}
          </section>

          {valid && (
            <div className="mt-4">
              <CalculatorLeadForm
                calculator="profit"
                heading="Bu hesabı kaydedelim mi?"
                description="E-posta bırakırsanız kanala göre marj ve fiyatlama rehberlerini göndeririz."
                buttonLabel="Gönder"
                signupHref={`/auth?mode=signup&redirect=${encodeURIComponent("/tools/finance#price-strategy")}`}
                inputs={{
                  price: Number(form.price) || 0,
                  cost: Number(form.cost) || 0,
                  channel: form.channel,
                }}
                result={{ netProfit: selected.netProfit, marginPct: selected.marginPct }}
              />
            </div>
          )}
        </div>
      </div>

      <section className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Formül ve varsayımlar</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Net kâr = satış fiyatı − ürün maliyeti − komisyon − kargo − ödeme masrafı − iade rezervi − reklam
            payı. Kanal oranları profilden gelir; aynı ürün her kanalda farklı kâr bırakır.
          </p>
          <div className="mt-4 space-y-2">
            {FAQ.map((item) => (
              <details key={item.q} className="group rounded-xl border border-border/70 bg-card p-4">
                <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold">
                  {item.q}
                  <span className="text-muted-foreground transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-border/70 bg-muted/30 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Sıradaki adım</p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Maliyeti henüz bilmiyorsan önce navlun ve gümrükle birim maliyeti hesapla.
          </p>
          <Link
            to="/tools/landed-cost-calculator"
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Landed cost hesapla <ArrowRight size={15} />
          </Link>
          <Link
            to="/blog"
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-border/70 px-4 py-2.5 text-sm font-medium"
          >
            <ArrowLeft size={14} /> Blog yazıları
          </Link>
        </div>
      </section>
    </div>
  );
}
