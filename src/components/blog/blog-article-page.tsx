import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUp, Check, Clock, HelpCircle, Link2, Share2 } from "lucide-react";
import { formatPostDate, getPosts, relatedPosts, type BlogPost } from "@/lib/blog";
import {
  BLOG_UI,
  LOCALE_CONFIG,
  categoryLabel,
  localePath,
  type BlogLocale,
} from "@/lib/blog/locales";
import { BlogLanguageSwitch } from "@/components/blog/blog-list-page";
import { canonicalUrl } from "@/lib/seo";

/**
 * Ücretsiz hesaplayıcı bağlantıları: yazının doğal devamıdır ve kayıt
 * gerektirmez. Etiketler yazının dilinde yazılır.
 */
const CALCULATOR_LINKS: Record<BlogLocale, { landed: string; profit: string }> = {
  tr: { landed: "Landed cost hesapla", profit: "Kâr hesapla" },
  en: { landed: "Calculate landed cost", profit: "Calculate profit" },
  es: { landed: "Calcular coste real", profit: "Calcular beneficio" },
};

const slugifyHeading = (text: string, index: number) =>
  `${text
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" })[c] ?? c)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}-${index}`;

/** Okuma ilerlemesi çubuğu: makalenin ne kadarının okunduğunu gösterir. */
function ReadingProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(height > 0 ? Math.min(100, Math.max(0, (window.scrollY / height) * 100)) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return (
    <div
      className="fixed left-0 top-0 z-50 h-0.5 bg-[var(--brand,var(--primary))] transition-[width] duration-150"
      style={{ width: `${progress}%` }}
      aria-hidden="true"
    />
  );
}

/** Paylaş düğmeleri. Kopyalama, pano izni yoksa sessizce başarısız olur. */
function ShareRow({ post, locale }: { post: BlogPost; locale: BlogLocale }) {
  const ui = BLOG_UI[locale];
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? "" : window.location.href;
  const shareText = encodeURIComponent(post.title);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* pano izni yok */
    }
  };

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2 text-xs">
      <span className="inline-flex items-center gap-1 text-muted-foreground">
        <Share2 size={13} /> {ui.share}
      </span>
      <a
        href={`https://x.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noreferrer noopener"
        className="rounded-full border border-white/10 px-2.5 py-1 hover:bg-white/5"
      >
        X
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noreferrer noopener"
        className="rounded-full border border-white/10 px-2.5 py-1 hover:bg-white/5"
      >
        LinkedIn
      </a>
      <a
        href={`https://wa.me/?text=${shareText}%20${encodeURIComponent(url)}`}
        target="_blank"
        rel="noreferrer noopener"
        className="rounded-full border border-white/10 px-2.5 py-1 hover:bg-white/5"
      >
        WhatsApp
      </a>
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 hover:bg-white/5"
      >
        <Link2 size={12} /> {copied ? ui.copied : ui.copyLink}
      </button>
    </div>
  );
}

