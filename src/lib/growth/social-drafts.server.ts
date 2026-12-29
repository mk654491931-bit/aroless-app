/**
 * BÜYÜME MOTORU — günlük Instagram Reels taslak işi ve onay kararı.
 *
 * GÜNLÜK AKIŞ (`runSocialDrafts`, cron `?job=social` ya da ana cron içinde):
 *  1. Dün(ler)den render'ı süren taslaklar varsa durumlarına bakılır.
 *  2. Bugün için TR + EN taslakları üretilir (ölçülmüş veri yoksa üretilmez).
 *  3. İki video JSON2Video'ya paralel gönderilir; proje kimlikleri HEMEN
 *     kaydedilir, sonra bitmeleri beklenir. Bekleme sırasında süre dolarsa
 *     taslak `rendering` kalır; sonraki koşu tamamlar.
 *  4. Video hazır olan taslaklar için tek bir e-posta gider (bir kez):
 *     - Instagram bağlıysa onay e-postası (onayla/reddet düğmeli, `pending`).
 *     - Instagram bağlı değilse elle paylaşım e-postası: video indirme
 *       bağlantısı + hazır açıklama (`manual`). Videoyu sen paylaşırsın.
 *
 * ONAY (`decideSocialDraft`): Onay sayfasından gelen `publish` kararı videoyu
 * Instagram'a yayınlar; `reject` yalnız taslağı reddeder. Yayınlanmış taslak
 * ikinci kez yayınlanmaz. `manual` taslak Instagram'a gönderilmez.
 *
 * KURAL: Hata fırlatmaz; eksik yapılandırmayı `note` ile adıyla yazar.
 */

import { readGrowthState, writeGrowthState } from "./growth-state.server";
import { loadNicheRadarRows } from "./niche-pages.server";
import {
  SOCIAL_APPROVAL_TTL_MS,
  SOCIAL_LOCALES,
  SOCIAL_MOVIE_VERSION,
  SOCIAL_STATE_KEY,
  buildMovieJson,
  buildSocialDrafts,
  findSocialDraft,
  parseSocialQueue,
  signSocialToken,
  socialApprovalSecret,
  socialApprovalUrl,
  socialEmailRecipient,
  updateSocialDraft,
  upsertSocialDraft,
  type SocialAction,
  type SocialDraft,
  type SocialLocale,
  type SocialQueue,
} from "./social-post";
import { buildSocialApprovalEmail, buildSocialManualEmail } from "./social-approval-email";
import { json2VideoConfigStatus, submitMovie, waitForMovie } from "./video-render.server";
import { publishInstagramReel } from "./instagram.server";
import {
  INSTAGRAM_TOKEN_STATE_KEY,
  instagramConfigStatus,
  parseInstagramTokenState,
  tokenFingerprint,
} from "./instagram";

export type SocialRunResult = {
  ok: boolean;
  day: string;
  /** Teslim yolu: Instagram bağlıysa `instagram`, değilse `manual` (e-posta ile sana gelir). */
  mode: "instagram" | "manual";
  /** Bu koşuda yeni eklenen taslak kimlikleri. */
  created: string[];
  /** Video hazır, onay bekleyen taslak kimlikleri. */
  ready: string[];
  /** Video hâlâ hazırlanan taslak kimlikleri. */
  rendering: string[];
  /** Video üretimi başarısız taslak kimlikleri. */
  failed: string[];
  email: { sent: boolean; note: string | null };
  note: string | null;
};

export type SocialRunOptions = {
  now?: number;
  baseUrl?: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  pollIntervalMs?: number;
  maxPolls?: number;
};

function defaultBaseUrl(env: Record<string, string | undefined>): string {
  return (
    env["APP_URL"] ?? env["PUBLIC_APP_URL"] ?? env["VITE_APP_URL"] ?? "https://www.aroless.tech"
  ).trim();
}

export async function readSocialQueue(): Promise<SocialQueue> {
  const stored = await readGrowthState<unknown>(SOCIAL_STATE_KEY);
  return parseSocialQueue(stored);
}

/**
 * Jetonun ilk görülme zamanını kaydeder (jeton değeri DEĞİL, yalnız SHA-256
 * özeti). `/health` tahmini kalan günü bu tarihten hesaplar. Jeton değişmişse
 * ilk görülme zamanı yenilenir. Yazılamazsa iş devam eder.
 */
