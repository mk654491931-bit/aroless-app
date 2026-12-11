import { createFileRoute, notFound } from "@tanstack/react-router";
import { BlogArticlePage } from "@/components/blog/blog-article-page";
import { getPost, postAlternates } from "@/lib/blog";
import { blogPostHead } from "@/lib/blog/seo";

export const Route = createFileRoute("/en/blog/$slug")({
  loader: ({ params }) => {
    const post = getPost(params.slug, "en");
    if (!post) throw notFound();
    return { post };
  },
  head: ({ params, loaderData }) => {
    const post = loaderData?.post ?? getPost(params.slug, "en");
    if (!post) return { meta: [{ title: "Guide not found — Aroless Blog" }] };
    return blogPostHead(post, "en");
  },
  component: EnPostRoute,
});

function EnPostRoute() {
  const { post } = Route.useLoaderData();
  const alternates = Object.fromEntries(
    postAlternates(post.slug, "en").map((item) => [item.locale, item.href]),
  ) as Partial<Record<"tr" | "en" | "es", string>>;
  return <BlogArticlePage post={post} locale="en" alternates={alternates} />;
}
