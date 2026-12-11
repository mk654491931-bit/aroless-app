/**
 * Yazı çevirileri arasındaki eşleşme.
 *
 * NEDEN: her dil kendi anahtar kelimesini hedefler, bu yüzden slug'lar
 * dillerde farklıdır. `hreflang` etiketleri için hangi yazının hangi dildeki
 * karşılığı olduğunu bilmek gerekir. Tek kaynak burasıdır.
 *
 * Kural: bir yazı üç dilde de yayınlandığında buraya eklenir. Eksik diller
 * `hreflang`e yazılmaz (yanlış eşleşme, arama motoruna yanlış sinyal verir).
 */

export const TRANSLATIONS: Record<string, Partial<Record<"tr" | "en" | "es", string>>> = {
  "kazanan-urun-nasil-bulunur": {
    tr: "kazanan-urun-nasil-bulunur",
    en: "how-to-find-winning-products",
    es: "como-encontrar-productos-ganadores",
  },
  "trend-radari-yukselen-nisler": {
    tr: "trend-radari-yukselen-nisler",
    en: "trend-radar-finding-rising-niches",
    es: "radar-de-tendencias-nichos",
  },
  "landed-cost-gercek-maliyet": {
    tr: "landed-cost-gercek-maliyet",
    en: "landed-cost-real-cost",
    es: "landed-cost-coste-real",
  },
  "amazon-fba-urun-arastirmasi": {
    tr: "amazon-fba-urun-arastirmasi",
    en: "amazon-fba-product-research",
    es: "investigacion-de-productos-amazon-fba",
  },
  "etsy-nis-secimi": {
    tr: "etsy-nis-secimi",
    en: "etsy-niche-selection",
    es: "seleccion-de-nichos-etsy",
  },
  "tiktok-shop-urun-trendleri": {
    tr: "tiktok-shop-urun-trendleri",
    en: "tiktok-shop-product-trends",
    es: "tendencias-productos-tiktok-shop",
  },
  "ugc-reklam-hooklari": {
    tr: "ugc-reklam-hooklari",
    en: "ugc-ad-hooks-that-convert",
    es: "ganchos-anuncios-ugc",
  },
  "amazon-listing-seo": {
    tr: "amazon-listing-seo",
    en: "amazon-listing-seo-guide",
    es: "seo-de-listados-amazon",
  },
  "tedarikci-dogrulama": {
    tr: "tedarikci-dogrulama",
    en: "supplier-verification-checklist",
    es: "verificacion-de-proveedores",
  },
  "alibaba-moq-pazarlik": {
    tr: "alibaba-moq-pazarlik",
    en: "alibaba-moq-negotiation",
    es: "negociar-moq-alibaba",
  },
  "fiyatlandirma-buy-box": {
    tr: "fiyatlandirma-buy-box",
    en: "pricing-and-buy-box",
    es: "precio-y-buy-box",
  },
  "iade-orani-dusurmek": {
    tr: "iade-orani-dusurmek",
    en: "reduce-return-rate",
    es: "reducir-tasa-devoluciones",
  },
  "birim-ekonomi-kar-hesabi": {
    tr: "birim-ekonomi-kar-hesabi",
    en: "unit-economics-profit-math",
    es: "economia-unitaria-margen",
  },
  "rakip-analizi-asin": {
    tr: "rakip-analizi-asin",
    en: "competitor-analysis-by-asin",
    es: "analisis-de-competencia-por-asin",
  },
  "yorum-analizi-urun-gelistirme": {
    tr: "yorum-analizi-urun-gelistirme",
    en: "review-mining-product-development",
    es: "mineria-de-resenas",
  },
  "shopify-magaza-kontrol-listesi": {
    tr: "shopify-magaza-kontrol-listesi",
    en: "shopify-store-audit-checklist",
    es: "auditoria-tienda-shopify",
  },
  "dropshippingden-markaya": {
    tr: "dropshippingden-markaya",
    en: "dropshipping-to-brand",
    es: "de-dropshipping-a-marca",
  },
  "turkiyeden-yurtdisi-satis": {
    tr: "turkiyeden-yurtdisi-satis",
    en: "sell-from-turkey-internationally",
    es: "vender-desde-turquia",
  },
  "gorsel-ve-a-plus-icerik": {
    tr: "gorsel-ve-a-plus-icerik",
    en: "visual-and-a-plus-content",
    es: "imagenes-y-contenido-a-plus",
  },
  "90-gunluk-buyume-plani": {
    tr: "90-gunluk-buyume-plani",
    en: "90-day-growth-plan",
    es: "plan-de-crecimiento-90-dias",
  },
};

/** Bir yazının (herhangi bir dildeki slug) çeviri grubunu bulur. */
export function translationGroup(slug: string): Partial<Record<"tr" | "en" | "es", string>> | null {
  for (const group of Object.values(TRANSLATIONS)) {
    if (Object.values(group).includes(slug)) return group;
  }
  return null;
}
