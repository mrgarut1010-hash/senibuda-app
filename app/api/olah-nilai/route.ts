import { NextResponse } from "next/server";
import { bacaRange, tulisRange } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SISWA_NAMES = ["DATA SISWA", "data siswa", "Data Siswa", "DATA_SISWA", "DataSiswa"];
const norm = (s: string) => s.toUpperCase().replace(/\s+/g, " ").trim();

function txt(c: unknown): string {
  if (!c || typeof c !== "object") return String(c ?? "").trim();
  const o = c as { f?: unknown; v?: unknown };
  return String(o.f ?? o.v ?? "").trim();
}
function txtRaw(c: unknown): string {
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
function numOf(c: unknown): number | null {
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
function colLetter(i: number): string {
  let s = ""; let n = i + 1;
  while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
const avg = (v: (number | null)[]): number | null => {
  const a = v.filter((x): x is number => x !== null);
  if (!a.length) return null;
  return Math.round(a.reduce((x, y) => x + y, 0) / a.length);
};
function hitungNR(f: number | null, s: number | null, as: number | null): number | null {
  const p: Array<{ v: number; w: number }> = [];
  if (f !== null) p.push({ v: f, w: 1 });
  if (s !== null) p.push({ v: s, w: 2 });
  if (as !== null) p.push({ v: as, w: 1 });
  if (!p.length) return null;
  const tw = p.reduce((a, x) => a + x.w, 0);
  return Math.round(p.reduce((a, x) => a + x.v * x.w, 0) / tw);
}

async function baca(names: string[], range: string) {
  for (const n of names) {
    try {
      const r = await bacaRange(n, range);
      if (r && r.length) return { name: n, rows: r as unknown[][] };
    } catch { /* coba nama berikutnya */ }
  }
  return null;
}

// Deteksi header DATA SISWA (identitas + TP)
function deteksiSiswa(rows: unknown[][]) {
  let hr = -1;
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    if ((rows[i] || []).some((c) => { const h = txt(c).toLowerCase(); return h === "nisn" || h === "tp-1"; })) { hr = i; break; }
  }
  if (hr < 0) return null;
  const ix = { nisn: 0, nis: 1, nama: 2, lp: 3, kelas: 4, tp: [] as number[] };
  (rows[hr] || []).forEach((c, i) => {
    const h = txt(c).toLowerCase().replace(/\*/g, "").trim();
    if (h === "nisn") ix.nisn = i;
    else if (h === "nis") ix.nis = i;
    else if (h.includes("nama")) ix.nama = i;
    else if (h === "l/p" || h === "lp") ix.lp = i;
    else if (h === "kelas") ix.kelas = i;
    const m = h.match(/^tp-(\d+)$/);
    if (m) ix.tp[Number(m[1]) - 1] = i;
  });
  return { hr, ix };
}

// Deteksi header GABUNGAN (nilai) - LEBIH TOLERAN
function deteksiGab(rows: unknown[][]) {
  const ix = { nama: -1, lp: -1, kelas: -1, s1: -1, s2: -1, asts: -1, asas: -1 };
  (rows[0] || []).forEach((c, i) => {
    const h = txt(c).toLowerCase().trim();
    if (!h) return;
    // Nama - cocokkan "nama siswa", "nama", "nama peserta"
    if (h.includes("nama")) ix.nama = i;
    // L/P - cocokkan "l/p", "lp", "jenis kelamin"
    else if (h === "l/p" || h === "lp" || h.includes("jenis")) ix.lp = i;
    // Kelas
    else if (h.includes("kelas")) ix.kelas = i;
    // Sumatif 1 - cocokkan "sumatif1", "sumatif 1", "sum-1", "sum1"
    else if (/sum(atif)?[\s_-]?1/.test(h)) ix.s1 = i;
    // Sumatif 2
    else if (/sum(atif)?[\s_-]?2/.test(h)) ix.s2 = i;
    // ASTS - cocokkan "asts", "asts ganjil", "asts genap"
    else if (h.includes("asts")) ix.asts = i;
    // ASAS Praktik - cocokkan "asas praktik", "asat_praktik", "asas"
    else if (h.includes("asas") || h.includes("asat")) ix.asas = i;
  });
  return ix;
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const kelas = (url.searchParams.get("kelas") || "9A").toUpperCase();
    const semester = (url.searchParams.get("semester") || "ganjil").toLowerCase();
    
    // Coba beberapa variasi nama sheet
    const sheetNames = semester === "genap" 
      ? ["Gabungan_Genap", "Gabungan Genap", "GABUNGAN_GENAP", "GabunganGenap"]
      : ["Gabungan_Ganjil", "Gabungan Ganjil", "GABUNGAN_GANJIL", "GabunganGanjil"];
    
    const gab = await baca(sheetNames, "A:Z");
    const sis = await baca(SISWA_NAMES, "A:T");

    const debug: Record<string, unknown> = { kelas, semester, sheetGab: null, sheetSiswa: null };

    // 1) Identitas + TP dari DATA SISWA
    const sisMap = new Map<string, { row: number; nisn: string; nis: string; tp: (number | null)[] }>();
    let tpCount = 0;
    if (sis) {
      debug.sheetSiswa = sis.name;
      const d = deteksiSiswa(sis.rows);
      if (d) {
        tpCount = d.ix.tp.filter((x) => x !== undefined && x >= 0).length;
        for (let i = d.hr + 1; i < sis.rows.length; i++) {
          const r = sis.rows[i] || [];
          const nama = norm(txt(r[d.ix.nama]));
          const kls = txt(r[d.ix.kelas]).toUpperCase().replace(/\s+/g, "");
          if (!nama) continue;
          sisMap.set(kls + "|" + nama, {
            row: i + 1,
            nisn: txtRaw(r[d.ix.nisn]),
            nis: txtRaw(r[d.ix.nis]),
            tp: d.ix.tp.map((c) => (c >= 0 ? numOf(r[c]) : null)),
          });
        }
      }
    }

    // 2) Nilai dari Gabungan
    const data: Array<Record<string, unknown>> = [];
    let infoKolom = { asts: "-", asas: "-" };
    if (gab) {
      debug.sheetGab = gab.name;
      const ix = deteksiGab(gab.rows);
      debug.headerDetected = ix;
      infoKolom = { 
        asts: ix.asts >= 0 ? colLetter(ix.asts) : "TIDAK DITEMUKAN", 
        asas: ix.asas >= 0 ? colLetter(ix.asas) : "TIDAK DITEMUKAN" 
      };
      
      let no = 0;
      for (let i = 1; i < gab.rows.length; i++) {
        const r = gab.rows[i] || [];
        const namaAsli = txt(r[ix.nama]);
        const nama = norm(namaAsli);
        const kls = txt(r[ix.kelas]).toUpperCase().replace(/\s+/g, "");
        if (!nama || kls !== kelas) continue;
        no++;
        
        const s1 = ix.s1 >= 0 ? numOf(r[ix.s1]) : null;
        const s2 = ix.s2 >= 0 ? numOf(r[ix.s2]) : null;
        const asts = ix.asts >= 0 ? numOf(r[ix.asts]) : null;
        const asas = ix.asas >= 0 ? numOf(r[ix.asas]) : null;
        
        const ident = sisMap.get(kls + "|" + nama);
        const tp = ident ? ident.tp : [];
        const sum = [s1, s2, asas];
        const sas = asts;
        const naF = avg(tp);
        const naS = avg(sum);
        const nr = hitungNR(naF, naS, sas);
        
        const pool = tp.map((v, k) => ({ v, label: `TP-${k + 1}` })).filter((p): p is { v: number; label: string } => p.v !== null);
        const poolSum = sum.map((v, k) => ({ v, label: k === 2 ? "ASAS Praktik" : `Sum-${k + 1}` })).filter((p): p is { v: number; label: string } => p.v !== null);
        const src = pool.length ? pool : poolSum;
        let tertinggi = "-"; let terendah = "-";
        if (src.length) {
          const mx = src.reduce((a, b) => (b.v > a.v ? b : a));
          const mn = src.reduce((a, b) => (b.v < a.v ? b : a));
          tertinggi = `Menunjukkan penguasaan pada ${mx.label} (${mx.v})`;
          terendah = `Perlu pendampingan pada ${mn.label} (${mn.v})`;
        }
        
        data.push({
          row: i + 1, rowSiswa: ident ? ident.row : -1,
          no: String(no), nisn: ident ? ident.nisn : "", nis: ident ? ident.nis : "",
          nama: namaAsli, lp: txt(r[ix.lp]), kelas: kls,
          tp, sum, naF, naS, sas, nr, tertinggi, terendah,
        });
      }
    } else {
      debug.error = `Sheet ${sheetNames.join(", ")} tidak ditemukan`;
    }

    return NextResponse.json({
      ok: true, kelas, semester, data,
      header: { jumlahTP: tpCount || 4, jumlahSum: 3, hr: 0 },
      sumber: { nilai: debug.sheetGab, kolomASTS: infoKolom.asts, kolomASASPraktik: infoKolom.asas, identitas: sis ? sis.name : null },
      debug,
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal membaca data", stack: e instanceof Error ? e.stack : undefined }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const semester = String(body.semester || "ganjil").toLowerCase();
    const sheetNames = semester === "genap" 
      ? ["Gabungan_Genap", "Gabungan Genap", "GABUNGAN_GENAP"]
      : ["Gabungan_Ganjil", "Gabungan Ganjil", "GABUNGAN_GANJIL"];
    const changes: Array<{ rowGab: number; rowSiswa: number; tp: (number | null)[]; sum: (number | null)[]; sas: number | null }> = body.changes || [];

    const gab = await baca(sheetNames, "A:Z");
    if (!gab) return NextResponse.json({ error: `Sheet Gabungan tidak ditemukan` }, { status: 400 });
    const ix = deteksiGab(gab.rows);

    const sis = await baca(SISWA_NAMES, "A:T");
    let tpCols: number[] = [];
    let sisName = "";
    if (sis) {
      const d = deteksiSiswa(sis.rows);
      if (d) { tpCols = d.ix.tp.filter((x) => x !== undefined && x >= 0); sisName = sis.name; }
    }

    for (const ch of changes) {
      if (ch.rowGab > 0) {
        if (ch.sum && ch.sum.length >= 3) {
          if (ix.s1 >= 0) await tulisRange(gab.name, `${colLetter(ix.s1)}${ch.rowGab}`, [[ch.sum[0] === null ? "" : ch.sum[0]]]);
          if (ix.s2 >= 0) await tulisRange(gab.name, `${colLetter(ix.s2)}${ch.rowGab}`, [[ch.sum[1] === null ? "" : ch.sum[1]]]);
          if (ix.asas >= 0) await tulisRange(gab.name, `${colLetter(ix.asas)}${ch.rowGab}`, [[ch.sum[2] === null ? "" : ch.sum[2]]]);
        }
        if (ch.sas !== undefined && ix.asts >= 0) {
          await tulisRange(gab.name, `${colLetter(ix.asts)}${ch.rowGab}`, [[ch.sas === null ? "" : ch.sas]]);
        }
      }
      if (ch.rowSiswa > 0 && sisName && tpCols.length && ch.tp) {
        const c0 = tpCols[0]; const c1 = tpCols[tpCols.length - 1];
        await tulisRange(sisName, `${colLetter(c0)}${ch.rowSiswa}:${colLetter(c1)}${ch.rowSiswa}`, [ch.tp.map((v) => (v === null ? "" : v))]);
      }
    }
    return NextResponse.json({ ok: true, saved: changes.length });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menyimpan" }, { status: 500 });
  }
}
