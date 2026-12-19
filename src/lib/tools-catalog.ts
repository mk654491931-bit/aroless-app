/**
 * ARAÇ KATALOĞU — public (/tools) sayfası ile uygulamanın ortak gerçeği.
 *
 * NEDEN VAR: /tools sayfası araçları tanıtmak için yazıldı, ama araç listesi
 * başka bir yerde elle tutulursa kaçınılmaz olarak koddan kopar: sunucuya yeni
 * bir `ToolId` eklenir, tanıtım sayfası onu göstermez (ya da kaldırılan bir
 * aracı göstermeye devam eder). Bu dosya listeyi TEK yerde tutar.
 *
 * SÖZLEŞME (test: `tools-catalog.test.ts`):
 *   - `ai !== false` olan girişlerin kimlikleri, `tools-prompts.server.ts`
 *     içindeki `ToolId` listesiyle BİREBİR aynı olmalıdır. Araya yeni AI aracı
 *     eklenip buraya yazılmazsa test kırmızıya döner.
 *   - Aynı araç iki modülde birden görünemez (rota çakışması olurdu).
 *   - AI motoru olmayan uygulama ekranları (`ai: false`) katalogda yer alır ama
 *     `ToolId` listesine girmez.
 *
 * `route`: aracın gerçekten çalıştığı ekran. Public sayfa bu rotaya link verir;
 * giriş yapmamış ziyaretçiyi uygulamanın kendi kapısı (`ProRouteGate`) karşılar.
 * Bir modüldeki araçlar farklı ekranlarda çalışıyorsa aracın kendi `href` alanı
 * kullanılır; yoksa modülün `route` değeri geçerlidir.
 *
 * Metinler (başlık/özet/araç adları) public sayfanın DOM'unda görünür; altı dil
 * karşılıkları `auto-i18n/public-copy.ts` içinde tutulur ve `public-copy.test.ts`
 * bu dosyayı kaynak olarak tarar.
 */
import type { ToolId } from "./tools-prompts.server";

export type ToolEntry = {
  /** AI araçları için `ToolId`; diğer ekranlar için serbest kimlik. */
  id: ToolId | string;
  /** Uygulamadaki araç kartıyla aynı ad. */
  label: string;
  /** `false` ise AI motoru olmayan uygulama ekranı. Varsayılan: AI aracı. */
  ai?: boolean;
  /** Aracın kendi ekranı; yoksa modülün `route` değeri kullanılır. */
  href?: ToolRoute;
};

/**
 * Araç ekranlarının gerçek rotaları. Bilerek literal birleşim (union): public
 * sayfadaki link yanlış yazılırsa derleme değil, sayfa ölü link verirdi.
 */
export type ToolRoute =
  | "/tools/sourcing"
  | "/tools/finance"
  | "/tools/growth"
  | "/tools/listing"
  | "/news"
  | "/"
  | "/dashboard"
  | "/command-center"
  | "/compare"
  | "/notifications"
  | "/council"
  | "/trend-radar"
  | "/radar"
  | "/discover"
  | "/roi"
  | "/audit"
  | "/studio"
  | "/multi-customer"
  | "/hidrojen10"
  | "/tools/profit-calculator"
  | "/tools/landed-cost-calculator"
  | "/competitor-analysis"
  | "/viral-ads";

export type ToolHub = {
  /** Modül kimliği; public sayfada anchor/link hedefi. */
  id: string;
  emoji: string;
  title: string;
  summary: string;
  /** Aracın gerçekten çalıştığı ekran. */
  route: ToolRoute;
  tools: ToolEntry[];
};

