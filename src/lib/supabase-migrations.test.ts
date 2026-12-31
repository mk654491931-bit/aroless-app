/**
 * MIGRATION DOSYA ADI REGRESYON TESTİ.
 *
 * Supabase CLI, migration dosyasının adından version'ı `_` işaretinden önceki
 * parça olarak çıkarır ve onu `20060102150405` biçiminde ayrıştırır. Yani
 * `supabase_migrations.schema_migrations.version` = dosya adının ilk `_`'den
 * öncesi. Ad 14 haneli timestamp ile başlamıyorsa kayıt `db push` için geçersiz
 * olur: dosya "yeni migration" sayılır ve yeniden uygulanır.
 *
 * Yeniden uygulanmak çoğu dosyada zararsız görünse de `CREATE INDEX` /
 * `CREATE TRIGGER` gibi korumasız ifadelerde ortada patlatır, artık veri
 * bozan `DELETE`/`UPDATE` içeren dosyalarda ise kalıcı hasar verir. Bu test
 * yeni dosyaların bu tuzağa girmesini baştan engeller.
 *
 * TEK İSTİSNA: aşağıdaki dosya. Adı kasıtlı olarak bozuk bırakıldı ve
 * düzeltilmemesi gerekiyor — düzeltmek `db push`'u tetikleyip dosyayı yeniden
 * uygulatır, oysa dosyanın 5. bölümü sabit bir e-posta listesi dışındaki tüm
 * admin rollerini siler. Gerekçe dosyanın kendi başlığında yazılı.
 *
 * `$0` çalışır: yalnızca dosya adlarını okur, veritabanına dokunmaz.
 */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { COMMISSION_MAX_MONTHS } from "./affiliate";

/** Adı bilerek bozuk bırakılan, yeniden adlandırılmaması gereken dosya. */
const LEGACY_MALFORMED = "20260827_100000_harden_admin_and_security.sql";

const MIGRATIONS_DIR = fileURLToPath(new URL("../../supabase/migrations/", import.meta.url));

const filenames = readdirSync(MIGRATIONS_DIR)
  .filter((name) => name.endsWith(".sql"))
  .sort();

/** CLI'nin okuduğu version: adın ilk `_`'den öncesi. */
function versionOf(filename: string): string {
  return filename.split("_")[0] ?? "";
}

function readMigration(filename: string): string {
  return readFileSync(new URL(`${filename}`, `file://${MIGRATIONS_DIR}`), "utf8");
}

describe("supabase/migrations dosya adlari", () => {
  it("en az bir migration dosyasi icerir", () => {
    expect(filenames.length).toBeGreaterThan(0);
    expect(filenames).toContain(LEGACY_MALFORMED);
  });

  it("her dosya 14 haneli timestamp ile baslar", () => {
    const malformed = filenames
      .filter((name) => name !== LEGACY_MALFORMED)
      .filter((name) => !/^\d{14}_.+\.sql$/.test(name));

    expect(malformed).toEqual([]);
  });

  it("version'lar birbirinden ayirt edilebilir", () => {
    const versions = filenames.map(versionOf);
    expect([...new Set(versions)].sort()).toEqual([...versions].sort());
  });

  it("bir version baska bir version'in onek olamaz", () => {
    // `20260827` aynı anda `20260827000000` ve `20260827120000` ile varsa CLI
    // hangisinin hangi dosyaya ait olduğunu ayırt edemez. İzin verilen çakışma
    // yalnızca belgelenmiş eski dosyanın ürettiği ikilidir.
    const versions = [...new Set(filenames.map(versionOf))].sort();
    const collisions: string[] = [];

    for (const shorter of versions) {
      for (const longer of versions) {
        if (shorter !== longer && longer.startsWith(shorter)) {
          collisions.push(`${shorter} → ${longer}`);
        }
      }
    }

    expect(collisions).toEqual(["20260827 → 20260827000000", "20260827 → 20260827120000"]);
  });
});

/**
 * Yeniden çalıştırılamayan migration'ın YARI UYGULANMIŞ bir veritabanı bırakır.
 *
 * Ölçülen canlı olay: `20260824013156_…` korumasız `CREATE POLICY` ile
 * başlıyordu; ikinci çalıştırmada "policy already exists" ile durup
 * `bump_rate_limit` fonksiyonunu hiç uygulamadı. Sonuç: tablo var, RPC yok ve
 * her istek "Could not find the function public.bump_rate_limit" hatası
 * veriyordu.
 *
 * Kural: bir politika oluşturan migration, oluşturmadan önce aynı politika
 * adını `DROP POLICY IF EXISTS` ile düşürmüş olmalı.
 */
