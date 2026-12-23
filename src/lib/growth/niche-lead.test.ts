/**
 * Niş sayfası e-posta kayıt formu testleri (sahte DB + sahte e-posta).
 *
 * Kilitlenen sözleşme:
 *  - Kayıt `calculator_leads` tablosuna `calculator = 'niche'` olarak yazılır.
 *  - Kayıt, mevcut 4 adımlı takip serisine girer; gün 0 e-postası hemen denenir
 *    ve e-postadaki bağlantı o nişin sayfasına gider.
 *  - Aynı adres ikinci kez kaydolursa seri sıfırlanmaz, e-posta tekrar gitmez.
 *  - Çıkış yapmış adrese e-posta gitmez; DB hatası çökertmez.
 *  - Geçersiz slug adrese yazılmaz; güvenli hub yoluna düşer.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type LeadRow = {
  email: string;
  calculator: string;
  locale: string;
  inputs: Record<string, unknown>;
  result: Record<string, unknown>;
  source_path: string | null;
  followup_step: number;
  followup_next_at: string | null;
  followup_started_at: string | null;
  followup_last_sent_at: string | null;
  unsubscribed_at: string | null;
  updated_at?: string;
};

const h = vi.hoisted(() => {
  const rows: LeadRow[] = [];
  const growthStore = new Map<string, unknown>();
  const state = { rows, growthStore, dbError: null as string | null };
  const key = (r: { email: string; calculator: string }) => `${r.email}::${r.calculator}`;

  const growthClient = {
    select(_cols: string) {
      const info: { key?: string } = {};
      const builder = {
        eq(_col: string, value: string) {
          info.key = value;
          return builder;
        },
        maybeSingle() {
          const has = info.key !== undefined && growthStore.has(info.key);
          return Promise.resolve({
            data: has ? { payload: growthStore.get(info.key!) } : null,
            error: null,
          });
        },
      };
      return builder;
    },
    upsert(row: { key: string; payload: unknown }) {
      growthStore.set(row.key, row.payload);
      return Promise.resolve({ error: null });
    },
  };

  const client = {
    from(table: string) {
      if (table === "growth_state") return growthClient;
      if (table !== "calculator_leads") throw new Error(`unexpected table: ${table}`);
      return {
        upsert(row: Partial<LeadRow>) {
          if (state.dbError) return Promise.resolve({ error: { message: state.dbError } });
          const full = row as LeadRow;
          const existing = rows.find((r) => key(r) === key(full));
          if (existing) Object.assign(existing, row);
          else {
            const defaults: Partial<LeadRow> = {
              followup_step: 0,
              followup_next_at: null,
              followup_started_at: null,
              followup_last_sent_at: null,
              unsubscribed_at: null,
              result: {},
            };
            rows.push(Object.assign({}, defaults, row) as LeadRow);
          }
          return Promise.resolve({ error: null });
        },
        select(_cols: string) {
          const filters: [string, unknown][] = [];
          let max = 1000;
          const builder = {
            eq(col: string, value: unknown) {
              filters.push([col, value]);
              return builder;
            },
            limit(n: number) {
              max = n;
              return builder;
            },
            then(
              resolve: (value: { data: unknown[]; error: null }) => void,
              reject?: (reason: unknown) => void,
            ) {
              const data = rows
                .filter((r) => filters.every(([c, v]) => r[c as keyof LeadRow] === v))
                .slice(0, max)
                .map((r) => ({ ...r }));
              return Promise.resolve({ data, error: null }).then(resolve, reject);
            },
          };
          return builder;
        },
        update(patch: Partial<LeadRow>) {
          const filters: [string, unknown][] = [];
          const builder = {
            eq(col: string, value: unknown) {
              filters.push([col, value]);
              return builder;
            },
            is(col: string, value: unknown) {
              filters.push([col, value]);
              return builder;
            },
            then(
              resolve: (value: { error: null }) => void,
              reject?: (reason: unknown) => void,
            ) {
              for (const r of rows) {
                if (filters.every(([c, v]) => r[c as keyof LeadRow] === v)) Object.assign(r, patch);
              }
              return Promise.resolve({ error: null }).then(resolve, reject);
            },
          };
          return builder;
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

import { subscribeNicheLead } from "./niche-lead.server";
import { NICHE_LEAD_CALCULATOR, nicheLeadInputs, nicheLeadPath, safeNicheSlug } from "./niche-lead";
import { buildFollowupEmail } from "./followup-email";
import { nextGapDaysAfter } from "./followup";
import { GROWTH_NICHES } from "./niches";

const NOW = Date.parse("2026-12-20T09:00:00Z");
const BASE = "https://ornek.test";
const niche = GROWTH_NICHES[0]!;

beforeEach(() => {
  h.state.rows.length = 0;
  h.state.growthStore.clear();
  h.state.dbError = null;
  mail.sent.length = 0;
  mail.fail = false;
  vi.stubEnv("UNSUBSCRIBE_SECRET", "test-secret");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("niş kaydı yardımcıları (saf)", () => {
  it("geçersiz slug kabul edilmez, güvenli yola düşer", () => {
    expect(safeNicheSlug(niche.slug)).toBe(niche.slug);
    expect(safeNicheSlug("../baska")).toBeNull();
    expect(safeNicheSlug("")).toBeNull();
    expect(safeNicheSlug("buyuk-harf")).toBe("buyuk-harf");
    expect(safeNicheSlug("Ürün")).toBeNull();
    expect(nicheLeadPath({ niche: niche.slug })).toBe(`/kazanan-urun/${niche.slug}`);
    expect(nicheLeadPath({ niche: "../kotu" })).toBe("/kazanan-urun");
    expect(nicheLeadPath({})).toBe("/kazanan-urun");
  });

  it("inputs gövdesi slug ve görünen adı sınırlı tutar", () => {
    expect(nicheLeadInputs({ slug: niche.slug, name: niche.name })).toEqual({
      niche: niche.slug,
      nicheName: niche.name,
    });
    expect(nicheLeadInputs({ slug: "../x", name: "ad" })).toEqual({ niche: "", nicheName: "ad" });
    expect(nicheLeadInputs({ slug: niche.slug, name: niche.name }, "2026-12-21-tr")).toEqual({
      niche: niche.slug,
      nicheName: niche.name,
      video: "2026-12-21-tr",
    });
    expect(nicheLeadInputs({ slug: niche.slug, name: niche.name }, "../kotu")).toEqual({
      niche: niche.slug,
      nicheName: niche.name,
    });
    expect(
      nicheLeadInputs({ slug: niche.slug, name: "a".repeat(300) }).nicheName.length,
    ).toBe(120);
  });
});

describe("niş takip e-postası içeriği", () => {
  const args = {
    calculator: NICHE_LEAD_CALCULATOR,
    locale: "tr",
    inputs: { niche: niche.slug, nicheName: niche.name },
    result: {},
    baseUrl: `${BASE}/`,
  };

  it("gün 0 e-postası niş adını ve o nişin sayfasını içerir", () => {
    const mail = buildFollowupEmail({ ...args, step: 0 });
    expect(mail.subject).toContain(niche.name);
    expect(mail.html).toContain(`${BASE}/kazanan-urun/${niche.slug}`);
    expect(mail.text).toContain(`${BASE}/kazanan-urun/${niche.slug}`);
    expect(mail.html).toContain("Takip edilen niş");
    // Hesaplayıcı özeti (Girdiler/Sonuç) niş e-postasına yazılmaz.
    expect(mail.html).not.toContain("Girdiler");
  });

  it("4 adımda da sabit domain yazılmaz, çıkış bağlantısı verilirse eklenir", () => {
    for (let step = 0; step < 4; step += 1) {
      const mail = buildFollowupEmail({
        ...args,
        step,
        unsubscribeUrl: `${BASE}/api/unsubscribe?e=a%40b.com&t=abc`,
      });
      expect(mail.subject.length).toBeGreaterThan(5);
      expect(mail.html).toContain(`${BASE}/api/unsubscribe`);
      expect(mail.text).toContain(`${BASE}/api/unsubscribe`);
      expect(mail.html).not.toContain("https://aroless.tech/tools");
    }
  });

  it("geçersiz slug e-postada adrese yazılmaz", () => {
    const bad = buildFollowupEmail({
      ...args,
      inputs: { niche: "../../kotu", nicheName: "Deneme" },
      step: 0,
    });
    expect(bad.html).not.toContain("kotu");
    expect(bad.html).toContain(`${BASE}/kazanan-urun"`);
  });

  it("diğer dillerde de niş metni kullanılır", () => {
    const en = buildFollowupEmail({ ...args, locale: "en", step: 0 });
    const es = buildFollowupEmail({ ...args, locale: "es", step: 0 });
    expect(en.subject).toContain("Niche analysis");
    expect(es.subject).toContain("Análisis de nicho");
    expect(en.html).toContain("Tracked niche");
  });
});

describe("niş kaydı → takip serisi", () => {
  it("yeni kayıt tabloya 'niche' olarak yazılır ve gün 0 e-postası gönderilir", async () => {
    const res = await subscribeNicheLead(
      {
        email: "  Ziyaretci@Ornek.COM ",
        slug: niche.slug,
        name: niche.name,
        sourcePath: `/kazanan-urun/${niche.slug}`,
      },
      { baseUrl: BASE, now: NOW },
    );
    expect(res).toEqual({ ok: true, series: "sent" });

    expect(h.state.rows).toHaveLength(1);
    const row = h.state.rows[0]!;
    expect(row.email).toBe("ziyaretci@ornek.com");
    expect(row.calculator).toBe("niche");
    expect(row.locale).toBe("tr");
    expect(row.inputs).toEqual({ niche: niche.slug, nicheName: niche.name });
    expect(row.result).toEqual({});
    expect(row.source_path).toBe(`/kazanan-urun/${niche.slug}`);
    expect(row.followup_started_at).toBe(new Date(NOW).toISOString());
    expect(row.followup_step).toBe(1);
    expect(Date.parse(row.followup_next_at!)).toBe(NOW + nextGapDaysAfter(0)! * 86_400_000);

    expect(mail.sent).toHaveLength(1);
    const sent = mail.sent[0]!;
    expect(sent.to).toBe("ziyaretci@ornek.com");
    expect(sent.subject).toContain(niche.name);
    expect(sent.html).toContain(`${BASE}/kazanan-urun/${niche.slug}`);
    expect(sent.html).toContain(`${BASE}/api/unsubscribe?e=ziyaretci%40ornek.com&amp;t=`);
  });

  it("aynı adres ikinci kez kaydolursa seri sıfırlanmaz, e-posta tekrar gitmez", async () => {
    const input = { email: "a@b.com", slug: niche.slug, name: niche.name };
    await subscribeNicheLead(input, { baseUrl: BASE, now: NOW });
    const res = await subscribeNicheLead(input, { baseUrl: BASE, now: NOW + 60_000 });
    expect(res).toEqual({ ok: true, series: "already_started" });
    expect(mail.sent).toHaveLength(1);
    expect(h.state.rows).toHaveLength(1);
    expect(h.state.rows[0]!.followup_step).toBe(1);
  });

  it("çıkış yapmış adrese e-posta gitmez ve çıkış kaydı korunur", async () => {
    await subscribeNicheLead(
      { email: "cikan@ornek.com", slug: niche.slug, name: niche.name },
      { baseUrl: BASE, now: NOW },
    );
    mail.sent.length = 0;
    h.state.rows[0]!.unsubscribed_at = "2026-12-20T10:00:00.000Z";
    const res = await subscribeNicheLead(
      { email: "cikan@ornek.com", slug: niche.slug, name: niche.name },
      { baseUrl: BASE, now: NOW + 120_000 },
    );
    expect(res).toEqual({ ok: true, series: "skipped" });
    expect(mail.sent).toHaveLength(0);
    expect(h.state.rows[0]!.unsubscribed_at).toBe("2026-12-20T10:00:00.000Z");
  });

  it("e-posta gönderilemezse kayıt 0. adımda kalır (cron yeniden dener)", async () => {
    mail.fail = true;
    const res = await subscribeNicheLead(
      { email: "kuyruk@ornek.com", slug: niche.slug, name: niche.name },
      { baseUrl: BASE, now: NOW },
    );
    expect(res).toEqual({ ok: true, series: "queued" });
    const row = h.state.rows[0]!;
    expect(row.followup_step).toBe(0);
    expect(Date.parse(row.followup_next_at!)).toBe(NOW);
    expect(row.followup_last_sent_at).toBeNull();
  });

  it("DB hatası çökertmez; ok false döner ve e-posta gönderilmez", async () => {
    h.state.dbError = "check constraint violated";
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await subscribeNicheLead(
      { email: "hata@ornek.com", slug: niche.slug, name: niche.name },
      { baseUrl: BASE, now: NOW },
    );
    expect(res.ok).toBe(false);
    expect(mail.sent).toHaveLength(0);
    // Log satırına e-posta adresi yazılmaz.
    for (const call of spy.mock.calls) {
      expect(call.join(" ")).not.toContain("hata@ornek.com");
    }
    spy.mockRestore();
  });

  it("video etiketiyle gelen kayıt inputs.video'ya yazılır ve videonun kayıt sayacı artar", async () => {
    const video = "2026-12-20-tr";
    const res = await subscribeNicheLead(
      { email: "video@ornek.com", slug: niche.slug, name: niche.name, video },
      { baseUrl: BASE, now: NOW },
    );
    expect(res).toEqual({ ok: true, series: "sent" });
    expect(h.state.rows[0]!.inputs).toEqual({
      niche: niche.slug,
      nicheName: niche.name,
      video,
    });
    const stats = h.state.growthStore.get("growth:social:video-stats:v1") as {
      drafts: Record<string, { visits: number; leads: number }>;
    };
    expect(stats.drafts[video]).toMatchObject({ visits: 0, leads: 1 });

    // Aynı adres ikinci kez: seri zaten başlamış → kayıt sayacı tekrar artmaz.
    await subscribeNicheLead(
      { email: "video@ornek.com", slug: niche.slug, name: niche.name, video },
      { baseUrl: BASE, now: NOW + 60_000 },
    );
    const again = h.state.growthStore.get("growth:social:video-stats:v1") as {
      drafts: Record<string, { leads: number }>;
    };
    expect(again.drafts[video]!.leads).toBe(1);
  });

  it("geçersiz e-posta reddedilir ve hiçbir şey yazılmaz", async () => {
    const res = await subscribeNicheLead(
      { email: "yok", slug: niche.slug, name: niche.name },
      { baseUrl: BASE, now: NOW },
    );
    expect(res).toEqual({ ok: false, series: "skipped" });
    expect(h.state.rows).toHaveLength(0);
    expect(mail.sent).toHaveLength(0);
  });
});
