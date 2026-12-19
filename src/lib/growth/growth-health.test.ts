/**
 * /health BÜYÜME MOTORU BÖLÜMÜ TESTİ.
 *
 * Kilitlenen sözleşme: tek istekte takip kuyruğunda bekleyen kayıt sayısı, son
 * gönderim zamanı ve ÖLÇÜLMÜŞ radar satırı sayısı görünür. `estimated` radar
 * satırı sayılmaz. Migration yoksa /health çökmez; neden `note` alanında yazar.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Result = { data?: unknown; count?: number | null; error?: { message: string } | null };

type Call = { table: string; cols: string; opts?: { count?: string; head?: boolean }; filters: string[] };

const h = vi.hoisted(() => ({
  due: { count: 4, error: null } as Result,
  scheduled: { count: 9, error: null } as Result,
  last: { data: [{ followup_last_sent_at: "2026-12-18T06:00:00.000Z" }], error: null } as Result,
  radar: { data: [] as unknown[], error: null } as Result,
  calls: [] as Call[],
}));

function resolveQuery(table: string, info: Call): Result {
  h.calls.push({ table, cols: info.cols, opts: info.opts, filters: [...info.filters] });
  if (table === "calculator_leads") {
    if (info.cols.includes("followup_last_sent_at")) return h.last;
    if (info.opts?.head) {
      return info.filters.some((f) => f.startsWith("lte:")) ? h.due : h.scheduled;
    }
    return { data: [], error: null };
  }
  if (table === "radar_items") return h.radar;
  return { data: [], error: null };
}

const fakeClient = vi.hoisted(() => ({
  from(table: string) {
    const info: Call = { table, cols: "", filters: [] };
    const b: Record<string, unknown> = {
      select(cols: string, opts?: { count?: string; head?: boolean }) {
        info.cols = cols;
        info.opts = opts;
        return b;
      },
      is(c: string) {
        info.filters.push(`is:${c}`);
        return b;
      },
      not(c: string) {
        info.filters.push(`not:${c}`);
        return b;
      },
      lt(c: string) {
        info.filters.push(`lt:${c}`);
        return b;
      },
      lte(c: string) {
        info.filters.push(`lte:${c}`);
        return b;
      },
      gte(c: string) {
        info.filters.push(`gte:${c}`);
        return b;
      },
      order() {
        return b;
      },
      limit() {
        return b;
      },
      then(resolve: (v: Result) => unknown, reject: (e: unknown) => unknown) {
        return Promise.resolve(resolveQuery(table, info)).then(resolve, reject);
      },
    };
    return b;
  },
}));

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: fakeClient }));

import { growthHealth, GROWTH_HEALTH_LOOKBACK_DAYS } from "@/lib/growth/growth-health.server";

const NOW = Date.parse("2026-12-19T06:30:00Z");

const measuredRow = (day: string, source: string, momentum: number) => ({
  day,
  payload: { keyword: "neck fan", trend_source: source, trend_momentum_pct: momentum, series: [1, 2] },
});

beforeEach(() => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-key");
  h.due = { count: 4, error: null };
  h.scheduled = { count: 9, error: null };
  h.last = { data: [{ followup_last_sent_at: "2026-12-18T06:00:00.000Z" }], error: null };
  h.radar = {
    data: [
      measuredRow("2026-12-19", "google-trends", 12),
      measuredRow("2026-12-18", "wikipedia-views", 8),
      { day: "2026-12-18", payload: { keyword: "x", trend_source: "estimated", trend_momentum_pct: 99 } },
      { day: "2026-12-17", payload: null },
    ],
    error: null,
  };
  h.calls.length = 0;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("growthHealth — /health büyüme motoru bloğu", () => {
  it("bekleyen kayıt, açık seri, son gönderim ve ölçülmüş radar satırı sayısını döner", async () => {
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(true);
    expect(res.note).toBeNull();
    expect(res.followups).toEqual({
      pending: 4,
      scheduled: 9,
      lastSentAt: "2026-12-18T06:00:00.000Z",
      note: null,
    });
    expect(res.radar).toEqual({
      lookbackDays: GROWTH_HEALTH_LOOKBACK_DAYS,
      measuredRows: 2,
      latestDay: "2026-12-19",
      note: null,
    });

    // Kuyruk sorgusu doğru süzgeçlerle kurulmuş (çıkış yapan ve biten hariç).
    const queue = h.calls.find((c) => c.table === "calculator_leads" && c.opts?.head && c.filters.includes("lte:followup_next_at"));
    expect(queue).toBeTruthy();
    expect(queue!.filters).toEqual(
      expect.arrayContaining([
        "is:unsubscribed_at",
        "not:followup_next_at",
        "lt:followup_step",
        "lte:followup_next_at",
      ]),
    );
    const radarCall = h.calls.find((c) => c.table === "radar_items");
    expect(radarCall!.filters.some((f) => f.startsWith("gte:day"))).toBe(true);
  });

  it("estimated veya boş payload'lı satırlar ölçülmüş sayılmaz; hiç ölçüm yoksa latestDay null olur", async () => {
    h.radar = {
      data: [
        { day: "2026-12-19", payload: { trend_source: "estimated", trend_momentum_pct: 50 } },
        { day: "2026-12-19", payload: null },
      ],
      error: null,
    };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(true);
    expect(res.radar.measuredRows).toBe(0);
    expect(res.radar.latestDay).toBeNull();
  });

  it("migration uygulanmamışsa çökmez; neden note alanında yazar", async () => {
    h.due = { count: null, error: { message: 'column "followup_step" does not exist' } };
    h.scheduled = { count: null, error: { message: 'column "followup_step" does not exist' } };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(false);
    expect(res.followups.pending).toBeNull();
    expect(res.followups.scheduled).toBeNull();
    expect(res.followups.note).toContain("followup_step");
    // Radar tarafı yine okunur.
    expect(res.radar.measuredRows).toBe(2);
  });

  it("radar okunamazsa measuredRows null olur ve neden yazılır", async () => {
    h.radar = { data: null, error: { message: "permission denied" } };
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(false);
    expect(res.radar.measuredRows).toBeNull();
    expect(res.radar.note).toContain("Radar satırları okunamadı");
    expect(res.followups.pending).toBe(4);
  });

  it("Supabase yapılandırılmamışsa hızlı ve açık bir note döner", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    const res = await growthHealth({ now: NOW });
    expect(res.ok).toBe(false);
    expect(res.note).toContain("eksik");
    expect(res.followups.pending).toBeNull();
    expect(res.radar.measuredRows).toBeNull();
    expect(h.calls).toHaveLength(0);
  });
});
