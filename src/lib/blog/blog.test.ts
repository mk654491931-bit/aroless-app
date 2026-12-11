// Blog içerik sözleşmesi: slug tekilliği, dil eşleşmesi, hreflang ve sitemap.
//
// NEDEN TEST: blog yazıları veri dosyası olduğu için yazım hataları derlemede
// yakalanmaz. Kırık bir slug 404, yanlış eşleşme ise arama motoruna yanlış
// hreflang sinyali demektir.
import { describe, expect, it } from "vitest";
import {
  BLOG_POSTS,
  formatPostDate,
  getPost,
  getPosts,
  postAlternates,
  relatedPosts,
} from "./index";
import { BLOG_LOCALES, LOCALE_CONFIG, localePath } from "./locales";

describe("blog içeriği", () => {
  it("her dilde yazı vardır ve slug'lar o dil içinde tekil", () => {
    for (const locale of BLOG_LOCALES) {
      const posts = getPosts(locale);
      expect(posts.length).toBeGreaterThan(0);
      const slugs = new Set(posts.map((p) => p.slug));
      expect(slugs.size).toBe(posts.length);
    }
  });

  it("her yazı bir görsele, en az 3 bölüme ve çıkarım listesine sahiptir", () => {
    for (const locale of BLOG_LOCALES) {
      for (const post of getPosts(locale)) {
        expect(post.image.startsWith("/blog/")).toBe(true);
        expect(post.sections.length).toBeGreaterThanOrEqual(3);
        expect(post.takeaways.length).toBeGreaterThan(0);
        expect(post.description.length).toBeGreaterThan(40);
        expect(post.readMinutes).toBeGreaterThanOrEqual(5);
      }
    }
  });

  it("Türkçe slug ile arama yalnız Türkçe sette bulunur", () => {
    expect(getPost("kazanan-urun-nasil-bulunur", "tr")).toBeDefined();
    expect(getPost("kazanan-urun-nasil-bulunur", "en")).toBeUndefined();
  });

  it("hreflang alternatifleri yalnız yayında olan dilleri döner", () => {
    const alternates = postAlternates("kazanan-urun-nasil-bulunur", "tr");
    const locales = alternates.map((a) => a.locale);
    expect(locales).toContain("tr");
    expect(locales).toContain("en");
    expect(locales).toContain("es");
    for (const alt of alternates) {
      expect(getPost(alt.slug, alt.locale)).toBeDefined();
      expect(alt.href.startsWith(LOCALE_CONFIG[alt.locale].prefix)).toBe(true);
    }
  });

  it("yalnız Türkçe yayınlanan yazı tek alternatif döner", () => {
    const alternates = postAlternates("fiyatlandirma-buy-box", "tr");
    expect(alternates.map((a) => a.locale)).toEqual(["tr"]);
  });

  it("ilgili yazılar kendini listelemez", () => {
    const post = BLOG_POSTS[0]!;
    expect(relatedPosts(post, "tr").some((p) => p.slug === post.slug)).toBe(false);
  });

  it("dile göre yol üretir", () => {
    expect(localePath("tr")).toBe("/blog");
    expect(localePath("en", "x")).toBe("/en/blog/x");
    expect(localePath("es")).toBe("/es/blog");
  });

  it("tarihi dile göre biçimlendirir", () => {
    expect(formatPostDate("2026-12-10", "tr")).toContain("2026");
    expect(formatPostDate("2026-12-10", "en")).toContain("2026");
    expect(formatPostDate("bozuk", "tr")).toBe("bozuk");
  });
});
