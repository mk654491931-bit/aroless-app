/**
 * BÜYÜME MOTORU — hesaplayıcı takip e-postalarının içeriği (saf; ağ YOK).
 *
 * 4 adım × 3 dil (tr/en/es). Bağlantılar çağıranın verdiği `baseUrl` üzerinden
 * kurulur (sabit domain yok). Her e-postada çıkış bağlantısı zorunludur.
 */

import { normalizeLocale, type FollowupLocale } from "./followup";
import { NICHE_LEAD_CALCULATOR, nicheLeadPath } from "./niche-lead";

export type FollowupEmailArgs = {
  step: number;
  calculator: string;
  locale: string;
  inputs: Record<string, unknown>;
  result: Record<string, unknown>;
  baseUrl: string;
  /** İmzalı çıkış bağlantısı; verilmezse e-postaya çıkış bağlantısı yazılmaz (test). */
  unsubscribeUrl?: string;
};

export type FollowupEmailContent = {
  subject: string;
  html: string;
  text: string;
};

const BRAND = "#7aa2ff";
const BG = "#0b0f1a";
const CARD = "#111827";
const TEXT = "#e5e7eb";
const MUTED = "#9ca3af";

const CALC_LABEL: Record<FollowupLocale, Record<string, string>> = {
  tr: { "landed-cost": "Landed cost hesaplayıcı", profit: "Kâr hesaplayıcı", niche: "Niş analizi" },
  en: { "landed-cost": "Landed cost calculator", profit: "Profit calculator", niche: "Niche analysis" },
  es: {
    "landed-cost": "Calculadora de coste real",
    profit: "Calculadora de beneficio",
    niche: "Análisis de nicho",
  },
};

const CALC_PATH: Record<string, string> = {
  "landed-cost": "/tools/landed-cost-calculator",
  profit: "/tools/profit-calculator",
  niche: "/kazanan-urun",
};

function esc(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cleanBase(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, "") || "https://www.aroless.tech";
}

function button(href: string, label: string): string {
  return `<a href="${esc(href)}" style="display:inline-block;margin-top:18px;padding:12px 22px;border-radius:12px;background:${BRAND};color:#0b0f1a;font-weight:700;font-size:14px;text-decoration:none;">${esc(label)}</a>`;
}

function shell(opts: {
  title: string;
  preview: string;
  body: string;
  baseUrl: string;
  locale: FollowupLocale;
  unsubscribeUrl?: string;
  isNiche?: boolean;
}): string {
  const lang = opts.locale;
  const footerCalc: Record<FollowupLocale, string> = {
    tr: "Bu e-postaları hesaplayıcı sonucunuzu istediğiniz için alıyorsunuz.",
    en: "You receive these emails because you asked for your calculator result.",
    es: "Recibes estos correos porque pediste tu resultado de la calculadora.",
  };
  const footerNiche: Record<FollowupLocale, string> = {
    tr: "Bu e-postaları niş analizini takip etmek istediğiniz için alıyorsunuz.",
    en: "You receive these emails because you asked to follow the niche analysis.",
    es: "Recibes estos correos porque pediste seguir el análisis del nicho.",
  };
  const footerUnsub = opts.isNiche ? footerNiche : footerCalc;
  const unsubLabel: Record<FollowupLocale, string> = {
    tr: "E-posta listesinden çık",
    en: "Unsubscribe",
    es: "Darse de baja",
  };
  const unsub = opts.unsubscribeUrl
    ? `<br /><a href="${esc(opts.unsubscribeUrl)}" style="color:${MUTED};text-decoration:underline;">${unsubLabel[lang]}</a>`
    : "";
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" /><title>${esc(opts.title)}</title></head>
<body style="margin:0;padding:0;background:${BG};font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(opts.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:32px 16px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${CARD};border:1px solid rgba(122,162,255,0.18);border-radius:18px;overflow:hidden;">
    <tr><td style="padding:26px 28px 6px;">
      <div style="font-size:17px;font-weight:300;letter-spacing:0.3em;text-transform:uppercase;color:${TEXT};">Aroless</div>
      <div style="margin-top:5px;font-size:9px;font-weight:600;letter-spacing:0.34em;text-transform:uppercase;color:${BRAND};">E-ticaret büyüme paneli</div>
    </td></tr>
    <tr><td style="padding:14px 28px 30px;color:${TEXT};font-size:15px;line-height:1.65;">${opts.body}</td></tr>
    <tr><td style="padding:16px 28px 24px;border-top:1px solid rgba(255,255,255,0.06);color:${MUTED};font-size:11px;line-height:1.7;">
      ${footerUnsub[lang]}${unsub}<br />
      <a href="${esc(opts.baseUrl)}" style="color:${BRAND};text-decoration:none;">aroless.tech</a>
    </td></tr>
  </table>
</td></tr></table></body></html>`;
}

function summaryTable(inputs: Record<string, unknown>, result: Record<string, unknown>): string {
  const rows = (record: Record<string, unknown>) =>
    Object.entries(record)
      .slice(0, 8)
      .map(
        ([k, v]) =>
          `<tr><td style="padding:3px 10px 3px 0;color:${MUTED};">${esc(k)}</td><td style="padding:3px 0;font-weight:600;">${esc(v)}</td></tr>`,
      )
      .join("");
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:14px;border-collapse:collapse;font-size:13px;width:100%;">
    <tr><td colspan="2" style="padding:0 0 4px;font-weight:700;">Girdiler</td></tr>${rows(inputs)}
    <tr><td colspan="2" style="padding:10px 0 4px;font-weight:700;">Sonuç</td></tr>${rows(result)}
  </table>`;
}

