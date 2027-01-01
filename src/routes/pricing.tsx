import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Sparkles, Zap, Crown, ArrowRight, ShieldCheck } from "lucide-react";
import { PLANS, USAGE_ROWS, type PlanId } from "@/lib/plans";
import { BrandLogo } from "@/components/brand-logo";
import { useFxRates } from "@/lib/currency";
import { useAuth } from "@/hooks/use-auth";
import { useEntitlements } from "@/hooks/use-entitlements";
import { PricingModal } from "@/components/pricing-modal";
import { ContactBox } from "@/components/contact-box";
import { publicPageHead } from "@/lib/seo";
import { trackMetaEventOnce } from "@/lib/meta-pixel";

export const Route = createFileRoute("/pricing")({
  head: () => {
    const title = "Aroless Fiyatlandırma — Kazandıran Ürün Bulucu Paketleri";
    const description =
      "Aroless paketleri: tüm modüller her pakette açık, fark yalnızca aylık kullanım miktarında. TRY ve USD fiyatlarıyla şeffaf fiyatlandırma.";
    const shared = publicPageHead({ path: "/pricing", title, description });
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...shared.meta,
      ],
      links: shared.links,
    };
  },
  component: PricingPage,
});

type Cur = "USD" | "TRY";

const PLAN_ICON = { Starter: Sparkles, Pro: Zap, Business: Crown } as const;

const MODULE_ROWS = [
  "📚 Library · Dashboard & Karşılaştırma",
  "📦 Sourcing & Factory Hub",
  "📰 E-Com News Explainer",
  "💰 Financial & Cost Engine",
  "🚀 Growth & Market AI",
  "📡 Multi-Platform Trend Radar",
  "📝 Listing & Conversion Studio",
  "🧠 14'lü AI Konsey",
  "📈 Büyüme Suite",
  "👥 Müşteri Simülasyonu",
];

const FAQ = [
  {
    q: "Modüller pakete göre kilitli mi?",
    a: "Hayır. On modülün tamamı her pakette açıktır; paketler yalnızca aylık kullanım miktarında (kredi ve araç çalıştırma hakkı) farklılaşır.",
  },
  {
    q: "Kredi nedir?",
    a: "Her Ürün Bulucu araması veya derin analiz bir kredi harcar. Kalan kredini ayarlar sayfasındaki kullanım günlüğünden takip edebilirsin.",
  },
  {
    q: "İstediğim zaman iptal edebilir miyim?",
    a: "Evet. Abonelik dönem sonuna kadar aktif kalır, otomatik yenileme durur. Tüketici iseniz 14 günlük cayma hakkınız ve yasal iade haklarınız saklıdır.",
  },
  {
    q: "Tüketici olarak hangi haklara sahibim?",
    a: "6502 sayılı Kanun kapsamında 14 günlük cayma hakkınız, ayıplı hizmet ve iade haklarınız bulunur. Ayrıntılar Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi'nde; onaylar ödeme öncesinde ayrıca alınır.",
  },
  {
    q: "TRY fiyatı nasıl hesaplanıyor?",
    a: "Tahsilat USD üzerinden yapılır; TRY tutarı güncel kur ile bilgilendirme amaçlı gösterilir.",
  },
  { q: "Krediler devrediyor mu?", a: "Aylık krediler dönem başında yenilenir; devretmez." },
  {
    q: "Tek seferlik kredi satıyor musunuz?",
    a: "Hayır. Tek satış modelimiz Starter, Pro ve Business aylık paketleridir.",
  },
];

