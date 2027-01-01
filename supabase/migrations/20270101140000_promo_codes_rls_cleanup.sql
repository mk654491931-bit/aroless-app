-- ============================================================================
-- PROMO KODLARI — KALAN TOPLU LİSTELEME POLİTİKASINI KALDIR
--
-- 20270101130000_security_hardening_20261022.sql yalnız
-- "Authenticated view active codes" politikasını düşürdü. Daha eski
-- "anyone_can_validate_active_promo_codes" politikası duruyordu ve oturum
-- açmış HER kullanıcıya tüm aktif promo kodlarını (affiliate_id dahil)
-- listeletiyordu. Bu dosya o politikayı da kaldırır.
--
-- Ayrıca servis rolü olmayan ortamlarda affiliate panelinin kendi kodunu ve
-- kendi kodunun kullanımlarını görebilmesi için sahiplik bazlı SELECT
-- politikaları ekler. Admin ve tüm yazma işlemleri service_role üzerindedir;
-- istemcinin promo_codes üzerinde yazma yetkisi kalmaz.
--
-- TEKRAR ÇALIŞTIRILABİLİR. Veri silmez. PostgREST önbelleğini tazeler.
-- ============================================================================

DROP POLICY IF EXISTS "anyone_can_validate_active_promo_codes" ON public.promo_codes;
DROP POLICY IF EXISTS "Authenticated view active codes" ON public.promo_codes;

-- Affiliate yalnız KENDİ kodunu okuyabilir (panel + performans için).
DROP POLICY IF EXISTS "Affiliates view own promo codes" ON public.promo_codes;
CREATE POLICY "Affiliates view own promo codes" ON public.promo_codes
  FOR SELECT TO authenticated
  USING (affiliate_id = auth.uid());

-- Affiliate yalnız KENDİ koduna yazılan atıf satırlarını okuyabilir.
DROP POLICY IF EXISTS "Affiliates view redemptions of own codes" ON public.promo_redemptions;
CREATE POLICY "Affiliates view redemptions of own codes" ON public.promo_redemptions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.promo_codes pc
      WHERE pc.code = promo_redemptions.code
        AND pc.affiliate_id = auth.uid()
    )
  );

-- Promo kodu yazma yetkisi yalnız sunucuda (service_role).
REVOKE INSERT, UPDATE, DELETE ON public.promo_codes FROM authenticated, anon;
GRANT SELECT ON public.promo_codes TO authenticated;

NOTIFY pgrst, 'reload schema';

-- KONTROL — tüm satırlar "ok = true" olmalı
SELECT kontrol, ok FROM (
  SELECT 'politika: anyone_can_validate_active_promo_codes kaldırıldı' AS kontrol,
         NOT EXISTS (
           SELECT 1 FROM pg_policies
           WHERE schemaname = 'public' AND tablename = 'promo_codes'
             AND policyname = 'anyone_can_validate_active_promo_codes'
         ) AS ok
  UNION ALL SELECT 'politika: Authenticated view active codes kaldırıldı',
    NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'promo_codes'
        AND policyname = 'Authenticated view active codes'
    )
  UNION ALL SELECT 'politika: Affiliates view own promo codes var',
    EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'promo_codes'
        AND policyname = 'Affiliates view own promo codes'
    )
  UNION ALL SELECT 'politika: Affiliates view redemptions of own codes var',
    EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'promo_redemptions'
        AND policyname = 'Affiliates view redemptions of own codes'
    )
  UNION ALL SELECT 'yetki: promo_codes yazma istemciye kapalı',
    NOT has_table_privilege('authenticated', 'public.promo_codes', 'INSERT')
    AND NOT has_table_privilege('authenticated', 'public.promo_codes', 'UPDATE')
    AND NOT has_table_privilege('authenticated', 'public.promo_codes', 'DELETE')
) AS checks;
