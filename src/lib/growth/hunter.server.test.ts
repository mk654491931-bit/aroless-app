/**
 * MÜŞTERİ AVCISI — günlük koşu testi (ağ, e-posta ve Supabase taklit).
 *
 * Kilitlenen sözleşme: koşu herkese açık kaynaklardan aday bulur, puanlar,
 * herkese açık iş iletişim adresine kişiye özel e-posta gönderir (çıkış
 * bağlantılı), sahibe günlük özet yollar, aynı gün ikinci kez yazmaz, 5 gün
 * sonra TEK takip gönderir ve çıkış yapan adrese bir daha yazmaz.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  store: new Map<string, unknown>(),
}));

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from(table: string) {
      if (table !== "growth_state") throw new Error(`unexpected table ${table}`);
      return {
        select() {
          return {
            eq(_col: string, key: string) {
              return {
                maybeSingle: async () => ({
                  data: h.store.has(key) ? { payload: h.store.get(key) } : null,
                  error: null,
                }),
              };
            },
          };
        },
        async upsert(row: { key: string; payload: unknown }) {
          h.store.set(row.key, JSON.parse(JSON.stringify(row.payload)));
          return { error: null };
        },
      };
    },
  },
}));

// DNS: herkese açık bir adres döndür (SSRF kontrolü geçsin).
vi.mock("node:dns/promises", () => ({
  lookup: async () => [{ address: "93.184.216.34", family: 4 }],
}));

import {
  HUNTER_DAY_KEY,
  HUNTER_LAST_RUN_KEY,
  HUNTER_OPTOUT_KEY,
  HUNTER_STATE_KEY,
  parseHunterDayState,
  parseHunterState,
} from "./hunter";
import { recordHunterOptOut, runCustomerHunter } from "./hunter.server";

const NOW = Date.parse("2026-12-25T12:00:00Z");
const ENV: Record<string, string | undefined> = {
  APP_URL: "https://aroless.tech",
  RESEND_API_KEY: "re_test_key",
  RESEND_FROM_EMAIL: "noreply@aroless.tech",
  HUNTER_FROM_EMAIL: "avci@aroless.tech",
  CRON_SECRET: "test-cron-secret",
  HUNTER_EMAIL: "owner@aroless.tech",
};

/**
 * Aktif kaynaklardan iki (istenirse üç) aday üretir: Etsy Forumu konuları.
 * Bir konu mağaza iletişim sayfasına bağlar (info@brandshop.com), diğerleri
 * e-postayı doğrudan yazar; diğer tüm kaynak istekleri boş 200 döner.
 */
function fakeFetch(_now: number, withThird = false): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = String(
      typeof input === "string" ? input : input instanceof URL ? input : input.url,
    );
    const html = (body: string) =>
      new Response(body, { status: 200, headers: { "Content-Type": "text/html" } });
    const json = (body: unknown) =>
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    if (url === "https://community.etsy.com/" || url.startsWith("https://community.etsy.com/?")) {
      return html(
        [
          '<a href="/forum/shop-critiques-304/topic/what-product-should-i-sell-111/">What product should I sell? No sales on my Etsy shop</a>',
          '<a href="/forum/shop-critiques-304/topic/product-research-for-my-etsy-shop-222/">Product research for my Etsy shop</a>',
          withThird
            ? '<a href="/forum/shop-critiques-304/topic/which-product-should-i-sell-333/">Which product should I sell for my Shopify store?</a>'
            : "",
        ].join(""),
      );
    }
    if (
      url.startsWith(
        "https://community.etsy.com/forum/shop-critiques-304/topic/what-product-should-i-sell-111/",
      )
    ) {
      return html(
        '<html><body><p>My store: <a href="https://www.brandshop.com/contact">brandshop</a></p></body></html>',
      );
    }
    if (
      url.startsWith(
        "https://community.etsy.com/forum/shop-critiques-304/topic/product-research-for-my-etsy-shop-222/",
      )
    ) {
      return html("<html><body><p>Email me at hello@myshop.com</p></body></html>");
    }
    if (
      url.startsWith(
        "https://community.etsy.com/forum/shop-critiques-304/topic/which-product-should-i-sell-333/",
      )
    ) {
      return html("<html><body><p>Email: hello@shopthree.com</p></body></html>");
    }
    if (url.startsWith("https://community.etsy.com/")) return html("<html></html>");
    if (url.startsWith("https://www.brandshop.com/contact")) {
      return html(
        '<html><body><a href="mailto:info@brandshop.com">Bize ulaşın</a></body></html>',
      );
    }
    if (url.startsWith("https://community.shopify.com/search.json")) {
      return json({ topics: [], posts: [] });
    }
    if (url.startsWith("https://forum.wixstudio.com/search.json")) {
      return json({ topics: [], posts: [] });
    }
    if (url.startsWith("https://wordpress.org/support/plugin/woocommerce/feed/")) {
      return html("<rss><channel></channel></rss>");
    }
    if (
      url.startsWith("https://search.seznam.cz/") ||
      url.startsWith("https://www.youtube.com/results")
    ) {
      return html("<html></html>");
    }
    return new Response("not found", { status: 404 });
  }) as typeof fetch;
}

