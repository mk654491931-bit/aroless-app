import { Mail } from "lucide-react";

/** Destek iletişim e-postası — tek kaynak. */
export const SUPPORT_EMAIL = "mk65449191@gmail.com";

/**
 * Kullanıcıya görünür iletişim kutusu: sorun, ödeme/iade veya hesap
 * sorusunda doğrudan e-posta ile ulaşabilir. Destek panelinde ve sayfa
 * alt bilgisinde gösterilir.
 */
export function ContactBox({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded-xl border border-border bg-card/60 p-3.5 text-xs ${className}`}
      data-testid="contact-box"
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--brand,var(--primary))]/15 text-[var(--brand,var(--primary))]">
          <Mail className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-foreground">Bir sorun mu yaşıyorsun?</p>
          <p className="mt-0.5 leading-relaxed text-muted-foreground">
            Ödeme, iade, abonelik veya hesap sorununda bize e-posta ile ulaş. Talepleri en geç 30
            gün içinde yanıtlarız.
          </p>
          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Aroless Destek")}`}
            className="mt-2 inline-flex max-w-full items-center gap-1.5 break-all font-medium text-[var(--brand,var(--primary))] underline underline-offset-2 hover:text-foreground"
          >
            {SUPPORT_EMAIL}
          </a>
        </div>
      </div>
    </div>
  );
}
