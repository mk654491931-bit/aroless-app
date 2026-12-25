// Vercel build'ının hangi paket yöneticisiyle kurulacağını kilitler.
//
// ÖLÇÜLEN CANLI HATA (build logu):
//   Running "install" command: `bun install`...
//   bun install v1.3.14
//   Resolved, downloaded and extracted [18]
//   … ve 8 saniyede hata.
//
// Neden oluyor: depoda `bun.lock` ve `bunfig.toml` olduğu için Vercel CLI
// paket yöneticisini `bun` olarak seçiyor. `bun.lock` içindeki 36 paketin
// çözülmüş adresleri `https://europe-west1-npm.pkg.dev/lovable-core-prod/
// sandbox-npm-cache/...` üzerine yazılmış; bu kova yalnızca geliştirme
// ortamından erişilebilir, Vercel build makinesinden 403 alır ve kurulum
// saniyeler içinde çöker. `package-lock.json` ise yalnızca
// `registry.npmjs.org` kullanıyor.
//
// Bu yüzden kurulum Vercel'de **açıkça** npm'e sabitlenir; otomatik algılama
// (bun.lock'a bakıp bun seçmek) kırılgandır.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

function repoFile(name: string): string {
  return readFileSync(fileURLToPath(new URL(`../../${name}`, import.meta.url)), "utf8");
}

describe("vercel.json", () => {
  const config = JSON.parse(repoFile("vercel.json")) as Record<string, string>;

  it("kurulumu npm'e sabitler (bun.lock özel registry'den çözümlüyor)", () => {
    expect(config.installCommand).toBe("npm ci");
  });

  it("derleme komutu package.json'daki build scriptini çalıştırır", () => {
    expect(config.buildCommand).toBe("npm run build");
  });

  it("şema doğrulamasını kıracak yorum anahtarı taşımaz", () => {
    // `vercel.json` şeması `additionalProperties: false` kullanır: yorum
    // amaçlı `//` anahtarları build'i şema doğrulamasında kırar.
    expect(Object.keys(config).sort()).toEqual([
      "$schema",
      "buildCommand",
      "crons",
      "installCommand",
    ]);
  });

  it("günlük radar tazeleme cron'u bir kez koşar; avcı cron'ları günde en fazla bir kez", () => {
    // Vercel Hobby gerçeği (2026): proje başına 100 cron işi var, HER iş en
    // sık günde 1 kez koşar ve saat ±59 dk sapabilir; başarısız koşu TEKRAR
    // DENENMEZ. Aynı yol farklı saatlerle birden çok kez yazılabilir; Vercel
    // hangi zamanlamanın tetiklendiğini `x-vercel-cron-schedule` ile bildirir.
    // Bu yüzden işler idempotenttir ve uç `CRON_SECRET` yoksa 503 döner.
    const crons = (config as unknown as { crons?: { path: string; schedule: string }[] }).crons;
    expect(Array.isArray(crons)).toBe(true);
    expect(crons!.length).toBeLessThanOrEqual(100);

    const radar = crons!.filter((c) => c.path === "/api/cron/radar-refresh");
    expect(radar).toHaveLength(1);
    // Saat 6:00 UTC = 09:00 TR: kullanıcı sabah radara baktığında bugünün
    // ürünleri hazır olur (cron koşusu başarısız olursa elle tetiklenebilir).
    expect(radar[0]?.schedule).toBe("0 6 * * *");

    // Müşteri Avcısı gün boyu koşar: her kayıt ayrı bir saatte, günde bir kez.
    const hunter = crons!.filter((c) => c.path === "/api/cron/hunter");
    expect(hunter.length).toBeGreaterThanOrEqual(2);
    expect(new Set(hunter.map((c) => c.schedule)).size).toBe(hunter.length);
    for (const c of hunter) expect(c.schedule).toMatch(/^0 \d{1,2} \* \* \*$/);

    // Tüm kayıtlar: yol / ile başlar, ifade günde en fazla bir kez koşar
    // (dakika ve saat sabit; kalan alanlar *).
    for (const c of crons!) {
      expect(c.path.startsWith("/")).toBe(true);
      expect(c.schedule).toMatch(/^\d{1,2} \d{1,2} \* \* \*$/);
    }
  });
});

