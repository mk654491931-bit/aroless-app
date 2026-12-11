/**
 * Blog çok dilli yapı.
 *
 * NEDEN AYRI DOSYA: blog içeriği uygulamanın arayüz sözlüğünden (i18n.ts)
 * bağımsızdır. Yazılar kendi dilinde yayınlanır ve her dilin kendi URL'si olur
 * (`/blog`, `/en/blog`, `/es/blog`). Arama motoruna hangi sayfanın hangi dilde
 * olduğunu `hreflang` söyler; bu yüzden dil, URL'de görünür olmak zorunda.
 */

export const BLOG_LOCALES = ["tr", "en", "es"] as const;
export type BlogLocale = (typeof BLOG_LOCALES)[number];

export interface LocaleConfig {
  /** URL ön eki. Türkçe kök dizinde yaşar. */
  prefix: string;
  /** `<html lang>` değeri. */
  htmlLang: string;
  /** `og:locale` değeri. */
  ogLocale: string;
  /** Dilin kendi adı (dil değiştirici düğmede görünür). */
  label: string;
  dir: "ltr" | "rtl";
}

export const LOCALE_CONFIG: Record<BlogLocale, LocaleConfig> = {
  tr: { prefix: "/blog", htmlLang: "tr", ogLocale: "tr_TR", label: "Türkçe", dir: "ltr" },
  en: { prefix: "/en/blog", htmlLang: "en", ogLocale: "en_US", label: "English", dir: "ltr" },
  es: { prefix: "/es/blog", htmlLang: "es", ogLocale: "es_ES", label: "Español", dir: "ltr" },
};

/**
 * Kategori adları her dilde kendi dilinde görünür.
 * Veride kategori tek bir değer olarak durur (filtre anahtarı); ekranda bu
 * tablo üzerinden çevrilir. Aksi hâlde İngilizce sayfada Türkçe kategori
 * etiketi çıkıyordu.
 */
export const CATEGORY_LABELS: Record<BlogLocale, Record<string, string>> = {
  tr: {},
  en: {
    "Ürün Araştırması": "Product Research",
    "Maliyet & Kâr": "Cost & Profit",
    Pazaryeri: "Marketplace",
    Tedarik: "Sourcing",
    Pazarlama: "Marketing",
    Büyüme: "Growth",
  },
  es: {
    "Ürün Araştırması": "Investigación",
    "Maliyet & Kâr": "Coste y beneficio",
    Pazaryeri: "Marketplace",
    Tedarik: "Abastecimiento",
    Pazarlama: "Marketing",
    Büyüme: "Crecimiento",
  },
};

export function categoryLabel(locale: BlogLocale, category: string): string {
  return CATEGORY_LABELS[locale][category] ?? category;
}

export function isBlogLocale(value: unknown): value is BlogLocale {
  return typeof value === "string" && (BLOG_LOCALES as readonly string[]).includes(value);
}

export interface BlogUi {
  breadcrumbHome: string;
  breadcrumbBlog: string;
  eyebrow: string;
  indexTitle: string;
  indexLead: string;
  all: string;
  readMin: (minutes: number) => string;
  readPost: string;
  published: string;
  author: string;
  takeaways: string;
  faq: string;
  ctaTitle: string;
  ctaBody: string;
  ctaStart: string;
  ctaTools: string;
  related: string;
  allPosts: string;
  lastUpdated: string;
  disclaimer: string;
  notFound: string;
  toc: string;
  share: string;
  copyLink: string;
  copied: string;
  backToTop: string;
  prev: string;
  next: string;
  search: string;
  searchEmpty: string;
  language: string;
}

