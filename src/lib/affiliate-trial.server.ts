import { partnerFinderCreditTarget, resolveSignupFinderCredits } from "@/lib/affiliate";

/**
 * ORTAK DENEME KREDİSİ — affiliate kodunun getirdiği yeni ücretsiz hesaba
 * anlaşmadaki ürün bulucu kredisini (varsayılan 3) verir.
 *
 * NEDEN TS TARAFINDA: kredi kaydı `handle_new_user` trigger'ında (standart 2)
 * doğar; promo kodu ise hesap açıldıktan SONRA bağlanır. Bu yüzden yükseltme,
 * kod bağlandıktan sonra yapılır.
 *
 * GÜVENLİ KURAL: yalnız standart 2 hoş geldin kredisi DURUYORSA yükseltir
 * (`partnerFinderCreditTarget`). Mükerrer cihaz/IP yüzünden sıfırlanmış (0)
 * ya da kredisi azalmış hesaba ek kredi yazılmaz.
 */
export async function grantPartnerTrialCredits(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  admin: any,
  args: { userId: string; affiliateId?: string | null },
): Promise<number | null> {
  try {
    let affiliateId = args.affiliateId ?? null;
    if (!affiliateId) {
      const { data: profile } = await admin
        .from("profiles")
        .select("promo_code")
        .eq("id", args.userId)
        .maybeSingle();
      const code = String((profile as { promo_code?: string | null } | null)?.promo_code ?? "")
        .trim()
        .toUpperCase();
      if (!code) return null;
      const { data: promo } = await admin
        .from("promo_codes")
        .select("affiliate_id")
        .eq("code", code)
        .maybeSingle();
      affiliateId = (promo as { affiliate_id?: string | null } | null)?.affiliate_id ?? null;
    }
    if (!affiliateId) return null;

    const { data: aff } = await admin
      .from("affiliates")
      .select("signup_finder_credits")
      .eq("user_id", affiliateId)
      .maybeSingle();
    const desired = resolveSignupFinderCredits(
      (aff as { signup_finder_credits?: number | null } | null)?.signup_finder_credits,
    );
    if (desired === null) return null;

    const { data: current } = await admin
      .from("profiles")
      .select("finder_credits")
      .eq("id", args.userId)
      .maybeSingle();
    const target = partnerFinderCreditTarget({
      currentFinderCredits: (current as { finder_credits?: number | null } | null)?.finder_credits,
      desired,
    });
    if (target === null) return null;

    await admin
      .from("profiles")
      .update({ finder_credits: target })
      .eq("id", args.userId)
      .eq("finder_credits", 2);
    return target;
  } catch (e) {
    // Kredi yükseltmesi kaydı bozmamalı (kayıt akışı devam eder).
    console.warn("[affiliate] deneme kredisi uygulanamadı", e);
    return null;
  }
}
