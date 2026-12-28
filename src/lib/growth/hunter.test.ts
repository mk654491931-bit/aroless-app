/**
 * MÜŞTERİ AVCISI — saf mantık testleri.
 *
 * Kilitlenen sözleşme: herkese açık kaynaklar adaya çevrilir; niyet puanı
 * ürün arayan paylaşımı yükseltir, kendini tanıtanı eler; eski paylaşım aday
 * olmaz; iletişim adresi sayfadan yalnız rol adıysa alınır; kişiye özel mesaj
 * dürüsttür (ücretsiz katman sınırı yazılı) ve e-posta ise çıkış bağlantısı
 * taşır; günlük özet HTML'i kullanıcı metnini kaçırır.
 */
import { describe, expect, it } from "vitest";
import {
  HUNTER_AUTO_EMAIL_MIN_SCORE,
  HUNTER_DAILY_TARGET,
  HUNTER_OPTOUT_KEY,
  HUNTER_STATE_KEY,
  buildHunterRequests,
  buildProspect,
  composeFollowup,
  composeOutreach,
  detectLanguage,
  extractBusinessEmails,
  extractEmailFromText,
  extractExternalLinks,
  hashEmail,
  hunterDailyEmailLimit,
  hunterDailyMax,
  hunterDailyTarget,
  hunterFromEmail,
  hunterOutreachEnabled,
  hunterRecipient,
  isFollowupDue,
  SIGNUP_DAILY_TARGET,
  parseBluesky,
  parseEtsyForumSearch,
  parseGumroadDiscover,
  parseHackerNews,
  parseHunterLastRun,
  parseHunterPayload,
  parseHunterState,
  parseOptOutHashes,
  parseRedditListing,
  parseShopifyForumSearch,
  parseWebSearch,
  parseWixForumSearch,
  parseWooForumFeed,
  parseYouTubeSearch,
  scoreProspect,
  selectNewProspects,
  trimHunterState,
  type Prospect,
  type RawProspect,
} from "./hunter";
import { buildHunterDigestEmail, buildMailtoUrl, buildProspectEmail } from "./hunter-email";
import { isPrivateIp, isPublicHttpUrl } from "./hunter.server";

const NOW = Date.parse("2026-12-25T12:00:00Z");
const FRESH = "2026-12-25T08:00:00.000Z";

const REDDIT_JSON = {
  data: {
    children: [
      {
        data: {
          id: "abc123",
          subreddit_name_prefixed: "r/dropshipping",
          title: "What product should I sell? Dropshipping store help",
          selftext: "I want to find a winning product. Any recommendations?",
          author: "seller_joe",
          permalink: "/r/dropshipping/comments/abc123/what_product/",
          created_utc: 1798100000,
          num_comments: 5,
        },
      },
      {
        data: {
          id: "sticky",
          title: "Weekly thread",
          stickied: true,
          author: "mod",
          permalink: "/r/dropshipping/comments/sticky/x/",
        },
      },
      {
        data: {
          id: "bot",
          title: "What to sell?",
          author: "AutoModerator",
          permalink: "/r/dropshipping/comments/bot/x/",
        },
      },
      {
        data: {
          id: "removed",
          title: "Ne satsam?",
          author: "someone",
          selftext: "[removed]",
          permalink: "/r/x/comments/removed/y/",
        },
      },
    ],
  },
};

const HN_JSON = {
  hits: [
    {
      objectID: "41123456",
      title: "Ask HN: What to sell online in 2027?",
      story_text: "<p>I am starting a store and need product research tips.</p>",
      author: "hn_seller",
      created_at: "2026-12-25T07:30:00.000Z",
      num_comments: 4,
    },
    {
      objectID: "41999999",
      title: null,
      author: "x",
    },
  ],
};

const BSKY_JSON = {
  posts: [
    {
      uri: "at://did:plc:abc/app.bsky.feed.post/3kxyz",
      author: { handle: "seller.bsky.social" },
      record: {
        text: "What should I sell? Looking for winning product ideas for my Shopify store.",
        createdAt: FRESH,
      },
      likeCount: 2,
      replyCount: 1,
    },
    {
      uri: "at://did:plc:abc/app.bsky.feed.post/reply1",
      author: { handle: "seller.bsky.social" },
      record: { text: "a reply", createdAt: FRESH, reply: { parent: { uri: "x" } } },
      likeCount: 0,
      replyCount: 0,
    },
    {
      uri: "at://did:plc:abc/app.bsky.feed.post/bot1",
      author: { handle: "feed.bot" },
      record: { text: "What to sell?", createdAt: FRESH },
    },
  ],
};

function raw(overrides: Partial<RawProspect> = {}): RawProspect {
  return {
    id: "reddit:t1",
    source: "reddit",
    url: "https://www.reddit.com/r/dropshipping/comments/t1/x/",
    author: "seller",
    community: "r/dropshipping",
    title: "What product should I sell?",
    text: "I have a small dropshipping store and need help finding a winning product. What does product research say?",
    createdAt: FRESH,
    engagement: 5,
    ...overrides,
  };
}

