import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Sparkles, Loader2, BellRing, Coins, CircleSlash } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { LANGUAGES, activeLang, changeAppLanguage } from "@/lib/i18n";
import { getFullProfile, updateProfilePrefs } from "@/lib/analysis.functions";
import {
  reconcileMySubscription,
  getMySubscription,
  cancelMySubscription,
} from "@/lib/paddle.functions";
import { useSubscriptionConfirmation } from "@/lib/subscription-confirmation";
import { subscriptionCancelView, formatSubscriptionEnd } from "@/lib/subscription-cancel";
import { clearPlanPurchasePending } from "@/lib/plan-sync";
import { creditBalances, creditBreakdownLabel } from "@/lib/credits";
import { planLabelFor } from "@/lib/plan-usage";
import { LanguageSwitcher } from "@/components/language-switcher";
import { PlanUsageTable } from "@/components/plan-usage-table";
import { HuggingFacePanel } from "@/components/huggingface-panel";
import { ReferralPanel } from "@/components/referral-panel";
import { AffiliatePanel } from "@/components/affiliate-panel";
import { SupportPanel } from "@/components/support-panel";
import { AccountDataPanel } from "@/components/account-data-panel";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const CURRENCIES = ["USD", "EUR", "TRY", "SAR", "GBP"] as const;

