/**
 * Blog sayfalarının meta etiketleri.
 *
 * `hreflang`: aynı yazının diğer dillerdeki sürümünü arama motoruna bildirir.
 * Yanlış eşleşme sıralamayı düşürür, bu yüzden alternatifler `translations.ts`
 * tablosundan ve yalnız GERÇEKTEN yayında olan yazılar için üretilir.
 */
import { canonicalUrl, publicPageHead, SITE_NAME } from "@/lib/seo";
import { getPosts, postAlternates, type BlogPost } from "./index";
import { LOCALE_CONFIG, type BlogLocale } from "./locales";

type MetaEntry =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string };
type LinkEntry = { rel: string; href: string; hrefLang?: string };

interface PageHead {
  meta: MetaEntry[];
  links: LinkEntry[];
}

const INDEX_COPY: Record<BlogLocale, { title: string; description: string }> = {
  tr: {
    title: "Aroless Blog — E-ticaret ürün araştırması ve kâr rehberleri",
    description:
      "Ürün bulma, trend analizi, tedarikçi doğrulama, landed cost, listing SEO ve reklam metni üzerine uygulamalı rehberler. Kaynağı görünen verilerle çalışın.",
  },
  en: {
    title: "Aroless Blog — E-commerce product research and profit guides",
    description:
      "Practical guides on product research, trend analysis, supplier checks, landed cost, listing SEO and ad hooks. Decide with evidence, not guesses.",
  },
  es: {
    title: "Blog de Aroless — Investigación de productos y rentabilidad",
    description:
      "Guías prácticas sobre investigación de producto, tendencias, proveedores, landed cost, SEO de listados y anuncios. Decide con datos, no con suposiciones.",
  },
};

/** hreflang bağlantıları: yazı + dil hub'ı + x-default. */
function alternates(path: string, slug?: string, locale: BlogLocale = "tr"): LinkEntry[] {
  const links: LinkEntry[] = [];
  const list = slug
    ? postAlternates(slug, locale)
    : (Object.keys(LOCALE_CONFIG) as BlogLocale[]).map((code) => ({
        locale: code,
        slug: "",
        href: LOCALE_CONFIG[code].prefix,
      }));

  for (const item of list) {
    const url = canonicalUrl(item.href);
    if (!url) continue;
    links.push({ rel: "alternate", href: url, hrefLang: LOCALE_CONFIG[item.locale].htmlLang });
  }
  const defaultUrl = canonicalUrl(slug && locale === "tr" ? path : "/blog");
  if (defaultUrl && links.length > 0) {
    links.push({ rel: "alternate", href: defaultUrl, hrefLang: "x-default" });
  }
  return links;
}

export function blogIndexHead(locale: BlogLocale): PageHead {
  const copy = INDEX_COPY[locale];
  const path = LOCALE_CONFIG[locale].prefix;
  const shared = publicPageHead({ path, title: copy.title, description: copy.description });
  const first = getPosts(locale)[0];
  const image = first ? canonicalUrl(first.image) : null;
  const meta: MetaEntry[] = [
    { title: copy.title },
    { name: "description", content: copy.description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: LOCALE_CONFIG[locale].ogLocale },
    { name: "twitter:card", content: "summary_large_image" },
    ...shared.meta.filter((entry) => !("property" in entry && entry.property === "og:locale")),
    ...(image ? [{ property: "og:image" as const, content: image }] : []),
  ];
  return {
    meta,
    links: [...shared.links, ...alternates(path, undefined, locale)],
  };
}

export function blogPostHead(post: BlogPost, locale: BlogLocale): PageHead {
  const path = `${LOCALE_CONFIG[locale].prefix}/${post.slug}`;
  const title = post.title;
  const shared = publicPageHead({ path, title, description: post.description });
  const url = canonicalUrl(path);
  const image = canonicalUrl(post.image);
  const meta: MetaEntry[] = [
    { title: `${title} | Aroless Blog` },
    { name: "description", content: post.description },
    { name: "keywords", content: post.keywords.join(", ") },
    { property: "og:type", content: "article" },
    { property: "og:title", content: title },
    { property: "og:description", content: post.description },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: LOCALE_CONFIG[locale].ogLocale },
    { property: "article:published_time", content: post.date },
    { property: "article:section", content: post.category },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: post.description },
    ...shared.meta.filter(
      (entry) =>
        !("property" in entry &&
          ["og:title", "og:description", "og:site_name", "og:locale"].includes(entry.property)),
    ),
    ...(url ? [{ property: "og:url" as const, content: url }] : []),
    ...(image
      ? [
          { property: "og:image" as const, content: image },
          { name: "twitter:image" as const, content: image },
        ]
      : []),
  ];
  return { meta, links: [...shared.links, ...alternates(path, post.slug, locale)] };
}
