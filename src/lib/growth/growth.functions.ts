import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { NicheHubResult } from "./niche-pages.server";
import type { NichePageData } from "./niche-page";

/**
 * Büyüme motoru — herkese açık niş sayfaları için sunucu fonksiyonları.
 * Oturum istemez; veri yalnız sunucuda okunur ve istemciye sayfa verisi döner.
 */

export const getNicheHub = createServerFn({ method: "GET" }).handler(
  async (): Promise<NicheHubResult> => {
    const { getNicheHubData } = await import("./niche-pages.server");
    return getNicheHubData();
  },
);

export const getNichePage = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().trim().min(1).max(80) }).parse)
  .handler(async ({ data }): Promise<NichePageData | null> => {
    const { getNichePageData } = await import("./niche-pages.server");
    return getNichePageData(data.slug);
  });
