-- ============================================================================
-- 20261022 GÜVENLİK SIKILAŞTIRMASI — sunucu-yönetimli profil sütunları,
-- arama işleri ve toplu promo kodu listeleme kilidi
--
-- SIRA: Bu dosyayı YALNIZCA `20270101120000_repair_schema_drift.sql`
-- (düşük riskli tablo/kolon/kısıt onarımları) canlıya uygulandıktan ve
-- kontrolleri doğrulandıktan sonra çalıştırın. Bu dosya aşağıdaki 20261022
-- migration'ının canlıdaki eksik parçalarını idempotent biçimde uygular:
--   • profiles: tablo düzeyi UPDATE kaldırılır; istemci yalnız dil, para
--     birimi, bildirim tercihi ve onboarding bayrağını yazabilir.
--   • BEFORE UPDATE tetikleyicisi: bakiye/kota/abonelik sütunlarını istemci
--     yazamaz (service_role ve SECURITY DEFINER sahibi serbesttir).
--   • searches: istemci iş kaydını yazamaz/güncelleyemez (yalnız sunucu).
--   • promo_codes: tüm aktif kodları oturum açmış herkese listeleyen eski
--     politika kaldırılır.
--
-- TEKRAR ÇALIŞTIRILABİLİR. Veri silmez. PostgREST önbelleğini tazeler.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 0) ÖN KOŞUL — profiles'ın eksik kolonları yoksa net hata ver
--    (20270101120000_repair_schema_drift.sql uygulanmadan bu dosya çalışmasın)
-- ---------------------------------------------------------------------------
DO $do$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles'
      AND column_name = 'welcome_credits_granted_at'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles'
      AND column_name = 'admin_credits_granted'
  ) THEN
    RAISE EXCEPTION
      'Önce 20270101120000_repair_schema_drift.sql dosyasını çalıştırın: profiles eksik kolonları (welcome_credits_granted_at, admin_credits_granted) bulunamadı.';
  END IF;
END;
$do$;


-- ---------------------------------------------------------------------------
-- 1) PROFILES — YETKİ MODELİ (istismar yüzeyini kapat)
--    Tablo düzeyi UPDATE kaldırılır; yalnız güvenli dört sütun istemciye açılır.
--    (Tablo düzeyi UPDATE varken sütun bazlı REVOKE fiilen etkisizdir.)
-- ---------------------------------------------------------------------------
REVOKE ALL ON public.profiles FROM authenticated, anon;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (language, currency, notifications_enabled, onboarding_completed)
  ON public.profiles TO authenticated;


-- ---------------------------------------------------------------------------
-- 2) PROFILES — SUNUCU-YÖNETİMLİ SÜTUNLARI KORUYAN TETİKLEYİCİ
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.profiles_guard_server_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $function$
BEGIN
  -- service_role (sunucu) ve SECURITY DEFINER sahibi (postgres) serbest.
  IF current_user IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  IF NEW.credits IS DISTINCT FROM OLD.credits
     OR NEW.finder_credits IS DISTINCT FROM OLD.finder_credits
     OR NEW.sim_credits IS DISTINCT FROM OLD.sim_credits
     OR NEW.credits_spent IS DISTINCT FROM OLD.credits_spent
     OR NEW.credits_reset_at IS DISTINCT FROM OLD.credits_reset_at
     OR NEW.welcome_credits_granted_at IS DISTINCT FROM OLD.welcome_credits_granted_at
     OR NEW.admin_credits_granted IS DISTINCT FROM OLD.admin_credits_granted
     OR NEW.referred_by IS DISTINCT FROM OLD.referred_by
     OR NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier
     OR NEW.subscription_status IS DISTINCT FROM OLD.subscription_status
     OR NEW.current_period_start IS DISTINCT FROM OLD.current_period_start
     OR NEW.current_period_end IS DISTINCT FROM OLD.current_period_end
     OR NEW.next_billed_at IS DISTINCT FROM OLD.next_billed_at
  THEN
    RAISE EXCEPTION 'server_managed_profile_columns'
      USING ERRCODE = '42501',
            HINT = 'Bakiye, kota ve abonelik alanları yalnız sunucu tarafından yazılır.';
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.profiles_guard_server_columns() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS profiles_guard_server_columns ON public.profiles;
CREATE TRIGGER profiles_guard_server_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_guard_server_columns();


-- ---------------------------------------------------------------------------
-- 3) SEARCHES — İSTEMCİ YAZAMAZ
--    İstemci sahte "completed" sonuç yazamasın; işleri yalnız sunucu günceller.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "searches_update_own" ON public.searches;
DROP POLICY IF EXISTS "searches_insert_own" ON public.searches;
REVOKE INSERT, UPDATE, DELETE ON public.searches FROM authenticated, anon;
GRANT SELECT ON public.searches TO authenticated;


-- ---------------------------------------------------------------------------
-- 4) PROMO CODES — TOPLU LİSTELEME KAPATILIR
--    Oturum açmış herkese tüm aktif kodları (affiliate sahibiyle) listeleyen
--    politika kaldırılır; kod doğrulama sunucu tarafında yapılır.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated view active codes" ON public.promo_codes;


-- ---------------------------------------------------------------------------
-- 5) PostgREST şema önbelleğini tazele
-- ---------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';


-- ---------------------------------------------------------------------------
-- 6) KONTROL — tüm satırlar "ok = true" olmalı
-- ---------------------------------------------------------------------------
SELECT kontrol, ok FROM (
  SELECT 'fonksiyon: profiles_guard_server_columns' AS kontrol,
         to_regprocedure('public.profiles_guard_server_columns()') IS NOT NULL AS ok
  UNION ALL SELECT 'tetikleyici: profiles_guard_server_columns',
    EXISTS (
      SELECT 1 FROM pg_trigger t
      JOIN pg_class c ON c.oid = t.tgrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = 'profiles'
        AND t.tgname = 'profiles_guard_server_columns'
        AND NOT t.tgisinternal
    )
  UNION ALL SELECT 'yetki: profiles.credits istemciye kapalı',
    NOT has_column_privilege('authenticated', 'public.profiles', 'credits', 'UPDATE')
  UNION ALL SELECT 'yetki: profiles.language istemciye açık',
    has_column_privilege('authenticated', 'public.profiles', 'language', 'UPDATE')
  UNION ALL SELECT 'politika: searches_update_own kaldırıldı',
    NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'searches'
        AND policyname = 'searches_update_own'
    )
  UNION ALL SELECT 'politika: searches_insert_own kaldırıldı',
    NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'searches'
        AND policyname = 'searches_insert_own'
    )
  UNION ALL SELECT 'politika: Authenticated view active codes kaldırıldı',
    NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'promo_codes'
        AND policyname = 'Authenticated view active codes'
    )
) AS checks;
