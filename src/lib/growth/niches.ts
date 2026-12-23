/**
 * BÜYÜME MOTORU — SEO niş listesi (saf veri; istemci ve sunucu paylaşır).
 *
 * NEDEN SABİT LİSTE: Sayfa adresleri (`/kazanan-urun/<slug>`) ve sitemap
 * girişleri önceden bilinmeli. Her niş, günlük radar işinin yazdığı ölçülmüş
 * satırlarla (`radar_items.niche`) eşleşir; sayfa içeriği bu satırlardan
 * ÜRETİLİR, burada elle yazılmış rakam yoktur.
 *
 * Fiyat bandı ve marj yüzdesi burada yalnız "radar varsayılanı" olarak durur;
 * sayfada ÖLÇÜM değil TAHMİN olarak etiketlenir.
 */

export const NICHE_BASE_PATH = "/kazanan-urun";

export type GrowthNiche = {
  /** URL parçası (Türkçe, SEO dostu). */
  slug: string;
  /** `radar_items.niche` ile birebir eşleşen değer. */
  radarNiche: string;
  /** Sayfa başlığında kullanılan Türkçe ad. */
  name: string;
  /** Radarın yazdığı ürün adı (İngilizce, ölçülmüş satırın başlığı). */
  productTitle: string;
  /** Ölçüm için kullanılan arama terimi (Google Trends / Wikipedia). */
  searchTerm: string;
  /** Videoda gösterilen ürün fotoğrafı (public altındaki yol). */
  photo: string;
  category: string;
  platform: string;
  /** Meta anahtar kelimeleri (Türkçe arama niyeti). */
  keywords: string[];
  intro: string;
  audience: string;
  priceMinUsd: number;
  priceMaxUsd: number;
  marginPct: number;
};

