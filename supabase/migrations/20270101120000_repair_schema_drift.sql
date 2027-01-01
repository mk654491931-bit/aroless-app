-- ============================================================================
-- CANLI ŞEMA KAYMASI ONARIMI — eksik tablo, kolon, fonksiyon ve kısıtlar
--
-- NEDEN: Canlı veritabanında bazı eski migration'lar hiç uygulanmamış ya da
-- yarı uygulanmıştı. Ölçülen eksikler:
--   • Tablolar : credit_usage_log, free_credit_audit, roi_entries,
--                store_audits, creative_assets
--   • profiles : public_id, user_id_number, welcome_credits_granted_at,
--                admin_credits_granted
--   • subscriptions: paddle_subscription_id, paddle_customer_id, tier,
--                currency, current_period_start, next_billed_at,
--                cancel_at_period_end, canceled_at, created_at
--                (tablo eski şekliyle vardı; CREATE TABLE IF NOT EXISTS
--                yüzünden 20260907 migration'ı kolonları eklememişti)
--   • Fonksiyonlar: gen_public_id, set_public_id, protect_public_id,
--                is_admin_email, is_designated_admin, get_initial_credits,
--                log_ai_usage, claim_admin_daily_credits,
--                profiles_guard_server_columns
--   • Kısıtlar : promo_codes_discount_range (0 indirimine izin vermeli),
--                calculator_leads_calculator_check ('niche' değeri)
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR (idempotent): var olan nesneyi atlar,
-- politikaları önce düşürüp yeniden kurar. VERİ SİLMEZ. Yalnızca eksik
-- kolonların güvenli başlangıç değerlerini tamamlar.
--
-- ÇALIŞTIRMA: Supabase Dashboard → SQL Editor → New query → dosyanın tamamını
-- yapıştır → Run. Son SELECT tüm kontrollerin "ok" olduğunu göstermeli.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1) EKSİK TABLOLAR
-- ---------------------------------------------------------------------------