describe("supabase/migrations yeniden calistirilabilirligi", () => {
  it("bump_rate_limit icin onarim migration'i var ve tamamen korumasiz", () => {
    const repair = filenames.find((name) => name.includes("rate_limit_rpc_repair"));
    expect(repair).toBeDefined();

    const sql = readMigration(repair!);
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.api_rate_limits");
    expect(sql).toContain("CREATE OR REPLACE FUNCTION public.bump_rate_limit");
    // Politika hemen önce düşürülmeli.
    expect(sql).toMatch(/DROP POLICY IF EXISTS[\s\S]*CREATE POLICY "admins_read_rate_limits"/);
    // Fonksiyon tanımından sonra yetki verilmeli.
    expect(sql.indexOf("CREATE OR REPLACE FUNCTION public.bump_rate_limit")).toBeLessThan(
      sql.indexOf("GRANT EXECUTE ON FUNCTION public.bump_rate_limit"),
    );
  });

  it("api_rate_limits politikasini kuran migration yeniden calistirilabilir", () => {
    const owner = filenames.filter((name) =>
      readMigration(name).includes('CREATE POLICY "admins_read_rate_limits"'),
    );
    expect(owner.length).toBeGreaterThan(0);
    for (const name of owner) {
      const sql = readMigration(name);
      expect(sql, `${name} politikayı önce düşürmüyor`).toMatch(
        /DROP POLICY IF EXISTS "admins_read_rate_limits"[\s\S]*CREATE POLICY "admins_read_rate_limits"/,
      );
    }
  });
});

/**
 * KOMİSYON PENCERESİ (12 AY) REGRESYON TESTİ.
 *
 * Ölçülen risk: komisyon satırını İKİ AYRI yol yazar
 * (`process_paddle_event()` ve `record_affiliate_commission()`). Sınır yalnız
 * birine gömülürse affiliate 12. aydan sonra da komisyon kazanmaya devam eder ve
 * bu, gerçek para çıkışı olarak geri alınamaz. Bu test sınırın TEK yerde
 * (BEFORE INSERT bekçisinde) durduğunu, mahsup edilen ayı saymadığını ve SQL
 * sayısının `src/lib/affiliate.ts` (`COMMISSION_MAX_MONTHS`) ile AYNI olduğunu
 * kilitler.
 */
/**
 * META CAPI OUTBOX — kalıcı kuyruk ve izinli attribution.
 *
 * Bu testler migration'ın canlıya UYGULANDIĞINI kanıtlamaz; yalnız dosyanın
 * gerekli güvenlik/idempotency sözleşmesini taşıdığını kilitler. Uygulama adımı
 * (`supabase db push` / Lovable migration) operasyon tarafındadır.
 */
