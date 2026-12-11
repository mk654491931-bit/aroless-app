import { createFileRoute } from "@tanstack/react-router";
import { BlogListPage } from "@/components/blog/blog-list-page";
import { blogIndexHead } from "@/lib/blog/seo";

export const Route = createFileRoute("/es/blog/")({
  head: () => blogIndexHead("es"),
  component: () => <BlogListPage locale="es" />,
});
