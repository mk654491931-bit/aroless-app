import { describe, expect, it } from "vitest";
import {
  AFFILIATE_CODE_DISCOUNT_PCT,
  AFFILIATE_CODE_PATTERN,
  COMMISSION_MAX_MONTHS,
  DEFAULT_COMMISSION_RATE_PCT,
  DEFAULT_SIGNUP_FINDER_CREDITS,
  partnerFinderCreditTarget,
  resolveSignupFinderCredits,
  MIN_COMMISSION_GROSS_CENTS,
  MIN_PAYOUT_CENTS,
  clampCommissionRate,
  commissionMonthsRemaining,
  computeCommissionCents,
  isCommissionStatus,
  isEligibleAffiliate,
  isSelfReferralDevice,
  isPayoutMethod,
  isValidAffiliateCode,
  isWithinCommissionWindow,
  paddlePrefillDiscountCode,
  payoutEligibility,
  shouldEarnCommission,
} from "./affiliate";

describe("affiliate commission math", () => {
  it("computes 30% recurring commission on a Pro payment", () => {
    // Pro = $29/mo → 2900 cents → 870 cents commission.
    expect(computeCommissionCents(2900, DEFAULT_COMMISSION_RATE_PCT)).toBe(870);
  });

  it("computes 30% on a Business payment with rounding", () => {
    // Business = $79/mo → 7900 → 2370.
    expect(computeCommissionCents(7900, 30)).toBe(2370);
  });

  it("rounds to the nearest minor unit", () => {
    // 1000 * 33.333% = 333.33 → 333.
    expect(computeCommissionCents(1000, 33.333)).toBe(333);
    // 1000 * 66.667% = 666.67 → 667.
    expect(computeCommissionCents(1000, 66.667)).toBe(667);
  });

  it("never returns dust below 1 minor unit for a valid payment", () => {
    // 100 * 0.5% → 0.5 → floors to 1 (minimum meaningful commission).
    expect(computeCommissionCents(100, 0.5)).toBe(1);
  });

  it("returns 0 for payments below the anti-dust threshold", () => {
    expect(computeCommissionCents(99, 30)).toBe(0);
    expect(computeCommissionCents(MIN_COMMISSION_GROSS_CENTS - 1, 30)).toBe(0);
  });

  it("returns 0 for zero / negative / NaN gross amounts", () => {
    expect(computeCommissionCents(0, 30)).toBe(0);
    expect(computeCommissionCents(-500, 30)).toBe(0);
    expect(computeCommissionCents(Number.NaN, 30)).toBe(0);
  });

  it("returns 0 for a 0% rate (revoked-but-paid-out guard)", () => {
    expect(computeCommissionCents(2900, 0)).toBe(0);
  });

  it("clamps out-of-band rates into the legal 0-100 band", () => {
    expect(clampCommissionRate(150)).toBe(100);
    expect(clampCommissionRate(-10)).toBe(0);
    expect(clampCommissionRate(Number.NaN)).toBe(DEFAULT_COMMISSION_RATE_PCT);
    expect(clampCommissionRate(29.4)).toBe(29.4);
  });
});

describe("komisyon penceresi — bir müşteri için en fazla 12 ay", () => {
  it("pencere 12 ay (ürün kararı: 30% × en fazla 12 ay)", () => {
    expect(COMMISSION_MAX_MONTHS).toBe(12);
  });

  it("12 aya kadar komisyon yazmaya izin verir", () => {
    for (let paid = 0; paid <= 11; paid += 1) {
      expect(isWithinCommissionWindow(paid), `${paid}. ay`).toBe(true);
    }
    expect(isWithinCommissionWindow(12)).toBe(false);
    expect(isWithinCommissionWindow(13)).toBe(false);
  });

  it("müşteri kaç ay ücretli kaldıysa o kadar ay kazanç bırakır", () => {
    // 4 ay ücretli kalan müşteri → pencere 8 ay daha AÇIK kalır (komisyon 4 ay yazıldı).
    expect(commissionMonthsRemaining(4)).toBe(8);
    expect(isWithinCommissionWindow(4)).toBe(true);
    // 12 aylık penceresi dolu müşteri → yeni komisyon yok.
    expect(commissionMonthsRemaining(12)).toBe(0);
  });

  it("geçersiz ay sayısını affiliate LEHİNE olmayacak şekilde yorumlar", () => {
    expect(commissionMonthsRemaining(Number.NaN)).toBe(COMMISSION_MAX_MONTHS);
    expect(commissionMonthsRemaining(-5)).toBe(COMMISSION_MAX_MONTHS);
    expect(commissionMonthsRemaining(2.9)).toBe(10); // tam ay sayılır
    // Sınır değeri verilirse o kullanılır (oran/müşteri bazlı özel pencere).
    expect(commissionMonthsRemaining(3, 6)).toBe(3);
    expect(commissionMonthsRemaining(3, Number.NaN)).toBe(9);
  });
});

