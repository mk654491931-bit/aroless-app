import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Ship } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CalculatorLeadForm } from "@/components/tools/calculator-lead-form";
import { formatUsd, landedCostPlan } from "@/lib/tool-calculators";
import { canonicalUrl, publicPageHead, SITE_NAME } from "@/lib/seo";

const TITLE = "Landed Cost Hesaplayıcı — Ücretsiz, kayıt gerekmez | Aroless";
const DESCRIPTION =
  "Ürün fiyatı, navlun, gümrük vergisi ve ek ücretleri girin; birim landed cost, toplam yatırım ve maliyet çarpanını anında görün. Ücretsiz, kayıt gerekmez.";

export const Route = createFileRoute("/tools/landed-cost-calculator")({
  head: () => {
    const shared = publicPageHead({ path: "/tools/landed-cost-calculator", title: TITLE, description: DESCRIPTION });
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
  component: LandedCostPage,
});

const FAQ = [
  {
    q: "Landed cost nedir?",
    a: "Ürünün deponuza girene kadar yaptığı tüm masrafların toplamıdır: mal bedeli, navlun, gümrük vergisi, müşavirlik ve ek ücretler.",
  },
  {
    q: "Neden katalog fiyatı yetmiyor?",
    a: "Katalog fiyatı yalnız mal bedelidir. Navlun ve gümrük eklendiğinde birim maliyet genellikle %25-40 artar ve marj hesabı değişir.",
  },
  {
    q: "Hesaplayıcı kayıt istiyor mu?",
    a: "Hayır. Sonucu görmek için e-posta gerekmez. Sonuç ekranında isterseniz e-posta bırakabilirsiniz.",
  },
  {
    q: "Landed cost çarpanı ne işe yarar?",
    a: "Birim landed cost'un mal bedeline oranıdır. 1,4 çarpanı, ürünün size katalog fiyatının %40 fazlasına mal olduğunu gösterir.",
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

function LandedCostPage() {
  const [form, setForm] = useState({
    unit: "3.20",
    qty: "1000",
    freight: "850",
    duty: "12",
    extra: "150",
  });

  const plan = landedCostPlan({
    unit: form.unit,
    qty: form.qty,
    freight: form.freight,
    dutyPct: form.duty,
    extra: form.extra,
  });

  const valid = plan.qty > 0 && plan.total > 0;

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
    name: "Landed Cost Hesaplayıcı",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    url: canonicalUrl("/tools/landed-cost-calculator") ?? undefined,
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-6" data-no-translate>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppLd) }} />

      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">
          Ana sayfa
        </Link>{" "}
        / <Link to="/tools" className="hover:text-foreground">
          Araçlar
        </Link>{" "}
        / <span className="text-foreground">Landed cost</span>
      </nav>

      <header className="mt-5">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand,var(--primary))]">
          <Ship size={13} /> Ücretsiz hesaplayıcı
        </p>
        <h1 className="mt-2 text-balance text-3xl font-extrabold leading-tight md:text-4xl">
          Landed cost hesaplayıcı
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Mal bedeli, navlun, gümrük ve ek ücretleri girin. Birim maliyeti, toplam yatırımı ve maliyet
          çarpanını anında görün. Kayıt gerekmez.
        </p>
      </header>

      <section className="mt-6 grid gap-3 sm:grid-cols-2">
        <Field label="Birim fiyat (EXW/FOB, $)">
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })}
          />
        </Field>
        <Field label="Adet">
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            step="1"
            value={form.qty}
            onChange={(e) => setForm({ ...form, qty: e.target.value })}
          />
        </Field>
        <Field label="Navlun toplam ($)" hint="Tüm sevkiyat için toplam tutar.">
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={form.freight}
            onChange={(e) => setForm({ ...form, freight: e.target.value })}
          />
        </Field>
        <Field label="Gümrük vergisi (%)" hint="Ürünün HS koduna göre oran.">
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="0.1"
            value={form.duty}
            onChange={(e) => setForm({ ...form, duty: e.target.value })}
          />
        </Field>
        <Field label="Ek ücretler ($)" hint="Müşavirlik, evrak, sigorta, depo.">
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={form.extra}
            onChange={(e) => setForm({ ...form, extra: e.target.value })}
          />
        </Field>
      </section>

      <section aria-live="polite" className="mt-6">
        {!valid ? (
          <p className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-4 text-sm text-amber-200">
            Sonuç için birim fiyat ve adet girin.
          </p>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3">
                <p className="text-[10px] uppercase tracking-wider text-emerald-200/80">Birim landed cost</p>
                <p className="mt-1 text-2xl font-bold">{formatUsd(plan.perUnit)}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Toplam yatırım</p>
                <p className="mt-1 text-2xl font-bold">{formatUsd(plan.total)}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Gümrük vergisi</p>
                <p className="mt-1 text-lg font-semibold">{formatUsd(plan.duty)}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Navlun / birim</p>
                <p className="mt-1 text-lg font-semibold">{formatUsd(plan.freightPerUnit)}</p>
              </div>
            </div>

            <table className="mt-4 w-full text-sm">
              <tbody>
                {[
                  ["Mal bedeli", plan.goods],
                  ["Gümrük vergisi", plan.duty],
                  ["Navlun", plan.freight],
                  ["Ek ücretler", plan.extra],
                  ["Toplam", plan.total],
                ].map(([label, value]) => (
                  <tr key={String(label)} className="border-t border-white/10">
                    <td className="py-1.5 text-muted-foreground">{label}</td>
                    <td className="py-1.5 text-right font-mono">{formatUsd(Number(value))}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="mt-3 text-xs text-muted-foreground">
              Landed çarpanı: <strong className="text-foreground">{plan.effectiveLandedMultiple}×</strong> · Mal
              bedeline göre birim maliyet artışı{" "}
              <strong className="text-foreground">
                %{Math.round((plan.effectiveLandedMultiple - 1) * 100)}
              </strong>
              .
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground/70">
              Hesaplama modeldir; kesin tutar için gümrük müşavirinizin oranını doğrulayın.
            </p>
          </div>
        )}
      </section>

      {valid && (
        <div className="mt-4">
          <CalculatorLeadForm
            calculator="landed-cost"
            heading="Bu hesabı kaydedelim mi?"
            description="E-posta bırakırsanız aynı yöntemle hazırlanan landed cost ve marj rehberlerini göndeririz."
            buttonLabel="Gönder"
            inputs={{
              unit: Number(form.unit) || 0,
              qty: Number(form.qty) || 0,
              freight: Number(form.freight) || 0,
              dutyPct: Number(form.duty) || 0,
              extra: Number(form.extra) || 0,
            }}
            result={{ perUnit: plan.perUnit, total: plan.total }}
          />
        </div>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Landed cost nasıl hesaplanır?</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Formül: <strong className="text-foreground">birim maliyet = (mal bedeli + gümrük + navlun + ek
          ücretler) ÷ adet</strong>. Gümrük vergisi mal bedeli üzerinden hesaplanır. Navlun genellikle tüm
          sevkiyat için verilir; bu yüzden adede bölünür.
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
          to="/tools/profit-calculator"
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          Kâr hesaplayıcıya geç
        </Link>
        <Link to="/blog" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={14} /> Blog yazıları
        </Link>
      </div>
    </div>
  );
}
