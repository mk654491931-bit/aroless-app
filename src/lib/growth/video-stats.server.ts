/**
 * BÜYÜME MOTORU — video ziyaret/kayıt sayaçları (sunucu).
 *
 * Depo: `growth_state` tablosu, `growth:social:video-stats:v1` anahtarı.
 * Tablo yoksa/DB yazılamazsa çökmez; `false` döner ve iş devam eder.
 * Yalnız `YYYY-MM-DD-tr|en` biçimindeki taslak kimlikleri kabul edilir.
 */

import { isVideoDraftId } from "./social-post";
import {
  VIDEO_STATS_STATE_KEY,
  parseVideoStats,
  recordVideoEvent,
  type SocialVideoStats,
  type VideoEventKind,
} from "./video-report";
import { readGrowthState, writeGrowthState } from "./growth-state.server";

export async function readVideoStats(): Promise<SocialVideoStats> {
  return parseVideoStats(await readGrowthState<unknown>(VIDEO_STATS_STATE_KEY));
}

export async function trackVideoEvent(
  draftId: string,
  kind: VideoEventKind,
  now = Date.now(),
): Promise<boolean> {
  try {
    if (!isVideoDraftId(draftId)) return false;
    const stats = await readVideoStats();
    const next = recordVideoEvent(stats, draftId, kind, new Date(now).toISOString());
    return await writeGrowthState(VIDEO_STATS_STATE_KEY, next);
  } catch {
    return false;
  }
}

export function trackVideoVisit(draftId: string, now = Date.now()): Promise<boolean> {
  return trackVideoEvent(draftId, "visit", now);
}

export function trackVideoLead(draftId: string, now = Date.now()): Promise<boolean> {
  return trackVideoEvent(draftId, "lead", now);
}
