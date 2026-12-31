-- ============================================================================
-- PROMO KODU İNDİRİM KISITI ONARIMI (affiliate kodları indirimsizdir).
--
-- SORUN: `20261008000000_affiliate_codes_no_discount.sql` canlı veritabanına
-- uygulanmamıştı. Tabloda eski `promo_codes_discount_range` kısıtı
-- (`discount_pct >= 1`) kalmıştı. Affiliate'e kod verilirken kod indirimsiz
-- eklenir (`discount_pct = 0`) ve insert şu hatayla düşüyordu:
--   new row for relation "promo_codes" violates check constraint
--   "promo_codes_discount_range"
--
-- ÇÖZÜM: Kısıt 0'ı geçerli sayacak şekilde yeniden tanımlanır; varsayılan
-- 0 olur. Idempotenttir (tekrar çalıştırmak zarar vermez).
-- ============================================================================

ALTER TABLE public.promo_codes DROP CONSTRAINT IF EXISTS promo_codes_discount_range;

ALTER TABLE public.promo_codes
  ADD CONSTRAINT promo_codes_discount_range CHECK (discount_pct >= 0 AND discount_pct <= 100);

ALTER TABLE public.promo_codes ALTER COLUMN discount_pct SET DEFAULT 0;

COMMENT ON COLUMN public.promo_codes.discount_pct IS
  '0 = indirim yok (yalnız komisyon atfı/sayım). İndirimler Paddle panelinde tanımlanır; uygulama checkout''a indirim kodu göndermez.';
