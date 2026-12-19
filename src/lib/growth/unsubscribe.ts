/**
 * BÜYÜME MOTORU — çıkış (unsubscribe) bağlantısı imzası (Web Crypto; ağ YOK).
 *
 * Neden imza: `/api/unsubscribe` herkese açıktır. İmzasız `?e=adres` olsaydı
 * herkes başkasının adresini listeden çıkarabilirdi. Bağlantı yalnız sunucunun
 * ürettiği HMAC imzasıyla geçerlidir; e-posta adresi değiştirilirse imza tutmaz.
 */

const encoder = new TextEncoder();

/** İmza anahtarı: ayrı sır varsa o, yoksa cron/işçi sırlarına düşer. */
export function unsubscribeSecret(env: Record<string, string | undefined> = process.env): string | null {
  for (const name of ["UNSUBSCRIBE_SECRET", "CRON_SECRET", "JOB_WORKER_SECRET", "SUPABASE_SERVICE_ROLE_KEY"]) {
    const value = String(env[name] ?? "").trim();
    if (value) return value;
  }
  return null;
}

export function normalizeEmail(value: unknown): string | null {
  const email = String(value ?? "")
    .trim()
    .toLowerCase();
  if (email.length < 5 || email.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(email: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(email));
  return toBase64Url(new Uint8Array(sig)).slice(0, 32);
}

export async function signUnsubscribeToken(email: string, secret: string): Promise<string> {
  return hmac(email.trim().toLowerCase(), secret);
}

/** Sabit zamanlı karşılaştırma (token uzunluğu sızmasın). */
export async function verifyUnsubscribeToken(
  email: string,
  token: string,
  secret: string,
): Promise<boolean> {
  const expected = await hmac(email.trim().toLowerCase(), secret);
  const given = String(token ?? "");
  if (expected.length !== given.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  }
  return diff === 0;
}

export function unsubscribeUrl(baseUrl: string, email: string, token: string): string {
  const base = baseUrl.trim().replace(/\/+$/, "");
  return `${base}/api/unsubscribe?e=${encodeURIComponent(email.trim().toLowerCase())}&t=${encodeURIComponent(token)}`;
}
