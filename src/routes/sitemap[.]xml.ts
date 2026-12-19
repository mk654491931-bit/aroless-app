import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { siteBaseUrl } from "@/lib/site-url";
import { LEGAL_DOCS } from "@/lib/legal-content";
import { getPosts, postAlternates } from "@/lib/blog";
import { LOCALE_CONFIG, type BlogLocale } from "@/lib/blog/locales";
import { GROWTH_NICHES, NICHE_BASE_PATH, nichePath } from "@/lib/growth/niches";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
  /** ISO tarih (YYYY-MM-DD). Yalnız içeriği tarihli sayfalarda yazılır. */
  lastmod?: string;
  /** Aynı içeriğin diğer dillerdeki adresleri (hreflang). */
  alternates?: { hrefLang: string; path: string }[];
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const base = siteBaseUrl(request);
        const locales = Object.keys(LOCALE_CONFIG) as BlogLocale[];

        const legalEntries: SitemapEntry[] = LEGAL_DOCS.map((d) => ({
          path: `/legal/${d.slug}`,
          changefreq: "yearly" as const,
          priority: "0.3",
        }));

        // Blog: her dil ayrı URL, ama aynı içerik grubu `hreflang` ile bağlanır.
        const blogEntries: SitemapEntry[] = locales.flatMap((locale) => {
          const prefix = LOCALE_CONFIG[locale].prefix;
          const hub: SitemapEntry = {
            path: prefix,
            changefreq: "weekly",
            priority: "0.8",
            alternates: locales.map((code) => ({
              hrefLang: LOCALE_CONFIG[code].htmlLang,
              path: LOCALE_CONFIG[code].prefix,
            })),
          };
          const posts: SitemapEntry[] = getPosts(locale).map((post) => ({
            path: `${prefix}/${post.slug}`,
            changefreq: "monthly" as const,
            priority: "0.7",
            lastmod: post.date,
            alternates: postAlternates(post.slug, locale).map((item) => ({
              hrefLang: LOCALE_CONFIG[item.locale].htmlLang,
              path: item.href,
            })),
          }));
          return [hub, ...posts];
        });

        const entries: SitemapEntry[] = [
          // Halka açık, SSR'lı sayfalar. Pro-gated / auth gerektiren
          // route'lar sitemap'e girmez (crawler için değersiz).
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/pricing", changefreq: "monthly", priority: "0.9" },
          { path: "/tools", changefreq: "monthly", priority: "0.8" },
          {
            path: "/tools/landed-cost-calculator",
            changefreq: "monthly",
            priority: "0.8",
          },
          { path: "/tools/profit-calculator", changefreq: "monthly", priority: "0.8" },
          { path: "/affiliate", changefreq: "monthly", priority: "0.8" },
          // Büyüme motoru: ölçülmüş veriden üretilen niş analiz sayfaları.
          { path: NICHE_BASE_PATH, changefreq: "daily", priority: "0.8" },
          ...GROWTH_NICHES.map((niche) => ({
            path: nichePath(niche.slug),
            changefreq: "daily" as const,
            priority: "0.7",
          })),
          ...blogEntries,
          { path: "/legal", changefreq: "yearly", priority: "0.3" },
          ...legalEntries,
        ];

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${base}${e.path}</loc>`,
            e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            ...(e.alternates ?? []).map(
              (alt) =>
                `    <xhtml:link rel="alternate" hreflang="${alt.hrefLang}" href="${base}${alt.path}"/>`,
            ),
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
