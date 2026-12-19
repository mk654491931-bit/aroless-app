-- ARAÇ KULLANIM SAYAÇLARINI TEK ÇAĞRIDA YAZ (TOPLU RPC)
--
-- NEDEN VAR: İlk sürüm her aracı ayrı RPC çağrısıyla yazıyordu. İkinci çağrı
-- düşerse ilk araç yazılmış oluyor, istemci de tüm paketi yeniden gönderip
-- o aracı iki kez sayıyordu. Bu fonksiyon paketin tamamını tek SQL çağrısında
-- (dolayısıyla tek işlemde) yazar: ya hepsi gider ya hiçbiri.
--
-- GİZLİLİK: Girdi yalnız araç kimliği ve sayaç adetleridir; kişisel veri yok.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.bump_tool_usage_daily_batch(
  _day date,
  _entries jsonb
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  item jsonb;
  updated integer := 0;
BEGIN
  IF _entries IS NULL OR jsonb_typeof(_entries) <> 'array' THEN
    RETURN 0;
  END IF;

  FOR item IN SELECT value FROM jsonb_array_elements(_entries) LOOP
    IF jsonb_typeof(item) <> 'object' THEN
      CONTINUE;
    END IF;
    IF char_length(trim(COALESCE(item->>'tool_id', ''))) = 0 THEN
      CONTINUE;
    END IF;

    INSERT INTO public.tool_usage_daily
      (day, tool_id, runs, reports, next_steps, trackers, helpful, not_helpful, updated_at)
    VALUES (
      COALESCE(_day, CURRENT_DATE),
      left(trim(item->>'tool_id'), 80),
      GREATEST(COALESCE((item->>'runs')::integer, 0), 0),
      GREATEST(COALESCE((item->>'reports')::integer, 0), 0),
      GREATEST(COALESCE((item->>'next_steps')::integer, 0), 0),
      GREATEST(COALESCE((item->>'trackers')::integer, 0), 0),
      GREATEST(COALESCE((item->>'helpful')::integer, 0), 0),
      GREATEST(COALESCE((item->>'not_helpful')::integer, 0), 0),
      now()
    )
    ON CONFLICT (day, tool_id) DO UPDATE SET
      runs        = public.tool_usage_daily.runs + EXCLUDED.runs,
      reports     = public.tool_usage_daily.reports + EXCLUDED.reports,
      next_steps  = public.tool_usage_daily.next_steps + EXCLUDED.next_steps,
      trackers    = public.tool_usage_daily.trackers + EXCLUDED.trackers,
      helpful     = public.tool_usage_daily.helpful + EXCLUDED.helpful,
      not_helpful = public.tool_usage_daily.not_helpful + EXCLUDED.not_helpful,
      updated_at  = now();

    updated := updated + 1;
  END LOOP;

  RETURN updated;
END;
$$;

REVOKE ALL ON FUNCTION public.bump_tool_usage_daily_batch(date, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bump_tool_usage_daily_batch(date, jsonb) TO service_role;

COMMENT ON FUNCTION public.bump_tool_usage_daily_batch(date, jsonb) IS
  'Araç kullanım sayaçlarını tek işlemde toplu artırır. Yalnız service_role çağırabilir.';
