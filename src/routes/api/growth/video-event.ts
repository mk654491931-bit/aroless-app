/**
 * POST /api/growth/video-event — video kaynak etiketi ziyaret sayacı.
 *
 * Gövde: `{ "draft": "2026-12-21-tr", "kind": "visit" }`.
 * Yalnız `visit` kabul edilir; kayıtlar niş formunun sunucu fonksiyonunda
 * sayılır. Taslak kimliği `YYYY-MM-DD-tr|en` biçiminde değilse 400 döner.
 * Sayaç yazılamazsa (DB yok) 503 döner; çağıran sayfa etkilenmez.
 *
 * Kötüye kullanım: IP başına saatlik sınır (sayacı şişirmeyi zorlaştırır).
 * Yanıt küçüktür ve kişisel veri içermez.
 */
import { createFileRoute } from "@tanstack/react-router";

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function run(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }
  const raw = (body ?? {}) as Record<string, unknown>;
  const draft = typeof raw["draft"] === "string" ? raw["draft"].trim() : "";
  const kind = raw["kind"];
  const { isVideoDraftId } = await import("@/lib/growth/social-post");
  if (kind !== "visit" || !isVideoDraftId(draft)) {
    return json({ ok: false, error: "invalid_event" }, 400);
  }

  try {
    const { clientIp, hashValue, rateLimit } = await import("@/lib/api-guard.server");
    let ip = "unknown";
    try {
      ip = clientIp(request);
    } catch {
      /* istek bağlamı yoksa yalnız ortak kova */
    }
    const ipKey = await hashValue(ip);
    if (await rateLimit(`video-event:ip:${ipKey}`, 120, 3600)) {
      return json({ ok: false, error: "rate_limited" }, 429);
    }
  } catch {
    /* sınır deposu yoksa sayaç yine denenir */
  }

  try {
    const { trackVideoVisit } = await import("@/lib/growth/video-stats.server");
    const ok = await trackVideoVisit(draft);
    return ok ? json({ ok: true }) : json({ ok: false, error: "not_recorded" }, 503);
  } catch {
    return json({ ok: false, error: "not_recorded" }, 503);
  }
}

export const Route = createFileRoute("/api/growth/video-event")({
  server: {
    handlers: {
      POST: async ({ request }) => run(request),
    },
  },
});