/** Aktif kaynaklar (web, Etsy/Shopify/Wix/Woo forumları) aday ve e-posta getirir. */
function newSourcesFetch(): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = String(
      typeof input === "string" ? input : input instanceof URL ? input : input.url,
    );
    const html = (body: string) =>
      new Response(body, { status: 200, headers: { "Content-Type": "text/html" } });
    const json = (body: unknown) =>
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    if (url.startsWith("https://search.seznam.cz/")) {
      if (decodeURIComponent(url).includes("myshopify")) {
        return html('<a href="https://shopone.myshopify.com/pages/contact">Contact – Shop One</a>');
      }
      return html("<html></html>");
    }
    if (url.startsWith("https://www.youtube.com/results")) return html("<html></html>");
    if (url.startsWith("https://community.shopify.com/search.json")) {
      if (decodeURIComponent(url).includes("no sales")) {
        return json({
          topics: [
            {
              id: 900,
              title: "New store, zero sales yet — what do I fix first?",
              slug: "new-store-zero-sales",
              created_at: "2026-12-25T09:00:00.000Z",
              reply_count: 2,
            },
          ],
          posts: [
            {
              topic_id: 900,
              username: "forum_seller",
              blurb: "My new Shopify store has no sales yet. What should I fix first?",
              created_at: "2026-12-25T09:00:00.000Z",
              post_number: 1,
            },
          ],
        });
      }
      return json({ topics: [], posts: [] });
    }
    if (url.startsWith("https://community.shopify.com/t/new-store-zero-sales/900.json")) {
      return json({
        post_stream: {
          posts: [
            {
              cooked:
                '<p>My store: <a href="https://myforumshop.com/">myforumshop</a> — feedback please.</p>',
            },
          ],
        },
      });
    }
    if (url.startsWith("https://myforumshop.com")) {
      return html('<html><body><a href="mailto:hello@myforumshop.com">Contact</a></body></html>');
    }
    if (url.startsWith("https://forum.wixstudio.com/search.json")) {
      if (decodeURIComponent(url).includes("no sales")) {
        return json({
          topics: [
            {
              id: 700,
              title: "No sales on my Wix store — what should I fix?",
              slug: "no-sales-wix-store",
              created_at: "2026-12-25T08:00:00.000Z",
              reply_count: 1,
            },
          ],
          posts: [
            {
              topic_id: 700,
              username: "wix_seller",
              blurb:
                "I sell handmade jewelry on my Wix store. No sales yet — what should I fix first? My site: https://wixshop.com",
              created_at: "2026-12-25T08:00:00.000Z",
              post_number: 1,
            },
          ],
        });
      }
      return json({ topics: [], posts: [] });
    }
    if (url.startsWith("https://forum.wixstudio.com/t/no-sales-wix-store/700.json")) {
      return json({
        post_stream: {
          posts: [{ cooked: '<p>My site: <a href="https://wixshop.com/">wixshop</a></p>' }],
        },
      });
    }
    if (url.startsWith("https://wixshop.com")) {
      return html('<html><body><a href="mailto:hello@wixshop.com">Contact</a></body></html>');
    }
    if (url.startsWith("https://wordpress.org/support/plugin/woocommerce/feed/")) {
      return html(`<rss><channel><item>
        <title>[WooCommerce] No sales on my WooCommerce store — what product should I sell?</title>
        <link>https://wordpress.org/support/topic/no-sales-woo/</link>
        <pubDate>Fri, 25 Dec 2026 09:00:00 +0000</pubDate>
        <dc:creator><![CDATA[woo_seller]]></dc:creator>
        <description><![CDATA[<p>My WooCommerce store has no sales. What product should I sell? My site: https://wooshop.com</p>]]></description>
      </item></channel></rss>`);
    }
    if (url.startsWith("https://wordpress.org/support/topic/no-sales-woo/")) {
      return html('<html><body><p>My store: <a href="https://wooshop.com/">wooshop</a></p></body></html>');
    }
    if (url.startsWith("https://wooshop.com")) {
      return html('<html><body><a href="mailto:hello@wooshop.com">Contact</a></body></html>');
    }
    if (url === "https://community.etsy.com/" || url.startsWith("https://community.etsy.com/?")) {
      return html(
        '<a href="/forum/shop-critiques-304/topic/how-can-i-get-a-1st-sale-123456/">How can I get a 1st sale</a>',
      );
    }
    if (url.startsWith("https://community.etsy.com/forum/shop-critiques-304/topic/")) {
      return html('<html><body><a href="https://etsyshop.com/">My shop</a></body></html>');
    }
    if (url.startsWith("https://etsyshop.com")) {
      return html('<html><body><a href="mailto:hi@etsyshop.com">Contact</a></body></html>');
    }
    if (url.startsWith("https://community.etsy.com/")) return html("<html></html>");
    if (url.startsWith("https://shopone.myshopify.com/pages/contact")) {
      return html('<html><body><a href="mailto:info@shopone.com">Contact</a></body></html>');
    }
    return new Response("not found", { status: 404 });
  }) as typeof fetch;
}

