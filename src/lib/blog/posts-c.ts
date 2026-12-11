import type { BlogPost } from "./index";

export const POSTS_C: BlogPost[] = [
  {
    slug: "fiyatlandirma-buy-box",
    title: "Fiyatlandırma ve Buy Box: rekabette kaybetmeden kâr korumak",
    description:
      "Buy Box'ı kazanmak için fiyat, kargo hızı ve satıcı metrikleri nasıl çalışır? Kârı koruyan fiyat stratejisi ve otomatik fiyat takibi rehberi.",
    category: "Pazaryeri",
    date: "2026-10-04",
    readMinutes: 8,
    image: "/blog/fiyatlandirma-buy-box.jpg",
    imageAlt: "Ürün kutusu, fiyat etiketi ve pazaryeri sayfası gösteren telefon",
    keywords: ["buy box", "fiyatlandırma", "amazon fiyat", "rekabet", "kâr marjı"],
    intro: [
      "Buy Box, aynı ilanda satan satıcılar arasında satışı kimin alacağını belirler. Çoğu satıcı bunu yalnızca fiyat yarışı sanır. Oysa karar; fiyat, teslimat vaadi, stok sürekliliği ve hesap sağlığı metriklerinin birleşimidir.",
    ],
    sections: [
      {
        heading: "Buy Box'ı belirleyen dört faktör",
        paragraphs: [
          "Fiyat toplam maliyet (kargo dahil) üzerinden karşılaştırılır. Teslimat hızı ve stokta olma sürekliliği ağırlıklıdır. Sipariş iptal oranı ve geç kargo oranı düşük olmalı. Son olarak hesap yaşı ve satıcı puanı devreye girer.",
        ],
        bullets: [
          "Kargo dahil toplam fiyat",
          "Teslimat vaadi (Prime / hızlı kargo)",
          "Stok sürekliliği",
          "İptal, geç kargo ve olumsuz geri bildirim oranı",
        ],
      },
      {
        heading: "Fiyatı maliyetten yukarı sabitleyin",
        paragraphs: [
          "Otomatik fiyat kuralı yazarken taban fiyatı net maliyetin altına koymayın. Taban = landed cost + komisyon + kargo + hedef net kâr. Rakip 1 dolar düşürdü diye tabanın altına inmek, ciroyu büyütüp kârı yok eder.",
        ],
      },
      {
        heading: "Fiyat savaşına girmek yerine paket kurun",
        paragraphs: [
          "Aynı ürünü aynı fiyatla satmak yerine 2'li veya 3'lü set oluşturun. Set fiyatı tek ürün × 2'den düşük görünür, birim kâr ise artar. Ayrıca set, doğrudan fiyat karşılaştırmasından çıkar; müşteri 'aynı ürün mü' diye kıyaslayamaz.",
        ],
      },
      {
        heading: "Zamanlama: fiyatı ne zaman değiştirmeli",
        paragraphs: [
          "Fiyatı günde birkaç kez değiştirmek algoritmaya güven sinyali vermez, aksine oynaklık yaratır. Haftada bir kez, rakip ve stok verisine bakarak karar verin. Kampanya dönemlerinde indirimi önceden planlayın; son dakika indirimi kârı yer.",
        ],
      },
      {
        heading: "Kârı koruyan üç kural",
        paragraphs: [
          "Bir: taban fiyatın altına inen otomatik kural yazmayın. İki: iade oranı yüksek üründe fiyatı yukarı çekin, indirimle hacim kovalamayın. Üç: her ay ürün bazında net kârı raporlayın; zarar eden ürünü listeden çıkarın.",
        ],
      },
    ],
    takeaways: [
      "Buy Box kararı yalnız fiyat değil; teslimat, stok ve hesap sağlığıdır.",
      "Otomatik fiyat kuralında taban fiyat net maliyetin altında olmamalı.",
      "Fiyat savaşı yerine çoklu paket ile karşılaştırmadan çıkın.",
      "Ayda bir ürün bazında net kârı raporlayın, zarar edeni çıkarın.",
    ],
    faq: [
      {
        q: "Buy Box'ı kaybedersem satış durur mu?",
        a: "Büyük ölçüde durur; müşteriler genellikle ilk gördükleri satıcıdan alır. Uzun süreli kayıp varsa fiyat, stok ve kargo vaadini birlikte kontrol edin.",
      },
      {
        q: "Rakip sürekli fiyat düşürüyorsa ne yapmalıyım?",
        a: "Tabanın altına inmeyin; paket, hediye veya hızlı kargo ile farklılaşın. Sürekli diplik fiyat, iki tarafın da zarar ettiği bir yarıştır.",
      },
    ],
  },
  {
    slug: "iade-orani-dusurmek",
    title: "İade oranını düşürmenin 9 yolu: listing'den ambalaja",
    description:
      "İadelerin gerçek nedenlerini ölçmek, listing ve ambalajı düzeltmek ve iade oranını kalıcı olarak düşürmek için uygulanabilir adımlar.",
    category: "Maliyet & Kâr",
    date: "2026-09-27",
    readMinutes: 9,
    image: "/blog/iade-orani-dusurmek.jpg",
    imageAlt: "İade edilen ürün, kargo kutusu ve yorum notları",
    keywords: ["iade oranı", "iade yönetimi", "müşteri memnuniyeti", "ürün açıklaması", "e-ticaret kârı"],
    intro: [
      "İade, kargo ve yeniden paketleme maliyetiyle birlikte kârın en sessiz katilidir. %20 iade oranı, %25 marjı olan bir üründe kârın neredeyse tamamını yer.",
      "İyi haber: iadelerin büyük kısmı üründen değil, beklenti uyuşmazlığından kaynaklanır. Beklentiyi doğru kurmak sizin elinizde.",
    ],
    sections: [
      {
        heading: "1. İade nedenlerini kodlayın",
        paragraphs: [
          "İadeleri 'beden uymadı', 'hasarlı geldi', 'farklı ürün', 'beklentimi karşılamadı' gibi kodlara ayırın. Aylık dağılıma bakın. En büyük dilim genellikle açıklama ve görsel eksikliğidir, kalite değil.",
        ],
      },
      {
        heading: "2. Ölçüleri ve uyumluluğu tabloya dökün",
        paragraphs: [
          "Ürünün gerçek ölçüsünü, toleransı ve uyumlu olduğu modelleri yazın. Giyimde beden tablosu, elektronikte uyumluluk listesi, mobilyada montaj ölçüsü. Bu tek adım, iade oranını en hızlı düşüren değişikliktir.",
        ],
      },
      {
        heading: "3. Fotoğrafta ölçek gösterin",
        paragraphs: [
          "Beyaz fonlu ürün fotoğrafı ölçek vermez. Yanına el, masa veya günlük bir nesne koyun. 'Göründüğünden küçük' iadelerinin ana nedeni ölçek eksikliğidir.",
        ],
      },
      {
        heading: "4. Renk sapmasını azaltın",
        paragraphs: [
          "Ekran farkı gerçektir ama aşırı doygun fotoğraf iade üretir. Ürünü gün ışığında çekin, filtre kullanmayın. Renk seçeneklerini ayrı fotoğraflarla gösterin; tek fotoğrafta varyant göstermek karışıklık yaratır.",
        ],
      },
      {
        heading: "5. Ambalajı nakliyeye göre tasarlayın",
        paragraphs: [
          "Hasarlı teslimat, en pahalı iade türüdür: hem ürün hem kargo hem itibar kaybı. Ürünün hareket etmeyeceği bir iç ambalaj kullanın. Kırılgan ürünlerde köşe koruması ekleyin; 20 kuruşluk köşe koruması 15 dolarlık iadeyi engeller.",
        ],
      },
      {
        heading: "6. Kargo süresini gerçek yazın",
        paragraphs: [
          "Teslimat vaadini abartmak, 'hâlâ gelmedi' kaynaklı iptalleri artırır. Gerçek süreyi yazın ve kargo takip linkini sipariş e-postasına ekleyin. Belirsizlik, gecikmeden daha çok iptal üretir.",
        ],
      },
      {
        heading: "7. Kullanım rehberi ekleyin",
        paragraphs: [
          "Kurulum ve bakım hatası, iadelerin küçümsenen nedenidir. Kısa bir video veya tek sayfalık kart, 'çalışmıyor' iadelerini belirgin şekilde azaltır.",
        ],
      },
      {
        heading: "8. İade sürecini hızlandırın",
        paragraphs: [
          "Yavaş iade süreci, kötü yorum ve düşük satıcı puanı getirir. Ön onaylı iade etiketi ve hızlı geri ödeme, satıcı puanını korur. Bazı ürünlerde iadeyi istememek (keep it) maliyeti düşürür.",
        ],
      },
      {
        heading: "9. İade oranını kâr tablosuna yazın",
        paragraphs: [
          "Ürün bazında iade oranını aylık izleyin. %8'in üzerindeki ürünlerde ya açıklamayı düzeltin ya ürünü değiştirin. İade oranı bilinmeyen ürün, kârı bilinmeyen üründür.",
        ],
      },
    ],
    takeaways: [
      "İadelerin çoğu kalite değil beklenti uyuşmazlığıdır; açıklama ve görsel düzeltmesi en hızlı çözümdür.",
      "Ölçek gösteren fotoğraf ve ölçü tablosu iade oranını doğrudan düşürür.",
      "Ambalaj maliyeti, hasar iadesinden çok daha ucuzdur.",
      "İade oranını ürün bazında aylık izleyin; %8 üzeri alarm sayılır.",
    ],
    faq: [
      {
        q: "İadeyi tamamen sıfırlamak mümkün mü?",
        a: "Hayır. Hedef kategori ortalamasının altına inmektir. Giyimde %10–15, ev ürünlerinde %3–6 normal kabul edilir.",
      },
      {
        q: "İade etiketini ücretsiz yapmalı mıyım?",
        a: "Ürün fiyatı ve iade oranına bağlı. Ücretsiz iade dönüşümü artırır ama maliyeti fiyata yansıtmanız gerekir.",
      },
    ],
  },
  {
    slug: "birim-ekonomi-kar-hesabi",
    title: "Birim ekonomi: tek ürünün kârını 6 satırda hesaplayın",
    description:
      "Bir ürünün gerçek kârını gösteren altı satırlık tablo: gelir, ürün maliyeti, kargo, komisyon, reklam ve iade. Örnek hesaplarla birlikte.",
    category: "Maliyet & Kâr",
    date: "2026-09-20",
    readMinutes: 8,
    image: "/blog/birim-ekonomi-kar-hesabi.jpg",
    imageAlt: "Hesap makinesi, tablet üzerinde grafikler, madeni para ve kargo kutusu",
    keywords: ["birim ekonomi", "kâr hesabı", "unit economics", "net kâr", "e-ticaret marjı"],
    intro: [
      "Ciro bir gurur göstergesidir, kâr ise hayatta kalma göstergesi. Birim ekonomi, tek bir ürün satıldığında kasada ne kaldığını söyler. Bu sayı bilinmeden ne reklam bütçesi ne stok kararı sağlıklı verilir.",
    ],
    sections: [
      {
        heading: "Satır 1: Gelir",
        paragraphs: [
          "Ürün fiyatı + kargo geliri. Kargo gelirini ayrı yazın; 'ücretsiz kargo' dediğinizde aslında maliyeti fiyata gömüyorsunuz. Toplam tahsilat, tüm hesapların başlangıcıdır.",
        ],
      },
      {
        heading: "Satır 2: Ürün maliyeti (landed cost)",
        paragraphs: [
          "Fabrika fiyatı değil, depoya giriş maliyeti. Navlun, gümrük, sigorta ve iç taşıma dahil. Bu satırı tek seferde hesaplayıp aylık güncelleyin.",
        ],
      },
      {
        heading: "Satır 3: Kargo ve paketleme",
        paragraphs: [
          "Müşteriye giden kargo + koli, dolgu, etiket maliyeti. Hacimli ürünlerde desi hesabını unutmayın. Paketleme küçültmek çoğu zaman ürün başına 0,5–2 dolar kazandırır.",
        ],
      },
      {
        heading: "Satır 4: Pazaryeri ve ödeme komisyonu",
        paragraphs: [
          "Pazaryeri komisyonu kategoriye göre %8–%20 arasındadır. Ödeme sağlayıcı komisyonu ayrıca %2–3 ekler. Bu iki kalem, kârın en çok gözden kaçan düşmanıdır.",
        ],
      },
      {
        heading: "Satır 5: Reklam maliyeti (CAC)",
        paragraphs: [
          "Bir müşteri kazanmanın maliyeti. Toplam reklam harcaması / sipariş sayısı. İlk aylarda CAC yüksek olur; hedef üçüncü ayda ürün kârının yarısının altına inmektir.",
        ],
      },
      {
        heading: "Satır 6: İade ve destek karşılığı",
        paragraphs: [
          "İade oranı × (ürün maliyeti + kargo) + müşteri desteği maliyeti. %5 iade oranı, 10 dolarlık ürün maliyetinde sipariş başına 0,5 dolar karşılık demektir. Bunu yazmayan tablo iyimserdir.",
        ],
      },
      {
        heading: "Örnek: 29,90 dolarlık ürün",
        paragraphs: [
          "Gelir 29,90. Ürün maliyeti 8,60. Kargo ve paket 4,20. Komisyon %15 = 4,49. CAC 6,00. İade karşılığı 0,80. Net kâr = 5,81 dolar, yani marj %19,4. Marj hedefi %25 ise ya fiyat 35 dolara çıkmalı ya CAC 4 doların altına inmeli.",
          "Bu tablo, 'iyi satıyor' diye düşündüğünüz ürünün aslında para kazandırmadığını gösterir. Karar vermeden önce altı satırı doldurun.",
        ],
      },
    ],
    takeaways: [
      "Ciro değil, tek siparişte kalan net kâr karar ölçüsüdür.",
      "Komisyon ve ödeme masrafı kârın en çok atlanan kalemidir.",
      "CAC'ı üçüncü ayda ürün kârının yarısının altına indirmeyi hedefleyin.",
      "İade karşılığını tabloya yazmayan hesap iyimserdir.",
    ],
    faq: [
      {
        q: "Brüt marj ile net marj arasındaki fark ne?",
        a: "Brüt marj ürün ve kargo maliyeti düşüldükten sonra kalır. Net marj komisyon, reklam, iade ve destek sonrası kalır. Karar için net marj kullanılır.",
      },
      {
        q: "Kaç ürün için bu tablo tutulmalı?",
        a: "Satıştaki her ürün için. 20 ürün varsa ayda bir kez tek tabloda güncellemek yeterlidir.",
      },
    ],
  },
  {
    slug: "rakip-analizi-asin",
    title: "Rakip analizi: bir ilanı 20 dakikada çözümleyin",
    description:
      "Rakip ilanın fiyat geçmişi, yorum hızı, görsel kalitesi ve metin yapısını okuyarak kendi ilanınız için somut dersler çıkarma yöntemi.",
    category: "Büyüme",
    date: "2026-09-13",
    readMinutes: 8,
    image: "/blog/rakip-analizi-asin.jpg",
    imageAlt: "Tablet üzerinde ürün listedeleri, büyüteç ve not defteri",
    keywords: ["rakip analizi", "asin analizi", "pazaryeri rekabet", "ilan analizi", "fiyat geçmişi"],
    intro: [
      "Rakip analizi, rakibi kötülemek değil; onun yaptığı işi anlamaktır. İyi bir analiz, 20 dakikada üç soruya cevap verir: neyi iyi yapıyor, nerede zayıf, ben neyi farklı yapabilirim?",
    ],
    sections: [
      {
        heading: "1. Fiyat geçmişini okuyun",
        paragraphs: [
          "Rakibin son 90 gündeki fiyat hareketi, kampanya ve indirim alışkanlığını gösterir. Sürekli indirim yapan satıcı, marjının düşük olduğunu itiraf ediyordur. Fiyatı sabit tutan satıcı ise güçlü bir teklif sunuyordur.",
        ],
      },
      {
        heading: "2. Yorum hızını ölçün",
        paragraphs: [
          "Toplam yorum sayısı değil, aylık yorum artışı önemlidir. Ayda 100 yorum alan ilan, ayda 5 yorum alan ilandan çok daha güçlüdür. Kendi hedefinizi bu hıza göre kurun: rakibin yarısı ilk hedef olabilir.",
        ],
      },
      {
        heading: "3. Görselleri katman katman inceleyin",
        paragraphs: [
          "Ana görsel, ölçü görseli, kullanım anı, ambalaj, karşılaştırma tablosu. Hangi görsel eksik? Hangi görselde yazı okunmuyor? En sık görülen eksik, ölçü ve kullanım anı görselidir; bu ikisini eklemek dönüşümü hızla artırır.",
        ],
      },
      {
        heading: "4. Metni satır satır ayırın",
        paragraphs: [
          "Başlıkta hangi kelimeler var, hangi kelimeler yok? Maddeler fayda mı özellik mi anlatıyor? Açıklamada garanti ve iade koşulu yazıyor mu? Eksik olanı siz yazın; fark orada oluşur.",
        ],
      },
      {
        heading: "5. Yorumları ikiye ayırın",
        paragraphs: [
          "Övgüler ve şikâyetler. Övgüler, alıcının gerçekten değer verdiği şeyi söyler; bunu başlığa taşıyın. Şikâyetler, satın alma sonrası hayal kırıklığını söyler; bunu açıklamada çözün.",
        ],
        bullets: [
          "En sık övgü: başlık ve ana görsele girer",
          "En sık şikâyet: açıklama ve SSS'te çözülür",
          "Tekrar eden soru: ürün geliştirme fikri",
        ],
      },
      {
        heading: "6. Farkı tek cümlede yazın",
        paragraphs: [
          "Analizin sonunda tek bir cümle yazın: 'Aynı ürünü, ölçü tablosu ve 2 yıl garanti ile, 3 dolar daha yüksek fiyata sunacağım.' Bu cümleyi yazamıyorsanız analiz bitmemiştir.",
        ],
      },
    ],
    takeaways: [
      "Fiyat geçmişi rakibin marj stratejisini gösterir.",
      "Toplam yorum değil, aylık yorum artışı rekabet gücünü gösterir.",
      "Eksik görsel ve eksik ölçü tablosu en kolay fark yaratma alanıdır.",
      "Analiz, tek cümlelik bir fark planıyla bitmeli.",
    ],
    faq: [
      {
        q: "Kaç rakip analiz edilmeli?",
        a: "İlk sayfadaki ilk üç ilan yeterlidir. Daha fazlası zaman kaybı; hepsi benzer zayıflıklara sahiptir.",
      },
      {
        q: "Rakip ilanın yorumlarını kopyalamak etik mi?",
        a: "Metni kopyalamak değil, şikâyet ve övgülerden öğrenmek doğru olan. Doğrudan kopya hem platform kurallarına aykırı hem marka değerine zararlı.",
      },
    ],
  },
  {
    slug: "yorum-analizi-urun-gelistirme",
    title: "Yorum analizi: müşteri şikâyetini ürün geliştirmeye çevirin",
    description:
      "Yorumları etiketleyip en sık şikâyetleri bulma, ürün ve ambalaj iyileştirmesine dönüştürme ve sonucu ölçme yöntemi.",
    category: "Ürün Araştırması",
    date: "2026-09-06",
    readMinutes: 8,
    image: "/blog/yorum-analizi-urun-gelistirme.jpg",
    imageAlt: "Panoya yapıştırılmış yıldız puanlı notlar ve dizüstü bilgisayar",
    keywords: ["yorum analizi", "müşteri geri bildirimi", "ürün geliştirme", "sentiment", "müşteri memnuniyeti"],
    intro: [
      "En ucuz ürün araştırması, rakip yorumlarında gizlidir. Binlerce müşteri neyin çalışmadığını ücretsiz yazmış; kimse okumuyor. Bu yazı, yorumları bir ürün geliştirme dosyasına çevirmeyi anlatır.",
    ],
    sections: [
      {
        heading: "Etiketleme: 8 sabit kategori",
        paragraphs: [
          "Yorumları okurken her cümleyi bir kategoriye yazın: kalite, ölçü, kargo, ambalaj, kullanım kolaylığı, dayanıklılık, fiyat/değer, müşteri hizmetleri. Otuz yorumdan sonra dağılım netleşir; 100 yorumdan sonra tekrar eden üç sorun ortaya çıkar.",
        ],
      },
      {
        heading: "Şikâyeti mühendislik diline çevirin",
        paragraphs: [
          "'Çabuk kırıldı' bir his; 'menteşe 3 mm, yük altında çatlıyor' bir problemdir. Tedarikçiye his değil ölçü götürün: malzeme kalınlığı, tolerans, ambalaj köpük yoğunluğu. Bu dönüşüm, tedarikçiden gerçek bir çözüm almanın tek yoludur.",
        ],
      },
      {
        heading: "Övgüyü pazarlama metnine taşıyın",
        paragraphs: [
          "Müşterinin kullandığı kelimeler sizin reklam metniniz olmalı. 'Sessiz çalışıyor' diyorsa başlıkta 'sessiz' geçsin. Müşteri diliyle yazılan metin, markanın kendi uydurduğu sıfatlardan daha iyi dönüşür.",
        ],
      },
      {
        heading: "SSS'i yorumlardan üretin",
        paragraphs: [
          "En çok sorulan beş soruyu ilan sayfasında SSS olarak yanıtlayın. Bu hem iade oranını düşürür hem satın alma tereddüdünü kaldırır. Soruların tekrarı, açıklamanın eksik olduğunu gösterir.",
        ],
      },
      {
        heading: "Değişikliği ölçün",
        paragraphs: [
          "Ürün veya ambalaj değişikliğinden sonra 60 gün bekleyin. Yeni yorumlarda aynı şikâyetin oranı düştü mü? İade oranı düştü mü? Puan ortalaması yükseldi mi? Ölçmediğiniz değişiklik, yapılmamış sayılır.",
        ],
        bullets: [
          "Şikâyet oranı: değişiklik öncesi/sonrası",
          "İade oranı: 60 günlük karşılaştırma",
          "Yıldız ortalaması: 3 ay eğilim",
        ],
      },
    ],
    takeaways: [
      "Rakip yorumları, ücretsiz ve gerçek ürün araştırmasıdır.",
      "Şikâyeti ölçüye çevirmeden tedarikçiden çözüm alamazsınız.",
      "Müşteri kelimeleri reklam metninin en iyi kaynağıdır.",
      "Her değişikliği 60 gün sonra ölçün; ölçülmeyen iyileştirme yoktur.",
    ],
    faq: [
      {
        q: "Kaç yorum okumak gerekir?",
        a: "En az 30, ideali 100. İlk 30'da ana temalar çıkar, 100'de oranlar güvenilir hale gelir.",
      },
      {
        q: "Kendi yorumlarımı da aynı yöntemle okumalı mıyım?",
        a: "Evet; ama en değerli veri 3 yıldız yorumlarıdır. Hem olumlu hem olumsuz olan bu yorumlar, iyileştirme fırsatını en açık söyleyen gruptur.",
      },
    ],
  },
];