describe("TanStack Start yama sürümü", () => {
  // ÖLÇÜLEN CANLI RED (Vercel build logu):
  //   Vulnerable TanStack Start package detected
  //   (@tanstack/react-start@1.168.32). Please update to a patched version.
  //   To deploy at your own risk, set DANGEROUSLY_DEPLOY_VULNERABLE_TANSTACK_START_XSS=1
  //
  // Bu bir build hatası DEĞİL: Vercel güvenlik kapısında deployment'ı
  // reddediyor. `package.json` `^1.168.32` dese bile kurulumu LOCK dosyasındaki
  // sürüm belirler; 1.168.32 kilitliydi. Taban sürüm yükseltilip lock
  // güncellendi — test, bunun geri düşmesini engeller.
  const PATCHED_FLOOR = 16860; // 1.168.60
  const lock = JSON.parse(repoFile("package-lock.json")) as {
    packages?: Record<string, { version?: string }>;
  };
  const resolved = lock.packages?.["node_modules/@tanstack/react-start"]?.version ?? "";

  /** `1.168.60` → 16860 (patch parçası iki haneye tamamlanır). */
  function patchNumber(version: string): number {
    const [major = "0", minor = "0", patch = "0"] = version.split(".");
    return Number(major) * 10000 + Number(minor) * 100 + Number(patch.padEnd(2, "0"));
  }

  it("lock dosyasındaki sürüm Vercel'in yama eşiğinin üstünde", () => {
    expect(resolved).toMatch(/^\d+\.\d+\.\d+$/);
    expect(patchNumber(resolved)).toBeGreaterThanOrEqual(PATCHED_FLOOR);
  });

  it("package.json'daki taban da yama eşiğinin üstünde (taze kurulumda da güvenli)", () => {
    const pkg = JSON.parse(repoFile("package.json")) as {
      dependencies?: Record<string, string>;
    };
    const range = pkg.dependencies?.["@tanstack/react-start"] ?? "";
    const floor = range.replace(/^[^0-9]*/, "");
    expect(range).toMatch(/\^/);
    expect(patchNumber(floor)).toBeGreaterThanOrEqual(PATCHED_FLOOR);
  });
});

describe("package-lock.json senkron", () => {
  // ÖLÇÜLEN İKİNCİ HATA: `npm ci` paket.json ile lock dosyası uyumsuzsa
  // KURULUM BAŞLAMADAN reddeder:
  //   npm error `npm ci` can only install packages when your package.json and
  //   package-lock.json … are in sync.
  //   Missing: @upstash/qstash@2.12.0 from lock file
  //   Missing: jose@6.2.12 / jose@5.10.0 / neverthrow@7.2.0 / uncrypto@0.1.3
  // Bu, Vercel'de 12 saniyede düşen hataydı: bir bağımlılık package.json'a
  // eklenmiş ama lock dosyası güncellenmemişti.
  const pkg = JSON.parse(repoFile("package.json")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const lock = JSON.parse(repoFile("package-lock.json")) as {
    lockfileVersion?: number;
    packages?: Record<
      string,
      { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
    >;
  };
  const root = lock.packages?.[""] ?? {};

  it("lockfileVersion 3'tür", () => {
    expect(lock.lockfileVersion).toBe(3);
  });

  it("package.json'daki HER doğrudan bağımlılık lock kökünde tanımlı", () => {
    const declared = { ...pkg.dependencies, ...pkg.devDependencies };
    const locked = { ...root.dependencies, ...root.devDependencies };
    const missing = Object.keys(declared).filter((name) => !locked[name]);
    expect(missing).toEqual([]);
  });

  it("kilitli sürümler package.json ile birebir aynı", () => {
    const declared = { ...pkg.dependencies, ...pkg.devDependencies };
    const locked = { ...root.dependencies, ...root.devDependencies };
    const mismatched = Object.entries(declared).filter(
      ([name, range]) => locked[name] && locked[name] !== range,
    );
    expect(mismatched).toEqual([]);
  });
});

describe("lockfile'ler", () => {
  it("package-lock.json yalnızca npm registry'sini kullanır", () => {
    const lock = repoFile("package-lock.json");
    const resolved = [...lock.matchAll(/"resolved": "https:\/\/([^/]+)\//g)].map((m) => m[1]);
    expect(resolved.length).toBeGreaterThan(0);
    expect([...new Set(resolved)]).toEqual(["registry.npmjs.org"]);
  });

  it("bun.lock özel registry'den paket çözümlüyor (Vercel bunu kullanamaz)", () => {
    // Bu bir KONTROL değil, bir HAT BİLDİRİSİ: kayıtlıysa Vercel'de kurulum
    // çöker. Değişirse `bun install` Vercel'de çalışabilir hale gelir.
    const privateUrls = [...repoFile("bun.lock").matchAll(/https:\/\/europe-west1-npm\.pkg\.dev/g)];
    expect(privateUrls.length).toBeGreaterThan(0);
  });
});