-- 1a) credit_usage_log — AI kullanım defteri (aylık plan sayaçları, hesap
--     dışa aktarma/silme ve admin kullanım ekranı bu tabloyu okur/yazar).
CREATE TABLE IF NOT EXISTS public.credit_usage_log (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tool        text NOT NULL,
  credits     integer NOT NULL DEFAULT 1,
  model       text,
  duration_ms integer,
  success     boolean NOT NULL DEFAULT true,
  meta        jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS credit_usage_log_user_created_idx
  ON public.credit_usage_log (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credit_usage_log_user_tool
  ON public.credit_usage_log (user_id, tool, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credit_usage_log_created
  ON public.credit_usage_log (created_at DESC);

REVOKE ALL ON public.credit_usage_log FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.credit_usage_log TO authenticated;
GRANT ALL ON public.credit_usage_log TO service_role;
ALTER TABLE public.credit_usage_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own credit usage" ON public.credit_usage_log;
CREATE POLICY "Users view own credit usage" ON public.credit_usage_log
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins view all credit usage" ON public.credit_usage_log;
CREATE POLICY "Admins view all credit usage" ON public.credit_usage_log
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 1b) free_credit_audit — ücretsiz kayıt kredisi denetim kaydı (kötüye
--     kullanım tespiti ve admin paneli).
CREATE TABLE IF NOT EXISTS public.free_credit_audit (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  email       text,
  visitor_id  text,
  ip_hash     text,
  granted     boolean NOT NULL,
  credits     integer NOT NULL DEFAULT 0,
  sim_credits integer NOT NULL DEFAULT 0,
  reason      text NOT NULL DEFAULT 'signup',
  source      text NOT NULL DEFAULT 'unknown',
  meta        jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_free_credit_audit_created_at
  ON public.free_credit_audit (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_free_credit_audit_visitor
  ON public.free_credit_audit (visitor_id);
CREATE INDEX IF NOT EXISTS idx_free_credit_audit_ip
  ON public.free_credit_audit (ip_hash);

REVOKE ALL ON public.free_credit_audit FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.free_credit_audit TO authenticated;
GRANT ALL ON public.free_credit_audit TO service_role;
ALTER TABLE public.free_credit_audit ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view free credit audit" ON public.free_credit_audit;
CREATE POLICY "Admins can view free credit audit" ON public.free_credit_audit
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 1c) roi_entries — kullanıcının gerçek kâr/ROI kayıtları.
CREATE TABLE IF NOT EXISTS public.roi_entries (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_name        text NOT NULL,
  platform            text NOT NULL DEFAULT 'Shopify',
  country             text NOT NULL DEFAULT 'US',
  currency            text NOT NULL DEFAULT 'USD',
  cost_price          numeric NOT NULL DEFAULT 0,
  sell_price          numeric NOT NULL DEFAULT 0,
  shipping_cost       numeric NOT NULL DEFAULT 0,
  other_cost          numeric NOT NULL DEFAULT 0,
  ad_spend            numeric NOT NULL DEFAULT 0,
  orders              integer NOT NULL DEFAULT 0,
  refunds             integer NOT NULL DEFAULT 0,
  expected_margin_pct numeric,
  notes               text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS roi_entries_user_idx
  ON public.roi_entries (user_id, created_at DESC);

REVOKE ALL ON public.roi_entries FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.roi_entries TO authenticated;
GRANT ALL ON public.roi_entries TO service_role;
ALTER TABLE public.roi_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own roi entries" ON public.roi_entries;
CREATE POLICY "Users manage own roi entries" ON public.roi_entries
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins view all roi entries" ON public.roi_entries;
CREATE POLICY "Admins view all roi entries" ON public.roi_entries
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS roi_entries_updated_at ON public.roi_entries;
CREATE TRIGGER roi_entries_updated_at
  BEFORE UPDATE ON public.roi_entries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 1d) store_audits — AI mağaza denetimi geçmişi.
CREATE TABLE IF NOT EXISTS public.store_audits (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  url          text NOT NULL,
  health_score integer NOT NULL DEFAULT 0,
  report       jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS store_audits_user_idx
  ON public.store_audits (user_id, created_at DESC);

REVOKE ALL ON public.store_audits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.store_audits TO authenticated;
GRANT ALL ON public.store_audits TO service_role;
ALTER TABLE public.store_audits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own audits" ON public.store_audits;
CREATE POLICY "Users view own audits" ON public.store_audits
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own audits" ON public.store_audits;
CREATE POLICY "Users insert own audits" ON public.store_audits
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own audits" ON public.store_audits;
CREATE POLICY "Users delete own audits" ON public.store_audits
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins view all audits" ON public.store_audits;
CREATE POLICY "Admins view all audits" ON public.store_audits
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 1e) creative_assets — kreatif stüdyo çıktıları.
CREATE TABLE IF NOT EXISTS public.creative_assets (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_name text NOT NULL,
  platform     text NOT NULL DEFAULT 'TikTok',
  language     text NOT NULL DEFAULT 'tr',
  payload      jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS creative_assets_user_idx
  ON public.creative_assets (user_id, created_at DESC);

REVOKE ALL ON public.creative_assets FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.creative_assets TO authenticated;
GRANT ALL ON public.creative_assets TO service_role;
ALTER TABLE public.creative_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own creative assets" ON public.creative_assets;
CREATE POLICY "Users manage own creative assets" ON public.creative_assets
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins view all creative assets" ON public.creative_assets;
CREATE POLICY "Admins view all creative assets" ON public.creative_assets
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));


-- ---------------------------------------------------------------------------
-- 2) PROFILES — eksik kolonlar ve eksik yardımcı fonksiyonlar
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS public_id text,
  ADD COLUMN IF NOT EXISTS user_id_number text,
  ADD COLUMN IF NOT EXISTS welcome_credits_granted_at timestamptz,
  ADD COLUMN IF NOT EXISTS admin_credits_granted boolean NOT NULL DEFAULT false;

-- 2a) 8 haneli herkese açık kullanıcı kimliği (public_id)
CREATE OR REPLACE FUNCTION public.gen_public_id()
RETURNS text
LANGUAGE plpgsql
SET search_path = public
AS $function$
DECLARE c text;
BEGIN
  LOOP
    c := lpad((10000000 + floor(random() * 90000000))::bigint::text, 8, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE public_id = c);
  END LOOP;
  RETURN c;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_public_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF NEW.public_id IS NULL THEN
    NEW.public_id := public.gen_public_id();
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.protect_public_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF NEW.public_id IS DISTINCT FROM OLD.public_id THEN
    NEW.public_id := OLD.public_id;
  END IF;
  RETURN NEW;
