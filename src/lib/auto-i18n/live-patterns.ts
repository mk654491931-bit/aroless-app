/**
 * Dinamik metin kalıpları — sözlük anahtarı sabit olmayan (sayı/tarih
 * içeren) kısa UI parçaları için çeviri kuralları.
 *
 * `runtime.lookup` önce sözlüğe bakar; bulamazsa buradaki kalıpları dener.
 * Kaynak metin her zaman Türkçedir; çıktı seçili dildedir.
 */
import type { LiveCopyLang } from "./live-copy-a";

type Lang = LiveCopyLang;
type Rule = readonly [RegExp, string];

const RULES: Record<Lang, readonly Rule[]> = {
  en: [
    [/^(\d+) gün kaldı$/, "$1 days left"],
    [/^(\S+) kaldı$/, "$1 left"],
    [/^kullanılan (\S+)$/, "used $1"],
    [/^(\S+) paketini al$/, "Get $1 plan"],
    [/^(\d+) dk önce$/, "$1 min ago"],
    [/^(\d+) sa önce$/, "$1 h ago"],
    [/^(\d+) gün önce$/, "$1 days ago"],
    [/^· (.+)'dan beri$/, "· since $1"],
    [/^Ürün Bulucu (\d+)$/, "Product Finder $1"],
    [/^Genel (\d+)$/, "General $1"],
    [/^(\d+) \(Ürün Bulucu (\d+) · Genel (\d+)\)$/, "$1 (Product Finder $2 · General $3)"],
    [
      /^Harcanabilir jeton: (\S+) \(Ürün Bulucu (\d+) · Genel (\d+)\) \/ Aylık kota: (\d+) — detay için tıkla$/,
      "Spendable tokens: $1 (Product Finder $2 · General $3) / Monthly quota: $4 — click for details",
    ],
    [
      /^Jeton (\S+) \(Ürün Bulucu (\d+) · Genel (\d+)\) — detay için tıkla$/,
      "Tokens $1 (Product Finder $2 · General $3) — click for details",
    ],
    [
      /^Bu ay kullanılan \/ limit — Bulucu (\S+) · Araç (\S+) · Konsey (\S+) · Radar (\S+)$/,
      "Used this month / limit — Finder $1 · Tools $2 · Council $3 · Radar $4",
    ],
    [
      /^Abonelik (.+) tarihinde sona erecek\. Bu tarihten sonra tahsilat yapılmayacak\.$/,
      "Your subscription will end on $1. No charges will be made after this date.",
    ],
    [/^(.+) tarihine kadar tüm özellikler açık kalır\.$/, "All features remain active until $1."],
    [/^Sıradaki tahsilat: (.+)\.$/, "Next charge: $1."],
    [
      /^Kaydedildi — eksik: (.+)\. Ödeme bundan önce yapılamaz\.$/,
      "Saved — missing: $1. Payment cannot be made before this.",
    ],
    [/^Davet kodu uygulandı · \+(\d+) kredi$/, "Referral code applied · +$1 credits"],
  ],
  es: [
    [/^(\d+) gün kaldı$/, "$1 días restantes"],
    [/^(\S+) kaldı$/, "$1 restantes"],
    [/^kullanılan (\S+)$/, "usado $1"],
    [/^(\S+) paketini al$/, "Elegir plan $1"],
    [/^(\d+) dk önce$/, "hace $1 min"],
    [/^(\d+) sa önce$/, "hace $1 h"],
    [/^(\d+) gün önce$/, "hace $1 días"],
    [/^· (.+)'dan beri$/, "· desde $1"],
    [/^Ürün Bulucu (\d+)$/, "Buscador de productos $1"],
    [/^Genel (\d+)$/, "General $1"],
    [/^(\d+) \(Ürün Bulucu (\d+) · Genel (\d+)\)$/, "$1 (Buscador de productos $2 · General $3)"],
    [
      /^Harcanabilir jeton: (\S+) \(Ürün Bulucu (\d+) · Genel (\d+)\) \/ Aylık kota: (\d+) — detay için tıkla$/,
      "Tokens disponibles: $1 (Buscador de productos $2 · General $3) / Cuota mensual: $4 — haz clic para ver detalles",
    ],
    [
      /^Jeton (\S+) \(Ürün Bulucu (\d+) · Genel (\d+)\) — detay için tıkla$/,
      "Tokens $1 (Buscador de productos $2 · General $3) — haz clic para ver detalles",
    ],
    [
      /^Bu ay kullanılan \/ limit — Bulucu (\S+) · Araç (\S+) · Konsey (\S+) · Radar (\S+)$/,
      "Usado este mes / límite — Buscador $1 · Herramientas $2 · Consejo $3 · Radar $4",
    ],
    [
      /^Abonelik (.+) tarihinde sona erecek\. Bu tarihten sonra tahsilat yapılmayacak\.$/,
      "Tu suscripción finalizará el $1. No se realizarán cobros después de esta fecha.",
    ],
    [/^(.+) tarihine kadar tüm özellikler açık kalır\.$/, "Todas las funciones siguen activas hasta el $1."],
    [/^Sıradaki tahsilat: (.+)\.$/, "Próximo cobro: $1."],
    [
      /^Kaydedildi — eksik: (.+)\. Ödeme bundan önce yapılamaz\.$/,
      "Guardado — faltan: $1. El pago no puede realizarse antes.",
    ],
    [/^Davet kodu uygulandı · \+(\d+) kredi$/, "Código de invitación aplicado · +$1 créditos"],
  ],
  de: [
    [/^(\d+) gün kaldı$/, "$1 Tage übrig"],
    [/^(\S+) kaldı$/, "$1 übrig"],
    [/^kullanılan (\S+)$/, "verwendet $1"],
    [/^(\S+) paketini al$/, "$1-Tarif wählen"],
    [/^(\d+) dk önce$/, "vor $1 Min."],
    [/^(\d+) sa önce$/, "vor $1 Std."],
    [/^(\d+) gün önce$/, "vor $1 Tagen"],
    [/^· (.+)'dan beri$/, "· seit $1"],
    [/^Ürün Bulucu (\d+)$/, "Produktfinder $1"],
    [/^Genel (\d+)$/, "Allgemein $1"],
    [/^(\d+) \(Ürün Bulucu (\d+) · Genel (\d+)\)$/, "$1 (Produktfinder $2 · Allgemein $3)"],
    [
      /^Harcanabilir jeton: (\S+) \(Ürün Bulucu (\d+) · Genel (\d+)\) \/ Aylık kota: (\d+) — detay için tıkla$/,
      "Verfügbare Tokens: $1 (Produktfinder $2 · Allgemein $3) / Monatskontingent: $4 — für Details klicken",
    ],
    [
      /^Jeton (\S+) \(Ürün Bulucu (\d+) · Genel (\d+)\) — detay için tıkla$/,
      "Tokens $1 (Produktfinder $2 · Allgemein $3) — für Details klicken",
    ],
    [
      /^Bu ay kullanılan \/ limit — Bulucu (\S+) · Araç (\S+) · Konsey (\S+) · Radar (\S+)$/,
      "Diesen Monat genutzt / Limit — Finder $1 · Tools $2 · Rat $3 · Radar $4",
    ],
    [
      /^Abonelik (.+) tarihinde sona erecek\. Bu tarihten sonra tahsilat yapılmayacak\.$/,
      "Dein Abo endet am $1. Nach diesem Datum werden keine Zahlungen mehr eingezogen.",
    ],
    [/^(.+) tarihine kadar tüm özellikler açık kalır\.$/, "Alle Funktionen bleiben bis zum $1 aktiv."],
    [/^Sıradaki tahsilat: (.+)\.$/, "Nächste Zahlung: $1."],
    [
      /^Kaydedildi — eksik: (.+)\. Ödeme bundan önce yapılamaz\.$/,
      "Gespeichert — fehlt: $1. Eine Auszahlung ist vorher nicht möglich.",
    ],
    [/^Davet kodu uygulandı · \+(\d+) kredi$/, "Einladungscode angewendet · +$1 Credits"],
  ],
  fr: [
    [/^(\d+) gün kaldı$/, "$1 jours restants"],
    [/^(\S+) kaldı$/, "$1 restants"],
    [/^kullanılan (\S+)$/, "utilisé $1"],
    [/^(\S+) paketini al$/, "Choisir l'offre $1"],
    [/^(\d+) dk önce$/, "il y a $1 min"],
    [/^(\d+) sa önce$/, "il y a $1 h"],
    [/^(\d+) gün önce$/, "il y a $1 jours"],
    [/^· (.+)'dan beri$/, "· depuis $1"],
    [/^Ürün Bulucu (\d+)$/, "Chercheur de produits $1"],
    [/^Genel (\d+)$/, "Général $1"],
    [/^(\d+) \(Ürün Bulucu (\d+) · Genel (\d+)\)$/, "$1 (Chercheur de produits $2 · Général $3)"],
    [
      /^Harcanabilir jeton: (\S+) \(Ürün Bulucu (\d+) · Genel (\d+)\) \/ Aylık kota: (\d+) — detay için tıkla$/,
      "Jetons disponibles : $1 (Chercheur de produits $2 · Général $3) / Quota mensuel : $4 — cliquez pour les détails",
    ],
    [
      /^Jeton (\S+) \(Ürün Bulucu (\d+) · Genel (\d+)\) — detay için tıkla$/,
      "Jetons $1 (Chercheur de produits $2 · Général $3) — cliquez pour les détails",
    ],
    [
      /^Bu ay kullanılan \/ limit — Bulucu (\S+) · Araç (\S+) · Konsey (\S+) · Radar (\S+)$/,
      "Utilisé ce mois / limite — Chercheur $1 · Outils $2 · Conseil $3 · Radar $4",
    ],
    [
      /^Abonelik (.+) tarihinde sona erecek\. Bu tarihten sonra tahsilat yapılmayacak\.$/,
      "Votre abonnement prendra fin le $1. Aucun prélèvement ne sera effectué après cette date.",
    ],
    [/^(.+) tarihine kadar tüm özellikler açık kalır\.$/, "Toutes les fonctionnalités restent actives jusqu'au $1."],
    [/^Sıradaki tahsilat: (.+)\.$/, "Prochain prélèvement : $1."],
    [
      /^Kaydedildi — eksik: (.+)\. Ödeme bundan önce yapılamaz\.$/,
      "Enregistré — manquant : $1. Le paiement est impossible avant cela.",
    ],
    [/^Davet kodu uygulandı · \+(\d+) kredi$/, "Code de parrainage appliqué · +$1 crédits"],
  ],
  ar: [
    [/^(\d+) gün kaldı$/, "$1 يوم متبقٍ"],
    [/^(\S+) kaldı$/, "$1 متبقٍ"],
    [/^kullanılan (\S+)$/, "مستخدم $1"],
    [/^(\S+) paketini al$/, "اختر باقة $1"],
    [/^(\d+) dk önce$/, "قبل $1 دقيقة"],
    [/^(\d+) sa önce$/, "قبل $1 ساعة"],
    [/^(\d+) gün önce$/, "قبل $1 يوم"],
    [/^· (.+)'dan beri$/, "· منذ $1"],
    [/^Ürün Bulucu (\d+)$/, "مكتشف المنتجات $1"],
    [/^Genel (\d+)$/, "العام $1"],
    [/^(\d+) \(Ürün Bulucu (\d+) · Genel (\d+)\)$/, "$1 (مكتشف المنتجات $2 · العام $3)"],
    [
      /^Harcanabilir jeton: (\S+) \(Ürün Bulucu (\d+) · Genel (\d+)\) \/ Aylık kota: (\d+) — detay için tıkla$/,
      "الرموز المتاحة: $1 (مكتشف المنتجات $2 · العام $3) / الحصة الشهرية: $4 — اضغط للتفاصيل",
    ],
    [
      /^Jeton (\S+) \(Ürün Bulucu (\d+) · Genel (\d+)\) — detay için tıkla$/,
      "الرموز $1 (مكتشف المنتجات $2 · العام $3) — اضغط للتفاصيل",
    ],
    [
      /^Bu ay kullanılan \/ limit — Bulucu (\S+) · Araç (\S+) · Konsey (\S+) · Radar (\S+)$/,
      "المستخدم هذا الشهر / الحد — الباحث $1 · الأدوات $2 · المجلس $3 · الرادار $4",
    ],
    [
      /^Abonelik (.+) tarihinde sona erecek\. Bu tarihten sonra tahsilat yapılmayacak\.$/,
      "سينتهي اشتراكك في $1. لن تُجرى أي مدفوعات بعد هذا التاريخ.",
    ],
    [/^(.+) tarihine kadar tüm özellikler açık kalır\.$/, "تبقى جميع الميزات نشطة حتى $1."],
    [/^Sıradaki tahsilat: (.+)\.$/, "الدفعة التالية: $1."],
    [
      /^Kaydedildi — eksik: (.+)\. Ödeme bundan önce yapılamaz\.$/,
      "تم الحفظ — الناقص: $1. لا يمكن الدفع قبل ذلك.",
    ],
    [/^Davet kodu uygulandı · \+(\d+) kredi$/, "تم تطبيق رمز الدعوة · +$1 رصيد"],
  ],
};

/** Kenar çubuğu kullanım satırlarının `title` ipucu eşlemesi. */
const USAGE_HINTS: Record<Lang, Record<string, string>> = {
  en: {
    "Ürün bulucu araması ve derin ürün analizi": "Product finder search and deep product analysis",
    "23 AI aracının her çalıştırması": "Each run of the 23 AI tools",
    "14 ajanlı konsey oturumu": "Council session with 14 agents",
    "Trend radar taraması": "Trend radar scan",
    "Canlı Hidrojen10 kaynak taraması (DB cache isabeti harcamaz)":
      "Live Hidrojen10 source scan (DB cache hits cost nothing)",
  },
  es: {
    "Ürün bulucu araması ve derin ürün analizi":
      "Búsqueda del buscador de productos y análisis profundo",
    "23 AI aracının her çalıştırması": "Cada ejecución de las 23 herramientas de IA",
    "14 ajanlı konsey oturumu": "Sesión del consejo con 14 agentes",
    "Trend radar taraması": "Escaneo del radar de tendencias",
    "Canlı Hidrojen10 kaynak taraması (DB cache isabeti harcamaz)":
      "Escaneo en vivo de fuentes de Hidrojen10 (los aciertos de caché de BD no gastan)",
  },
  de: {
    "Ürün bulucu araması ve derin ürün analizi": "Produktsuche im Finder und tiefe Produktanalyse",
    "23 AI aracının her çalıştırması": "Jeder Lauf der 23 KI-Tools",
    "14 ajanlı konsey oturumu": "Ratssitzung mit 14 Agenten",
    "Trend radar taraması": "Trend-Radar-Scan",
    "Canlı Hidrojen10 kaynak taraması (DB cache isabeti harcamaz)":
      "Live-Hidrojen10-Quellenscan (DB-Cache-Treffer kosten nichts)",
  },
  fr: {
    "Ürün bulucu araması ve derin ürün analizi":
      "Recherche du chercheur de produits et analyse approfondie",
    "23 AI aracının her çalıştırması": "Chaque exécution des 23 outils IA",
    "14 ajanlı konsey oturumu": "Session du conseil avec 14 agents",
    "Trend radar taraması": "Analyse du radar de tendances",
    "Canlı Hidrojen10 kaynak taraması (DB cache isabeti harcamaz)":
      "Analyse en direct des sources Hidrojen10 (les correspondances de cache DB ne coûtent rien)",
  },
  ar: {
    "Ürün bulucu araması ve derin ürün analizi": "بحث مكتشف المنتجات وتحليل المنتج العميق",
    "23 AI aracının her çalıştırması": "كل تشغيل لأدوات الذكاء الاصطناعي الـ23",
    "14 ajanlı konsey oturumu": "جلسة مجلس بـ14 وكيلًا",
    "Trend radar taraması": "مسح رادار الاتجاهات",
    "Canlı Hidrojen10 kaynak taraması (DB cache isabeti harcamaz)":
      "مسح مصادر Hidrojen10 المباشر (إصابات ذاكرة DB لا تستهلك)",
  },
};

const THIS_MONTH: Record<Lang, string> = {
  en: "this month",
  es: "este mes",
  de: "diesen Monat",
  fr: "ce mois",
  ar: "هذا الشهر",
};

const COUNTER_UNAVAILABLE: Record<Lang, string> = {
  en: "counter unavailable; your plan's monthly allowance is",
  es: "contador no disponible; el cupo mensual de tu plan es",
  de: "Zähler nicht verfügbar; das Monatskontingent deines Pakets ist",
  fr: "compteur indisponible ; le quota mensuel de votre forfait est",
  ar: "العدّاد غير متاح؛ الحصة الشهرية لخطتك هي",
};

export function translatePattern(lang: string, raw: string): string | null {
  const code = lang.slice(0, 2) as Lang;
  const rules = RULES[code];
  if (!rules) return null;
  for (const [re, out] of rules) {
    if (re.test(raw)) return raw.replace(re, out);
  }
  const hints = USAGE_HINTS[code];
  if (hints) {
    const m = raw.match(/^(.+) — bu ay (\d+)\/(\d+)$/);
    if (m) {
      const hint = hints[m[1]];
      if (hint) return `${hint} — ${THIS_MONTH[code]} ${m[2]}/${m[3]}`;
    }
    const m2 = raw.match(/^(.+) — sayaç okunamadı; aboneliğinin aylık hakkı (\d+)$/);
    if (m2) {
      const hint = hints[m2[1]];
      if (hint) return `${hint} — ${COUNTER_UNAVAILABLE[code]} ${m2[2]}`;
    }
  }
  return null;
}