export function BlogArticlePage({
  post,
  locale,
  alternates,
}: {
  post: BlogPost;
  locale: BlogLocale;
  alternates?: Partial<Record<BlogLocale, string>>;
}) {
  const ui = BLOG_UI[locale];
  const related = relatedPosts(post, locale);
  // Liste yeni→eski sıralı: "önceki" daha yeni, "sonraki" daha eski yazıdır.
  const posts = getPosts(locale);
  const position = posts.findIndex((item) => item.slug === post.slug);
  const newer = position > 0 ? posts[position - 1] : undefined;
  const older = position >= 0 && position < posts.length - 1 ? posts[position + 1] : undefined;
  const path = localePath(locale, post.slug);
  // Sabit domain yazılmaz (README kuralı): origin yalnız canonicalUrl()'den gelir.
  const url = canonicalUrl(path) ?? path;
  const homeUrl = canonicalUrl("/") ?? "/";
  const blogUrl = canonicalUrl(LOCALE_CONFIG[locale].prefix) ?? LOCALE_CONFIG[locale].prefix;

  useEffect(() => {
    document.documentElement.lang = LOCALE_CONFIG[locale].htmlLang;
    document.documentElement.dir = LOCALE_CONFIG[locale].dir;
  }, [locale]);

  const headings = useMemo(
    () => post.sections.map((section, index) => ({ id: slugifyHeading(section.heading, index), text: section.heading })),
    [post.sections],
  );

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    inLanguage: LOCALE_CONFIG[locale].htmlLang,
    articleSection: post.category,
    keywords: post.keywords.join(", "),
    image: post.image,
    author: { "@type": "Organization", name: "Aroless" },
    publisher: { "@type": "Organization", name: "Aroless" },
    mainEntityOfPage: url,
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
      { "@type": "ListItem", position: 1, name: ui.breadcrumbHome, item: homeUrl },
      { "@type": "ListItem", position: 2, name: ui.breadcrumbBlog, item: blogUrl },
      { "@type": "ListItem", position: 3, name: post.title, item: url },
    ],
  };

  return (
    <>
      <ReadingProgress />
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

        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"
        >
          <p className="flex flex-wrap items-center gap-1">
            <a href="/" className="hover:text-foreground">
              {ui.breadcrumbHome}
            </a>
            <span>/</span>
            <a href={LOCALE_CONFIG[locale].prefix} className="hover:text-foreground">
              {ui.breadcrumbBlog}
            </a>
            <span>/</span>
            <span className="text-foreground">{categoryLabel(locale, post.category)}</span>
          </p>
          <BlogLanguageSwitch locale={locale} slug={post.slug} hrefs={alternates} />
        </nav>

        <header className="mt-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand,var(--primary))]">
            {categoryLabel(locale, post.category)}
          </p>
          <h1 className="mt-2 text-balance text-3xl font-extrabold leading-tight md:text-4xl">
            {post.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>{formatPostDate(post.date, locale)}</span>
            <span className="inline-flex items-center gap-1">
              <Clock size={12} /> {ui.readMin(post.readMinutes)}
            </span>
            <span>{ui.author}</span>
          </div>
          <ShareRow post={post} locale={locale} />
        </header>

        <img
          src={post.image}
          alt={post.imageAlt}
          width={1200}
          height={648}
          className="mt-6 aspect-[16/9] w-full rounded-2xl border border-white/10 object-cover"
        />

        <nav
          aria-label={ui.toc}
          className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {ui.toc}
          </p>
          <ol className="mt-2 space-y-1.5 text-sm">
            {headings.map((heading, index) => (
              <li key={heading.id} className="flex gap-2">
                <span className="text-muted-foreground/60">{index + 1}.</span>
                <a href={`#${heading.id}`} className="text-muted-foreground hover:text-foreground">
                  {heading.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-8 space-y-4 text-[15px] leading-relaxed text-foreground/85">
          {post.intro.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>{paragraph}</p>
          ))}
        </div>

        <div className="mt-8 space-y-8">
          {post.sections.map((section, index) => (
            <section key={section.heading} id={headings[index]!.id} className="scroll-mt-20">
              <h2 className="text-xl font-bold tracking-tight md:text-2xl">{section.heading}</h2>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-foreground/85">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                ))}
              </div>
              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {section.bullets.map((bullet) => (
                    <li
                      key={bullet.slice(0, 40)}
                      className="flex items-start gap-2 text-[15px] leading-relaxed text-foreground/85"
                    >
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
          <h2 className="text-base font-semibold">{ui.takeaways}</h2>
          <ul className="mt-3 space-y-2">
            {post.takeaways.map((item) => (
              <li
                key={item.slice(0, 40)}
                className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"
              >
                <Check size={14} className="mt-1 shrink-0 text-[var(--brand,var(--primary))]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {post.faq.length > 0 && (
          <section className="mt-10" id="faq">
            <h2 className="flex items-center gap-2 text-xl font-bold md:text-2xl">
              <HelpCircle size={18} /> {ui.faq}
            </h2>
            <div className="mt-4 space-y-2">
              {post.faq.map((item) => (
                <details
                  key={item.q}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                >
                  <summary className="cursor-pointer text-sm font-semibold">{item.q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        <section className="mt-10 rounded-2xl border border-[var(--brand,var(--primary))]/30 bg-[var(--brand,var(--primary))]/10 p-5">
          <h2 className="text-lg font-semibold">{ui.ctaTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{ui.ctaBody}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href="/auth?mode=signup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              {ui.ctaStart} <ArrowRight size={15} />
            </a>
            <a
              href="/tools/landed-cost-calculator"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-sm font-medium"
            >
              {CALCULATOR_LINKS[locale].landed}
            </a>
            <a
              href="/tools/profit-calculator"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-sm font-medium"
            >
              {CALCULATOR_LINKS[locale].profit}
            </a>
          </div>
        </section>

        {(newer || older) && (
          <nav className="mt-10 grid gap-3 sm:grid-cols-2">
            {newer ? (
              <a
                href={localePath(locale, newer.slug)}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/25"
              >
                <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  ← {ui.prev}
                </span>
                <p className="mt-1 text-sm font-medium leading-snug">{newer.title}</p>
              </a>
            ) : (
              <span />
            )}
            {older && (
              <a
                href={localePath(locale, older.slug)}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-right transition hover:border-white/25"
              >
                <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {ui.next} →
                </span>
                <p className="mt-1 text-sm font-medium leading-snug">{older.title}</p>
              </a>
            )}
          </nav>
        )}

        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="text-lg font-semibold">{ui.related}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {related.map((item) => (
                <a
                  key={item.slug}
                  href={localePath(locale, item.slug)}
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
                </a>
              ))}
            </div>
          </section>
        )}

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
          <a
            href={LOCALE_CONFIG[locale].prefix}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--brand,var(--primary))]"
          >
            <ArrowLeft size={14} /> {ui.allPosts}
          </a>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowUp size={13} /> {ui.backToTop}
          </button>
        </div>

        <p className="mt-6 text-[11px] text-muted-foreground">{ui.disclaimer}</p>
      </article>
    </>
  );
}