async function rememberInstagramToken(
  env: Record<string, string | undefined>,
  now: number,
): Promise<void> {
  const token = String(env["INSTAGRAM_ACCESS_TOKEN"] ?? "").trim();
  if (!token) return;
  try {
    const hash = await tokenFingerprint(token);
    const previous = parseInstagramTokenState(
      await readGrowthState<unknown>(INSTAGRAM_TOKEN_STATE_KEY),
    );
    if (previous.tokenHash === hash && previous.firstSeenAt) return;
    await writeGrowthState(INSTAGRAM_TOKEN_STATE_KEY, {
      tokenHash: hash,
      firstSeenAt: new Date(now).toISOString(),
    });
  } catch {
    /* jeton kaydı tutulamazsa sosyal iş yine devam eder */
  }
}

export async function runSocialDrafts(opts: SocialRunOptions = {}): Promise<SocialRunResult> {
  const env = opts.env ?? process.env;
  const now = opts.now ?? Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const baseUrl = (opts.baseUrl ?? defaultBaseUrl(env)).trim() || "https://www.aroless.tech";
  const igStatus = instagramConfigStatus(env);
  const manualMode = !igStatus.configured;
  const mode: "instagram" | "manual" = manualMode ? "manual" : "instagram";
  const result: SocialRunResult = {
    ok: false,
    day,
    mode,
    created: [],
    ready: [],
    rendering: [],
    failed: [],
    email: { sent: false, note: null },
    note: null,
  };
  const notes: string[] = [];

  const secret = socialApprovalSecret(env);
  // Elle paylaşımda imzalı bağlantı yoktur; sır gerekmez.
  if (!manualMode && !secret) {
    result.note =
      "SOCIAL_APPROVAL_SECRET / CRON_SECRET tanımlı değil: onay bağlantıları imzalanamaz, taslak hazırlanmadı.";
    return result;
  }
  const renderStatus = json2VideoConfigStatus(env);
  if (!renderStatus.configured) {
    result.note = renderStatus.note;
    return result;
  }

  let queue = await readSocialQueue();
  // Depo yazılamıyorsa (tablo/migration yok) render kredisi harcamadan dur.
  if (!(await writeGrowthState(SOCIAL_STATE_KEY, queue))) {
    result.note =
      "Taslak kuyruğu yazılamadı: growth_state tablosu yok ya da Supabase yapılandırılmadı (20261220120000_growth_seo_indexnow.sql uygulandı mı?).";
    return result;
  }
  await rememberInstagramToken(env, now);

  const renderOpts = {
    env,
    fetchImpl: opts.fetchImpl,
    sleep: opts.sleep,
    pollIntervalMs: opts.pollIntervalMs,
    maxPolls: opts.maxPolls,
  };

  // 1) Önceki koşudan render'ı süren taslaklara bir kez bak.
  const waiting = queue.drafts.filter((d) => d.status === "rendering" && d.renderProjectId);
  if (waiting.length > 0) {
    const checks = await Promise.all(
      waiting.map(async (d) => ({
        id: d.id,
        res: await waitForMovie(d.renderProjectId!, { ...renderOpts, wait: false }),
      })),
    );
    for (const { id, res } of checks) {
      if (res.ok && res.videoUrl) {
        queue = updateSocialDraft(queue, id, {
          status: "pending",
          videoUrl: res.videoUrl,
          thumbnailUrl: res.thumbnailUrl,
          note: null,
        });
      } else if (!res.stillRunning) {
        queue = updateSocialDraft(queue, id, { status: "failed", note: res.note });
        notes.push(`${id}: ${res.note ?? "video üretilemedi"}`);
      }
    }
  }

  // 2) Bugünün eksik dilleri için taslak üret. Eski video şablonuyla üretilmiş
  //    ve henüz paylaşılmamış/reddedilmemiş taslaklar yeni şablonla yenilenir.
  const existingById = new Map(queue.drafts.map((d) => [d.id, d]));
  const needsDraft = (locale: SocialLocale): boolean => {
    const existing = existingById.get(`${day}-${locale}`);
    if (!existing) return true;
    return (
      (existing.movieVersion ?? 1) < SOCIAL_MOVIE_VERSION &&
      existing.status !== "published" &&
      existing.status !== "rejected"
    );
  };
  const missingLocales: SocialLocale[] = SOCIAL_LOCALES.filter(needsDraft);
  if (missingLocales.length > 0) {
    const rows = await loadNicheRadarRows(now);
    const drafts = buildSocialDrafts(rows, day, baseUrl, now).filter((d) =>
      missingLocales.includes(d.locale),
    );
    if (drafts.length === 0) {
      notes.push("Ölçülmüş talep verisi yok: bugün için taslak üretilmedi.");
    } else {
      for (const draft of drafts) {
        queue = upsertSocialDraft(queue, draft);
        result.created.push(draft.id);
      }
      await writeGrowthState(SOCIAL_STATE_KEY, queue);

      // 3) Videoları paralel gönder; proje kimliklerini hemen kaydet.
      const submitted = await Promise.all(
        drafts.map(async (draft) => ({
          id: draft.id,
          res: await submitMovie(buildMovieJson(draft), renderOpts),
        })),
      );
      const readyToWait: { id: string; projectId: string }[] = [];
      for (const { id, res } of submitted) {
        if (res.ok && res.projectId) {
          queue = updateSocialDraft(queue, id, { renderProjectId: res.projectId });
          readyToWait.push({ id, projectId: res.projectId });
        } else {
          queue = updateSocialDraft(queue, id, { status: "failed", note: res.note });
          notes.push(`${id}: ${res.note ?? "video isteği başarısız"}`);
        }
      }
      await writeGrowthState(SOCIAL_STATE_KEY, queue);

      const finished = await Promise.all(
        readyToWait.map(async ({ id, projectId }) => ({
          id,
          res: await waitForMovie(projectId, { ...renderOpts, wait: true }),
        })),
      );
      for (const { id, res } of finished) {
        if (res.ok && res.videoUrl) {
          queue = updateSocialDraft(queue, id, {
            status: "pending",
            videoUrl: res.videoUrl,
            thumbnailUrl: res.thumbnailUrl,
            note: null,
          });
        } else if (res.stillRunning) {
          queue = updateSocialDraft(queue, id, { status: "rendering", note: res.note });
        } else {
          queue = updateSocialDraft(queue, id, { status: "failed", note: res.note });
          notes.push(`${id}: ${res.note ?? "video üretilemedi"}`);
        }
      }
      await writeGrowthState(SOCIAL_STATE_KEY, queue);
    }
  }

  // 4) Video hazır olan, henüz e-postası gitmemiş taslaklar için tek e-posta.
  //    Instagram bağlıysa onay e-postası, değilse elle paylaşım e-postası.
  //    Alıcı adresi değiştiyse daha önce gönderilmiş hazır taslaklar yeni
  //    adrese bir kez daha gider.
  const recipient = socialEmailRecipient(env);
  const toNotify = queue.drafts.filter(
    (d) =>
      (d.status === "pending" || d.status === "manual") &&
      d.videoUrl &&
      (!d.approvalEmailSentAt || (d.approvalEmailTo ?? null) !== recipient),
  );
  if (toNotify.length > 0) {
    let mail: { subject: string; html: string; text: string } | null = null;
    if (manualMode) {
      mail = buildSocialManualEmail({ day, drafts: toNotify, baseUrl });
    } else {
      const exp = now + SOCIAL_APPROVAL_TTL_MS;
      const items = await Promise.all(
        toNotify.map(async (draft) => ({
          draft,
          publishUrl: socialApprovalUrl(
            baseUrl,
            await signSocialToken(draft.id, "publish", exp, secret!),
          ),
          rejectUrl: socialApprovalUrl(
            baseUrl,
            await signSocialToken(draft.id, "reject", exp, secret!),
          ),
        })),
      );
      mail = buildSocialApprovalEmail({ day, items, baseUrl });
    }
    const emailKind = manualMode ? "Video e-postası" : "Onay e-postası";
    try {
      const { trySendEmail } = await import("@/lib/email-service");
      const sent = await trySendEmail({
        to: recipient,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      });
      result.email.sent = Boolean(sent.sent);
      if (sent.sent) {
        const at = new Date(now).toISOString();
        for (const draft of toNotify) {
          queue = updateSocialDraft(queue, draft.id, {
            approvalEmailSentAt: at,
            approvalEmailTo: recipient,
            ...(manualMode ? { status: "manual" as const } : {}),
          });
        }
        await writeGrowthState(SOCIAL_STATE_KEY, queue);
      } else {
        result.email.note = `${emailKind} gönderilemedi (${sent.reason ?? "bilinmeyen hata"}): ${recipient} adresine ulaşmadı. RESEND_API_KEY / SES ayarını ve gönderen adresinin doğrulanmış olduğunu kontrol et.`;
      }
    } catch {
      result.email.note = `${emailKind} gönderilirken beklenmeyen hata oluştu.`;
    }
  }

  result.ready = queue.drafts
    .filter((d) => (d.status === "pending" || d.status === "manual") && d.videoUrl)
    .map((d) => d.id);
  result.rendering = queue.drafts.filter((d) => d.status === "rendering").map((d) => d.id);
  result.failed = queue.drafts.filter((d) => d.status === "failed").map((d) => d.id);
  result.ok = true;
  result.note = notes.length > 0 ? notes.join(" ") : null;
  return result;
}

