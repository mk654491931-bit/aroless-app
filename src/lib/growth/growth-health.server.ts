/**
 * BÜYÜME MOTORU — `/health` teşhis bloğu.
 *
 * AMAÇ: Canlıda "takip e-postaları gidiyor mu, niş sayfaları doluyor mu?"
 * sorusunun TEK istekle cevabı. Sır içermez: yalnız sayaç ve zaman damgası.
 *
 * GÖSTERİLENLER:
 *  - cron                : zamanlanmış iş sırlarının yalnız ADLARI (`CRON_SECRET` /
 *                          `JOB_WORKER_SECRET`), `vercelCronReady` (Vercel'in otomatik
 *                          günlük cron'u için `CRON_SECRET` tanımlı mı). Değer yazılmaz.
 *  - followups.pending   : zamanı gelmiş, gönderilmeyi bekleyen kayıt sayısı
 *  - followups.scheduled : açık serideki tüm kayıtlar (ileri tarihli dahil)
 *  - followups.lastSentAt: son başarılı takip e-postası zamanı
 *  - radar.measuredRows  : son 21 gündeki ÖLÇÜLMÜŞ radar satırı sayısı
 *                          (google-trends / wikipedia-views; `estimated` sayılmaz)
 *  - radar.latestDay     : en yeni ölçülmüş satırın günü
 *  - seo.searchConsole   : yapılandırıldı mı, eksik env adları, son veri çekimi
 *                          (fetchedAt), kaç sayfa ve kaç gerçek arama sorgusu var
 *  - seo.indexNow        : yapılandırıldı mı, eksik env adları, son gönderim
 *                          zamanı (lastSubmittedAt) ve SON gönderimde bildirilen
 *                          adres sayısı (lastSubmittedCount)
 *  - social              : Instagram Reels taslak durumu: teslim yolu (mode:
 *                          `instagram` bağlıysa, değilse `manual` = videolar
 *                          e-posta ile sana gelir), onay bekleyen taslak
 *                          sayısı (awaitingApproval), son paylaşım zamanı
 *                          (lastPublishedAt), son hata notu (lastErrorNote),
 *                          eksik env adları (missing) ve Instagram jetonunun
 *                          tahmini kalan günü (instagram.tokenDaysLeft)
 *                          (jeton değeri asla okunmaz/yazılmaz; yalnız özeti)
 *                          Instagram env'leri boşsa `manual` mod geçerlidir;
 *                          bu durum hata değildir ve `ok` değerini düşürmez.
 *  - dailyProduct        : günlük yükselen/kârlı ürün e-postası: bugüne kadar
 *                          gönderilen farklı ürün sayısı (sentCount), son
 *                          gönderilen ürün (lastProduct), tarihi (lastSentDay),
 *                          bugün gönderildi mi (sentToday) ve son koşunun özeti
 *                          (lastRun: gün, gönderim oldu mu, AI kullanıldı mı).
 *                          Mail gelmediyse neden `note` alanında yazar; notdaki
 *                          e-posta adresleri ve sır değerleri maskelenir.
 *  - hunter              : Müşteri Avcısı (günlük müşteri adayı bulma): bugünkü
 *                          ve toplam aday sayısı (prospectsToday/prospectsTotal),
 *                          bugün otomatik e-posta giden aday sayısı (emailedToday),
 *                          elle yanıt bekleyen aday sayısı (readyToday) ve son
 *                          koşunun özeti (bulunan, seçilen, gönderilen, takip,
 *                          özet e-postası gitti mi). E-posta yoksa neden `note`.
 *
 * Hata fırlatmaz. Tablo/sütun yoksa (migration bekliyor) veya Supabase yoksa
 * `ok: false` + `note` döner; /health yine 200 verir, neden ADIYLA yazılır.
 */

