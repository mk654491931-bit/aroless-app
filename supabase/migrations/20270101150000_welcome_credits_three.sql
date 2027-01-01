-- Ücretsiz plan hoş geldin kredisi: 2 → 3 (Ürün Bulucu).
--
-- Arayüz ve kota tanımları 3 hoş geldin kredisi gösteriyor; ancak
-- `handle_new_user` trigger'ı hâlâ 2 `finder_credits` yazıyordu. Bu fark
-- yeni ücretsiz hesapların ekranda vaat edilenden bir eksik jetonla
-- başlamasına yol açıyordu. Bu migration tek kaynağı hizalar:
--   • normal ücretsiz hesap → finder_credits = 3
--   • admin hesabı → 0 (admin günlük 250 jeton kuralına tabidir)
-- Mükerrer cihaz/IP temizliği `applyFingerprintPolicy` tarafından ayrıca
-- yapılmaya devam eder; bu fonksiyon yalnız ilk kayıt anındaki değeri belirler.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, credits, finder_credits, sim_credits, subscription_tier)
  VALUES (
    NEW.id,
    NEW.email,
    CASE WHEN public.is_designated_admin(NEW.email) THEN 250 ELSE 0 END,
    CASE WHEN public.is_designated_admin(NEW.email) THEN 0 ELSE 3 END,
    CASE WHEN public.is_designated_admin(NEW.email) THEN 100 ELSE 1 END,
    'Free'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;
