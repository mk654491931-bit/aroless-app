import { createFileRoute, notFound } from "@tanstack/react-router";
import { BlogArticlePage } from "@/components/blog/blog-article-page";
import { getPost, postAlternates } from "@/lib/blog";
import { blogPostHead } from "@/lib/blog/seo";

export const Route = createFileRoute("/es/blog/$slug")({
  loader: ({ params }) => {
    const post = getPost(params.slug, "es");
    if (!post) throw notFound();
    return { post };
  },
  head: ({ params, loaderData }) => {
    const post = loaderData?.post ?? getPost(params.slug, "es");
    if (!post) return { meta: [{ title: "Guía no encontrada — Aroless Blog" }] };
    return blogPostHead(post, "es");
  },
  component: EsPostRoute,
});

function EsPostRoute() {
  const { post } = Route.useLoaderData();
  const alternates = Object.fromEntries(
    postAlternates(post.slug, "es").map((item) => [item.locale, item.href]),
  ) as Partial<Record<"tr" | "en" | "es", string>>;
  return <BlogArticlePage post={post} locale="es" alternates={alternates} />;
}