import { createHash } from "node:crypto";
import type { Database } from "@/integrations/supabase/types";
import { cronConfigured, cronSecretNames } from "@/lib/cron-auth";
import { FOLLOWUP_STEP_COUNT } from "./followup";
import { parseMeasuredEvidence } from "./niche-page";
import {
  GSC_QUERY_STATE_KEY,
  parseSeoSnapshot,
  summarizeSeoSnapshot,
} from "./search-console";
import { INDEXNOW_STATE_KEY, parseIndexNowState } from "./indexnow";
import { gscConfigStatus, indexNowConfigStatus } from "./seo-growth.server";
import { SOCIAL_STATE_KEY, parseSocialQueue, socialApprovalSecret } from "./social-post";
import type { SocialDraft } from "./social-post";
import {
  DAILY_PRODUCT_LAST_RUN_KEY,
  DAILY_PRODUCT_STATE_KEY,
  parseDailyProductHistory,
  parseDailyProductLastRun,
  sentToday,
} from "./daily-product";
import {
  HUNTER_LAST_RUN_KEY,
  HUNTER_STATE_KEY,
  SIGNUP_DAILY_TARGET,
  parseHunterLastRun,
  parseHunterState,
} from "./hunter";
import {
  INSTAGRAM_TOKEN_ISSUED_AT_ENV,
  INSTAGRAM_TOKEN_STATE_KEY,
  estimateInstagramTokenRemainingDays,
  instagramConfigStatus,
  parseInstagramTokenIssuedAt,
  parseInstagramTokenState,
  redactSecret,
  tokenFingerprint,
  type InstagramTokenState,
} from "./instagram";
import { json2VideoConfigStatus } from "./video-render.server";

export const GROWTH_HEALTH_LOOKBACK_DAYS = 21;