type StepCopy = {
  subject: (label: string) => string;
  preview: string;
  heading: string;
  paragraphs: string[];
  bullets: string[];
  cta?: { path: string; label: string };
  secondCta?: { path: string; label: string };
};

function stepCopy(
  step: number,
  locale: FollowupLocale,
  calcPath: string,
  isNiche = false,
): StepCopy {
  const tr: Record<number, StepCopy> = {
    0: isNiche
      ? {
          subject: (label) => `Niş analizi kaydedildi — ${label}`,
          preview: "Bu nişin ölçülmüş verileri ve yeni ipuçları bu adrese gelecek.",
          heading: "Niş analiziniz kaydedildi",
          paragraphs: [
            "Bu nişin ölçülmüş talep analizini takibe aldık. Yeni ölçümler geldikçe sayfa kendiliğinden güncellenir; dilediğiniz zaman açıp bakabilirsiniz.",
            "Önümüzdeki günlerde bu analizi kâra çevirmek için kısa ipuçları göndereceğiz. İstemezseniz her e-postanın altındaki bağlantıyla tek tıkla çıkabilirsiniz.",
          ],
          bullets: [],
          cta: { path: calcPath, label: "Niş analizine git" },
        }
      : {
      subject: (label) => `Hesaplama sonucunuz hazır — ${label}`,
      preview: "Girdiğiniz sayılar ve sonuç özeti bu e-postada.",
      heading: "Hesaplama sonucunuz hazır",
      paragraphs: [
        "Sayılarınızı kaydettik. Aşağıda girdiğiniz değerler ve hesaplanan sonuç özeti var; dilediğiniz zaman sayfaya dönüp değerleri değiştirebilirsiniz.",
        "Önümüzdeki günlerde bu sonucu kâra çevirmek için kısa ipuçları göndereceğiz. İstemezseniz her e-postanın altındaki bağlantıyla tek tıkla çıkabilirsiniz.",
      ],
      bullets: [],
      cta: { path: calcPath, label: "Hesaplayıcıya geri dön" },
    },
    1: {
      subject: () => "Sonucunuzu kâra çeviren 3 kural",
      preview: "Kargo, komisyon ve iade payını hesaba katmadan fiyat vermeyin.",
      heading: "Sonucu kâra çeviren 3 kural",
      paragraphs: [
        "Hesapladığınız maliyet yalnız başlangıçtır. Gerçek kârı görmek için şu üç kalemi ayrı ayrı kontrol edin:",
      ],
      bullets: [
        "Landed cost: ürün + kargo + gümrük + paketleme. Yalnız ürün fiyatına bakmak marjı şişirir.",
        "Pazaryeri komisyonu ve ödeme masrafı: her kanalın oranı farklıdır; kâr hesaplayıcıda kanal seçerek karşılaştırın.",
        "İade payı: yüzde 3-5 iade varsayımı, kâr çıkmıyormuş gibi görünen ürünü gerçekte zarara çevirebilir.",
      ],
      cta: { path: "/tools/profit-calculator", label: "Kâr hesaplayıcıyı aç" },
      secondCta: { path: "/tools/landed-cost-calculator", label: "Landed cost hesapla" },
    },
    2: {
      subject: () => "Bu haftanın ölçülmüş ürün sinyalleri",
      preview: "Google Trends ve Wikipedia verisiyle ölçülmüş talep değişimleri.",
      heading: "Bu haftanın ölçülmüş ürün sinyalleri",
      paragraphs: [
        "Aroless her gün nişleri tarar ve talebi gerçek kaynaklardan ölçer. Hangi nişin talebi yükseliyor, hangisi düşüyor; artık sayfalarda açıkça yazıyor.",
        "Yeni niş analiz sayfalarında son 30 günlük ölçülmüş talep değişimini, fiyat bandını ve ölçüm kaynağını birlikte görebilirsiniz.",
      ],
      bullets: [],
      cta: { path: "/kazanan-urun", label: "Ölçülmüş niş analizlerine bak" },
    },
    3: {
      subject: () => "Ürün bulucuyu ücretsiz deneyin (2 tarama)",
      preview: "Ücretsiz hesap: 2 ürün taraması ve 3 araç çalıştırma.",
      heading: "Sıradaki adım: ürün bulucu",
      paragraphs: [
        "Ücretsiz hesap açtığınızda 2 ürün bulucu taraması ve 3 araç çalıştırma hakkınız olur. Nişinizi yazın; ürünler gerçek kaynaklardan taranır ve 14 ajanlı AI konseyinde oylanır.",
        "Sonuç boşsa panel bunu açıkça söyler, sahte bir liste üretmez.",
      ],
      bullets: [],
      cta: { path: "/auth", label: "Ücretsiz hesap aç" },
      secondCta: { path: "/pricing", label: "Paketlere göz at" },
    },
  };

  const en: Record<number, StepCopy> = {
    0: isNiche
      ? {
          subject: (label) => `Niche analysis saved — ${label}`,
          preview: "Measured data and short tips for this niche will arrive at this address.",
          heading: "Your niche analysis is saved",
          paragraphs: [
            "We are now tracking the measured demand analysis for this niche. The page updates itself as new measurements arrive; you can open it any time.",
            "Over the next days we will send short tips to turn this analysis into profit. If you do not want them, you can leave with one click in any email.",
          ],
          bullets: [],
          cta: { path: calcPath, label: "Open the niche analysis" },
        }
      : {
      subject: (label) => `Your calculation result is ready — ${label}`,
      preview: "Your inputs and the result summary are in this email.",
      heading: "Your calculation result is ready",
      paragraphs: [
        "We saved your numbers. Below are the values you entered and the calculated result; you can return to the page any time and change them.",
        "Over the next days we will send short tips to turn this result into profit. If you do not want them, you can leave with one click in any email.",
      ],
      bullets: [],
      cta: { path: calcPath, label: "Back to the calculator" },
    },
    1: {
      subject: () => "3 rules that turn your result into profit",
      preview: "Do not set a price without shipping, fees and returns.",
      heading: "3 rules that turn your result into profit",
      paragraphs: ["The cost you calculated is only the start. Check these three items one by one:"],
      bullets: [
        "Landed cost: product + shipping + duty + packaging. Looking at the product price alone inflates margin.",
        "Marketplace fee and payment cost: each channel has a different rate; compare them in the profit calculator.",
        "Returns: assuming a 3-5% return rate can turn a product that looks profitable into a loss.",
      ],
      cta: { path: "/tools/profit-calculator", label: "Open the profit calculator" },
      secondCta: { path: "/tools/landed-cost-calculator", label: "Calculate landed cost" },
    },
    2: {
      subject: () => "This week's measured product signals",
      preview: "Demand changes measured from Google Trends and Wikipedia data.",
      heading: "This week's measured product signals",
      paragraphs: [
        "Aroless scans niches every day and measures demand from real sources. Which niche is rising and which is falling is now written clearly on the pages.",
        "The new niche analysis pages show the measured 30-day demand change, price band and measurement source together.",
      ],
      bullets: [],
      cta: { path: "/kazanan-urun", label: "See measured niche analyses" },
    },
    3: {
      subject: () => "Try the product finder for free (2 scans)",
      preview: "Free account: 2 product scans and 3 tool runs.",
      heading: "Next step: the product finder",
      paragraphs: [
        "A free account gives you 2 product finder scans and 3 tool runs. Type your niche; products are scanned from real sources and voted in a 14-agent AI council.",
        "If the result is empty, the panel says so clearly and does not invent a list.",
      ],
      bullets: [],
      cta: { path: "/auth", label: "Create a free account" },
      secondCta: { path: "/pricing", label: "See plans" },
    },
  };

  const es: Record<number, StepCopy> = {
    0: isNiche
      ? {
          subject: (label) => `Análisis de nicho guardado — ${label}`,
          preview: "Los datos medidos y los consejos de este nicho llegarán a esta dirección.",
          heading: "Tu análisis de nicho está guardado",
          paragraphs: [
            "Seguimos el análisis de demanda medido de este nicho. La página se actualiza sola cuando llegan nuevas mediciones; puedes abrirla cuando quieras.",
            "En los próximos días te enviaremos consejos cortos para convertir este análisis en beneficio. Si no los quieres, puedes salir con un clic.",
          ],
          bullets: [],
          cta: { path: calcPath, label: "Abrir el análisis del nicho" },
        }
      : {
      subject: (label) => `Tu resultado está listo — ${label}`,
      preview: "Tus datos y el resumen del resultado están en este correo.",
      heading: "Tu resultado está listo",
      paragraphs: [
        "Guardamos tus números. Abajo están los valores que ingresaste y el resultado calculado; puedes volver a la página cuando quieras y cambiarlos.",
        "En los próximos días te enviaremos consejos cortos para convertir este resultado en beneficio. Si no los quieres, puedes salir con un clic.",
      ],
      bullets: [],
      cta: { path: calcPath, label: "Volver a la calculadora" },
    },
    1: {
      subject: () => "3 reglas que convierten tu resultado en beneficio",
      preview: "No fijes el precio sin envío, comisiones y devoluciones.",
      heading: "3 reglas que convierten tu resultado en beneficio",
      paragraphs: ["El coste que calculaste es solo el inicio. Revisa estos tres puntos:"],
      bullets: [
        "Coste real: producto + envío + aduana + embalaje. Mirar solo el precio del producto infla el margen.",
        "Comisión del marketplace y coste de pago: cada canal tiene una tasa distinta; compáralos en la calculadora.",
        "Devoluciones: suponer un 3-5% de devoluciones puede convertir un producto rentable en pérdida.",
      ],
      cta: { path: "/tools/profit-calculator", label: "Abrir calculadora de beneficio" },
      secondCta: { path: "/tools/landed-cost-calculator", label: "Calcular coste real" },
    },
    2: {
      subject: () => "Señales de producto medidas de esta semana",
      preview: "Cambios de demanda medidos con Google Trends y Wikipedia.",
      heading: "Señales de producto medidas de esta semana",
      paragraphs: [
        "Aroless escanea nichos cada día y mide la demanda con fuentes reales. Qué nicho sube y cuál baja ahora está escrito con claridad en las páginas.",
        "Las nuevas páginas de análisis muestran el cambio de demanda medido a 30 días, la banda de precio y la fuente de medición.",
      ],
      bullets: [],
      cta: { path: "/kazanan-urun", label: "Ver análisis de nichos medidos" },
    },
    3: {
      subject: () => "Prueba el buscador de productos gratis (2 búsquedas)",
      preview: "Cuenta gratis: 2 búsquedas de producto y 3 herramientas.",
      heading: "Siguiente paso: el buscador de productos",
      paragraphs: [
        "Una cuenta gratis te da 2 búsquedas de producto y 3 ejecuciones de herramientas. Escribe tu nicho; los productos se escanean desde fuentes reales y se votan en un consejo de IA de 14 agentes.",
        "Si el resultado está vacío, el panel lo dice con claridad y no inventa una lista.",
      ],
      bullets: [],
      cta: { path: "/auth", label: "Crear cuenta gratis" },
      secondCta: { path: "/pricing", label: "Ver planes" },
    },
  };

  const table = locale === "en" ? en : locale === "es" ? es : tr;
  return table[step] ?? table[0]!;
}

