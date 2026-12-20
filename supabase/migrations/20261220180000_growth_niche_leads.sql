-- ============================================================================
-- NİŞ SAYFASI E-POSTA KAYITLARI (mevcut 4 adımlı takip serisine girer)
--
-- NEDEN VAR: /kazanan-urun/<slug> sayfalarındaki "bu nişi takip et" formu
-- e-postayı mevcut `calculator_leads` tablosuna `calculator = 'niche'` olarak
-- yazar. Böylece kayıt, hesaplayıcı kayıtlarıyla AYNI günlük takip işine
-- (`runCalculatorFollowups`) düşer ve 0, 2, 5, 8. gün e-postalarını alır.
--
-- DEĞİŞİKLİK: `calculator` sütunundaki CHECK kısıtına 'niche' değeri eklenir.
-- Tablo, RLS ve yetkiler değişmez (yalnız service_role erişir).
-- ============================================================================

ALTER TABLE public.calculator_leads
  DROP CONSTRAINT IF EXISTS calculator_leads_calculator_check;

ALTER TABLE public.calculator_leads
  ADD CONSTRAINT calculator_leads_calculator_check
  CHECK (calculator IN ('landed-cost', 'profit', 'niche'));