/* ------------------------------------------------------------ Onay kararı */

export type SocialDecisionResult = {
  ok: boolean;
  status: SocialDraft["status"] | "missing";
  mediaId: string | null;
  note: string | null;
  draft: SocialDraft | null;
};

export async function decideSocialDraft(
  id: string,
  action: SocialAction,
  opts: SocialRunOptions = {},
): Promise<SocialDecisionResult> {
  const env = opts.env ?? process.env;
  const now = opts.now ?? Date.now();
  const queue = await readSocialQueue();
  const draft = findSocialDraft(queue, id);
  if (!draft) {
    return { ok: false, status: "missing", mediaId: null, note: "Taslak bulunamadı.", draft: null };
  }

  const persist = async (patch: Partial<SocialDraft>): Promise<SocialDraft | null> => {
    const next = updateSocialDraft(queue, id, patch);
    const saved = await writeGrowthState(SOCIAL_STATE_KEY, next);
    return saved ? findSocialDraft(next, id) : null;
  };

  if (action === "reject") {
    if (draft.status === "published") {
      return {
        ok: false,
        status: "published",
        mediaId: draft.instagramMediaId,
        note: "Bu gönderi zaten paylaşıldı; reddedilemez.",
        draft,
      };
    }
    const updated = await persist({ status: "rejected", decidedAt: new Date(now).toISOString() });
    if (!updated) {
      return {
        ok: false,
        status: draft.status,
        mediaId: null,
        note: "Karar kaydedilemedi (growth_state yazılamadı).",
        draft,
      };
    }
    return { ok: true, status: "rejected", mediaId: null, note: null, draft: updated };
  }

  // action === "publish"
  if (draft.status === "published") {
    return {
      ok: true,
      status: "published",
      mediaId: draft.instagramMediaId,
      note: "Bu gönderi zaten paylaşıldı.",
      draft,
    };
  }
  if (draft.status === "manual") {
    return {
      ok: false,
      status: "manual",
      mediaId: null,
      note: "Bu video elle paylaşım için e-posta ile gönderildi (Instagram bağlı değil). E-postadaki videoyu indirip kendin paylaşabilirsin.",
      draft,
    };
  }
  if (draft.status === "rendering") {
    return {
      ok: false,
      status: "rendering",
      mediaId: null,
      note: "Video henüz hazır değil; biraz sonra onay sayfasını yenile.",
      draft,
    };
  }
  if (draft.status === "rejected") {
    return {
      ok: false,
      status: "rejected",
      mediaId: null,
      note: "Bu taslak reddedildi; paylaşılmaz.",
      draft,
    };
  }
  if (draft.status !== "pending" || !draft.videoUrl) {
    return {
      ok: false,
      status: draft.status,
      mediaId: null,
      note: draft.note ?? `Taslak paylaşıma uygun değil (durum: ${draft.status}).`,
      draft,
    };
  }

  const ig = instagramConfigStatus(env);
  if (!ig.configured) {
    return { ok: false, status: draft.status, mediaId: null, note: ig.note, draft };
  }

  const published = await publishInstagramReel(
    { videoUrl: draft.videoUrl, caption: draft.caption },
    {
      env,
      fetchImpl: opts.fetchImpl,
      sleep: opts.sleep,
      pollIntervalMs: opts.pollIntervalMs,
      maxPolls: opts.maxPolls,
    },
  );
  if (!published.ok) {
    const updated = await persist({ note: published.note });
    return {
      ok: false,
      status: draft.status,
      mediaId: null,
      note: published.note,
      draft: updated ?? draft,
    };
  }
  const at = new Date(now).toISOString();
  const updated = await persist({
    status: "published",
    publishedAt: at,
    decidedAt: at,
    instagramMediaId: published.mediaId,
    note: null,
  });
  if (!updated) {
    return {
      ok: false,
      status: "pending",
      mediaId: published.mediaId,
      note: "Video Instagram'da paylaşıldı ama durum kaydedilemedi (growth_state yazılamadı).",
      draft,
    };
  }
  return { ok: true, status: "published", mediaId: published.mediaId, note: null, draft: updated };
}
