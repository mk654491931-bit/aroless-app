import { createFileRoute } from "@tanstack/react-router";
import { BlogListPage } from "@/components/blog/blog-list-page";
import { blogIndexHead } from "@/lib/blog/seo";

export const Route = createFileRoute("/blog/")({
  head: () => blogIndexHead("tr"),
  component: () => <BlogListPage locale="tr" />,
});
