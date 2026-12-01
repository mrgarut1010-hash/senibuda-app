import { NextResponse } from "next/server";
import { bacaRange, tulisRange } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const KKTP = 76;

// Helper functions dengan tipe 'any' untuk menghindari error TypeScript
function cellStr(c: any): string {
  if (c === null || c === undefined) return "";
  if (typeof c === "object") {
    const o = c as any;
    if (o.f !== undefined && o.f !== null) return String(o.f).trim();
    if (o.v !== undefined && o.v !== null) return String(o.v).trim();
    return "";
  }
  return String(c).trim();
}

function cellNum(c: any): number | null {
  const s = cellStr(c);
  if (!s) return null;
  const m = s.match(/-?\d+(\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

function cellRaw(c: any): string {
  if (c === null || c === undefined) return "";
  if (typeof c === "object") {
    const o = c as any;
    if (typeof o.v === "number") return String(Math.round(o.v));
    const s = String(o.f ?? o.v ?? "").trim();
    if (/^-?\d+[.,]?\d*e\+?\d+$/i.test(s)) {
      const n = Number(s.replace(",", "."));
      if (Number.isFinite(n)) return String(Math.round(n));
    }
    return s;
  }
  return String(c).trim();
}

const norm = (s: string) => s.toUpperCase().replace(/\s+/g, "").trim();
const colLetter = (i: number): string => {
  let s = ""; let n = i + 1;
  while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
};
const isValidKelas = (k: string): boolean => /^9[A-J]$/.test(k);

interface GabIdx { nama: number; lp: number; kelas: number; s1: number; s2: number; asts: number; asas: number; }

function deteksiGab(rows: any[][]): GabIdx | null {
  const hardcode: GabIdx = { nama: 0, lp: 1, kelas: 2, s1: 3, s2: 4, asts: 5, asas: 6 };
  const headerRow = rows[0] || [];
  const h0 = cellStr(headerRow[0]).toLowerCase();
  const h3 = cellStr(headerRow[3]).toLowerCase();
  if (h0.includes("nama") && h3.includes("sumatif")) {
    return hardcode;
  }
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const row = rows[i] || [];
    const hs = row.map((c: any) => cellStr(c).toLowerCase());
    if (hs.some((h: string) => h.includes("nama")) && hs.some((h: string) => h.includes("sumatif"))) {
      const ix: GabIdx = { nama: -1, lp: -1, kelas: -1, s1: -1, s2: -1, asts: -1, asas: -1 };
      row.forEach((c: any, j: number) => {
        const h = hs[j];
        if (h.includes("nama")) ix.nama = j;
        else if (h === "l/p" || h === "lp") ix.lp = j;
        else if (h.includes("kelas")) ix.kelas = j;
        else if (/sum.*1/.test(h)) ix.s1 = j;
        else if (/sum.*2/.test(h)) ix.s2 = j;
        else if (h.startsWith("asts")) ix.asts = j;
        else if (h.includes("asas") || h.includes("asat")) ix.asas = j;
      });
      if (ix.nama >= 0 && ix.s1 >= 0) return ix;
    }
  }
  return null;
}

interface SisIdx { no: number; nisn: number; nis: number; nama: number; lp: number; kelas: number; }

function deteksiSiswa(rows: any[][]): { hr: number; ix: SisIdx } | null {
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const row = rows[i] || [];
    const hs = row.map((c: any) => cellStr(c).toLowerCase());
    if (hs.includes("nisn")) {
      const ix: SisIdx = { no: -1, nisn: -1, nis: -1, nama: -1, lp: -1, kelas: -1 };
      row.forEach((c: any, j: number) => {
        const h = hs[j];
        if (h === "no" || h === "no." || h === "nomor") ix.no = j;
        else if (h === "nisn") ix.nisn = j;
        else if (h === "nis") ix.nis = j;
        else if (h.includes("nama")) ix.nama = j;
        else if (h === "l/p" || h === "lp") ix.lp = j;
        else if (h.includes("kelas")) ix.kelas = j;
      });
      return { hr: i, ix };
    }
  }
  return null;
}

function hitungNA(
  s1: number | null,
  s2: number | null,
  asts: number | null,
  asas: number | null
): number | null {
  // Rumus Nilai Rapor Kurikulum: NA = (S12*2 + T12) / 3
  // S12 = NA Sumatif = ROUND((Sum1 + Sum2 + ASTS) / 3, 0) -> bilangan bulat
  // T12 = ASAS Praktik -> langsung
  const vals = [s1, s2, asts].filter((v): v is number => v !== null);
  if (vals.length < 2) return null;
  const s12 = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  const t12 = asas;
  if (t12 === null || t12 === undefined) return null;
  const na = (s12 * 2 + t12) / 3;
  return Math.round(na * 10) / 10;
}
function predikat(na: number | null): string {
  if (na === null) return "-";
  return na >= 88 ? "A" : na >= 75 ? "B" : na >= 60 ? "C" : "D";
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const kelas = (url.searchParams.get("kelas") || "9A").toUpperCase().replace(/\s+/g, "");
    const semester = (url.searchParams.get("semester") || "ganjil").toLowerCase();
    const sheetGab = semester === "genap" ? "Gabungan_Genap" : "Gabungan_Ganjil";

    if (!isValidKelas(kelas)) {
      return NextResponse.json({ error: `Format kelas tidak valid: ${kelas}. Harus 9A-9J.` }, { status: 400 });
    }

    let gabRows: any[][] | null = null;
    let gabName = "";
    try {
      const r: any = await bacaRange(sheetGab, "A:G");
      if (r && r.length) { gabRows = r; gabName = sheetGab; }
    } catch {}
    if (!gabRows) {
      try {
        const alt = sheetGab.replace("_", " ");
        const r: any = await bacaRange(alt, "A:G");
        if (r && r.length) { gabRows = r; gabName = alt; }
      } catch {}
    }

    let sisRows: any[][] | null = null;
    let sisName = "";
    const sisCandidates = ["DATA_SISWA", "DATA SISWA", "data siswa", "Data Siswa"];
    for (const n of sisCandidates) {
      try {
        const r: any = await bacaRange(n, "A:F");
        if (r && r.length) { sisRows = r; sisName = n; break; }
      } catch {}
    }

    const debug: any = { kelas, semester, sheetGab: gabName || null, sheetSiswa: sisName || null };

    const sisMap = new Map<string, { row: number; no: string; nisn: string; nis: string }>();
    if (sisRows) {
      const d = deteksiSiswa(sisRows);
      if (d) {
        debug.siswaHeaderRow = d.hr + 1;
        for (let i = d.hr + 1; i < sisRows.length; i++) {
          const r = sisRows[i] || [];
          const nama = norm(cellStr(r[d.ix.nama]));
          const kls = norm(cellStr(r[d.ix.kelas]));
          if (!nama || !isValidKelas(kls)) continue;
          if (kls !== kelas) continue;
          sisMap.set(kls + "|" + nama, {
            row: i + 1,
            no: d.ix.no >= 0 ? cellRaw(r[d.ix.no]) : "",
            nisn: d.ix.nisn >= 0 ? cellRaw(r[d.ix.nisn]) : "",
            nis: d.ix.nis >= 0 ? cellRaw(r[d.ix.nis]) : "",
          });
        }
        debug.siswaTerhubung = sisMap.size;
      }
    }

    const data: any[] = [];
    if (gabRows) {
      const ix = deteksiGab(gabRows);
      if (ix) {
        debug.kolomGab = ix;
        let no = 0;
        let terhubung = 0;
        let totalDiproses = 0;
        let totalKelasTidakCocok = 0;
        let totalNamaKosong = 0;
        let totalKelasInvalid = 0;

        for (let i = 1; i < gabRows.length; i++) {
          const r = gabRows[i] || [];
          const namaAsli = cellStr(r[ix.nama]);
          const nama = norm(namaAsli);
          const klsRaw = cellStr(r[ix.kelas]);
          const kls = norm(klsRaw);

          totalDiproses++;

          if (!nama || nama.length < 3) {
            totalNamaKosong++;
            continue;
          }

          if (!isValidKelas(kls)) {
            totalKelasInvalid++;
            continue;
          }

          if (kls !== kelas) {
            totalKelasTidakCocok++;
            continue;
          }

          no++;

          const s1 = cellNum(r[ix.s1]);
          const s2 = cellNum(r[ix.s2]);
          const asts = cellNum(r[ix.asts]);
          const asas = cellNum(r[ix.asas]);
          const na = hitungNA(s1, s2, asts, asas);
          const pred = predikat(na);
          const tuntas = na !== null && na >= KKTP;

          const ident = sisMap.get(kls + "|" + nama);
          if (ident) terhubung++;

          data.push({
            row: i + 1,
            rowSiswa: ident ? ident.row : -1,
            no: ident && ident.no ? ident.no : String(no),
            nisn: ident ? ident.nisn : "",
            nis: ident ? ident.nis : "",
            nama: namaAsli,
            lp: cellStr(r[ix.lp]),
            kelas: kls,
            s1, s2, asts, asas, na, pred, tuntas,
          });
        }
        debug.totalDiproses = totalDiproses;
        debug.totalKelasTidakCocok = totalKelasTidakCocok;
        debug.totalNamaKosong = totalNamaKosong;
        debug.totalKelasInvalid = totalKelasInvalid;
        debug.siswaTerhubung = terhubung + "/" + no;
        debug.totalBarisGab = gabRows.length;
      } else {
        debug.error = "Header Gabungan tidak terdeteksi";
      }
    } else {
      debug.error = `Sheet ${sheetGab} tidak terbaca`;
    }

    return NextResponse.json({ ok: true, kelas, semester, data, KKTP, debug });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Gagal membaca data" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body: any = await req.json();
    const semester = String(body.semester || "ganjil").toLowerCase();
    const sheetGab = semester === "genap" ? "Gabungan_Genap" : "Gabungan_Ganjil";
    const changes: any[] = body.changes || [];

    const r: any = await bacaRange(sheetGab, "A:G");
    if (!r || !r.length) return NextResponse.json({ error: `Sheet ${sheetGab} tidak ditemukan` }, { status: 400 });
    const ix = deteksiGab(r);
    if (!ix) return NextResponse.json({ error: "Header tidak terdeteksi" }, { status: 400 });

    for (const ch of changes) {
      if (ix.s1 >= 0) await tulisRange(sheetGab, `${colLetter(ix.s1)}${ch.row}`, [[ch.s1 === null ? "" : ch.s1]]);
      if (ix.s2 >= 0) await tulisRange(sheetGab, `${colLetter(ix.s2)}${ch.row}`, [[ch.s2 === null ? "" : ch.s2]]);
      if (ix.asts >= 0) await tulisRange(sheetGab, `${colLetter(ix.asts)}${ch.row}`, [[ch.asts === null ? "" : ch.asts]]);
      if (ix.asas >= 0) await tulisRange(sheetGab, `${colLetter(ix.asas)}${ch.row}`, [[ch.asas === null ? "" : ch.asas]]);
    }
    return NextResponse.json({ ok: true, saved: changes.length });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Gagal menyimpan" }, { status: 500 });
  }
}
