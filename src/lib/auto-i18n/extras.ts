import { APP_COPY } from "./app-copy";
import { APP_COPY_EXTRA } from "./app-copy-extra";
import { PUBLIC_COPY, type PublicCopyLang } from "./public-copy";
import { LIVE_COPY_A, type LiveCopyLang } from "./live-copy-a";
import { LIVE_COPY_B } from "./live-copy-b";
import { LIVE_COPY_C } from "./live-copy-c";
import { LIVE_COPY_D } from "./live-copy-d";
import { LEGAL_COPY_EN_A } from "./legal-copy-en-a";
import { LEGAL_COPY_EN_B } from "./legal-copy-en-b";

/** Hukuki metinlerin İngilizce çevirileri; diğer dillerde eksikse bunlara düşülür. */
export const LEGAL_COPY_EN: Record<string, string> = { ...LEGAL_COPY_EN_A, ...LEGAL_COPY_EN_B };

/** Hand-maintained strings coming from shared UI primitives (shadcn). */
export const EXTRAS: Record<string, Record<string, string>> = {
  "Toggle Sidebar": {
    tr: "Kenar çubuğunu aç/kapat",
    es: "Alternar barra lateral",
    de: "Seitenleiste umschalten",
    fr: "Basculer la barre latérale",
    ar: "تبديل الشريط الجانبي",
  },
  Close: { tr: "Kapat", es: "Cerrar", de: "Schließen", fr: "Fermer", ar: "إغلاق" },
  More: { tr: "Daha fazla", es: "Más", de: "Mehr", fr: "Plus", ar: "المزيد" },
  "Previous slide": {
    tr: "Önceki",
    es: "Diapositiva anterior",
    de: "Vorherige Folie",
    fr: "Diapositive précédente",
    ar: "الشريحة السابقة",
  },
  "Next slide": {
    tr: "Sonraki",
    es: "Diapositiva siguiente",
    de: "Nächste Folie",
    fr: "Diapositive suivante",
    ar: "الشريحة التالية",
  },
  "Go to previous page": {
    tr: "Önceki sayfa",
    es: "Página anterior",
    de: "Vorherige Seite",
    fr: "Page précédente",
    ar: "الصفحة السابقة",
  },
  "Go to next page": {
    tr: "Sonraki sayfa",
    es: "Página siguiente",
    de: "Nächste Seite",
    fr: "Page suivante",
    ar: "الصفحة التالية",
  },
  Previous: { tr: "Önceki", es: "Anterior", de: "Zurück", fr: "Précédent", ar: "السابق" },
  Next: { tr: "Sonraki", es: "Siguiente", de: "Weiter", fr: "Suivant", ar: "التالي" },
  "Page not found": {
    tr: "Sayfa bulunamadı",
    es: "Página no encontrada",
    de: "Seite nicht gefunden",
    fr: "Page introuvable",
    ar: "الصفحة غير موجودة",
  },
  "Go home": {
    tr: "Ana sayfaya dön",
    es: "Ir al inicio",
    de: "Zur Startseite",
    fr: "Accueil",
    ar: "الصفحة الرئيسية",
  },
  "Try again": {
    tr: "Tekrar dene",
    es: "Reintentar",
    de: "Erneut versuchen",
    fr: "Réessayer",
    ar: "حاول مرة أخرى",
  },
  "This page didn't load": {
    tr: "Bu sayfa yüklenemedi",
    es: "Esta página no se cargó",
    de: "Diese Seite wurde nicht geladen",
    fr: "Cette page ne s'est pas chargée",
    ar: "لم يتم تحميل هذه الصفحة",
  },
  "Something went wrong. Try again or head home.": {
    tr: "Bir şeyler ters gitti. Tekrar deneyin veya ana sayfaya dönün.",
    es: "Algo salió mal. Inténtalo de nuevo o vuelve al inicio.",
    de: "Etwas ist schiefgelaufen. Versuche es erneut oder gehe zur Startseite.",
    fr: "Une erreur s'est produite. Réessayez ou revenez à l'accueil.",
    ar: "حدث خطأ ما. حاول مرة أخرى أو عد إلى الرئيسية.",
  },
};

/**
 * Elle yazılan çevirileri seçili dil için tek sözlükte birleştirir.
 *
 * İKİ KATMAN:
 *   1. `EXTRAS` — shadcn/UI primitiflerinden gelen ortak metinler (sağlayıcı
 *      kitaplıkların yazdığı varsayılanlar; kaynak koda dokunulamaz).
 *   2. `PUBLIC_COPY` — landing ve /affiliate gibi public pazarlama sayfalarının
 *      metinleri. Bu sayfalar sonradan yazıldığı ve `dict-*` sözlükleri yalnız
 *      uygulama ekranlarını kapsadığı için, dil değiştirildiğinde bu yüzey
 *      çevrilmeden kalıyordu; katman bu boşluğu kapatır.
 *   3. `APP_COPY` — panel, ürün kartı, fiyatlandırma, ayarlar ve durum
 *      mesajları gibi SONRADAN eklenen uygulama ekranları. `dict-*` otomatik
 *      üretildiği için bu metinler onda hiç yoktu; dil değişince Türkçe
 *      kalıyorlardı.
 *
 * `runtime` bunu `{ ...dict, ...extrasFor(lang) }` biçiminde uygular; yani
 * buradaki kayıtlar ilgili dilin sözlüğünü geçersiz kılar ve o dilde eksik olan
 * anahtarları tamamlar.
 */
export function extrasFor(lang: string): Record<string, string> {
  const code = (lang ?? "").slice(0, 2);
  const out: Record<string, string> = {};
  for (const [src, map] of Object.entries(EXTRAS)) {
    const v = map[code];
    if (v) out[src] = v;
  }
  for (const [src, map] of Object.entries(PUBLIC_COPY)) {
    const v = map[code as PublicCopyLang];
    if (v) out[src] = v;
  }
  for (const [src, map] of [...Object.entries(APP_COPY), ...Object.entries(APP_COPY_EXTRA)]) {
    const v = map[code as keyof typeof map];
    if (v) out[src] = v;
  }
  for (const [src, map] of [
    ...Object.entries(LIVE_COPY_A),
    ...Object.entries(LIVE_COPY_B),
    ...Object.entries(LIVE_COPY_C),
    ...Object.entries(LIVE_COPY_D),
  ]) {
    const v = map[code as LiveCopyLang];
    if (v) out[src] = v;
  }
  if (code === "en") {
    for (const [src, v] of Object.entries(LEGAL_COPY_EN)) out[src] = v;
  }
  return out;
}
