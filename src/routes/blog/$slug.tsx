import { createFileRoute, notFound } from "@tanstack/react-router";
import { BlogArticlePage } from "@/components/blog/blog-article-page";
import { getPost, postAlternates } from "@/lib/blog";
import { LOCALE_CONFIG } from "@/lib/blog/locales";
import { blogPostHead } from "@/lib/blog/seo";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = getPost(params.slug, "tr");
    if (!post) throw notFound();
    return { post };
  },
  head: ({ params, loaderData }) => {
    const post = loaderData?.post ?? getPost(params.slug, "tr");
    if (!post) return { meta: [{ title: "Yazı bulunamadı — Aroless Blog" }] };
    return blogPostHead(post, "tr");
  },
  component: BlogPostRoute,
});

function BlogPostRoute() {
  const { post } = Route.useLoaderData();
  const alternates = Object.fromEntries(
    postAlternates(post.slug, "tr").map((item) => [item.locale, item.href]),
  ) as Partial<Record<keyof typeof LOCALE_CONFIG, string>>;
  return <BlogArticlePage post={post} locale="tr" alternates={alternates} />;
}