describe("keşif istekleri ve kaynak ayrıştırma", () => {
  it("aktif kaynakları tekrarlamadan kurar; düşük değerli sosyal kaynaklar kapalıdır", () => {
    const reqs = buildHunterRequests();
    const sources = new Set(reqs.map((r) => r.source));
    expect(sources).toEqual(
      new Set(["web", "youtube", "etsyforum", "shopifyforum", "wixforum", "wooforum"]),
    );
    for (const off of ["bluesky", "mastodon", "hackernews", "gumroad", "reddit"]) {
      expect(reqs.some((r) => r.source === (off as never))).toBe(false);
    }
    // Etsy Forumu ana sayfası yalnız ilk turda; Shopify/Wix aramaları son 7 gün.
    expect(
      reqs.filter((r) => r.source === "etsyforum").some((r) => r.url === "https://community.etsy.com/"),
    ).toBe(true);
    expect(buildHunterRequests(1).some((r) => r.key === "etsyforum:r0:home")).toBe(false);
    const allRounds = [0, 1, 2, 3].flatMap((round) => buildHunterRequests(round));
    const shopify = reqs.filter((r) => r.source === "shopifyforum");
    // Tur başına yalnız bir dilim sorulur (429 önlemi); tüm turlar hepsini kapsar.
    expect(shopify.length).toBeGreaterThanOrEqual(2);
    expect(allRounds.filter((r) => r.source === "shopifyforum").length).toBeGreaterThanOrEqual(8);
    expect(shopify.every((r) => r.url.includes("after%3A") && r.url.includes("order%3Alatest"))).toBe(
      true,
    );
    expect(shopify.every((r) => r.url.includes("page=1"))).toBe(true);
    const wix = reqs.filter((r) => r.source === "wixforum");
    expect(wix.length).toBeGreaterThanOrEqual(2);
    expect(allRounds.filter((r) => r.source === "wixforum").length).toBeGreaterThanOrEqual(8);
    expect(wix.every((r) => r.url.startsWith("https://forum.wixstudio.com/search.json"))).toBe(true);
    expect(wix.every((r) => r.url.includes("after%3A") && r.url.includes("order%3Alatest"))).toBe(
      true,
    );
    const woo = reqs.filter((r) => r.source === "wooforum");
    expect(woo).toHaveLength(1);
    expect(woo[0]!.url).toContain("wordpress.org/support/plugin/woocommerce/feed/");
    expect(woo[0]!.format).toBe("html");
    // Web araması ve YouTube istekleri HTML döndürür ve turlar arasında değişir.
    expect(reqs.filter((r) => r.source === "web").every((r) => r.format === "html")).toBe(true);
    expect(reqs.some((r) => r.source === "web" && r.url.includes("search.seznam.cz"))).toBe(
      true,
    );
    expect(
      reqs.some((r) => r.source === "youtube" && r.url.includes("youtube.com/results")),
    ).toBe(true);
    expect(buildHunterRequests(1).some((r) => r.source === "web" && r.url.includes("from=10"))).toBe(
      true,
    );
    expect(reqs.some((r) => r.source === "reddit" as never)).toBe(false);
    expect(new Set(reqs.map((r) => r.key)).size).toBe(reqs.length);
    for (const r of reqs) expect(r.url.startsWith("https://")).toBe(true);

    const next = buildHunterRequests(1);
    expect(new Set(next.map((r) => r.key)).size).toBe(next.length);
    expect(next.some((r) => r.source === "shopifyforum" && r.url.includes("page=2"))).toBe(true);
    expect(next.some((r) => r.source === "wixforum" && r.url.includes("page=2"))).toBe(true);
    expect(next.some((r) => r.source === "wooforum" && r.url.includes("paged=2"))).toBe(true);
    expect(new Set([...reqs, ...next].map((r) => r.key)).size).toBe(reqs.length + next.length);
  });

  it("Reddit: yapışkan, bot ve silinmiş paylaşımları atlar", () => {
    const items = parseRedditListing(REDDIT_JSON);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "reddit:abc123",
      source: "reddit",
      community: "r/dropshipping",
      author: "seller_joe",
      url: "https://www.reddit.com/r/dropshipping/comments/abc123/what_product/",
      engagement: 5,
    });
    expect(items[0]!.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("Hacker News: HTML temizlenir, başlıksız kayıt atlanır", () => {
    const items = parseHackerNews(HN_JSON);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "hn:41123456",
      community: "Hacker News",
      title: "Ask HN: What to sell online in 2027?",
      url: "https://news.ycombinator.com/item?id=41123456",
    });
    expect(items[0]!.text).toContain("I am starting a store");
    expect(items[0]!.text).not.toContain("<p>");
  });

  it("Bluesky: yalnız kök paylaşımlar; bot hesabı atlanır", () => {
    const items = parseBluesky(BSKY_JSON);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "bluesky:at://did:plc:abc/app.bsky.feed.post/3kxyz",
      author: "seller.bsky.social",
      url: "https://bsky.app/profile/seller.bsky.social/post/3kxyz",
      engagement: 3,
    });
  });

  it("bozuk JSON çökmez, boş liste döner", () => {
    expect(parseHunterPayload("reddit", null)).toEqual([]);
    expect(parseHunterPayload("hackernews", { hits: "x" })).toEqual([]);
    expect(parseHunterPayload("bluesky", {})).toEqual([]);
    expect(parseHunterPayload("web", {})).toEqual([]);
    expect(parseHunterPayload("youtube", "")).toEqual([]);
    expect(parseHunterPayload("gumroad", null)).toEqual([]);
    expect(parseHunterPayload("etsyforum", null)).toEqual([]);
    expect(parseHunterPayload("shopifyforum", "x")).toEqual([]);
  });

  it("web araması: yalnız mağaza/iletişim sayfaları; platform sayfaları ve tekrar atlanır", () => {
    const html = `
      <a href="https://shopone.myshopify.com/pages/contact">Contact – Shop One</a>
      <a href="https://shopone.myshopify.com/pages/about">About Shop One</a>
      <a href="https://payhip.com/JesDavidson/contact">Contact – Jes</a>
      <a href="https://payhip.com/features/sell-digital-downloads">Payhip features</a>
      <a href="https://help.shopify.com/en/manual/x">Shopify Help</a>
      <a href="https://www.etsy.com/shop/Someone">Etsy shop</a>
    `;
    const items = parseWebSearch(html, NOW);
    expect(items.map((i) => i.url)).toEqual([
      "https://shopone.myshopify.com/pages/contact",
      "https://payhip.com/JesDavidson/contact",
    ]);
    expect(items[0]).toMatchObject({ source: "web", author: "shopone.myshopify.com" });
    expect(items[0]!.text).toContain("https://shopone.myshopify.com/pages/contact");
  });

  it("YouTube: video başlığı, kanal ve yayın yaşı adaya çevrilir", () => {
    const data = {
      contents: {
        items: [
          {
            videoRenderer: {
              videoId: "abc123XYZ00",
              title: { runs: [{ text: "Why I closed my Etsy shop" }] },
              ownerText: { runs: [{ text: "Milly" }] },
              publishedTimeText: { simpleText: "2 days ago" },
              detailedMetadataSnippets: [
                { snippetText: { runs: [{ text: "Lessons from my small shop" }] } },
              ],
            },
          },
          { videoRenderer: { videoId: "", title: { simpleText: "" } } },
        ],
      },
    };
    const html = `<script>var ytInitialData = ${JSON.stringify(data)};</script>`;
    const items = parseYouTubeSearch(html, NOW);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "youtube:abc123XYZ00",
      source: "youtube",
      author: "Milly",
      url: "https://www.youtube.com/watch?v=abc123XYZ00",
    });
    expect(items[0]!.text).toContain("Lessons from my small shop");
    expect(Date.parse(items[0]!.createdAt)).toBe(NOW - 2 * 86_400_000);
  });

  it("Gumroad: ürün adı ve satıcı adı alınır; sınav cevabı/kurs ürünü atlanır", () => {
    const html = `
      <a href="https://patternco.gumroad.com/l/dress">Dress Sewing Pattern PDF</a>
      <a href="https://patternco.gumroad.com/l/dress">Dress Sewing Pattern PDF</a>
      <a href="https://examco.gumroad.com/l/answers">Google UX Certificate Answers</a>
      <a href="https://artist.gumroad.com/l/prints">Watercolor Art Prints</a>
    `;
    const items = parseGumroadDiscover(html, NOW);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      source: "gumroad",
      author: "patternco",
      title: "Dress Sewing Pattern PDF",
      url: "https://patternco.gumroad.com/l/dress",
    });
    expect(items[0]!.text).toContain("Gumroad");
  });

  it("Shopify Forumu: konu başlığı + ilk gönderi özeti adaya dönüşür; konu linki kurulur", () => {
    const json = {
      topics: [
        {
          id: 900,
          title: "New store, zero sales — what do I fix first?",
          slug: "new-store-zero-sales",
          created_at: "2026-12-24T09:00:00.000Z",
          reply_count: 3,
        },
        { id: 901, title: "", slug: "bos" },
      ],
      posts: [
        {
          topic_id: 900,
          username: "seller1",
          blurb: "Opened my Shopify store last week but no orders yet.",
          created_at: "2026-12-24T09:00:00.000Z",
          post_number: 1,
        },
      ],
    };
    const items = parseShopifyForumSearch(json);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "shopifyforum:900",
      source: "shopifyforum",
      url: "https://community.shopify.com/t/new-store-zero-sales/900",
      community: "Shopify Community",
      author: "seller1",
      engagement: 3,
    });
    expect(items[0]!.text).toContain("no orders yet");
    expect(items[0]!.createdAt).toMatch(/^2026-12-24/);
  });

  it("Wix Forumu: Discourse konusu Wix adresiyle adaya çevrilir", () => {
    const items = parseWixForumSearch({
      topics: [
        {
          id: 81192,
          title: "My Wix store has no sales — what should I fix?",
          slug: "wix-store-no-sales",
          created_at: "2026-12-24T09:00:00.000Z",
          reply_count: 4,
        },
        { id: 0, title: "bozuk" },
      ],
      posts: [
        {
          topic_id: 81192,
          username: "wixseller",
          blurb: "I sell handmade jewelry on my Wix store. No sales yet. What should I fix first?",
          created_at: "2026-12-24T09:00:00.000Z",
          post_number: 1,
        },
      ],
    });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "wixforum:81192",
      source: "wixforum",
      url: "https://forum.wixstudio.com/t/wix-store-no-sales/81192",
      community: "Wix Studio Forum",
      author: "wixseller",
      engagement: 4,
    });
    expect(items[0]!.text).toContain("handmade jewelry");
    expect(items[0]!.createdAt).toMatch(/^2026-12-24/);
  });

  it("WooCommerce Forumu: RSS akışı ham adaya çevrilir; bozuk akış boş döner", () => {
    const xml = `<rss><channel>
      <item>
        <title>[WooCommerce] No sales on my WooCommerce store — what to sell?</title>
        <link>https://wordpress.org/support/topic/no-sales-woo/</link>
        <pubDate>Fri, 25 Dec 2026 09:00:00 +0000</pubDate>
        <dc:creator><![CDATA[wooseller]]></dc:creator>
        <description><![CDATA[<p>My WooCommerce store has no sales. What product should I sell?</p>]]></description>
      </item>
      <item><title></title><link></link></item>
    </channel></rss>`;
    const items = parseWooForumFeed(xml, NOW);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "wooforum:https://wordpress.org/support/topic/no-sales-woo/",
      source: "wooforum",
      url: "https://wordpress.org/support/topic/no-sales-woo/",
      community: "WooCommerce Forum",
      author: "wooseller",
      title: "No sales on my WooCommerce store — what to sell?",
    });
    expect(items[0]!.text).toContain("What product should I sell?");
    expect(items[0]!.createdAt).toMatch(/^2026-12-25/);
    expect(parseWooForumFeed("bozuk", NOW)).toEqual([]);
    expect(parseHunterPayload("wixforum", {}).length).toBe(0);
    expect(parseHunterPayload("wooforum", "").length).toBe(0);
  });

  it("Etsy Forumu: satıcı konusu alınır; duyuru, giriş bağlantısı ve tekrar atlanır", () => {
    const html = `
      <a href="/forum/shop-critiques-304/topic/how-can-i-get-a-1st-sale-123456/">How can I get a 1st sale</a>
      <a href="/forum/shop-critiques-304/topic/how-can-i-get-a-1st-sale-123456/">How can I get a 1st sale</a>
      <a href="/forum/announcements-1/topic/holiday-schedule-999/">Holiday schedule</a>
      <a href="/accounts/login/?next=/forum/">Sign in</a>
    `;
    const items = parseEtsyForumSearch(html, NOW);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      source: "etsyforum",
      community: "Etsy Community",
      title: "How can I get a 1st sale",
      url: "https://community.etsy.com/forum/shop-critiques-304/topic/how-can-i-get-a-1st-sale-123456/",
    });
    expect(Date.parse(items[0]!.createdAt)).toBe(NOW);
  });
});

