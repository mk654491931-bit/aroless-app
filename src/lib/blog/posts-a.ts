import type { BlogPost } from "./index";

export const POSTS_A: BlogPost[] = [
  {
    slug: "kazanan-urun-nasil-bulunur",
    title: "Kazanan ürün nasıl bulunur? 7 sinyalle karar verme rehberi",
    description:
      "Talep, rekabet, marj ve lojistik sinyallerini tek tabloda birleştirerek kazanan ürünü nasıl seçersiniz? Karar puanı, kontrol listesi ve sık yapılan hatalarla birlikte adım adım yöntem.",
    category: "Ürün Araştırması",
    date: "2026-12-10",
    readMinutes: 9,
    image: "/blog/kazanan-urun-nasil-bulunur.jpg",
    imageAlt: "Ürün araştırması yapan bir masada dizüstü bilgisayar, grafikler ve kargo kutusu",
    keywords: [
      "kazanan ürün bulma",
      "ürün araştırması",
      "e-ticaret ürün seçimi",
      "ürün bulucu",
      "niş ürün analizi",
    ],
    intro: [
      "Kazanan ürün, en çok satan ürün değildir. Kazanan ürün; talebi doğrulanmış, rekabeti yönetilebilir, marjı nakliye ve iadeyi karşılayan ve tedarikçisi sizi yarı yolda bırakmayacak üründür. Bu dört şart aynı anda sağlanmıyorsa ürün satar ama para kazandırmaz.",
      "Bu rehberde ürün seçimini bir his işi olmaktan çıkarıp tekrar edilebilir bir kontrol listesine çeviriyoruz. Amaç tek bir 'süper ürün' bulmak değil; her ay bu filtreyi çalıştırıp aday listesini daraltmak.",
    ],
    sections: [
      {
        heading: "1. Talebi kanıtlayın, tahmin etmeyin",
        paragraphs: [
          "İlk soru şudur: bu ürün için bugün para harcayan bir kitle var mı? Cevabı fikirlerden değil, davranıştan okursunuz. Pazaryeri aramalarında ürünün yorum sayısının son 90 günde artıp artmadığı, sosyal videolarda aynı ürünün kaç farklı hesapta göründüğü ve Google Trends eğrisinin yönü üç ayrı kanıttır.",
          "Tek kanıt yeterli değil. Yalnızca viral bir videoya bakarsanız talebin kalıcı olduğunu sanırsınız. Yalnızca trend eğrisine bakarsanız rekabeti görmezsiniz. Üç kanıt aynı yönü gösteriyorsa aday listesine alın.",
        ],
        bullets: [
          "Son 90 günde yorum sayısı artıyor mu?",
          "Aynı ürün farklı satıcılarda stokta tükeniyor mu?",
          "Arama hacmi mevsimsel mi, sürekli mi?",
        ],
      },
      {
        heading: "2. Rekabeti ölçün: kaç satıcı ve ne kadar güçlü",
        paragraphs: [
          "Rekabet kötü değildir; reklamsız görünürlüğün bittiği an kötüdür. İlk sayfadaki ilanların yorum sayısı 10 bini geçiyorsa ve hepsi 3 yıldan eski mağazalarsa, organik giriş çok zor. Buna karşılık ilk sayfada 200–2000 yorumlu, görseli zayıf ilanlar varsa düzeltilecek bir açık var demektir.",
          "Rekabeti ölçerken ilan sayısına değil, ilk sayfadaki üç rakibin zayıf noktasına bakın: kötü fotoğraf, eksik ölçü tablosu, yavaş kargo, cevapsız sorular. Bu boşluk sizin giriş kapınızdır.",
        ],
      },
      {
        heading: "3. Marjı nakliye ve iade ile birlikte hesaplayın",
        paragraphs: [
          "Ürün maliyeti 6 dolar, satış fiyatı 25 dolar görünüyorsa kâr 19 dolar değildir. Kargo, pazaryeri komisyonu, reklam maliyeti, iade oranı ve KDV düştüğünde elinizde kalan tutar gerçek kârdır. Sağlıklı eşik: ürün başına net kârın satış fiyatının en az %25'i.",
          "İade oranı yüksek kategorilerde (giyim, ayakkabı, mobilya) bu eşiği %35'e çıkarın. Aksi hâlde cironuz büyürken kasanız erir.",
        ],
        bullets: [
          "Ürün + nakliye + gümrük = gerçek maliyet",
          "Komisyon ve ödeme masrafı satış fiyatından düşülür",
          "Reklam maliyeti (CAC) ilk 3 ayın en büyük gideridir",
          "İade oranı ve iade kargosu kârdan düşülür",
        ],
      },
      {
        heading: "4. Lojistiği test edin: hacim, ağırlık, kırılganlık",
        paragraphs: [
          "Desi (hacimsel ağırlık) hesabı yapılmadan verilen fiyatlar havada kalır. 30x20x10 cm ölçülerindeki hafif bir ürün, 2 kg'lık küçük bir üründen daha pahalıya taşınabilir. Kırılgan ürünlerde ambalaj maliyeti ve hasar oranı kârı yer.",
          "Ürün seçerken tek kural koyun: kargo maliyeti satış fiyatının %15'ini geçmesin. Geçiyorsa ya fiyatı yükseltin ya daha küçük bir varyant bulun.",
        ],
      },
      {
        heading: "5. Tedarikçiyi üründen önce doğrulayın",
        paragraphs: [
          "İyi ürün, kötü tedarikçiyle kaybedilir. Numune isteyin, numuneyi ölçün, fotoğraftaki ürünle karşılaştırın. Sertifika, garanti ve yedek parça konusunu yazılı hale getirin. Stok sürekliliği yoksa ürün kazanan değildir; çünkü ikinci ay stok biterse reklam harcamanız boşa gider.",
        ],
        bullets: [
          "Numune sipariş edin ve kargo süresini ölçün",
          "Barkod, sertifika ve etiket uygunluğunu kontrol edin",
          "İkinci bir tedarikçi mutlaka olsun",
        ],
      },
      {
        heading: "6. Farklılaşma planı olmadan listeye girmeyin",
        paragraphs: [
          "Aynı ürünü aynı fotoğrafla satmak fiyat savaşına girmektir. Farklılaşma üç yerde olur: ambalaj (set, hediye kutusu), içerik (ölçü tablosu, kullanım videosu, bakım rehberi) ve hizmet (hızlı kargo, 30 gün iade). En az birinde rakipten iyi olun.",
        ],
      },
      {
        heading: "7. 100 dolarlık test bütçesiyle doğrulayın",
        paragraphs: [
          "Karar puanı yüksekse büyük sipariş vermeyin; küçük bir test reklamı çalıştırın. Amaç kâr değil, tıklama ve sepete ekleme oranını görmektir. 100 dolar harcayıp ürünün talep gerçekliğini öğrenmek, 3000 dolarlık stokla öğrenmekten ucuzdur.",
          "Test sonucu kötüyse ürünü bırakın. Test sonucu iyiyse stok siparişini kademeli verin: 30 günlük satış, ardından 60 günlük.",
        ],
      },
    ],
    takeaways: [
      "Kazanan ürün dört şartı aynı anda sağlar: talep, yönetilebilir rekabet, %25+ net marj, güvenilir tedarik.",
      "Talep için üç bağımsız kanıt arayın: pazaryeri yorum artışı, sosyal içerik yoğunluğu, arama trendi.",
      "Kargo maliyeti satış fiyatının %15'ini geçiyorsa ürünü yeniden fiyatlayın veya eleyin.",
      "Büyük stok siparişinden önce 100 dolarlık reklam testi yapın.",
    ],
    faq: [
      {
        q: "Kaç ürün adayı incelemeliyim?",
        a: "Pratikte 30–50 aday listelenir, 7 sinyalden geçen 3–5 ürün kalır. Bunların 1–2'si test bütçesine girer. Tek adayla başlamak riski artırır.",
      },
      {
        q: "Mevsimsel ürünler kazanan ürün sayılır mı?",
        a: "Sayılır ama nakit akışını planlamak gerekir. Sezon dışı stok eritme maliyetini hesaba katın ve aynı mağazada ters mevsimde satan ikinci bir ürün tutun.",
      },
      {
        q: "Rekabetin çok olduğu kategorilere hiç girmemeli miyim?",
        a: "Girmeyin demek doğru değil. Görsel, içerik ve hizmette somut bir açık varsa rekabetli kategoriler en büyük talebi taşır. Açık yoksa girmeyin.",
      },
    ],
  },
  {
    slug: "trend-radari-yukselen-nisler",
    title: "Trend radarı: yükselen nişleri erken yakalamanın 6 adımı",
    description:
      "Trend eğrisini okumak, viral gürültüyü gerçek talepten ayırmak ve bir nişi rakipler dolmadan test etmek için uygulanabilir bir yöntem.",
    category: "Ürün Araştırması",
    date: "2026-12-05",
    readMinutes: 8,
    image: "/blog/trend-radari-yukselen-nisler.jpg",
    imageAlt: "Yükselen trend grafiği ve alışveriş çantaları illüstrasyonu",
    keywords: ["trend radarı", "yükselen niş", "trend analizi", "e-ticaret trendleri", "niş bulma"],
    intro: [
      "Trend, talebin yönüdür. Viral içerik ise dikkatin yönüdür; ikisi her zaman aynı şey değildir. Bir ürün milyonlarca izleniyor ama kimse satın almıyorsa elinizde trend değil, eğlence vardır.",
      "Bu yazıda trendi erken yakalamayı bir alışkanlığa dönüştürüyoruz: haftada 30 dakika, üç kaynak, tek karar tablosu.",
    ],
    sections: [
      {
        heading: "Trend ile moda arasındaki fark",
        paragraphs: [
          "Moda 2–8 hafta sürer, trend 6–24 ay. Moda ürününde stok tutarsanız elinizde kalır; trend ürününde ise mağazanızı büyütürsünüz. Aradaki farkı görmek için arama hacminin 12 aylık eğrisine bakın: tek sivri tepe modadır, kademeli yükselen taban trenddir.",
        ],
      },
      {
        heading: "Adım 1: Üç kaynağı birlikte izleyin",
        paragraphs: [
          "Tek platform yanıltır. Kısa video platformları erken sinyal verir, pazaryerleri talebin paraya dönüştüğünü gösterir, arama verisi ise niyetin sürdüğünü kanıtlar. Haftalık ritüeliniz şu olsun: aynı 10 kelimeyi üç kaynakta arayın ve yönlerini not edin.",
        ],
        bullets: [
          "Kısa video: yeni kullanım biçimleri ve demo içerikleri",
          "Pazaryeri: yorum artışı ve stok tükenmesi",
          "Arama verisi: 12 aylık eğrinin yönü",
        ],
      },
      {
        heading: "Adım 2: Kelimeyi değil, problemi izleyin",
        paragraphs: [
          "\"Mini blender\" bir ürün adı; \"spor salonunda protein karıştırma\" bir problemdir. Problem cümlesiyle arama yaptığınızda tek bir ürüne bağlı kalmazsınız. Problem büyüyorsa ona hizmet eden üç farklı çözüm de büyür.",
        ],
      },
      {
        heading: "Adım 3: Arz boşluğunu ölçün",
        paragraphs: [
          "Talep artıyor ve ilk sayfada yalnızca 4–5 satıcı varsa arz boşluğu var. Talep artıyor ve 40 satıcı aynı ürünü satıyorsa artık geç kaldınız; farklı bir varyant veya set arayın. Ölçüt basit: ilk sayfadaki ilan sayısı ile ortalama yorum sayısı.",
        ],
      },
      {
        heading: "Adım 4: Fiyat bandını ve alıcı profilini yazın",
        paragraphs: [
          "Bir nişe girmeden önce o nişin fiyat bandını yazın: 12–19 dolar mı, 40–70 dolar mı? Düşük bantta kargo ve komisyon kârı yer; yüksek bantta iade ve destek yükü artar. Alıcı profilini de yazın: kim, hangi ihtiyaç için, hangi sıklıkta alıyor?",
        ],
      },
      {
        heading: "Adım 5: 14 günlük mini test kurun",
        paragraphs: [
          "Nişi doğrulamak için ürün satın almanız gerekmez. Tek sayfalık bir ön talep testi, küçük bir reklam bütçesi ve sepete ekleme oranı yeterli sinyali verir. 14 günde tıklama başına maliyet ve sepete ekleme oranı hedefin altındaysa nişi bırakın.",
        ],
        bullets: [
          "Hedef: %2 üzeri tıklama oranı",
          "Hedef: %5 üzeri sepete ekleme oranı",
          "Hedef: 100 doların altında test maliyeti",
        ],
      },
      {
        heading: "Adım 6: Trendi ürüne değil, sisteme çevirin",
        paragraphs: [
          "Tek trende bağlı mağaza kırılgandır. Trendi bir ürün serisine dönüştürün: ana ürün, aksesuar, yedek parça, set. Trend düştüğünde aksesuar ve yedek parça satışı devam eder. Bu, sezon geçişlerinde cironuzun sıfıra düşmesini engeller.",
        ],
      },
    ],
    takeaways: [
      "Moda 2–8 hafta, trend 6–24 ay sürer; ayrımı 12 aylık arama eğrisi gösterir.",
      "Aynı 10 kelimeyi haftada bir üç kaynakta izlemek yeterli bir erken uyarı sistemidir.",
      "Arz boşluğu = artan talep + ilk sayfada az sayıda satıcı.",
      "Trendi ürün serisine çevirin; tek ürüne bağlı kalmayın.",
    ],
    faq: [
      {
        q: "Trend radarını hangi sıklıkla kontrol etmeliyim?",
        a: "Haftada bir kez 30 dakika yeterlidir. Günlük takip gürültü üretir; aylık takip ise geç kalmanıza neden olur.",
      },
      {
        q: "Viral olan her ürünü test etmeli miyim?",
        a: "Hayır. Viral içerik dikkat gösterir, talep göstermez. Pazaryeri yorum artışı ve arama eğrisi olmadan test bütçesi harcamayın.",
      },
    ],
  },
  {
    slug: "landed-cost-gercek-maliyet",
    title: "Landed cost nedir? Ürünün gerçek maliyetini 7 kalemde hesaplayın",
    description:
      "Ürün fiyatı, navlun, gümrük, vergi, sigorta, banka masrafı ve depo maliyetini tek tabloda birleştiren landed cost rehberi. Örnek hesap ve formül.",
    category: "Maliyet & Kâr",
    date: "2026-11-28",
    readMinutes: 9,
    image: "/blog/landed-cost-gercek-maliyet.jpg",
    imageAlt: "Liman ve kargo kasaları önünde ithalat maliyeti hesabı",
    keywords: ["landed cost", "gerçek maliyet", "ithalat maliyeti", "gümrük vergisi", "ürün maliyeti"],
    intro: [
      "Landed cost, ürünün deponuza girdiği anda size kaça mal olduğudur. FOB fiyatı yalnızca başlangıçtır; navlun, gümrük, vergi ve finansman masrafları eklendiğinde maliyet çoğu zaman %25–%45 artar.",
      "Yanlış landed cost, yanlış fiyat demektir. Yanlış fiyat ise ya müşteriyi kaçırır ya da her satışta zarar yazdırır.",
    ],
    sections: [
      {
        heading: "1. Ürün fiyatı (FOB / EXW)",
        paragraphs: [
          "FOB, ürünün gemiye yüklendiği ana kadarki masrafları içerir. EXW ise fabrika çıkışıdır; yükleme ve iç taşıma size aittir. Teklif alırken hangi terimle konuştuğunuzu yazılı netleştirin. Aynı ürün, iki farklı terimle %10 farklı fiyata gelir.",
        ],
      },
      {
        heading: "2. Navlun ve sigorta",
        paragraphs: [
          "Deniz yolu ucuz ama yavaş, hava yolu hızlı ama pahalı. Navlunu desi üzerinden hesaplayın, brüt ağırlık üzerinden değil. Sigorta bedeli mal bedelinin binde 3–5'i civarındadır; küçük görünür ama kayıp durumunda tek korumanızdır.",
        ],
        bullets: [
          "Desi = (uzunluk × genişlik × yükseklik) / 5000",
          "Navlun teklifini her zaman kapıdan kapıya isteyin",
          "Sigortasız sevkiyat, maliyet tasarrufu değildir",
        ],
      },
      {
        heading: "3. Gümrük vergisi ve KDV",
        paragraphs: [
          "HS kodu ürünün gümrük vergisini belirler. Aynı ürün yanlış kodla beyan edilirse hem ceza hem gecikme olur. İthalatta KDV genellikle indirilebilir ama nakit akışınızı bağlar; bunu maliyet tablosuna finansman kalemi olarak ekleyin.",
        ],
      },
      {
        heading: "4. Yurt içi taşıma ve depo",
        paragraphs: [
          "Liman veya havalimanından deponuza taşıma, palet boşaltma, depo girişi ve raf maliyeti küçük kalemler gibi görünür ama toplamda ürün başına 0,5–2 dolar ekler. Aylık depo kiralaması sabit giderdir, ürün sayısına bölün.",
        ],
      },
      {
        heading: "5. Finansman ve banka masrafı",
        paragraphs: [
          "Havale komisyonu, kur farkı ve peşin ödeme nedeniyle bağlanan nakit bir maliyettir. 60 gün vadeli satıp 30 gün önce ödeme yapıyorsanız, aradaki 90 günün finansman maliyetini hesaba katın: aylık %3 varsayımıyla bu, ürün maliyetine %9 ekler.",
        ],
      },
      {
        heading: "6. Kalite ve iade karşılığı",
        paragraphs: [
          "Hasarlı gelen ürünler, eksik parça ve iade kargosu için bir karşılık ayırın. Deneyimle sabit: kırılgan ürünlerde %3–%5, dayanıklı ürünlerde %1–%2. Bu karşılık, kâr tablosunu gerçeğe yaklaştıran en önemli kalemdir.",
        ],
      },
      {
        heading: "7. Örnek hesap",
        paragraphs: [
          "Diyelim ki ürün FOB 6,00 dolar; navlun ve sigorta ürün başına 1,10 dolar; gümrük vergisi %8 (0,48 dolar); yurt içi taşıma ve depo 0,40 dolar; finansman 0,35 dolar; kalite karşılığı 0,25 dolar. Landed cost 8,58 dolar olur. Fiyatı 6 dolara göre değil, 8,58 dolara göre kurun.",
          "Buna pazaryeri komisyonu (%15) ve reklam maliyeti eklendiğinde, 25 dolarlık satış fiyatında net kâr yaklaşık 5–6 dolar kalır. Yani marj %22 civarındadır; hedef %25 ise fiyatı 27 dolara çekmeniz gerekir.",
        ],
      },
    ],
    takeaways: [
      "Landed cost = ürün + navlun + sigorta + gümrük + KDV finansmanı + depo + kalite karşılığı.",
      "FOB fiyatına göre fiyatlama yapmak, gizli zararın en yaygın nedenidir.",
      "Desi hesabı navlunu belirler; hacimli üründe fiyat yükseltmek zorunludur.",
      "Her ürün için kâr tablosunu tek satırda tutun; aylık güncelleyin.",
    ],
    faq: [
      {
        q: "Landed cost'a reklam maliyeti girer mi?",
        a: "Girmez. Landed cost ürünün deponuza maliyetidir. Reklam maliyeti (CAC) kâr tablosunda ayrı kalemdir; birim kâr hesabında ayrıca düşülür.",
      },
      {
        q: "KDV neden maliyet sayılıyor?",
        a: "İndirilebilir olsa da ödeme ile tahsilat arasındaki sürede nakit bağlar. Bu finansman yükü maliyet tablosuna yazılmalıdır.",
      },
    ],
  },
  {
    slug: "amazon-fba-urun-arastirmasi",
    title: "Amazon FBA ürün araştırması: 2026 için 8 filtre",
    description:
      "Amazon'da ürün seçerken BSR, yorum sayısı, satıcı sayısı, FBA ücreti ve mevsimsellik filtrelerini nasıl birlikte kullanacağınızı adım adım anlatıyoruz.",
    category: "Pazaryeri",
    date: "2026-11-22",
    readMinutes: 10,
    image: "/blog/amazon-fba-urun-arastirmasi.jpg",
    imageAlt: "Paketleme istasyonunda kargo kutuları ve barkod okuyucu",
    keywords: ["amazon fba", "ürün araştırması", "BSR", "amazon satış", "fba ürün seçimi"],
    intro: [
      "Amazon'da ürün seçmek, bir dizi eleme işlemidir. Amaç en iyi ürünü bulmak değil, kötü adayları hızlıca elemek. Aşağıdaki sekiz filtre, bir adayı 10 dakikada kabul veya red noktasına getirir.",
    ],
    sections: [
      {
        heading: "Filtre 1: Kategori ve BSR aralığı",
        paragraphs: [
          "BSR (satış sıralaması) talebin en hızlı göstergesidir. Ana kategoride 50.000'in altında olmak, günlük satışa işaret eder. Ancak BSR tek başına yeterli değil; alt kategorideki sıralamaya da bakın. Alt kategoride 500. sıradaysanız niş içinde güçlüsünüz demektir.",
        ],
      },
      {
        heading: "Filtre 2: Yorum sayısı ve dağılımı",
        paragraphs: [
          "İlk sayfadaki ilk üç ürünün yorum sayısı 10.000'i aşıyorsa giriş maliyeti çok yüksektir. 200–3.000 bandındaki ilanlar, kazanılabilir rakiplerdir. Yorumların son 3 ayda artıp artmadığını kontrol edin; artmıyorsa ürün ölüyor olabilir.",
        ],
      },
      {
        heading: "Filtre 3: Satıcı sayısı",
        paragraphs: [
          "Aynı ilanda 15 satıcı varsa fiyat savaşı vardır. 3–6 satıcı sağlıklı bir aralıktır. Satıcıların hepsi FBA ise buy box rekabeti daha serttir; bir kısmı FBM ise teslimat avantajı sizde olabilir.",
        ],
      },
      {
        heading: "Filtre 4: FBA ücreti ve boyut sınıfı",
        paragraphs: [
          "Standart boyut sınırını aşan ürünlerde FBA ücreti iki katına çıkar. Ürün ölçüsünü ve ağırlığını bilmeden kâr hesaplamayın. Ambalajı küçültmek çoğu zaman ürün başına 1–3 dolar tasarruf sağlar.",
        ],
        bullets: [
          "Küçük standart: hafif ve küçük ürünler en iyi marjı verir",
          "Büyük standart: hacimli ama hafif ürünlerde desi kontrolü şart",
          "Aşırı boyut: marj genellikle kurtarmaz",
        ],
      },
      {
        heading: "Filtre 5: Mevsimsellik",
        paragraphs: [
          "Yıl boyunca satan ürün, tek sezonda patlayan üründen daha güvenlidir. Üç aylık BSR geçmişi düz bir çizgiye yakınsa ürün istikrarlıdır. Keskin testere dişi varsa stok planı zorlaşır.",
        ],
      },
      {
        heading: "Filtre 6: Kısıtlı kategori ve marka tescili",
        paragraphs: [
          "Bazı kategoriler (gıda, ilaç, oyuncak, elektronik aksesuar) ek izin ister. Ayrıca marka tescili olan ürünlerde ilan açamazsınız. Ürün seçmeden önce kategori gating kontrolü yapın; sonradan öğrenmek zaman kaybettirir.",
        ],
      },
      {
        heading: "Filtre 7: Yorumlardaki şikâyetler",
        paragraphs: [
          "Rakip yorumlarını okuyun ve en sık geçen üç şikâyeti yazın. Bu şikâyetleri çözen bir varyant veya paket, en hızlı farklılaşma yoludur. 'Kokusu ağır', 'çabuk kırılıyor', 'ölçüsü yanlış' gibi ifadeler ürün geliştirme fırsatıdır.",
        ],
      },
      {
        heading: "Filtre 8: Kâr eşiği",
        paragraphs: [
          "Amazon komisyonu, FBA ücreti, reklam ve iade düşüldükten sonra ürün başına en az 5 dolar veya satış fiyatının %25'i kalmalı. Altındaysa ürün hacim oyunudur; stok ve reklam bütçeniz büyük değilse girmeyin.",
        ],
      },
    ],
    takeaways: [
      "Sekiz filtreyi sırayla uygulayın; her filtre aday sayısını yarıya indirmelidir.",
      "BSR tek başına karar vermez; yorum artışı ve satıcı sayısıyla birlikte okunmalıdır.",
      "FBA ücreti ve boyut sınıfı, marjı en hızlı yok eden kalemdir.",
      "Rakip yorumlarındaki şikâyetler, ürün farklılaştırmanın en ucuz yoludur.",
    ],
    faq: [
      {
        q: "Kaç yorumlu rakip 'yenilebilir' sayılır?",
        a: "Genellikle 3.000'in altı. Ancak ürün fiyatı yüksekse 1.000 yorum bile zorlu bir engeldir; reklam bütçenizi hesaba katın.",
      },
      {
        q: "Özel etiket (private label) şart mı?",
        a: "Değil ama marka kaydı olmadan ilan koruması ve A+ içerik kullanamazsınız. Uzun vadede özel etiket daha sağlıklıdır.",
      },
    ],
  },
  {
    slug: "etsy-nis-secimi",
    title: "Etsy'de niş seçimi: el yapımı ürünlerde kârlı boşluğu bulmak",
    description:
      "Etsy'de niş seçerken arama hacmi, rekabet, fiyat bandı ve kişiselleştirme potansiyelini nasıl ölçersiniz? Uygulamalı kontrol listesi.",
    category: "Pazaryeri",
    date: "2026-11-15",
    readMinutes: 8,
    image: "/blog/etsy-nis-secimi.jpg",
    imageAlt: "El yapımı ürünler ve dizüstü bilgisayarla dolu sıcak bir atölye masası",
    keywords: ["etsy niş seçimi", "etsy satış", "el yapımı ürün", "etsy seo", "niş analizi"],
    intro: [
      "Etsy'de kazanan niş, 'güzel ürün' değil; belirli bir alıcının belirli bir anda aradığı hediyedir. Bu yüzden Etsy araştırması ürünle değil, alıcı ve vesileyle başlar.",
    ],
    sections: [
      {
        heading: "Vesile (occasion) ile başlayın",
        paragraphs: [
          "Etsy'de alımların büyük kısmı hediye vesilesiyle olur: doğum günü, yıldönümü, yeni bebek, mezuniyet, ev hediyesi. Aynı ürünü 'kişiselleştirilebilir yıldönümü hediyesi' olarak konumlandırmak, 'seramik kupa' demekten çok daha yüksek dönüşüm getirir.",
        ],
      },
      {
        heading: "Arama hacmini tahmin edin",
        paragraphs: [
          "Etsy arama önerileri ve ilgili aramalar, talebin en açık göstergesidir. Bir kelimeyi yazdığınızda öneri listesinde çıkıyorsa o kelime gerçekten aranıyor demektir. Sonra aynı kelimenin ilk sayfasındaki ilan sayısına ve yorum sayısına bakın.",
        ],
        bullets: [
          "Öneri listesinde görünüyor mu?",
          "İlk sayfada kaç ilan var?",
          "İlanların yorum sayısı 1.000'in altında mı?",
        ],
      },
      {
        heading: "Fiyat bandını belirleyin",
        paragraphs: [
          "Etsy'de 15–35 dolar bandı en rekabetli, 45–120 dolar bandı en kârlı banttır. Kişiselleştirme, hediye paketi ve hızlı kargo ile ortalama sepet tutarını yükseltmek mümkündür. Kargo maliyeti yüksekse düşük bantta kâr kalmaz.",
        ],
      },
      {
        heading: "Üretim süresini gerçekçi hesaplayın",
        paragraphs: [
          "El yapımı üründe darboğaz üretimdir. Bir ürünün yapım süresi × aylık hedef adet, planlanan çalışma saatini geçiyorsa niş sürdürülemez. Kişiselleştirme varsa müşteriyle yazışma süresini de ekleyin.",
        ],
      },
      {
        heading: "Farklılaşmayı üç katmanda kurun",
        paragraphs: [
          "Birinci katman ürünün kendisi (malzeme, renk, boyut). İkinci katman paketleme ve hediye notu. Üçüncü katman dijital ek: bakım kartı, kişiselleştirilmiş etiket, indirilebilir hediye kartı. Üç katmanın ikisinde rakipten iyi olun.",
        ],
      },
      {
        heading: "Etsy SEO'nun üç kuralı",
        paragraphs: [
          "Başlığın ilk 40 karakteri en çok aranan ifadeyi içermeli. Etiketler tek kelime değil, iki-üç kelimelik uzun kuyruk olmalı. Fotoğraflar hem ürünü hem kullanım anını göstermeli; yalnızca beyaz fonda ürün, hediyelik kategorisinde zayıf kalır.",
        ],
        bullets: [
          "Başlık: 'Kişiye özel isimli seramik kupa — yıldönümü hediyesi'",
          "Etiketler: uzun kuyruk, 13 etiketin tamamı dolu",
          "10 fotoğraf: ürün, ölçü, kullanım, paket, kişiselleştirme örneği",
        ],
      },
    ],
    takeaways: [
      "Etsy'de niş, ürün değil hediyelik vesiledir.",
      "Fiyat bandı 45–120 dolar aralığında kâr daha yüksektir.",
      "Üretim süresi plana uymuyorsa niş büyütülemez.",
      "Başlık, etiket ve fotoğraf üçlüsü Etsy trafiğinin ana motorudur.",
    ],
    faq: [
      {
        q: "Etsy'de dijital ürün satmak mantıklı mı?",
        a: "Mantıklı; stok ve kargo yok. Ama rekabet çok yüksektir. Kişiselleştirilebilir şablonlar ve niş hediye paketleri daha savunulabilir.",
      },
      {
        q: "Yeni mağaza ne kadar sürede satış alır?",
        a: "Düzenli listelemeyle ilk satış genellikle 2–6 hafta arasında gelir. İlk 10 ilanı tek seferde açmak, tek ilanla beklemekten hızlı sonuç verir.",
      },
    ],
  },
];
