-- ============================================================================
-- ÜCRETSİZ HESAPLAYICI E-POSTA KAYITLARI
--
-- NEDEN VAR: /tools/landed-cost-calculator ve /tools/profit-calculator
-- kayıt gerektirmeden çalışır. Sonuç ekranında e-posta istenir; bu tablo o
-- izni saklar. Blog yazılarındaki trafiği listeye çeviren tek nokta burasıdır.
--
-- GİZLİLİK: tablo RLS açık ve yalnız `service_role` erişir. Anon ve
-- authenticated rollerine hiçbir yetki verilmez; yazma işlemi yalnız sunucu
-- fonksiyonundan yapılır (bkz. src/lib/calculator-leads.functions.ts).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.calculator_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Karşılaştırma ve tekilleştirme için küçük harfe çevrilmiş adres.
  email text NOT NULL,
  calculator text NOT NULL CHECK (calculator IN ('landed-cost', 'profit')),
  locale text NOT NULL DEFAULT 'tr',
  -- Kullanıcının girdiği sayılar ve hesaplanan sonuç (kişisel veri yok).
  inputs jsonb NOT NULL DEFAULT '{}'::jsonb,
  result jsonb NOT NULL DEFAULT '{}'::jsonb,
  source_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT calculator_leads_email_calculator_key UNIQUE (email, calculator)
);

CREATE INDEX IF NOT EXISTS calculator_leads_created_at_idx
  ON public.calculator_leads (created_at DESC);

ALTER TABLE public.calculator_leads ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.calculator_leads FROM anon, authenticated;

COMMENT ON TABLE public.calculator_leads IS
  'Ücretsiz hesaplayıcı sonuç ekranından alınan e-posta izinleri. Yalnız service_role erişir.';