describe("affiliate eligibility", () => {
  it("only verified affiliates earn", () => {
    expect(isEligibleAffiliate("verified")).toBe(true);
    expect(isEligibleAffiliate("pending")).toBe(false);
    expect(isEligibleAffiliate("revoked")).toBe(false);
    expect(isEligibleAffiliate(null)).toBe(false);
    expect(isEligibleAffiliate(undefined)).toBe(false);
  });

  it("requires a positive gross amount and a completed transaction", () => {
    const base = { status: "verified", amountCents: 2900 };
    expect(shouldEarnCommission({ ...base, eventType: "transaction.completed" })).toBe(true);
    // Refunds/chargebacks carry no positive amount → no commission event.
    expect(
      shouldEarnCommission({ ...base, eventType: "transaction.completed", amountCents: 0 }),
    ).toBe(false);
    expect(
      shouldEarnCommission({ ...base, eventType: "transaction.completed", amountCents: -2900 }),
    ).toBe(false);
    // Only the completed-payment event triggers a commission.
    expect(shouldEarnCommission({ ...base, eventType: "subscription.canceled" })).toBe(false);
    // Pending/revoked affiliates never earn even with a paid event.
    expect(
      shouldEarnCommission({ ...base, eventType: "transaction.completed", status: "pending" }),
    ).toBe(false);
  });
});

describe("affiliate payout rules", () => {
  it("pays out only when the pending balance reaches the $75 threshold", () => {
    expect(MIN_PAYOUT_CENTS).toBe(7500);
    expect(payoutEligibility(7499).eligible).toBe(false);
    expect(payoutEligibility(7500).eligible).toBe(true);
    expect(payoutEligibility(9000).eligible).toBe(true);
  });

  it("reports how much is left before the next payout", () => {
    expect(payoutEligibility(0).remainingCents).toBe(7500);
    expect(payoutEligibility(5000).remainingCents).toBe(2500);
    expect(payoutEligibility(7500).remainingCents).toBe(0);
    // Above the threshold the remaining amount never goes negative.
    expect(payoutEligibility(12000).remainingCents).toBe(0);
  });

  it("treats invalid pending values as zero", () => {
    expect(payoutEligibility(Number.NaN).eligible).toBe(false);
    expect(payoutEligibility(-100).remainingCents).toBe(7500);
  });

  it("validates payout methods and commission statuses", () => {
    expect(isPayoutMethod("wise")).toBe(true);
    expect(isPayoutMethod("iban")).toBe(true);
    expect(isPayoutMethod("other")).toBe(true);
    expect(isPayoutMethod("paypal")).toBe(false);
    expect(isPayoutMethod(null)).toBe(false);

    expect(isCommissionStatus("pending")).toBe(true);
    expect(isCommissionStatus("paid")).toBe(true);
    expect(isCommissionStatus("reversed")).toBe(true);
    expect(isCommissionStatus("unknown")).toBe(false);
  });
});

describe("affiliate kodu — admin yazar, indirim taşımaz", () => {
  it("affiliate kodu indirim TAŞIMAZ (indirimler Paddle'da tanımlanır)", () => {
    // Çift kaynak olmaması için koda yazılan indirim her zaman 0'dır.
    expect(AFFILIATE_CODE_DISCOUNT_PCT).toBe(0);
  });

  it("sunucunun kabul ettiği kodları geçerli sayar", () => {
    for (const code of ["AYSE20", "ayse-20", "MEHMET_Y", "abc", "A".repeat(32)]) {
      expect(isValidAffiliateCode(code), code).toBe(true);
      // İstemci kuralı ile sunucunun zod şeması aynı olmalı.
      expect(AFFILIATE_CODE_PATTERN.test(code.trim())).toBe(true);
    }
  });

  it("boşluğu kırpar ama geçersiz karakteri/uzunluğu reddeder", () => {
    expect(isValidAffiliateCode("  AYSE20  ")).toBe(true);
    expect(isValidAffiliateCode("")).toBe(false);
    expect(isValidAffiliateCode("ab")).toBe(false); // 3 karakterden kısa
    expect(isValidAffiliateCode("A".repeat(33))).toBe(false); // 32'den uzun
    expect(isValidAffiliateCode("AYSE 20")).toBe(false); // iç boşluk
    expect(isValidAffiliateCode("AYŞE20")).toBe(false); // ş kod şemasında yok
    expect(isValidAffiliateCode("AYSE%20")).toBe(false);
  });
});

