/**
 * BÜYÜME MOTORU — kalıcı durum deposu (`growth_state` tablosu).
 *
 * KULLANIM: Search Console sorgu anlık görüntüsü ve IndexNow gönderim kaydı.
 * Tablo RLS ile kilitlidir; yalnız sunucu (service_role) okur/yazar.
 *
 * Hata fırlatmaz: tablo yoksa (migration bekliyor) okuma null, yazma false
 * döner; çağıran nedenini nota yazar.
 */

import type { Json } from "@/integrations/supabase/types";

export async function readGrowthState<T>(key: string): Promise<T | null> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("growth_state")
      .select("payload")
      .eq("key", key)
      .maybeSingle();
    if (error || !data) return null;
    return (data.payload as T) ?? null;
  } catch {
    return null;
  }
}

export async function writeGrowthState(key: string, payload: unknown): Promise<boolean> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("growth_state")
      .upsert(
        {
          key,
          payload: payload as Json,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" },
      );
    return !error;
  } catch {
    return false;
  }
}
