import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { reloadOnceForStaleChunk } from "@/lib/deploy-race-recovery";
import { supabase } from "@/integrations/supabase/client";
import { changeAppLanguage, initI18n, normalizeLang } from "@/lib/i18n";
import { LANGUAGE_STORAGE_KEY } from "@/lib/language-preference";
import { setAutoLanguage } from "@/lib/auto-i18n/runtime";
import { canonicalUrl } from "@/lib/seo";
import { useLanguageSync } from "@/hooks/use-language-sync";
import i18n from "@/lib/i18n";
import { usePerformanceInit } from "@/lib/performance-init";
import { useFluidity } from "@/lib/fluidity";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { PaletteToggle } from "@/components/palette-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { CursorToggle } from "@/components/cursor-toggle";
import { CustomCursor } from "@/components/custom-cursor";

import { AmbientBackground } from "@/components/ambient-background";
import { DeviceGuard } from "@/components/device-guard";
import { AppTopbar } from "@/components/app-topbar";
import { DraggableSettingsBar } from "@/components/draggable-settings";
import { CookieBanner } from "@/components/cookie-banner";
import { MetaPixel } from "@/components/meta-pixel";
import { SiteFooter } from "@/components/site-footer";
import { AiDisclaimer } from "@/components/ai-disclaimer";
import { useAuth } from "@/hooks/use-auth";
import { isValidAffiliateCode } from "@/lib/affiliate";
import { PricingModal } from "@/components/pricing-modal";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-gradient">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Page not found</h2>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

// Rota tipi (`ErrorComponentProps`) hatayı `unknown` taşır; aşağıdaki iki
// yardımcı zaten `unknown` kabul eder, bu yüzden daraltma gerekmez.
function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
    // Yeni yayınla eskimiş bir sayfa (eski chunk adları) eşleştiğinde router
    // bu hatayı yakalar; sayfayı bir kez tazeleyerek kullanıcıyı boş ekranda
    // bırakmadan yeni sürüme taşır.
    reloadOnceForStaleChunk(error);
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong. Try again or head home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Try again
          </button>
          <a href="/" className="rounded-md border border-input px-4 py-2 text-sm font-medium">
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

