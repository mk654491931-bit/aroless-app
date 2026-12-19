-- ARAÇ KULLANIM ÖZETİ (GÜNLÜK TOPLU SAYAÇLAR)
--
-- NEDEN VAR: Araç kullanımı, dönüşüm ve geri bildirim verileri şimdiye kadar
-- yalnız tarayıcıda tutuluyordu; ürün sahibi toplu eğilimi göremiyordu.
-- Bu tablo günlük ve araç başına yalnız sayaç tutar.
--
-- GİZLİLİK: Kişisel veri, kullanıcı kimliği, IP adresi, ürün adı veya girdi
-- saklanmaz. Yalnız "şu gün, şu araç, şu olay kaç kez oldu" sayılır.
-- Tablo RLS açıktır; anon ve authenticated rollerine yetki verilmez.
-- Yazma yalnız sunucu ucundan (`/api/public/tool-stats`) service_role ile yapılır.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.tool_usage_daily (
  day         date NOT NULL,
  tool_id     text NOT NULL CHECK (char_length(tool_id) BETWEEN 1 AND 80),
  runs        integer NOT NULL DEFAULT 0 CHECK (runs >= 0),
  reports     integer NOT NULL DEFAULT 0 CHECK (reports >= 0),
  next_steps  integer NOT NULL DEFAULT 0 CHECK (next_steps >= 0),
  trackers    integer NOT NULL DEFAULT 0 CHECK (trackers >= 0),
  helpful     integer NOT NULL DEFAULT 0 CHECK (helpful >= 0),
  not_helpful integer NOT NULL DEFAULT 0 CHECK (not_helpful >= 0),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (day, tool_id)
);

ALTER TABLE public.tool_usage_daily ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.tool_usage_daily FROM anon, authenticated;
GRANT SELECT ON public.tool_usage_daily TO service_role;

COMMENT ON TABLE public.tool_usage_daily IS
  'Araç başına günlük toplu kullanım sayaçları; kişisel veri içermez. Yalnız service_role erişir.';

-- Atomik sayaç artırma: aynı gün + araç satırına toplu delta ekler.
-- İstemci az önce başka bir artırım yaptıysa kayıp olmaz; çakışmada toplanır.
CREATE OR REPLACE FUNCTION public.bump_tool_usage_daily(
  _day date,
  _tool_id text,
  _runs integer DEFAULT 0,
  _reports integer DEFAULT 0,
  _next_steps integer DEFAULT 0,
  _trackers integer DEFAULT 0,
  _helpful integer DEFAULT 0,
  _not_helpful integer DEFAULT 0
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.tool_usage_daily
    (day, tool_id, runs, reports, next_steps, trackers, helpful, not_helpful, updated_at)
  VALUES (
    COALESCE(_day, CURRENT_DATE),
    left(trim(_tool_id), 80),
    GREATEST(COALESCE(_runs, 0), 0),
    GREATEST(COALESCE(_reports, 0), 0),
    GREATEST(COALESCE(_next_steps, 0), 0),
    GREATEST(COALESCE(_trackers, 0), 0),
    GREATEST(COALESCE(_helpful, 0), 0),
    GREATEST(COALESCE(_not_helpful, 0), 0),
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
$$;

REVOKE ALL ON FUNCTION public.bump_tool_usage_daily(date, text, integer, integer, integer, integer, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bump_tool_usage_daily(date, text, integer, integer, integer, integer, integer, integer) TO service_role;