describe("niyet puanı", () => {
  it("ürün arayan taze paylaşım yüksek puan alır", () => {
    const scored = scoreProspect(raw(), NOW);
    expect(scored.score).toBeGreaterThanOrEqual(90);
    expect(scored.angle).toBe("product-idea");
    expect(scored.language).toBe("en");
    expect(scored.signals).toContain("product-idea");
    expect(scored.signals).toContain("fresh");
    expect(scored.signals).toContain("engaged");
  });

  it("kendini tanıtan / indirim kodu paylaşan aday olamaz", () => {
    const scored = scoreProspect(
      raw({
        title: "Check out my tool for dropshipping stores",
        text: "I built the best product research tool. Use my discount code SAVE10!",
      }),
      NOW,
    );
    expect(scored.signals).toContain("self-promo");
    expect(scored.score).toBeLessThan(40);
  });

  it("Türkçe paylaşım Türkçe mesaj ve doğru açı alır", () => {
    const tr = raw({
      title: "Trendyol'da ne satsam? Ürün araştırması için araç önerisi",
      text: "Yeni mağaza açtım, marj hesaplamakta zorlanıyorum. Ne önerirsiniz?",
      community: "r/Trendyol",
      engagement: 0,
    });
    expect(detectLanguage(`${tr.title}\n${tr.text}`)).toBe("tr");
    const scored = scoreProspect(tr, NOW);
    expect(scored.language).toBe("tr");
    expect(scored.angle).toBe("product-idea");
    expect(scored.score).toBeGreaterThanOrEqual(80);
    expect(scored.signals).toContain("platform-seller");
    expect(scored.signals).toContain("pain");
  });

  it("eski paylaşım seçimde elenir; bilinen aday ikinci kez seçilmez", () => {
    const old = raw({
      id: "reddit:old1",
      createdAt: "2026-11-20T08:00:00.000Z",
    });
    const known = raw({ id: "reddit:known" });
    const state = {
      prospects: [
        buildProspect(
          known,
          scoreProspect(known, NOW),
          { email: null, source: null, site: null },
          "2026-12-24",
        ),
      ],
      contactedEmails: [],
    };
    const picked = selectNewProspects(
      [
        old,
        raw({ id: "reddit:known" }),
        raw({
          id: "reddit:fresh1",
          title: "Ne satsam? Yeni mağaza açtım, ürün arıyorum",
          text: "Trendyol mağazam için ürün arıyorum; ne satsam diye düşünüyorum.",
          community: "r/Trendyol",
        }),
      ],
      state,
      NOW,
    );
    expect(picked.map((p) => p.id)).toEqual(["reddit:fresh1"]);
    const promo = raw({
      id: "reddit:promo",
      title: "I built a dropshipping product research tool — check out my launch",
      text: "Free trial for my app!",
    });
    expect(selectNewProspects([promo], state, NOW)).toEqual([]);
  });
});

