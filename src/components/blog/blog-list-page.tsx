import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Clock, Globe2, Search, ShieldCheck, Sparkles } from "lucide-react";
import { BLOG_CATEGORIES, formatPostDate, getPosts, type BlogPost } from "@/lib/blog";
import {
  BLOG_UI,
  LOCALE_CONFIG,
  categoryLabel,
  localePath,
  type BlogLocale,
} from "@/lib/blog/locales";

/**
 * Blog dil değiştirici: aynı yazının diğer dildeki sürümüne gider.
 * Çeviri yoksa o dilin blog ana sayfasına gider (404 vermez).
 */
export function BlogLanguageSwitch({
  locale,
  slug,
  hrefs,
}: {
  locale: BlogLocale;
  slug?: string;
  hrefs?: Partial<Record<BlogLocale, string>>;
}) {
  const ui = BLOG_UI[locale];
  const codes = Object.keys(LOCALE_CONFIG) as BlogLocale[];
  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-card p-1"
      aria-label={ui.language}
    >
      {codes.map((code) => {
        const target = hrefs?.[code];
        const href = target ?? localePath(code, slug && !hrefs ? slug : undefined);
        const active = code === locale;
        return (
          <a
            key={code}
            href={href}
            hrefLang={LOCALE_CONFIG[code].htmlLang}
            aria-current={active ? "true" : undefined}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {LOCALE_CONFIG[code].label}
          </a>
        );
      })}
    </div>
  );
}

function PostMeta({ post, locale }: { post: BlogPost; locale: BlogLocale }) {
  const ui = BLOG_UI[locale];
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
      <span className="inline-flex items-center gap-1">
        <Clock size={12} /> {ui.readMin(post.readMinutes)}
      </span>
      <span aria-hidden="true">·</span>
      <span>{formatPostDate(post.date, locale)}</span>
    </div>
  );
}

