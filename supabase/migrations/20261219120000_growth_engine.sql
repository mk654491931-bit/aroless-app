-- ============================================================================
-- BÜYÜME MOTORU — 1) hesaplayıcı e-posta takip serisi durumu
--                   2) SEO niş sayfaları için radar verisine herkese açık okuma
--
-- 1) TAKİP SERİSİ: calculator_leads zaten e-posta iznini saklıyordu ama hiçbir
--    takip e-postası gönderilmiyordu. Bu sütunlar serinin nerede olduğunu tutar:
--      followup_step        : gönderilecek sıradaki adım (0..4; 4 = bitti)
--      followup_started_at  : seri başladı mı (NULL = henüz başlamadı)
--      followup_next_at     : sıradaki e-postanın zamanı (NULL = beklemede değil)
--      followup_last_sent_at: son başarılı gönderim zamanı
--      unsubscribed_at      : çıkış zamanı (doluysa e-posta GÖNDERİLMEZ)
--    Tablo RLS ile kilitli kalır; yazma yalnız sunucu (service_role) tarafından.
--
-- 2) HERKESE AÇIK RADAR OKUMASI: `/kazanan-urun/*` sayfaları ölçülmüş talep
--    satırlarını sunucuda okur. Servis anahtarı yoksa yayınlanabilir (anon)
--    anahtarla okuyabilmek için SELECT izni verilir. Tablo yalnız herkese açık
--    ürün/trend verisi taşır (kişisel veri yok); yazma izni VERİLMEZ.
-- ============================================================================

ALTER TABLE public.calculator_leads
  ADD COLUMN IF NOT EXISTS followup_step integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS followup_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS followup_next_at timestamptz,
  ADD COLUMN IF NOT EXISTS followup_last_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS unsubscribed_at timestamptz;

-- Zamanı gelen kayıtları hızlı bulmak için kısmi indeks.
CREATE INDEX IF NOT EXISTS calculator_leads_followup_due_idx
  ON public.calculator_leads (followup_next_at)
  WHERE unsubscribed_at IS NULL AND followup_step < 4;

COMMENT ON COLUMN public.calculator_leads.followup_step IS
  'Gönderilecek sıradaki takip adımı (0..4; 4 = seri bitti).';
COMMENT ON COLUMN public.calculator_leads.unsubscribed_at IS
  'Çıkış zamanı. Doluysa takip e-postası gönderilmez.';

-- ---- 2) Radar verisi: herkese açık okuma (yalnız SELECT) -------------------

GRANT SELECT ON public.radar_items TO anon;

DROP POLICY IF EXISTS "Public read radar" ON public.radar_items;
CREATE POLICY "Public read radar" ON public.radar_items
  FOR SELECT TO anon USING (true);