describe("iletişim adresi ve bağlantı", () => {
  it("paylaşım metnindeki adresi alır, gereksizleri atlar", () => {
    expect(extractEmailFromText("Bana ulaşın: Hello@MyShop.com.")).toBe("hello@myshop.com");
    expect(extractEmailFromText("noreply@shop.com veya postmaster@shop.com")).toBeNull();
    expect(extractEmailFromText("e-posta yok")).toBeNull();
  });

  it("siteden yalnız rol adreslerini alır (info@, sales@ ...)", () => {
    const html =
      "<a href='mailto:info@myshop.com'>Mail</a> jane.doe@gmail.com sales@myshop.com info@myshop.com noreply@myshop.com abuse@myshop.com";
    expect(extractBusinessEmails(html)).toEqual(["info@myshop.com", "sales@myshop.com"]);
  });

  it("dış bağlantılar: platformlar atlanır, en fazla iki bağlantı", () => {
    const text =
      "Mağazam: https://www.myshop.com/contact ve https://reddit.com/r/x https://youtu.be/abc https://shop.example.org/ ve https://ucuncu.example.net/";
    const links = extractExternalLinks(text);
    expect(links).toHaveLength(2);
    expect(links[0]).toContain("myshop.com/contact");
    expect(links[1]).toContain("shop.example.org");
  });
});