function PostCard({
  post,
  locale,
  featured = false,
}: {
  post: BlogPost;
  locale: BlogLocale;
  featured?: boolean;
}) {
  const ui = BLOG_UI[locale];
  return (
    <a
      href={localePath(locale, post.slug)}
      className={`group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card transition hover:border-foreground/25 hover:shadow-sm ${
        featured ? "md:col-span-2 md:flex-row" : ""
      }`}
    >
      <div className={`overflow-hidden bg-muted ${featured ? "md:w-1/2" : ""}`}>
        <img
          src={post.image}
          alt={post.imageAlt}
          width={1200}
          height={648}
          loading={featured ? "eager" : "lazy"}
          className="aspect-[16/9] h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
        />
      </div>
      <div className={`flex flex-1 flex-col p-5 ${featured ? "md:p-7" : ""}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-border/70 bg-muted px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {categoryLabel(locale, post.category)}
          </span>
          <PostMeta post={post} locale={locale} />
        </div>
        <h2
          className={`mt-3 text-balance font-semibold leading-snug tracking-tight ${
            featured ? "text-xl md:text-2xl" : "text-base"
          }`}
        >
          {post.title}
        </h2>
        <p
          className={`mt-2 text-sm leading-relaxed text-muted-foreground ${
            featured ? "line-clamp-4" : "line-clamp-3"
          }`}
        >
          {post.description}
        </p>
        <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-semibold text-primary">
          {ui.readPost} <ArrowRight size={13} className="transition group-hover:translate-x-0.5" />
        </span>
      </div>
    </a>
  );
}

/**
 * Blog listesi: arama + kategori filtresi + kart ızgarası.
 * Hepsi istemcide çalışır; sayfa sunucuda da aynı içerikle çizilir.
 */
export function BlogListPage({ locale }: { locale: BlogLocale }) {
  const ui = BLOG_UI[locale];
  const posts = getPosts(locale);
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    document.documentElement.lang = LOCALE_CONFIG[locale].htmlLang;
    document.documentElement.dir = LOCALE_CONFIG[locale].dir;
  }, [locale]);

  const needle = query.trim().toLocaleLowerCase(locale);
  const filtered = useMemo(
    () =>
      posts.filter((post) => {
        const inCategory = category === "all" || post.category === category;
        const inQuery =
          needle.length === 0 ||
          `${post.title} ${post.description} ${post.keywords.join(" ")}`
            .toLocaleLowerCase(locale)
            .includes(needle);
        return inCategory && inQuery;
      }),
    [posts, category, needle, locale],
  );
  const [featured, ...rest] = filtered;
  const categories = BLOG_CATEGORIES.filter((c) => posts.some((p) => p.category === c));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14" data-no-translate>
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          <a href="/" className="transition hover:text-foreground">
            {ui.breadcrumbHome}
          </a>
          <span className="mx-1.5 text-muted-foreground/50">/</span>
          <span className="font-medium text-foreground">{ui.breadcrumbBlog}</span>
        </p>
        <BlogLanguageSwitch locale={locale} />
      </nav>

      <header className="mt-8 max-w-3xl">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground">
          <Sparkles size={12} className="text-primary" />
          {posts.length} {locale === "tr" ? "rehber" : locale === "es" ? "guías" : "guides"}
        </p>
        <h1 className="mt-4 text-balance text-3xl font-extrabold leading-[1.1] tracking-tight md:text-5xl">
          {ui.indexTitle}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground md:text-base">
          {ui.indexLead}
        </p>
        <ul className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-muted-foreground">
          <li className="inline-flex items-center gap-1.5">
            <ShieldCheck size={13} className="text-emerald-500" />
            {locale === "tr" ? "Kaynaklı yöntem" : locale === "es" ? "Método con fuentes" : "Sourced method"}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Globe2 size={13} className="text-primary" /> Türkçe · English · Español
          </li>
          <li className="inline-flex items-center gap-1.5">
            <BookOpen size={13} className="text-primary" />
            {locale === "tr" ? "Kontrol listeleriyle" : locale === "es" ? "Con listas de control" : "With checklists"}
          </li>
        </ul>
      </header>

      <div className="sticky top-0 z-20 -mx-4 mt-8 border-b border-border/60 bg-background/85 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategory("all")}
              aria-pressed={category === "all"}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                category === "all"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/70 bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {ui.all}
            </button>
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                aria-pressed={category === item}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  category === item
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/70 bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {categoryLabel(locale, item)}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 rounded-xl border border-border/70 bg-card px-3 py-2 lg:w-72">
            <Search size={14} className="shrink-0 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={ui.search}
              aria-label={ui.search}
              className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
            />
          </label>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border/70 bg-card p-10 text-center">
          <p className="text-sm font-medium">{ui.searchEmpty}</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
            className="mt-3 text-xs font-semibold text-primary hover:underline"
          >
            {ui.all}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <PostCard post={featured} locale={locale} featured />
          {rest.map((post) => (
            <PostCard key={post.slug} post={post} locale={locale} />
          ))}
        </div>
      )}

      <section className="mt-14 overflow-hidden rounded-2xl border border-border/70 bg-card">
        <div className="grid gap-6 p-6 md:grid-cols-[1.4fr_1fr] md:items-center md:p-8">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{ui.ctaTitle}</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              {ui.ctaBody}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href="/auth?mode=signup"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
              >
                {ui.ctaStart} <ArrowRight size={15} />
              </a>
              <a
                href="/tools"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 px-4 py-2 text-sm font-medium transition hover:bg-muted"
              >
                {ui.ctaTools}
              </a>
            </div>
          </div>
          <div className="rounded-xl border border-border/70 bg-muted/40 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {locale === "tr" ? "Ücretsiz araçlar" : locale === "es" ? "Herramientas gratis" : "Free tools"}
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a
                  href="/tools/landed-cost-calculator"
                  className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition hover:bg-card"
                >
                  <span>{locale === "tr" ? "Landed cost hesaplayıcı" : locale === "es" ? "Calculadora de coste real" : "Landed cost calculator"}</span>
                  <ArrowRight size={13} className="text-muted-foreground" />
                </a>
              </li>
              <li>
                <a
                  href="/tools/profit-calculator"
                  className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition hover:bg-card"
                >
                  <span>{locale === "tr" ? "Kâr hesaplayıcı" : locale === "es" ? "Calculadora de beneficio" : "Profit calculator"}</span>
                  <ArrowRight size={13} className="text-muted-foreground" />
                </a>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <p className="mt-8 text-[11px] text-muted-foreground">
        {ui.lastUpdated}: {formatPostDate(posts[0]?.date ?? "", locale)} · {ui.disclaimer}
      </p>
    </div>
  );
}