export type GrowthHealth = {
  ok: boolean;
  /** Zamanlanmış iş sırları: yalnız ADLAR ve kısa parmak izleri (değer asla yazılmaz). */
  cron: {
    configured: boolean;
    secrets: string[];
    /** Sır başına SHA-256'nın ilk 8 hanesi; yerelde aynı değerle karşılaştırmak için. */
    fingerprints: Record<string, string>;
    /** Vercel'in otomatik günlük cron'u yalnız CRON_SECRET adlı değişkeni gönderir. */
    vercelCronReady: boolean;
  };
  followups: {
    /** Zamanı gelmiş, gönderilmeyi bekleyen kayıt sayısı. */
    pending: number | null;
    /** Açık serideki tüm kayıtlar (ileri tarihli adımlar dahil). */
    scheduled: number | null;
    /** Son başarılı takip e-postası zamanı (ISO) ya da null. */
    lastSentAt: string | null;
    note: string | null;
  };
  radar: {
    lookbackDays: number;
    /** Son 21 gündeki ölçülmüş (google-trends / wikipedia-views) satır sayısı. */
    measuredRows: number | null;
    /** En yeni ölçülmüş satırın günü (YYYY-MM-DD) ya da null. */
    latestDay: string | null;
    note: string | null;
  };
  seo: {
    ok: boolean;
    searchConsole: {
      configured: boolean;
      /** Eksik ortam değişkenlerinin ADLARI (değer yok). */
      missing: string[];
      /** Son başarılı veri çekimi (ISO) ya da hiç çekilmediyse null. */
      fetchedAt: string | null;
      /** Sorgu verisi bağlanan niş sayfası sayısı. */
      pages: number | null;
      /** Bu sayfalardaki toplam gerçek arama sorgusu sayısı. */
      queries: number | null;
      note: string | null;
    };
    indexNow: {
      configured: boolean;
      missing: string[];
      /** Son başarılı IndexNow gönderimi (ISO) ya da hiç gönderilmediyse null. */
      lastSubmittedAt: string | null;
      /**
       * Son başarılı gönderimde IndexNow'a bildirilen adres sayısı.
       * Kayıtlı tüm adresler değildir; eski kayıtta bu alan yoksa null olur.
       */
      lastSubmittedCount: number | null;
      note: string | null;
    };
    note: string | null;
  };
  social: {
    ok: boolean;
    /** `instagram`: onayla Instagram'a gider; `manual`: video e-posta ile sana gelir, sen paylaşırsın. */
    mode: "instagram" | "manual";
    /** Video + (Instagram bağlıysa) onay sırrı için eksik ortam değişkeni ADLARI. */
    missing: string[];
    instagram: {
      configured: boolean;
      missing: string[];
      /** Tahmini kalan gün; 0 = tahmini süre doldu. Bilinmiyorsa null. */
      tokenDaysLeft: number | null;
      /** Tahmini bitiş zamanı (ISO) ya da bilinmiyorsa null. */
      tokenExpiresAt: string | null;
      /** Tahminin dayandığı tarih: issued-at (env) | first-seen | unknown. */
      tokenEstimateBasis: "issued-at" | "first-seen" | "unknown";
      /** Kalan gün hesaplanamadıysa ya da tahmini süre dolduysa açıklama. */
      tokenNote: string | null;
      note: string | null;
    };
    video: {
      configured: boolean;
      missing: string[];
      note: string | null;
    };
    /** Onay bekleyen (video hazır, `pending`) taslak sayısı. */
    awaitingApproval: number | null;
    /** Son paylaşılan taslağın zamanı (ISO) ya da hiç paylaşılmadıysa null. */
    lastPublishedAt: string | null;
    /** En son taslak hata notu (taslak kimliğiyle) ya da yoksa null. */
    lastErrorNote: string | null;
    note: string | null;
  };
  dailyProduct: {
    ok: boolean;
    /** Bugüne kadar e-posta ile gönderilen farklı ürün sayısı. */
    sentCount: number | null;
    /** Son gönderilen ürünün adı (yoksa null). */
    lastProduct: string | null;
    /** Son gönderimin günü (YYYY-MM-DD, UTC). */
    lastSentDay: string | null;
    /** Bugünün ürünü gönderildi mi? (bugünkü koşu yoksa false.) */
    sentToday: boolean | null;
    /** Son koşu özeti: gün, o günün ürünü gönderildi mi, AI kullanıldı mı, zaman. */
    lastRun: {
      day: string;
      sentToday: boolean;
      generated: boolean;
      ranAt: string | null;
    } | null;
    /** Mail gelmediyse neden (son koşunun notu) ya da durum okuma hatası. */
    note: string | null;
  };
  hunter: {
    ok: boolean;
    /** Bugün bulunan aday sayısı. */
    prospectsToday: number | null;
    /** Kuyruktaki toplam aday sayısı. */
    prospectsTotal: number | null;
    /** Bugün otomatik e-posta gönderilen aday sayısı. */
    emailedToday: number | null;
    /** Bugün bulunup elle yanıt bekleyen aday sayısı. */
    readyToday: number | null;
    /** Bugün Aroless'e gelen yeni kayıt sayısı (okunamadıysa null). */
    signupsToday: number | null;
    /** Günlük kayıt hedefi (varsayılan 150). */
    signupTarget: number;
    /** Son koşu özeti. */
    lastRun: {
      day: string;
      found: number;
      newCount: number;
      emailed: number;
      followups: number;
      ready: number;
      digestSent: boolean;
      ranAt: string | null;
    } | null;
    /** Özet gönderilemediyse ya da durum okuma hatası varsa nedeni. */
    note: string | null;
  };
  note: string | null;
};

type Client = typeof import("@/integrations/supabase/client.server").supabaseAdmin;

type TokenHealth = {
  tokenDaysLeft: number | null;
  tokenExpiresAt: string | null;
  tokenEstimateBasis: "issued-at" | "first-seen" | "unknown";
  tokenNote: string | null;
};

async function instagramTokenHealth(
  env: Record<string, string | undefined>,
  state: InstagramTokenState,
  now: number,
): Promise<TokenHealth> {
  const token = String(env["INSTAGRAM_ACCESS_TOKEN"] ?? "").trim();
  if (!token) {
    return {
      tokenDaysLeft: null,
      tokenExpiresAt: null,
      tokenEstimateBasis: "unknown",
      tokenNote: null,
    };
  }
  const issuedAt = parseInstagramTokenIssuedAt(env[INSTAGRAM_TOKEN_ISSUED_AT_ENV]);
  let firstSeenAt: string | null = null;
  // Kayıt başka bir jetona aitse (hash tutmuyorsa) ilk görülme tarihi kullanılmaz.
  if (state.firstSeenAt && state.tokenHash) {
    const hash = await tokenFingerprint(token);
    if (state.tokenHash === hash) firstSeenAt = state.firstSeenAt;
  }
  const est = estimateInstagramTokenRemainingDays({ issuedAt, firstSeenAt, now });
  let tokenNote: string | null = null;
  if (est.daysLeft === null) {
    tokenNote =
      state.firstSeenAt !== null
        ? "Jeton son kayıttan farklı; tahmini kalan gün sonraki sosyal işten sonra görünür (ya da INSTAGRAM_TOKEN_ISSUED_AT gir)."
        : "Jetonun ilk görülme zamanı kayıtlı değil; tahmini kalan gün için sonraki sosyal işi bekle ya da INSTAGRAM_TOKEN_ISSUED_AT gir.";
  } else if (est.daysLeft <= 0) {
    tokenNote = "Tahmini jeton süresi doldu; Instagram jetonunu yenile.";
  }
  return {
    tokenDaysLeft: est.daysLeft,
    tokenExpiresAt: est.expiresAt,
    tokenEstimateBasis: est.basis,
    tokenNote,
  };
}

