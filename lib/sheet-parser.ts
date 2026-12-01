// Parser robust untuk berbagai format sheet
export function txt(c: unknown): string {
  if (!c || typeof c !== "object") return String(c ?? "").trim();
  const o = c as { f?: unknown; v?: unknown };
  return String(o.f ?? o.v ?? "").trim();
}

export function txtRaw(c: unknown): string {
  if (!c || typeof c !== "object") return String(c ?? "").trim();
  const o = c as { f?: unknown; v?: unknown };
  if (typeof o.v === "number") return String(Math.round(o.v));
  const s = String(o.f ?? o.v ?? "").trim();
  if (/^-?\d+[.,]?\d*e\+?\d+$/i.test(s)) {
    const n = Number(s.replace(",", "."));
    if (Number.isFinite(n)) return String(Math.round(n));
  }
  return s;
}

export function numOf(c: unknown): number | null {
  if (!c || typeof c !== "object") return null;
  const o = c as { v?: unknown };
  if (typeof o.v === "number") return Number.isFinite(o.v) ? o.v : null;
  const s = txt(c).replace(",", ".");
  if (!s) return null;
  const m = s.match(/-?\d+(\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

export function colLetter(i: number): string {
  let s = ""; let n = i + 1;
  while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

export const norm = (s: string) => s.toUpperCase().replace(/\s+/g, " ").trim();

// Cari baris header di 15 baris pertama
export function cariHeader(rows: unknown[][], keywords: string[]): number {
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const hs = (rows[i] || []).map((c) => txt(c).toLowerCase());
    if (keywords.every((k) => hs.some((h) => h.includes(k)))) return i;
  }
  return -1;
}

// Deteksi kolom berdasarkan header
export function deteksiKolom(headerRow: unknown[], mapping: Record<string, RegExp>): Record<string, number> {
  const result: Record<string, number> = {};
  (headerRow || []).forEach((c, i) => {
    const h = txt(c).toLowerCase().trim();
    for (const [key, regex] of Object.entries(mapping)) {
      if (regex.test(h) && result[key] === undefined) result[key] = i;
    }
  });
  return result;
}

// Rumus NA: Sum1×20% + Sum2×20% + ASTS×30% + ASAS×30%
export function hitungNA(s1: number | null, s2: number | null, asts: number | null, asas: number | null): number | null {
  const vals = [{ v: s1, w: 20 }, { v: s2, w: 20 }, { v: asts, w: 30 }, { v: asas, w: 30 }].filter((x): x is { v: number; w: number } => x.v !== null);
  if (!vals.length) return null;
  return Math.round((vals.reduce((a, x) => a + x.v * x.w, 0) / vals.reduce((a, x) => a + x.w, 0)) * 10) / 10;
}

export function predikat(na: number | null): string {
  if (na === null) return "-";
  return na >= 88 ? "A" : na >= 75 ? "B" : na >= 60 ? "C" : "D";
}

export const KKTP = 76;
