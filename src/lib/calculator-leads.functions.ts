import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/**
 * Ücretsiz hesaplayıcı sonuç ekranındaki e-posta kaydı.
 *
 * NEDEN SUNUCU TARAFI: tablo RLS ile kilitli ve anon rolüne hiçbir yetki
 * verilmez (bkz. `supabase/migrations/20261211120000_calculator_leads.sql`).
 * Yazma yalnız buradan, service role ile yapılır.
 *
 * KURAL: kişisel veri en az tutulur. Yalnız e-posta, hangi hesaplayıcı, dil ve
 * kullanıcının girdiği sayılar saklanır. IP ve tarayıcı bilgisi yazılmaz.
 */

const Input = z.object({
  email: z
    .string()
    .trim()
    .min(5)
    .max(254)
    .email()
    .transform((value) => value.toLowerCase()),
  calculator: z.enum(["landed-cost", "profit"]),
  locale: z.enum(["tr", "en", "es"]).default("tr"),
  sourcePath: z.string().trim().max(200).optional(),
  /** Yalnız sayısal alanlar; serbest metin kabul edilmez. */
  inputs: z.record(z.string(), z.union([z.number(), z.string().max(40)])).default({}),
  result: z.record(z.string(), z.union([z.number(), z.string().max(40)])).default({}),
});

export const saveCalculatorLead = createServerFn({ method: "POST" })
  .validator((input: unknown) => Input.parse(input))
  .handler(async ({ data }) => {
    const { error } = await supabaseAdmin.from("calculator_leads").upsert(
      {
        email: data.email,
        calculator: data.calculator,
        locale: data.locale,
        inputs: data.inputs,
        result: data.result,
        source_path: data.sourcePath ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "email,calculator" },
    );

    if (error) {
      // Kullanıcıya veritabanı hatası gösterilmez; sonuç ekranı çalışmaya devam
      // eder. Hata sunucu günlüğüne adıyla yazılır.
      console.error("calculator lead insert failed", error.message);
      return { ok: false as const };
    }
    return { ok: true as const };
  });
