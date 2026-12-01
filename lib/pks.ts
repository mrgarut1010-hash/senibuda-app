// Parser & kalkulator format PKS Kurikulum - sheet tunggal DATA SISWA
export const KKTP = 76;
// Bobot Nilai Rapor PKS: NA(F):1, NA(S):2, NA(AS):1
export const BOBOT_NR = { f: 1, s: 2, as: 1 };

export interface BarisPKS {
  row: number;
  no: string; nisn: string; nis: string; nama: string; lp: string; kelas: string;
  tp: (number | null)[];
  sum: (number | null)[];
  naF: number | null;
  naS: number | null;
  sas: number | null;
  nr: number | null;
  tertinggi: string;
  terendah: string;
}

export interface HeaderPKS { jumlahTP: number; jumlahSum: number; hr: number; }

export function txt(c: unknown): string {
  if (!c || typeof c !== "object") return String(c ?? "").trim();
  const o = c as { f?: unknown; v?: unknown };
  return String(o.f ?? o.v ?? "").trim();
}

// Untuk NISN/NIS: hindari notasi ilmiah "3,12E+09" -> angka utuh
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

export const colLetter = (i: number): string => {
  let s = ""; let n = i + 1;
  while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
};

const avg = (v: (number | null)[]): number | null => {
  const a = v.filter((x): x is number => x !== null);
  if (!a.length) return null;
  return Math.round(a.reduce((x, y) => x + y, 0) / a.length);
};

export function hitungNR(naF: number | null, naS: number | null, sas: number | null): number | null {
  const parts: Array<{ v: number; w: number }> = [];
  if (naF !== null) parts.push({ v: naF, w: BOBOT_NR.f });
  if (naS !== null) parts.push({ v: naS, w: BOBOT_NR.s });
  if (sas !== null) parts.push({ v: sas, w: BOBOT_NR.as });
  if (!parts.length) return null;
  const tw = parts.reduce((a, p) => a + p.w, 0);
  return Math.round(parts.reduce((a, p) => a + p.v * p.w, 0) / tw);
}

export interface IndeksPKS {
  hr: number;
  no: number; nisn: number; nis: number; nama: number; lp: number; kelas: number;
  tp: number[]; sum: number[];
  naF: number; naS: number; sas: number; nr: number; tert: number; ter: number;
}

export function deteksiIndeks(rows: unknown[][]): { ix: IndeksPKS | null; header: HeaderPKS } {
  let hr = -1;
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    if ((rows[i] || []).some((c) => txt(c).toLowerCase() === "tp-1")) { hr = i; break; }
  }
  if (hr < 0) return { ix: null, header: { jumlahTP: 0, jumlahSum: 0, hr: -1 } };

  const ix: IndeksPKS = {
    hr, no: 0, nisn: 1, nis: 2, nama: 3, lp: 4, kelas: 5,
    tp: [], sum: [], naF: -1, naS: -1, sas: -1, nr: -1, tert: -1, ter: -1,
  };

  (rows[hr] || []).forEach((c, i) => {
    const h = txt(c).toLowerCase().trim();
    if (!h) return;
    const tp = h.match(/^tp-(\d+)$/);
    const sm = h.match(/^sum[- ]?(\d+)$/);
    if (tp) { ix.tp[Number(tp[1]) - 1] = i; return; }
    if (sm) { ix.sum[Number(sm[1]) - 1] = i; return; }
    if (h.includes("na") && h.includes("(f)")) ix.naF = i;
    else if (h.includes("na") && h.includes("(s)")) ix.naS = i;
    else if (h.includes("na") && (h.includes("(as)") || h.includes("sas"))) ix.sas = i;
    else if (h === "nr" || h.includes("nilai rapor")) ix.nr = i;
    else if (h === "nisn") ix.nisn = i;
    else if (h === "nis") ix.nis = i;
    else if (h === "nama" || h === "nama siswa") ix.nama = i;
    else if (h === "l/p" || h === "lp") ix.lp = i;
    else if (h === "kelas") ix.kelas = i;
    else if (h === "no." || h === "no") ix.no = i;
    else if (h.includes("tertinggi")) ix.tert = i;
    else if (h.includes("terendah")) ix.ter = i;
  });

  const jumlahTP = ix.tp.filter((x) => x !== undefined && x >= 0).length;
  const jumlahSum = ix.sum.filter((x) => x !== undefined && x >= 0).length;
  return { ix, header: { jumlahTP, jumlahSum, hr } };
}

export function parsePKS(rows: unknown[][]): BarisPKS[] {
  const { ix } = deteksiIndeks(rows);
  if (!ix) return [];
  const out: BarisPKS[] = [];
  for (let i = ix.hr + 1; i < rows.length; i++) {
    const r = rows[i] || [];
    const nama = txt(r[ix.nama]);
    if (!nama) continue;
    const tp = ix.tp.map((c) => (c >= 0 ? numOf(r[c]) : null));
    const sum = ix.sum.map((c) => (c >= 0 ? numOf(r[c]) : null));
    const naF = (ix.naF >= 0 ? numOf(r[ix.naF]) : null) ?? avg(tp);
    const naS = (ix.naS >= 0 ? numOf(r[ix.naS]) : null) ?? avg(sum);
    const sas = ix.sas >= 0 ? numOf(r[ix.sas]) : null;
    const nr = (ix.nr >= 0 ? numOf(r[ix.nr]) : null) ?? hitungNR(naF, naS, sas);

    // Capaian tertinggi/terendah: baca sheet, fallback hitung dari TP
    let tertinggi = ix.tert >= 0 ? txt(r[ix.tert]) : "";
    let terendah = ix.ter >= 0 ? txt(r[ix.ter]) : "";
    const pairs = tp.map((v, k) => ({ v, label: `TP-${k + 1}` })).filter((p): p is { v: number; label: string } => p.v !== null);
    if (!tertinggi && pairs.length) {
      const max = pairs.reduce((a, b) => (b.v > a.v ? b : a));
      const min = pairs.reduce((a, b) => (b.v < a.v ? b : a));
      tertinggi = `Menunjukkan penguasaan pada ${max.label} (${max.v})`;
      terendah = `Perlu pendampingan pada ${min.label} (${min.v})`;
    }

    out.push({
      row: i + 1,
      no: txtRaw(r[ix.no]),
      nisn: txtRaw(r[ix.nisn]),
      nis: txtRaw(r[ix.nis]),
      nama,
      lp: txt(r[ix.lp]),
      kelas: txt(r[ix.kelas]).toUpperCase().replace(/\s+/g, ""),
      tp, sum, naF, naS, sas, nr, tertinggi, terendah,
    });
  }
  return out;
}
