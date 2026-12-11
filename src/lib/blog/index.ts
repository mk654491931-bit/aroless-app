/**
 * Blog içeriğinin tek kaynağı.
 *
 * NEDEN VERİ DOSYASI: yazılar React bileşeni değil; başlık, açıklama, bölüm
 * ve SSS alanları aynı zamanda meta etiketlerini, JSON-LD'yi ve sitemap'i
 * besliyor. Böylece bir yazı eklendiğinde üç yerde ayrı metin tutulmuyor.
 *
 * DİLLER: her dil kendi dosyasında yaşar (`posts-a..d` = tr, `posts-en`,
 * `posts-es`). Yazılar dile göre farklı slug kullanır; eşleşme
 * `translations.ts` içinde tutulur ve `hreflang` oradan üretilir.
 */

export const BLOG_CATEGORIES = [
  "Ürün Araştırması",
  "Maliyet & Kâr",
  "Pazaryeri",
  "Tedarik",
  "Pazarlama",
  "Büyüme",
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export interface BlogSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  category: BlogCategory;
  /** Yayın tarihi (YYYY-MM-DD). */
  date: string;
  readMinutes: number;
  /** `/public/blog` altındaki görsel yolu. */
  image: string;
  imageAlt: string;
  keywords: string[];
  intro: string[];
  sections: BlogSection[];
  takeaways: string[];
  faq: { q: string; a: string }[];
}

import { POSTS_A } from "./posts-a";
import { POSTS_B } from "./posts-b";
import { POSTS_C } from "./posts-c";
import { POSTS_D } from "./posts-d";
import { POSTS_EN } from "./posts-en";
import { POSTS_EN_2 } from "./posts-en-2";
import { POSTS_EN_3 } from "./posts-en-3";
import { POSTS_EN_4 } from "./posts-en-4";
import { POSTS_ES } from "./posts-es";
import { POSTS_ES_2 } from "./posts-es-2";
import { POSTS_ES_3 } from "./posts-es-3";
import { POSTS_ES_4 } from "./posts-es-4";
import { LOCALE_CONFIG, type BlogLocale } from "./locales";
import { translationGroup } from "./translations";
import { EXPANSIONS } from "./expansions";
import { EXPANSIONS_EN } from "./expansions-en";
import { EXPANSIONS_ES } from "./expansions-es";

const sortNewest = (posts: BlogPost[]) => [...posts].sort((a, b) => b.date.localeCompare(a.date));

/**
 * Yazıya ek bölümleri (bkz. `expansions.ts`) ekler ve okuma süresini metne
 * göre yeniden hesaplar. Böylece "10 dk okuma" etiketi içerikle uyuşur.
 */
const EXPANSIONS_BY_LOCALE: Record<BlogLocale, Record<string, BlogSection[]>> = {
  tr: EXPANSIONS,
  en: EXPANSIONS_EN,
  es: EXPANSIONS_ES,
};

function withExpansions(post: BlogPost, locale: BlogLocale): BlogPost {
  const extra = EXPANSIONS_BY_LOCALE[locale][post.slug];
  if (!extra || extra.length === 0) return post;
  const sections = [...post.sections, ...extra];
  const words = [
    ...post.intro,
    ...sections.flatMap((section) => [...section.paragraphs, ...(section.bullets ?? [])]),
    ...post.takeaways,
  ]
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  return { ...post, sections, readMinutes: Math.max(post.readMinutes, Math.round(words / 180)) };
}

/** Türkçe set: sitemap ve mevcut çağrılar için korunur. */
export const BLOG_POSTS: BlogPost[] = sortNewest(
  [...POSTS_A, ...POSTS_B, ...POSTS_C, ...POSTS_D].map((post) => withExpansions(post, "tr")),
);

export const POSTS_BY_LOCALE: Record<BlogLocale, BlogPost[]> = {
  tr: BLOG_POSTS,
  en: sortNewest(
    [...POSTS_EN, ...POSTS_EN_2, ...POSTS_EN_3, ...POSTS_EN_4].map((post) =>
      withExpansions(post, "en"),
    ),
  ),
  es: sortNewest(
    [...POSTS_ES, ...POSTS_ES_2, ...POSTS_ES_3, ...POSTS_ES_4].map((post) =>
      withExpansions(post, "es"),
    ),
  ),
};

export const BLOG_POST_COUNT = BLOG_POSTS.length;

export function getPosts(locale: BlogLocale): BlogPost[] {
  return POSTS_BY_LOCALE[locale] ?? [];
}

export function getPost(slug: string, locale: BlogLocale = "tr"): BlogPost | undefined {
  return getPosts(locale).find((post) => post.slug === slug);
}

/** Aynı kategoriden, kendisi dışında en fazla `limit` yazı. */
export function relatedPosts(post: BlogPost, locale: BlogLocale = "tr", limit = 3): BlogPost[] {
  const posts = getPosts(locale);
  const same = posts.filter((p) => p.slug !== post.slug && p.category === post.category);
  const rest = posts.filter((p) => p.slug !== post.slug && p.category !== post.category);
  return [...same, ...rest].slice(0, limit);
}

/** Aynı yazının diğer dillerdeki sürümleri (hreflang için). */
export function postAlternates(
  slug: string,
  locale: BlogLocale,
): { locale: BlogLocale; slug: string; href: string }[] {
  const group = translationGroup(slug);
  return (Object.keys(LOCALE_CONFIG) as BlogLocale[])
    .map((code) => {
      const translated = group?.[code];
      if (!translated) return null;
      // Yazı gerçekten yayında mı? Eşleşme tablosu ile içerik çelişmesin.
      const exists = getPost(translated, code);
      if (!exists && code !== locale) return null;
      return {
        locale: code,
        slug: translated,
        href: translated ? `${LOCALE_CONFIG[code].prefix}/${translated}` : LOCALE_CONFIG[code].prefix,
      };
    })
    .filter((item): item is { locale: BlogLocale; slug: string; href: string } => item !== null);
}

/** Yazıyı okuyabileceğin diller (dil değiştirici için). */
export function availableLocalesFor(slug: string): BlogLocale[] {
  return postAlternates(slug, "tr").map((item) => item.locale);
}

/** Türkçe tarih metni (ör. 11 Aralık 2026). */
export function formatPostDate(date: string, locale: BlogLocale = "tr"): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  const tag = locale === "tr" ? "tr-TR" : locale === "es" ? "es-ES" : "en-GB";
  return new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}