export const TOOL_HUBS: ToolHub[] = [
  {
    id: "library",
    emoji: "📚",
    title: "Library",
    summary: "Ürün bulma, panel, komut merkezi, karşılaştırma ve bildirim ekranları.",
    route: "/",
    tools: [
      { id: "product-finder", label: "Ürün Bulucu", ai: false, href: "/" },
      { id: "dashboard", label: "Dashboard", ai: false, href: "/dashboard" },
      { id: "command-center", label: "Command Center", ai: false, href: "/command-center" },
      { id: "compare", label: "Compare Products", ai: false, href: "/compare" },
      { id: "notifications", label: "Notifications", ai: false, href: "/notifications" },
    ],
  },
  {
    id: "sourcing",
    emoji: "📦",
    title: "Sourcing & Factory Hub",
    summary:
      "Fabrika pazarlığından tedarikçi doğrulamaya kadar sourcing sürecini tek akışta yönet.",
    route: "/tools/sourcing",
    tools: [
      { id: "supplier-negotiator", label: "AI Supplier Negotiator" },
      { id: "offer-analyzer", label: "Supplier Offer Analyzer" },
      { id: "legitimacy-detector", label: "Supplier Legitimacy Detector" },
      { id: "review-spec-sheet", label: "Review ➔ Spec Sheet" },
      { id: "compliance-check", label: "Pazaryeri Uyum & Gating Denetçisi" },
    ],
  },
  {
    id: "finance",
    emoji: "💰",
    title: "Financial & Cost Engine",
    summary: "Depoziti göndermeden gerçek maliyeti, gereken sermayeyi ve ödeme riskini hesapla.",
    route: "/tools/finance",
    tools: [
      { id: "reverse-cost", label: "Reverse Cost Engineer" },
      { id: "landed-cost", label: "Landed Cost Calculator" },
      { id: "capital-planner", label: "Minimum Capital Planner" },
      { id: "desi-optimizer", label: "Packaging & Desi Optimizer" },
      { id: "milestone-shield", label: "Supplier Milestone Shield" },
      { id: "hs-classifier", label: "HS Kodu & Gümrük Vergisi" },
    ],
  },
  {
    id: "growth",
    emoji: "🚀",
    title: "Growth & Market AI",
    summary:
      "Ürünü altı AI motoruyla puanla, 90 günlük plana bağla, sepeti büyüt, stok tarihini kaçırma, rakip reklamını çöz.",
    route: "/tools/growth",
    tools: [
      { id: "consensus", label: "Multi-AI Consensus Score" },
      { id: "bundle-booster", label: "Bundle & AOV Booster" },
      { id: "lead-time", label: "Lead-Time Countdown" },
      { id: "arbitrage-matrix", label: "Arbitrage Matrix" },
      { id: "ad-hook-extractor", label: "Competitor Ad Hook Extractor" },
      { id: "competitor-intel", label: "Rakip İlan İstihbaratı" },
      { id: "growth-plan", label: "90 Günlük Büyüme Planı" },
    ],
  },
  {
    id: "listing",
    emoji: "📝",
    title: "Listing & Conversion Studio",
    summary:
      "Trafiği satışa çeviren katman: arama görünürlüğü, görsel brief, yorum sinyali ve fiyat stratejisi.",
    route: "/tools/listing",
    tools: [
      { id: "listing-seo", label: "Listing SEO Optimizer" },
      { id: "listing-visual", label: "Görsel & A+ İçerik Brief" },
      { id: "review-sentiment", label: "Yorum Sentiment Radarı" },
      { id: "price-strategy", label: "Fiyat & Buy Box Stratejisi" },
    ],
  },
  {
    id: "council",
    emoji: "🧠",
    title: "AI Konsey",
    summary: "14 AI uzmanının birlikte tartışıp tek karar ürettiği konsey ekranı.",
    route: "/council",
    tools: [{ id: "council", label: "14'lü AI Konsey", ai: false, href: "/council" }],
  },
  {
    id: "trend-radar",
    emoji: "📡",
    title: "Trend Radar",
    summary: "Platformlar arası yükselen trendleri tek radarda takip et.",
    route: "/trend-radar",
    tools: [
      { id: "trend-radar", label: "Multi-Platform Trend Radar", ai: false, href: "/trend-radar" },
    ],
  },
  {
    id: "growth-suite",
    emoji: "📈",
    title: "Büyüme Suite",
    summary: "Kazanan ürün radarı, niş tarama, ROI paneli, mağaza denetimi ve reklam stüdyosu.",
    route: "/radar",
    tools: [
      { id: "win-radar", label: "Kazanan Ürün Radarı", ai: false, href: "/radar" },
      { id: "discovery", label: "Niş Tarama", ai: false, href: "/discover" },
      { id: "roi-panel", label: "Kâr / ROI Paneli", ai: false, href: "/roi" },
      { id: "store-audit", label: "AI Mağaza Denetçisi", ai: false, href: "/audit" },
      { id: "creative-studio", label: "Reklam Kreatif Stüdyosu", ai: false, href: "/studio" },
    ],
  },
  {
    id: "multi-customer",
    emoji: "🧑‍🤝‍🧑",
    title: "Müşteri Simülasyonu",
    summary: "Farklı müşteri profillerinin ürüne tepkisini simüle et.",
    route: "/multi-customer",
    tools: [{ id: "multi-customer", label: "Multi Customer", ai: false, href: "/multi-customer" }],
  },
  {
    id: "news",
    emoji: "📰",
    title: "E-Com News Explainer",
    summary: "Sektör haberini ürün ve fiyat kararına bağlayan açıklayıcı katman.",
    route: "/news",
    tools: [
      { id: "news", label: "News & AI Explainer" },
      { id: "hidrojen10", label: "Hidrojen10", ai: false, href: "/hidrojen10" },
    ],
  },
  {
    id: "free-calculators",
    emoji: "🧮",
    title: "Ücretsiz Hesaplayıcılar",
    summary: "Kayıt gerektirmeyen kâr ve landed cost hesaplayıcıları.",
    route: "/tools/profit-calculator",
    tools: [
      {
        id: "profit-calculator",
        label: "Kâr hesaplayıcı",
        ai: false,
        href: "/tools/profit-calculator",
      },
      {
        id: "landed-cost-calculator",
        label: "Landed cost hesaplayıcı",
        ai: false,
        href: "/tools/landed-cost-calculator",
      },
    ],
  },
  {
    id: "competitor-analysis",
    emoji: "⚔️",
    title: "Rakip Analizi",
    summary: "Satıcıları, fiyat trendlerini ve müşteri şikâyetlerini tek ekranda incele.",
    route: "/competitor-analysis",
    tools: [
      { id: "competitor-analysis", label: "Rakip Analizi", ai: false, href: "/competitor-analysis" },
    ],
  },
  {
    id: "viral-ads",
    emoji: "🎬",
    title: "Viral Ads Library",
    summary: "Gerçek metriklerle sıralanan viral reklam videolarını izle ve reklam planı üret.",
    route: "/viral-ads",
    tools: [{ id: "viral-ads", label: "Viral Ads Library", ai: false, href: "/viral-ads" }],
  },
];

