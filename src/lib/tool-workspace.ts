/**
 * ÇALIŞMA ALANI — kullanıcının üzerinde çalıştığı aktif ürün bağlamı.
 *
 * NEDEN VAR: Araçlar birbirinden kopuk çalışıyordu; kullanıcı "vakumlu termos"
 * için bir araçta analiz yapıp başka modüle geçince ürün adını tekrar yazmak
 * zorunda kalıyordu. Aktif ürün burada (tarayıcıda) saklanır; menü başlığı,
 * araç zinciri bağlantıları ve modül ekranı aynı bağlamı kullanır.
 *
 * Gizlilik: veri yalnız kullanıcının tarayıcısında (`localStorage`) durur.
 */

export type ToolWorkspace = {
  product: string;
  price?: string;
  cost?: string;
  channel?: string;
  country?: string;
  updatedAt: string;
};

const STORAGE_KEY = "aroless:workspace:v1";
const CHANGE_EVENT = "aroless:workspace-changed";
const EMPTY: ToolWorkspace | null = null;
let memory: ToolWorkspace | null = null;

function storageAvailable(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

function clean(value: unknown, max = 120): string | undefined {
  if (typeof value !== "string" && typeof value !== "number") return undefined;
  const text = String(value).trim().slice(0, max);
  return text || undefined;
}

function normalize(raw: unknown): ToolWorkspace | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const product = clean(value.product, 120);
  if (!product) return null;
  return {
    product,
    ...(clean(value.price, 40) ? { price: clean(value.price, 40) } : {}),
    ...(clean(value.cost, 40) ? { cost: clean(value.cost, 40) } : {}),
    ...(clean(value.channel, 80) ? { channel: clean(value.channel, 80) } : {}),
    ...(clean(value.country, 40) ? { country: clean(value.country, 40) } : {}),
    updatedAt:
      typeof value.updatedAt === "string" && !Number.isNaN(new Date(value.updatedAt).getTime())
        ? value.updatedAt
        : new Date().toISOString(),
  };
}

function read(): ToolWorkspace | null {
  if (memory) return memory;
  if (!storageAvailable()) return EMPTY;
  try {
    memory = normalize(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null"));
  } catch {
    memory = EMPTY;
  }
  return memory;
}

function publish(next: ToolWorkspace | null): void {
  memory = next;
  if (!storageAvailable()) return;
  try {
    if (next) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    /* kota / gizli mod: bellek içi çalışmaya devam et */
  }
}

export function getToolWorkspace(): ToolWorkspace | null {
  return read();
}

export function getToolWorkspaceSnapshot(): ToolWorkspace | null {
  return read();
}

/** Sunucu render'ında (SSR) sabit boş değer. */
export function getToolWorkspaceServerSnapshot(): ToolWorkspace | null {
  return EMPTY;
}

export function saveToolWorkspace(input: Partial<ToolWorkspace>): ToolWorkspace | null {
  const product = clean(input.product, 120);
  if (!product) return read();
  const previous = read();
  const price = clean(input.price, 40) ?? previous?.price;
  const cost = clean(input.cost, 40) ?? previous?.cost;
  const channel = clean(input.channel, 80) ?? previous?.channel;
  const country = clean(input.country, 40) ?? previous?.country;
  const next: ToolWorkspace = {
    product,
    ...(price ? { price } : {}),
    ...(cost ? { cost } : {}),
    ...(channel ? { channel } : {}),
    ...(country ? { country } : {}),
    updatedAt: new Date().toISOString(),
  };
  publish(next);
  return next;
}

/** Bir araç çalıştırmasının girdilerinden aktif ürünü günceller. */
export function rememberWorkspaceFromInputs(
  inputs: Record<string, string> | undefined,
  ranAt?: string,
): ToolWorkspace | null {
  const product = clean(inputs?.product, 120);
  if (!product) return read();
  const next = saveToolWorkspace({
    product,
    price: clean(inputs?.price, 40),
    cost: clean(inputs?.cost, 40),
    channel: clean(inputs?.channel, 80),
    country: clean(inputs?.country, 40),
  });
  return ranAt && next ? { ...next, updatedAt: ranAt } : next;
}

export function clearToolWorkspace(): void {
  publish(null);
}

export function subscribeToolWorkspace(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    memory = null;
    listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}