type SentMail = {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
};

function fakeSender(calls: SentMail[]) {
  return async (args: {
    to: string | string[];
    subject: string;
    html: string;
    text?: string;
    from?: string;
  }) => {
    calls.push(args);
    return { sent: true, messageId: `m${calls.length}` };
  };
}

function recipients(calls: SentMail[]): string[] {
  return calls.flatMap((c) => (Array.isArray(c.to) ? c.to : [c.to]));
}

beforeEach(() => {
  h.store.clear();
});

describe("runCustomerHunter — günlük müşteri avı", () => {
  it("aktif kaynaklar (web, Etsy/Shopify/Wix/Woo forumları) aday ve e-posta getirir", async () => {
    const calls: SentMail[] = [];
    const env = { ...ENV, HUNTER_DAILY_TARGET: "5", HUNTER_DAILY_MAX: "5" };
    const res = await runCustomerHunter({
      now: NOW,
      env,
      fetchImpl: newSourcesFetch(),
      sendEmail: fakeSender(calls),
      digest: "never",
    });
    expect(res.newCount).toBe(5);
    expect(res.notes).toEqual([]);
    const state = parseHunterState(h.store.get(HUNTER_STATE_KEY));
    const bySource = new Map(state.prospects.map((p) => [p.source, p]));
    expect(bySource.get("web")?.contactEmail).toBe("info@shopone.com");
    expect(bySource.get("etsyforum")?.contactEmail).toBe("hi@etsyshop.com");
    expect(bySource.get("shopifyforum")?.contactEmail).toBe("hello@myforumshop.com");
    expect(bySource.get("wixforum")?.contactEmail).toBe("hello@wixshop.com");
    expect(bySource.get("wooforum")?.contactEmail).toBe("hello@wooshop.com");
  }, 35_000);

  it("aday bulur, iletişim adresini bulur, ayrı gönderenle e-posta + özet gönderir; hedef dolunca tekrar yazmaz", async () => {
    const calls: SentMail[] = [];
    const env = { ...ENV, HUNTER_DAILY_TARGET: "2", HUNTER_DAILY_MAX: "2" };
    const first = await runCustomerHunter({
      now: NOW,
      env,
      fetchImpl: fakeFetch(NOW),
      sendEmail: fakeSender(calls),
    });

    expect(first.ok).toBe(true);
    expect(first.alreadyRanToday).toBe(false);
    expect(first.newCount).toBe(2);
    expect(first.dayCount).toBe(2);
    expect(first.target).toBe(2);
    expect(first.targetReached).toBe(true);
    expect(first.emailed).toBe(2);
    expect(first.digestSent).toBe(true);
    expect(first.ready).toBe(0);
    expect(first.notes).toEqual([]);

    // 2 aday e-postası + 1 sahip özeti = 3 gönderim.
    expect(calls).toHaveLength(3);
    expect(recipients(calls).sort()).toEqual([
      "hello@myshop.com",
      "info@brandshop.com",
      "owner@aroless.tech",
    ]);

    const toProspect = calls.find((c) => c.to === "info@brandshop.com")!;
    expect(toProspect.text).toContain("utm_source=hunter");
    expect(toProspect.text).toContain("/api/unsubscribe?e=info%40brandshop.com");
    expect(toProspect.text).toContain("2 real scans");
    expect(toProspect.html).not.toContain("<script>");
    // Aday e-postası giriş/makbuz göndereninden AYRI adresle gider.
    expect(toProspect.from).toBe("avci@aroless.tech");
    expect(toProspect.from).not.toBe("noreply@aroless.tech");

    const digest = calls.find((c) => c.to === "owner@aroless.tech")!;
    expect(digest.subject).toContain("2 yeni aday");
    expect(digest.text).toContain("hello@myshop.com");
    expect(digest.text).toContain("info@brandshop.com");
    // Özet sahibe gider; varsayılan gönderen kullanılır.
    expect(digest.from).toBeUndefined();

    // Durum kalıcı: iki aday da e-posta gönderilmiş, takip zamanı 4 gün sonra.
    const state = parseHunterState(h.store.get(HUNTER_STATE_KEY));
    expect(state.prospects).toHaveLength(2);
    expect(state.prospects.every((p) => p.status === "emailed")).toBe(true);
    expect(state.prospects.every((p) => p.emailedAt === new Date(NOW).toISOString())).toBe(true);
    expect(state.prospects.every((p) => p.followupDueAt === "2026-12-29T12:00:00.000Z")).toBe(true);
    expect(state.contactedEmails).toHaveLength(2);

    const dayState = parseHunterDayState(h.store.get(HUNTER_DAY_KEY), "2026-12-25");
    expect(dayState).toMatchObject({ newCount: 2, emailed: 2, digestSent: true });

    const last = h.store.get(HUNTER_LAST_RUN_KEY) as Record<string, unknown>;
    expect(last).toMatchObject({
      ok: true,
      day: "2026-12-25",
      newCount: 2,
      dayCount: 2,
      target: 2,
      emailed: 2,
    });

    // Hedef doldu ve özet gitti: aynı gün ikinci koşu hiçbir şey yapmaz.
    const second = await runCustomerHunter({
      now: NOW + 3_600_000,
      env,
      fetchImpl: fakeFetch(NOW),
      sendEmail: fakeSender(calls),
    });
    expect(second.alreadyRanToday).toBe(true);
    expect(calls).toHaveLength(3);
  });

  it("hedef dolmadıysa aynı gün sonraki koşu keşfi sürdürür; hedefe ulaşınca özet bir kez gider", async () => {
    const calls: SentMail[] = [];
    const env = { ...ENV, HUNTER_DAILY_TARGET: "3", HUNTER_DAILY_MAX: "3" };
    const first = await runCustomerHunter({
      now: NOW,
      env,
      fetchImpl: fakeFetch(NOW),
      sendEmail: fakeSender(calls),
    });
    expect(first.ok).toBe(true);
    expect(first.target).toBe(3);
    expect(first.newCount).toBe(2);
    expect(first.dayCount).toBe(2);
    expect(first.targetReached).toBe(false);
    expect(first.digestSent).toBe(false);
    expect(first.alreadyRanToday).toBe(false);
    // İki adaya e-posta gider; günlük özet hedef dolmadan gitmez.
    expect(calls).toHaveLength(2);
    expect(recipients(calls).sort()).toEqual(["hello@myshop.com", "info@brandshop.com"]);

    // Aynı gün sonraki koşu bir aday daha bulur, hedef dolar ve özet gider.
    const second = await runCustomerHunter({
      now: NOW + 2 * 3_600_000,
      env,
      fetchImpl: fakeFetch(NOW, true),
      sendEmail: fakeSender(calls),
    });
    expect(second.alreadyRanToday).toBe(false);
    expect(second.newCount).toBe(1);
    expect(second.dayCount).toBe(3);
    expect(second.targetReached).toBe(true);
    expect(second.emailed).toBe(1);
    expect(second.digestSent).toBe(true);
    expect(calls).toHaveLength(4);
    const digest = calls[3]!;
    expect(digest.to).toBe("owner@aroless.tech");
    expect(digest.subject).toContain("3 yeni aday");

    // Hedef doldu: sonraki koşu hiçbir şey yapmaz.
    const third = await runCustomerHunter({
      now: NOW + 4 * 3_600_000,
      env,
      fetchImpl: fakeFetch(NOW, true),
      sendEmail: fakeSender(calls),
    });
    expect(third.alreadyRanToday).toBe(true);
    expect(calls).toHaveLength(4);
  }, 35_000);

  it("çıkış yapan adrese takip gitmez; günü dolan diğer adaya TEK takip gider", async () => {
    const calls: SentMail[] = [];
    await runCustomerHunter({
      now: NOW,
      env: ENV,
      fetchImpl: fakeFetch(NOW),
      sendEmail: fakeSender(calls),
      digest: "always",
    });
    expect(calls).toHaveLength(3);

    const optedOut = await recordHunterOptOut("info@brandshop.com");
    expect(optedOut).toBe(true);
    const optout = h.store.get(HUNTER_OPTOUT_KEY) as { hashes: string[] };
    expect(optout.hashes).toHaveLength(1);
    expect(optout.hashes[0]).not.toContain("@");

    // 5 gün sonra: yeni aday yok (aynı paylaşımlar), takipler zamanı geldi.
    const later = NOW + 5 * 86_400_000;
    const run = await runCustomerHunter({
      now: later,
      env: ENV,
      fetchImpl: fakeFetch(later),
      sendEmail: fakeSender(calls),
      digest: "always",
    });
    expect(run.ok).toBe(true);
    expect(run.newCount).toBe(0);
    expect(run.followups).toBe(1);
    expect(run.digestSent).toBe(true);

    expect(calls).toHaveLength(5);
    const followup = calls.find((c) => c.subject.startsWith("Re: "))!;
    expect(followup.to).toBe("hello@myshop.com");
    expect(followup.from).toBe("avci@aroless.tech");
    expect(followup.text).toContain("utm_medium=followup");
    // Bu koşuda (ilk 3 gönderimden sonra) çıkış yapan adrese hiçbir şey gitmedi.
    expect(recipients(calls.slice(3)).sort()).toEqual(["hello@myshop.com", "owner@aroless.tech"]);

    const state = parseHunterState(h.store.get(HUNTER_STATE_KEY));
    const p1 = state.prospects.find((p) => p.contactEmail === "hello@myshop.com")!;
    const p2 = state.prospects.find((p) => p.contactEmail === "info@brandshop.com")!;
    expect(p1.status).toBe("followup_sent");
    expect(p2.status).toBe("emailed");
    expect(p2.followupSentAt).toBeUndefined();

    // Takip de tek: bir gün sonra ikinci takip yok.
    const nextDay = later + 86_400_000;
    const again = await runCustomerHunter({
      now: nextDay,
      env: ENV,
      fetchImpl: fakeFetch(nextDay),
      sendEmail: fakeSender(calls),
      digest: "always",
    });
    expect(again.followups).toBe(0);
  }, 35_000);

  it("e-posta sağlayıcısı yoksa adaylar yine bulunur, neden yazılır ve gönderim denenmez", async () => {
    const calls: SentMail[] = [];
    const env = { APP_URL: "https://aroless.tech", CRON_SECRET: "test-cron-secret" };
    const res = await runCustomerHunter({
      now: NOW,
      env,
      fetchImpl: fakeFetch(NOW),
      sendEmail: fakeSender(calls),
      digest: "always",
    });
    expect(res.ok).toBe(false);
    expect(res.newCount).toBe(2);
    expect(res.emailed).toBe(0);
    expect(res.digestSent).toBe(false);
    expect(res.notes.join(" ")).toContain("E-posta sağlayıcısı tanımlı değil");
    expect(calls).toHaveLength(0);

    const state = parseHunterState(h.store.get(HUNTER_STATE_KEY));
    expect(state.prospects).toHaveLength(2);
    expect(state.prospects.every((p) => p.status === "ready")).toBe(true);
    expect(state.prospects.every((p) => p.contactEmail !== null)).toBe(true);
  }, 35_000);

  it("HUNTER_OUTREACH=off: otomatik e-posta gitmez, özet yine gider", async () => {
    const calls: SentMail[] = [];
    const res = await runCustomerHunter({
      now: NOW,
      env: { ...ENV, HUNTER_OUTREACH: "off" },
      fetchImpl: fakeFetch(NOW),
      sendEmail: fakeSender(calls),
      digest: "always",
    });
    expect(res.ok).toBe(true);
    expect(res.newCount).toBe(2);
    expect(res.emailed).toBe(0);
    expect(res.ready).toBe(2);
    expect(res.digestSent).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.to).toBe("owner@aroless.tech");
    expect(calls[0]!.html).toContain("E-posta taslağını aç");
    expect(calls[0]!.html).toContain("mailto:hello@myshop.com?subject=");
  }, 35_000);

  it("hedef dolsa da günlük üst sınıra kadar ek aday toplar; üst sınır dolunca susar", async () => {
    const calls: SentMail[] = [];
    const env = { ...ENV, HUNTER_DAILY_TARGET: "2", HUNTER_DAILY_MAX: "3" };
    const first = await runCustomerHunter({
      now: NOW,
      env,
      fetchImpl: fakeFetch(NOW),
      sendEmail: fakeSender(calls),
    });
    // Hedef (2) doldu, özet gitti; üst sınır (3) dolmadığı için keşif açık kalır.
    expect(first.targetReached).toBe(true);
    expect(first.dayCount).toBe(2);
    expect(first.digestSent).toBe(true);
    expect(calls).toHaveLength(3);

    const second = await runCustomerHunter({
      now: NOW + 3_600_000,
      env,
      fetchImpl: fakeFetch(NOW, true),
      sendEmail: fakeSender(calls),
    });
    expect(second.alreadyRanToday).toBe(false);
    expect(second.newCount).toBe(1);
    expect(second.dayCount).toBe(3);
    expect(second.targetReached).toBe(true);
    expect(second.emailed).toBe(1);
    expect(second.digestSent).toBe(false);
    expect(recipients(calls.slice(3))).toEqual(["hello@shopthree.com"]);

    // Üst sınır doldu: sonraki saat koşusu hiçbir şey yapmaz.
    const third = await runCustomerHunter({
      now: NOW + 2 * 3_600_000,
      env,
      fetchImpl: fakeFetch(NOW, true),
      sendEmail: fakeSender(calls),
    });
    expect(third.alreadyRanToday).toBe(true);
    expect(calls).toHaveLength(4);
  }, 35_000);

  it("önceki günden kalan hazır aday bugünkü e-posta hakkını doldurur", async () => {
    const calls: SentMail[] = [];
    // Dün bulunmuş, e-postası hazır ama gönderilememiş aday.
    h.store.set(HUNTER_STATE_KEY, {
      prospects: [
        {
          id: "etsyforum:topic/old-999",
          source: "etsyforum",
          url: "https://community.etsy.com/forum/shop-critiques-304/topic/old-999/",
          author: "old_seller",
          community: "Etsy Forumu",
          title: "What product should I sell? No sales yet",
          text: "My shop has no sales yet. What product should I sell?",
          createdAt: "2026-12-24T10:00:00.000Z",
          engagement: 0,
          foundDay: "2026-12-24",
          snippet: "",
          language: "en",
          score: 70,
          signals: ["intent"],
          angle: "product-idea",
          contactEmail: "old@oldshop.com",
          contactSource: "site",
          contactSite: "https://oldshop.com",
          status: "ready",
        },
      ],
      contactedEmails: [],
    });
    const res = await runCustomerHunter({
      now: NOW,
      env: { ...ENV, HUNTER_DAILY_TARGET: "2" },
      fetchImpl: fakeFetch(NOW),
      sendEmail: fakeSender(calls),
      digest: "always",
    });
    // Dünkü aday + bugünkü 2 aday aynı koşuda yazılır.
    expect(res.emailed).toBe(3);
    expect(recipients(calls).sort()).toEqual([
      "hello@myshop.com",
      "info@brandshop.com",
      "old@oldshop.com",
      "owner@aroless.tech",
    ]);
    const state = parseHunterState(h.store.get(HUNTER_STATE_KEY));
    const old = state.prospects.find((p) => p.contactEmail === "old@oldshop.com")!;
    expect(old.status).toBe("emailed");
  }, 35_000);
});
