import { createFileRoute, notFound } from "@tanstack/react-router";
import { NicheDetailView } from "@/components/growth/niche-pages";
import { getNichePage } from "@/lib/growth/growth.functions";
import { nicheBySlug, nichePath } from "@/lib/growth/niches";
import { publicPageHead } from "@/lib/seo";

export const Route = createFileRoute("/kazanan-urun/$slug")({
  loader: async ({ params }) => {
    const niche = nicheBySlug(params.slug);
    if (!niche) throw notFound();
    const data = await getNichePage({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ params, loaderData }) => {
    const niche = loaderData?.niche ?? nicheBySlug(params.slug);
    if (!niche) return { meta: [{ title: "Niş bulunamadı — Aroless" }] };
    const primary = loaderData?.snapshots[0] ?? null;
    const path = nichePath(niche.slug);
    const title = `${niche.name}: ölçülmüş talep ve kâr analizi | Aroless`;
    const description = primary
      ? `${niche.name} nişinde 30 günlük talep ${primary.momentumPct >= 0 ? "+" : ""}${Math.round(primary.momentumPct * 10) / 10}% (${primary.sourceLabel}, ${primary.latestDay}). Fiyat bandı, kâr marjı ve ücretsiz hesaplayıcı.`
      : `${niche.name} nişi için ölçülmüş talep, fiyat bandı ve kâr analizi. Gerçek arama verisiyle her gün tazelenir; ücretsiz kâr hesaplayıcıyla devam edin.`;
    const shared = publicPageHead({ path, title, description });
    // Gerçek arama sorguları (Search Console) meta anahtar kelimelere de girer:
    // sayfa zamanla gerçekten aranan uzun kuyruk terimlerle büyür.
    const realQueries = (loaderData?.searchQueries?.queries ?? []).map((q) => q.query);
    const keywords = Array.from(new Set([...niche.keywords, ...realQueries])).slice(0, 20);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "keywords", content: keywords.join(", ") },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
        ...shared.meta,
        ...(loaderData?.latestDay
          ? [{ property: "article:modified_time", content: loaderData.latestDay }]
          : []),
      ],
      links: shared.links,
    };
  },
  component: NicheDetailRoute,
});

function NicheDetailRoute() {
  const data = Route.useLoaderData();
  return <NicheDetailView data={data} searchQueries={data.searchQueries} />;
}
