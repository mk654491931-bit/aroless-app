/**
 * BÜYÜME MOTORU — Instagram Reels yayınlama (Meta Graph API).
 *
 * AKIŞ (Meta dokümanı, 2026):
 *  1. POST /{ig-user-id}/media        → media_type=REELS, video_url, caption
 *  2. GET  /{container-id}?fields=status_code → FINISHED olana kadar bekle
 *  3. POST /{ig-user-id}/media_publish → creation_id
 *
 * KURALLAR:
 *  - Yapılandırma eksikse çökmez; `note` alanında eksik değişken adını yazar.
 *  - Token hiçbir sonuç, not veya log satırına yazılmaz.
 *  - Hata fırlatmaz; her durumda `{ ok, mediaId?, note }` döner.
 */

import {
  instagramConfigStatus,
  instagramGraphBase,
  redactSecret,
} from "./instagram";

export type PublishReelInput = {
  videoUrl: string;
  caption: string;
};

export type PublishReelResult = {
  ok: boolean;
  mediaId: string | null;
  note: string | null;
};

export type PublishReelOptions = {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  pollIntervalMs?: number;
  maxPolls?: number;
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    const parsed = (await response.json()) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function errorMessage(body: Record<string, unknown>, fallback: string): string {
  const err = body["error"];
  if (err && typeof err === "object") {
    const e = err as Record<string, unknown>;
    const msg = typeof e["message"] === "string" ? e["message"] : "";
    if (msg) return msg;
  }
  return typeof body["message"] === "string" ? body["message"] : fallback;
}

export async function publishInstagramReel(
  input: PublishReelInput,
  opts: PublishReelOptions = {},
): Promise<PublishReelResult> {
  const env = opts.env ?? process.env;
  const status = instagramConfigStatus(env);
  if (!status.configured) {
    return { ok: false, mediaId: null, note: status.note ?? "Instagram yapılandırılmadı." };
  }
  if (!input.videoUrl) {
    return { ok: false, mediaId: null, note: "Video adresi yok: önce video hazırlanmalı." };
  }

  const accountId = String(env["INSTAGRAM_BUSINESS_ACCOUNT_ID"] ?? "").trim();
  const token = String(env["INSTAGRAM_ACCESS_TOKEN"] ?? "").trim();
  const base = instagramGraphBase(env);
  const fetchImpl = opts.fetchImpl ?? fetch;
  const sleep = opts.sleep ?? defaultSleep;
  const pollIntervalMs = opts.pollIntervalMs ?? 5_000;
  const maxPolls = Math.max(1, opts.maxPolls ?? 24);

  const fail = (message: string): PublishReelResult => ({
    ok: false,
    mediaId: null,
    note: redactSecret(message, token),
  });

  // 1) Medya kabı (container) oluştur.
  let containerId = "";
  try {
    const body = new URLSearchParams({
      media_type: "REELS",
      video_url: input.videoUrl,
      caption: input.caption.slice(0, 2200),
      share_to_feed: "true",
      access_token: token,
    });
    const res = await fetchImpl(`${base}/${accountId}/media`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    const json = await readJson(res);
    if (!res.ok) {
      return fail(
        `Instagram medya kabı oluşturulamadı (HTTP ${res.status}): ${errorMessage(json, "bilinmeyen hata")}`,
      );
    }
    containerId = String(json["id"] ?? "").trim();
    if (!containerId) return fail("Instagram medya kabı kimliği dönmedi.");
  } catch (err) {
    return fail(
      `Instagram'a bağlanılamadı: ${err instanceof Error ? err.message : "bilinmeyen hata"}`,
    );
  }

  // 2) Video işlenmesini bekle.
  let finished = false;
  for (let i = 0; i < maxPolls; i += 1) {
    if (i > 0 && pollIntervalMs > 0) await sleep(pollIntervalMs);
    let code = "";
    try {
      const url =
        `${base}/${encodeURIComponent(containerId)}` +
        `?fields=status_code,status&access_token=${encodeURIComponent(token)}`;
      const res = await fetchImpl(url, { method: "GET" });
      const json = await readJson(res);
      if (!res.ok) {
        return fail(
          `Instagram durum sorgusu başarısız (HTTP ${res.status}): ${errorMessage(json, "bilinmeyen hata")}`,
        );
      }
      code = String(json["status_code"] ?? "").toUpperCase();
    } catch (err) {
      return fail(
        `Instagram durum sorgusu yapılamadı: ${err instanceof Error ? err.message : "bilinmeyen hata"}`,
      );
    }
    if (code === "FINISHED" || code === "PUBLISHED") {
      finished = true;
      break;
    }
    if (code === "ERROR" || code === "EXPIRED") {
      return fail(`Instagram video işleyemedi (durum: ${code}). Video biçimi ya da adresi geçersiz olabilir.`);
    }
  }
  if (!finished) {
    return fail("Instagram video işlemesi zaman aşımına uğradı; biraz sonra tekrar deneyin.");
  }

  // 3) Yayınla.
  try {
    const body = new URLSearchParams({
      creation_id: containerId,
      access_token: token,
    });
    const res = await fetchImpl(`${base}/${accountId}/media_publish`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    const json = await readJson(res);
    if (!res.ok) {
      return fail(
        `Instagram paylaşımı yayınlanamadı (HTTP ${res.status}): ${errorMessage(json, "bilinmeyen hata")}`,
      );
    }
    const mediaId = String(json["id"] ?? "").trim();
    if (!mediaId) return fail("Instagram yayın kimliği dönmedi.");
    return { ok: true, mediaId, note: null };
  } catch (err) {
    return fail(
      `Instagram yayınına bağlanılamadı: ${err instanceof Error ? err.message : "bilinmeyen hata"}`,
    );
  }
}
