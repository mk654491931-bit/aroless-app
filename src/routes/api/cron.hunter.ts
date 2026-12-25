/**
 * GET /api/cron/hunter — MÜŞTERİ AVCISI (gün boyu koşu, Vercel cron).
 *
 * Amaç: her gün en az 95 yeni müşteri adayı bulmak. Günlük cron yalnız bir kez
 * koştuğu için bu uç gün içinde birden çok zamanlamayla çağrılır (vercel.json).
 * Her koşu `growth:hunter:day:v1` ilerlemesine bakar; hedef dolduysa hemen
 * çıkar, dolmadıysa elindeki süre bütçesi (240 sn) kadar keşfi sürdürür.
 * Günlük özet e-postası günde en fazla bir kez gider (hedefe ulaşılınca ya da
 * 22:00 UTC sonrası koşuda).
 *
 * Güvenlik: `CRON_SECRET` (ya da `JOB_WORKER_SECRET`) tanımlı değilse 503 döner;
 * sır varken yalnız doğru `Authorization: Bearer` / `x-cron-secret` ile çalışır.
 * Elle gerçek koşu için `&force=1` eklenir.
 */
import { createFileRoute } from "@tanstack/react-router";

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function run(request: Request): Promise<Response> {
  const { cronAuthorized, cronConfigured, cronSecretNames } = await import("@/lib/cron-auth");

  if (!cronConfigured()) {
    return json(
      {
        ok: false,
        error: "cron_not_configured",
        message:
          "Zamanlanmış iş için CRON_SECRET (veya JOB_WORKER_SECRET) tanımlı olmalı. Vercel cron bu sırrı `Authorization: Bearer` başlığıyla gönderir.",
      },
      503,
    );
  }
  if (!cronAuthorized(request.headers)) {
    return json({ ok: false, error: "forbidden" }, 403);
  }

  const started = Date.now();
  const force = new URL(request.url).searchParams.get("force") === "1";
  try {
    const { runCustomerHunter } = await import("@/lib/growth/hunter.server");
    const hunter = await runCustomerHunter({
      force,
      timeBudgetMs: 240_000,
      digest: "auto",
    });
    return json({
      ok: hunter.ok,
      hunter,
      secrets: cronSecretNames(process.env),
      ms: Date.now() - started,
    });
  } catch (err) {
    console.warn(
      "[cron] Müşteri Avcısı işi işlenemedi:",
      err instanceof Error ? err.message : String(err),
    );
    return json(
      { ok: false, hunter: { ok: false, error: "hunter_failed" }, ms: Date.now() - started },
      500,
    );
  }
}

export const Route = createFileRoute("/api/cron/hunter")({
  server: {
    handlers: {
      GET: async ({ request }) => run(request),
      POST: async ({ request }) => run(request),
    },
  },
});
