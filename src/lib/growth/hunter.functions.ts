import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { readGrowthState } from "./growth-state.server";
import {
  HUNTER_DAY_KEY,
  HUNTER_LAST_RUN_KEY,
  HUNTER_OPTOUT_KEY,
  HUNTER_STATE_KEY,
  hunterDailyEmailLimit,
  hunterDailyMax,
  hunterDailyTarget,
  hunterFromEmail,
  hunterOutreachEnabled,
  hunterSenderName,
  parseHunterDayState,
  parseHunterLastRun,
  parseHunterState,
  parseOptOutHashes,
  type Prospect,
} from "./hunter";

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (!error && data) return;
  try {
    const { isAdminAccount } = await import("@/lib/admin-identity.server");
    if (await isAdminAccount(context.userId)) return;
  } catch {
    /* kimlik doğrulama hatası aşağıdaki 403 ile kapanır (fail-closed) */
  }
  const err = new Error("Forbidden") as Error & { statusCode: number };
  err.statusCode = 403;
  throw err;
}

export type AdminHunterProspect = {
  id: string;
  source: string;
  community: string;
  author: string | null;
  title: string;
  snippet: string;
  url: string;
  score: number;
  language: string;
  angle: string;
  foundDay: string;
  contactEmail: string | null;
  contactSource: string | null;
  contactSite: string | null;
  status: string;
  emailedAt: string | null;
  followupDueAt: string | null;
  followupSentAt: string | null;
  note: string | null;
};

export type AdminHunterNotification = {
  id: string;
  title: string;
  body: string | null;
  read: boolean;
  created_at: string;
};

export type AdminHunterPanel = {
  day: string;
  newCount: number;
  target: number;
  dailyMax: number;
  targetReached: boolean;
  scanned: number;
  emailedToday: number;
  readyToday: number;
  followupsPending: number;
  optOuts: number;
  totalProspects: number;
  outreachEnabled: boolean;
  emailFrom: string;
  dailyEmailLimit: number;
  lastRun: {
    ok: boolean;
    day: string;
    found: number;
    newCount: number;
    emailed: number;
    followups: number;
    ready: number;
    digestSent: boolean;
    note: string | null;
    ranAt: string | null;
  } | null;
  prospects: AdminHunterProspect[];
  notifications: AdminHunterNotification[];
};

function toAdminProspect(p: Prospect): AdminHunterProspect {
  return {
    id: p.id,
    source: p.source,
    community: p.community,
    author: p.author,
    title: p.title,
    snippet: p.snippet,
    url: p.url,
    score: p.score,
    language: p.language,
    angle: p.angle,
    foundDay: p.foundDay,
    contactEmail: p.contactEmail,
    contactSource: p.contactSource,
    contactSite: p.contactSite,
    status: p.status,
    emailedAt: p.emailedAt ?? null,
    followupDueAt: p.followupDueAt ?? null,
    followupSentAt: p.followupSentAt ?? null,
    note: p.note ?? null,
  };
}

/** Admin paneli için Müşteri Avcısı özeti + son adaylar + admin bildirimleri. */
export const getAdminHunterPanel = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminHunterPanel> => {
    await assertAdmin(context);
    const now = Date.now();
    const day = new Date(now).toISOString().slice(0, 10);
    const env = process.env;

    const stateRaw = await readGrowthState<unknown>(HUNTER_STATE_KEY);
    const dayRaw = await readGrowthState<unknown>(HUNTER_DAY_KEY);
    const lastRaw = await readGrowthState<unknown>(HUNTER_LAST_RUN_KEY);
    const optOutRaw = await readGrowthState<unknown>(HUNTER_OPTOUT_KEY);

    const state = parseHunterState(stateRaw);
    const dayState = parseHunterDayState(dayRaw, day);
    const lastRun = parseHunterLastRun(lastRaw);
    const optOuts = parseOptOutHashes(optOutRaw);
    const target = hunterDailyTarget(env);
    const dailyMax = hunterDailyMax(env, target);

    const todayProspects = state.prospects.filter((p) => p.foundDay === day);
    const prospects = [...state.prospects]
      .sort((a, b) => {
        if (a.foundDay !== b.foundDay) return (b.foundDay || "").localeCompare(a.foundDay || "");
        if (b.score !== a.score) return b.score - a.score;
        return (b.createdAt || "").localeCompare(a.createdAt || "");
      })
      .slice(0, 120)
      .map(toAdminProspect);

    let notifications: AdminHunterNotification[] = [];
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data } = await supabaseAdmin
        .from("notifications")
        .select("id, title, body, read, created_at")
        .eq("type", "hunter_daily")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(10);
      notifications = ((data ?? []) as AdminHunterNotification[]).map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        read: !!n.read,
        created_at: n.created_at,
      }));
    } catch {
      notifications = [];
    }

    return {
      day,
      newCount: dayState.newCount,
      target,
      dailyMax,
      targetReached: dayState.newCount >= target,
      scanned: dayState.scanned,
      emailedToday: todayProspects.filter((p) => (p.emailedAt ?? "").slice(0, 10) === day).length,
      readyToday: todayProspects.filter((p) => p.status === "ready" || p.status === "new").length,
      followupsPending: state.prospects.filter(
        (p) =>
          p.status === "emailed" &&
          Boolean(p.emailTo) &&
          Boolean(p.followupDueAt) &&
          Date.parse(p.followupDueAt!) <= now,
      ).length,
      optOuts: optOuts.length,
      totalProspects: state.prospects.length,
      outreachEnabled: hunterOutreachEnabled(env),
      emailFrom: hunterFromEmail(env, hunterSenderName(env)),
      dailyEmailLimit: hunterDailyEmailLimit(env),
      lastRun: lastRun
        ? {
            ok: lastRun.ok,
            day: lastRun.day,
            found: lastRun.found,
            newCount: lastRun.newCount,
            emailed: lastRun.emailed,
            followups: lastRun.followups,
            ready: lastRun.ready,
            digestSent: lastRun.digestSent,
            note: lastRun.note,
            ranAt: lastRun.ranAt,
          }
        : null,
      prospects,
      notifications,
    };
  });

/** Admin panelinden elle Müşteri Avcısı koşusu (force + özet). */
export const runAdminHunterNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { runCustomerHunter } = await import("./hunter.server");
    return await runCustomerHunter({
      force: true,
      digest: "always",
      timeBudgetMs: 240_000,
    });
  });
