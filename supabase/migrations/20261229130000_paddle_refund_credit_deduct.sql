-- ============================================================================
-- PADDLE İADE — KREDİ MAHSUBU.
--
-- SORUN: iade/chargeback olayında komisyon mahsup ediliyor ve hesap Free'ye
-- iniyordu, ama o ödemeyle verilen krediler (bulucu + simülasyon) hesapta
-- kalıyordu. İade edilen paranın karşılığı olan krediler kullanılabilir
-- durumda kalıyordu.
--
-- ÇÖZÜM: `process_paddle_refund()` artık komisyon mahsubuyla AYNI atomik
-- çağrıda kredi defterini de mahsup eder:
--   1. Orijinal kredi kaydı bulunur: `ref_key = 'paddle:<işlem kimliği>'`,
--      `reason = 'paddle'`. Kredi miktarı `delta` (bulucu) ve
--      `metadata.sim_credits` (simülasyon) alanlarından okunur.
--   2. Mahsup kaydı yazılır: `ref_key = 'paddle:<işlem kimliği>:refund'`,
--      `reason = 'refund'`, `delta = -bulucu`. Tekil indeks (`credit_ledger_ref_key_uniq`)
--      sayesinde aynı iade birden çok olayla gelse bile kredi BİR kez düşer.
--   3. Yalnız mahsup kaydı gerçekten yazıldıysa profilden kredi düşülür;
--      bakiye sıfırın altına inmez (`GREATEST(0, …)`).
--
-- NOT: Kredi defteri 20261016 migration'ı ile gelmiştir. O tarihten önceki
-- ödemelerin defter kaydı yoktur; bu durumda kredi düşülmez ve durum WARNING
-- ile loglanır (yanlış miktar düşmektense hiç düşmemek daha güvenlidir).
-- İmza ve yetkiler değişmez: yalnız service_role çağırabilir. Idempotenttir.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.process_paddle_refund(
  _event_id       text,
  _event_type     text,
  _occurred_at    timestamptz,
  _transaction_id text,
  _reason         text,
  _payload        jsonb
) RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  _uid          uuid;
  _search_grant integer := 0;
  _sim_grant    integer := 0;
  _rev_key      text;
  _ledger_id    bigint;
BEGIN
  INSERT INTO public.processed_webhook_events (event_id, event_type, processed_at, payload)
  VALUES (_event_id, _event_type, COALESCE(_occurred_at, now()), COALESCE(_payload, '{}'::jsonb))
  ON CONFLICT (event_id) DO NOTHING;

  IF NOT FOUND THEN
    RETURN 'duplicate';
  END IF;

  -- 1) Affiliate komisyonu mahsubu (eskiden olduğu gibi).
  IF _transaction_id IS NOT NULL AND _transaction_id <> '' THEN
    UPDATE public.affiliate_commissions
    SET status          = 'reversed',
        reversed_at     = now(),
        reversed_reason = COALESCE(NULLIF(btrim(COALESCE(_reason, '')), ''), 'refund')
    WHERE transaction_id = _transaction_id
      AND status <> 'reversed';
  END IF;

  -- 2) Kredi mahsubu — yalnız bu işlemle verilen krediler, bir kez.
  IF _transaction_id IS NOT NULL AND _transaction_id <> '' THEN
    SELECT cl.user_id,
           GREATEST(COALESCE(cl.delta, 0), 0),
           GREATEST(COALESCE((cl.metadata->>'sim_credits')::integer, 0), 0)
      INTO _uid, _search_grant, _sim_grant
    FROM public.credit_ledger cl
    WHERE cl.ref_key = 'paddle:' || _transaction_id
      AND cl.reason = 'paddle'
    LIMIT 1;

    IF _uid IS NOT NULL AND (_search_grant > 0 OR _sim_grant > 0) THEN
      _rev_key := 'paddle:' || _transaction_id || ':refund';

      INSERT INTO public.credit_ledger (user_id, delta, reason, ref_key, metadata)
      VALUES (
        _uid,
        -_search_grant,
        'refund',
        _rev_key,
        jsonb_build_object(
          'transaction_id', _transaction_id,
          'event_id',       _event_id,
          'search_credits', _search_grant,
          'sim_credits',    _sim_grant,
          'reason',         COALESCE(NULLIF(btrim(COALESCE(_reason, '')), ''), 'refund')
        )
      )
      ON CONFLICT (ref_key) WHERE ref_key IS NOT NULL DO NOTHING
      RETURNING id INTO _ledger_id;

      IF _ledger_id IS NOT NULL THEN
        UPDATE public.profiles
        SET credits     = GREATEST(0, credits - _search_grant),
            sim_credits = GREATEST(0, sim_credits - _sim_grant),
            updated_at  = now()
        WHERE id = _uid;
      END IF;
    ELSIF _uid IS NULL THEN
      RAISE WARNING
        '[paddle] iade: % için kredi defter kaydı yok — kredi mahsubu yapılmadı',
        _transaction_id;
    END IF;
  END IF;

  RETURN 'ok';
END;
$function$;

REVOKE ALL ON FUNCTION public.process_paddle_refund(text, text, timestamptz, text, text, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_paddle_refund(text, text, timestamptz, text, text, jsonb)
  TO service_role;

COMMENT ON FUNCTION public.process_paddle_refund(text, text, timestamptz, text, text, jsonb) IS
  'Idempotent refund processor: reverses the commission tied to a refunded transaction and deducts the credits granted by it (once).';
