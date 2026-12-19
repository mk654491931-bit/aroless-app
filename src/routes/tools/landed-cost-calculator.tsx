import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Calculator, Lock, Ship, Zap } from "lucide-react";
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
      <span className="text-xs font-medium text-foreground/80">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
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
        <span className="font-medium text-foreground">Landed cost</span>
      </nav>

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          <Ship size={12} className="text-primary" /> Ücretsiz hesaplayıcı
        </p>
        <h1 className="mt-4 text-balance text-3xl font-extrabold leading-[1.1] tracking-tight md:text-4xl">
          Landed cost hesaplayıcı
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
          Mal bedeli, navlun, gümrük ve ek ücretleri girin. Birim maliyeti, toplam yatırımı ve maliyet
          çarpanını anında görün.
        </p>
        <ul className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
          <li className="inline-flex items-center gap-1.5">
            <Zap size={12} className="text-emerald-500" /> Anında sonuç
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Lock size={12} className="text-emerald-500" /> Kayıt gerekmez
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Calculator size={12} className="text-primary" /> Formül açık
          </li>
        </ul>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <section className="rounded-2xl border border-border/70 bg-card p-5 md:p-6">
          <h2 className="text-sm font-semibold tracking-tight">Girdiler</h2>
          <p className="mt-1 text-xs text-muted-foreground">Tutarlar ABD doları cinsindendir.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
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
          </div>
          <p className="mt-5 rounded-xl border border-border/60 bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
            Sonuçlar yazarken güncellenir. Hesaplama bir modeldir; kesin tutar için gümrük müşavirinizin
            oranını doğrulayın.
          </p>
        </section>

        <div className="lg:sticky lg:top-24">
          <section aria-live="polite" className="rounded-2xl border border-border/70 bg-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight">Sonuç</h2>
              <span className="rounded-full border border-border/70 bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                USD
              </span>
            </div>

            {!valid ? (
              <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                Sonuç için birim fiyat ve adet girin.
              </p>
            ) : (
              <>
                <div className="mt-4 rounded-xl border border-primary/25 bg-primary/[0.07] p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Birim landed cost
                  </p>
                  <p className="mt-1 text-3xl font-extrabold tracking-tight">{formatUsd(plan.perUnit)}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Mal bedeline göre %{Math.round((plan.effectiveLandedMultiple - 1) * 100)} artış ·{" "}
                    {plan.effectiveLandedMultiple}× çarpan
                  </p>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                    <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Toplam yatırım</dt>
                    <dd className="mt-0.5 text-lg font-bold">{formatUsd(plan.total)}</dd>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                    <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Gümrük</dt>
                    <dd className="mt-0.5 text-lg font-bold">{formatUsd(plan.duty)}</dd>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                    <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Navlun / birim</dt>
                    <dd className="mt-0.5 text-lg font-bold">{formatUsd(plan.freightPerUnit)}</dd>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                    <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">Adet</dt>
                    <dd className="mt-0.5 text-lg font-bold">{plan.qty.toLocaleString("tr-TR")}</dd>
                  </div>
                </dl>

                <table className="mt-4 w-full text-[13px]">
                  <tbody>
                    {[
                      ["Mal bedeli", plan.goods],
                      ["Gümrük vergisi", plan.duty],
                      ["Navlun", plan.freight],
                      ["Ek ücretler", plan.extra],
                    ].map(([label, value]) => (
                      <tr key={String(label)} className="border-t border-border/60">
                        <td className="py-1.5 text-muted-foreground">{label}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums">{formatUsd(Number(value))}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-border/60 font-semibold">
                      <td className="py-2">Toplam</td>
                      <td className="py-2 text-right font-mono tabular-nums">{formatUsd(plan.total)}</td>
                    </tr>
                  </tbody>
                </table>
              </>
            )}
          </section>

          {valid && (
            <div className="mt-4">
              <CalculatorLeadForm
                calculator="landed-cost"
                heading="Bu hesabı kaydedelim mi?"
                description="E-posta bırakırsanız aynı yöntemle hazırlanan landed cost ve marj rehberlerini göndeririz."
                buttonLabel="Gönder"
                signupHref={`/auth?mode=signup&redirect=${encodeURIComponent("/tools/finance#landed-cost")}`}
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
        </div>
      </div>

      <section className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Landed cost nasıl hesaplanır?</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Formül:{" "}
            <strong className="text-foreground">
              birim maliyet = (mal bedeli + gümrük + navlun + ek ücretler) ÷ adet
            </strong>
            . Gümrük vergisi mal bedeli üzerinden hesaplanır. Navlun genellikle tüm sevkiyat için verilir; bu
            yüzden adede bölünür.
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
            Birim maliyeti bulduysan satış fiyatına göre net kârı ve marjı hesapla.
          </p>
          <Link
            to="/tools/profit-calculator"
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Kâr hesaplayıcıya geç <ArrowRight size={15} />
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
