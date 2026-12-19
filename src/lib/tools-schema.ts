/**
 * ARAÇ ÇIKTI ŞEMASI — AI yanıtının son kullanıcıya ulaşmadan önce yapısal
 * doğrulaması.
 *
 * NEDEN VAR: Sağlayıcı bazen geçerli JSON içinde bozuk/eksik bir gövde döner:
 * `metrics` dizi yerine nesne, `table` satırları dizi yerine metin, boş başlık
 * gibi. Eski akış bunu sessizce boş alanlarla kabul ediyordu; kullanıcı boş ya
 * da yarım kart görüyor, üstelik jeton harcanmış oluyordu. Buradaki doğrulama
 * bozuk taslağı reddeder; motor katmanı (`tools-ai.server`) reddedilen taslak
 * yerine sıradaki motoru dener (yedek motor).
 *
 * Sözleşme bilinçli olarak toleranslı-dengelidir: metin alanları kırpılır ve
 * sayısal skor 0-100'e sabitlenir, ama yanlış TİPTE yapı (dizi beklenirken
 * nesne vb.) reddedilir. Tamamen boş ya da yalnızca başlıktan oluşan yanıt da
 * geçerli sayılmaz.
 */

export type ValidatedMetric = {
  label: string;
  value: string;
  tone?: "profit" | "warning" | "action" | "neutral";
};

export type ValidatedTable = { columns: string[]; rows: string[][] };

export type ValidatedToolResult = {
  headline: string;
  verdict?: string;
  score?: number;
  metrics: ValidatedMetric[];
  bullets: string[];
  risks: string[];
  actions: string[];
  assumptions: string[];
  table: ValidatedTable | null;
  document: string | null;
};

export type SchemaValidation =
  | { ok: true; value: ValidatedToolResult }
  | { ok: false; errors: string[] };

const TONES = new Set(["profit", "warning", "action", "neutral"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function stringList(
  value: unknown,
  field: string,
  errors: string[],
  limit: number,
  itemMax = 500,
): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    errors.push(`${field}: dizi olmalı`);
    return [];
  }
  const out: string[] = [];
  for (const item of value.slice(0, limit)) {
    if (typeof item !== "string" && typeof item !== "number") {
      errors.push(`${field}: her madde metin olmalı`);
      continue;
    }
    const clean = String(item).trim().slice(0, itemMax);
    if (clean) out.push(clean);
  }
  return out;
}

export function validateToolResult(raw: unknown): SchemaValidation {
  if (!isRecord(raw)) return { ok: false, errors: ["kök: JSON nesnesi olmalı"] };
  const errors: string[] = [];

  const headline = text(raw.headline, 160);
  const verdict = text(raw.verdict, 80);
  const documentRaw = raw.document;
  if (documentRaw !== undefined && documentRaw !== null && typeof documentRaw !== "string") {
    errors.push("document: metin veya null olmalı");
  }
  const document = typeof documentRaw === "string" && documentRaw.trim()
    ? documentRaw.slice(0, 12_000)
    : null;

  // --- metrics ---
  const metrics: ValidatedMetric[] = [];
  if (raw.metrics !== undefined && raw.metrics !== null) {
    if (!Array.isArray(raw.metrics)) {
      errors.push("metrics: dizi olmalı");
    } else {
      for (const item of raw.metrics.slice(0, 8)) {
        if (!isRecord(item)) {
          errors.push("metrics: her öğe nesne olmalı");
          continue;
        }
        const label = text(item.label, 40);
        const value = text(item.value, 40);
        if (!label || !value) {
          errors.push("metrics: label ve value zorunlu");
          continue;
        }
        const tone = TONES.has(String(item.tone))
          ? (String(item.tone) as ValidatedMetric["tone"])
          : "neutral";
        metrics.push({ label, value, tone });
      }
    }
  }

  const bullets = stringList(raw.bullets, "bullets", errors, 12);
  const risks = stringList(raw.risks, "risks", errors, 6);
  const actions = stringList(raw.actions, "actions", errors, 8);
  const assumptions = stringList(raw.assumptions, "assumptions", errors, 5);

  // --- score ---
  let score: number | undefined;
  if (raw.score !== undefined && raw.score !== null && raw.score !== "") {
    const n = Number(raw.score);
    if (!Number.isFinite(n)) {
      errors.push("score: sayı olmalı");
    } else {
      score = Math.max(0, Math.min(100, Math.round(n)));
    }
  }

  // --- table ---
  let table: ValidatedTable | null = null;
  if (raw.table !== undefined && raw.table !== null) {
    if (!isRecord(raw.table)) {
      errors.push("table: nesne veya null olmalı");
    } else {
      const columnsRaw = raw.table.columns;
      const rowsRaw = raw.table.rows;
      if (!Array.isArray(columnsRaw) || !Array.isArray(rowsRaw)) {
        errors.push("table: columns ve rows dizi olmalı");
      } else {
        const columns = columnsRaw.slice(0, 10).map((c) => String(c ?? "").slice(0, 80));
        const rows: string[][] = [];
        for (const row of rowsRaw.slice(0, 24)) {
          if (!Array.isArray(row)) {
            errors.push("table: her satır dizi olmalı");
            continue;
          }
          const cells = row.slice(0, 10).map((c) => String(c ?? "").slice(0, 300));
          if (cells.length) rows.push(cells);
        }
        if (columns.length && rows.length) table = { columns, rows };
      }
    }
  }

  if (errors.length) return { ok: false, errors };

  const hasContent = metrics.length > 0 || bullets.length > 0 || !!document || !!table;
  if (!headline || !hasContent) {
    return {
      ok: false,
      errors: [
        !headline ? "headline: boş olamaz" : "içerik: metrics, bullets, table veya document gerekli",
      ],
    };
  }

  return {
    ok: true,
    value: {
      headline,
      ...(verdict ? { verdict } : {}),
      ...(score !== undefined ? { score } : {}),
      metrics,
      bullets,
      risks,
      actions,
      assumptions,
      table,
      document,
    },
  };
}