export const GROWTH_NICHES: GrowthNiche[] = [
  {
    slug: "tasinabilir-boyun-fani",
    radarNiche: "Summer Gadgets",
    name: "Taşınabilir boyun fanı",
    productTitle: "Portable Neck Fan",
    searchTerm: "neck fan",
    photo: "/growth/products/tasinabilir-boyun-fani.jpg",
    category: "Teknoloji aksesuarı",
    platform: "TikTok Shop",
    keywords: ["boyun fanı", "taşınabilir fan", "neck fan", "yaz ürünü satmak"],
    intro:
      "Yaz aylarında dışarıda çalışanlar, etkinliklere gidenler ve sıcak iklimde yaşayanlar için taşınabilir boyun fanı tekrar tekrar aranan bir ürün. Talep mevsimsel olduğu için stok ve reklam takvimini talebin yükseldiği haftalara göre kurmak gerekir.",
    audience: "Dışarıda çalışanlar, festival ve tatil ziyaretçileri, sıcak iklim sakinleri",
    priceMinUsd: 19,
    priceMaxUsd: 39,
    marginPct: 42,
  },
  {
    slug: "evcil-hayvan-tuy-toplayici",
    radarNiche: "Pet Care",
    name: "Evcil hayvan tüy toplayıcı",
    productTitle: "Reusable Pet Hair Remover Roller",
    searchTerm: "pet hair remover",
    photo: "/growth/products/evcil-hayvan-tuy-toplayici.png",
    category: "Evcil hayvan bakımı",
    platform: "Amazon",
    keywords: ["evcil hayvan tüy toplayıcı", "pet hair remover", "kedi köpek tüyü temizleme"],
    intro:
      "Evcil hayvan sahipleri koltuk, halı ve kıyafetteki tüylerle sürekli uğraşır. Tekrar kullanılabilen tüy toplayıcı, yapışkanlı rulolardan farklı olarak sürekli gider yaratmaz; bu yüzden tekrar satın alınan bir ürün yerine tek seferlik güçlü bir ihtiyaç ürünüdür.",
    audience: "Kedi ve köpek sahipleri, ev temizliğine önem veren aileler",
    priceMinUsd: 12,
    priceMaxUsd: 29,
    marginPct: 46,
  },
  {
    slug: "celik-termos-bardak",
    radarNiche: "Drinkware",
    name: "Çelik termos bardak",
    productTitle: "Insulated Stanley-Style Tumbler",
    searchTerm: "insulated tumbler",
    photo: "/growth/products/celik-termos-bardak.png",
    category: "Mutfak / içecek",
    platform: "Shopify",
    keywords: ["çelik termos bardak", "insulated tumbler", "samowar bardak", "termos kupa"],
    intro:
      "Çift cidarlı çelik bardaklar hem günlük kullanımda hem hediye olarak talep görür. Marka benzeri modellerde rekabet yüksektir; ayırt edici renk, kapak veya set seçenekleriyle konumlanmak gerekir.",
    audience: "Günlük kahve/çay tüketicileri, ofis çalışanları, hediye arayanlar",
    priceMinUsd: 24,
    priceMaxUsd: 45,
    marginPct: 38,
  },
  {
    slug: "durus-duzeltici-korse",
    radarNiche: "Health & Posture",
    name: "Duruş düzeltici korse",
    productTitle: "Posture Corrector Brace",
    searchTerm: "posture corrector",
    photo: "/growth/products/durus-duzeltici-korse.jpg",
    category: "Sağlık",
    platform: "Amazon",
    keywords: ["duruş düzeltici", "posture corrector", "kamburluk korse", "sırt desteği"],
    intro:
      "Masa başı çalışan kişilerde boyun ve sırt ağrısı yaygın bir sorundur. Duruş düzeltici korseler bu ihtiyaca doğrudan cevap verir; ancak beden ölçüsü ve kullanım süresi beklentisini doğru anlatmak iade oranını belirler.",
    audience: "Masa başı çalışanlar, uzun süre ayakta duranlar, sporcular",
    priceMinUsd: 18,
    priceMaxUsd: 39,
    marginPct: 44,
  },
  {
    slug: "gun-batimi-projeksiyon-lambasi",
    radarNiche: "Room Decor",
    name: "Gün batımı projeksiyon lambası",
    productTitle: "Sunset Projection Lamp",
    searchTerm: "sunset lamp",
    photo: "/growth/products/gun-batimi-projeksiyon-lambasi.jpg",
    category: "Ev dekorasyonu",
    platform: "TikTok Shop",
    keywords: ["gün batımı lambası", "sunset lamp", "projeksiyon lambası", "oda dekoru"],
    intro:
      "Gün batımı lambası kısa videolarda sık görünen, görsel olarak güçlü bir dekor ürünüdür. Ürünün kendisi küçük ve hafiftir; satışı asıl olarak fotoğraf ve video kalitesi belirler.",
    audience: "Genç yetişkinler, öğrenci odaları, içerik üreticileri",
    priceMinUsd: 15,
    priceMaxUsd: 34,
    marginPct: 48,
  },
  {
    slug: "direnc-lastigi-seti",
    radarNiche: "Home Gym",
    name: "Direnç lastiği seti",
    productTitle: "Resistance Bands Set with Handles",
    searchTerm: "resistance bands set",
    photo: "/growth/products/direnc-lastigi-seti.png",
    category: "Fitness",
    platform: "Amazon",
    keywords: ["direnç lastiği seti", "resistance bands", "evde spor ekipmanı", "lastik set"],
    intro:
      "Evde spor yapmak isteyenler için direnç lastiği seti düşük maliyetli, taşınabilir bir çözümdür. Set içeriği (kulp, kapı bağlantısı, farklı direnç seviyeleri) rakiplerden ayrışmak için önemlidir.",
    audience: "Evde spor yapanlar, yeni başlayanlar, seyahat edenler",
    priceMinUsd: 20,
    priceMaxUsd: 42,
    marginPct: 40,
  },
  {
    slug: "ayarlanabilir-laptop-standi",
    radarNiche: "Remote Work",
    name: "Ayarlanabilir laptop standı",
    productTitle: "Adjustable Laptop Stand",
    searchTerm: "laptop stand",
    photo: "/growth/products/ayarlanabilir-laptop-standi.jpg",
    category: "Ofis",
    platform: "Amazon",
    keywords: ["laptop standı", "notebook yükseltici", "ayarlanabilir laptop standı", "ofis ekipmanı"],
    intro:
      "Uzaktan çalışan kişi sayısı arttıkça ergonomik masa ekipmanına talep kalıcı hale geldi. Katlanabilir ve yüksekliği ayarlanabilir modeller hem ev hem ofis için tercih edilir.",
    audience: "Uzaktan çalışanlar, öğrenciler, ofis çalışanları",
    priceMinUsd: 26,
    priceMaxUsd: 55,
    marginPct: 36,
  },
  {
    slug: "silikon-mutfak-gerecleri-seti",
    radarNiche: "Kitchen Tools",
    name: "Silikon mutfak gereçleri seti",
    productTitle: "Silicone Kitchen Utensil Set",
    searchTerm: "silicone utensils",
    photo: "/growth/products/silikon-mutfak-gerecleri-seti.jpg",
    category: "Mutfak",
    platform: "Etsy",
    keywords: ["silikon mutfak gereçleri", "mutfak spatulası seti", "silicone utensils", "yapışmaz tava gereci"],
    intro:
      "Yapışmaz tavaları çizmeyen silikon gereçler, mutfak yenileyen ve çeyiz hazırlayan kişilerin sık aradığı setlerdir. Renk ve set içeriği seçenekleri dönüşümü doğrudan etkiler.",
    audience: "Ev aşçıları, yeni ev kuranlar, hediye alıcıları",
    priceMinUsd: 22,
    priceMaxUsd: 49,
    marginPct: 41,
  },
  {
    slug: "manyetik-araba-telefon-tutucu",
    radarNiche: "Car Accessories",
    name: "Manyetik araba telefon tutucu",
    productTitle: "Magnetic Phone Mount for Car",
    searchTerm: "magnetic car mount",
    photo: "/growth/products/manyetik-araba-telefon-tutucu.jpg",
    category: "Oto aksesuar",
    platform: "Amazon",
    keywords: ["manyetik telefon tutucu", "araba telefon tutucu", "magnetic car mount"],
    intro:
      "Araç içinde telefonu güvenli ve tek elle takıp çıkarabileceği bir tutucu arayan sürücü sayısı yüksektir. Ürün küçük ve hafiftir; mıknatıs gücü ve uyumluluk net anlatılmalıdır.",
    audience: "Sürücüler, kurye ve taksi şoförleri",
    priceMinUsd: 14,
    priceMaxUsd: 32,
    marginPct: 45,
  },
  {
    slug: "led-makyaj-ayna",
    radarNiche: "Beauty Setup",
    name: "LED ışıklı makyaj aynası",
    productTitle: "LED Sunset Wall Mirror",
    searchTerm: "led wall mirror",
    photo: "/growth/products/led-makyaj-ayna.jpg",
    category: "Güzellik",
    platform: "TikTok Shop",
    keywords: ["led makyaj aynası", "ışıklı ayna", "led wall mirror", "makyaj masası aynası"],
    intro:
      "Işıklı aynalar hem makyaj masasında hem dekor olarak kullanılır. Kırılgan bir ürün olduğu için paketleme ve kargo maliyeti marjı doğrudan etkiler; sayfadaki hesaplayıcıyla kargo dahil maliyeti çıkarmak gerekir.",
    audience: "Makyaj ve bakım ile ilgilenenler, içerik üreticileri, hediye alıcıları",
    priceMinUsd: 29,
    priceMaxUsd: 69,
    marginPct: 43,
  },
];

export function nicheBySlug(slug: string): GrowthNiche | undefined {
  return GROWTH_NICHES.find((n) => n.slug === slug);
}

export function nichePath(slug: string): string {
  return `${NICHE_BASE_PATH}/${slug}`;
}
