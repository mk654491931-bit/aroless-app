import { useEffect, useState } from "react";
import { ArrowRight, Clock, Search, Sparkles } from "lucide-react";
import {
  BLOG_CATEGORIES,
  formatPostDate,
  getPosts,
  type BlogPost,
} from "@/lib/blog";
import {
  BLOG_UI,
  LOCALE_CONFIG,
  categoryLabel,
  localePath,
  type BlogLocale,
} from "@/lib/blog/locales";

/**
 * Blog dil değiştirici: aynı yazının diğer dildeki sürümüne gider.
 * Tarayıcı geçmişini boşa harcamamak için düz bağlantı kullanır.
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
    <div className="flex flex-wrap items-center gap-1.5" aria-label={ui.language}>
      {codes.map((code) => {
        const target = hrefs?.[code];
        // NEDEN: yazının o dilde çevirisi yoksa aynı slug diğer dile
        // yazılıyordu ve 404 çıkıyordu. Çeviri yoksa o dilin blog ana
        // sayfasına gidilir.
        const href = target ?? localePath(code, slug && !hrefs ? slug : undefined);
        const active = code === locale;
        return (
          <a
            key={code}
            href={href}
            hrefLang={LOCALE_CONFIG[code].htmlLang}
            aria-current={active ? "true" : undefined}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
              active
                ? "border-white/25 bg-white/10 text-foreground"
                : "border-white/10 text-muted-foreground hover:text-foreground"
            }`}
          >
            {LOCALE_CONFIG[code].label}
          </a>
        );
      })}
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
      className={`group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:border-white/25 hover:bg-white/[0.06] ${
        featured ? "md:col-span-2 md:flex-row" : ""
      }`}
    >
      <div className={featured ? "md:w-1/2" : ""}>
        <img
          src={post.image}
          alt={post.imageAlt}
          width={1200}
          height={648}
          loading={featured ? "eager" : "lazy"}
          className="aspect-[16/9] w-full object-cover transition group-hover:scale-[1.02]"
        />
      </div>
      <div className={`flex flex-1 flex-col p-4 ${featured ? "md:p-6" : ""}`}>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-medium">
            {categoryLabel(locale, post.category)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock size={11} /> {ui.readMin(post.readMinutes)}
          </span>
        </div>
        <h2
          className={`mt-2 text-balance font-semibold leading-snug ${
            featured ? "text-xl md:text-2xl" : "text-base"
          }`}
        >
          {post.title}
        </h2>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {post.description}
        </p>
        <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-medium text-[var(--brand,var(--primary))]">
          {ui.readPost} <ArrowRight size={13} />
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
    // Dil sayfası açıldığında `<html lang>` o dile çekilir (SEO + ekran okuyucu).
    document.documentElement.lang = LOCALE_CONFIG[locale].htmlLang;
    document.documentElement.dir = LOCALE_CONFIG[locale].dir;
  }, [locale]);

  const needle = query.trim().toLocaleLowerCase(locale);
  const filtered = posts.filter((post) => {
    const inCategory = category === "all" || post.category === category;
    const inQuery =
      needle.length === 0 ||
      `${post.title} ${post.description} ${post.keywords.join(" ")}`
        .toLocaleLowerCase(locale)
        .includes(needle);
    return inCategory && inQuery;
  });
  const [featured, ...rest] = filtered;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6" data-no-translate>
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          <a href="/" className="hover:text-foreground">
            {ui.breadcrumbHome}
          </a>{" "}
          / <span className="text-foreground">{ui.breadcrumbBlog}</span>
        </p>
        <BlogLanguageSwitch locale={locale} />
      </nav>

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-muted-foreground">
          <Sparkles size={12} /> {posts.length} {locale === "tr" ? "rehber" : locale === "es" ? "guías" : "guides"}
        </p>
        <h1 className="mt-4 text-balance text-3xl font-extrabold md:text-5xl">{ui.indexTitle}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
          {ui.indexLead}
        </p>
      </header>

      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              category === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground"
            }`}
          >
            {ui.all}
          </button>
          {BLOG_CATEGORIES.filter((c) => posts.some((p) => p.category === c)).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                category === item
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground"
              }`}
            >
              {categoryLabel(locale, item)}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 md:w-64">
          <Search size={13} className="text-muted-foreground" />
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

      {filtered.length === 0 ? (
        <p className="mt-10 text-sm text-muted-foreground">{ui.searchEmpty}</p>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <PostCard post={featured} locale={locale} featured />
          {rest.map((post) => (
            <PostCard key={post.slug} post={post} locale={locale} />
          ))}
        </div>
      )}

      <section className="mt-12 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="text-lg font-semibold">{ui.ctaTitle}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{ui.ctaBody}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href="/auth?mode=signup"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            {ui.ctaStart} <ArrowRight size={15} />
          </a>
          <a
            href="/tools"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-sm font-medium"
          >
            {ui.ctaTools}
          </a>
        </div>
      </section>

      <p className="mt-8 text-[11px] text-muted-foreground">
        {ui.lastUpdated}: {formatPostDate(posts[0]?.date ?? "", locale)} · {ui.disclaimer}
      </p>
    </div>
  );
}
