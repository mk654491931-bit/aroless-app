-- ============================================================================
-- AFFILIATE ORTAK ŞARTLARI — affiliate başına bekleme süresi, ödeme eşiği ve
-- kayıt deneme kredisi.
--
-- NEDEN: program varsayılanı (30 gün bekleme, $75 eşik, 2 bulucu kredisi)
-- anlaşmalı ortakların şartlarına uymayabilir. Bu migration şartları affiliate
-- satırında tutar; varsayılanlar DEĞİŞMEZ, mevcut affiliate'ler aynı kalır.
--
-- Eklenenler:
--   1. affiliates.payout_hold_days   — ödeme öncesi bekleme (gün), varsayılan 30.
--   2. affiliates.min_payout_cents   — ödeme eşiği (cent), varsayılan 7500 ($75).
--      0 = eşik yok.
--   3. affiliates.signup_finder_credits — kodla gelen yeni ücretsiz hesaba
--      verilecek ürün bulucu kredisi (NULL = standart 2).
--   4. affiliate_payout_summary() — bekleme süresi affiliate bazlı okunur.
--   5. admin_mark_affiliate_paid() — bekleme süresi ve eşik affiliate bazlıdır.
--
-- SAYI TEK KAYNAK: varsayılan 30 gün `src/lib/affiliate-payout.ts`
-- (`PAYOUT_HOLD_DAYS`), 7500 cent `src/lib/affiliate.ts` (`MIN_PAYOUT_CENTS`).
--
-- Güvenlik: para ile ilgili yazmalar yalnız service_role + SECURITY DEFINER.
-- Idempotenttir (tekrar çalıştırmak zarar vermez).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) affiliates — ortak şartları
-- ---------------------------------------------------------------------------
ALTER TABLE public.affiliates
  ADD COLUMN IF NOT EXISTS payout_hold_days       integer NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS min_payout_cents       integer NOT NULL DEFAULT 7500,
  ADD COLUMN IF NOT EXISTS signup_finder_credits  integer;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'affiliates_payout_hold_days_check'
      AND conrelid = 'public.affiliates'::regclass
  ) THEN
    ALTER TABLE public.affiliates
      ADD CONSTRAINT affiliates_payout_hold_days_check
      CHECK (payout_hold_days >= 0 AND payout_hold_days <= 90);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'affiliates_min_payout_cents_check'
      AND conrelid = 'public.affiliates'::regclass
  ) THEN
    ALTER TABLE public.affiliates
      ADD CONSTRAINT affiliates_min_payout_cents_check
      CHECK (min_payout_cents >= 0);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'affiliates_signup_finder_credits_check'
      AND conrelid = 'public.affiliates'::regclass
  ) THEN
    ALTER TABLE public.affiliates
      ADD CONSTRAINT affiliates_signup_finder_credits_check
      CHECK (signup_finder_credits IS NULL OR (signup_finder_credits >= 1 AND signup_finder_credits <= 10));
  END IF;
END $$;

COMMENT ON COLUMN public.affiliates.payout_hold_days IS
  'Ödeme öncesi bekleme süresi (gün). Varsayılan 30 (iade/chargeback penceresi).';
COMMENT ON COLUMN public.affiliates.min_payout_cents IS
  'Bu affiliate için ödeme eşiği (cent). Varsayılan 7500 ($75). 0 = eşik yok.';
COMMENT ON COLUMN public.affiliates.signup_finder_credits IS
  'Bu affiliate kodunun getirdiği yeni ücretsiz hesaba verilecek ürün bulucu kredisi. NULL = standart 2.';

