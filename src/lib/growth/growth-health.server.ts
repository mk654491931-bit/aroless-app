/**
 * BÜYÜME MOTORU — `/health` teşhis bloğu.
 *
 * AMAÇ: Canlıda "takip e-postaları gidiyor mu, niş sayfaları doluyor mu?"
 * sorusunun TEK istekle cevabı. Sır içermez: yalnız sayaç ve zaman damgası.
 *
 * GÖSTERİLENLER:
 *  - followups.pending   : zamanı gelmiş, gönderilmeyi bekleyen kayıt sayısı
 *  - followups.scheduled : açık serideki tüm kayıtlar (ileri tarihli dahil)
 *  - followups.lastSentAt: son başarılı takip e-postası zamanı
 *  - radar.measuredRows  : son 21 gündeki ÖLÇÜLMÜŞ radar satırı sayısı
 *                          (google-trends / wikipedia-views; `estimated` sayılmaz)
 *  - radar.latestDay     : en yeni ölçülmüş satırın günü
 *
 * Hata fırlatmaz. Tablo/sütun yoksa (migration bekliyor) veya Supabase yoksa
 * `ok: false` + `note` döner; /health yine 200 verir, neden ADIYLA yazılır.
 */

import type { Database } from "@/integrations/supabase/types";
import { FOLLOWUP_STEP_COUNT } from "./followup";
import { parseMeasuredEvidence } from "./niche-page";

export const GROWTH_HEALTH_LOOKBACK_DAYS = 21;

export type GrowthHealth = {
  ok: boolean;
  followups: {
    /** Zamanı gelmiş, gönderilmeyi bekleyen kayıt sayısı. */
    pending: number | null;
    /** Açık serideki tüm kayıtlar (ileri tarihli adımlar dahil). */
    scheduled: number | null;
    /** Son başarılı takip e-postası zamanı (ISO) ya da null. */
    lastSentAt: string | null;
    note: string | null;
  };
  radar: {
    lookbackDays: number;
    /** Son 21 gündeki ölçülmüş (google-trends / wikipedia-views) satır sayısı. */
    measuredRows: number | null;
    /** En yeni ölçülmüş satırın günü (YYYY-MM-DD) ya da null. */
    latestDay: string | null;
    note: string | null;
  };
  note: string | null;
};

type Client = typeof import("@/integrations/supabase/client.server").supabaseAdmin;

async function readClient(): Promise<Client | null> {
  if (String(process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "").trim()) {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      return supabaseAdmin;
    } catch {
      /* servis istemcisi kurulamadı → anon yedek */
    }
  }
  const url = (process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? "").trim();
  const key = (
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
    ""
  ).trim();
  if (!url || !key) return null;
  try {
    const { createClient } = await import("@supabase/supabase-js");
    return createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    }) as unknown as Client;
  } catch {
    return null;
  }
}

function short(message: unknown, max = 140): string {
  const text = typeof message === "string" ? message : message instanceof Error ? message.message : "";
  return text.replace(/\s+/g, " ").trim().slice(0, max) || "bilinmeyen hata";
}

export async function growthHealth(opts: { now?: number } = {}): Promise<GrowthHealth> {
  const now = opts.now ?? Date.now();
  const out: GrowthHealth = {
    ok: false,
    followups: { pending: null, scheduled: null, lastSentAt: null, note: null },
    radar: { lookbackDays: GROWTH_HEALTH_LOOKBACK_DAYS, measuredRows: null, latestDay: null, note: null },
    note: null,
  };

  let client: Client | null = null;
  try {
    client = await readClient();
  } catch (err) {
    out.note = `Supabase istemcisi kurulamadı: ${short(err)}`;
    return out;
  }
  if (!client) {
    out.note =
      "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (veya yayınlanabilir anahtar) eksik: büyüme motoru durumu okunamadı.";
    return out;
  }

  const nowIso = new Date(now).toISOString();
  const since = new Date(now - GROWTH_HEALTH_LOOKBACK_DAYS * 86_400_000).toISOString().slice(0, 10);

  try {
    // 1) Takip kuyruğu sayaçları (başlıkla sayım; satır verisi çekilmez).
    const dueQuery = client
      .from("calculator_leads")
      .select("id", { count: "exact", head: true })
      .is("unsubscribed_at", null)
      .not("followup_next_at", "is", null)
      .lt("followup_step", FOLLOWUP_STEP_COUNT)
      .lte("followup_next_at", nowIso);
    const scheduledQuery = client
      .from("calculator_leads")
      .select("id", { count: "exact", head: true })
      .is("unsubscribed_at", null)
      .not("followup_next_at", "is", null)
      .lt("followup_step", FOLLOWUP_STEP_COUNT);
    const lastQuery = client
      .from("calculator_leads")
      .select("followup_last_sent_at")
      .not("followup_last_sent_at", "is", null)
      .order("followup_last_sent_at", { ascending: false })
      .limit(1);

    const [due, scheduled, last] = await Promise.all([dueQuery, scheduledQuery, lastQuery]);

    if (due.error) {
      out.followups.note = `Takip kuyruğu okunamadı (migration uygulandı mı?): ${short(due.error.message)}`;
    } else {
      out.followups.pending = due.count ?? 0;
    }
    if (!out.followups.note) {
      if (scheduled.error) {
        out.followups.note = `Takip kuyruğu okunamadı (migration uygulandı mı?): ${short(scheduled.error.message)}`;
      } else {
        out.followups.scheduled = scheduled.count ?? 0;
      }
    }
    if (!last.error) {
      const rows = (last.data ?? []) as { followup_last_sent_at: string | null }[];
      out.followups.lastSentAt = rows[0]?.followup_last_sent_at ?? null;
    }

    // 2) Ölçülmüş radar satırları (son 21 gün).
    const radar = await client
      .from("radar_items")
      .select("day,payload")
      .gte("day", since)
      .order("day", { ascending: false })
      .limit(1000);
    if (radar.error) {
      out.radar.note = `Radar satırları okunamadı: ${short(radar.error.message)}`;
    } else {
      const rows = (radar.data ?? []) as { day: string | null; payload: unknown }[];
      let measured = 0;
      let latestDay: string | null = null;
      for (const row of rows) {
        if (!parseMeasuredEvidence(row.payload)) continue;
        measured += 1;
        const day = String(row.day ?? "").slice(0, 10);
        if (day.length === 10 && (latestDay === null || day > latestDay)) latestDay = day;
      }
      out.radar.measuredRows = measured;
      out.radar.latestDay = latestDay;
    }
  } catch (err) {
    out.note = `Büyüme motoru durumu okunamadı: ${short(err)}`;
    return out;
  }

  out.ok = out.followups.note === null && out.radar.note === null;
  return out;
}