function PricingPage() {
  const { data } = useFxRates();
  const { user, loading: authLoading } = useAuth();
  const { tier, loading: entLoading } = useEntitlements();
  const nav = useNavigate();
  const currentPlan: PlanId | null =
    tier === "Starter" || tier === "Pro" || tier === "Business" ? tier : null;
  const [cur, setCur] = useState<Cur>("USD");
  // Seçilen paket için ödeme modalı. Tek ödeme yolu (PricingModal) yeniden
  // kullanılır; /pricing eski sürümde yalnız /auth'a yönlendiriyordu ve
  // buradan satın almak MÜMKÜN DEĞİLDİ.
  const [checkoutPlan, setCheckoutPlan] = useState<PlanId | null>(null);

  // Fiyatları görüntüleyenler, Meta tarafında yeniden pazarlama kitlesine girer.
  // Aynı sayfa kısa sürede yeniden çizilirse (StrictMode / route yeniden
  // mount) 30 dakika içinde ikinci kez gönderilmez.
  useEffect(() => {
    trackMetaEventOnce("ViewContent:Pricing", 30 * 60_000, "ViewContent", {
      content_name: "Pricing",
      content_type: "product",
    });
  }, []);

  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      const lang = navigator.language || "";
      if (tz.includes("Istanbul") || lang.toLowerCase().startsWith("tr")) setCur("TRY");
    } catch {
      /* varsayılan USD */
    }
  }, []);

  const rate = cur === "TRY" ? (data?.rates?.TRY ?? 34.2) : 1;
  // Tek satış modeli aylık aboneliktir; yıllık plan gerçek bir Paddle fiyatına
  // bağlı olmadığı için kaldırıldı (kullanıcıya alınamayacak bir seçenek
  // gösteriyordu).
  const price = (usd: number) => {
    const v = usd * rate;
    if (v === 0) return cur === "TRY" ? "₺0" : "$0";
    return new Intl.NumberFormat(cur === "TRY" ? "tr-TR" : "en-US", {
      style: "currency",
      currency: cur,
      maximumFractionDigits: 0,
    }).format(v);
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Aroless",
    description: "Yapay zekâ destekli kazandıran ürün bulucu ve e-ticaret araştırma platformu.",
    offers: PLANS.map((p) => ({
      "@type": "Offer",
      name: p.label,
      price: p.usd,
      priceCurrency: "USD",
      category: "SaaS subscription",
    })),
  };

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <BrandLogo />
          {user ? (
            <Link
              to="/dashboard"
              className="rounded-lg border border-white/15 px-3 py-1.5 text-sm font-medium hover:bg-white/5"
            >
              Panele dön
            </Link>
          ) : (
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
            >
              Ücretsiz başla
            </Link>
          )}
        </div>

        <div className="text-center">
          <h1 className="text-balance text-3xl font-extrabold md:text-5xl">
            Şeffaf <span className="text-gradient">fiyatlandırma</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground md:text-base">
            Tüm modüller her pakette açıktır. Paketler sadece aylık kullanım miktarında farklılaşır.
          </p>

          <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-2">
            <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1">
              {(["USD", "TRY"] as Cur[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setCur(c)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${cur === c ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <span className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-muted-foreground">
              Aylık abonelik
            </span>
          </div>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PLANS.map((p) => {
            const Icon = PLAN_ICON[p.id];
            return (
              <div
                key={p.id}
                className={`glass rounded-2xl p-5 sm:p-6 ${p.highlight ? "ring-2 ring-primary/50" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5 text-sm font-semibold">
                    <Icon size={16} className="text-brand" /> {p.label}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {currentPlan === p.id && (
                      <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                        Mevcut plan
                      </span>
                    )}
                    {p.highlight && (
                      <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[11px] font-bold">
                        En popüler
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-4 text-3xl font-extrabold">
                  {price(p.usd)}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">/ay</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-semibold">
                    {p.credits} kredi / ay
                  </span>
                  <span className="rounded-full border border-brand/25 bg-brand/10 px-2 py-0.5 font-semibold text-brand">
                    {p.hydrogen10Runs.toLocaleString("tr-TR")} Hidrojen10 / ay
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-semibold">
                    Tüm modüller açık
                  </span>
                </div>
                <ul className="mt-4 space-y-2 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check size={15} className="mt-0.5 shrink-0 text-brand" />{" "}
                      <span className="text-muted-foreground">{f}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={authLoading || entLoading || currentPlan === p.id}
                  onClick={() => {
                    if (authLoading || entLoading || currentPlan === p.id) return;
                    // Oturum yoksa önce kayıt; kullanıcı bu sayfaya geri döner ve
                    // paketi buradan satın alır. Oturum varsa ödeme doğrudan açılır.
                    if (!user) {
                      void nav({
                        to: "/auth",
                        search: { mode: "signup", redirect: "/pricing" },
                      });
                      return;
                    }
                    setCheckoutPlan(p.id);
                  }}
                  className={`mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${p.highlight ? "bg-primary text-primary-foreground" : "border border-white/15 hover:bg-white/5"}`}
                >
                  {currentPlan === p.id
                    ? "Mevcut planın"
                    : user
                      ? `${p.label} paketini al`
                      : `${p.label} ile başla`}
                  {currentPlan !== p.id && <ArrowRight size={15} />}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs leading-relaxed text-muted-foreground">
          <p>
            <strong className="font-semibold text-foreground">Aylık abonelik:</strong> İptal edilene
            kadar her ay otomatik yenilenir. Ödenecek toplam tutar, uygulanan vergilerle birlikte
            Paddle ödeme ekranında gösterilir; onaylamadan önce kontrol edin.
          </p>
          <p className="mt-2">
            Tüketici iseniz 14 günlük cayma hakkınız ve yasal haklarınız saklıdır. Satın alma
            öncesinde{" "}
            <Link
              to="/legal/$slug"
              params={{ slug: "on-bilgilendirme-formu" }}
              className="font-medium text-foreground underline underline-offset-2 hover:text-[var(--brand,var(--primary))]"
            >
              Ön Bilgilendirme Formu
            </Link>{" "}
            ve{" "}
            <Link
              to="/legal/$slug"
              params={{ slug: "mesafeli-satis-sozlesmesi" }}
              className="font-medium text-foreground underline underline-offset-2 hover:text-[var(--brand,var(--primary))]"
            >
              Mesafeli Satış Sözleşmesi
            </Link>{" "}
            onayı ayrıca alınır.
          </p>
        </div>

        <div className="mt-12 glass rounded-2xl p-6">
          <h2 className="font-semibold">Paketlere göre aylık kullanım</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Modüllerin tamamı her pakette açık; değişen tek şey kullanım miktarı.
          </p>
          {/* Telefon: yatay kaydırılan tablo yerine üç paket kartı. Her değer
              tek sütunda okunur; tablo yalnız md ve üstünde gösterilir. */}
          <div className="mt-4 space-y-3 md:hidden">
            {PLANS.map((p) => (
              <div key={p.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <span className="text-sm font-semibold">{p.label}</span>
                  <span className="text-xs text-muted-foreground">{price(p.usd)}/ay</span>
                </div>
                <dl className="mt-2 space-y-1.5 text-xs">
                  {USAGE_ROWS.map((row) => (
                    <div key={row.key} className="flex items-center justify-between gap-3">
                      <dt className="text-muted-foreground">{row.label}</dt>
                      <dd className="font-semibold tabular-nums">
                        {p[row.key].toLocaleString("tr-TR")}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>

          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="py-2">Kullanım</th>
                  {PLANS.map((p) => (
                    <th key={p.id} className="py-2 text-center">
                      {p.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {USAGE_ROWS.map((row) => (
                  <tr key={row.key} className="border-t border-white/10">
                    <td className="py-2 pr-3 text-muted-foreground">{row.label}</td>
                    {PLANS.map((p) => (
                      <td key={p.id} className="py-2 text-center font-semibold">
                        {p[row.key]}{" "}
                        <span className="text-[10px] font-normal text-muted-foreground">
                          {row.unit}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-8 text-sm font-semibold">Her pakette açık modüller</h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {MODULE_ROWS.map((m) => (
              <div
                key={m}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-muted-foreground"
              >
                <Check size={14} className="shrink-0 text-emerald-400" /> {m}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 grid gap-3 md:grid-cols-2">
          {FAQ.map((f) => (
            <details key={f.q} className="glass rounded-2xl p-4">
              <summary className="cursor-pointer text-sm font-semibold">{f.q}</summary>
              <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs text-muted-foreground">
          <ShieldCheck size={14} /> Ödemeler Paddle üzerinden güvenle işlenir · istediğin zaman
          iptal ·{" "}
          <Link
            to="/legal/$slug"
            params={{ slug: "mesafeli-satis-sozlesmesi" }}
            className="underline underline-offset-2 hover:text-foreground"
          >
            Mesafeli satış koşulları
          </Link>
        </div>

        <ContactBox className="mt-8 max-w-xl" />
      </div>

      <PricingModal
        open={checkoutPlan !== null}
        initialPlan={checkoutPlan}
        onClose={() => setCheckoutPlan(null)}
      />
    </div>
  );
}