/**
 * Menü ve derin bağlantılar için katalog etiketi: aynı araç her yerde tek
 * adla görünsün diye kenar çubuğu başlığı buradan okunur.
 */
export function catalogLabelFor(target: { url?: string; hash?: string }): string | undefined {
  const url = target.url?.trim();
  const hash = target.hash?.trim();
  if (!url) return undefined;
  if (hash) {
    for (const hub of TOOL_HUBS) {
      if (hub.route !== url) continue;
      const tool = hub.tools.find((item) => item.id === hash);
      if (tool) return tool.label;
    }
  }
  const byHref = ALL_TOOL_ENTRIES.find((item) => item.href === url);
  if (byHref) return byHref.label;
  const hub = TOOL_HUBS.find((item) => item.route === url);
  if (hub) {
    if (hash) {
      const tool = hub.tools.find((item) => item.id === hash);
      if (tool) return tool.label;
    }
    const named = hub.tools.find((item) => item.id === hub.id);
    return (named ?? hub.tools[0])?.label;
  }
  if (hash) return ALL_TOOL_ENTRIES.find((item) => item.id === hash)?.label;
  return undefined;
}

/** Katalogdaki tüm araçlar (modül sırası korunur). */
export const ALL_TOOL_ENTRIES: ToolEntry[] = TOOL_HUBS.flatMap((hub) => hub.tools);

/** AI motoruyla çalışan araçlar (`ToolId` sözleşmesine tabi olanlar). */
export const AI_TOOL_ENTRIES: ToolEntry[] = ALL_TOOL_ENTRIES.filter((tool) => tool.ai !== false);

/** Araç sayısı — test ve arayüz aynı sayıyı okur. */
export const TOOL_ENTRY_COUNT = ALL_TOOL_ENTRIES.length;