describe("kişiye özel mesajlar", () => {
  const base = {
    title: "What product should I sell? Dropshipping store help",
    source: "reddit" as const,
    community: "r/dropshipping",
    author: "seller_joe",
  };

  it("Türkçe mesaj: başlık, dürüst ücretsiz sınır ve çıkış bağlantısı", () => {
    const msg = composeOutreach(
      { ...base, language: "tr", angle: "product-idea" },
      {
        baseUrl: "https://aroless.tech",
        senderName: "Deniz",
        forEmail: true,
        unsubscribeUrl: "https://aroless.tech/api/unsubscribe?e=a&t=b",
      },
    );
    expect(msg.subject).toContain("What product should I sell");
    expect(msg.body).toContain("r/dropshipping");
    expect(msg.body).toContain("2 gerçek tarama");
    expect(msg.body).toContain("uydurma liste vermez");
    expect(msg.body).toContain("https://aroless.tech/auth?utm_source=hunter&utm_medium=outreach");
    expect(msg.body).toContain("https://aroless.tech/api/unsubscribe?e=a&t=b");
    expect(msg.body).toContain("Deniz");
  });

  it("elle yanıt mesajında e-posta çıkış satırı olmaz; İngilizce mesaj İngilizce yazılır", () => {
    const msg = composeOutreach(
      { ...base, language: "en", angle: "pricing-margin" },
      { baseUrl: "https://aroless.tech" },
    );
    expect(msg.subject).toContain("a quick note");
    expect(msg.body).toContain("2 real scans");
    expect(msg.body).toContain("/tools/profit-calculator");
    expect(msg.body).not.toContain("Bir daha e-posta almamak");
  });

  it("takip mesajı tek hatırlatmadır ve takip bağlantısı taşır", () => {
    const follow = composeFollowup(
      { title: "What product should I sell?", language: "en", source: "bluesky" },
      {
        baseUrl: "https://aroless.tech",
        forEmail: true,
        unsubscribeUrl: "https://aroless.tech/api/unsubscribe?e=a&t=b",
      },
    );
    expect(follow.subject.startsWith("Re: ")).toBe(true);
    expect(follow.body).toContain("utm_medium=followup");
    expect(follow.body).toContain("one last reminder");
    expect(follow.body).toContain("https://aroless.tech/api/unsubscribe?e=a&t=b");
  });

  it("düz metin HTML'e kaçışla çevrilir", () => {
    const mail = buildProspectEmail({ subject: "x", body: "Merhaba <script>alert(1)</script>" });
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.html).not.toContain("<script>");
  });
});

