import type { BlogPost } from "./index";

export const POSTS_D: BlogPost[] = [
  {
    slug: "shopify-magaza-kontrol-listesi",
    title: "Shopify mağaza açılış kontrol listesi: 24 madde",
    description:
      "Yeni bir Shopify mağazasını yayına almadan önce kontrol edilmesi gereken 24 madde: ödeme, kargo, sayfa hızı, güven unsurları ve analitik.",
    category: "Büyüme",
    date: "2026-08-30",
    readMinutes: 9,
    image: "/blog/shopify-magaza-kontrol-listesi.jpg",
    imageAlt: "Dizüstü bilgisayarda mağaza tasarımı, not defteri ve ürün örnekleri",
    keywords: ["shopify mağaza", "e-ticaret kurulum", "mağaza kontrol listesi", "dönüşüm", "yayın öncesi"],
    intro: [
      "Mağaza açmak kolay, satış almak zordur. Ama en sık yapılan hata basit: yayına hazır olmayan bir mağazaya reklam vermek. Bu liste, reklam bütçesini harcamadan önce eksikleri kapatmak için.",
    ],
    sections: [
      {
        heading: "Ödeme ve sipariş (1–6)",
        paragraphs: [
          "Test siparişi vermeden hiçbir mağaza açılmamalı. Ödeme sağlayıcısının canlı modda olduğunu, sipariş e-postasının geldiğini ve iade politikasının ödeme ekranında göründüğünü doğrulayın.",
        ],
        bullets: [
          "Canlı modda ödeme testi yapıldı",
          "Test siparişi ve iade süreci çalıştı",
          "Kargo ücretleri ülke/bölgeye göre doğru",
          "Vergi ve KDV ayarları tamam",
          "İade ve cayma hakkı metni yayında",
          "Sipariş bildirimleri (e-posta + SMS) çalışıyor",
        ],
      },
      {
        heading: "Sayfa hızı ve mobil (7–11)",
        paragraphs: [
          "Mobil trafiği toplam trafiğin çoğudur. Ana sayfa 3 saniyede açılmıyorsa reklam maliyetiniz boşa gider. Kullanılmayan uygulamaları kaldırın, görselleri WebP olarak yükleyin, ilk ekranda büyük video kullanmayın.",
        ],
        bullets: [
          "Ana sayfa mobilde 3 saniye altında açılıyor",
          "Görseller sıkıştırılmış ve doğru boyutta",
          "Kullanılmayan uygulamalar kaldırıldı",
          "Butonlar başparmakla erişilebilir boyutta",
          "Form alanları mobilde tek sütun",
        ],
      },
      {
        heading: "Ürün sayfası (12–17)",
        paragraphs: [
          "Ürün sayfası satışın yapıldığı yer. İlk ekranda fiyat, kargo süresi, iade koşulu ve stok durumu görünmeli. Ölçü tablosu, kullanım videosu ve SSS ekleyin.",
        ],
        bullets: [
          "En az 5 görsel + 1 video",
          "Ölçü ve malzeme tablosu",
          "Kargo süresi ve iade koşulu ilk ekranda",
          "Sepete ekle butonu sabit ve görünür",
          "Yorum bölümü (varsa) gerçek ve tarihli",
          "İlgili ürünler / çapraz satış bloğu",
        ],
      },
      {
        heading: "Güven unsurları (18–21)",
        paragraphs: [
          "Yeni mağaza için güven en büyük engeldir. İletişim bilgisi, şirket unvanı, iade politikası ve ödeme güvenliği işaretleri görünür olmalı. 'Hakkımızda' sayfasında gerçek bir hikâye ve adres olsun.",
        ],
        bullets: [
          "İletişim sayfası: e-posta, telefon, adres",
          "İade ve kargo politikası ayrı sayfa",
          "SSL ve ödeme sağlayıcı logoları",
          "Hakkımızda: kim, nerede, nasıl üretiliyor",
        ],
      },
      {
        heading: "Analitik ve ölçüm (22–24)",
        paragraphs: [
          "Ölçmediğiniz trafiği optimize edemezsiniz. Satın alma olayı, sepete ekleme ve ürün görüntüleme olaylarını kurun. Ardından UTM düzeninizi yazın; her kampanyanın kaynağı okunabilir olsun.",
        ],
        bullets: [
          "Satın alma ve sepete ekleme olayları doğrulandı",
          "Arama konsolu ve site haritası bağlandı",
          "UTM şablonu belirlendi ve ekipçe kullanılıyor",
        ],
      },
    ],
    takeaways: [
      "Test siparişi vermeden reklam açmayın.",
      "Mobil hız 3 saniyenin üzerindeyse önce hızı düzeltin.",
      "Ürün sayfasında kargo, iade ve ölçü bilgisi ilk ekranda olsun.",
      "Satın alma olayı ve UTM düzeni kurulmadan trafik almayın.",
    ],
    faq: [
      {
        q: "Kaç ürünle açmalıyım?",
        a: "Tek ürünle odaklı bir mağaza, 50 ürünlü dağınık bir mağazadan daha hızlı öğrenir. 3–5 ürünle başlayıp veriye göre büyütün.",
      },
      {
        q: "Tema satın almak şart mı?",
        a: "Değil. Ücretsiz temalar hızlı ve yeterlidir. Fark, tema değil ürün sayfası içeriği ve teklifte oluşur.",
      },
    ],
  },
  {
    slug: "dropshippingden-markaya",
    title: "Dropshipping'den markaya: kârı koruyan 5 geçiş adımı",
    description:
      "Aynı ürünü herkes satarken marjı korumak için özel etiket, ambalaj, içerik ve müşteri deneyimiyle markaya geçiş planı.",
    category: "Büyüme",
    date: "2026-08-23",
    readMinutes: 8,
    image: "/blog/dropshippingden-markaya.jpg",
    imageAlt: "Markasız premium ambalaj kutuları, hediye kağıdı ve teşekkür kartı",
    keywords: ["dropshipping", "marka kurma", "özel etiket", "private label", "e-ticaret markası"],
    intro: [
      "Dropshipping bir başlangıç yöntemidir, iş modeli değildir. Aynı ürünü 200 satıcı satıyorsa fiyat tek rekabet aracı olur ve marj sıfıra yaklaşır. Markaya geçiş, bu döngüden çıkmanın yoludur.",
    ],
    sections: [
      {
        heading: "1. Ürünü değil, deneyimi farklılaştırın",
        paragraphs: [
          "İlk adım büyük yatırım değildir. Ambalaj, teşekkür kartı, kullanım rehberi ve iade kolaylığı ile aynı ürünü farklı gösterebilirsiniz. Müşteri ürünü değil, aldığı hissi anlatır.",
        ],
      },
      {
        heading: "2. Özel etikete geçin",
        paragraphs: [
          "Satış hacmi düzenli hale geldiğinde kendi etiketinizle üretim yaptırın. MOQ'yu düşük tutmak için standart ambalaj + kendi etiketiniz kombinasyonunu kullanın. Bu adım, fiyat karşılaştırmasından çıkmanın ilk gerçek yoludur.",
        ],
      },
      {
        heading: "3. İçerik ve eğitim ekleyin",
        paragraphs: [
          "Kurulum videosu, bakım rehberi, kullanım ipuçları. Bunlar maliyeti düşük, algılanan değeri yüksek unsurlardır. Ayrıca iade oranını düşürür; çünkü hatalı kullanım azalır.",
        ],
      },
      {
        heading: "4. Kendi stokunuzu yönetin",
        paragraphs: [
          "En azından en çok satan varyantı kendi deponuzda tutun. Teslimat süresi 3 güne inerse dönüşüm belirgin artar. Kısmi stok, tam dropshipping'den her zaman daha iyidir.",
        ],
      },
      {
        heading: "5. Müşteri listesini kurun",
        paragraphs: [
          "E-posta listesi, platform algoritmasından bağımsız tek kanalınızdır. İlk siparişten sonra 7 gün içinde kullanım ipucu, 30 gün sonra yorum isteği, 60 gün sonra tamamlayıcı ürün teklifi gönderin. Bu üç e-posta, ikinci satış maliyetini reklam maliyetinin çok altına indirir.",
        ],
      },
    ],
    takeaways: [
      "Markaya geçiş büyük yatırımla değil, ambalaj ve içerikle başlar.",
      "Özel etiket, fiyat karşılaştırmasından çıkmanın ilk adımıdır.",
      "En çok satan varyantı kendi deponuzda tutmak teslimatı hızlandırır.",
      "E-posta listesi, reklam maliyetini düşüren tek kalıcı kanaldır.",
    ],
    faq: [
      {
        q: "Ne zaman özel etikete geçmeliyim?",
        a: "Ayda 100'ün üzerinde düzenli sipariş varsa. Daha önce geçmek stok riskini artırır.",
      },
      {
        q: "Marka tescili gerekli mi?",
        a: "Satış için şart değil, koruma için gerekli. Pazaryerinde ilan koruması ve A+ içerik için tescil gerekir.",
      },
    ],
  },
  {
    slug: "turkiyeden-yurtdisi-satis",
    title: "Türkiye'den yurt dışına satış: 8 adımda ihracat kurulumu",
    description:
      "Türkiye'deki satıcılar için yurt dışı satış rehberi: pazar seçimi, fiyatlandırma, kargo, vergi, ödeme ve iade süreçleri.",
    category: "Pazaryeri",
    date: "2026-08-16",
    readMinutes: 9,
    image: "/blog/turkiyeden-yurtdisi-satis.jpg",
    imageAlt: "Kargo kutusu, dünya haritası, pasaport ve ulaşım modelleri",
    keywords: ["yurt dışı satış", "ihracat e-ticaret", "cross border", "etsy türkiye", "uluslararası kargo"],
    intro: [
      "Türkiye'den yurt dışına satış, kur avantajı ve üretim gücü nedeniyle cazip. Ama kargo, vergi ve iade süreçleri yanlış kurulursa kâr kâğıt üzerinde kalır.",
    ],
    sections: [
      {
        heading: "1. Pazarı ürünle değil, alıcıyla seçin",
        paragraphs: [
          "Hedef pazarı belirlerken dil, teslimat süresi ve ödeme alışkanlığı belirleyicidir. Almanya ve Hollanda'da hızlı teslimat beklentisi yüksektir; ABD'de fiyat ve kargo süresi dengesi farklıdır. Aynı ürün her pazarda aynı hikâyeyle satmaz.",
        ],
      },
      {
        heading: "2. Fiyatı kargo ile birlikte kurun",
        paragraphs: [
          "Uluslararası kargo, ürün maliyetinin yarısı kadar olabilir. Fiyatı ürün + kargo + vergi + komisyon üzerine kurun. Kargo süresini 5–10 gün olarak doğru yazın; abartılı vaat iade ve kötü yorum getirir.",
        ],
      },
      {
        heading: "3. Gümrük ve vergi kurallarını öğrenin",
        paragraphs: [
          "AB'de IOSS ile düşük değerli gönderilerde KDV peşin tahsil edilebilir. ABD'de de minimis eşiği vardır. Yanlış beyan, gümrükte bekleme ve müşteri kaybı demektir. Gönderi evrakını eksiksiz hazırlayın.",
        ],
      },
      {
        heading: "4. Ödeme altyapısını doğru seçin",
        paragraphs: [
          "Paddle gibi Merchant of Record sağlayıcıları vergi uyumunu üstlenir; Stripe/PayPal ise esneklik verir ama uyum sizin sorumluluğunuzdadır. Hangi modeli seçerseniz seçin, iade ve ters ibraz politikası yazılı olsun.",
        ],
      },
      {
        heading: "5. Kargo ortağını test edin",
        paragraphs: [
          "İlk 20 gönderide iki farklı kargo firması kullanın ve teslim sürelerini ölçün. Takip sisteminin müşteriyle paylaşılabilir olması şart. Kaybolan kargo oranı %2'yi geçiyorsa taşıyıcıyı değiştirin.",
        ],
      },
      {
        heading: "6. İade sürecini önceden yazın",
        paragraphs: [
          "Uluslararası iade kargosu çoğu zaman ürün bedelinden pahalıdır. Bu yüzden 'iade göndermeyin, kısmi geri ödeme yapalım' politikası yaygındır. Bunu açıkça yazın; sürpriz olmasın.",
        ],
      },
      {
        heading: "7. Dil ve yerelleştirme",
        paragraphs: [
          "Ürün sayfasını hedef pazarın diline çevirin, ölçüyü yerel birime çevirin, para birimini yerel olarak gösterin. Makine çevirisi yeterli değildir; en azından başlık ve ilk paragrafı anadil kontrolünden geçirin.",
        ],
      },
      {
        heading: "8. Küçük bir pazarla başlayın",
        paragraphs: [
          "Tek pazarda 100 sipariş almak, beş pazarda 20 sipariş almaktan daha öğreticidir. Süreç oturduktan sonra ikinci pazara geçin.",
        ],
      },
    ],
    takeaways: [
      "Pazar seçimi ürün değil alıcı beklentisiyle yapılır.",
      "Uluslararası kargo maliyeti fiyatın içine mutlaka girmeli.",
      "IOSS ve de minimis kuralları bilinmeden satış başlatmayın.",
      "Tek pazarda derinleşin, sonra ikinci pazara geçin.",
    ],
    faq: [
      {
        q: "Şirket kurmadan yurt dışına satabilir miyim?",
        a: "Bazı pazaryerleri ve ödeme sağlayıcıları şirket bilgisi ister. Düzenli satışa geçmeden önce mali müşavirinizle yapıyı netleştirin.",
      },
      {
        q: "En zor kısım hangisi?",
        a: "Kargo ve iade. Ürün ve pazarlama genellikle çözülür; lojistik maliyeti ve iade süreci kârı belirler.",
      },
    ],
  },
  {
    slug: "gorsel-ve-a-plus-icerik",
    title: "Ürün görselleri ve A+ içerik: dönüşümü artıran brief",
    description:
      "Ürün fotoğrafı çekimi için brief nasıl yazılır? Ana görsel, ölçü, kullanım ve karşılaştırma karelerini planlama rehberi.",
    category: "Pazarlama",
    date: "2026-08-09",
    readMinutes: 8,
    image: "/blog/gorsel-ve-a-plus-icerik.jpg",
    imageAlt: "Stüdyoda ürün fotoğrafı çekimi, ışık ve tripod",
    keywords: ["ürün fotoğrafı", "A+ içerik", "görsel brief", "dönüşüm", "listing görseli"],
    intro: [
      "Müşteri metni okumadan önce görsele bakar. Bu yüzden görsel, süs değil satış aracıdır. Kötü brief, iyi fotoğrafçıyla bile kötü sonuç verir.",
    ],
    sections: [
      {
        heading: "Brief'in ilk kuralı: kareyi amaca bağlayın",
        paragraphs: [
          "Her karenin tek bir işi olmalı: ürünü tanıtmak, ölçü vermek, kullanımı göstermek, güven vermek veya karşılaştırmak. Brief'te her kare için tek cümlelik amaç yazın. Fotoğrafçı bu cümleyi bilmezse estetik ama satmayan kareler üretir.",
        ],
      },
      {
        heading: "Kare 1: ana görsel",
        paragraphs: [
          "Beyaz fon, ürün karenin %85'ini doldurmalı, gölge kontrollü olmalı. Pazaryeri kurallarına uyun (çerçeve, metin ve logo yasak). Ana görselin işi tıklama almak, satış yapmak değil.",
        ],
      },
      {
        heading: "Kare 2–3: ölçü ve içerik",
        paragraphs: [
          "Ölçü tablosu görseli, iade oranını düşüren en etkili karedir. Kutu içeriğini de gösterin; 'paket içeriği' sorusu en sık sorulan sorudur. Yazılar mobilde okunacak büyüklükte olmalı: en az 24 px yükseklik.",
        ],
      },
      {
        heading: "Kare 4–5: kullanım anı",
        paragraphs: [
          "Ürünü gerçek bir ortamda, gerçek bir kullanıcıyla gösterin. Mutfak, banyo, ofis, spor salonu. Bu kareler müşterinin kendini hayal etmesini sağlar ve listing metninin yerini kısmen doldurur.",
        ],
      },
      {
        heading: "Kare 6–7: fark ve karşılaştırma",
        paragraphs: [
          "Rakip marka adı kullanmadan 'diğer modeller' ile karşılaştırma tablosu hazırlayın. Malzeme, garanti, aksesuar sayısı gibi ölçülebilir farkları gösterin. Abartılı iddia yerine kanıt koyun.",
        ],
      },
      {
        heading: "A+ içerik nasıl kurgulanır",
        paragraphs: [
          "A+ içerik altı bölümden oluşur: marka hikâyesi, ürünün çözdüğü sorun, ölçü/uyumluluk, kullanım adımları, kalite/test kanıtı ve karşılaştırma. Her bölümde bir görsel ve en fazla 40 kelime metin kullanın.",
          "A+ içeriği yayına aldıktan sonra 30 gün boyunca dönüşüm oranını izleyin. Artış yoksa görselleri test edin; A+ içeriğin kendisi değil, kurgusu sonuç verir.",
        ],
      },
    ],
    takeaways: [
      "Her görselin tek bir amacı olmalı; brief'te amaç yazılmalı.",
      "Ölçü ve kutu içeriği kareleri iade oranını doğrudan düşürür.",
      "Kullanım anı görselleri, müşterinin ürünü sahiplenmesini sağlar.",
      "A+ içerikte görsel + kısa metin; 30 gün sonra dönüşümü ölçün.",
    ],
    faq: [
      {
        q: "Telefonla çekim yeterli mi?",
        a: "İyi ışık ve sabit bir düzenekle evet. Beyaz fon, iki ışık ve tripod ile başlangıç için yeterli sonuç alınır.",
      },
      {
        q: "Kaç görsel gerekli?",
        a: "En az yedi: ana görsel, iki ölçü/içerik, iki kullanım, bir fark, bir ambalaj.",
      },
    ],
  },
  {
    slug: "90-gunluk-buyume-plani",
    title: "90 günlük büyüme planı: sıfırdan ilk 100 siparişe",
    description:
      "Yeni bir e-ticaret mağazası için 90 günlük plan: haftalık hedefler, bütçe dağılımı, ölçüm metrikleri ve durma/ölçekleme kararları.",
    category: "Büyüme",
    date: "2026-08-02",
    readMinutes: 10,
    image: "/blog/90-gunluk-buyume-plani.jpg",
    imageAlt: "Takvim, yükselen grafik ve yapışkan notlarla büyüme planı masası",
    keywords: ["90 günlük plan", "e-ticaret büyüme", "ilk 100 sipariş", "büyüme stratejisi", "pazarlama planı"],
    intro: [
      "İlk 90 günün amacı kâr değil, öğrenmektir. Hangi ürünün, hangi mesajın ve hangi kanalın çalıştığını öğrenmeden büyümek, hatayı büyütmek olur.",
      "Aşağıdaki plan üç aya bölünmüştür: doğrulama, tekrar ve ölçekleme.",
    ],
    sections: [
      {
        heading: "1–30 gün: doğrulama",
        paragraphs: [
          "Bu ayın hedefi 10–20 sipariş ve net bir öğrenme. Ürün seçimi, ürün sayfası, ödeme altyapısı ve analitik kurulumu tamamlanır. Reklam bütçesi küçük tutulur: günlük 10–20 dolar.",
        ],
        bullets: [
          "Hafta 1: ürün + tedarikçi doğrulama, numune",
          "Hafta 2: ürün sayfası, görsel brief, ödeme testi",
          "Hafta 3: ilk reklam seti (3 hook × 2 kitle)",
          "Hafta 4: veri okuma, en iyi hook'u seçme",
        ],
      },
      {
        heading: "31–60 gün: tekrar",
        paragraphs: [
          "Kazanan mesajı bulduysanız aynı mesajı farklı formatlarda tekrarlayın. Ürün sayfasında iade oranını düşürecek ölçü ve video ekleyin. E-posta akışı kurun: hoş geldin, terk edilen sepet, yorum isteği.",
        ],
        bullets: [
          "Hedef: 30–50 sipariş",
          "Hedef: sepete ekleme oranı %4 üzeri",
          "Hedef: CAC'ı ilk ayın %70'ine indirmek",
          "Hedef: ilk 10 müşteri yorumu",
        ],
      },
      {
        heading: "61–90 gün: ölçekleme",
        paragraphs: [
          "Kâr eden reklam setine bütçe artırın, zarar edeni kapatın. İkinci bir kanal ekleyin (organik içerik, pazaryeri veya affiliate). Stok planını 60 günlük talebe göre güncelleyin.",
        ],
        bullets: [
          "Hedef: 100 toplam sipariş",
          "Hedef: net marj %20 üzeri",
          "Hedef: iade oranı kategori ortalamasının altında",
          "Hedef: tek kanala bağımlılığı azaltmak",
        ],
      },
      {
        heading: "Bütçe dağılımı",
        paragraphs: [
          "İlk 90 günde bütçenin %50'si reklama, %25'i stoka, %15'i içerik ve görsele, %10'u araç ve yazılıma gitmeli. Reklam bütçesini tek seferde büyütmek yerine haftalık %20 artırın; ani artış öğrenme aşamasını bozar.",
        ],
      },
      {
        heading: "Hangi durumda durmalı",
        paragraphs: [
          "60 gün sonunda CAC ürün kârının üzerindeyse, sepete ekleme oranı %2'nin altındaysa ve iade oranı %15'i geçiyorsa ürünü değiştirin. Israrla aynı ürünü itmek, bütçeyi öğrenme yerine yakmak demektir.",
        ],
      },
      {
        heading: "Haftalık ritim",
        paragraphs: [
          "Her pazartesi 45 dakikalık tek bir toplantı yeterli: geçen haftanın dört metriği (sipariş, CAC, sepete ekleme, iade), bu haftanın tek deneyi ve stok durumu. Üç ayda 12 deney yaparsanız hangi mesajın çalıştığını kesin bilirsiniz.",
        ],
      },
    ],
    takeaways: [
      "İlk 90 günün hedefi kâr değil, öğrenmedir.",
      "Reklam bütçesini haftalık %20 artırın; ani artış öğrenmeyi bozar.",
      "60. günde CAC ürün kârının üzerindeyse ürünü değiştirin.",
      "Haftada bir toplantı, ayda dört deney: ölçülebilir büyümenin ritmi budur.",
    ],
    faq: [
      {
        q: "90 günde kâr etmek gerçekçi mi?",
        a: "İlk üründe genellikle değil. Hedef, ikinci ve üçüncü ayda net marjı pozitife çekmek ve tekrar eden bir satış motoru kurmaktır.",
      },
      {
        q: "Kaç ürün test etmeliyim?",
        a: "90 günde en fazla 2–3 ürün. Daha fazlası dikkat ve bütçeyi böler; hiçbiri hakkında yeterli veri toplanmaz.",
      },
    ],
  },
];
