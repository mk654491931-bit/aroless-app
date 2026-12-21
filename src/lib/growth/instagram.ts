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

/* ------------------------------------------- Jeton ömrü (tahmini kalan gün) */

/** Uzun ömürlü Instagram kullanıcı jetonunun Meta'daki ömrü (~60 gün). */
export const INSTAGRAM_TOKEN_TTL_DAYS = 60;

/** Jetonun ilk görülme kaydını tutan growth_state anahtarı (jeton değeri saklanmaz). */
export const INSTAGRAM_TOKEN_STATE_KEY = "growth:social:token:v1";

/** Jetonun veriliş tarihi (isteğe bağlı): YYYY-MM-DD ya da ISO zaman damgası. */
export const INSTAGRAM_TOKEN_ISSUED_AT_ENV = "INSTAGRAM_TOKEN_ISSUED_AT";

export type InstagramTokenState = {
  /** Jetonun SHA-256 özeti; jeton değişti mi anlamak için. Token değeri saklanmaz. */
  tokenHash: string | null;
  /** Jetonun ilk görüldüğü zaman (ISO). */
  firstSeenAt: string | null;
};

function parseDateMs(value: string | null | undefined): number | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00.000Z` : raw;
  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : null;
}

/** `INSTAGRAM_TOKEN_ISSUED_AT` değerini ISO zamana çevirir; geçersizse null. */
export function parseInstagramTokenIssuedAt(value: string | null | undefined): string | null {
  const ms = parseDateMs(value);
  return ms === null ? null : new Date(ms).toISOString();
}

/** Depodan okunan jeton kaydını güvenle ayrıştırır. */
export function parseInstagramTokenState(value: unknown): InstagramTokenState {
  if (!value || typeof value !== "object") return { tokenHash: null, firstSeenAt: null };
  const v = value as Record<string, unknown>;
  const tokenHash = typeof v["tokenHash"] === "string" && v["tokenHash"] ? v["tokenHash"] : null;
  const firstSeenAt =
    typeof v["firstSeenAt"] === "string" && parseDateMs(v["firstSeenAt"]) !== null
      ? new Date(parseDateMs(v["firstSeenAt"])!).toISOString()
      : null;
  return { tokenHash, firstSeenAt };
}

/** Jetonun kısa özeti (SHA-256 hex). Jetonun kendisi saklanmaz. */
export async function tokenFingerprint(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export type InstagramTokenEstimate = {
  /** Tahmini kalan gün; 0 = tahmini süre doldu. Bilinmiyorsa null. */
  daysLeft: number | null;
  /** Tahmini bitiş zamanı (ISO) ya da bilinmiyorsa null. */
  expiresAt: string | null;
  /** Tahminin dayandığı tarih: issued-at (env) | first-seen (ilk görülme) | unknown. */
  basis: "issued-at" | "first-seen" | "unknown";
};

/**
 * Jetonun tahmini kalan günü. Instagram jetonu opak olduğu için bitiş tarihi
 * okunamaz; tahmin jetonun veriliş tarihine (`INSTAGRAM_TOKEN_ISSUED_AT`) ya da
 * ilk görüldüğü tarihe 60 gün eklenerek yapılır. İlk görülme tarihi jetonun
 * gerçek verilişinden sonra olduğundan bu tahmin GÜVENLİ taraftadır (kalan günü
 * olduğundan az gösterebilir). Gelecekteki tarihler şimdiye çekilir.
 */
export function estimateInstagramTokenRemainingDays(args: {
  issuedAt?: string | null;
  firstSeenAt?: string | null;
  now?: number;
}): InstagramTokenEstimate {
  const now = args.now ?? Date.now();
  const dayMs = 86_400_000;
  const issuedMs = parseDateMs(args.issuedAt);
  const seenMs = parseDateMs(args.firstSeenAt);
  let startMs: number | null = null;
  let basis: InstagramTokenEstimate["basis"] = "unknown";
  if (issuedMs !== null) {
    startMs = Math.min(issuedMs, now);
    basis = "issued-at";
  } else if (seenMs !== null) {
    startMs = Math.min(seenMs, now);
    basis = "first-seen";
  }
  if (startMs === null) return { daysLeft: null, expiresAt: null, basis };
  const expiresMs = startMs + INSTAGRAM_TOKEN_TTL_DAYS * dayMs;
  const remaining = expiresMs - now;
  const daysLeft =
    remaining <= 0
      ? 0
      : Math.min(INSTAGRAM_TOKEN_TTL_DAYS, Math.ceil(remaining / dayMs));
  return { daysLeft, expiresAt: new Date(expiresMs).toISOString(), basis };
}
