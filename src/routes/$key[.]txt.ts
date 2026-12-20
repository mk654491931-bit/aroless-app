/**
 * GET /<INDEXNOW_KEY>.txt — IndexNow anahtar dosyası.
 *
 * IndexNow, anahtarın `https://<domain>/<key>.txt` adresinde yayınlanmasını
 * ister. Dosyanın içeriği anahtarın kendisidir. `INDEXNOW_KEY` tanımlı değilse
 * ya da istenen adres anahtarla eşleşmiyorsa 404 döner; rastgele adreslere
 * içerik verilmez.
 */
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/$key.txt")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const pathname = new URL(request.url).pathname;
        const match = /^\/([^/]+)\.txt$/.exec(pathname);
        let requested = "";
        try {
          requested = match ? decodeURIComponent(match[1]!) : "";
        } catch {
          requested = "";
        }
        const { validIndexNowKey } = await import("@/lib/growth/indexnow");
        const configured = String(process.env["INDEXNOW_KEY"] ?? "").trim();
        if (!configured || !validIndexNowKey(configured) || requested !== configured) {
          return new Response("Not found", {
            status: 404,
            headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
          });
        }
        return new Response(configured, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