/** Taslaklardaki en güncel hata notu; token/anahtar değerleri silinir. */
function latestSocialError(
  drafts: readonly SocialDraft[],
  env: Record<string, string | undefined>,
): string | null {
  let latest: { at: string; text: string } | null = null;
  for (const d of drafts) {
    const note = typeof d.note === "string" ? d.note.trim() : "";
    if (!note) continue;
    const at = d.decidedAt ?? d.publishedAt ?? d.createdAt ?? "";
    if (!latest || at >= latest.at) latest = { at, text: `${d.id}: ${note}` };
  }
  if (!latest) return null;
  const igToken = String(env["INSTAGRAM_ACCESS_TOKEN"] ?? "").trim();
  const j2vKey = String(env["JSON2VIDEO_API_KEY"] ?? "").trim();
  return redactSecret(redactSecret(latest.text, igToken), j2vKey).slice(0, 240);
}

/** /health notunu güvenli hâle getirir: sır değerleri silinir, e-posta adresleri maskelenir. */
function safeDailyNote(text: string, env: Record<string, string | undefined>): string {
  let out = String(text ?? "");
  for (const name of [
    "CRON_SECRET",
    "JOB_WORKER_SECRET",
    "RESEND_API_KEY",
    "RESEND_API_KEY_2",
    "RESEND_API_KEY_3",
    "AWS_SECRET_ACCESS_KEY",
    "JSON2VIDEO_API_KEY",
    "INSTAGRAM_ACCESS_TOKEN",
    "SUPABASE_SERVICE_ROLE_KEY",
  ]) {
    out = redactSecret(out, String(env[name] ?? "").trim() || null);
  }
  // /health herkese açık olabilir: e-posta adresleri açıkta yazılmaz.
  out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "***@***");
  return out.slice(0, 300);
}

async function readClient(): Promise<Client | null> {
  if (String(process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "").trim()) {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      return supabaseAdmin;
    } catch {
      /* servis istemcisi kurulamadı → anon yedek */
    }
  }
  const url = (process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "").trim();
  const key = (
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
    ""
  ).trim();
  if (!url || !key) return null;
  try {
    const { createClient } = await import("@supabase/supabase-js");
    return createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    }) as unknown as Client;
  } catch {
    return null;
  }
}

function short(message: unknown, max = 140): string {
  const text = typeof message === "string" ? message : message instanceof Error ? message.message : "";
  return text.replace(/\s+/g, " ").trim().slice(0, max) || "bilinmeyen hata";
}

