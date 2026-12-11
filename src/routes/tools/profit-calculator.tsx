import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Calculator } from "lucide-react";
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
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground/70">{hint}</span>}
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
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-6" data-no-translate>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppLd) }} />

      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">
          Ana sayfa
        </Link>{" "}
        /{" "}
        <Link to="/tools" className="hover:text-foreground">
          Araçlar
        </Link>{" "}
        / <span className="text-foreground">Kâr</span>
      </nav>

      <header className="mt-5">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand,var(--primary))]">
          <Calculator size={13} /> Ücretsiz hesaplayıcı
        </p>
        <h1 className="mt-2 text-balance text-3xl font-extrabold leading-tight md:text-4xl">
          Kâr hesaplayıcı
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Satış fiyatı ve landed maliyeti girin. Komisyon, kargo, iade ve reklam düştükten sonra kalan
          net kârı ve marjı görün. Kayıt gerekmez.
        </p>
      </header>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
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
      </section>

      <section aria-live="polite" className="mt-6">
        {!valid ? (
          <p className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-4 text-sm text-amber-200">
            Sonuç için satış fiyatı ve maliyet girin.
          </p>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div
                className={`rounded-xl border p-3 ${
                  selected.netProfit > 0
                    ? "border-emerald-400/30 bg-emerald-500/10"
                    : "border-amber-400/30 bg-amber-500/10"
                }`}
              >
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Net kâr / birim</p>
                <p className="mt-1 text-xl font-bold">{formatUsd(selected.netProfit)}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Marj</p>
                <p className="mt-1 text-xl font-bold">%{selected.marginPct}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Kanal gideri</p>
                <p className="mt-1 text-xl font-bold">{formatUsd(selected.fees)}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Başabaş fiyat</p>
                <p className="mt-1 text-xl font-bold">{formatUsd(selected.breakEvenPrice)}</p>
              </div>
            </div>

            <p className="mt-3 text-xs text-muted-foreground">
              {breakEvenRoas
                ? `Kırılma noktası ROAS: ${breakEvenRoas} · Bu kanalda her satış ${formatUsd(selected.netProfit)} bırakır.`
                : "Bu fiyat ve maliyetle kâr yok. Fiyatı yükseltin, maliyeti düşürün veya daha düşük komisyonlu kanal seçin."}
            </p>

            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                  <th className="py-1.5">Kanal</th>
                  <th className="py-1.5 text-right">Net kâr</th>
                  <th className="py-1.5 text-right">Marj</th>
                </tr>
              </thead>
              <tbody>
                {plan.rows.map((row) => (
                  <tr
                    key={row.id}
                    className={`border-t border-white/10 ${
                      row.id === selected.id ? "font-semibold text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    <td className="py-1.5">{row.label}</td>
                    <td className="py-1.5 text-right font-mono">{formatUsd(row.netProfit)}</td>
                    <td className="py-1.5 text-right font-mono">%{row.marginPct}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[11px] text-muted-foreground/70">
              Oranlar kanalların yayınlanmış komisyonlarına dayanan modeldir; kargo, iade ve reklam sizin
              ölçümünüze göre değişir.
            </p>
          </div>
        )}
      </section>

      {valid && (
        <div className="mt-4">
          <CalculatorLeadForm
            calculator="profit"
            heading="Bu hesabı kaydedelim mi?"
            description="E-posta bırakırsanız kanala göre marj ve fiyatlama rehberlerini göndeririz."
            buttonLabel="Gönder"
            inputs={{
              price: Number(form.price) || 0,
              cost: Number(form.cost) || 0,
              channel: form.channel,
            }}
            result={{ netProfit: selected.netProfit, marginPct: selected.marginPct }}
          />
        </div>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Formül ve varsayımlar</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Net kâr = satış fiyatı − ürün maliyeti − komisyon − kargo − ödeme masrafı − iade rezervi − reklam
          payı. Kanal oranları profilden gelir; aynı ürün her kanalda farklı kâr bırakır.
        </p>
        <div className="mt-4 space-y-2">
          {FAQ.map((item) => (
            <details key={item.q} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <summary className="cursor-pointer text-sm font-semibold">{item.q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link
          to="/tools/landed-cost-calculator"
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          Landed cost hesapla
        </Link>
        <Link to="/blog" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={14} /> Blog yazıları
        </Link>
      </div>
    </div>
  );
}
