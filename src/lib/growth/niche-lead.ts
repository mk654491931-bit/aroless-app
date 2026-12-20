/**
 * BÜYÜME MOTORU — niş sayfası e-posta kayıtları (saf; ağ/DB YOK).
 *
 * Niş sayfası formu e-postayı `calculator_leads` tablosuna `calculator = 'niche'`
 * değeriyle yazar. Kayıt, hesaplayıcı kayıtlarıyla aynı 4 adımlı takip serisine
 * girer (0, 2, 5, 8. gün). Hangi nişin takip edildiği `inputs` içinde saklanır:
 *   { niche: "<slug>", nicheName: "<görünen ad>" }
 */

export const NICHE_LEAD_CALCULATOR = "niche" as const;
export const NICHE_LEAD_LOCALE = "tr" as const;

/** Yalnız küçük harf, rakam ve tire; en fazla 80 karakter. */
const SLUG_RE = /^[a-z0-9-]{1,80}$/;

export function safeNicheSlug(value: unknown): string | null {
  const slug = String(value ?? "").trim();
  return SLUG_RE.test(slug) ? slug : null;
}

/** Tabloya yazılacak `inputs` gövdesi. Serbest metin sınırlı tutulur. */
export function nicheLeadInputs(niche: { slug: string; name: string }): {
  niche: string;
  nicheName: string;
} {
  const slug = safeNicheSlug(niche.slug);
  const name = String(niche.name ?? "")
    .trim()
    .slice(0, 120);
  return { niche: slug ?? "", nicheName: name };
}

/** Kayıttan niş sayfası yolu. Geçersiz slug'da güvenli hub adresine düşer. */
export function nicheLeadPath(inputs: Record<string, unknown>): string {
  const slug = safeNicheSlug(inputs["niche"]);
  return slug ? `/kazanan-urun/${slug}` : "/kazanan-urun";
}