END;
$function$;

-- Mevcut profillere eksik değerleri tamamla (her UPDATE ayrı ifade: benzersizlik
-- fonksiyonun içindeki kontrol tarafından görülür).
DO $do$
DECLARE r record;
BEGIN
  FOR r IN SELECT id FROM public.profiles WHERE public_id IS NULL LOOP
    UPDATE public.profiles SET public_id = public.gen_public_id() WHERE id = r.id;
  END LOOP;
END;
$do$;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_public_id_key ON public.profiles (public_id);

DROP TRIGGER IF EXISTS profiles_set_public_id ON public.profiles;
CREATE TRIGGER profiles_set_public_id
  BEFORE INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_public_id();

DROP TRIGGER IF EXISTS profiles_protect_public_id ON public.profiles;
CREATE TRIGGER profiles_protect_public_id
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_public_id();

-- 2b) 8 haneli kullanıcı numarası (user_id_number) — yoksa benzersiz doldur.
WITH missing AS (
  SELECT id, row_number() OVER (ORDER BY created_at NULLS FIRST, id) AS rn
  FROM public.profiles
  WHERE user_id_number IS NULL
)
UPDATE public.profiles p
SET user_id_number = lpad((10000000 + m.rn)::text, 8, '0')
FROM missing m
WHERE p.id = m.id;

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_id_number ON public.profiles (user_id_number);
CREATE INDEX IF NOT EXISTS idx_admin_credits_granted ON public.profiles (admin_credits_granted);

-- 2c) Hoş geldin kredisi damgası (eski kayıtlar oluşturulma zamanıyla dolar).
UPDATE public.profiles
SET welcome_credits_granted_at = created_at
WHERE welcome_credits_granted_at IS NULL;

