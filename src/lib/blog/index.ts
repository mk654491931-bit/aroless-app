/**
 * Blog içeriğinin tek kaynağı.
 *
 * NEDEN VERİ DOSYASI: yazılar React bileşeni değil; başlık, açıklama, bölüm
 * ve SSS alanları aynı zamanda meta etiketlerini, JSON-LD'yi ve sitemap'i
 * besliyor. Böylece bir yazı eklendiğinde üç yerde ayrı metin tutulmuyor.
 *
 * Yeni yazı eklemek için: `posts-a.ts` … `posts-d.ts` dosyalarından birine
 * `BlogPost` ekle. Sitemap ve `/blog` listesi kendiliğinden güncellenir.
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

/** Yayın sırası: en yeni önce. */
export const BLOG_POSTS: BlogPost[] = [...POSTS_A, ...POSTS_B, ...POSTS_C, ...POSTS_D].sort(
  (a, b) => b.date.localeCompare(a.date),
);

export const BLOG_POST_COUNT = BLOG_POSTS.length;

export function getPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}

/** Aynı kategoriden, kendisi dışında en fazla `limit` yazı. */
export function relatedPosts(post: BlogPost, limit = 3): BlogPost[] {
  const same = BLOG_POSTS.filter((p) => p.slug !== post.slug && p.category === post.category);
  const rest = BLOG_POSTS.filter((p) => p.slug !== post.slug && p.category !== post.category);
  return [...same, ...rest].slice(0, limit);
}

/** Türkçe tarih metni (ör. 11 Aralık 2026). */
export function formatPostDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}
