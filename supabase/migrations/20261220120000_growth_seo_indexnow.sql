-- ============================================================================
-- BÜYÜME MOTORU — SEO durumu (Search Console + IndexNow)
--
-- NEDEN: Günlük cron Search Console'dan gerçek arama sorgularını çeker ve
-- hangi /kazanan-urun adreslerinin IndexNow'a bildirildiğini hatırlamak zorunda.
-- Bu iki kayıt tek anahtar-değer tablosunda saklanır:
--   growth:seo:queries:v1 → son Search Console anlık görüntüsü (niş başına
--                            gerçek sorgular, gösterim, tıklama, sıra)
--   growth:indexnow:v1    → adres başına en son gönderilen içerik özeti
--
-- GİZLİLİK: Tablo RLS açıktır; anon ve authenticated rollerine hiçbir yetki
-- verilmez. Okuma/yazma yalnız sunucudan (service_role) yapılır. İçerikte
-- kişisel veri yoktur; yalnız siteye ait arama sorgusu istatistikleri tutulur.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.growth_state (
  key text PRIMARY KEY,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.growth_state ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.growth_state FROM anon, authenticated;
GRANT ALL ON public.growth_state TO service_role;

COMMENT ON TABLE public.growth_state IS
  'Büyüme motoru kalıcı durumu (Search Console sorgu anlık görüntüsü, IndexNow gönderim kaydı). Yalnız service_role erişir.';
