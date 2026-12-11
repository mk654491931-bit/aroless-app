/**
 * MAKALE İÇİ MİNİ HESAPLAYICI.
 *
 * NEDEN VAR: makaledeki "Hesabı hemen yap" kutusu yalnız bağlantı veriyordu;
 * okuyucu yazıdan çıkıp tam sayfaya gidiyordu. Bu kutu aynı formülü yazının
 * içinde çalıştırır: girdileri yazan okuyucu birim landed cost'u anında görür.
 * Tam hesaplayıcı (döküm, e-posta, SSS) hâlâ alttaki bağlantıda durur.
 *
 * FORMÜL TEK KAYNAKTAN: `landedCostPlan` — tam sayfa ile aynı hesap. İki yerde
 * ayrı formül tutmak, iki farklı sonuç üretme riski demekti.
 *
 * ÇEVİRİ: makale sayfaları `data-no-translate` taşıdığı için DOM çeviri katmanı
 * bu metinlere dokunmaz; etiketler üç dilde burada yazılır.
 */
import { useMemo, useState } from "react";
import { ArrowRight, Calculator } from "lucide-react";
import { formatUsd, landedCostPlan } from "@/lib/tool-calculators";
import type { BlogLocale } from "@/lib/blog/locales";

const COPY: Record<
  BlogLocale,
  {
    title: string;
    note: string;
    unit: string;
    qty: string;
    freight: string;
    duty: string;
    perUnit: string;
    total: string;
    multiple: string;
    full: string;
    invalid: string;
  }
> = {
  tr: {
    title: "Hızlı hesap: birim landed cost",
    note: "Değerleri değiştirin, sonuç anında güncellenir. Kayıt gerekmez.",
    unit: "Birim fiyat ($)",
    qty: "Adet",
    freight: "Navlun ($)",
    duty: "Gümrük (%)",
    perUnit: "Birim maliyet",
    total: "Toplam",
    multiple: "Mal bedeline göre",
    full: "Dökümle birlikte tam hesaplayıcı",
    invalid: "Sonuç için birim fiyat ve adet girin.",
  },
  en: {
    title: "Quick check: landed cost per unit",
    note: "Change the values and the result updates. No sign-up.",
    unit: "Unit price ($)",
    qty: "Quantity",
    freight: "Freight ($)",
    duty: "Duty (%)",
    perUnit: "Cost per unit",
    total: "Total",
    multiple: "Versus goods cost",
    full: "Open the full calculator",
    invalid: "Enter a unit price and a quantity to see the result.",
  },
  es: {
    title: "Cálculo rápido: coste real por unidad",
    note: "Cambia los valores y el resultado se actualiza. Sin registro.",
    unit: "Precio unitario ($)",
    qty: "Cantidad",
    freight: "Flete ($)",
    duty: "Arancel (%)",
    perUnit: "Coste por unidad",
    total: "Total",
    multiple: "Frente al coste de mercancía",
    full: "Abrir la calculadora completa",
    invalid: "Introduce precio unitario y cantidad para ver el resultado.",
  },
};

export function InlineCalculator({ locale }: { locale: BlogLocale }) {
  const copy = COPY[locale];
  const [form, setForm] = useState({ unit: "3.20", qty: "1000", freight: "850", duty: "12" });

  const plan = useMemo(
    () =>
      landedCostPlan({
        unit: form.unit,
        qty: form.qty,
        freight: form.freight,
        dutyPct: form.duty,
        extra: "0",
      }),
    [form],
  );

  const valid = plan.qty > 0 && plan.total > 0;

  const field = (
    label: string,
    key: keyof typeof form,
    step = "0.01",
    inputMode: "decimal" | "numeric" = "decimal",
  ) => (
    <label className="block">
      <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </span>
      <input
        type="number"
        inputMode={inputMode}
        min={0}
        step={step}
        value={form[key]}
        onChange={(event) => setForm({ ...form, [key]: event.target.value })}
        className="mt-1 h-8 w-full appearance-none rounded-lg border border-input bg-background px-2 text-sm tabular-nums outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
    </label>
  );

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-4">
      <p className="flex items-center gap-1.5 text-xs font-semibold">
        <Calculator size={13} className="text-primary" /> {copy.title}
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{copy.note}</p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {field(copy.unit, "unit")}
        {field(copy.qty, "qty", "1", "numeric")}
        {field(copy.freight, "freight")}
        {field(copy.duty, "duty", "0.1")}
      </div>

      {valid ? (
        <div className="mt-3 rounded-xl border border-primary/25 bg-primary/[0.07] p-3">
          <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">{copy.perUnit}</p>
          <p className="mt-0.5 text-2xl font-extrabold tracking-tight tabular-nums">
            {formatUsd(plan.perUnit)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {copy.total} {formatUsd(plan.total)} · {copy.multiple} +%
            {Math.round((plan.effectiveLandedMultiple - 1) * 100)}
          </p>
        </div>
      ) : (
        <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-700 dark:text-amber-300">
          {copy.invalid}
        </p>
      )}

      <a
        href="/tools/landed-cost-calculator"
        className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
      >
        {copy.full} <ArrowRight size={12} />
      </a>
    </div>
  );
}
