import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Clock, Sparkles } from "lucide-react";
import { BLOG_CATEGORIES, BLOG_POSTS, formatPostDate, type BlogPost } from "@/lib/blog";
import { publicPageHead } from "@/lib/seo";

const TITLE = "Aroless Blog — E-ticaret ürün araştırması ve kâr rehberleri";
const DESCRIPTION =
  "Ürün bulma, trend analizi, tedarikçi doğrulama, landed cost, listing SEO ve reklam metni üzerine 20 uygulamalı rehber. Kaynağı görünen verilerle çalışın.";

export const Route = createFileRoute("/blog/")({
  head: () => {
    const shared = publicPageHead({ path: "/blog", title: TITLE, description: DESCRIPTION });
    return {
      meta: [
        { title: TITLE },
        { name: "description", content: DESCRIPTION },
        { property: "og:type", content: "website" },
        { property: "og:image", content: "https://aroless.tech/og-image.jpg" },
        { name: "twitter:card", content: "summary_large_image" },
        ...shared.meta,
      ],
      links: shared.links,
    };
  },
  component: BlogIndexPage,
});

function PostCard({ post, featured = false }: { post: BlogPost; featured?: boolean }) {
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: post.slug }}
      className={`group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:border-white/25 hover:bg-white/[0.06] ${
        featured ? "md:col-span-2 md:flex-row" : ""
      }`}
    >
      <div className={featured ? "md:w-1/2" : ""}>
        <img
          src={post.image}
          alt={post.imageAlt}
          width={1392}
          height={752}
          loading={featured ? "eager" : "lazy"}
          className="aspect-[16/9] w-full object-cover transition group-hover:scale-[1.02]"
        />
      </div>
      <div className={`flex flex-1 flex-col p-4 ${featured ? "md:p-6" : ""}`}>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-medium">
            {post.category}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock size={11} /> {post.readMinutes} dk okuma
          </span>
        </div>
        <h2
          className={`mt-2 text-balance font-semibold leading-snug ${featured ? "text-xl md:text-2xl" : "text-base"}`}
        >
          {post.title}
        </h2>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {post.description}
        </p>
        <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-medium text-[var(--brand,var(--primary))]">
          Yazıyı oku <ArrowRight size={13} />
        </span>
      </div>
    </Link>
  );
}

function BlogIndexPage() {
  const [category, setCategory] = useState<string>("Tümü");
  const posts = category === "Tümü" ? BLOG_POSTS : BLOG_POSTS.filter((p) => p.category === category);
  const [featured, ...rest] = posts;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6" data-no-translate>
      <nav aria-label="Site yolu" className="text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">
          Ana sayfa
        </Link>{" "}
        / <span className="text-foreground">Blog</span>
      </nav>

      <header className="mt-6 max-w-3xl">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-muted-foreground">
          <Sparkles size={12} /> {BLOG_POSTS.length} rehber · her hafta güncel
        </p>
        <h1 className="mt-4 text-balance text-3xl font-extrabold md:text-5xl">
          E-ticarette <span className="text-gradient">kanıta dayalı</span> kararlar
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
          Ürün bulmadan pastane maliyetine, listing yazımından 90 günlük büyüme planına kadar
          sahada kullandığımız yöntemleri yazıyoruz. Her rehber sayılarla ve kontrol listeleriyle
          biter; tahmin yerine ölçüm öneririz.
        </p>
      </header>

      <div className="mt-6 flex flex-wrap gap-2">
        {["Tümü", ...BLOG_CATEGORIES].map((item) => (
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
            {item}
          </button>
        ))}
      </div>

      {posts.length === 0 ? (
        <p className="mt-10 text-sm text-muted-foreground">Bu kategoride henüz yazı yok.</p>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <PostCard post={featured} featured />
          {rest.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      )}

      <section className="mt-12 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="text-lg font-semibold">Okumakla kalmayın, ölçün</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Bu rehberlerdeki yöntemlerin tamamı Aroless içinde araç olarak çalışır: ürün bulucu, kâr
          hesabı, rakip analizi ve listing optimizasyonu. Ücretsiz planla başlayın, ilk karar
          turunuzu kendi verinizle verin.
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
            to="/pricing"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-sm font-medium"
          >
            Fiyatları gör
          </Link>
        </div>
      </section>

      <p className="mt-8 text-[11px] text-muted-foreground">
        Son güncelleme: {formatPostDate(BLOG_POSTS[0]?.date ?? "")} · İçerikler bilgilendirme
        amaçlıdır, yatırım veya hukuk tavsiyesi değildir.
      </p>
    </div>
  );
}
