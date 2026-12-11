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
  "tiktok-shop-urun-trendleri": { tr: "tiktok-shop-urun-trendleri" },
  "ugc-reklam-hooklari": { tr: "ugc-reklam-hooklari" },
  "amazon-listing-seo": { tr: "amazon-listing-seo" },
  "tedarikci-dogrulama": { tr: "tedarikci-dogrulama" },
  "alibaba-moq-pazarlik": { tr: "alibaba-moq-pazarlik" },
  "fiyatlandirma-buy-box": { tr: "fiyatlandirma-buy-box" },
  "iade-orani-dusurmek": { tr: "iade-orani-dusurmek" },
  "birim-ekonomi-kar-hesabi": { tr: "birim-ekonomi-kar-hesabi" },
  "rakip-analizi-asin": { tr: "rakip-analizi-asin" },
  "yorum-analizi-urun-gelistirme": { tr: "yorum-analizi-urun-gelistirme" },
  "shopify-magaza-kontrol-listesi": { tr: "shopify-magaza-kontrol-listesi" },
  "dropshippingden-markaya": { tr: "dropshippingden-markaya" },
  "turkiyeden-yurtdisi-satis": { tr: "turkiyeden-yurtdisi-satis" },
  "gorsel-ve-a-plus-icerik": { tr: "gorsel-ve-a-plus-icerik" },
  "90-gunluk-buyume-plani": { tr: "90-gunluk-buyume-plani" },
};

/** Bir yazının (herhangi bir dildeki slug) çeviri grubunu bulur. */
export function translationGroup(slug: string): Partial<Record<"tr" | "en" | "es", string>> | null {
  for (const group of Object.values(TRANSLATIONS)) {
    if (Object.values(group).includes(slug)) return group;
  }
  return null;
}
