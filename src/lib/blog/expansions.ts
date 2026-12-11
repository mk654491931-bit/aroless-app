/**
 * Yazı genişletmeleri.
 *
 * NEDEN AYRI DOSYA: yazıların ilk sürümü kısaydı. Bu dosya her yazıya ek
 * bölümler ekler; orijinal içerik dosyalarına dokunmadan yazı uzatılabilir.
 * Anahtar, yazının kendi dilindeki slug'ıdır.
 *
 * Kural: ek bölümler o yazıya özgü olmalı. Aynı metin birden fazla yazıda
 * tekrarlanırsa arama motoru bunu kopya içerik sayar.
 */
import type { BlogSection } from "./index";

export const EXPANSIONS: Record<string, BlogSection[]> = {
  "kazanan-urun-nasil-bulunur": [
    {
      heading: "8. Aday listesini puan tablosuna çevirin",
      paragraphs: [
        "Kararı hafızayla değil tabloyla verin. Beş kolon yeterli: talep, rekabet, marj, lojistik ve tedarik. Her kolona 1 ile 5 arası puan verin. Talep kanıtı üç ayrı yerden gelmiyorsa 1 verin; marj %25'in altındaysa 1 verin.",
        "Toplam 20 puanın altındaki ürünü listeden çıkarın. 20-22 arası ürünü test bütçesiyle deneyin. 23 üzeri ürün için stok görüşmesine başlayın. Puan tablosunu her ay aynı şekilde doldurun; böylece iki ay arasındaki farkı görürsünüz.",
        "Puanlama sırasında bir ürüne aşırı bağlanmak en sık hatadır. Ürünü sevdiğiniz için değil, tablo öyle dediği için seçin. Tabloyu doldururken bir arkadaşınıza üç dakikada anlatabiliyorsanız, karar nettir.",
      ],
      bullets: [
        "Beş kolon: talep, rekabet, marj, lojistik, tedarik",
        "20 puan altı: eleyin",
        "20-22: küçük bütçeyle test edin",
        "23 üzeri: sipariş görüşmesi yapın",
      ],
    },
    {
      heading: "9. Sayılarla örnek: iki ürünün karşılaştırması",
      paragraphs: [
        "Birinci ürün: 25 dolara satılıyor, gerçek maliyet 9 dolar, komisyon ve kargo 7 dolar. Elinizde 9 dolar kalıyor, yani satış fiyatının %36'sı. İkinci ürün: 40 dolara satılıyor, maliyet 18 dolar, komisyon ve kargo 14 dolar. Elinizde 8 dolar kalıyor, yani %20.",
        "İlk bakışta pahalı ürün daha cazip görünür; ciro büyük olduğu için. Oysa reklam maliyeti ikisinde de benzer çıkarsa ikinci ürün zarar eder. Karar, ciroya değil kalan paraya göre verilir.",
        "Bu hesabı her aday için yazılı yapın ve dosyada saklayın. Altı ay sonra aynı ürünün maliyeti değiştiğinde karşılaştırma elinizde olur.",
      ],
    },
    {
      heading: "10. Sık yapılan beş hata",
      paragraphs: [
        "Bir: yalnızca viral videoya bakıp talep olduğunu sanmak. İki: ilk sayfadaki ilan sayısını rekabet sanmak. Üç: kargo ve iadeyi hesaba katmadan marj hesaplamak. Dört: numune görmeden 500 adet sipariş vermek. Beş: tek tedarikçiyle çalışıp ikinci ay stoksuz kalmak.",
        "Bu hataların hepsi aynı kökten gelir: karar, ölçüm yerine hisle verilir. Tabloyu doldurduğunuz sürece bu beş hatanın hiçbiri sessizce oluşmaz.",
      ],
      bullets: [
        "Viral video tek başına talep kanıtı değildir",
        "İlan sayısı rekabet ölçüsü değildir",
        "Kargo ve iade marjdan düşülmelidir",
        "Numune görülmeden büyük sipariş verilmez",
        "İkinci tedarikçi her zaman hazır olmalı",
      ],
    },
  ],
  "trend-radari-yukselen-nisler": [
    {
      heading: "6. Haftalık trend takip rutini",
      paragraphs: [
        "Trend takibi tek seferlik bir iş değil, haftalık bir alışkanlıktır. Her pazartesi aynı üç sayfayı açın: pazaryeri en çok satanlar listesi, kısa video platformunda son 7 günün yükselen ürünleri ve arama trendi grafiği. Aynı ürün üç yerde görünüyorsa not alın.",
        "Notlar tek bir tabloda tutulmalı: ürün adı, ilk gördüğünüz tarih, o günkü satıcı sayısı, fiyat ve yorum sayısı. Dört hafta sonra aynı satırı güncelleyin. Satıcı sayısı artarken fiyat düşüyorsa trend olgunlaşmış, giriş geç kalmış demektir.",
      ],
      bullets: [
        "Pazartesi: en çok satanlar listesi",
        "Salı: son 7 günün yükselen ürünleri",
        "Çarşamba: arama trendi eğrisi",
        "Cuma: fiyat ve satıcı sayısı güncellemesi",
      ],
    },
    {
      heading: "7. Yükselen nişi doğrulayan üç sayı",
      paragraphs: [
        "Birinci sayı: son 30 günde eklenen yorum sayısı. İkinci sayı: aynı ürünü satan farklı satıcı sayısı. Üçüncü sayı: ortalama fiyatın son 60 gündeki değişimi. Yorum artıyor, satıcı sayısı dengeli ve fiyat sabitse niş sağlıklı.",
        "Yorum artıyor ama satıcı sayısı iki haftada ikiye katlandıysa, talep büyürken arz daha hızlı büyüyor. Bu durumda fiyat kısa sürede düşer. Küçük bir partiyle hızlı girin ya da hiç girmeyin.",
        "Ortalama fiyat 60 günde %20'den fazla düştüyse niş olgunlaşmış sayılır. Yeni giren satıcı için marj kalmamıştır.",
      ],
    },
    {
      heading: "8. Trendi ürüne çevirirken zamanlama",
      paragraphs: [
        "Tedarik süresi 20 günse, siparişi trendin ilk ayında vermek gerekir. Trendin zirvesinde verilen sipariş, mal elinize geçtiğinde fiyatın düştüğü ana denk gelir.",
        "Bu yüzden takvim hesabı yapın: sipariş tarihi + üretim + nakliye + gümrük = rafta olduğu tarih. O tarih tahmini zirvenin en az üç hafta öncesinde olmalı.",
        "Hesap tutmuyorsa ürünü atlayın. Bir sonraki trend her zaman gelir; elde kalan stok ise gelmez.",
      ],
      bullets: [
        "Sipariş + üretim + nakliye + gümrük = rafta tarihi",
        "Rafta tarihi zirveden en az 3 hafta önce olmalı",
        "Hesap tutmuyorsa ürünü atlayın",
      ],
    },
  ],
  "landed-cost-gercek-maliyet": [
    {
      heading: "Kalem kalem örnek hesap",
      paragraphs: [
        "Bir ürünü 8 dolara aldınız. Nakliye 1,20 dolar, gümrük %12 yani 0,96 dolar, gümrük müşavirliği ve evrak 0,30 dolar. Gerçek maliyet 10,46 dolar oldu; katalog fiyatından %31 fazla.",
        "Satış fiyatı 29 dolar, pazaryeri komisyonu 4,35 dolar, ödeme masrafı 0,87 dolar, kargo 4 dolar, iade karşılığı 1,45 dolar. Elinizde 8,33 dolar kalıyor, yani %29. Katalog maliyetiyle hesaplasaydınız kârı %42 sanacaktınız.",
        "Bu yüzden tedarikçiden fiyat isterken tek soru yetmez. Nakliye dahil mi, gümrük kim ödüyor, ambalaj fiyata dahil mi, ödeme hangi para biriminde? Bu dört soru gerçek maliyeti belirler.",
      ],
      bullets: [
        "Ürün + nakliye + gümrük + evrak = gerçek maliyet",
        "Komisyon, ödeme masrafı, kargo ve iade ayrı düşülür",
        "Katalog fiyatıyla hesap yapmak kârı olduğundan yüksek gösterir",
      ],
    },
    {
      heading: "Kur ve ambalaj sürprizi",
      paragraphs: [
        "Yurt dışından alımda fiyat çoğu zaman dolar veya euro üzerinden verilir. Sipariş ile ödeme arasında kur %5 artarsa, 10.000 dolarlık siparişte 500 dolar fazla ödersiniz. Bu tutar tek başına ürün marjını siler.",
        "Ambalaj da çoğu zaman fiyata dahil değildir. Kutu, etiket, kullanım kartı ve koli başına koruyucu malzeme hesabı ayrıca eklenir. Küçük ürünlerde bu kalem birim maliyetin %10'una çıkabilir.",
      ],
    },
    {
      heading: "Hangi durumda ürünü bırakmalı",
      paragraphs: [
        "Gerçek maliyet, satış fiyatının %45'ini geçiyorsa o ürün reklamla büyümez. Reklam maliyeti eklendiğinde kalan pay sıfıra yaklaşır.",
        "İkinci durum: gümrük vergisi ürün cinsine göre %20'nin üzerindeyse fiyatı taşımak zorlaşır. Üçüncü durum: iade oranı %20'yi geçen kategoride marj %35'in altındaysa.",
        "Bu üç eşikten biri aşılıyorsa ürünü değiştirmek, fiyatı zorlamaktan daha hızlı sonuç verir.",
      ],
      bullets: [
        "Gerçek maliyet satış fiyatının %45'ini geçmesin",
        "Yüksek gümrük vergili ürünlerde fiyat taşınmaz",
        "Yüksek iade kategorisinde %35 marj şart",
      ],
    },
  ],
  "amazon-fba-urun-arastirmasi": [
    {
      heading: "Ücret kalemlerini tek tabloda toplama",
      paragraphs: [
        "FBA'da ücret tek bir satır değildir. Satış komisyonu, gönderim ücreti, aylık depolama, uzun süreli depolama ve iade işleme ayrı ayrı düşülür. Gönderim ücreti ürünün ölçü ve ağırlık sınıfına göre değişir.",
        "Bir santimetre farkı ürünü başka sınıfa taşıyabilir ve birim ücreti 1 dolar artırabilir. Bu yüzden ölçüyü tedarikçinin beyanıyla değil, kendi ölçümünüzle girin.",
        "Tablo şu sırayla kurulur: satış fiyatı, komisyon, gönderim, depolama, giriş nakliyesi, gümrük, iade karşılığı, reklam payı. Kalan tutar birim kârdır.",
      ],
      bullets: [
        "Ölçüyü kendiniz ölçün",
        "Depolama ve uzun süreli depolamayı ayırın",
        "İade karşılığını baştan düşün",
      ],
    },
    {
      heading: "Yeni satıcı için gerçekçi ilk üç ay",
      paragraphs: [
        "İlk 30 gün genelde zarar edilir; reklam maliyeti yüksek, yorum sayısı düşüktür. İkinci ay organik sıralama oturmaya başlar. Üçüncü ayda ürün kâra geçer veya geçmez; geçmiyorsa model yanlıştır.",
        "Bu üç ayı finanse edecek nakit, sipariş kararından önce hesaplanmalıdır. Stok parası bittikten sonra reklam bütçesi kalmayan satıcı, ürünü satmadan rafta bekletir.",
      ],
    },
    {
      heading: "Hangi ürünleri baştan eleyin",
      paragraphs: [
        "Mevsimlik ürünler, kırılgan ürünler, boyutu büyük ürünler ve yorum sayısı 5 bini geçmiş ilk on satıcının olduğu kategoriler. Bu dördü yeni satıcının nakdini hızla tüketir.",
        "Bunun yerine yıl boyu talep gören, hafif, kırılmayan ve ilk on ilanın yorum sayısı 2 binin altında olan ürünlere bakın.",
      ],
      bullets: [
        "Mevsimlik: hayır",
        "Kırılgan: hayır",
        "Büyük hacimli: hayır",
        "İlk on ilanda 5 bin üzeri yorum: hayır",
      ],
    },
  ],
  "etsy-nis-secimi": [
    {
      heading: "Etsy'de niş seçmenin üç kuralı",
      paragraphs: [
        "Birinci kural: niş, tek bir hediye veya tek bir kullanım etrafında kurulmalı. \"Takı\" çok geniş, \"yeni anne için kişiselleştirilmiş kolye\" yeterince dar.",
        "İkinci kural: arama hacmi olmalı ama reklam bütçesi gerektirmemeli. Etsy'de ilk satışlar genelde aramadan gelir. Üçüncü kural: ürün el emeği veya kişiselleştirme içermeli; aksi hâlde fiyat karşılaştırması sizi pazaryerine mahkûm eder.",
      ],
      bullets: [
        "Tek hediye veya tek kullanım etrafında daraltın",
        "Aramadan gelen talep olmalı",
        "Kişiselleştirme fiyatı korur",
      ],
    },
    {
      heading: "Anahtar kelimeyi ürün adına yazmak",
      paragraphs: [
        "Etsy'de başlık, ilk 40 karakterde aranan ifadeyi içermelidir. \"Kişiselleştirilmiş anne kolyesi, isimli kolye, yeni anne hediyesi\" gibi virgülle ayrılmış ifadeler hem okunur hem aranır.",
        "Etiket alanına aynı kelimeleri tekrar yazmayın; farklı uzun kuyruk ifadeler ekleyin. \"Yeni anne hediyesi\" yazdıysanız etikete \"bebek doğum hediyesi\" ve \"isimli takı\" ekleyin.",
      ],
    },
    {
      heading: "Fiyat ve kargo dengesi",
      paragraphs: [
        "Etsy alıcısı kargo ücretine duyarlıdır. Ürün 18 dolar, kargo 9 dolar ise sepet terk edilir. Kargoyu fiyata gömüp \"ücretsiz kargo\" yazmak dönüşümü belirgin şekilde artırır.",
        "Buna karşılık el emeği ürünlerde fiyatı çok düşürmek kalite algısını bozar. Aynı nişte ilk beş ilanın ortalama fiyatını bulun ve %10 altında konumlanın; daha derin indirim algıyı düşürür.",
      ],
      bullets: [
        "Kargoyu fiyata gömün",
        "Ortalama fiyatın %10 altında durun",
        "Aşırı indirim kalite algısını bozar",
      ],
    },
  ],
  "tiktok-shop-urun-trendleri": [
    {
      heading: "Haftalık takip tablosu nasıl kurulur",
      paragraphs: [
        "Beş ürün seçin ve her gün aynı saatte şu üç sayıyı yazın: satılan adet, stok durumu, o ürünü gösteren yeni video sayısı. Bir hafta sonra tablo size trendin yönünü söyler.",
        "Satış artarken video sayısı da artıyorsa talep büyüyor. Satış artarken video sayısı sabitse talep yoğunlaşıyor, giriş hâlâ mümkün. Satış düşerken video sayısı artıyorsa herkes geç kalmış demektir.",
      ],
      bullets: [
        "Satış + video artıyor: talep büyüyor",
        "Satış artıyor, video sabit: giriş mümkün",
        "Satış düşüyor, video artıyor: geç kaldınız",
      ],
    },
    {
      heading: "Stok ve nakit planı",
      paragraphs: [
        "Trend ürünlerde ilk parti küçük olmalı: iki haftalık satış kadar. Ama tedarik süresi 15-20 gün olduğu için ikinci siparişi ilk parti satmadan vermek gerekir.",
        "Bu iki kural birlikte çalışır: ilk parti küçük, ikinci sipariş erken. Böylece hem stoksuz kalmazsınız hem de trend biterse elinizde dağ gibi mal olmaz.",
        "Nakit planında üçüncü partiyi hiç hesaplamayın. Trend ürünlerde üçüncü parti genelde kârı siler.",
      ],
    },
    {
      heading: "Reklamdan organiğe geçiş",
      paragraphs: [
        "İlk satışlar reklamla gelir. Ama trend ürünlerde asıl kâr, video organik olarak yayıldığında oluşur. Bu yüzden her siparişe bir kullanım kartı ve tek bir hashtag koyun.",
        "Alıcıdan video isteyin; küçük bir indirim kuponu verin. On video içinden iki tanesi organik yayılırsa reklam maliyetiniz yarıya iner.",
      ],
      bullets: [
        "Kutuya kullanım kartı ve hashtag koyun",
        "Video paylaşana küçük indirim verin",
        "Organik yayılma reklam maliyetini düşürür",
      ],
    },
  ],
  "ugc-reklam-hooklari": [
    {
      heading: "Hook yazmak için cümle bankası",
      paragraphs: [
        "Hook yazmak yaratıcılık işi değil, toplama işidir. Yorumlardan, destek mesajlarından ve iade formlarından müşterinin kendi cümlelerini toplayın. Her cümleyi olduğu gibi kaydedin; düzeltmeye çalışmayın.",
        "Yirmi cümle biriktirdiğinizde beş tanesini seçin. Her biri farklı bir duyguya dokunmalı: utanç, zaman kaybı, para kaybı, hayal kırıklığı, merak. Aynı duyguyu tekrarlayan beş hook, tek bir hook demektir.",
      ],
      bullets: [
        "Müşterinin cümlesini olduğu gibi yazın",
        "Beş hook, beş farklı duygu",
        "Kendi fikrinizi değil, müşterinin sözünü kullanın",
      ],
    },
    {
      heading: "İlk üç saniyede ne olmalı",
      paragraphs: [
        "Karede tek bir hareket olmalı: bir el, bir nesne veya bir yüz. Arka plan sade olsun. Metin ilk karede okunacak kadar büyük olsun; küçük alt yazı kaydırmada kaybolur.",
        "Ses önemli ama ilk saniyede değil. Çoğu kişi sessiz izler, bu yüzden mesajı ekranda yazıyla da verin. Konuşma, yazıyı desteklemeli; onu tekrar etmemeli.",
        "Üçüncü saniyede ürün ya da sonuç görünmeli. İlk üç saniyede ürünü göstermemek kuralının istisnası budur: sonuç üründen önce gelir, ürün üçüncü saniyede girer.",
      ],
    },
    {
      heading: "Test sonrası ne yapılır",
      paragraphs: [
        "Kazanan hook'u bulduğunuzda onu yeni görüntülerle tekrar çekin. Aynı hook, üç farklı kişi ve üç farklı mekânla çalıştırılabilir. Bu, yeni bir hook aramaktan daha hızlı sonuç verir.",
        "Kaybeden hook'ları silmeyin. Aynı hook, farklı bir ürün veya farklı bir kitle için çalışabilir. Arşivi tutun ve üç ayda bir tekrar bakın.",
      ],
      bullets: [
        "Kazanan hook'u yeni görüntüyle tekrarla",
        "Üç kişi, üç mekân, aynı açılış",
        "Kaybedenleri arşivde tut",
      ],
    },
  ],
  "amazon-listing-seo": [
    {
      heading: "Başlık formülü ve örnek",
      paragraphs: [
        "Başlık şu sırayla kurulur: ana kelime, marka, temel özellik, ölçü veya adet. Örnek: \"Ergonomik Postür Düzeltici Sırt Destek Kemeri, Ayarlanabilir, Yetişkin, Siyah\". İlk 60 karakterde ana kelime ve temel özellik bitmiş olmalı.",
        "Başlığa \"en iyi\", \"kampanya\", \"ücretsiz kargo\" gibi ifadeler yazmayın. Bu ifadeler listeyi indeksten düşürebilir ve satıcı adı kuralını ihlal edebilir.",
        "Başlık 150 karakteri geçtiğinde mobilde kesiliyor. Kesilen kısımda kalan kelimeler aranmaz; bu yüzden en değerli kelimeleri başa alın.",
      ],
      bullets: [
        "Ana kelime + marka + özellik + ölçü",
        "İlk 60 karakterde ana kelime",
        "Promosyon kelimesi yazmayın",
      ],
    },
    {
      heading: "Hangi kelimenin indekslendiğini ölçmek",
      paragraphs: [
        "ASIN'i ve kelimeyi birlikte arayın. Ürün sonuçlarda çıkıyorsa kelime indeksli. Çıkmıyorsa yazı ne kadar güzel olursa olsun o aramada görünmezsiniz.",
        "Haftada bir üç kelimeyi test edin ve sonucu tabloya yazın. İndekste olmayan kelimeyi başlığa taşıyın, indekste olan kelimeyi başlıktan çıkarıp arka alana taşıyın.",
      ],
    },
    {
      heading: "Dönüşümü etkileyen üç ayrıntı",
      paragraphs: [
        "Bir: fiyat ile kargo toplamı ilk ekranda görünmeli. İki: teslim tarihi yazılmalı, \"hızlı kargo\" yazısı yetmez. Üç: ilk beş görselde ölçü ve kullanım sahnesi olmalı.",
        "Bu üçü tamamsa metin daha az iş yapar. Eksikse en iyi metin bile sepeti tamamlatmaz.",
      ],
      bullets: [
        "Toplam fiyat ilk ekranda",
        "Teslim tarihi yazılı",
        "İlk beş görselde ölçü ve kullanım",
      ],
    },
  ],
  "tedarikci-dogrulama": [
    {
      heading: "Tek günde doğrulama takvimi",
      paragraphs: [
        "Sabah: şirket belgesi, vergi numarası ve banka bilgisi istenir; kayıt sistemi kontrol edilir. Öğlen: video görüşme yapılır, üretim hattı ve depo gösterilir. Öğleden sonra: sertifika ve test raporu modele göre kontrol edilir.",
        "Akşam: numune siparişi verilir ve sözleşme taslağı gönderilir. Bu dört adım bir günde biter. Bitmiyorsa tedarikçi bilgi saklıyor demektir.",
      ],
      bullets: [
        "Sabah: belge ve banka kontrolü",
        "Öğlen: canlı video görüşme",
        "Öğleden sonra: sertifika kontrolü",
        "Akşam: numune ve sözleşme",
      ],
    },
    {
      heading: "Sözleşmede olması gereken beş madde",
      paragraphs: [
        "Ürün ölçüsü ve toleransı, malzeme, ambalaj, teslim tarihi ve ayıplı ürün oranı. Bu beş madde yazılı değilse anlaşma yoktur; sadece sohbet vardır.",
        "Ayıplı ürün oranı için üst sınır koyun: %2'nin üzerinde ayıplı gelen partide ücret iadesi veya yeniden üretim. Bu madde tedarikçinin kalite kontrolünü ciddiye almasını sağlar.",
        "Teslim tarihine gecikme cezası eklemek de yaygın bir uygulamadır. Cezayı ağır tutmayın; amacı caydırmak, ilişkiyi bitirmek değil.",
      ],
    },
    {
      heading: "İlk siparişte ödeme planı",
      paragraphs: [
        "İlk siparişte %30 peşin, %70 üretim sonrası fotoğraf onayıyla ödeme en dengeli plandır. Üretim sonrası fotoğraf, malın gerçekten üretildiğini gösterir.",
        "Ödeme aracı olarak güvenli ödeme veya akreditif kullanabiliyorsanız kullanın. Küçük siparişte bu seçenek pahalı olabilir; o zaman en azından banka hesabının şirkete ait olduğunu doğrulayın.",
      ],
      bullets: [
        "%30 peşin, %70 fotoğraf onayı sonrası",
        "Ödeme hesabı şirket adına olmalı",
        "Mümkünse güvenli ödeme kullanın",
      ],
    },
  ],
  "alibaba-moq-pazarlik": [
    {
      heading: "Mesaj örneği: ilk temas",
      paragraphs: [
        "Kısa ve net yazın. \"Merhaba, X ürünü için 100, 300 ve 1.000 adetlik fiyatları paylaşır mısınız? Tek renk ve tek ambalajla başlamak istiyoruz. Numune süresi ve kargo maliyeti nedir?\"",
        "Bu mesajda üç şey var: miktar, basitleştirme ve numune. Uzun tanıtım yazısı yazmayın; satıcı ilk mesajda sayı arıyor. Sayı yoksa cevap gecikir.",
        "İkinci mesajda kargo ve gümrük varış noktasını yazın. Aynı fiyat farklı ülkeye göre değişir; varış noktası yazılmazsa fiyat tahmini olur.",
      ],
    },
    {
      heading: "Hangi cevaplar uyarı işaretidir",
      paragraphs: [
        "Miktar sorusuna karşılık fiyat yerine \"ne kadar istiyorsunuz\" cevabı gelirse, satıcı maliyetini bilmiyor demektir. Üç miktar için aynı fiyatı veren satıcı ya kur farkını fiyata eklemiştir ya da üretmeyecek.",
        "Banka hesabı sorulduğunda hesap sahibinin farklı çıkması, iletişimi başka birine devretmek istemeleri ve fiyatın pazarlık yapılmadan hemen düşmesi de uyarı işaretidir.",
      ],
      bullets: [
        "Miktara göre fiyat vermiyorsa uzaklaşın",
        "Hesap sahibi farklı çıkarsa durun",
        "Anında büyük indirim kalite riskidir",
      ],
    },
    {
      heading: "Uzun vadeli ilişki kurmanın yolu",
      paragraphs: [
        "İlk siparişte fiyatı sonuna kadar zorlamak kısa vadede kazandırır, uzun vadede kaybettirir. Aynı tedarikçiden ikinci siparişi verecekseniz, ilk siparişte adil bir fiyat kabul etmek daha iyidir.",
        "Ödemeleri gününde yapın ve geri bildirimi yazılı verin. Ayıplı ürün oranı, kargo süresi ve müşteri şikayetlerini paylaşan alıcı, tedarikçi için değerli olur ve öncelik alır.",
      ],
    },
  ],
  "fiyatlandirma-buy-box": [
    {
      heading: "Fiyat merdiveni nasıl kurulur",
      paragraphs: [
        "Üç basamak kurun: tek ürün, iki adet paket, hediye kutulu paket. Tek ürün pazaryerinde karşılaştırılır, paketler karşılaştırılmaz. Paketler marjı korur.",
        "Örnek: tek ürün 24 dolar, iki adet 39 dolar, hediyeli paket 49 dolar. İkinci adedin maliyeti 6 dolar ise iki adet paketinde 9 dolar fazla kâr kalır. Müşteri de tek ürüne göre %19 tasarruf ettiğini düşünür.",
        "Merdiveni kurarken en düşük basamakta bile marjın %25'in altına düşmemesine dikkat edin. İndirim değil, paketleme büyütülür.",
      ],
      bullets: [
        "Tek ürün: karşılaştırılabilir",
        "Paket: karşılaştırılamaz, marjı korur",
        "En düşük basamakta bile %25 marj",
      ],
    },
    {
      heading: "Buy Box'ı kaybettiren hatalar",
      paragraphs: [
        "Stokta olmamak, geç göndermek, siparişi iptal etmek ve yüksek ayıplı ürün oranı. Bu dört durumda fiyat ne olursa olsun kutu gider.",
        "Bir diğer hata: aynı ASIN'e iki farklı durumda ürün yüklemek. \"Yenilenmiş\" ve \"yeni\" ürün aynı listede olursa müşteri şikayet eder, puan düşer.",
        "Kutuyu kaybettiğinizde ilk bakılacak yer fiyat değil, son 30 günün gönderim performansı olmalı.",
      ],
      bullets: [
        "Stok bitmesi kutuyu kaybettirir",
        "İptal oranı en hızlı kayıp nedenidir",
        "Farklı durumdaki ürünleri aynı ASIN'e koymayın",
      ],
    },
    {
      heading: "İndirim mi, paket mi?",
      paragraphs: [
        "İndirim alıcıya \"bekle, daha düşecek\" mesajı verir. Paket ise \"daha fazla al\" mesajı verir. İkincisi ortalama sepeti büyütür, birincisi fiyat beklentisini düşürür.",
        "Zaman zaman indirim gerekir; stok eritmek için yapılır. Bunu kampanya olarak sınırlayın ve bitiş tarihi koyun. Sürekli indirim, indirimin etkisini bitirir.",
      ],
    },
  ],
  "iade-orani-dusurmek": [
    {
      heading: "İade maliyetini hesaplamak",
      paragraphs: [
        "Bir iadenin maliyeti yalnız kargo değildir. Gidiş kargosu, dönüş kargosu, yeniden paketleme, kontrol süresi ve ürünün ikinci el fiyatına düşmesi eklenir. Giyimde bu tutar 12-18 dolar arasına çıkabilir.",
        "Aylık 300 sipariş ve %20 iade oranı varsa ayda 60 iade olur. İade başına 14 dolar maliyetle ayda 840 dolar gider. Bu tutar ürün fiyatına eklenmezse kâr yanlış hesaplanır.",
        "Hesabı yaptıktan sonra iade oranını 5 puan düşürmenin değerini görürsünüz: 840 dolar yerine 630 dolar. Ölçü tablosu ve gerçek renk fotoğrafı bu farkı yaratır.",
      ],
      bullets: [
        "Gidiş + dönüş kargo",
        "Yeniden paketleme ve kontrol süresi",
        "Ürünün değer kaybı",
      ],
    },
    {
      heading: "Beden tablosunu doğru yazmak",
      paragraphs: [
        "Tabloya göğüs, bel, kalça ve boy uzunluğunu ayrı ayrı yazın. \"Rahat kesim\" gibi ifadeler ölçü yerine geçmez. Her beden için santimetre değeri olmalı.",
        "Fotoğraftaki modelin boyunu, kilosunu ve giydiği bedeni yazın. Müşteri kendini modelle karşılaştırır; bu tek satır iadeyi en çok azaltan bilgidir.",
        "Son olarak ölçünün nasıl alınacağını gösteren küçük bir görsel ekleyin. İnsanlar mezura ile ölçmeyi bilmiyor; yanlış ölçüm yanlış iade demek.",
      ],
    },
    {
      heading: "İade nedenlerini etiketlemek",
      paragraphs: [
        "İade formunda tek bir soru sorun ve seçenekleri sınırlayın: beden, renk, kalite, hasar, fikir değişikliği. Serbest metin bırakırsanız veri toplanmaz.",
        "50 iadeden sonra tabloya bakın. Bir neden diğerlerinin iki katıysa çözüm tektir. Üç neden eşitse üç ayrı iş var demektir; birini seçip düzeltin.",
        "Etiketleri aylık olarak karşılaştırın. Oran düşmüyorsa yaptığınız düzeltme yanlış yerdeydi.",
      ],
      bullets: [
        "Tek soru, sınırlı seçenek",
        "50 iadede tabloya bakın",
        "En büyük nedeni önce düzeltin",
      ],
    },
  ],
  "birim-ekonomi-kar-hesabi": [
    {
      heading: "Örnek ürün: sıfırdan hesap",
      paragraphs: [
        "Ürün 7 dolar, nakliye 1,10, gümrük 0,85. Gerçek maliyet 8,95 dolar. Satış fiyatı 32 dolar, pazaryeri komisyonu 4,80, ödeme masrafı 0,96, kargo 4,20, paketleme 0,60, iade karşılığı 1,60. Kalan katkı payı 11,84 dolar, yani %37.",
        "Kırılma noktası ROAS: 32 / 11,84 = 2,70. Reklamda 2,70'in altında kalırsanız her satış zarar yazar. 2,70 üzerinde kâr başlar.",
        "Bu hesabı ürün seçmeden önce yapın. Sonradan yapılan hesap, verilmiş siparişi geri getirmez.",
      ],
      bullets: [
        "Katkı payı = fiyat - tüm değişken giderler",
        "Kırılma noktası ROAS = fiyat / katkı payı",
        "Hesabı siparişten önce yapın",
      ],
    },
    {
      heading: "CAC ve geri kazanma süresi",
      paragraphs: [
        "Müşteri kazanma maliyeti (CAC), bir sipariş için harcadığınız reklam parasıdır. CAC 9 dolar, katkı payı 11,84 dolar ise ilk siparişte 2,84 dolar kalır.",
        "Tekrar alım yoksa bu fark çok küçüktür; reklam maliyeti 1 dolar artarsa kâr biter. Bu yüzden tekrar alımı olmayan üründe CAC, katkı payının en fazla %70'i olmalı.",
        "Tekrar alım varsa hesap değişir: ikinci siparişte CAC sıfırdır ve katkı payının tamamı kârdır. Geri kazanma süresi iki siparişe uzayabilir.",
      ],
    },
    {
      heading: "Hangi kalemleri unutuyoruz",
      paragraphs: [
        "Paketleme, koli bandı, etiket, kullanım kartı. Bunlar küçük görünür ama sipariş başına 0,50-0,80 dolar tutar. Yılda 5.000 siparişte 3.000 dolar eder.",
        "Ödeme sağlayıcı komisyonu, kur farkı, iade işlem ücreti ve pazaryeri aboneliği de hesaba girer. Aylık sabit gideri sipariş sayısına bölüp birim maliyete ekleyin.",
        "Son olarak vergi. KDV'yi fiyatın içinde düşünmek, kârı olduğundan yüksek göstermenin en yaygın yoludur.",
      ],
      bullets: [
        "Paketleme ve etiket",
        "Ödeme komisyonu ve kur farkı",
        "Sabit gider payı",
        "KDV'yi fiyatın içinde düşün",
      ],
    },
  ],
  "rakip-analizi-asin": [
    {
      heading: "On ilanı tek tabloya indirmek",
      paragraphs: [
        "Kolonlar: ASIN, fiyat, yorum sayısı, puan, varyasyon sayısı, satıcı tipi ve stok durumu. On satırı doldurmak 20 dakika sürer ve piyasanın fotoğrafını verir.",
        "Tabloya baktığınızda üç şey ararsınız: fiyatın nerede küm elendiğini, yorumun nerede duvar olduğunu ve hangi varyasyonun eksik olduğunu. Bu üçü giriş stratejinizi belirler.",
        "Yorum sayısı 10. ve 20. sırada 500'ün altındaysa market açıktır. 10. sırada 3.000'in üzerindeyse altı ayda o sıraya çıkmak zor.",
      ],
      bullets: [
        "Fiyat kümesi nerede",
        "Yorum duvarı nerede",
        "Hangi varyasyon eksik",
      ],
    },
    {
      heading: "Fiyat geçmişini nereden okumalı",
      paragraphs: [
        "Son 90 günün fiyat grafiğine bakın. Düzenli indirim yapan ilan, marjının düşük olduğunu gösterir. Hiç indirim yapmayan ilan, talebin fiyata duyarsız olduğunu gösterir.",
        "İki farklı desen varsa piyasada iki tür satıcı var: stok eritmek için satan ve marka kuran. Siz ikinci gruba girmelisiniz; birinci grup fiyat savaşını başlatır.",
      ],
    },
    {
      heading: "Yorumları saymakla kalmayın, okuyun",
      paragraphs: [
        "İlk on ilanın üç yıldızlı yorumlarını okuyun. On yorum yeterli bir başlangıçtır. Aynı şikayet üç kez geçiyorsa piyasada çözülmemiş bir sorun var.",
        "Sorunu çözdüğünüzü görselle gösterebiliyorsanız fiyatı yükseltebilirsiniz. Gösteremiyorsanız çözüm satın alma kararını etkilemez.",
      ],
      bullets: [
        "Üç yıldızlı yorumları okuyun",
        "Aynı şikayet üç kez geçiyorsa fırsat var",
        "Çözümü görselle gösterin",
      ],
    },
  ],
  "yorum-analizi-urun-gelistirme": [
    {
      heading: "Veriyi toplarken yapılan hatalar",
      paragraphs: [
        "Yalnızca kötü yorumları okumak yanıltıcıdır. Beş yıldızlı yorumlar \"neden beğendiler\" sorusunun cevabıdır ve ürünün korunması gereken tarafını gösterir.",
        "Tarihleri karıştırmak da hatadır. Eski modelin şikayeti yeni modelde çözülmüş olabilir. Son 12 ayın yorumlarına odaklanın.",
        "Son hata: tek platformdan veri toplamak. Aynı ürün farklı pazaryerlerinde farklı kitleye satılır; iki kaynak karşılaştırıldığında desen netleşir.",
      ],
      bullets: [
        "Beş yıldızlıları da okuyun",
        "Son 12 ayı ayırın",
        "En az iki platformdan toplayın",
      ],
    },
    {
      heading: "Şikayeti tasarıma çevirmek",
      paragraphs: [
        "\"Çabuk kırılıyor\" şikayeti tasarım kararına dönüşmeli: menteşe kalınlığı, malzeme kalınlığı veya paketleme. Soyut şikayet, somut değişiklik ister.",
        "Değişikliğin maliyetini hesaplayın. Birim maliyete 0,40 dolar ekleyen bir değişiklik, iade oranını 5 puan düşürüyorsa kârlıdır. Aksi hâlde değişiklik sadece maliyet artışıdır.",
        "Tedarikçiye değişikliği fotoğrafla anlatın. Sözlü tarif yanlış anlaşılır; çizim veya örnek fotoğraf doğru sonuç verir.",
      ],
    },
    {
      heading: "Değişikliği müşteriye anlatmak",
      paragraphs: [
        "Yaptığınız iyileştirme listelemede görünmezse fiyat artışı savunulamaz. Fotoğrafta farkı gösterin ve tek cümleyle yazın: \"çift dikişli menteşe\".",
        "Aynı cümleyi SSS bölümüne de koyun. Müşteri soruyu sorduğu yerde cevabı bulursa iade etmez.",
      ],
      bullets: [
        "Farkı fotoğrafta gösterin",
        "Tek cümleyle yazın",
        "SSS'de tekrarlayın",
      ],
    },
  ],
  "shopify-magaza-kontrol-listesi": [
    {
      heading: "Dönüşüm hunisini ölçmek",
      paragraphs: [
        "Üç sayı yeterli: ziyaretten sepete ekleme oranı, sepetten ödeme başlatma oranı, ödemeden satın alma oranı. Her biri farklı bir soruna işaret eder.",
        "Sepete ekleme %5'in altındaysa ürün sayfası sorunlu: fiyat yukarıda değil, görsel yetersiz veya teslim tarihi yok. Ödeme başlatma %30'un altındaysa kargo maliyeti sürpriz yapıyordur.",
        "Satın alma oranı %50'nin altındaysa ödeme adımı uzun. Üye olmadan devam seçeneği yoksa bu oran düşer.",
      ],
      bullets: [
        "Ziyaret → sepet: %5 üstü hedef",
        "Sepet → ödeme: %30 üstü hedef",
        "Ödeme → satın alma: %50 üstü hedef",
      ],
    },
    {
      heading: "Mobil için üç hızlı düzeltme",
      paragraphs: [
        "Bir: fiyat ve satın al düğmesi ilk ekranda görünsün. İki: görselleri 200 KB altına sıkıştırın. Üç: kargo ve iade bilgisini ürün sayfasına taşıyın.",
        "Bu üç düzeltme genellikle bir günde yapılır ve dönüşümde ölçülebilir fark yaratır. Tema değiştirmek son çare olmalı.",
      ],
    },
    {
      heading: "İnceleme takvimi",
      paragraphs: [
        "Her ayın ilk haftası aynı listeyi tekrar çalıştırın ve sonucu tabloya yazın. Aynı ölçümü tekrarlamak, iyileştirmenin işe yarayıp yaramadığını gösterir.",
        "Tema veya uygulama değiştiğinde tam liste yerine yalnız mobil kontrolü yeterli. Değişiklik yapılan yeri test edin, gerisini aylık turda yakalarsınız.",
      ],
      bullets: [
        "Aylık tam denetim",
        "Değişiklikten sonra mobil kontrol",
        "Sonucu tabloya yazın",
      ],
    },
  ],
  "dropshippingden-markaya": [
    {
      heading: "Markaya geçiş takvimi",
      paragraphs: [
        "Birinci ay: en çok satan ürün için toplu fiyat alın ve iyileştirmeyi belirleyin. İkinci ay: ambalaj ve kullanım kartı tasarlayın. Üçüncü ay: ilk stok siparişini verin.",
        "Dördüncü ay: e-posta listesini kurun ve haftalık tek mesaj gönderin. Beşinci ay: ikinci ürünü aynı kitleye çıkarın. Altıncı ay: fiyatı %15 artırıp tepkiyi ölçün.",
        "Bu takvim tek kişiyle uygulanabilir. Hız değil, sıra önemli.",
      ],
      bullets: [
        "1. ay: toplu fiyat ve iyileştirme",
        "2. ay: ambalaj ve kart",
        "3. ay: ilk stok siparişi",
        "6. ay: fiyat artışı testi",
      ],
    },
    {
      heading: "Stok parasını nereden bulmalı",
      paragraphs: [
        "İlk stok siparişini kârla finanse etmek en sağlıklı yoldur. 300 siparişin kârı çoğu zaman ilk partiyi karşılar. Kredi veya borçla ilk sipariş vermek, test sürecini atlamak demektir.",
        "Sipariş miktarını 60 günlük satışa göre belirleyin. Daha fazlası nakit kilitler, daha azı stoksuz bırakır.",
      ],
    },
    {
      heading: "Markayı zayıflatan üç hata",
      paragraphs: [
        "Bir: aynı ürünü her ay farklı isimle satmak. İki: iade adresini gizlemek. Üç: destek e-postasına 48 saatten geç cevap vermek.",
        "Bu üçü puanı düşürür ve reklam maliyetini yükseltir. Operasyon, markanın görünmeyen reklamıdır.",
      ],
      bullets: [
        "Ürün adı sabit olsun",
        "İade adresi açık olsun",
        "Desteğe 48 saat içinde cevap",
      ],
    },
  ],
  "turkiyeden-yurtdisi-satis": [
    {
      heading: "Kargo seçeneklerini karşılaştırmak",
      paragraphs: [
        "Üç seçenek var: hızlı kurye, ekonomik posta ve konsolide gönderim. Hızlı kurye 3-5 günde teslim eder ama pahalıdır. Ekonomik posta 10-20 gün sürer, takip her zaman çalışmaz.",
        "Konsolide gönderimde ürünler bir depoda toplanır ve toplu çıkar. Birim maliyet en düşüktür, kontrol sizde değildir.",
        "Ürün değeri 50 doların altındaysa ekonomik seçenek, üstündeyse takipli kurye tercih edin. Takipsiz gönderi kaybolduğunda maliyeti size kalır.",
      ],
      bullets: [
        "Hızlı kurye: 3-5 gün, pahalı",
        "Ekonomik posta: 10-20 gün, takip zayıf",
        "Konsolide: en ucuz, kontrol dışarıda",
      ],
    },
    {
      heading: "Belgeleri tek şablonda tutmak",
      paragraphs: [
        "Fatura, çeki listesi, menşe beyanı ve taşıma belgesi tek klasörde olmalı. Her yeni ürün için yalnız gümrük kodu ve ağırlık değişir, şablon aynı kalır.",
        "Belgedeki ağırlık ile paketin ağırlığı uyuşmazsa gümrük durur. Bu yüzden her sevkiyatta paketi tartın ve belgeyi güncelleyin.",
      ],
    },
    {
      heading: "Satış sonrası maliyetler",
      paragraphs: [
        "Sınır ötesi satışta iade oranı daha yüksektir çünkü ürünü görmeden alan müşteri beklentisi farklı olabilir. Ürün sayfasına ölçü, ağırlık ve malzeme bilgisini ekleyin.",
        "Düşük değerli ürünlerde iade yerine kısmi geri ödeme teklif etmek çoğu zaman daha ucuzdur. Kargo maliyeti ürün fiyatını geçiyorsa bu kural işe yarar.",
      ],
      bullets: [
        "Ölçü ve ağırlığı sayfaya yazın",
        "Düşük değerli üründe kısmi iade",
        "Kargo, ürün fiyatını geçmesin",
      ],
    },
  ],
  "gorsel-ve-a-plus-icerik": [
    {
      heading: "Çekim listesi: yedi kare",
      paragraphs: [
        "Bir: ürün tek başına, beyaz zemin. İki: ölçek için elde. Üç: kullanım sahnesi. Dört: detay yakın çekim. Beş: ambalaj ve kutu içeriği. Altı: karşılaştırma. Yedi: yaşam tarzı.",
        "Her kareyi tek bir soruya cevap olarak çekin. Fotoğrafçıya \"güzel olsun\" demek yerine \"bu kare şu soruyu cevaplayacak\" deyin. Sonuç ölçülebilir olur.",
        "Çekimden önce ürünün en kötü göründüğü açıyı bulun. Zayıf açıyı bilmek, onu gizlemenin değil düzeltmenin yolunu gösterir.",
      ],
      bullets: [
        "Yedi kare, yedi soru",
        "Her kare tek soruya cevap",
        "En kötü açıyı önce bulun",
      ],
    },
    {
      heading: "A+ modül sırası",
      paragraphs: [
        "Modül bir: sorun ve kimin için. İki: ürünün çözümü. Üç: detay ve malzeme. Dört: nasıl kullanılır. Beş: karşılaştırma tablosu. Altı: marka sözü ve garanti.",
        "Bu sıra, müşterinin sorduğu soruların sırasıdır. Sırayı değiştirirseniz okuma düşer.",
        "Her modülde tek bir başlık ve en fazla 30 kelime metin kullanın. Mobilde uzun metin okunmaz.",
      ],
    },
    {
      heading: "Görselin ölçülebilir etkisi",
      paragraphs: [
        "Ana görseli değiştirdiğinizde tıklama oranını, ikinci ve üçüncü görseli değiştirdiğinizde dönüşümü izleyin. İkisi ayrı ölçüdür ve ayrı karar verilir.",
        "İki hafta bekleyin, tek seferde tek görsel değiştirin. Aynı anda beş görsel değiştirmek hangi karenin işe yaradığını gizler.",
      ],
      bullets: [
        "Ana görsel: tıklama oranı",
        "Diğer görseller: dönüşüm",
        "Tek seferde tek görsel",
      ],
    },
  ],
  "90-gunluk-buyume-plani": [
    {
      heading: "Haftalık kontrol panosu",
      paragraphs: [
        "Dört sayı yeterli: ziyaret, sepete ekleme oranı, katkı payı ve iade oranı. Her Pazartesi aynı tabloya yazın. On iki hafta sonra eğilim net görünür.",
        "Sayılardan biri iki hafta üst üste bozulursa planı değiştirin. Tek haftalık düşüş normaldir; iki hafta bir sinyaldir.",
        "Panoyu süslemeyin. Dört sayı, on iki satır. Fazlası karar vermeyi zorlaştırır.",
      ],
      bullets: [
        "Ziyaret",
        "Sepete ekleme oranı",
        "Katkı payı",
        "İade oranı",
      ],
    },
    {
      heading: "Bütçeyi haftalara bölmek",
      paragraphs: [
        "Toplam test bütçesinin %40'ını ilk dört haftaya, %35'ini 5-8. haftalara, %25'ini son dört haftaya ayırın. İlk dört haftada ürün ve teklif test edilir, son dört haftada kazanan büyütülür.",
        "Bütçenin tamamını ilk hafta harcamak en sık yapılan hatadır. Veri toplanmadan bütçe biterse plan durur.",
      ],
    },
    {
      heading: "90 gün sonunda karar",
      paragraphs: [
        "Üç sonuç mümkün: büyüt, düzelt veya bırak. Büyüt kararı katkı payı pozitifse ve iade oranı hedefin altındaysa verilir. Düzelt kararı trafik iyi ama dönüşüm düşükse verilir.",
        "Bırakma kararı en zor olanıdır ama en çok para kazandırandır. Ürün satıyor ama kâr etmiyorsa sorun fiyatta değil, modelde olabilir.",
      ],
      bullets: [
        "Büyüt: kâr var, iade düşük",
        "Düzelt: trafik var, dönüşüm yok",
        "Bırak: satış var, kâr yok",
      ],
    },
  ],
};
