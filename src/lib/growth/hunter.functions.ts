import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { readGrowthState } from "./growth-state.server";
import {
  HUNTER_DAY_KEY,
  HUNTER_LAST_RUN_KEY,
  HUNTER_OPTOUT_KEY,
  HUNTER_STATE_KEY,
  SIGNUP_DAILY_TARGET,
  composeOutreach,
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
  type HunterMessage,
  type Prospect,
} from "./hunter";
import { buildMailtoUrl } from "./hunter-email";
import { signUnsubscribeToken, unsubscribeSecret, unsubscribeUrl } from "./unsubscribe";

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
  /** Mesajın gideceği bağlantı: iletişim sayfası varsa orası, yoksa paylaşım/video/ürün. */
  contactLink: string;
  /** Hazır mesaj taslağı (kopyala-yapıştır). */
  draftSubject: string;
  draftBody: string;
  /** E-posta varsa tek tıkla taslaklı mail bağlantısı. */
  mailtoUrl: string | null;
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
  /** Bugün Aroless'e gelen yeni kayıt sayısı (okunamadıysa null). */
  signupsToday: number | null;
  /** Günlük kayıt hedefi (varsayılan 150). */
  signupTarget: number;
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

async function countSignupsToday(now: number): Promise<number | null> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const day = new Date(now).toISOString().slice(0, 10);
    const { count, error } = await supabaseAdmin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .gte("created_at", `${day}T00:00:00.000Z`);
    if (error) return null;
    return typeof count === "number" && Number.isFinite(count) ? Math.max(0, count) : null;
  } catch {
    return null;
  }
}

function panelBaseUrl(env: Record<string, string | undefined>): string {
  const raw = (env["APP_URL"] ?? env["PUBLIC_APP_URL"] ?? env["VITE_APP_URL"] ?? "https://www.aroless.tech")
    .trim()
    .replace(/\/+$/, "");
  return raw || "https://www.aroless.tech";
}

function toAdminProspect(
  p: Prospect,
  draft: HunterMessage,
  mailtoUrl: string | null,
): AdminHunterProspect {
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
    contactLink: p.contactSite || p.url,
    draftSubject: draft.subject,
    draftBody: draft.body,
    mailtoUrl,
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
    const signupsToday = await countSignupsToday(now);

    const todayProspects = state.prospects.filter((p) => p.foundDay === day);
    const senderName = hunterSenderName(env);
    const baseUrl = panelBaseUrl(env);
    const secret = unsubscribeSecret(env);
    const sorted = [...state.prospects]
      .sort((a, b) => {
        if (a.foundDay !== b.foundDay) return (b.foundDay || "").localeCompare(a.foundDay || "");
        if (b.score !== a.score) return b.score - a.score;
        return (b.createdAt || "").localeCompare(a.createdAt || "");
      })
      .slice(0, 120);
    // Her aday için kopyala-yapıştır hazır mesaj taslağı. E-postası olan ve henüz
    // yazılmamış adaylara çıkış bağlantısı eklenir; tek tıkla mail bağlantısı da verilir.
    const prospects: AdminHunterProspect[] = await Promise.all(
      sorted.map(async (p) => {
        const needsEmail = p.status !== "emailed" && p.status !== "followup_sent";
        let unsub: string | undefined;
        if (p.contactEmail && needsEmail && secret) {
          try {
            const token = await signUnsubscribeToken(p.contactEmail, secret);
            unsub = unsubscribeUrl(baseUrl, p.contactEmail, token);
          } catch {
            /* imza atılamazsa taslak yine kopyalanabilir */
          }
        }
        const forEmail = Boolean(p.contactEmail && needsEmail);
        const message = composeOutreach(p, {
          baseUrl,
          senderName,
          forEmail: forEmail && Boolean(unsub),
          unsubscribeUrl: unsub,
        });
        const mailtoUrl = forEmail && p.contactEmail ? buildMailtoUrl(p.contactEmail, message) : null;
        return toAdminProspect(p, message, mailtoUrl);
      }),
    );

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
      signupsToday,
      signupTarget: SIGNUP_DAILY_TARGET,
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