export const BLOG_UI: Record<BlogLocale, BlogUi> = {
  tr: {
    breadcrumbHome: "Ana sayfa",
    breadcrumbBlog: "Blog",
    eyebrow: "Rehber",
    indexTitle: "E-ticarette kanıta dayalı kararlar",
    indexLead:
      "Ürün bulmadan maliyet hesabına, listing yazımından 90 günlük büyüme planına kadar sahada kullandığımız yöntemler. Her rehber sayılarla ve kontrol listeleriyle biter.",
    all: "Tümü",
    readMin: (m) => `${m} dk okuma`,
    readPost: "Yazıyı oku",
    published: "Yayın",
    author: "Aroless içerik ekibi",
    takeaways: "Özet: yazının ana çıkarımları",
    faq: "Sık sorulan sorular",
    ctaTitle: "Bu rehberdeki adımları bugün uygulayın",
    ctaBody:
      "Aroless; ürün bulucu, kâr hesabı, rakip analizi ve listing araçlarını tek panelde toplar. Ücretsiz planla başlayın, kararlarınızı tahminle değil ölçümle verin.",
    ctaStart: "Ücretsiz başla",
    ctaTools: "Araçları gör",
    related: "İlgili yazılar",
    allPosts: "Tüm yazılar",
    lastUpdated: "Son güncelleme",
    disclaimer:
      "İçerik bilgilendirme amaçlıdır; yatırım veya hukuk tavsiyesi değildir.",
    notFound: "Yazı bulunamadı",
    toc: "İçindekiler",
    share: "Paylaş",
    copyLink: "Bağlantıyı kopyala",
    copied: "Kopyalandı",
    backToTop: "Yukarı çık",
    prev: "Önceki yazı",
    next: "Sonraki yazı",
    search: "Yazılarda ara",
    searchEmpty: "Aramanızla eşleşen yazı yok.",
    language: "Dil",
  },
  en: {
    breadcrumbHome: "Home",
    breadcrumbBlog: "Blog",
    eyebrow: "Guide",
    indexTitle: "Evidence-based decisions for e-commerce",
    indexLead:
      "The methods we use in the field: from product research to landed cost, from listing copy to a 90-day growth plan. Every guide ends with numbers and checklists.",
    all: "All",
    readMin: (m) => `${m} min read`,
    readPost: "Read the guide",
    published: "Published",
    author: "Aroless content team",
    takeaways: "Key takeaways",
    faq: "Frequently asked questions",
    ctaTitle: "Put this guide to work today",
    ctaBody:
      "Aroless brings product research, profit math, competitor analysis and listing tools into one workspace. Start free and decide with measurement, not guesswork.",
    ctaStart: "Start free",
    ctaTools: "See the tools",
    related: "Related guides",
    allPosts: "All guides",
    lastUpdated: "Last updated",
    disclaimer: "This content is for information only; it is not investment or legal advice.",
    notFound: "Guide not found",
    toc: "Contents",
    share: "Share",
    copyLink: "Copy link",
    copied: "Copied",
    backToTop: "Back to top",
    prev: "Previous guide",
    next: "Next guide",
    search: "Search guides",
    searchEmpty: "No guide matches your search.",
    language: "Language",
  },
  es: {
    breadcrumbHome: "Inicio",
    breadcrumbBlog: "Blog",
    eyebrow: "Guía",
    indexTitle: "Decisiones de e-commerce basadas en datos",
    indexLead:
      "Los métodos que usamos en el campo: desde la investigación de producto hasta el coste real, desde el texto del anuncio hasta un plan de crecimiento de 90 días. Cada guía termina con números y listas de control.",
    all: "Todas",
    readMin: (m) => `${m} min de lectura`,
    readPost: "Leer la guía",
    published: "Publicado",
    author: "Equipo de contenido de Aroless",
    takeaways: "Conclusiones clave",
    faq: "Preguntas frecuentes",
    ctaTitle: "Aplica esta guía hoy",
    ctaBody:
      "Aroless reúne investigación de producto, cálculo de beneficio, análisis de competencia y herramientas de listado en un solo panel. Empieza gratis y decide con medición, no con suposiciones.",
    ctaStart: "Empezar gratis",
    ctaTools: "Ver las herramientas",
    related: "Guías relacionadas",
    allPosts: "Todas las guías",
    lastUpdated: "Última actualización",
    disclaimer:
      "El contenido es informativo; no es asesoramiento financiero ni legal.",
    notFound: "Guía no encontrada",
    toc: "Contenido",
    share: "Compartir",
    copyLink: "Copiar enlace",
    copied: "Copiado",
    backToTop: "Volver arriba",
    prev: "Guía anterior",
    next: "Guía siguiente",
    search: "Buscar guías",
    searchEmpty: "Ninguna guía coincide con tu búsqueda.",
    language: "Idioma",
  },
};

/** Yazının o dildeki tam adresi (mutlak yol). */
export function localePath(locale: BlogLocale, slug?: string): string {
  const prefix = LOCALE_CONFIG[locale].prefix;
  return slug ? `${prefix}/${slug}` : prefix;
}
