/**
 * BÜYÜME MOTORU — Instagram Reels yapılandırma durumu (saf; ağ YOK).
 *
 * İKİ KURULUM YOLU DESTEKLENİR:
 *  - Instagram Login (varsayılan): host `graph.instagram.com`, token Instagram
 *    kullanıcı token'ı. Gerekli izinler: instagram_business_basic,
 *    instagram_business_content_publish.
 *  - Facebook Login / Unified Login: `INSTAGRAM_GRAPH_HOST=graph.facebook.com`.
 *
 * Anahtar DEĞERLERİ hiçbir çıktıya yazılmaz; yalnız eksik değişken adları.
 */

export type InstagramConfigStatus = {
  configured: boolean;
  /** Eksik ya da geçersiz değişken adları. */
  missing: string[];
  note: string | null;
};

const ACCOUNT_ID_RE = /^\d{5,30}$/;

export function instagramConfigStatus(
  env: Record<string, string | undefined> = process.env,
): InstagramConfigStatus {
  const accountId = String(env["INSTAGRAM_BUSINESS_ACCOUNT_ID"] ?? "").trim();
  const token = String(env["INSTAGRAM_ACCESS_TOKEN"] ?? "").trim();
  const missing: string[] = [];
  let note: string | null = null;

  if (!accountId) missing.push("INSTAGRAM_BUSINESS_ACCOUNT_ID");
  if (!token) missing.push("INSTAGRAM_ACCESS_TOKEN");

  if (missing.length > 0) {
    note = `Instagram yapılandırılmadı: ${missing.join(", ")} eksik.`;
    return { configured: false, missing, note };
  }
  if (!ACCOUNT_ID_RE.test(accountId)) {
    note = "INSTAGRAM_BUSINESS_ACCOUNT_ID yalnız rakamlardan oluşan Instagram hesap kimliği olmalı.";
    return { configured: false, missing: [], note };
  }
  return { configured: true, missing: [], note: null };
}

/** Graph API taban adresi (sürüm ve host env ile değiştirilebilir). */
export function instagramGraphBase(
  env: Record<string, string | undefined> = process.env,
): string {
  const hostRaw = String(env["INSTAGRAM_GRAPH_HOST"] ?? "graph.instagram.com")
    .trim()
    .toLowerCase();
  const host = hostRaw === "graph.facebook.com" ? "graph.facebook.com" : "graph.instagram.com";
  const versionRaw = String(env["INSTAGRAM_GRAPH_VERSION"] ?? "v27.0").trim();
  const version = /^v\d{1,3}\.\d{1,2}$/.test(versionRaw) ? versionRaw : "v27.0";
  return `https://${host}/${version}`;
}

/** Hata metninden token'ı siler (log veya kullanıcıya sızmasın). */
export function redactSecret(message: string, secret: string | null | undefined): string {
  const text = String(message ?? "");
  if (!secret) return text.slice(0, 300);
  return text.split(secret).join("***").slice(0, 300);
}