describe("günlük özet e-postası", () => {
  const p: Prospect = {
    ...raw({ title: "What <b>product</b> should I sell?" }),
    foundDay: "2026-12-25",
    snippet: "I have a small dropshipping store...",
    language: "en",
    score: 92,
    signals: ["product-idea", "fresh", "contact"],
    angle: "product-idea",
    contactEmail: "info@myshop.com",
    contactSource: "site",
    contactSite: "https://www.myshop.com/contact",
    status: "emailed",
    emailedAt: FRESH,
    emailTo: "info@myshop.com",
    followupDueAt: "2026-12-29T08:00:00.000Z",
    note: null,
  };
  const message = { subject: "Quick note", body: "Merhaba <script>x</script>" };

  it("başlık sayıları içerir, aday kartı ve kaçırılmış HTML taşır", () => {
    const mail = buildHunterDigestEmail({
      day: "2026-12-25",
      baseUrl: "https://aroless.tech",
      found: 30,
      newCount: 1,
      emailed: 1,
      followups: 0,
      ready: 0,
      items: [{ prospect: p, message, mailtoUrl: null }],
      followupsSent: [],
      notes: [],
      dailyLimit: 8,
      outreachEnabled: true,
    });
    expect(mail.subject).toContain("2026-12-25");
    expect(mail.subject).toContain("1 yeni aday");
    expect(mail.subject).toContain("1 e-posta gönderildi");
    expect(mail.html).toContain("Otomatik e-posta gönderildi");
    expect(mail.html).toContain("info@myshop.com");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;b&gt;product&lt;/b&gt;");
    expect(mail.text).toContain("info@myshop.com");
  });

  it("aday yoksa açıklayıcı metin yazar; mailto bağlantısı kodlanır", () => {
    const empty = buildHunterDigestEmail({
      day: "2026-12-25",
      baseUrl: "https://aroless.tech",
      found: 0,
      newCount: 0,
      emailed: 0,
      followups: 0,
      ready: 0,
      items: [],
      followupsSent: [],
      notes: ["Reddit: 4 istek başarısız (HTTP 403)."],
      dailyLimit: 8,
      outreachEnabled: true,
    });
    expect(empty.subject).toContain("yeni aday yok");
    expect(empty.text).toContain("Bugün eşiği geçen yeni aday çıkmadı");
    expect(empty.text).toContain("Reddit: 4 istek başarısız");

    const mailto = buildMailtoUrl("info@myshop.com", { subject: "Selam & soru", body: "a b" });
    expect(mailto.startsWith("mailto:info@myshop.com?subject=")).toBe(true);
    expect(mailto).toContain("Selam%20%26%20soru");
  });
});

