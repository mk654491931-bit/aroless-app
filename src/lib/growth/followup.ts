/**
 * BÜYÜME MOTORU — hesaplayıcı e-posta takip serisi (saf; ağ/DB YOK).
 *
 * SERİ: 4 e-posta, kayıt gününden itibaren 0, 2, 5 ve 8. günlerde.
 *   gün 0 → hesaplama sonucu + sayfa bağlantısı (kayıt anında denenir)
 *   gün 2 → sonucu kâra çeviren 3 kural
 *   gün 5 → bu haftanın ölçülmüş ürün sinyalleri (/kazanan-urun)
 *   gün 8 → ürün bulucuyu ücretsiz deneme daveti
 *
 * KURAL: Adım atlama yok. E-posta gönderilemezse adım ilerlemez, ertesi gün
 * yeniden denenir. Çıkış yapan (unsubscribed_at dolu) kayda hiç e-posta gitmez.
 */

export const FOLLOWUP_DAY_OFFSETS = [0, 2, 5, 8] as const;
export const FOLLOWUP_STEP_COUNT = FOLLOWUP_DAY_OFFSETS.length;

export type FollowupLocale = "tr" | "en" | "es";

export type FollowupLead = {
  email: string;
  calculator: string;
  locale: string;
  inputs: Record<string, unknown>;
  result: Record<string, unknown>;
  followup_step: number;
  followup_next_at: string | null;
  unsubscribed_at: string | null;
};

export function normalizeLocale(value: unknown): FollowupLocale {
  const v = String(value ?? "").toLowerCase().slice(0, 2);
  if (v === "en" || v === "es") return v;
  return "tr";
}

/** Gönderilen adımdan sonraki adıma kaç gün sonra geçileceği. Son adımda null. */
export function nextGapDaysAfter(step: number): number | null {
  if (!Number.isInteger(step) || step < 0) return null;
  if (step + 1 >= FOLLOWUP_STEP_COUNT) return null;
  return FOLLOWUP_DAY_OFFSETS[step + 1]! - FOLLOWUP_DAY_OFFSETS[step]!;
}

/** Başarılı gönderim sonrası satırın yeni durumu. */
export function planAfterSend(
  step: number,
  now: number,
): { followup_step: number; followup_next_at: string | null } {
  const gap = nextGapDaysAfter(step);
  return {
    followup_step: Math.min(step + 1, FOLLOWUP_STEP_COUNT),
    followup_next_at: gap === null ? null : new Date(now + gap * 86_400_000).toISOString(),
  };
}

/** Başarısız gönderim: adım değişmez, ertesi gün yeniden denenir. */
export function planAfterFailure(now: number): { followup_next_at: string } {
  return { followup_next_at: new Date(now + 86_400_000).toISOString() };
}

/** Kayda e-posta gitmeli mi? Çıkış yapan, biten veya zamanı gelmemiş kayıt hayır. */
export function isLeadDue(lead: FollowupLead, now: number): boolean {
  if (lead.unsubscribed_at) return false;
  if (!Number.isInteger(lead.followup_step)) return false;
  if (lead.followup_step < 0 || lead.followup_step >= FOLLOWUP_STEP_COUNT) return false;
  if (!lead.followup_next_at) return true;
  const due = Date.parse(lead.followup_next_at);
  return Number.isFinite(due) && due <= now;
}
