import { Link, useRouterState } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { useEntitlements, FREE_ITEMS } from "@/hooks/use-entitlements";
import { usePlanUsage } from "@/hooks/use-plan-usage";
import { planLabelFor, usageBalanceFor } from "@/lib/plan-usage";
import { isSidebarItemActive } from "@/lib/sidebar-active";
import {
  Package,
  Coins,
  Rocket,
  Newspaper,
  Atom,
  Handshake,
  FileSearch,
  ShieldQuestion,
  ClipboardList,
  Calculator,
  Ship,
  Wallet,
  Boxes,
  ShieldCheck,
  Gauge,
  PackagePlus,
  CalendarClock,
  Globe2,
  Megaphone,
  Tags,
  ImagePlus,
  MessageSquareHeart,
  LineChart,
  BadgeCheck,
  Landmark,
  Swords,
  Target,
  Radar,
  Sparkles,
  Users,
  LayoutDashboard,
  Scale,
  Bell,
  FileText,
  Lock,
} from "lucide-react";

type Item = {
  key: string;
  title: string;
  url: string;
  /** Aynı hub rotasındaki araç bölümü; sidebar tıklaması doğrudan oraya gider. */
  hash?: string;
  icon: React.ComponentType<{ className?: string }>;
};

const GROUPS: {
  id: string;
  key: string;
  label: string;
  emoji: string;
  icon: typeof Package;
  items: Item[];
}[] = [
  {
    id: "library",
    key: "g_library",
    label: "Library",
    emoji: "📚",
    icon: LayoutDashboard,
    items: [
      { key: "product_finder", title: "Ürün Bulucu", url: "/", icon: Target },
      { key: "dashboard", title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
      { key: "command_center", title: "Command Center", url: "/command-center", icon: Radar },

      { key: "compare", title: "Compare Products", url: "/compare", icon: Scale },
      { key: "notifications", title: "Notifications", url: "/notifications", icon: Bell },
    ],
  },
  {
    id: "sourcing",
    key: "g_sourcing",
    label: "Sourcing & Factory Hub",
    emoji: "📦",
    icon: Package,
    items: [
      {
        key: "negotiator",
        title: "AI Supplier Negotiator",
        url: "/tools/sourcing",
        hash: "supplier-negotiator",
        icon: Handshake,
      },
      {
        key: "offer_analyzer",
        title: "Supplier Offer Analyzer",
        url: "/tools/sourcing",
        hash: "offer-analyzer",
        icon: FileSearch,
      },
      {
        key: "legitimacy",
        title: "Legitimacy Detector",
        url: "/tools/sourcing",
        hash: "legitimacy-detector",
        icon: ShieldQuestion,
      },
      {
        key: "spec_sheet",
        title: "Review ➔ Spec Sheet",
        url: "/tools/sourcing",
        hash: "review-spec-sheet",
        icon: ClipboardList,
      },
      {
        key: "compliance_check",
        title: "Pazaryeri Uyum & Gating Denetçisi",
        url: "/tools/sourcing",
        hash: "compliance-check",
        icon: BadgeCheck,
      },
    ],
  },
  {
    id: "finance",
    key: "g_finance",
    label: "Financial & Cost Engine",
    emoji: "💰",
    icon: Coins,
    items: [
      {
        key: "reverse_cost",
        title: "Reverse Cost Engineer",
        url: "/tools/finance",
        hash: "reverse-cost",
        icon: Calculator,
      },
      {
        key: "landed_cost",
        title: "Landed Cost Calculator",
        url: "/tools/finance",
        hash: "landed-cost",
        icon: Ship,
      },
      {
        key: "capital_planner",
        title: "Minimum Capital Planner",
        url: "/tools/finance",
        hash: "capital-planner",
        icon: Wallet,
      },
      {
        key: "desi",
        title: "Packaging & Desi Optimizer",
        url: "/tools/finance",
        hash: "desi-optimizer",
        icon: Boxes,
      },
      {
        key: "milestone",
        title: "Milestone Shield",
        url: "/tools/finance",
        hash: "milestone-shield",
        icon: ShieldCheck,
      },
      {
        key: "hs_classifier",
        title: "HS Kodu & Gümrük Vergisi",
        url: "/tools/finance",
        hash: "hs-classifier",
        icon: Landmark,
      },
    ],
  },
  {
    id: "growth",
    key: "g_growth",
    label: "Growth & Market AI",
    emoji: "🚀",
    icon: Rocket,
    items: [
      {
        key: "consensus",
        title: "Multi-AI Consensus Score",
        url: "/tools/growth",
        hash: "consensus",
        icon: Gauge,
      },
      {
        key: "bundle",
        title: "Bundle & AOV Booster",
        url: "/tools/growth",
        hash: "bundle-booster",
        icon: PackagePlus,
      },
      {
        key: "lead_time",
        title: "Lead-Time Countdown",
        url: "/tools/growth",
        hash: "lead-time",
        icon: CalendarClock,
      },
      {
        key: "arbitrage",
        title: "Arbitrage Matrix",
        url: "/tools/growth",
        hash: "arbitrage-matrix",
        icon: Globe2,
      },
      {
        key: "ad_hooks",
        title: "Ad Hook Extractor",
        url: "/tools/growth",
        hash: "ad-hook-extractor",
        icon: Megaphone,
      },
      {
        key: "competitor_intel",
        title: "Rakip İlan İstihbaratı",
        url: "/tools/growth",
        hash: "competitor-intel",
        icon: Swords,
      },
    ],
  },
  {
    id: "listing",
    key: "g_listing",
    label: "Listing & Conversion Studio",
    emoji: "📝",
    icon: FileText,
    items: [
      {
        key: "listing_seo",
        title: "Listing SEO Optimizer",
        url: "/tools/listing",
        hash: "listing-seo",
        icon: Tags,
      },
      {
        key: "listing_visual",
        title: "Görsel & A+ Brief",
        url: "/tools/listing",
        hash: "listing-visual",
        icon: ImagePlus,
      },
      {
        key: "review_sentiment",
        title: "Yorum Sentiment Radarı",
        url: "/tools/listing",
        hash: "review-sentiment",
        icon: MessageSquareHeart,
      },
      {
        key: "price_strategy",
        title: "Fiyat & Buy Box Stratejisi",
        url: "/tools/listing",
        hash: "price-strategy",
        icon: LineChart,
      },
    ],
  },
  {
    id: "council",
    key: "g_council",
    label: "AI Konsey",
    emoji: "🧠",
    icon: Gauge,
    items: [{ key: "council", title: "14'lü AI Konsey", url: "/council", icon: Gauge }],
  },
  {
    id: "radar",
    key: "g_radar",
    label: "Trend Radar",
    emoji: "📡",
    icon: Radar,
    items: [
      { key: "trend_radar", title: "Multi-Platform Trend Radar", url: "/trend-radar", icon: Radar },
    ],
  },
  {
    id: "growth_suite",
    key: "g_growth_suite",
    label: "Büyüme Suite",
    emoji: "📈",
    icon: Rocket,
    items: [
      { key: "win_radar", title: "Kazanan Ürün Radarı", url: "/radar", icon: Radar },
      { key: "discovery", title: "Niş Tarama", url: "/discover", icon: Sparkles },
      {
        key: "growth_plan",
        title: "90 Günlük Büyüme Planı",
        url: "/tools/growth",
        hash: "growth-plan",
        icon: Rocket,
      },
      { key: "roi_panel", title: "Kâr / ROI Paneli", url: "/roi", icon: Wallet },
      { key: "store_audit", title: "AI Mağaza Denetçisi", url: "/audit", icon: ShieldCheck },
      { key: "creative_studio", title: "Reklam Kreatif Stüdyosu", url: "/studio", icon: Megaphone },
    ],
  },
  {
    id: "multi_customer",
    key: "g_multi_customer",
    label: "Müşteri Simülasyonu",
    emoji: "🧑‍🤝‍🧑",
    icon: Users,
    items: [
      { key: "multi_customer", title: "Multi Customer", url: "/multi-customer", icon: Users },
    ],
  },
  {
    id: "news",
    key: "g_news",
    label: "E-Com News Explainer",
    emoji: "📰",
    icon: Newspaper,
    items: [
      { key: "news", title: "News & AI Explainer", url: "/news", icon: Target },
      { key: "hydrogen10", title: "Hidrojen10", url: "/hidrojen10", icon: Atom },
    ],
  },
];

export function AppSidebar({ onUpgrade }: { onUpgrade: () => void }) {
  const { t } = useTranslation();
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const iconOnly = collapsed && !isMobile;
  const { pathname, hash } = useRouterState({
    select: (s) => ({ pathname: s.location.pathname, hash: s.location.hash }),
  });
  const currentHash = hash.replace(/^#/, "");
  const { isPaid, isAdmin, tier } = useEntitlements();
  const planUsage = usePlanUsage();

  const unlocked = isPaid || isAdmin;
  const itemLocked = (item: Item) => !unlocked && !FREE_ITEMS.includes(item.key);

  const renderItem = (item: Item, tooltip: string, iconOnly: boolean, isActive: boolean) => {
    if (itemLocked(item)) {
      return (
        <SidebarMenuButton
          tooltip={`${tooltip} — PRO`}
          onClick={() => {
            setOpenMobile(false);
            onUpgrade();
          }}
          className="opacity-60 hover:opacity-100"
        >
          <item.icon className="h-4 w-4 text-muted-foreground" />
          {!iconOnly && (
            <span className="flex w-full items-center justify-between gap-2 text-xs">
              <span className="truncate">{tooltip}</span>
              <Lock className="h-3 w-3 shrink-0 text-amber-300" />
            </span>
          )}
        </SidebarMenuButton>
      );
    }
    return (
      <SidebarMenuButton asChild tooltip={tooltip} isActive={isActive}>
        <Link
          to={item.url}
          hash={item.hash}
          className="hover:bg-white/5"
          onClick={() => setOpenMobile(false)}
        >
          <item.icon className="h-4 w-4 text-accent-active" />
          {!iconOnly && <span className="text-xs">{tooltip}</span>}
        </Link>
      </SidebarMenuButton>
    );
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-white/10">
      <SidebarContent className="pt-4">
        <Link to="/" className="mx-3 mb-3 flex items-center gap-2">
          <img
            src="/logo-mark.png"
            alt="Aroless"
            width={28}
            height={28}
            className="h-7 w-7 shrink-0 object-contain"
          />
          {!iconOnly && (
            <span className="text-[13px] font-light uppercase tracking-[0.3em] text-foreground">
              Aroless
            </span>
          )}
        </Link>
        {!iconOnly && !isPaid && !isAdmin && (
          <button
            onClick={() => {
              setOpenMobile(false);
              onUpgrade();
            }}
            className="mx-3 mb-2 rounded-xl border border-(--accent-active)/30 bg-(--accent-active)/10 px-3 py-2 text-left text-[10px] font-semibold text-accent-active"
          >
            🔒 Ücretsiz plan: tek seferlik 3 hoş geldin kredisi · sadece Ürün Bulucu · PRO ile 14'lü
            AI Konsey ve tüm modüller
          </button>
        )}
        {!iconOnly && (isPaid || isAdmin) && (
          <div className="px-3 pb-1 text-[10px] text-emerald-300">
            🔓 Tüm modüller açık{isAdmin ? " · Admin" : ` · ${planLabelFor(tier)}`}
          </div>
        )}
        {/*
          BU AYIN KULLANIMI — ölçülen boşluğun görünen yüzü.
          Önceden yalnız "X araç çalıştırma / ay" yazıyordu ve hiçbir şey
          eksilmiyordu (sayaç yoktu). Artık her AI işi `credit_usage_log`a
          yazılır ve bu satırlar o sayaçtan okunur.
        */}
        {!iconOnly && (
          <div className="mx-3 mb-2 space-y-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-muted-foreground/80">
              <span>Bu ay</span>
              <span className="normal-case tracking-normal text-white/60">
                {planUsage.loading ? "…" : isAdmin ? "Admin" : planLabelFor(tier)}
              </span>
            </div>
            {planUsage.rows.map((row) => {
              const balance = usageBalanceFor({
                used: row.used,
                limit: row.limit,
                remaining: row.remaining,
                disabled: row.disabled,
                measured: planUsage.measured,
                loading: planUsage.loading,
              });
              return (
                <div key={row.kind}>
                  <div className="flex items-start justify-between gap-2 text-[10px]">
                    <span className="min-w-0 truncate pt-0.5 text-white/70">{row.label}</span>
                    <span
                      className="shrink-0 text-right font-mono leading-tight"
                      title={
                        planUsage.loading
                          ? row.hint
                          : planUsage.measured
                            ? `${row.hint} — bu ay ${row.used}/${row.limit} kullanıldı, ${row.remaining} kaldı`
                            : `${row.hint} — sayaç okunamadı; aboneliğinin aylık hakkı ${row.limit}`
                      }
                    >
                      <span
                        className={
                          row.disabled
                            ? "block text-white/35"
                            : row.exhausted
                              ? "block text-amber-300"
                              : "block text-white/80"
                        }
                      >
                        {planUsage.loading
                          ? "…"
                          : row.disabled
                            ? "—"
                            : planUsage.measured
                              ? `${balance.remainingLabel} kaldı`
                              : "? kaldı"}
                      </span>
                      <span className="block text-[9px] text-white/40">
                        {planUsage.loading
                          ? "…"
                          : row.disabled
                            ? "—"
                            : `kullanılan ${balance.usedLabel}`}
                      </span>
                    </span>
                  </div>
                  <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={
                        row.exhausted
                          ? "h-full rounded-full bg-amber-400/80"
                          : "h-full rounded-full bg-accent-active/80"
                      }
                      style={{ width: `${row.disabled ? 0 : row.pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {!planUsage.measured && !planUsage.loading && (
              <p className="text-[10px] text-white/40">
                Sayaç okunamadı — kullanım yerine aboneliğinin aylık hakkı gösteriliyor.
              </p>
            )}
          </div>
        )}
        {GROUPS.map((g) => (
          <SidebarGroup key={g.id}>
            {!iconOnly && (
              <SidebarGroupLabel className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground/80">
                {g.emoji} {t(`nav.${g.key}`, { defaultValue: g.label })}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {iconOnly && g.id !== "news" ? (
                  <SidebarMenuItem>
                    {renderItem(
                      { ...g.items[0], icon: g.icon },
                      t(`nav.${g.key}`, { defaultValue: g.label }),
                      true,
                      isSidebarItemActive(g.items[0], { pathname, hash: currentHash }, 0),
                    )}
                  </SidebarMenuItem>
                ) : (
                  g.items.map((item, index) => (
                    <SidebarMenuItem key={item.title}>
                      {renderItem(
                        item,
                        t(`nav.${item.key}`, { defaultValue: item.title }),
                        iconOnly,
                        isSidebarItemActive(item, { pathname, hash: currentHash }, index),
                      )}
                    </SidebarMenuItem>
                  ))
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