-- 2d) Admin e-postası tanımı — sabit liste + ilk iki @aroless.com hesabı.
--     SECURITY DEFINER: authenticated kullanıcı RLS yüzünden diğer profilleri
--     sayamaz; sayımın doğru olması için fonksiyon sahibi olarak çalışır.
CREATE OR REPLACE FUNCTION public.is_designated_admin(_email text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  normalized_email  text := lower(btrim(coalesce(_email, '')));
  aroless_count     integer := 0;
  target_created_at timestamptz;
BEGIN
  IF normalized_email IN (
    'mryetenek@gmail.com',
    'mk654491931@gmail.com',
    'omnic.111111@gmail.com',
    'mk65449199@gmail.com'
  ) THEN
    RETURN true;
  END IF;

  IF normalized_email LIKE '%@aroless.com' THEN
    SELECT min(p.created_at) INTO target_created_at
    FROM public.profiles p
    WHERE lower(btrim(coalesce(p.email, ''))) = normalized_email;

    IF target_created_at IS NULL THEN
      -- Profili henüz oluşmamış yeni kayıt: mevcut hesapları say.
      SELECT count(*) INTO aroless_count
      FROM public.profiles p
      WHERE lower(btrim(coalesce(p.email, ''))) LIKE '%@aroless.com';
      RETURN aroless_count < 2;
    END IF;

    SELECT count(*) INTO aroless_count
    FROM public.profiles p
    WHERE lower(btrim(coalesce(p.email, ''))) LIKE '%@aroless.com'
      AND p.created_at <= target_created_at;
    RETURN aroless_count <= 2;
  END IF;

  RETURN false;
END;
$function$;

-- Admin e-postası kontrolü (eski admin tetikleyicisinin çağırdığı yardımcı).
CREATE OR REPLACE FUNCTION public.is_admin_email(_email text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  e text := lower(btrim(coalesce(_email, '')));
  existing_count integer;
BEGIN
  IF e IN (
    'mryetenek@gmail.com',
    'mk654491931@gmail.com',
    'omnic.111111@gmail.com',
    'mk65449199@gmail.com'
  ) THEN
    RETURN true;
  END IF;

  IF e LIKE '%@aroless.com' THEN
    SELECT count(*) INTO existing_count
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.role = 'admin' AND lower(btrim(coalesce(p.email, ''))) LIKE '%@aroless.com';
    RETURN existing_count < 2;
  END IF;

  RETURN false;
END;
$function$;

-- Yeni hesap için başlangıç kredisi (tasarlanan değer: admin 250, standart 50).
CREATE OR REPLACE FUNCTION public.get_initial_credits(_email text)
RETURNS integer
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $function$
DECLARE
  normalized_email text := lower(btrim(coalesce(_email, '')));
  aroless_count integer;
BEGIN
  IF normalized_email IN (
    'mryetenek@gmail.com',
    'mk654491931@gmail.com',
    'omnic.111111@gmail.com',
    'mk65449199@gmail.com'
  ) THEN
    RETURN 250;
  END IF;

  IF normalized_email LIKE '%@aroless.com' THEN
    SELECT count(*) INTO aroless_count
    FROM public.profiles p
    WHERE lower(btrim(coalesce(p.email, ''))) LIKE '%@aroless.com'
      AND p.created_at <= (
        SELECT p2.created_at FROM public.profiles p2
        WHERE lower(btrim(coalesce(p2.email, ''))) = normalized_email
        ORDER BY p2.created_at
        LIMIT 1
      );
    IF aroless_count IS NOT NULL AND aroless_count <= 2 THEN
      RETURN 250;
    END IF;
  END IF;

  RETURN 50;
END;
$function$;

REVOKE ALL ON FUNCTION public.gen_public_id() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gen_public_id() TO service_role;
REVOKE ALL ON FUNCTION public.set_public_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_public_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_admin_email(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_email(text) TO service_role;
REVOKE ALL ON FUNCTION public.is_designated_admin(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_designated_admin(text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.get_initial_credits(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_initial_credits(text) TO service_role;


-- ---------------------------------------------------------------------------
-- 3) SUBSCRIPTIONS — eski şekliyle var olan tabloya eksik kolonları ekle
--    NEDEN: 20260907000000 yalnız CREATE TABLE IF NOT EXISTS kullanıyordu;
--    tablo eski kurulumdan var olduğu için Paddle kolonları hiç eklenmedi.
--    process_paddle_event() ve abonelik ekranı bu kolonları okur/yazar.
-- ---------------------------------------------------------------------------
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS paddle_subscription_id text,
  ADD COLUMN IF NOT EXISTS paddle_customer_id text,
  ADD COLUMN IF NOT EXISTS tier text NOT NULL DEFAULT 'Pro',
  ADD COLUMN IF NOT EXISTS currency text,
  ADD COLUMN IF NOT EXISTS current_period_start timestamptz,
  ADD COLUMN IF NOT EXISTS next_billed_at timestamptz,
  ADD COLUMN IF NOT EXISTS cancel_at_period_end boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS canceled_at timestamptz,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

-- Benzersizlik: eski satırlarda değer NULL olabilir; Postgres UNIQUE kısıtı
-- birden çok NULL'a izin verir, ON CONFLICT (paddle_subscription_id) çalışır.
DO $do$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'subscriptions_paddle_subscription_key'
      AND conrelid = 'public.subscriptions'::regclass
  ) THEN
    ALTER TABLE public.subscriptions
      ADD CONSTRAINT subscriptions_paddle_subscription_key UNIQUE (paddle_subscription_id);
  END IF;
END;
$do$;

CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON public.subscriptions (user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_status ON public.subscriptions (user_id, status);

REVOKE ALL ON public.subscriptions FROM PUBLIC, anon;
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own subscriptions" ON public.subscriptions;
CREATE POLICY "Users view own subscriptions" ON public.subscriptions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins view all subscriptions" ON public.subscriptions;
CREATE POLICY "Admins view all subscriptions" ON public.subscriptions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS trg_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


-- ---------------------------------------------------------------------------
-- 4) KULLANICI KAPSAMLI JETON RPC'LERİ (20261020120000)
--    Servis anahtarı olmadan kullanıcı kendi tüketimini yazar ve admin günlük
--    250 jetonunu talep eder. Canlıda bu iki fonksiyon yoktu.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.log_ai_usage(_tool text, _credits integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  uid uuid := auth.uid();
  today_count integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;

  -- YALNIZ TÜKETİM. `<= 0` sessizce yok sayılır (iade yolu buradan geçmez).
  IF _credits IS NULL OR _credits <= 0 THEN RETURN; END IF;

  -- SATIR SELLEME KORUMASI: günde en fazla 200 satır.
  SELECT count(*) INTO today_count
  FROM public.credit_usage_log
  WHERE user_id = uid AND created_at >= date_trunc('day', now());
  IF today_count >= 200 THEN RETURN; END IF;

  INSERT INTO public.credit_usage_log (user_id, tool, credits, success)
  VALUES (
    uid,
    left(coalesce(nullif(btrim(_tool), ''), 'unknown'), 80),
    least(_credits, 500),
    true
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.log_ai_usage(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_ai_usage(text, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.claim_admin_daily_credits()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  uid uuid := auth.uid();
  today date := (now() AT TIME ZONE 'utc')::date;
  ledger_id bigint;
  is_admin boolean := false;
BEGIN
  IF uid IS NULL THEN RETURN false; END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = uid AND ur.role = 'admin'
  ) INTO is_admin;

  IF NOT is_admin THEN
    SELECT coalesce(public.is_designated_admin(p.email), false)
    INTO is_admin
    FROM public.profiles p
    WHERE p.id = uid;
  END IF;

  IF NOT coalesce(is_admin, false) THEN RETURN false; END IF;

  IF (SELECT coalesce(max(p.credits), 0) FROM public.profiles p WHERE p.id = uid) >= 250 THEN
    RETURN false;
  END IF;

  INSERT INTO public.credit_ledger (user_id, delta, reason, ref_key, metadata)
  VALUES (
    uid,
    250,
    'admin_daily_refresh',
    'admin-daily:' || uid::text || ':' || today::text,
    jsonb_build_object('note', 'günlük admin kotası (kullanıcı kapsamlı)')
  )
  ON CONFLICT (ref_key) WHERE ref_key IS NOT NULL DO NOTHING
  RETURNING id INTO ledger_id;

  IF ledger_id IS NULL THEN RETURN false; END IF;

  UPDATE public.profiles
  SET credits = greatest(credits, 250),
      credits_reset_at = today,
      updated_at = now()
  WHERE id = uid;

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.claim_admin_daily_credits() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_admin_daily_credits() TO authenticated;


-- ---------------------------------------------------------------------------
-- 5) PROFILES — SUNUCU-YÖNETİMLİ SÜTUN KORUMASI (20261022000000)
--    Canlıda kolonlar eksikken tetikleyici varsa kullanıcı ayar kaydı
--    "record new has no field ..." hatası veriyordu. Kolonlar yukarıda
--    eklendi; yetki ve tetikleyiciyi de idempotent biçimde garanti et.
-- ---------------------------------------------------------------------------
REVOKE ALL ON public.profiles FROM authenticated, anon;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (language, currency, notifications_enabled, onboarding_completed)
  ON public.profiles TO authenticated;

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

-- Arama işlerinin sonucunu/durumunu istemci yazamaz (yalnız sunucu günceller).
DROP POLICY IF EXISTS "searches_update_own" ON public.searches;
DROP POLICY IF EXISTS "searches_insert_own" ON public.searches;
REVOKE INSERT, UPDATE, DELETE ON public.searches FROM authenticated, anon;
GRANT SELECT ON public.searches TO authenticated;

-- Tüm aktif promo kodlarını oturum açmış herkese listeleme politikası kapalıdır.
DROP POLICY IF EXISTS "Authenticated view active codes" ON public.promo_codes;


-- ---------------------------------------------------------------------------
-- 6) KISIT ONARIMLARI
-- ---------------------------------------------------------------------------

-- 6a) Affiliate kodları indirim taşımaz (discount_pct = 0). Canlıdaki eski
--     kısıt `>= 1` olduğu için "Kod ver" hata veriyordu.
ALTER TABLE public.promo_codes DROP CONSTRAINT IF EXISTS promo_codes_discount_range;
ALTER TABLE public.promo_codes
  ADD CONSTRAINT promo_codes_discount_range CHECK (discount_pct >= 0 AND discount_pct <= 100);
ALTER TABLE public.promo_codes ALTER COLUMN discount_pct SET DEFAULT 0;
COMMENT ON COLUMN public.promo_codes.discount_pct IS
  '0 = indirim yok (yalnız komisyon atfı/sayım). İndirimler Paddle panelinde tanımlanır; uygulama checkout''a indirim kodu göndermez.';

-- 6b) Niş sayfası e-posta kayıtları calculator = 'niche' değerini kullanır.
--     Kısıt yalnız eski iki değeri kabul ediyorsa onarılır (idempotent).
DO $do$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'calculator_leads_calculator_check'
      AND conrelid = 'public.calculator_leads'::regclass
      AND pg_get_constraintdef(oid) LIKE '%niche%'
  ) THEN
    ALTER TABLE public.calculator_leads
      DROP CONSTRAINT IF EXISTS calculator_leads_calculator_check;
    ALTER TABLE public.calculator_leads
      ADD CONSTRAINT calculator_leads_calculator_check
      CHECK (calculator IN ('landed-cost', 'profit', 'niche'));
  END IF;
END;
$do$;


-- ---------------------------------------------------------------------------
-- 7) PostgREST şema önbelleğini tazele (yeni tablo/fonksiyonlar hemen görünsün)
-- ---------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';


-- ---------------------------------------------------------------------------
-- 8) KONTROL — tüm satırlar "ok = true" olmalı
-- ---------------------------------------------------------------------------
SELECT kontrol, ok FROM (
  SELECT 'tablo: credit_usage_log' AS kontrol, to_regclass('public.credit_usage_log') IS NOT NULL AS ok
  UNION ALL SELECT 'tablo: free_credit_audit', to_regclass('public.free_credit_audit') IS NOT NULL
  UNION ALL SELECT 'tablo: roi_entries', to_regclass('public.roi_entries') IS NOT NULL
  UNION ALL SELECT 'tablo: store_audits', to_regclass('public.store_audits') IS NOT NULL
  UNION ALL SELECT 'tablo: creative_assets', to_regclass('public.creative_assets') IS NOT NULL
  UNION ALL SELECT 'kolon: profiles.public_id', EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'public_id')
  UNION ALL SELECT 'kolon: profiles.user_id_number', EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'user_id_number')
  UNION ALL SELECT 'kolon: profiles.welcome_credits_granted_at', EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'welcome_credits_granted_at')
  UNION ALL SELECT 'kolon: profiles.admin_credits_granted', EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'admin_credits_granted')
  UNION ALL SELECT 'kolon: subscriptions.paddle_subscription_id', EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'paddle_subscription_id')
  UNION ALL SELECT 'fonksiyon: log_ai_usage', to_regprocedure('public.log_ai_usage(text, integer)') IS NOT NULL
  UNION ALL SELECT 'fonksiyon: claim_admin_daily_credits', to_regprocedure('public.claim_admin_daily_credits()') IS NOT NULL
  UNION ALL SELECT 'fonksiyon: is_designated_admin', to_regprocedure('public.is_designated_admin(text)') IS NOT NULL
  UNION ALL SELECT 'fonksiyon: gen_public_id', to_regprocedure('public.gen_public_id()') IS NOT NULL
  UNION ALL SELECT 'fonksiyon: profiles_guard_server_columns', to_regprocedure('public.profiles_guard_server_columns()') IS NOT NULL
  UNION ALL SELECT 'kısıt: promo_codes_discount_range (>= 0)', EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'promo_codes_discount_range'
      AND conrelid = 'public.promo_codes'::regclass
      AND pg_get_constraintdef(oid) LIKE '%discount_pct >= 0%'
  )
  UNION ALL SELECT 'kısıt: calculator_leads_calculator_check (niche)', EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'calculator_leads_calculator_check'
      AND conrelid = 'public.calculator_leads'::regclass
      AND pg_get_constraintdef(oid) LIKE '%niche%'
  )
) AS checks;