const ogImage = canonicalUrl("/og-image.jpg");

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Aroless — E-ticaret ürün araştırma platformu" },
      {
        name: "description",
        content:
          "Ürün bulucu, trend radarı, kâr hesabı ve rakip analizi tek çalışma alanında. Kaynağı görünen verilerle daha bilinçli ürün kararları verin.",
      },
      { name: "theme-color", content: "#0b0f1a" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Aroless" },
      { property: "og:title", content: "Aroless — E-ticaret ürün araştırma platformu" },
      {
        property: "og:description",
        content:
          "Ürün bulucu, trend radarı, kâr hesabı ve rakip analizi tek çalışma alanında. Kaynağı görünen verilerle daha bilinçli ürün kararları verin.",
      },
      { property: "og:type", content: "website" },
      ...(ogImage
        ? [
            { property: "og:image", content: ogImage },
            { name: "twitter:card", content: "summary_large_image" },
            { name: "twitter:image", content: ogImage },
          ]
        : [{ name: "twitter:card", content: "summary_large_image" }]),
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const THEME_BOOT_SCRIPT =
  "(function(){try{" +
  "var t=localStorage.getItem('aroless-theme')||localStorage.getItem('velora-theme');" +
  "if(t!=='light'&&t!=='dark'){try{t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}catch(e){t='dark';}}" +
  "document.documentElement.classList.toggle('light',t==='light');" +
  "document.documentElement.classList.toggle('dark',t==='dark');" +
  "var p=localStorage.getItem('aroless-palette')||localStorage.getItem('velora-palette');document.documentElement.classList.toggle('palette-aurora',p==='aurora');" +
  "var c=localStorage.getItem('aroless-cursor')||localStorage.getItem('velora-cursor');document.documentElement.classList.toggle('cursor-enabled',c==='1'||c==='on'||c==='true');" +
  "var l=localStorage.getItem('i18nextLng');if(l){var lc=l.slice(0,2);document.documentElement.lang=lc;document.documentElement.dir=lc==='ar'?'rtl':'ltr';}" +
  "}catch(e){}})();";

/**
 * Blog URL'leri kendi dilinde yayınlanır. `<html lang>` sunucuda da doğru
 * olmalı: aksi hâlde `/en/blog` ve `/es/blog` İngilizce/İspanyolca içerikle
 * `lang="tr"` olarak çıkıyor ve arama motoru sayfayı Türkçe sanıyordu.
 */
function htmlLangForPath(pathname: string): string {
  if (pathname === "/en/blog" || pathname.startsWith("/en/blog/")) return "en";
  if (pathname === "/es/blog" || pathname.startsWith("/es/blog/")) return "es";
  return "tr";
}

function RootShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // translate="no": tarayıcı otomatik çevirisini kapatır. Google Translate DOM
  // metin düğümlerini <font> ile sarıp React ağacını bozabiliyor (onboarding
  // akışında portal kaldırılırken client crash → hata ekranı).
  return (
    <html lang={htmlLangForPath(pathname)} translate="no" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        {/* Paddle.js, checkout sırasında @/lib/paddle-checkout dinamik import'uyla yüklenir */}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user } = useAuth();
  const [showPricing, setShowPricing] = useState(false);
  const chromeless =
    pathname.startsWith("/auth") ||
    pathname === "/pricing" ||
    pathname.startsWith("/legal") ||
    (pathname === "/" && !user);
  const [lang, setLang] = useState<string>("en");

  // Akıcılık: zayıf cihazda/oturumda dekoratif efektleri kısar, sekme arka
  // plandayken animasyonları durdurur (bkz. src/lib/fluidity.ts).
  useFluidity();

  // Hesapta kayıtlı dil tercihini bu cihaza da uygula (cihazda açık seçim varsa dokunmaz).
  useLanguageSync();

  // Performance optimizations başlat
  usePerformanceInit({
    enableWebVitals: true,
    enableSessionPersistence: true,
    enableMobileOptimizations: true,
    enableNetworkAwareness: true,
    debug: process.env.NODE_ENV === "development",
  });

  useEffect(() => {
    // initI18n ayrıca <html lang/dir> niteliklerini yazar ve her dil
    // değişiminde `applyDir` ile yeniden uygular; burada tekrar yazılmaz.
    // Uygulanan dili initI18n döndürür: `changeLanguage` asenkron çözüldüğü
    // için `i18n.language` bu satırda hâlâ eski değeri taşıyabilir.
    const initialLang = initI18n();
    // Tüm site bu normalize edilmiş koddan beslenir: "en-US" gibi locale'ler
    // de tek bir dile ("en") indirgenir.
    setLang(initialLang);
    setAutoLanguage(initialLang);
    // Dil değişince: DOM sözlüğü (+ başlık/meta), React ağacı ve AI/sunucu
    // kaynaklı içerikler tek noktadan yeni dile geçer.
    const onLang = (lng: string) => {
      setAutoLanguage(lng);
      setLang(normalizeLang(lng));
      queryClient.invalidateQueries();
    };
    i18n.on("languageChanged", onLang);
    // Diğer sekmelerde yapılan dil değişikliğini de anında uygula.
    const onStorage = (e: StorageEvent) => {
      if (
        e.key === LANGUAGE_STORAGE_KEY &&
        e.newValue &&
        normalizeLang(e.newValue) !== normalizeLang(i18n.language)
      ) {
        changeAppLanguage(e.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      i18n.off("languageChanged", onLang);
      window.removeEventListener("storage", onStorage);
    };
  }, [queryClient]);

  // Davet linki (?ref=KOD) — kayıt sonrası kullanılmak üzere saklanır (dual-write, velora legacy temizlenir).
  useEffect(() => {
    // İlk açılışta tüm legacy anahtarları sessizce yeniye taşı
    try {
      // dinamik import yerine doğrudan sync çağrı — daha güvenli, SSR'de no-op
      const mod = { migrateAllLegacyKeys: undefined as unknown as (() => void) | undefined };
      void import("@/lib/brand-storage").then((m) => m.migrateAllLegacyKeys()).catch(() => {});
      void mod;
    } catch {}
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get("ref");
      if (ref && /^[A-Za-z0-9]{4,16}$/.test(ref)) {
        const v = ref.toUpperCase();
        window.localStorage.setItem("aroless.ref", v);
        try {
          window.localStorage.removeItem("velora.ref");
        } catch {}
      }

      // Affiliate/promosyon kodu (?promo=KOD).
      //
      // NEDEN SAKLANIR: `?promo=` yalnız kayıt FORMUNDA okunuyordu. Kullanıcı
      // önce landing sayfasına gelip sonra kaydolursa, Google ile hesap açarsa
      // ya da sekmeyi yenilerse kod URL'den kayboluyor ve affiliate'in atfı
      // (dolayısıyla %30 komisyonu) sessizce yok oluyordu. Kod artık burada
      // saklanır; hesap açıldıktan sonra `claimPromoCode` ile bağlanır.
      const promo = params.get("promo");
      if (promo && isValidAffiliateCode(promo)) {
        window.localStorage.setItem("aroless.promo", promo.trim().toUpperCase());
      }
    } catch {
      /* yoksay */
    }
  }, [pathname]);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        queryClient.invalidateQueries();
      }
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);
  return (
    <QueryClientProvider client={queryClient}>
      <CustomCursor />
      <AmbientBackground />
      <DeviceGuard />
      {chromeless ? (
        <>
          {/* Sürüklenebilir dil / palet / tema / imleç çubuğu — tüm sayfalarda aynı, konum kalıcı */}
          {/* Landing kendi açık/kurumsal kabuğunu çiziyor; ayar çubuğu başlığın
              üstüne binmesin diye vitrin sayfasında sağ alta alınır. */}
          <DraggableSettingsBar anchor={pathname === "/" ? "bottom-right" : "top-right"}>
            <LanguageSwitcher />
            <PaletteToggle />
            <ThemeToggle />
            <CursorToggle />
          </DraggableSettingsBar>
          <div key={`${pathname}|${lang}`} className="min-w-0 overflow-x-clip page-fade">
            <Outlet />
          </div>
        </>
      ) : (
        <SidebarProvider defaultOpen={false}>
          <div className="flex min-h-screen w-full">
            <AppSidebar onUpgrade={() => setShowPricing(true)} />
            <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
              {pathname !== "/" && <AppTopbar />}
              {pathname === "/" && (
                <>
                  {/* "/" girişliyken de dil dahil — tüm ayarlar tek yerde, sürüklenebilir */}
                  <DraggableSettingsBar anchor="bottom-right">
                    <LanguageSwitcher />
                    <PaletteToggle />
                    <ThemeToggle />
                    <CursorToggle />
                  </DraggableSettingsBar>
                  <SidebarTrigger className="fixed bottom-4 left-4 z-50 h-9 w-9 rounded-lg border border-white/10 bg-(--surface)/90 backdrop-blur hover:bg-white/10" />
                </>
              )}
              <div key={`${pathname}|${lang}`} className="min-w-0 overflow-x-clip page-fade">
                <Outlet />
              </div>
              <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
                <AiDisclaimer />
              </div>
              <SiteFooter />
            </div>
          </div>
        </SidebarProvider>
      )}

      <PricingModal open={showPricing} onClose={() => setShowPricing(false)} />
      <CookieBanner />
      <MetaPixel pathname={pathname} />
      <Toaster position="top-right" richColors />
    </QueryClientProvider>
  );
}