export const Route = createFileRoute("/settings")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { paid?: 1 } => {
    // `successUrl` her ödemede `/settings?paid=1` ile buraya yönlendirir.
    // Ölçülen hata: router `paid=1` değerini NUMBER olarak ayrıştırıyor; yalnız
    // string kabul etmek değeri sessizce undefined yapıyor ve ödeme sonrası
    // doğrulama hiç başlamıyordu. Değeri sayı 1 olarak sabitle: string döndürmek
    // adresi `?paid=%221%22` yapıyordu.
    const raw = search["paid"];
    return { paid: raw === 1 || raw === "1" ? 1 : undefined };
  },
  head: () => ({
    meta: [
      { title: "Settings — Aroless" },
      {
        name: "description",
        content: "Manage your language, currency, notifications, and subscription.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language || "tr";
  const nav = useNavigate();
  const { user, loading } = useAuth();
  const qc = useQueryClient();
  const profileFn = useServerFn(getFullProfile);
  const reconcileMySubscriptionFn = useServerFn(reconcileMySubscription);
  const mySubscriptionFn = useServerFn(getMySubscription);
  const cancelSubscriptionFn = useServerFn(cancelMySubscription);
  const updateFn = useServerFn(updateProfilePrefs);
  const search = Route.useSearch();

  useEffect(() => {
    if (!loading && !user)
      nav({
        to: "/auth",
        search: { redirect: `${window.location.pathname}${window.location.search}` },
      });
  }, [user, loading, nav]);

  const profQ = useQuery({
    // Jetonlar için TEK anahtar: üst bardaki rozetle aynı önbelleği paylaşır,
    // aksi halde ayarlar sayfası eski bir sayı gösterebiliyordu.
    queryKey: ["profile", user?.id],
    queryFn: () => profileFn(),
    enabled: !!user,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });
  const [notifications, setNotifications] = useState<boolean>(true);
  const [currency, setCurrency] = useState("USD");

  /**
   * `?paid=1` geldiyse Paddle ödeme sonrası buraya yönlendirdi demektir.
   *
   * Ölçülen hata: bu bilgi hiç kullanılmadığı için kullanıcı ödemesini yapar,
   * bu sayfaya döner ve “abonelik başlatıldı” geri bildirimi hiç görmez —
   * paket de webhook'un yazması gerektiği için saniyeler içinde “Free” görünür.
   * Artık ödeme sonrası akış burada doğrulanır ve kullanıcıya gerçek durum
   * söylenir (doğrulanamadıysa “başladı” YOK, dürüstçe uyarı var).
   */
  const justPaid = search.paid === 1;
  const confirmation = useSubscriptionConfirmation({
    enabled: justPaid && !loading && !!user,
    tier: profQ.data?.subscription_tier,
    refetch: profileFn,
    // Webhook gecikirse/kaçarsa Paddle'ın kendi kaydından yazdır — kullanıcı
    // "Paddle başladı diyor ama uygulamada başlamıyor" durumunda kalmasın.
    reconcile: async () => {
      const res = await reconcileMySubscriptionFn();
      return res.ok ? res.tier : null;
    },
    onConfirmed: () => {
      clearPlanPurchasePending();
      void qc.invalidateQueries({ queryKey: ["profile"] });
      void qc.invalidateQueries({ queryKey: ["plan-usage"] });
      // Abonelik yönetimi kartı ayrı anahtar kullanır; tazelenmezse paket
      // "Starter" görünürken altında "ücretli aboneliğin yok" yazıyordu.
      void qc.invalidateQueries({ queryKey: ["my-subscription"] });
      toast.success("Aboneliğin başlatıldı!");
      // `paid=1` temizlenir: sayfa yenilenirse doğrulama tekrar tetiklenmez.
      nav({ to: "/settings", search: {} as never, replace: true });
    },
    onTimeout: () => {
      void qc.invalidateQueries({ queryKey: ["profile"] });
      toast.warning(
        "Ödemen kaydedildi ama paket henüz doğrulanamadı. Birkaç saniye içinde görünmezse sayfayı yenile.",
      );
    },
  });

  useEffect(() => {
    if (profQ.data) {
      setNotifications(profQ.data.notifications_enabled ?? true);
      setCurrency(profQ.data.currency ?? "USD");
    }
  }, [profQ.data]);

  const save = useMutation({
    mutationFn: (v: { language?: string; currency?: string; notifications_enabled?: boolean }) =>
      updateFn({ data: v }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  /**
   * `cancel_at_period_end` abonelik defterinde tutulur (profil aynasında yok),
   * bu yüzden durum ayrı okunur. İptal düğmesi buna göre gösterilir.
   */
  const subQ = useQuery({
    queryKey: ["my-subscription", user?.id],
    queryFn: () => mySubscriptionFn(),
    enabled: !!user,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });

  const cancelSub = useMutation({
    mutationFn: () => cancelSubscriptionFn(),
    onSuccess: (res) => {
      if (!res.ok) {
        const byReason: Record<string, string> = {
          not_configured: "Ödeme sağlayıcısı yapılandırılmamış. Lütfen destek ile iletişime geç.",
          no_customer: "Paddle'da bu hesaba bağlı bir müşteri kaydı bulunamadı.",
          no_live_subscription: "İptal edilecek etkin bir abonelik bulunamadı.",
          already_ended: "Bu abonelik zaten sona ermiş.",
          api_failed: res.message ?? "Paddle iptal isteğini reddetti.",
        };
        toast.error(byReason[res.reason] ?? "Abonelik iptal edilemedi.");
        return;
      }
      void qc.invalidateQueries({ queryKey: ["my-subscription"] });
      void qc.invalidateQueries({ queryKey: ["profile"] });
      const end = formatSubscriptionEnd(res.periodEnd, locale);
      toast.success(
        end
          ? `Abonelik ${end} tarihinde sona erecek. Bu tarihten sonra tahsilat yapılmayacak.`
          : "Abonelik dönem sonunda yenilenmeyecek.",
      );
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const subView = subscriptionCancelView({
    tier: subQ.data?.tier ?? profQ.data?.subscription_tier,
    status: subQ.data?.status,
    cancelAtPeriodEnd: subQ.data?.cancelAtPeriodEnd,
    currentPeriodEnd: subQ.data?.currentPeriodEnd,
  });
  const endLabel = formatSubscriptionEnd(subView.endsAt, locale);
  const balances = creditBalances(profQ.data);
  const isFreePlan = planLabelFor(profQ.data?.subscription_tier) === "Free";

  if (loading || !user)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  return (
    <div className="min-h-screen">
      <header className="border-b border-white/10 glass sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-3 py-3 flex items-center justify-between gap-2 sm:px-4 sm:gap-3">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg glow bg-gradient-to-br from-brand to-brand-2 flex items-center justify-center">
              <Sparkles size={18} className="text-white" />
            </div>
            <div className="font-bold">{t("settings")}</div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs hover:bg-white/10 sm:px-3"
              aria-label="Geri"
            >
              <ArrowLeft size={14} /> <span className="hidden sm:inline">Back</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-3 py-6 space-y-4 sm:px-4 sm:py-8 sm:space-y-5">
        <section className="glass rounded-2xl p-5">
          <h2 className="font-semibold mb-1">Kullanıcı kimliğiniz</h2>
          <p className="text-xs text-muted-foreground mb-3">
            Destek taleplerinde bu 8 haneli kimliği paylaşın. E-posta adresinizi paylaşmanız
            gerekmez.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 font-mono text-base tracking-[0.2em] sm:text-lg sm:tracking-[0.3em]">
              {(profQ.data as { public_id?: string | null } | undefined)?.public_id ?? "--------"}
            </code>
            <button
              type="button"
              onClick={() => {
                const id = (profQ.data as { public_id?: string | null } | undefined)?.public_id;
                if (!id) return;
                navigator.clipboard.writeText(id).then(
                  () => toast.success("Kimlik kopyalandı"),
                  () => toast.error("Kopyalanamadı"),
                );
              }}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs hover:bg-white/10"
            >
              Kopyala
            </button>
          </div>
        </section>

        <section className="glass rounded-2xl p-5">
          <h2 className="font-semibold mb-3">{t("language")}</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {LANGUAGES.map((l) => {
              // Normalize edilmiş aktif dil: "en-US" gibi locale'ler de doğru işaretlenir.
              const on = activeLang() === l.code;
              return (
                <button
                  key={l.code}
                  onClick={() => {
                    // Tek giriş noktası: <html lang/dir>, DOM sözlüğü, başlık/meta
                    // ve sayfa yeniden çizimi __root'taki languageChanged ile yayılır.
                    changeAppLanguage(l.code);
                    save.mutate({ language: l.code });
                  }}
                  className={`rounded-lg border px-3 py-2.5 text-sm text-start flex items-center gap-2 transition ${on ? "border-brand bg-gradient-to-r from-brand/20 to-brand-2/20" : "border-white/10 bg-white/5 hover:bg-white/10"}`}
                >
                  <span className="text-lg">{l.flag}</span> {l.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="glass rounded-2xl p-5">
          <h2 className="font-semibold mb-3">{t("currency")}</h2>
          <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
            {CURRENCIES.map((c) => {
              const on = currency === c;
              return (
                <button
                  key={c}
                  onClick={() => {
                    setCurrency(c);
                    save.mutate({ currency: c });
                  }}
                  className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition ${on ? "border-brand bg-gradient-to-r from-brand/20 to-brand-2/20" : "border-white/10 bg-white/5 hover:bg-white/10"}`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </section>

        <HuggingFacePanel />

        <section className="glass rounded-2xl p-5">
          <h2 className="font-semibold mb-3 flex items-center gap-2">
            <BellRing size={16} /> {t("notifications")}
          </h2>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) => {
                setNotifications(e.target.checked);
                save.mutate({ notifications_enabled: e.target.checked });
              }}
              className="h-4 w-4 rounded accent-brand"
            />
            <span className="text-sm">Enable product & billing notifications</span>
          </label>
        </section>

        <section className="glass rounded-2xl p-5">
          <h2 className="font-semibold mb-3 flex items-center gap-2">
            <Coins size={16} /> {t("subscription")}
          </h2>
          {/* Ödeme sonrası dönüş: doğrulama sürerken gerçek durum gösterilir.
              Ölçülen hata: kullanıcı buraya boş bir sayfaya düşüyor ve “abonelik
              başlatıldı” geri bildirimini hiç görmiyordu. */}
          {confirmation.status === "pending" && (
            <div className="mb-3 flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm">
              <Loader2 className="size-4 animate-spin" />
              Ödemen alındı — aboneliğin aktifleşmesi doğrulanıyor…
            </div>
          )}
          {confirmation.status === "confirmed" && (
            <div className="mb-3 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-3 py-2 text-sm">
              Aboneliğin başlatıldı. Kredilerin tanımlandı.
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 md:grid-cols-3">
            <Info label="Email" value={profQ.data?.email ?? "—"} />
            <Info label="Plan" value={planLabelFor(profQ.data?.subscription_tier)} />
            <Info
              label={t("credits")}
              value={
                isFreePlan
                  ? `${balances.total} (${creditBreakdownLabel(balances)})`
                  : String(balances.total)
              }
            />
          </div>

          {/* AYLIK KULLANIM TABLOSU — ölçülen boşluk: paket hakları (araç /
              konsey / radar) hiçbir yerde tablo olarak görünmüyordu; kullanıcı
              yalnız sol bardaki küçük şeritte "3/30" gibi bir sayı görüyor,
              "aylık hakkım ne, ne kadar kaldı?" sorusunu yanıtlayamıyordu. */}
          <PlanUsageTable
            tier={profQ.data?.subscription_tier}
            credits={profQ.data?.credits}
            finderCredits={profQ.data?.finder_credits}
          />

          {/* ABONELİK YÖNETİMİ — iptal DÖNEM SONUNDA yürürlüğe girer:
              bu ayın ücreti iade edilmez, gelecek ay tahsilat yapılmaz. */}
          {subQ.isLoading ? (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Abonelik durumu yükleniyor…
            </div>
          ) : subView.state === "scheduled" ? (
            <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm">
              <div className="flex items-center gap-2 font-medium">
                <CircleSlash size={16} /> Abonelik iptal edildi
              </div>
              <p className="mt-1 text-muted-foreground">
                {endLabel
                  ? `${endLabel} tarihine kadar tüm özellikler açık kalır.`
                  : "Dönem sonuna kadar tüm özellikler açık kalır."}{" "}
                Bu tarihten sonra tahsilat yapılmaz. Kullanılan dönem için ödenen ücret, yasal cayma
                ve tüketici hakları saklı kalmak kaydıyla iade edilmez.
              </p>
            </div>
          ) : subView.state === "past_due" ? (
            <div className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm">
              <div className="font-medium">Ödeme alınamadı</div>
              <p className="mt-1 text-muted-foreground">
                Paddle ödemeyi yeniden deneyecek. Denemeleri durdurmak için aboneliği iptal
                edebilirsin; dönem sonuna kadar erişimin açık kalır.
              </p>
              {subView.canCancel && (
                <div className="mt-3">
                  <CancelSubscriptionButton
                    pending={cancelSub.isPending}
                    endLabel={endLabel}
                    onConfirm={() => cancelSub.mutate()}
                  />
                </div>
              )}
            </div>
          ) : subView.state === "active" ? (
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="font-medium">Abonelik aktif</div>
                <p className="mt-1 text-muted-foreground">
                  {endLabel
                    ? `Sıradaki tahsilat: ${endLabel}.`
                    : "Dönem sonunda otomatik yenilenir."}{" "}
                  İptal etmezsen ödeme alınmaya devam eder.
                </p>
              </div>
              {subView.canCancel && (
                <CancelSubscriptionButton
                  pending={cancelSub.isPending}
                  endLabel={endLabel}
                  onConfirm={() => cancelSub.mutate()}
                />
              )}
            </div>
          ) : subView.state === "ended" ? (
            <div className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-muted-foreground">
              Aboneliğin sona erdi. Yeniden başlatmak için bir paket seçebilirsin.
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-muted-foreground">
              Ücretli aboneliğin yok. Paketler tüm modülleri açar.
            </div>
          )}

          <Link
            to="/pricing"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/10"
          >
            Paketleri gör
          </Link>
        </section>

        <ReferralPanel />
        <AffiliatePanel />
        <SupportPanel />
        <AccountDataPanel />
      </main>
    </div>
  );
}

/**
 * Onaylı iptal düğmesi. Onay metni ürün kuralını AÇIKÇA söyler: bu ayın
 * ücreti iade edilmez, gelecek ay tahsilat yapılmaz, erişim dönem sonuna kadar
 * sürer. Kullanıcı ne olduğunu bilmeden iptal etmez.
 */
function CancelSubscriptionButton({
  pending,
  endLabel,
  onConfirm,
}: {
  pending: boolean;
  endLabel: string | null;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          disabled={pending}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-400/10 px-3 py-2 text-sm font-medium text-rose-100 transition hover:bg-rose-400/20 disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <CircleSlash size={16} />}
          Aboneliği iptal et
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Aboneliği iptal et</AlertDialogTitle>
          <AlertDialogDescription>
            {endLabel
              ? `${endLabel} tarihine kadar tüm özellikler açık kalır.`
              : "Dönem sonuna kadar tüm özellikler açık kalır."}{" "}
            Kullanılan dönem için ödediğin ücret, yasal cayma ve tüketici hakları saklı kalmak
            kaydıyla iade edilmez; gelecek ay tahsilat yapılmaz.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Vazgeç</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-rose-500 text-white hover:bg-rose-600"
          >
            Aboneliği iptal et
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white/5 border border-white/10 p-3">
      <div className="text-[10px] uppercase text-muted-foreground">{label}</div>
      <div className="text-sm font-semibold mt-0.5 break-words">{value}</div>
    </div>
  );
}
