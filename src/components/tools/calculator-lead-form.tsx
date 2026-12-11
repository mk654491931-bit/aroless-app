import { useState } from "react";
import { ArrowRight, Check, Mail } from "lucide-react";
import { saveCalculatorLead } from "@/lib/calculator-leads.functions";

type CalculatorKind = "landed-cost" | "profit";

/**
 * Sonuç ekranında e-posta isteği.
 *
 * NEDEN BURADA: blog yazılarından gelen okuyucu hesabı yapar, sonucu görür ve
 * listeye buradan girer. Kayıt zorunlu değildir; e-posta vermeden de sonucu
 * görür. Form yalnız sonucun altında çıkar.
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
      <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
          <Check size={16} /> Kaydınız alındı
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Hesaplama yöntemini ve yeni rehberleri bu adrese göndereceğiz.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Mail size={16} /> {heading}
      </p>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="ornek@eposta.com"
          aria-label="E-posta adresi"
          className="w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 text-sm outline-none focus:border-white/35"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {status === "sending" ? "Gönderiliyor…" : buttonLabel} <ArrowRight size={15} />
        </button>
      </div>
      {status === "error" && (
        <p className="mt-2 text-xs text-amber-400">
          Kayıt alınamadı. Sonuç ekranı çalışmaya devam eder; tekrar deneyebilirsiniz.
        </p>
      )}
      <p className="mt-3 text-[11px] text-muted-foreground">
        E-posta yalnız bu içerik için kullanılır. İstediğiniz zaman çıkabilirsiniz.
      </p>
    </form>
  );
}
