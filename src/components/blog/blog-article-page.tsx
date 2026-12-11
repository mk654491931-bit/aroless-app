import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Clock,
  HelpCircle,
  Link2,
  Share2,
  ShieldCheck,
  User,
} from "lucide-react";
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

/** "3. Başlık" → "Başlık": içindekiler listesinde numara iki kez yazılmasın. */
const stripLeadingNumber = (text: string) => text.replace(/^\s*\d+[.)]\s*/, "");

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
      className="fixed left-0 top-0 z-50 h-0.5 bg-primary transition-[width] duration-150"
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

  const linkClass =
    "rounded-full border border-border/70 bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition hover:border-foreground/25 hover:text-foreground";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
        <Share2 size={12} /> {ui.share}
      </span>
      <a href={`https://x.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer noopener" className={linkClass}>
        X
      </a>
      <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer noopener" className={linkClass}>
        LinkedIn
      </a>
      <a href={`https://wa.me/?text=${shareText}%20${encodeURIComponent(url)}`} target="_blank" rel="noreferrer noopener" className={linkClass}>
        WhatsApp
      </a>
      <button type="button" onClick={copy} className={`${linkClass} inline-flex items-center gap-1`}>
        <Link2 size={11} /> {copied ? ui.copied : ui.copyLink}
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
    () =>
      post.sections.map((section, index) => ({
        id: slugifyHeading(section.heading, index),
        text: stripLeadingNumber(section.heading),
      })),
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
      <article className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12" data-no-translate>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
        {faqLd && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
        )}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <a href="/" className="transition hover:text-foreground">
              {ui.breadcrumbHome}
            </a>
            <span className="text-muted-foreground/50">/</span>
            <a href={LOCALE_CONFIG[locale].prefix} className="transition hover:text-foreground">
              {ui.breadcrumbBlog}
            </a>
            <span className="text-muted-foreground/50">/</span>
            <span className="font-medium text-foreground">{categoryLabel(locale, post.category)}</span>
          </p>
          <BlogLanguageSwitch locale={locale} slug={post.slug} hrefs={alternates} />
        </nav>

        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-12">
          <div className="min-w-0">
            <header>
              <p className="inline-flex items-center rounded-full border border-border/70 bg-card px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {categoryLabel(locale, post.category)}
              </p>
              <h1 className="mt-4 text-balance text-3xl font-extrabold leading-[1.12] tracking-tight md:text-[2.6rem]">
                {post.title}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">{post.description}</p>

              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-border/60 py-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-primary/10 text-primary">
                    <User size={12} />
                  </span>
                  {ui.author}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} /> {ui.readMin(post.readMinutes)}
                </span>
                <span>{formatPostDate(post.date, locale)}</span>
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck size={12} /> {locale === "tr" ? "Kaynaklı yöntem" : locale === "es" ? "Método con fuentes" : "Sourced method"}
                </span>
              </div>

              <div className="mt-4">
                <ShareRow post={post} locale={locale} />
              </div>
            </header>

            <figure className="mt-6 overflow-hidden rounded-2xl border border-border/70 bg-muted">
              <img
                src={post.image}
                alt={post.imageAlt}
                width={1200}
                height={648}
                className="aspect-[16/9] w-full object-cover"
              />
            </figure>

            <div className="mt-8 space-y-4 text-[15px] leading-[1.75] text-foreground/85">
              {post.intro.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-10 space-y-10">
              {post.sections.map((section, index) => (
                <section key={section.heading} id={headings[index]!.id} className="scroll-mt-24">
                  <h2 className="text-xl font-bold tracking-tight md:text-2xl">{section.heading}</h2>
                  <div className="mt-3 space-y-3 text-[15px] leading-[1.75] text-foreground/85">
                    {section.paragraphs.map((paragraph) => (
                      <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                    ))}
                  </div>
                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="mt-4 space-y-2 rounded-xl border border-border/60 bg-muted/30 p-4">
                      {section.bullets.map((bullet) => (
                        <li key={bullet.slice(0, 40)} className="flex items-start gap-2 text-sm leading-relaxed text-foreground/85">
                          <Check size={15} className="mt-0.5 shrink-0 text-emerald-500" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            <section className="mt-12 rounded-2xl border border-primary/25 bg-primary/[0.06] p-5">
              <h2 className="text-base font-semibold tracking-tight">{ui.takeaways}</h2>
              <ul className="mt-3 space-y-2">
                {post.takeaways.map((item) => (
                  <li key={item.slice(0, 40)} className="flex items-start gap-2 text-sm leading-relaxed text-foreground/80">
                    <Check size={14} className="mt-0.5 shrink-0 text-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {post.faq.length > 0 && (
              <section className="mt-10" id="faq">
                <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight md:text-2xl">
                  <HelpCircle size={18} className="text-primary" /> {ui.faq}
                </h2>
                <div className="mt-4 space-y-2">
                  {post.faq.map((item) => (
                    <details key={item.q} className="group rounded-xl border border-border/70 bg-card p-4">
                      <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold">
                        {item.q}
                        <span className="text-muted-foreground transition group-open:rotate-45">+</span>
                      </summary>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            <section className="mt-12 overflow-hidden rounded-2xl border border-border/70 bg-card">
              <div className="border-b border-border/60 bg-muted/40 px-5 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {locale === "tr" ? "Ücretsiz araçlar" : locale === "es" ? "Herramientas gratis" : "Free tools"}
                </p>
              </div>
              <div className="p-5">
                <h2 className="text-lg font-semibold tracking-tight">{ui.ctaTitle}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{ui.ctaBody}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href="/tools/landed-cost-calculator"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 px-4 py-2 text-sm font-medium transition hover:bg-muted"
                  >
                    {CALCULATOR_LINKS[locale].landed}
                  </a>
                  <a
                    href="/tools/profit-calculator"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 px-4 py-2 text-sm font-medium transition hover:bg-muted"
                  >
                    {CALCULATOR_LINKS[locale].profit}
                  </a>
                  <a
                    href="/auth?mode=signup"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                  >
                    {ui.ctaStart} <ArrowRight size={15} />
                  </a>
                </div>
              </div>
            </section>

            {(newer || older) && (
              <nav className="mt-10 grid gap-3 sm:grid-cols-2">
                {newer ? (
                  <a href={localePath(locale, newer.slug)} className="rounded-xl border border-border/70 bg-card p-4 transition hover:border-foreground/25">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      ← {ui.prev}
                    </span>
                    <p className="mt-1.5 text-sm font-medium leading-snug">{newer.title}</p>
                  </a>
                ) : (
                  <span />
                )}
                {older && (
                  <a href={localePath(locale, older.slug)} className="rounded-xl border border-border/70 bg-card p-4 text-right transition hover:border-foreground/25">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      {ui.next} →
                    </span>
                    <p className="mt-1.5 text-sm font-medium leading-snug">{older.title}</p>
                  </a>
                )}
              </nav>
            )}

            {related.length > 0 && (
              <section className="mt-12">
                <h2 className="text-lg font-semibold tracking-tight">{ui.related}</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {related.map((item) => (
                    <a
                      key={item.slug}
                      href={localePath(locale, item.slug)}
                      className="group overflow-hidden rounded-xl border border-border/70 bg-card transition hover:border-foreground/25"
                    >
                      <img
                        src={item.image}
                        alt={item.imageAlt}
                        width={1200}
                        height={648}
                        loading="lazy"
                        className="aspect-[16/9] w-full object-cover"
                      />
                      <p className="p-3 text-xs font-medium leading-snug">{item.title}</p>
                    </a>
                  ))}
                </div>
              </section>
            )}

            <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
              <a href={LOCALE_CONFIG[locale].prefix} className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                <ArrowLeft size={14} /> {ui.allPosts}
              </a>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 px-3 py-1.5 text-xs text-muted-foreground transition hover:text-foreground"
              >
                <ArrowUp size={13} /> {ui.backToTop}
              </button>
            </div>

            <div className="mt-8 rounded-xl border border-border/60 bg-muted/30 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {locale === "tr" ? "Yayın bilgisi" : locale === "es" ? "Información editorial" : "Editorial note"}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                {locale === "tr"
                  ? `Bu rehber Aroless içerik ekibi tarafından hazırlandı. Yöntem: kaynaklı veriler, kontrol listeleri ve örnek hesaplar. Son güncelleme: ${formatPostDate(post.date, locale)}.`
                  : locale === "es"
                    ? `Esta guía la preparó el equipo de contenido de Aroless. Método: datos con fuentes, listas de control y ejemplos. Última actualización: ${formatPostDate(post.date, locale)}.`
                    : `This guide was prepared by the Aroless content team. Method: sourced data, checklists and worked examples. Last updated: ${formatPostDate(post.date, locale)}.`}
              </p>
            </div>

            <p className="mt-4 text-[11px] text-muted-foreground">{ui.disclaimer}</p>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-4">
              <nav aria-label={ui.toc} className="rounded-2xl border border-border/70 bg-card p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {ui.toc}
                </p>
                <ol className="mt-3 space-y-1.5 text-[13px]">
                  {headings.map((heading, index) => (
                    <li key={heading.id} className="flex gap-2">
                      <span className="w-4 shrink-0 text-right text-muted-foreground/60">{index + 1}</span>
                      <a href={`#${heading.id}`} className="leading-snug text-muted-foreground transition hover:text-foreground">
                        {heading.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
              <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
                <p className="text-xs font-semibold">{locale === "tr" ? "Hesabı hemen yap" : locale === "es" ? "Haz la cuenta ahora" : "Run the numbers"}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {locale === "tr"
                    ? "Kayıt gerekmez. Sonuç ekranında istersen e-posta bırakırsın."
                    : locale === "es"
                      ? "Sin registro. Puedes dejar tu correo en el resultado."
                      : "No sign-up. Leave an email on the result if you want."}
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  <a href="/tools/landed-cost-calculator" className="rounded-lg bg-primary px-3 py-2 text-center text-xs font-semibold text-primary-foreground">
                    {CALCULATOR_LINKS[locale].landed}
                  </a>
                  <a href="/tools/profit-calculator" className="rounded-lg border border-border/70 px-3 py-2 text-center text-xs font-medium">
                    {CALCULATOR_LINKS[locale].profit}
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </article>
    </>
  );
}