describe("durum, çıkış ve ayarlar", () => {
  it("anahtarlar ve ayarlar beklenen değerleri verir", () => {
    expect(HUNTER_STATE_KEY).toBe("growth:hunter:v1");
    expect(HUNTER_OPTOUT_KEY).toBe("growth:hunter:optout:v1");
    expect(HUNTER_AUTO_EMAIL_MIN_SCORE).toBeGreaterThanOrEqual(50);
    expect(hunterDailyEmailLimit({})).toBe(95);
    expect(hunterDailyEmailLimit({ HUNTER_DAILY_EMAIL_LIMIT: "3" })).toBe(3);
    expect(hunterDailyEmailLimit({ HUNTER_DAILY_EMAIL_LIMIT: "999" })).toBe(95);
    expect(hunterDailyEmailLimit({ HUNTER_DAILY_EMAIL_LIMIT: "abc" })).toBe(95);
    expect(hunterOutreachEnabled({})).toBe(true);
    expect(hunterOutreachEnabled({ HUNTER_OUTREACH: "off" })).toBe(false);
    expect(hunterOutreachEnabled({ HUNTER_OUTREACH: "on" })).toBe(true);
    expect(hunterRecipient({ HUNTER_EMAIL: "sahip@aroless.tech" })).toBe("sahip@aroless.tech");
    expect(hunterRecipient({ LEADS_NOTIFICATION_EMAIL: "lead@x.com" })).toBe("lead@x.com");
    expect(hunterRecipient({})).toBe("destek@aroless.tech");

    // Günlük hedef: varsayılan 150, env ile değişir ve 500'de kırpılır.
    expect(HUNTER_DAILY_TARGET).toBe(150);
    expect(SIGNUP_DAILY_TARGET).toBe(150);
    expect(hunterDailyTarget({})).toBe(150);
    expect(hunterDailyTarget({ HUNTER_DAILY_TARGET: "40" })).toBe(40);
    expect(hunterDailyTarget({ HUNTER_DAILY_TARGET: "9999" })).toBe(500);
    expect(hunterDailyTarget({ HUNTER_DAILY_TARGET: "abc" })).toBe(150);
    expect(hunterDailyMax({})).toBe(300);
    expect(hunterDailyMax({ HUNTER_DAILY_TARGET: "40" })).toBe(300);
    expect(hunterDailyMax({ HUNTER_DAILY_TARGET: "40", HUNTER_DAILY_MAX: "120" })).toBe(120);
    expect(hunterDailyMax({ HUNTER_DAILY_TARGET: "120", HUNTER_DAILY_MAX: "80" })).toBe(120);
    expect(hunterDailyMax({ HUNTER_DAILY_MAX: "9999" })).toBe(500);
    expect(hunterDailyMax({ HUNTER_DAILY_MAX: "abc" })).toBe(300);

    // Gönderen adresi giriş/makbuz göndereninden AYRIDIR.
    expect(hunterFromEmail({})).toBe("Aroless <merhaba@aroless.tech>");
    expect(hunterFromEmail({ RESEND_FROM_EMAIL: "noreply@aroless.tech" })).toBe(
      "Aroless <merhaba@aroless.tech>",
    );
    expect(hunterFromEmail({}, "Deniz")).toBe("Deniz <merhaba@aroless.tech>");
    expect(hunterFromEmail({ HUNTER_FROM_EMAIL: "avci@aroless.tech" })).toBe(
      "avci@aroless.tech",
    );
    expect(
      hunterFromEmail({ HUNTER_FROM_EMAIL: "Aroless Avcı <avci@aroless.tech>" }),
    ).toBe("Aroless Avcı <avci@aroless.tech>");
    expect(hunterFromEmail({ HUNTER_FROM_EMAIL: "bozuk\r\nBcc: x@y.com" })).toBe(
      "Aroless <merhaba@aroless.tech>",
    );
    expect(hunterFromEmail({ HUNTER_FROM_EMAIL: "gecersiz" })).toBe(
      "Aroless <merhaba@aroless.tech>",
    );
  });

  it("durum kaydını güvenle okur; bozuk kayıtları atar", () => {
    const parsed = parseHunterState({
      prospects: [
        {
          id: "reddit:1",
          source: "reddit",
          url: "https://www.reddit.com/r/x/comments/1/a/",
          community: "r/x",
          title: "What to sell?",
          text: "help",
          createdAt: FRESH,
          engagement: 2,
          foundDay: "2026-12-25",
          snippet: "help",
          language: "en",
          score: 70,
          signals: ["question"],
          angle: "product-idea",
          contactEmail: "INFO@MyShop.com",
          contactSource: "site",
          contactSite: "https://myshop.com",
          status: "emailed",
          emailedAt: FRESH,
          emailTo: "INFO@MyShop.com",
        },
        { id: "bozuk", source: "baska" },
        null,
      ],
      contactedEmails: [{ hash: "a".repeat(64), at: FRESH }, { hash: "" }],
    });
    expect(parsed.prospects).toHaveLength(1);
    expect(parsed.prospects[0]).toMatchObject({
      contactEmail: "info@myshop.com",
      status: "emailed",
      score: 70,
    });
    expect(parsed.contactedEmails).toEqual([{ hash: "a".repeat(64), at: FRESH }]);

    const last = parseHunterLastRun({
      ok: true,
      day: "2026-12-25",
      found: 30,
      newCount: 4,
      emailed: 2,
      followups: 1,
      ready: 2,
      digestSent: true,
      note: "",
      ranAt: FRESH,
    });
    expect(last).toMatchObject({ ok: true, day: "2026-12-25", newCount: 4, note: null });
    expect(parseHunterLastRun({ day: "x" })).toBeNull();
  });

  it("kuyruğu en yeni güne göre sınırlar", () => {
    const mk = (n: number, day: string): Prospect => ({
      ...raw({ id: `reddit:${n}` }),
      foundDay: day,
      snippet: "",
      language: "en",
      score: 60,
      signals: [],
      angle: "general",
      contactEmail: null,
      contactSource: null,
      contactSite: null,
      status: "ready",
      note: null,
    });
    const many = Array.from({ length: 805 }, (_, i) => mk(i, i < 5 ? "2026-12-25" : "2026-12-20"));
    const trimmed = trimHunterState({ prospects: many, contactedEmails: [] });
    expect(trimmed.prospects).toHaveLength(800);
    expect(trimmed.prospects[0]!.foundDay).toBe("2026-12-25");
  });

  it("çıkış özeti yalnız geçerli özetleri kabul eder; e-posta özeti kararlıdır", async () => {
    expect(parseOptOutHashes({ hashes: ["a".repeat(64), "kisa", 5, "b".repeat(64)] })).toEqual([
      "a".repeat(64),
      "b".repeat(64),
    ]);
    expect(parseOptOutHashes(null)).toEqual([]);
    const a = await hashEmail("Info@MyShop.com");
    const b = await hashEmail("info@myshop.com");
    const c = await hashEmail("other@myshop.com");
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it("takip yalnız e-posta gitmiş, günü dolmuş ve çıkış yapmamış adaya zamanı gelince gider", async () => {
    const base: Prospect = {
      ...raw(),
      foundDay: "2026-12-20",
      snippet: "",
      language: "en",
      score: 80,
      signals: [],
      angle: "general",
      contactEmail: "info@myshop.com",
      contactSource: "site",
      contactSite: "https://myshop.com",
      status: "emailed",
      emailedAt: "2026-12-20T08:00:00.000Z",
      emailTo: "info@myshop.com",
      followupDueAt: "2026-12-24T08:00:00.000Z",
      note: null,
    };
    const hash = await hashEmail(base.emailTo!);
    expect(isFollowupDue(base, NOW)).toBe(true);
    expect(isFollowupDue(base, NOW, new Set([hash]), hash)).toBe(false);
    expect(isFollowupDue({ ...base, followupSentAt: FRESH }, NOW)).toBe(false);
    expect(isFollowupDue({ ...base, followupDueAt: "2026-12-30T08:00:00.000Z" }, NOW)).toBe(false);
    expect(isFollowupDue({ ...base, status: "followup_sent" }, NOW)).toBe(false);
  });
});

describe("aday kalitesi (reklam, ilgisiz haber ve satıcı ayrımı)", () => {
  it("kurs/reklam içerikleri ve soru başlıklı tanıtımlar elenir", () => {
    const ads = [
      raw({
        source: "bluesky",
        title: "**THE PRINT-ON-DEMAND STARTER GUIDE**",
        text: "**THE PRINT-ON-DEMAND STARTER GUIDE** Turn your creativity into an online business! 🎨👕",
      }),
      raw({
        source: "bluesky",
        title: "Are you looking for a modern Shopify theme",
        text: "Are you looking for a modern Shopify theme designed specifically for furniture stores?",
      }),
      raw({
        source: "bluesky",
        title: "Start your own online store",
        text: "Start your own online store! 🌎💻 THE DROPSHIPPING BLUEPRINT ✅ Start with $0 ✅ No inventory",
      }),
    ];
    for (const ad of ads) {
      const scored = scoreProspect(ad, NOW);
      expect(scored.signals.includes("self-promo") || scored.signals.includes("no-intent")).toBe(true);
      expect(scored.score).toBeLessThan(40);
      expect(selectNewProspects([ad], { prospects: [], contactedEmails: [] }, NOW)).toEqual([]);
    }
  });

  it("Hacker News haber ve ilgisiz yorumları aday olmaz", () => {
    const news = [
      raw({
        source: "hackernews",
        community: "Hacker News",
        title: "Jensen Huang says Nvidia will now be a frontier AI model company",
        text: "It doesn't matter whether they make their money by squeezing their suppliers and getting the government to ban competition.",
      }),
      raw({
        source: "hackernews",
        community: "Hacker News",
        title: "Roast Turkey is extremely difficult to cook",
        text: "Roast Turkey is extremely difficult to cook. I'm sorry to say that you've just not had good Roast Turkey.",
      }),
    ];
    for (const item of news) {
      const scored = scoreProspect(item, NOW);
      expect(scored.signals).toContain("no-intent");
      expect(selectNewProspects([item], { prospects: [], contactedEmails: [] }, NOW)).toEqual([]);
    }
  });

  it("küçük online satıcı (Etsy/Shopify) aday kabul edilir; yerel mağaza çalışanı elenir", () => {
    const seller = raw({
      source: "bluesky",
      community: "Bluesky",
      title: "New stickers in my Etsy shop",
      text: "New stickers in my Etsy shop! Handmade, waterproof and ready to ship: www.etsy.com/shop/cutestickers",
      engagement: 2,
    });
    const scored = scoreProspect(seller, NOW);
    expect(scored.signals).not.toContain("no-intent");
    expect(scored.signals).not.toContain("self-promo");
    expect(scored.score).toBeGreaterThanOrEqual(40);
    expect(selectNewProspects([seller], { prospects: [], contactedEmails: [] }, NOW)).toHaveLength(1);

    const retail = raw({
      source: "bluesky",
      community: "Bluesky",
      title: "Had a secret santa work event",
      text: "Had a secret santa work event and my store manager pulled my name and got me a goated gift????",
    });
    const retailScore = scoreProspect(retail, NOW);
    expect(retailScore.signals).toContain("no-intent");
    expect(selectNewProspects([retail], { prospects: [], contactedEmails: [] }, NOW)).toEqual([]);
  });
});

describe("SSRF koruması", () => {
  it("özel ve ayrılmış IP'leri engeller", () => {
    for (const ip of [
      "127.0.0.1",
      "10.0.0.5",
      "172.16.4.2",
      "192.168.1.1",
      "169.254.169.254",
      "::1",
      "fd00::1",
      "fe80::1",
    ]) {
      expect(isPrivateIp(ip)).toBe(true);
    }
    for (const ip of ["8.8.8.8", "1.1.1.1", "2606:4700::1111"]) {
      expect(isPrivateIp(ip)).toBe(false);
    }
  });

  it("yerel adres ve dosya şeması reddedilir; herkese açık IP kabul edilir", async () => {
    expect(await isPublicHttpUrl(new URL("http://127.0.0.1/admin"))).toBe(false);
    expect(await isPublicHttpUrl(new URL("http://localhost:3000/"))).toBe(false);
    expect(await isPublicHttpUrl(new URL("file:///etc/passwd"))).toBe(false);
    expect(await isPublicHttpUrl(new URL("http://[::1]/"))).toBe(false);
    expect(await isPublicHttpUrl(new URL("https://8.8.8.8/"))).toBe(true);
  });
});
