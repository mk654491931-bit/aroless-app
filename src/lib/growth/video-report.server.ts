/**
 * BÜYÜME MOTORU — haftalık video karnesi işi (sunucu).
 *
 * Ne zaman: pazartesi günleri (UTC) günlük cron içinde. Elle denemek için
 * `?job=video-report` (hafta gününe bakmaz). Pencere: bugün dahil son 7 gün.
 * Aynı pencere için karne ikinci kez gönderilmez (`growth:social:weekly-report:v1`).
 *
 * Alıcı: `SOCIAL_APPROVAL_EMAIL` → `LEADS_NOTIFICATION_EMAIL` → destek@aroless.tech.
 * Hata fırlatmaz; neden `note` alanına yazılır.
 */

import { readGrowthState, writeGrowthState } from "./growth-state.server";
import {
  SOCIAL_STATE_KEY,
  parseSocialQueue,
  socialEmailRecipient,
} from "./social-post";
import {
  VIDEO_REPORT_STATE_KEY,
  VIDEO_STATS_STATE_KEY,
  buildVideoReportEntries,
  buildWeeklyVideoReport,
  parseVideoReportState,
  parseVideoStats,
  reportWindow,
} from "./video-report";

export type WeeklyReportRunResult = {
  ok: boolean;
  sent: boolean;
  from: string;
  to: string;
  /** Pencereye giren video sayısı. */
  videos: number;
  note: string | null;
};

export type WeeklyReportOptions = {
  now?: number;
  /** Hafta gününe bakmadan gönder (elle test). */
  force?: boolean;
  env?: Record<string, string | undefined>;
  baseUrl?: string;
};

function defaultBaseUrl(env: Record<string, string | undefined>): string {
  return (
    env["APP_URL"] ?? env["PUBLIC_APP_URL"] ?? env["VITE_APP_URL"] ?? "https://www.aroless.tech"
  ).trim();
}

export async function runWeeklyVideoReport(
  opts: WeeklyReportOptions = {},
): Promise<WeeklyReportRunResult> {
  const env = opts.env ?? process.env;
  const now = opts.now ?? Date.now();
  const { from, to } = reportWindow(now);
  const result: WeeklyReportRunResult = {
    ok: true,
    sent: false,
    from,
    to,
    videos: 0,
    note: null,
  };
  const isMonday = new Date(now).getUTCDay() === 1;
  if (!isMonday && !opts.force) {
    result.note = "Haftalık karne yalnız pazartesi günleri gönderilir.";
    return result;
  }

  const state = parseVideoReportState(await readGrowthState<unknown>(VIDEO_REPORT_STATE_KEY));
  if (state.lastSentFor === from) {
    result.note = "Bu haftanın karnesi zaten gönderildi.";
    return result;
  }

  const queue = parseSocialQueue(await readGrowthState<unknown>(SOCIAL_STATE_KEY));
  const stats = parseVideoStats(await readGrowthState<unknown>(VIDEO_STATS_STATE_KEY));
  const baseUrl = (opts.baseUrl ?? defaultBaseUrl(env)).trim() || "https://www.aroless.tech";
  const entries = buildVideoReportEntries(queue.drafts, stats, { from, to, baseUrl });
  result.videos = entries.length;
  if (entries.length === 0) {
    result.note = "Son 7 günde paylaşıma hazır video yok; karne gönderilmedi.";
    return result;
  }

  const mail = buildWeeklyVideoReport({ from, to, entries, baseUrl });
  try {
    const { trySendEmail } = await import("@/lib/email-service");
    const sent = await trySendEmail({
      to: socialEmailRecipient(env),
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    });
    if (sent.sent) {
      result.sent = true;
      await writeGrowthState(VIDEO_REPORT_STATE_KEY, {
        lastSentFor: from,
        sentAt: new Date(now).toISOString(),
      });
    } else {
      result.ok = false;
      result.note =
        "Haftalık video karnesi gönderilemedi: e-posta servisi (RESEND_API_KEY / SES) yapılandırılmadı ya da hata verdi.";
    }
  } catch {
    result.ok = false;
    result.note = "Haftalık video karnesi gönderilirken beklenmeyen hata oluştu.";
  }
  return result;
}
