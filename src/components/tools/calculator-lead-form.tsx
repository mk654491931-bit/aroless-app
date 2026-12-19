import { useState } from "react";
import { ArrowRight, Check, Mail } from "lucide-react";
import { saveCalculatorLead } from "@/lib/calculator-leads.functions";

type CalculatorKind = "landed-cost" | "profit";

/** Sunucu yanıt vermezse kullanıcıyı sonsuza kadar bekletmemek için üst sınır. */
const REQUEST_TIMEOUT_MS = 12_000;

const SUPPORT_EMAIL = "destek@aroless.tech";

const LABEL: Record<CalculatorKind, string> = {
  "landed-cost": "Landed cost hesaplayıcı",
  profit: "Kâr hesaplayıcı",
};

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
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
 * Sonuç ekranında e-posta isteği.
 *
 * Kayıt zorunlu değildir: e-posta vermeden de sonuç görünür. Form yalnız
 * sonucun altında çıkar ve gönderim başarısız olursa sonuç ekranı çalışmaya
 * devam eder. Sunucu yanıt vermezse 12 saniye sonra durur ve kullanıcıya
 * e-postayla gönderme bağlantısı verir; kayıt boşa beklemez.
 */
export function CalculatorLeadForm({
  calculator,
  inputs,
  result,
  heading,
  description,
  buttonLabel,
  signupHref,
}: {
  calculator: CalculatorKind;
  inputs: Record<string, number | string>;
  result: Record<string, number | string>;
  heading: string;
  description: string;
  buttonLabel: string;
  /** Kayıt sonrası dönülecek araç bağlantısı (ücretsiz hesaplayıcıdan kayda yönlendirme). */
  signupHref?: string;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");

  const mailtoHref = () => {
    const body = [
      `${LABEL[calculator]} kaydı`,
      "",
      "Girdiler:",
      ...Object.entries(inputs).map(([key, value]) => `- ${key}: ${value}`),
      "",
      "Sonuç:",
      ...Object.entries(result).map(([key, value]) => `- ${key}: ${value}`),
    ].join("\n");
    return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      `${LABEL[calculator]} kaydı`,
    )}&body=${encodeURIComponent(body)}`;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (status === "sending" || status === "done") return;
    setStatus("sending");
    try {
      const response = await withTimeout(
        saveCalculatorLead({
          data: {
            email,
            calculator,
            locale: "tr",
            sourcePath: typeof window === "undefined" ? undefined : window.location.pathname,
            inputs,
            result,
          },
        }),
        REQUEST_TIMEOUT_MS,
      );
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
          disabled={status === "sending"}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
        >
          {status === "sending" ? "Gönderiliyor…" : buttonLabel} <ArrowRight size={15} />
        </button>
      </div>
      <div aria-live="polite">
        {status === "error" && (
          <p className="mt-2 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
            Kayıt şu anda tamamlanamadı. Beklemeye gerek yok: sonucu doğrudan{" "}
            <a className="font-semibold underline" href={mailtoHref()}>
              e-posta ile gönderin
            </a>
            . Girdiğiniz adres formda duruyor.
          </p>
        )}
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        E-posta yalnız bu içerik için kullanılır. İstediğiniz zaman çıkabilirsiniz.
      </p>
      {signupHref && (
        <div className="mt-4 rounded-xl border border-primary/25 bg-primary/[0.06] p-3">
          <p className="text-xs font-semibold tracking-tight">
            Bu hesabı ürün çalışma alanına kaydet
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Ücretsiz hesap aç; aynı ürünle maliyet, liste ve büyüme araçlarına tek akışta devam et.
          </p>
          <a
            href={signupHref}
            className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
          >
            Ücretsiz hesap aç <ArrowRight size={13} />
          </a>
        </div>
      )}
    </form>
  );
}
