/**
 * BÜYÜME MOTORU — JSON2Video ile video üretimi (Reels, dikey MP4).
 *
 * AKIŞ:
 *  1. POST https://api.json2video.com/v2/movies  (x-api-key) → `project`
 *  2. GET  https://api.json2video.com/v2/movies?project=ID → `movie.status`
 *     `done` olunca `movie.url` herkese açık MP4 adresidir.
 *
 * NOT: JSON2Video üretilen videoyu 7 gün saklar; onay bu süre içinde verilmeli.
 * Anahtar değeri hiçbir sonuç/not/log satırına yazılmaz.
 */

import { redactSecret } from "./instagram";

export const JSON2VIDEO_BASE = "https://api.json2video.com/v2";
export const JSON2VIDEO_RENDERER = "json2video";

export type VideoRenderResult = {
  ok: boolean;
  projectId: string | null;
  videoUrl: string | null;
  thumbnailUrl: string | null;
  /** true: render hâlâ sürüyor (hata değil); sonraki koşuda tekrar bakılır. */
  stillRunning: boolean;
  note: string | null;
};

export type VideoRenderOptions = {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  pollIntervalMs?: number;
  maxPolls?: number;
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function json2VideoConfigStatus(
  env: Record<string, string | undefined> = process.env,
): { configured: boolean; missing: string[]; note: string | null } {
  const key = String(env["JSON2VIDEO_API_KEY"] ?? "").trim();
  if (!key) {
    return {
      configured: false,
      missing: ["JSON2VIDEO_API_KEY"],
      note: "Video servisi yapılandırılmadı: JSON2VIDEO_API_KEY eksik.",
    };
  }
  return { configured: true, missing: [], note: null };
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    const parsed = (await response.json()) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Movie JSON'unu render kuyruğuna verir; proje kimliğini döner. */
export async function submitMovie(
  movieJson: Record<string, unknown>,
  opts: VideoRenderOptions = {},
): Promise<{ ok: boolean; projectId: string | null; note: string | null }> {
  const env = opts.env ?? process.env;
  const status = json2VideoConfigStatus(env);
  if (!status.configured) return { ok: false, projectId: null, note: status.note };
  const key = String(env["JSON2VIDEO_API_KEY"] ?? "").trim();
  const fetchImpl = opts.fetchImpl ?? fetch;
  const fail = (message: string) => ({
    ok: false,
    projectId: null,
    note: redactSecret(message, key),
  });

  try {
    const res = await fetchImpl(`${JSON2VIDEO_BASE}/movies`, {
      method: "POST",
      headers: { "x-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify(movieJson),
    });
    const json = await readJson(res);
    if (!res.ok) {
      return fail(
        `Video isteği reddedildi (HTTP ${res.status}): ${String(json["message"] ?? "bilinmeyen hata")}`,
      );
    }
    const projectId = String(json["project"] ?? "").trim();
    if (!projectId) return fail("Video servisi proje kimliği döndürmedi.");
    return { ok: true, projectId, note: null };
  } catch (err) {
    return fail(`Video servisine bağlanılamadı: ${err instanceof Error ? err.message : "bilinmeyen hata"}`);
  }
}

/** Verilmiş proje için render durumuna bakar; bitmediyse `stillRunning: true`. */
export async function waitForMovie(
  projectId: string,
  opts: VideoRenderOptions & { wait?: boolean } = {},
): Promise<VideoRenderResult> {
  const env = opts.env ?? process.env;
  const status = json2VideoConfigStatus(env);
  if (!status.configured) {
    return {
      ok: false,
      projectId,
      videoUrl: null,
      thumbnailUrl: null,
      stillRunning: false,
      note: status.note,
    };
  }
  if (!projectId) {
    return {
      ok: false,
      projectId: null,
      videoUrl: null,
      thumbnailUrl: null,
      stillRunning: false,
      note: "Render proje kimliği yok.",
    };
  }
  const key = String(env["JSON2VIDEO_API_KEY"] ?? "").trim();
  const fetchImpl = opts.fetchImpl ?? fetch;
  const sleep = opts.sleep ?? defaultSleep;
  const wait = opts.wait ?? true;
  const pollIntervalMs = opts.pollIntervalMs ?? 5_000;
  const maxPolls = wait ? Math.max(1, opts.maxPolls ?? 18) : 1;
  const fail = (note: string): VideoRenderResult => ({
    ok: false,
    projectId,
    videoUrl: null,
    thumbnailUrl: null,
    stillRunning: false,
    note: redactSecret(note, key),
  });

  for (let i = 0; i < maxPolls; i += 1) {
    if (i > 0 && pollIntervalMs > 0) await sleep(pollIntervalMs);
    try {
      const res = await fetchImpl(
        `${JSON2VIDEO_BASE}/movies?project=${encodeURIComponent(projectId)}`,
        { method: "GET", headers: { "x-api-key": key } },
      );
      const json = await readJson(res);
      if (!res.ok) {
        return fail(
          `Video durumu okunamadı (HTTP ${res.status}): ${String(json["message"] ?? "bilinmeyen hata")}`,
        );
      }
      const movie =
        json["movie"] && typeof json["movie"] === "object"
          ? (json["movie"] as Record<string, unknown>)
          : {};
      const state = String(movie["status"] ?? "").toLowerCase();
      if (state === "done") {
        const videoUrl = typeof movie["url"] === "string" ? movie["url"] : "";
        if (!videoUrl) return fail("Video hazır görünüyor ama adres dönmedi.");
        const thumb = typeof movie["thumbnail"] === "string" ? movie["thumbnail"] : "";
        return {
          ok: true,
          projectId,
          videoUrl,
          thumbnailUrl: thumb || null,
          stillRunning: false,
          note: null,
        };
      }
      if (state === "error" || state === "timeout") {
        const message = typeof movie["message"] === "string" ? movie["message"] : "";
        return fail(`Video üretilemedi: ${message || "bilinmeyen hata"}`);
      }
      // pending / running → devam
    } catch (err) {
      return fail(`Video durumuna bağlanılamadı: ${err instanceof Error ? err.message : "bilinmeyen hata"}`);
    }
  }

  return {
    ok: false,
    projectId,
    videoUrl: null,
    thumbnailUrl: null,
    stillRunning: true,
    note: "Video hâlâ hazırlanıyor.",
  };
}

/** Kısayol: gönder ve bitmesini bekle. */
export async function renderMovie(
  movieJson: Record<string, unknown>,
  opts: VideoRenderOptions = {},
): Promise<VideoRenderResult> {
  const submitted = await submitMovie(movieJson, opts);
  if (!submitted.ok || !submitted.projectId) {
    return {
      ok: false,
      projectId: null,
      videoUrl: null,
      thumbnailUrl: null,
      stillRunning: false,
      note: submitted.note,
    };
  }
  return waitForMovie(submitted.projectId, { ...opts, wait: true });
}