-- ---------------------------------------------------------------------------
-- 2) affiliate_payout_summary() v3 — bekleme süresi affiliate bazlı
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_payout_summary()
RETURNS TABLE (
  affiliate_id      uuid,
  pending_cents     bigint,
  pending_count     bigint,
  payable_cents     bigint,
  payable_count     bigint,
  held_cents        bigint,
  held_count        bigint,
  paid_cents        bigint,
  paid_count        bigint,
  reversed_cents    bigint,
  oldest_payable_at timestamptz,
  oldest_held_at    timestamptz,
  last_paid_at      timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT
    c.affiliate_id,
    COALESCE(SUM(c.commission_cents) FILTER (WHERE c.status = 'pending'), 0)::bigint,
    COUNT(*) FILTER (WHERE c.status = 'pending')::bigint,
    COALESCE(SUM(c.commission_cents) FILTER (
      WHERE c.status = 'pending'
        AND c.created_at <= now() - make_interval(days => COALESCE(a.payout_hold_days, 30))
    ), 0)::bigint,
    COUNT(*) FILTER (
      WHERE c.status = 'pending'
        AND c.created_at <= now() - make_interval(days => COALESCE(a.payout_hold_days, 30))
    )::bigint,
    COALESCE(SUM(c.commission_cents) FILTER (
      WHERE c.status = 'pending'
        AND c.created_at > now() - make_interval(days => COALESCE(a.payout_hold_days, 30))
    ), 0)::bigint,
    COUNT(*) FILTER (
      WHERE c.status = 'pending'
        AND c.created_at > now() - make_interval(days => COALESCE(a.payout_hold_days, 30))
    )::bigint,
    COALESCE(SUM(c.commission_cents) FILTER (WHERE c.status = 'paid'), 0)::bigint,
    COUNT(*) FILTER (WHERE c.status = 'paid')::bigint,
    COALESCE(SUM(c.commission_cents) FILTER (WHERE c.status = 'reversed'), 0)::bigint,
    MIN(c.created_at) FILTER (
      WHERE c.status = 'pending'
        AND c.created_at <= now() - make_interval(days => COALESCE(a.payout_hold_days, 30))
    ),
    MIN(c.created_at) FILTER (
      WHERE c.status = 'pending'
        AND c.created_at > now() - make_interval(days => COALESCE(a.payout_hold_days, 30))
    ),
    MAX(c.paid_at) FILTER (WHERE c.status = 'paid')
  FROM public.affiliate_commissions c
  LEFT JOIN public.affiliates a ON a.user_id = c.affiliate_id
  GROUP BY c.affiliate_id;
$function$;

REVOKE ALL ON FUNCTION public.affiliate_payout_summary() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.affiliate_payout_summary() TO service_role;

COMMENT ON FUNCTION public.affiliate_payout_summary() IS
  'Per-affiliate commission totals split into payable/held by the affiliate''s own payout_hold_days, paid and reversed.';

-- ---------------------------------------------------------------------------
-- 3) admin_mark_affiliate_paid() v3 — bekleme ve eşik affiliate bazlı
--    min_payout_cents = 0 ise eşik uygulanmaz (ödenebilir bakiye > 0 yeter).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_mark_affiliate_paid(
  _admin_id     uuid,
  _affiliate_id uuid,
  _method       text,
  _reference    text
) RETURNS TABLE (paid_cents bigint, paid_count bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  _ref       text := NULLIF(btrim(COALESCE(_reference, '')), '');
  _hold_days integer := 30;
  _min_cents integer := 7500;
  _payable   bigint;
  _pending   bigint;
  _total     bigint;
  _count     bigint;
BEGIN
  -- RBAC: yalnız admin.
  IF NOT public.has_role(_admin_id, 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF lower(btrim(COALESCE(_method, ''))) NOT IN ('wise', 'iban', 'other') THEN
    RAISE EXCEPTION 'invalid_method';
  END IF;

  -- Affiliate'in kendi şartları (satır yoksa program varsayılanı).
  SELECT COALESCE(a.payout_hold_days, 30), COALESCE(a.min_payout_cents, 7500)
    INTO _hold_days, _min_cents
  FROM public.affiliates a
  WHERE a.user_id = _affiliate_id;
  IF NOT FOUND THEN
    _hold_days := 30;
    _min_cents := 7500;
  END IF;

  -- Ödenebilir birikim: yalnız bekleme süresi dolmuş satırlar.
  SELECT COALESCE(SUM(commission_cents), 0)::bigint
    INTO _payable
  FROM public.affiliate_commissions
  WHERE affiliate_id = _affiliate_id
    AND status = 'pending'
    AND created_at <= now() - make_interval(days => _hold_days);

  SELECT COALESCE(SUM(commission_cents), 0)::bigint
    INTO _pending
  FROM public.affiliate_commissions
  WHERE affiliate_id = _affiliate_id AND status = 'pending';

  IF (_min_cents > 0 AND _payable < _min_cents) OR _payable <= 0 THEN
    IF _pending > 0 AND _payable <= 0 THEN
      RAISE EXCEPTION 'hold_not_elapsed';
    END IF;
    IF _min_cents <= 0 AND _pending <= 0 THEN
      RAISE EXCEPTION 'below_threshold';
    END IF;
    IF _pending >= _min_cents THEN
      RAISE EXCEPTION 'hold_not_elapsed';
    END IF;
    RAISE EXCEPTION 'below_threshold';
  END IF;

  -- Referans verilmediyse parti referansı üret.
  IF _ref IS NULL THEN
    _ref := 'PAY-' || to_char(now(), 'YYYYMMDD-HH24MISS');
  END IF;

  WITH updated AS (
    UPDATE public.affiliate_commissions
    SET status        = 'paid',
        paid_at       = now(),
        paid_method   = lower(btrim(_method)),
        payout_ref    = _ref,
        reversed_at   = NULL,
        reversed_reason = NULL
    WHERE affiliate_id = _affiliate_id
      AND status = 'pending'
      AND created_at <= now() - make_interval(days => _hold_days)
    RETURNING commission_cents
  )
  SELECT COALESCE(SUM(commission_cents), 0)::bigint, COUNT(*)::bigint
    INTO _total, _count
  FROM updated;

  RETURN QUERY SELECT _total, _count;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_mark_affiliate_paid(uuid, uuid, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_mark_affiliate_paid(uuid, uuid, text, text)
  TO service_role;

COMMENT ON FUNCTION public.admin_mark_affiliate_paid(uuid, uuid, text, text) IS
  'Admin-only: marks HOLD-ELAPSED pending commissions as paid using per-affiliate hold days and payout threshold.';
