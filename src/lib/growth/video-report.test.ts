/**
 * Video kaynak etiketi ve haftalık karne testleri (saf mantık + sahte DB/e-posta).
 *
 * Kilitlenen sözleşme:
 *  - Her videonun açıklamasındaki analiz bağlantısı kaynak etiketlidir
 *    (utm_source=instagram, utm_medium=reels, utm_campaign=<taslak-id>).
 *  - Ziyaret ve kayıt sayaçları taslak kimliğine yazılır; geçersiz kimlik ve
 *    DB hatası çökertmez.
 *  - Karne pazartesi günleri son 7 günü özetler; aynı hafta ikinci kez
 *    gönderilmez; elle test (force) hafta gününe bakmaz.
 *  - E-posta video başına ziyaret/kayıt ve toplamları içerir.
 *  - Alıcı: SOCIAL_APPROVAL_EMAIL → LEADS_NOTIFICATION_EMAIL → varsayılan.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  const store = new Map<string, unknown>();
  const state = { store, writeFails: false };
  const client = {
    from(table: string) {
      if (table !== "growth_state") throw new Error(`unexpected table: ${table}`);
      return {
        select(_cols: string) {
          const info: { key?: string } = {};
          const builder = {
            eq(_col: string, value: string) {
              info.key = value;
              return builder;
            },
            maybeSingle() {
              const has = info.key !== undefined && state.store.has(info.key);
              return Promise.resolve({
                data: has ? { payload: state.store.get(info.key!) } : null,
                error: null,
              });
            },
          };
          return builder;
        },
        upsert(row: { key: string; payload: unknown }) {
          if (state.writeFails) {
            return Promise.resolve({ error: { message: "growth_state yok" } });
          }
          state.store.set(row.key, row.payload);
          return Promise.resolve({ error: null });
        },
      };
    },
  };
  return { state, client };
});

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: h.client }));

const mail = vi.hoisted(() => ({
  sent: [] as { to: string; subject: string; html: string; text: string }[],
  fail: false,
}));

vi.mock("@/lib/email-service", () => ({
  trySendEmail: async (args: { to: string; subject: string; html: string; text: string }) => {
    if (mail.fail) return { sent: false };
    mail.sent.push(args);
    return { sent: true };
  },
}));

import {
  SOCIAL_STATE_KEY,
  addSocialDraft,
  buildSocialDrafts,
  isVideoDraftId,
  socialEmailRecipient,
  videoTrackedUrl,
  type SocialDraft,
} from "./social-post";
import {
  VIDEO_REPORT_STATE_KEY,
  VIDEO_STATS_STATE_KEY,
  buildWeeklyVideoReport,
  parseVideoStats,
  recordVideoEvent,
  reportWindow,
} from "./video-report";
import { runWeeklyVideoReport } from "./video-report.server";
import { trackVideoLead, trackVideoVisit } from "./video-stats.server";
import { GROWTH_NICHES, nichePath } from "./niches";
import type { NicheRadarRow } from "./niche-page";

const MONDAY = Date.parse("2026-12-21T06:00:00Z");
const TUESDAY = Date.parse("2026-12-22T06:00:00Z");
const DAY = "2026-12-21";
const BASE = "https://ornek.test";
const niche = GROWTH_NICHES[0]!;

function row(): NicheRadarRow {
  return {
    day: "2026-12-20",
    title: niche.productTitle,
    niche: niche.radarNiche,
    category: niche.category,
    country: "US",
    platform: niche.platform,
    winner_score: 71,
    momentum: 25,
    price_min: 19,
    price_max: 39,
    est_margin_pct: 42,
    reason: "radar",
    payload: {
      keyword: niche.searchTerm,
      trend_source: "google-trends",
      trend_momentum_pct: 25,
      series: [40, 45, 50],
    },
  };
}

function draftsFor(day = DAY): SocialDraft[] {
  return buildSocialDrafts([row()], day, BASE, MONDAY).map((d) => ({
    ...d,
    status: "manual" as const,
    videoUrl: "https://cdn.test/v.mp4",
    approvalEmailSentAt: new Date(MONDAY).toISOString(),
  }));
}

function seedQueue(drafts: SocialDraft[]): void {
  let queue = { drafts: [] as SocialDraft[] };
  for (const d of drafts) queue = addSocialDraft(queue, d);
  h.state.store.set(SOCIAL_STATE_KEY, queue);
}

beforeEach(() => {
  h.state.store.clear();
  h.state.writeFails = false;
  mail.sent.length = 0;
  mail.fail = false;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("video kaynak etiketi (saf)", () => {
  it("taslak açıklaması kaynak etiketli bağlantı taşır; adres çağıranın tabanından kurulur", () => {
    const [tr, en] = buildSocialDrafts([row()], DAY, BASE, MONDAY);
    for (const draft of [tr!, en!]) {
      expect(draft.caption).toContain(`${BASE}${nichePath(niche.slug)}?`);
      expect(draft.caption).toContain("utm_source=instagram");
      expect(draft.caption).toContain("utm_medium=reels");
      expect(draft.caption).toContain(`utm_campaign=${draft.id}`);
      expect(draft.caption).toContain(`utm_content=${draft.locale}`);
      expect(draft.caption).not.toContain("https://aroless.tech");
    }
    expect(videoTrackedUrl(`${BASE}/`, niche.slug, DAY, "en")).toBe(
      `${BASE}${nichePath(niche.slug)}?utm_source=instagram&utm_medium=reels&utm_campaign=${DAY}-en&utm_content=en`,
    );
  });

  it("yalnız taslak kimliği biçimindeki etiketler kabul edilir", () => {
    expect(isVideoDraftId(`${DAY}-tr`)).toBe(true);
    expect(isVideoDraftId(`${DAY}-en`)).toBe(true);
    expect(isVideoDraftId("2026-12-21-de")).toBe(false);
    expect(isVideoDraftId("../kotu")).toBe(false);
    expect(isVideoDraftId("")).toBe(false);
    expect(isVideoDraftId(null)).toBe(false);
  });

  it("e-posta alıcısı sırası: SOCIAL_APPROVAL_EMAIL → LEADS_NOTIFICATION_EMAIL → varsayılan", () => {
    expect(
      socialEmailRecipient({
        SOCIAL_APPROVAL_EMAIL: "sahip@ornek.test",
        LEADS_NOTIFICATION_EMAIL: "lead@ornek.test",
      }),
    ).toBe("sahip@ornek.test");
    expect(socialEmailRecipient({ LEADS_NOTIFICATION_EMAIL: "lead@ornek.test" })).toBe(
      "lead@ornek.test",
    );
    expect(socialEmailRecipient({})).toBe("destek@aroless.tech");
  });
});

describe("ziyaret/kayıt sayaçları (saf + sahte DB)", () => {
  it("ziyaret ve kayıt ayrı sayılır; bozuk kayıt boş istatistiğe döner", () => {
    let stats = parseVideoStats({ drafts: { x: { visits: "abc", leads: -2 } } });
    expect(stats.drafts["x"]).toEqual({ visits: 0, leads: 0, firstAt: "", lastAt: "" });
    expect(parseVideoStats(null)).toEqual({ drafts: {} });

    stats = recordVideoEvent({ drafts: {} }, `${DAY}-tr`, "visit", "2026-12-21T10:00:00.000Z");
    stats = recordVideoEvent(stats, `${DAY}-tr`, "visit", "2026-12-21T10:05:00.000Z");
    stats = recordVideoEvent(stats, `${DAY}-tr`, "lead", "2026-12-21T10:10:00.000Z");
    expect(stats.drafts[`${DAY}-tr`]).toEqual({
      visits: 2,
      leads: 1,
      firstAt: "2026-12-21T10:00:00.000Z",
      lastAt: "2026-12-21T10:10:00.000Z",
    });
  });

  it("trackVideoVisit / trackVideoLead sayacı yazar; geçersiz kimlik yazılmaz; DB hatası çökmez", async () => {
    expect(await trackVideoVisit(`${DAY}-tr`, MONDAY)).toBe(true);
    expect(await trackVideoLead(`${DAY}-tr`, MONDAY + 1000)).toBe(true);
    const stored = h.state.store.get(VIDEO_STATS_STATE_KEY) as {
      drafts: Record<string, { visits: number; leads: number }>;
    };
    expect(stored.drafts[`${DAY}-tr`]).toMatchObject({ visits: 1, leads: 1 });

    expect(await trackVideoVisit("../kotu", MONDAY)).toBe(false);
    expect(Object.keys(stored.drafts)).toEqual([`${DAY}-tr`]);

    h.state.writeFails = true;
    expect(await trackVideoVisit(`${DAY}-tr`, MONDAY)).toBe(false);
  });
});

describe("haftalık video karnesi (saf + sahte DB/e-posta)", () => {
  it("pencere bugün dahil son 7 gündür", () => {
    expect(reportWindow(MONDAY)).toEqual({ from: "2026-12-15", to: "2026-12-21" });
  });

  it("e-posta video başına ziyaret/kayıt, toplam ve etiketli bağlantıyı içerir", () => {
    const entries = [
      {
        draft: draftsFor(DAY)[0]!,
        visits: 7,
        leads: 2,
        link: videoTrackedUrl(BASE, niche.slug, DAY, "tr"),
      },
      {
        draft: draftsFor(DAY)[1]!,
        visits: 0,
        leads: 0,
        link: videoTrackedUrl(BASE, niche.slug, DAY, "en"),
      },
    ];
    const content = buildWeeklyVideoReport({
      from: "2026-12-15",
      to: "2026-12-21",
      entries,
      baseUrl: BASE,
    });
    expect(content.totals).toEqual({ videos: 2, visits: 7, leads: 2 });
    expect(content.subject).toContain("2 video");
    expect(content.subject).toContain("7 ziyaret");
    expect(content.subject).toContain("2 kayıt");
    expect(content.html).toContain(niche.name);
    expect(content.html).toContain(`utm_campaign=${DAY}-tr`);
    expect(content.html).toContain("utm_campaign=" + DAY + "-en");
    expect(content.text).toContain("Ziyaret: 7 · Kayıt: 2");
    expect(content.html).not.toContain("https://aroless.tech");
  });

  it("pazartesi karne gönderilir; aynı hafta ikinci kez gönderilmez", async () => {
    seedQueue(draftsFor(DAY));
    await trackVideoVisit(`${DAY}-tr`, MONDAY);
    await trackVideoVisit(`${DAY}-tr`, MONDAY + 1);
    await trackVideoLead(`${DAY}-tr`, MONDAY + 2);

    vi.stubEnv("SOCIAL_APPROVAL_EMAIL", "sahip@ornek.test");
    const first = await runWeeklyVideoReport({ now: MONDAY, baseUrl: BASE });
    expect(first.ok).toBe(true);
    expect(first.sent).toBe(true);
    expect(first.videos).toBe(2);
    expect(first.from).toBe("2026-12-15");
    expect(first.to).toBe("2026-12-21");

    expect(mail.sent).toHaveLength(1);
    const email = mail.sent[0]!;
    expect(email.to).toBe("sahip@ornek.test");
    expect(email.subject).toContain("2 video");
    expect(email.html).toContain("Ziyaret");
    expect(email.html).toContain(`utm_campaign=${DAY}-tr`);
    expect(email.text).toContain("Toplam: 2 video, 2 ziyaret, 1 kayıt.");
    expect(h.state.store.get(VIDEO_REPORT_STATE_KEY)).toMatchObject({
      lastSentFor: "2026-12-15",
    });

    const again = await runWeeklyVideoReport({ now: MONDAY + 3600_000, baseUrl: BASE });
    expect(again.sent).toBe(false);
    expect(again.note).toContain("zaten gönderildi");
    expect(mail.sent).toHaveLength(1);
  });

  it("pazartesi dışında kendiliğinden gönderilmez; force ile gönderilir", async () => {
    seedQueue(draftsFor(DAY));
    vi.stubEnv("SOCIAL_APPROVAL_EMAIL", "sahip@ornek.test");
    const tuesday = await runWeeklyVideoReport({ now: TUESDAY, baseUrl: BASE });
    expect(tuesday.sent).toBe(false);
    expect(tuesday.note).toContain("pazartesi");
    expect(mail.sent).toHaveLength(0);

    const forced = await runWeeklyVideoReport({ now: TUESDAY, baseUrl: BASE, force: true });
    expect(forced.sent).toBe(true);
    expect(mail.sent).toHaveLength(1);
  });

  it("pencere dışındaki, reddedilen ve başarısız videolar karneye girmez", async () => {
    const old = draftsFor("2026-12-10");
    const current = draftsFor(DAY);
    const rejected = { ...current[0]!, id: `${DAY}-x`, status: "rejected" as const };
    const failed = { ...current[0]!, id: `${DAY}-y`, status: "failed" as const };
    seedQueue([...old, ...current, rejected, failed]);
    const res = await runWeeklyVideoReport({ now: MONDAY, baseUrl: BASE, force: true });
    expect(res.videos).toBe(2);
    expect(mail.sent).toHaveLength(1);
    expect(mail.sent[0]!.subject).toContain("2 video");
  });

  it("video yoksa karne gönderilmez ve hafta işaretlenmez", async () => {
    const res = await runWeeklyVideoReport({ now: MONDAY, baseUrl: BASE });
    expect(res.sent).toBe(false);
    expect(res.videos).toBe(0);
    expect(res.note).toContain("video yok");
    expect(mail.sent).toHaveLength(0);
    expect(h.state.store.has(VIDEO_REPORT_STATE_KEY)).toBe(false);
  });

  it("e-posta gönderilemezse hafta işaretlenmez; sonraki koşu yeniden dener", async () => {
    seedQueue(draftsFor(DAY));
    mail.fail = true;
    const failed = await runWeeklyVideoReport({ now: MONDAY, baseUrl: BASE });
    expect(failed.ok).toBe(false);
    expect(failed.sent).toBe(false);
    expect(failed.note).toContain("gönderilemedi");
    expect(h.state.store.has(VIDEO_REPORT_STATE_KEY)).toBe(false);

    mail.fail = false;
    const retry = await runWeeklyVideoReport({ now: MONDAY + 60_000, baseUrl: BASE });
    expect(retry.sent).toBe(true);
    expect(mail.sent).toHaveLength(1);
  });
});