describe("Meta CAPI outbox migration", () => {
  const file = filenames.find((name) => name.includes("meta_capi_outbox"));

  it("vardır ve adı geçerlidir", () => {
    expect(file).toBeDefined();
    expect(/^\d{14}_.+\.sql$/.test(file!)).toBe(true);
  });

  it("event_id UNIQUE + SKIP LOCKED + 46 saat sınırı taşır", () => {
    const sql = readMigration(file!);
    expect(sql).toMatch(/CONSTRAINT meta_capi_outbox_event_id_key UNIQUE \(event_id\)/);
    expect(sql).toContain("FOR UPDATE SKIP LOCKED");
    expect(sql).toContain("interval '46 hours'");
    expect(sql).toContain("'expired_dedup_window'");
    expect(sql).toContain("ON CONFLICT (event_id) DO NOTHING");
  });

  it("iki tablo da RLS açık ve yalnız service_role'a açıktır", () => {
    const sql = readMigration(file!);
    for (const table of ["meta_capi_outbox", "meta_capi_attribution"]) {
      expect(sql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
      expect(sql).toMatch(
        new RegExp(`REVOKE ALL ON TABLE public\\.${table} FROM PUBLIC, anon, authenticated;`),
      );
      expect(sql).toMatch(new RegExp(`GRANT [^;]+ ON TABLE public\\.${table} TO service_role;`));
    }
  });

  it("RPC'ler security definer ve yalnız service_role tarafından çalıştırılır", () => {
    const sql = readMigration(file!);
    for (const fn of [
      "enqueue_meta_capi_event",
      "claim_meta_capi_outbox",
      "finish_meta_capi_outbox",
      "cleanup_meta_capi_outbox",
    ]) {
      expect(sql).toContain(`FUNCTION public.${fn}`);
      expect(sql).toMatch(
        new RegExp(`GRANT EXECUTE ON FUNCTION public\\.${fn}[^;]+TO service_role;`, "s"),
      );
    }
  });

  it("saklama sınırları: outbox 30 gün, attribution 7 gün", () => {
    const sql = readMigration(file!);
    expect(sql).toContain("interval '30 days'");
    expect(sql).toContain("interval '7 days'");
  });
});

describe("affiliate komisyon penceresi (max 12 ay)", () => {
  const capFile = filenames.find((name) => name.includes("affiliate_commission_cap"));

  it("pencere migration'i vardir ve adi gecerlidir", () => {
    expect(capFile).toBeDefined();
    expect(/^\d{14}_.+\.sql$/.test(capFile!)).toBe(true);
  });

  it("bekci TRIGGER'dir (komisyon yazan her yolu kapsar) ve yeniden calistirilabilir", () => {
    const sql = readMigration(capFile!);
    expect(sql).toMatch(/CREATE OR REPLACE FUNCTION public\.enforce_affiliate_commission_cap\(\)/);
    expect(sql).toMatch(/BEFORE INSERT ON public\.affiliate_commissions/);
    // Yeniden çalıştırma: trigger önce düşürülür (yoksa ikinci push patlar).
    expect(sql).toMatch(
      /DROP TRIGGER IF EXISTS enforce_affiliate_commission_cap ON public\.affiliate_commissions;[\s\S]*CREATE TRIGGER enforce_affiliate_commission_cap/,
    );
    // Mahsup edilen (iade) ay pencereyi tüketmez: gelir üretmemiştir.
    expect(sql).toMatch(/status <> 'reversed'/);
    // Pencere dolduğunda satır YAZILMAZ ve durum ayrı raporlanır.
    expect(sql).toContain("RETURN NULL");
    expect(sql).toContain("'cap_reached'");
  });

  it("SQL siniri TS sabitiyle AYNI (ayrisma sessizce yasanmaz)", () => {
    const sql = readMigration(capFile!);
    const literals = [...sql.matchAll(/_max_months\s+integer\s*:=\s*(\d+)\s*;/g)].map((m) =>
      Number(m[1]),
    );
    // Hem trigger hem `record_affiliate_commission()` aynı sayıyı taşımalı.
    expect(literals.length).toBeGreaterThanOrEqual(2);
    for (const value of literals) expect(value).toBe(COMMISSION_MAX_MONTHS);
  });
});

describe("promo_codes indirim kısıtı (affiliate kodu indirimsizdir)", () => {
  it("etkin tanım discount_pct = 0'a izin verir", () => {
    const defs = filenames
      .map((name) => ({ name, sql: readMigration(name) }))
      .filter((f) => f.sql.includes("ADD CONSTRAINT promo_codes_discount_range"));
    const latest = defs[defs.length - 1];
    expect(latest?.name).toBe("20261231120000_fix_promo_codes_discount_range.sql");
    expect(latest!.sql).toMatch(/DROP CONSTRAINT IF EXISTS promo_codes_discount_range/);
    expect(latest!.sql).toMatch(/CHECK \(discount_pct >= 0 AND discount_pct <= 100\)/);
    expect(latest!.sql).toMatch(/ALTER COLUMN discount_pct SET DEFAULT 0/);
  });
});

describe("Paddle iade — kredi mahsubu", () => {
  const refundDefs = filenames
    .map((name) => ({ name, sql: readMigration(name) }))
    .filter((f) => f.sql.includes("CREATE OR REPLACE FUNCTION public.process_paddle_refund("));
  const latest = refundDefs[refundDefs.length - 1];

  it("etkin tanım işlemin kredilerini defterden okur ve bir kez mahsup eder", () => {
    expect(latest?.name).toBe("20261229130000_paddle_refund_credit_deduct.sql");
    const sql = latest!.sql;
    // Orijinal kredi kaydı işlem kimliğiyle bulunur.
    expect(sql).toContain("'paddle:' || _transaction_id");
    // Mahsup anahtarı aynı iadeyi tekilleştirir (çift düşüş yok).
    expect(sql).toContain("'paddle:' || _transaction_id || ':refund'");
    expect(sql).toContain("ON CONFLICT (ref_key) WHERE ref_key IS NOT NULL DO NOTHING");
    expect(sql).toContain("IF _ledger_id IS NOT NULL THEN");
    // Bakiye sıfırın altına inmez; hem bulucu hem simülasyon kredisi düşer.
    expect(sql).toContain("credits     = GREATEST(0, credits - _search_grant)");
    expect(sql).toContain("sim_credits = GREATEST(0, sim_credits - _sim_grant)");
    // Komisyon mahsubu aynı fonksiyonda korunur.
    expect(sql).toContain("status          = 'reversed'");
    // Yetki dar kalır.
    expect(sql).toMatch(
      /GRANT EXECUTE ON FUNCTION public\.process_paddle_refund\([^;]+TO service_role;/s,
    );
  });
});