describe("paddlePrefillDiscountCode — ödeme ekranına ön-doldurma", () => {
  it("indirim taşıyan kodu ön-doldurur (büyük harfe çevirir)", () => {
    expect(paddlePrefillDiscountCode({ code: " ayse20 ", discountPct: 20 })).toBe("AYSE20");
  });

  it("AFFILIATE kodunu ASLA göndermez (indirim taşımaz, Paddle'da kaydı olmayabilir)", () => {
    // %30 komisyon kodu müşteriye "geçersiz kod" hatası göstermemeli.
    expect(paddlePrefillDiscountCode({ code: "AYSE30", discountPct: 0 })).toBeNull();
    expect(paddlePrefillDiscountCode({ code: "AYSE30", discountPct: null })).toBeNull();
    expect(paddlePrefillDiscountCode({ code: "AYSE30" })).toBeNull();
  });

  it("kodsuz / geçersiz kod / anlamsız yüzdede null döner", () => {
    expect(paddlePrefillDiscountCode({ code: null, discountPct: 20 })).toBeNull();
    expect(paddlePrefillDiscountCode({ code: "ab", discountPct: 20 })).toBeNull();
    expect(paddlePrefillDiscountCode({ code: "%20OFF", discountPct: 20 })).toBeNull();
    expect(paddlePrefillDiscountCode({ code: "AYSE20", discountPct: -5 })).toBeNull();
    expect(paddlePrefillDiscountCode({ code: "AYSE20", discountPct: Number.NaN })).toBeNull();
  });
});

describe("affiliate deneme kredisi — varsayılan 3", () => {
  it("boş/geçersiz değer varsayılan 3 krediye döner", () => {
    expect(DEFAULT_SIGNUP_FINDER_CREDITS).toBe(3);
    expect(resolveSignupFinderCredits(null)).toBe(3);
    expect(resolveSignupFinderCredits(undefined)).toBe(3);
    expect(resolveSignupFinderCredits("abc")).toBe(3);
    expect(resolveSignupFinderCredits(0)).toBe(3);
    expect(resolveSignupFinderCredits(11)).toBe(3);
  });

  it("admin özel değer girerse 1-10 arası o değer kullanılır", () => {
    expect(resolveSignupFinderCredits(5)).toBe(5);
    expect(resolveSignupFinderCredits("4")).toBe(4);
  });

  it("standart hoş geldin kredisi 2 veya 3 ise yalnız yükseltme yapılır", () => {
    expect(partnerFinderCreditTarget({ currentFinderCredits: 2, desired: null })).toBe(3);
    expect(partnerFinderCreditTarget({ currentFinderCredits: 2, desired: 5 })).toBe(5);
    // Yeni standart 3: varsayılan 3 hedefi değişiklik yapmaz, özel 5 yükseltir.
    expect(partnerFinderCreditTarget({ currentFinderCredits: 3, desired: null })).toBeNull();
    expect(partnerFinderCreditTarget({ currentFinderCredits: 3, desired: 5 })).toBe(5);
    // Kredi azalmış/engellenmişse ek kredi verilmez; düşük hedef geri düşürmez.
    expect(partnerFinderCreditTarget({ currentFinderCredits: 0, desired: null })).toBeNull();
    expect(partnerFinderCreditTarget({ currentFinderCredits: 1, desired: null })).toBeNull();
    expect(partnerFinderCreditTarget({ currentFinderCredits: 3, desired: 2 })).toBeNull();
  });
});

describe("isSelfReferralDevice — kendi kendini komisyon koruması", () => {
  const AFFILIATE = "aff-1";

  it("aynı cihazdan kendi koduyla açılan ikinci hesabı yakalar", () => {
    // Kayıt cihazı affiliate'in kendi hesabında kayıtlı → komisyon yazılMAMALI.
    expect(
      isSelfReferralDevice({
        affiliateUserId: AFFILIATE,
        deviceUserIds: ["other-user", AFFILIATE],
      }),
    ).toBe(true);
  });

  it("farklı cihazdan gelen meşru referansı ENGELLEMEZ", () => {
    expect(isSelfReferralDevice({ affiliateUserId: AFFILIATE, deviceUserIds: ["musteri-1"] })).toBe(
      false,
    );
    expect(isSelfReferralDevice({ affiliateUserId: AFFILIATE, deviceUserIds: [] })).toBe(false);
  });

  it("kodun sahibi yoksa ya da cihaz kaydı yoksa engelleme yapmaz", () => {
    expect(isSelfReferralDevice({ affiliateUserId: null, deviceUserIds: [AFFILIATE] })).toBe(false);
    expect(isSelfReferralDevice({ affiliateUserId: AFFILIATE })).toBe(false);
    expect(
      isSelfReferralDevice({ affiliateUserId: AFFILIATE, deviceUserIds: [null, undefined] }),
    ).toBe(false);
  });
});
