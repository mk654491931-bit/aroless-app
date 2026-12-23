import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { nicheBySlug } from "./niches";

/**
 * Niş sayfası e-posta kayıt formu (sunucu fonksiyonu).
 *
 * NEDEN SUNUCU TARAFI: `calculator_leads` tablosu RLS ile kilitlidir; anon ve
 * authenticated rollerine hiçbir yetki verilmez. Yazma yalnız buradan, service
 * role ile yapılır. Kişisel veri en az tutulur: yalnız e-posta, nişin slug'ı
 * ve görünen adı, dil ve gelinen sayfa yolu saklanır. IP ve tarayıcı bilgisi
 * tabloya yazılmaz.
 *
 * KÖTÜYE KULLANIM: istek IP ve e-posta başına saatlik sınırla korunur
 * (`src/lib/api-guard.server.ts`).
 */

const Input = z.object({
  email: z
    .string()
    .trim()
    .min(5)
    .max(254)
    .email()
    .transform((value) => value.toLowerCase()),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  sourcePath: z.string().trim().max(200).optional(),
  /** Kaynak etiketli bağlantının `utm_campaign` değeri (video taslak kimliği). */
  video: z.string().trim().max(40).optional(),
});

/** IP başına saatlik kayıt sınırı. */
const IP_LIMIT = 10;
const IP_WINDOW_SECONDS = 3600;

/** Aynı adres için saatlik kayıt sınırı. */
const EMAIL_LIMIT = 3;
const EMAIL_WINDOW_SECONDS = 3600;

export type SubscribeNicheLeadResult = { ok: boolean };

export const subscribeNicheLeadFn = createServerFn({ method: "POST" })
  .validator((input: unknown) => Input.parse(input))
  .handler(async ({ data }): Promise<SubscribeNicheLeadResult> => {
    const niche = nicheBySlug(data.slug);
    if (!niche) return { ok: false };

    const { clientIp, hashValue, rateLimit } = await import("@/lib/api-guard.server");

    let ip = "unknown";
    try {
      ip = clientIp(getRequest());
    } catch {
      // İstek bağlamı yoksa (yerel test) yalnız e-posta kovası uygulanır.
    }
    const ipKey = await hashValue(ip);
    const emailKey = await hashValue(data.email);

    if (await rateLimit(`niche-lead:ip:${ipKey}`, IP_LIMIT, IP_WINDOW_SECONDS)) {
      return { ok: false };
    }
    if (await rateLimit(`niche-lead:email:${emailKey}`, EMAIL_LIMIT, EMAIL_WINDOW_SECONDS)) {
      return { ok: false };
    }

    let baseUrl: string | undefined;
    try {
      const { siteBaseUrl } = await import("@/lib/site-url");
      baseUrl = siteBaseUrl(getRequest()) || undefined;
    } catch {
      /* istek bağlamı yoksa varsayılan adres kullanılır */
    }

    const { isVideoDraftId } = await import("./social-post");
    const video = isVideoDraftId(data.video) ? data.video : null;
    const { subscribeNicheLead } = await import("./niche-lead.server");
    const result = await subscribeNicheLead(
      {
        email: data.email,
        slug: niche.slug,
        name: niche.name,
        sourcePath: data.sourcePath ?? null,
        video,
      },
      baseUrl ? { baseUrl } : {},
    );
    return { ok: result.ok };
  });
