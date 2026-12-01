import type { Konfigurasi, NilaiSiswa, Predikat, SumberNilai, TpMark } from "../types";

/** Rata-rata nilai TERISI: 0 tetap dihitung, null dilewati. */
export function rataTerisi(vals: (number | null)[]): number | null {
  const isi = vals.filter((v): v is number => v !== null && v !== undefined && !Number.isNaN(v));
  if (isi.length === 0) return null;
  return isi.reduce((a, b) => a + b, 0) / isi.length;
}

/** Nilai Presensi = (hadir / ptm) × 100, dibulatkan. */
export const nilaiPresensi = (p: { hadir: number; ptm: number }) =>
  p.ptm > 0 ? Math.round((p.hadir / p.ptm) * 100) : 0;

/** NA Sumatif = rata-rata nilai sumatif terisi. */
export const naSumatif = (n: NilaiSiswa) => rataTerisi(n.sumatif);

/** NR Asli = ROUND((2 × NA(S) + NA(AS)) / 3) */
export function nrAsli(n: NilaiSiswa): number | null {
  const ns = naSumatif(n);
  if (ns === null || n.sas === null) return null;
  return Math.round((2 * ns + n.sas) / 3);
}

/** Statistik angkatan: min & max NR Asli. */
export function statistikAngkatan(asliList: (number | null)[]): { min: number; max: number } {
  const isi = asliList.filter((v): v is number => v !== null);
  if (isi.length === 0) return { min: 0, max: 0 };
  return { min: Math.min(...isi), max: Math.max(...isi) };
}

/** NR Konversi = MIN + (asli − minAngkatan) × RENTANG / rentangAngkatan */
export function nrKonversi(asli: number, stat: { min: number; max: number }, cfg: Konfigurasi): number {
  const rentangTujuan = cfg.konversi.max - cfg.konversi.min;
  const rentangAsli = stat.max - stat.min;
  if (rentangAsli <= 0) return cfg.konversi.min;
  return cfg.konversi.min + ((asli - stat.min) * rentangTujuan) / rentangAsli;
}

/** Nilai Rapor: override manual menang atas rumus. */
export function nilaiRapor(
  n: { override?: { nilai: number; alasan: string } | null },
  konv: number
): { nilai: number; sumber: "MANUAL" | "FORMULA" } {
  return n.override
    ? { nilai: n.override.nilai, sumber: "MANUAL" }
    : { nilai: konv, sumber: "FORMULA" };
}

/** Predikat berdasarkan interval nilai. */
export function predikat(v: number, batas = { A: 91, B: 85, C: 76 }): Predikat {
  return v >= batas.A ? "A" : v >= batas.B ? "B" : v >= batas.C ? "C" : "D";
}

/** HPA DAFONIL = (2 × HPH + NIPRES + STS) / 4 */
export function hpaDafonil(n: {
  sumatif: (number | null)[];
  sts: number | null;
  presensi?: { hadir: number; ptm: number };
}): number | null {
  const hph = rataTerisi(n.sumatif);
  if (hph === null || n.sts === null || !n.presensi) return null;
  const nipres = nilaiPresensi(n.presensi);
  return Math.round((2 * hph + nipres + n.sts) / 4);
}

/** Saran status TP (T/R) berdasarkan nilai rapor. */
export function saranTpMarks(rapor: number, jumlahTp: number, cfg: Konfigurasi): TpMark[] {
  const marks: TpMark[] = Array(jumlahTp).fill("T");
  const rCount = rapor < cfg.ambangDuaR ? 2 : 1;
  const urutanR = [jumlahTp - 1, 1, 0, 2, 3];
  for (let i = 0; i < rCount && i < urutanR.length; i++) marks[urutanR[i]] = "R";
  return marks;
}

/** Validasi TP T/R: minimal 1 T dan 1 R jika nilai < 100. */
export function validasiTp(marks: TpMark[], rapor: number) {
  const tr = marks.filter((m) => m === "R").length;
  const op = marks.filter((m) => m === "T").length;
  const valid = rapor >= 100 || (tr >= 1 && op >= 1);
  return { tr, op, valid, pesan: valid ? undefined : "Minimal 1 TP perlu peningkatan & 1 TP optimal" };
}