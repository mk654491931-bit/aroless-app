import { createFileRoute } from "@tanstack/react-router";
import { guardPublic, jsonError, readJsonBody } from "@/lib/api-guard.server";

/**
 * Araç kullanım olaylarını toplu sayaç olarak kaydeder.
 * Gövde: `{ events: [{ toolId, type, count? }] }` — en fazla 25 satır.
 * Kişisel veri kabul edilmez; yalnız araç, olay türü ve adet işlenir.
 */
export const Route = createFileRoute("/api/public/tool-stats")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const limited = await guardPublic(request, "tool-stats", 120, 60);
        if (limited) return limited;

        const body = await readJsonBody<{ events?: unknown }>(request, 16 * 1024);
        if (!body || !Array.isArray(body.events)) {
          return jsonError(400, "Geçersiz istatistik isteği.");
        }

        const { saveToolStatEvents } = await import("@/lib/tool-stats.server");
        const result = await saveToolStatEvents(body.events);
        // İstemci kuyruğu yalnız `saved: true` görünce temizlenir; altyapı yoksa
        // kullanıcıya hata gösterilmez, olaylar tarayıcıda kalır.
        return Response.json({ ok: true, ...result });
      },
    },
  },
});