export function buildFollowupEmail(args: FollowupEmailArgs): FollowupEmailContent {
  const locale = normalizeLocale(args.locale);
  const base = cleanBase(args.baseUrl);
  const isNiche = args.calculator === NICHE_LEAD_CALCULATOR;
  const rawNicheName =
    typeof args.inputs["nicheName"] === "string" ? args.inputs["nicheName"].trim() : "";
  const nicheName = rawNicheName.slice(0, 120);
  const calcLabel = isNiche
    ? nicheName || CALC_LABEL[locale]["niche"]!
    : (CALC_LABEL[locale][args.calculator] ?? CALC_LABEL[locale]["profit"]!);
  const calcPath = isNiche
    ? nicheLeadPath(args.inputs)
    : (CALC_PATH[args.calculator] ?? CALC_PATH["profit"]!);
  const c = stepCopy(args.step, locale, calcPath, isNiche);
  const subject = c.subject(calcLabel);

  const intro = c.paragraphs.map((p) => `<p style="margin:0 0 12px;">${esc(p)}</p>`).join("");
  const bullets = c.bullets.length
    ? `<ul style="margin:0 0 12px;padding-left:18px;">${c.bullets
        .map((b) => `<li style="margin:0 0 8px;">${esc(b)}</li>`)
        .join("")}</ul>`
    : "";
  const nicheFollowLabel: Record<FollowupLocale, string> = {
    tr: "Takip edilen niş",
    en: "Tracked niche",
    es: "Nicho seguido",
  };
  const summary =
    args.step === 0
      ? isNiche
        ? `<p style="margin:0 0 12px;">${esc(nicheFollowLabel[locale])}: <strong>${esc(calcLabel)}</strong></p>`
        : summaryTable(args.inputs, args.result)
      : "";
  const ctaPath = c.cta ? c.cta.path : calcPath;
  const cta = c.cta ? button(`${base}${ctaPath}`, c.cta.label) : "";
  const secondCta = c.secondCta
    ? `<div style="margin-top:8px;"><a href="${esc(`${base}${c.secondCta.path}`)}" style="color:${BRAND};font-size:13px;text-decoration:underline;">${esc(c.secondCta.label)}</a></div>`
    : "";

  const body = `<h1 style="margin:0 0 14px;font-size:20px;line-height:1.3;color:${TEXT};">${esc(c.heading)}</h1>
${intro}${bullets}${summary}${cta}${secondCta}`;

  const html = shell({
    title: subject,
    preview: c.preview,
    body,
    baseUrl: base,
    locale,
    unsubscribeUrl: args.unsubscribeUrl,
    isNiche,
  });

  const textLines = [
    c.heading,
    "",
    ...c.paragraphs,
    ...c.bullets.map((b) => `- ${b}`),
    ...(args.step === 0
      ? isNiche
        ? ["", `${nicheFollowLabel[locale]}: ${calcLabel}`]
        : [
            "",
            "Girdiler: " + JSON.stringify(args.inputs),
            "Sonuç: " + JSON.stringify(args.result),
          ]
      : []),
    "",
    `${base}${ctaPath}`,
    ...(c.secondCta ? [`${base}${c.secondCta.path}`] : []),
    ...(args.unsubscribeUrl ? ["", args.unsubscribeUrl] : []),
  ];

  return { subject, html, text: textLines.join("\n") };
}

export function followupSubjectPrefix(): string {
  return "Aroless";
}
