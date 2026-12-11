import { useState } from "react";
import { ArrowRight, Check, Mail } from "lucide-react";
import { saveCalculatorLead } from "@/lib/calculator-leads.functions";

type CalculatorKind = "landed-cost" | "profit";

/**
 * Sonuç ekranında e-posta isteği.
 *
 * Kayıt zorunlu değildir: e-posta vermeden de sonuç görünür. Form yalnız
 * sonucun altında çıkar ve gönderim başarısız olursa sonuç ekranı çalışmaya
 * devam eder.
 */
export function CalculatorLeadForm({
  calculator,
  inputs,
  result,
  heading,
  description,
  buttonLabel,
}: {
  calculator: CalculatorKind;
  inputs: Record<string, number | string>;
  result: Record<string, number | string>;
  heading: string;
  description: string;
  buttonLabel: string;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (status === "sending" || status === "done") return;
    setStatus("sending");
    try {
      const response = await saveCalculatorLead({
        data: {
          email,
          calculator,
          locale: "tr",
          sourcePath: typeof window === "undefined" ? undefined : window.location.pathname,
          inputs,
          result,
        },
      });
      setStatus(response.ok ? "done" : "error");
    } catch {
      setStatus("error");
    }
  };

  if (status === "done") {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.08] p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-500/15">
            <Check size={14} />
          </span>
          Kaydınız alındı
        </p>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Hesaplama yöntemini ve yeni rehberleri bu adrese göndereceğiz.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-border/70 bg-card p-5">
      <p className="flex items-center gap-2 text-sm font-semibold tracking-tight">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-primary/10 text-primary">
          <Mail size={13} />
        </span>
        {heading}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{description}</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="ornek@eposta.com"
          aria-label="E-posta adresi"
          className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
        >
          {status === "sending" ? "Gönderiliyor…" : buttonLabel} <ArrowRight size={15} />
        </button>
      </div>
      {status === "error" && (
        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
          Kayıt alınamadı. Sonuç ekranı çalışmaya devam eder; tekrar deneyebilirsiniz.
        </p>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        E-posta yalnız bu içerik için kullanılır. İstediğiniz zaman çıkabilirsiniz.
      </p>
    </form>
  );
}
