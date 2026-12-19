import { createFileRoute } from "@tanstack/react-router";
import { NicheHubView } from "@/components/growth/niche-pages";
import { getNicheHub } from "@/lib/growth/growth.functions";
import { NICHE_BASE_PATH } from "@/lib/growth/niches";
import { publicPageHead } from "@/lib/seo";

const TITLE = "Kazanan ürün analizleri — ölçülmüş talep ve kâr verileri | Aroless";
const DESCRIPTION =
  "10 nişte Google Trends ve Wikipedia verisiyle ölçülmüş 30 günlük talep değişimi, fiyat bandı ve kâr analizi. Her gün otomatik tazelenir; ücretsiz kâr hesaplayıcıyla devam edin.";

export const Route = createFileRoute("/kazanan-urun/")({
  loader: async () => getNicheHub(),
  head: ({ loaderData }) => {
    const shared = publicPageHead({ path: NICHE_BASE_PATH, title: TITLE, description: DESCRIPTION });
    const latest = loaderData?.latestDay;
    return {
      meta: [
        { title: TITLE },
        { name: "description", content: DESCRIPTION },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...shared.meta,
        ...(latest
          ? [{ property: "article:modified_time", content: latest }]
          : []),
      ],
      links: shared.links,
    };
  },
  component: NicheHubRoute,
});

function NicheHubRoute() {
  const data = Route.useLoaderData();
  return <NicheHubView data={data} />;
}