export async function growthHealth(opts: { now?: number } = {}): Promise<GrowthHealth> {
  const now = opts.now ?? Date.now();
  const env = process.env;
  const gscStatus = gscConfigStatus(env);
  const indexNowStatus = indexNowConfigStatus(env);
  const igStatus = instagramConfigStatus(env);
  const videoStatus = json2VideoConfigStatus(env);
  // Elle paylaşım modunda (Instagram bağlı değil) onay imzasına gerek yoktur.
  const manualMode = !igStatus.configured;
  const approvalMissing = !manualMode && socialApprovalSecret(env) === null;
  const socialMissing = [
    ...videoStatus.missing,
    ...(approvalMissing ? ["SOCIAL_APPROVAL_SECRET"] : []),
  ];
  const approvalNote = approvalMissing
    ? "Onay sırrı tanımlı değil: SOCIAL_APPROVAL_SECRET (veya CRON_SECRET / JOB_WORKER_SECRET) eksik."
    : null;
  const tokenBase = await instagramTokenHealth(env, { tokenHash: null, firstSeenAt: null }, now);
  let socialReadNote: string | null = null;
  const cronSecrets = cronSecretNames(env);
  const cronFingerprints: Record<string, string> = {};
  for (const name of cronSecrets) {
    const value = String(env[name as "CRON_SECRET" | "JOB_WORKER_SECRET"] ?? "").trim();
    cronFingerprints[name] = createHash("sha256").update(value, "utf8").digest("hex").slice(0, 8);
  }
  const out: GrowthHealth = {
    ok: false,
    cron: {
      configured: cronConfigured(env),
      secrets: cronSecrets,
      fingerprints: cronFingerprints,
      vercelCronReady: Boolean(String(env["CRON_SECRET"] ?? "").trim()),
    },
    followups: { pending: null, scheduled: null, lastSentAt: null, note: null },
    radar: { lookbackDays: GROWTH_HEALTH_LOOKBACK_DAYS, measuredRows: null, latestDay: null, note: null },
    seo: {
      ok: false,
      searchConsole: {
        configured: gscStatus.configured,
        missing: gscStatus.missing,
        fetchedAt: null,
        pages: null,
        queries: null,
        note: gscStatus.configured
          ? null
          : `Search Console yapılandırılmadı: eksik ${gscStatus.missing.join(", ")}.`,
      },
      indexNow: {
        configured: indexNowStatus.configured,
        missing: indexNowStatus.missing,
        lastSubmittedAt: null,
        lastSubmittedCount: null,
        note: indexNowStatus.configured ? null : indexNowStatus.note,
      },
      note: null,
    },
    social: {
      ok: false,
      mode: manualMode ? "manual" : "instagram",
      missing: socialMissing,
      instagram: {
        configured: igStatus.configured,
        missing: igStatus.missing,
        tokenDaysLeft: tokenBase.tokenDaysLeft,
        tokenExpiresAt: tokenBase.tokenExpiresAt,
        tokenEstimateBasis: tokenBase.tokenEstimateBasis,
        tokenNote: tokenBase.tokenNote,
        // Instagram bağlı değilse bu bir hata değildir: videolar e-posta ile gelir.
        note: manualMode ? null : igStatus.note,
      },
      video: {
        configured: videoStatus.configured,
        missing: videoStatus.missing,
        note: videoStatus.note,
      },
      awaitingApproval: null,
      lastPublishedAt: null,
      lastErrorNote: null,
      note: null,
    },
    dailyProduct: {
      ok: false,
      sentCount: null,
      lastProduct: null,
      lastSentDay: null,
      sentToday: null,
      lastRun: null,
      note: null,
    },
    hunter: {
      ok: false,
      prospectsToday: null,
      prospectsTotal: null,
      emailedToday: null,
      readyToday: null,
      signupsToday: null,
      signupTarget: SIGNUP_DAILY_TARGET,
      lastRun: null,
      note: null,
    },
    note: null,
  };
  out.seo.note = out.seo.searchConsole.note ?? out.seo.indexNow.note;
  const syncSocialNote = () => {
    out.social.ok =
      out.social.instagram.note === null &&
      out.social.video.note === null &&
      approvalNote === null &&
      socialReadNote === null;
    out.social.note =
      out.social.instagram.note ?? out.social.video.note ?? approvalNote ?? socialReadNote;
  };
  let client: Client | null = null;
  try {
    client = await readClient();
  } catch (err) {
    out.note = `Supabase istemcisi kurulamadı: ${short(err)}`;
    socialReadNote = `Supabase istemcisi kurulamadığı için sosyal durum okunamadı: ${short(err)}`;
    out.dailyProduct.note = `Supabase istemcisi kurulamadığı için günlük ürün durumu okunamadı: ${short(err)}`;
    out.hunter.note = `Supabase istemcisi kurulamadığı için Müşteri Avcısı durumu okunamadı: ${short(err)}`;
    syncSocialNote();
    return out;
  }
  if (!client) {
    out.note =
      "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (veya yayınlanabilir anahtar) eksik: büyüme motoru durumu okunamadı.";
    const readNote = "Supabase yapılandırılmadığı için SEO durumu okunamadı.";
    if (out.seo.searchConsole.configured) out.seo.searchConsole.note = readNote;
    if (out.seo.indexNow.configured) out.seo.indexNow.note = readNote;
    out.seo.note = out.seo.searchConsole.note ?? out.seo.indexNow.note;
    socialReadNote = "Supabase yapılandırılmadığı için sosyal durum okunamadı.";
    out.dailyProduct.note = "Supabase yapılandırılmadığı için günlük ürün durumu okunamadı.";
    out.hunter.note = "Supabase yapılandırılmadığı için Müşteri Avcısı durumu okunamadı.";
    syncSocialNote();
    return out;
  }

  const nowIso = new Date(now).toISOString();
  const since = new Date(now - GROWTH_HEALTH_LOOKBACK_DAYS * 86_400_000).toISOString().slice(0, 10);

  try {
    // 1) Takip kuyruğu sayaçları (başlıkla sayım; satır verisi çekilmez).
    const dueQuery = client
      .from("calculator_leads")
      .select("id", { count: "exact", head: true })
      .is("unsubscribed_at", null)
      .not("followup_next_at", "is", null)
      .lt("followup_step", FOLLOWUP_STEP_COUNT)
      .lte("followup_next_at", nowIso);
    const scheduledQuery = client
      .from("calculator_leads")
      .select("id", { count: "exact", head: true })
      .is("unsubscribed_at", null)
      .not("followup_next_at", "is", null)
      .lt("followup_step", FOLLOWUP_STEP_COUNT);
    const lastQuery = client
      .from("calculator_leads")
      .select("followup_last_sent_at")
      .not("followup_last_sent_at", "is", null)
      .order("followup_last_sent_at", { ascending: false })
      .limit(1);

    const [due, scheduled, last] = await Promise.all([dueQuery, scheduledQuery, lastQuery]);

    if (due.error) {
      out.followups.note = `Takip kuyruğu okunamadı (migration uygulandı mı?): ${short(due.error.message)}`;
    } else {
      out.followups.pending = due.count ?? 0;
    }
    if (!out.followups.note) {
      if (scheduled.error) {
        out.followups.note = `Takip kuyruğu okunamadı (migration uygulandı mı?): ${short(scheduled.error.message)}`;
      } else {
        out.followups.scheduled = scheduled.count ?? 0;
      }
    }
    if (!last.error) {
      const rows = (last.data ?? []) as { followup_last_sent_at: string | null }[];
      out.followups.lastSentAt = rows[0]?.followup_last_sent_at ?? null;
    }

    // 2) Ölçülmüş radar satırları (son 21 gün) + SEO durumu (Search Console /
    //    IndexNow kayıtları). İkisi bağımsız; biri düşse diğeri okunur.
    const [radar, seoRows] = await Promise.all([
      client
        .from("radar_items")
        .select("day,payload")
        .gte("day", since)
        .order("day", { ascending: false })
        .limit(1000),
      client
        .from("growth_state")
        .select("key,payload")
        .in("key", [
          GSC_QUERY_STATE_KEY,
          INDEXNOW_STATE_KEY,
          SOCIAL_STATE_KEY,
          INSTAGRAM_TOKEN_STATE_KEY,
          DAILY_PRODUCT_STATE_KEY,
          DAILY_PRODUCT_LAST_RUN_KEY,
          HUNTER_STATE_KEY,
          HUNTER_LAST_RUN_KEY,
        ]),
    ]);

    if (seoRows.error) {
      const seoNote = `SEO durumu okunamadı (growth_state migration uygulandı mı?): ${short(seoRows.error.message)}`;
      if (out.seo.searchConsole.configured) out.seo.searchConsole.note = seoNote;
      if (out.seo.indexNow.configured) out.seo.indexNow.note = seoNote;
      socialReadNote = `Sosyal durum okunamadı (growth_state migration uygulandı mı?): ${short(seoRows.error.message)}`;
      out.dailyProduct.note = `Günlük ürün durumu okunamadı (growth_state migration uygulandı mı?): ${short(seoRows.error.message)}`;
      out.hunter.note = `Müşteri Avcısı durumu okunamadı (growth_state migration uygulandı mı?): ${short(seoRows.error.message)}`;
    } else {
      const byKey = new Map<string, unknown>();
      for (const row of (seoRows.data ?? []) as { key: string | null; payload: unknown }[]) {
        if (typeof row.key === "string") byKey.set(row.key, row.payload);
      }
      const summary = summarizeSeoSnapshot(parseSeoSnapshot(byKey.get(GSC_QUERY_STATE_KEY)));
      out.seo.searchConsole.fetchedAt = summary.fetchedAt;
      out.seo.searchConsole.pages = summary.pages;
      out.seo.searchConsole.queries = summary.queries;

      const indexState = parseIndexNowState(byKey.get(INDEXNOW_STATE_KEY));
      out.seo.indexNow.lastSubmittedAt = indexState?.submittedAt ?? null;
      out.seo.indexNow.lastSubmittedCount = indexState?.submittedCount ?? null;

      // Sosyal: onay bekleyen taslaklar, son paylaşım, son hata ve jeton ömrü.
      const queue = parseSocialQueue(byKey.get(SOCIAL_STATE_KEY));
      out.social.awaitingApproval = queue.drafts.filter((d) => d.status === "pending").length;
      const publishedTimes = queue.drafts
        .map((d) => d.publishedAt)
        .filter((v): v is string => typeof v === "string" && v.length > 0)
        .sort();
      out.social.lastPublishedAt = publishedTimes.length
        ? publishedTimes[publishedTimes.length - 1]!
        : null;
      out.social.lastErrorNote = latestSocialError(queue.drafts, env);
      const tokenInfo = await instagramTokenHealth(
        env,
        parseInstagramTokenState(byKey.get(INSTAGRAM_TOKEN_STATE_KEY)),
        now,
      );
      out.social.instagram.tokenDaysLeft = tokenInfo.tokenDaysLeft;
      out.social.instagram.tokenExpiresAt = tokenInfo.tokenExpiresAt;
      out.social.instagram.tokenEstimateBasis = tokenInfo.tokenEstimateBasis;
      out.social.instagram.tokenNote = tokenInfo.tokenNote;

      // Günlük ürün: toplam sayı, son ürün/tarih, bugün gönderildi mi ve son
      // koşunun nedeni. Mail gelmediğinde tek bakılacak yer burasıdır.
      const dailyHistory = parseDailyProductHistory(byKey.get(DAILY_PRODUCT_STATE_KEY));
      const dailyLastRun = parseDailyProductLastRun(byKey.get(DAILY_PRODUCT_LAST_RUN_KEY));
      const today = new Date(now).toISOString().slice(0, 10);
      const sortedSent = [...dailyHistory.sent].sort((a, b) => a.day.localeCompare(b.day));
      const lastSent = sortedSent.length ? sortedSent[sortedSent.length - 1]! : null;
      out.dailyProduct.sentCount = dailyHistory.sent.length;
      out.dailyProduct.lastProduct = lastSent ? lastSent.title || lastSent.key : null;
      out.dailyProduct.lastSentDay = lastSent?.day || null;
      const sentTodayEntry = sentToday(dailyHistory, today);
      out.dailyProduct.sentToday =
        sentTodayEntry !== null || (dailyLastRun?.day === today && dailyLastRun.sentToday);
      out.dailyProduct.lastRun = dailyLastRun
        ? {
            day: dailyLastRun.day,
            sentToday: dailyLastRun.sentToday,
            generated: dailyLastRun.generated,
            ranAt: dailyLastRun.ranAt,
          }
        : null;
      if (dailyLastRun && !dailyLastRun.sentToday) {
        out.dailyProduct.ok = false;
        out.dailyProduct.note = safeDailyNote(
          dailyLastRun.note ?? "Son koşuda günün ürünü gönderilmedi; neden kaydedilmedi.",
          env,
        );
      } else if (dailyLastRun) {
        out.dailyProduct.ok = true;
        out.dailyProduct.note = dailyLastRun.note ? safeDailyNote(dailyLastRun.note, env) : null;
      } else if (dailyHistory.sent.length === 0) {
        out.dailyProduct.ok = true;
        out.dailyProduct.note =
          "Henüz günlük ürün işi çalışmadı; sonuç ilk koşudan sonra burada görünür.";
      } else {
        out.dailyProduct.ok = true;
        out.dailyProduct.note = null;
      }

      // Müşteri Avcısı: bugünkü adaylar, bugün gönderilenler ve son koşu özeti.
      const hunterState = parseHunterState(byKey.get(HUNTER_STATE_KEY));
      const hunterLast = parseHunterLastRun(byKey.get(HUNTER_LAST_RUN_KEY));
      out.hunter.prospectsTotal = hunterState.prospects.length;
      out.hunter.prospectsToday = hunterState.prospects.filter((p) => p.foundDay === today).length;
      out.hunter.emailedToday = hunterState.prospects.filter(
        (p) => (p.emailedAt ?? "").slice(0, 10) === today,
      ).length;
      out.hunter.readyToday = hunterState.prospects.filter(
        (p) => p.foundDay === today && (p.status === "ready" || p.status === "new"),
      ).length;
      // Bugünkü kayıt sayısı canlı okunur; okunamazsa son koşu kaydına düşülür.
      let liveSignups: number | null = null;
      try {
        const signupRes = await client
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .gte("created_at", `${new Date(now).toISOString().slice(0, 10)}T00:00:00.000Z`);
        if (!signupRes.error && typeof signupRes.count === "number" && Number.isFinite(signupRes.count)) {
          liveSignups = Math.max(0, signupRes.count);
        }
      } catch {
        liveSignups = null;
      }
      out.hunter.signupsToday = liveSignups ?? hunterLast?.signupsToday ?? null;
      out.hunter.lastRun = hunterLast
        ? {
            day: hunterLast.day,
            found: hunterLast.found,
            newCount: hunterLast.newCount,
            emailed: hunterLast.emailed,
            followups: hunterLast.followups,
            ready: hunterLast.ready,
            digestSent: hunterLast.digestSent,
            ranAt: hunterLast.ranAt,
          }
        : null;
      if (hunterLast) {
        out.hunter.ok = hunterLast.ok;
        out.hunter.note = hunterLast.note
          ? safeDailyNote(hunterLast.note, env)
          : hunterLast.ok
            ? null
            : "Son koşuda Müşteri Avcısı özeti tamamlanamadı; neden kaydedilmedi.";
      } else {
        out.hunter.ok = true;
        out.hunter.note =
          "Henüz Müşteri Avcısı işi çalışmadı; sonuç ilk koşudan sonra burada görünür.";
      }
    }

    if (radar.error) {
      out.radar.note = `Radar satırları okunamadı: ${short(radar.error.message)}`;
    } else {
      const rows = (radar.data ?? []) as { day: string | null; payload: unknown }[];
      let measured = 0;
      let latestDay: string | null = null;
      for (const row of rows) {
        if (!parseMeasuredEvidence(row.payload)) continue;
        measured += 1;
        const day = String(row.day ?? "").slice(0, 10);
        if (day.length === 10 && (latestDay === null || day > latestDay)) latestDay = day;
      }
      out.radar.measuredRows = measured;
      out.radar.latestDay = latestDay;
    }
  } catch (err) {
    out.note = `Büyüme motoru durumu okunamadı: ${short(err)}`;
    socialReadNote = `Sosyal durum okunamadı: ${short(err)}`;
    out.dailyProduct.note = `Günlük ürün durumu okunamadı: ${short(err)}`;
    out.hunter.note = `Müşteri Avcısı durumu okunamadı: ${short(err)}`;
    syncSocialNote();
    return out;
  }

  out.seo.ok = out.seo.searchConsole.note === null && out.seo.indexNow.note === null;
  out.seo.note = out.seo.searchConsole.note ?? out.seo.indexNow.note;
  syncSocialNote();
  out.ok =
    out.followups.note === null &&
    out.radar.note === null &&
    out.seo.ok &&
    out.social.ok &&
    out.dailyProduct.ok &&
    out.hunter.ok;
  return out;
}
