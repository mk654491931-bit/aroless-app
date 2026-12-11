import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Clock, HelpCircle } from "lucide-react";
import { BLOG_POSTS, formatPostDate, getPost, relatedPosts } from "@/lib/blog";
import { canonicalUrl, publicPageHead } from "@/lib/seo";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = getPost(params.slug);
    if (!post) throw notFound();
    return { post };
  },
  head: ({ params, loaderData }) => {
    const post = loaderData?.post ?? getPost(params.slug);
    if (!post) {
      return { meta: [{ title: "Yazı bulunamadı — Aroless Blog" }] };
    }
    const shared = publicPageHead({
      path: `/blog/${post.slug}`,
      title: `${post.title} | Aroless Blog`,
      description: post.description,
    });
    const url = canonicalUrl(`/blog/${post.slug}`);
    const image = canonicalUrl(post.image);
    const meta = [
      { title: `${post.title} | Aroless Blog` },
      { name: "description", content: post.description },
      { name: "keywords", content: post.keywords.join(", ") },
      { property: "og:type", content: "article" },
      { property: "article:published_time", content: post.date },
      { property: "article:section", content: post.category },
      ...(url ? [{ property: "article:url", content: url }] : []),
      ...shared.meta,
      ...(image ? [{ property: "og:image", content: image }] : []),
    ];
    return { meta, links: shared.links };
  },
  component: BlogPostPage,
});

function BlogPostPage() {
  const { post } = Route.useLoaderData();
  const related = relatedPosts(post);
  const path = `/blog/${post.slug}`;
  const url = canonicalUrl(path);

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    inLanguage: "tr-TR",
    articleSection: post.category,
    keywords: post.keywords.join(", "),
    image: canonicalUrl(post.image) ?? post.image,
    author: { "@type": "Organization", name: "Aroless" },
    publisher: { "@type": "Organization", name: "Aroless" },
    mainEntityOfPage: url ?? undefined,
  };

  const faqLd =
    post.faq.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: post.faq.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }
      : null;

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana sayfa", item: canonicalUrl("/") ?? "/" },
      { "@type": "ListItem", position: 2, name: "Blog", item: canonicalUrl("/blog") ?? "/blog" },
      { "@type": "ListItem", position: 3, name: post.title, item: url ?? path },
    ],
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 md:px-6" data-no-translate>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <nav aria-label="Site yolu" className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">
          Ana sayfa
        </Link>
        <span>/</span>
        <Link to="/blog" className="hover:text-foreground">
          Blog
        </Link>
        <span>/</span>
        <span className="text-foreground">{post.category}</span>
      </nav>

      <header className="mt-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand,var(--primary))]">
          {post.category}
        </p>
        <h1 className="mt-2 text-balance text-3xl font-extrabold leading-tight md:text-4xl">
          {post.title}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{formatPostDate(post.date)}</span>
          <span className="inline-flex items-center gap-1">
            <Clock size={12} /> {post.readMinutes} dk okuma
          </span>
          <span>Aroless içerik ekibi</span>
        </div>
      </header>

      <img
        src={post.image}
        alt={post.imageAlt}
        width={1200}
        height={648}
        className="mt-6 aspect-[16/9] w-full rounded-2xl border border-white/10 object-cover"
      />

      <div className="mt-8 space-y-4 text-[15px] leading-relaxed text-foreground/85">
        {post.intro.map((paragraph) => (
          <p key={paragraph.slice(0, 40)}>{paragraph}</p>
        ))}
      </div>

      <div className="mt-8 space-y-8">
        {post.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-xl font-bold tracking-tight md:text-2xl">{section.heading}</h2>
            <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-foreground/85">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>
            {section.bullets && section.bullets.length > 0 && (
              <ul className="mt-3 space-y-2">
                {section.bullets.map((bullet) => (
                  <li key={bullet.slice(0, 40)} className="flex items-start gap-2 text-[15px] leading-relaxed text-foreground/85">
                    <Check size={15} className="mt-1 shrink-0 text-emerald-400" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <section className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="text-base font-semibold">Özet: yazının ana çıkarımları</h2>
        <ul className="mt-3 space-y-2">
          {post.takeaways.map((item) => (
            <li key={item.slice(0, 40)} className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
              <Check size={14} className="mt-1 shrink-0 text-[var(--brand,var(--primary))]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {post.faq.length > 0 && (
        <section className="mt-10" id="sss">
          <h2 className="flex items-center gap-2 text-xl font-bold md:text-2xl">
            <HelpCircle size={18} /> Sık sorulan sorular
          </h2>
          <div className="mt-4 space-y-2">
            {post.faq.map((item) => (
              <details key={item.q} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <summary className="cursor-pointer text-sm font-semibold">{item.q}</summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10 rounded-2xl border border-[var(--brand,var(--primary))]/30 bg-[var(--brand,var(--primary))]/10 p-5">
        <h2 className="text-lg font-semibold">Bu rehberdeki adımları bugün uygulayın</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Aroless; ürün bulucu, kâr hesabı, rakip analizi ve listing araçlarını tek panelde toplar.
          Ücretsiz planla başlayın, kararlarınızı tahminle değil ölçümle verin.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to="/auth"
            search={{ mode: "signup" }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Ücretsiz başla <ArrowRight size={15} />
          </Link>
          <Link
            to="/tools"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-sm font-medium"
          >
            Araçları gör
          </Link>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-semibold">İlgili yazılar</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.slug}
                to="/blog/$slug"
                params={{ slug: item.slug }}
                className="group overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] transition hover:border-white/25"
              >
                <img
                  src={item.image}
                  alt={item.imageAlt}
                  width={1200}
                  height={648}
                  loading="lazy"
                  className="aspect-[16/9] w-full object-cover"
                />
                <p className="p-3 text-xs font-medium leading-snug group-hover:text-foreground">
                  {item.title}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Link
        to="/blog"
        className="mt-10 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--brand,var(--primary))]"
      >
        <ArrowLeft size={14} /> Tüm yazılar
      </Link>

      <p className="mt-6 text-[11px] text-muted-foreground">
        {BLOG_POSTS.length} rehberden biri · İçerik bilgilendirme amaçlıdır; yatırım veya hukuk
        tavsiyesi değildir.
      </p>
    </article>
  );
}
