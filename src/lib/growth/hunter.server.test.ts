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

const redditJson = (now: number, withThird = false) => ({
  data: {
    children: [
      ...(withThird
        ? [
            {
              data: {
                id: "p3",
                subreddit_name_prefixed: "r/ecommerce",
                title: "Which product should I sell? Need product research advice",
                selftext: "New store owner. Email: hello@shopthree.com",
                author: "seller3",
                permalink: "/r/ecommerce/comments/p3/product/",
                created_utc: Math.floor((now - 1 * 3_600_000) / 1000),
                num_comments: 1,
              },
            },
          ]
        : []),
      {
        data: {
          id: "p1",
          subreddit_name_prefixed: "r/dropshipping",
          title: "What product should I sell? Dropshipping help",
          selftext:
            "I need help finding a winning product for product research. Email me at hello@myshop.com",
          author: "seller1",
          permalink: "/r/dropshipping/comments/p1/what/",
          created_utc: Math.floor((now - 2 * 3_600_000) / 1000),
          num_comments: 4,
        },
      },
      {
        data: {
          id: "p2",
          subreddit_name_prefixed: "r/shopify",
          title: "Product research tool recommendation for Shopify store?",
          selftext: "Looking for product research tips. My site: https://www.brandshop.com/contact",
          author: "seller2",
          permalink: "/r/shopify/comments/p2/tool/",
          created_utc: Math.floor((now - 3 * 3_600_000) / 1000),
          num_comments: 2,
        },
      },
    ],
  },
});

function fakeFetch(now: number, withThird = false): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = String(
      typeof input === "string" ? input : input instanceof URL ? input : input.url,
    );
    if (url.startsWith("https://www.reddit.com/search.json")) {
      return new Response(JSON.stringify(redditJson(now, withThird)), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url === "https://shopthree.com/contact") {
      return new Response("<html><body>contact</body></html>", { status: 200 });
    }
    if (url.startsWith("https://hn.algolia.com/")) {
      return new Response(JSON.stringify({ hits: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.startsWith("https://public.api.bsky.app/")) {
      return new Response(JSON.stringify({ posts: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.startsWith("https://www.brandshop.com/contact")) {
      return new Response(
        '<html><body><a href="mailto:info@brandshop.com">Bize ulaşın</a></body></html>',
        { status: 200, headers: { "Content-Type": "text/html" } },
      );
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
  it("aday bulur, iletişim adresini bulur, ayrı gönderenle e-posta + özet gönderir; hedef dolunca tekrar yazmaz", async () => {
    const calls: SentMail[] = [];
    const env = { ...ENV, HUNTER_DAILY_TARGET: "2" };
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
    const env = { ...ENV, HUNTER_DAILY_TARGET: "3" };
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
  });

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
    const p1 = state.prospects.find((p) => p.id === "reddit:p1")!;
    const p2 = state.prospects.find((p) => p.id === "reddit:p2")!;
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
  });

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
  });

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
  });
});
