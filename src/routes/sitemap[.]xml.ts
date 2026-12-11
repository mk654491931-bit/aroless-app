import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { siteBaseUrl } from "@/lib/site-url";
import { LEGAL_DOCS } from "@/lib/legal-content";
import { BLOG_POSTS } from "@/lib/blog";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
  /** ISO tarih (YYYY-MM-DD). Yalnız içeriği tarihli sayfalarda yazılır. */
  lastmod?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const base = siteBaseUrl(request);

        const entries: SitemapEntry[] = [
          // Halka açık, SSR'lı sayfalar. Pro-gated / auth gerektiren
          // route'lar sitemap'e girmez (crawler için değersiz).
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/pricing", changefreq: "monthly", priority: "0.9" },
          { path: "/tools", changefreq: "monthly", priority: "0.8" },
          { path: "/affiliate", changefreq: "monthly", priority: "0.6" },
          { path: "/blog", changefreq: "weekly", priority: "0.8" },
          // Blog yazıları: uzun kuyruk aramalardan gelen organik trafiğin ana
          // kaynağı. Tarih bilgisi `lastmod` olarak yazılır ki crawler yeni
          // içeriği eskisinden ayırabilsin.
          ...BLOG_POSTS.map((post) => ({
            path: `/blog/${post.slug}`,
            changefreq: "monthly" as const,
            priority: "0.7",
            lastmod: post.date,
          })),
          { path: "/legal", changefreq: "yearly", priority: "0.3" },
          ...LEGAL_DOCS.map((d) => ({
            path: `/legal/${d.slug}`,
            changefreq: "yearly" as const,
            priority: "0.3",
          })),
        ];

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${base}${e.path}</loc>`,
            e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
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
