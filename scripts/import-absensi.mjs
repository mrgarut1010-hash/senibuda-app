import * as XLSX from 'xlsx';
import fs from 'fs';

try {
  // Baca file Excel menggunakan fs (Node.js native)
  const buffer = fs.readFileSync('./absensi-2627.xlsx');
  const wb = XLSX.read(buffer, { type: 'buffer' });

  // 1. Cari Sheet ABSENSI
  let abs = null;
  for (const name of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1 });
    const head = (rows[0] || []).map((h) => String(h).trim());
    if (head.includes('Kelas') && head.includes('Nama') && head.includes('Status')) {
      abs = { rows, head, name };
      break;
    }
  }

  if (!abs) {
    console.error("❌ Sheet dengan kolom 'Kelas', 'Nama', 'Status' tidak ditemukan.");
    process.exit(1);
  }

  const { head, rows } = abs;
  const iK = head.indexOf('Kelas');
  const iN = head.indexOf('Nama');
  const iL = head.indexOf('L/P');
  const iT = head.indexOf('Tanggal');
  const iS = head.indexOf('Status');

  const map = new Map();
  const ptm = new Map();

  for (const r of rows.slice(1)) {
    if (!r[iK] || !r[iN]) continue;
    const kelas = String(r[iK]).replace(/\s/g, '').toUpperCase();
    const nama = String(r[iN]).trim().toUpperCase();
    const st = String(r[iS] ?? '').trim().toLowerCase();
    const key = kelas + '|' + nama;

    if (!map.has(key)) {
      map.set(key, { kelas, nama, lp: String(r[iL]).trim() === 'L' ? 'L' : 'P', hadir: 0, sakit: 0, izin: 0, alpha: 0 });
    }
    const s = map.get(key);
    if (st === 'hadir') s.hadir++;
    else if (st === 'sakit') s.sakit++;
    else if (st === 'izin') s.izin++;
    else if (st === 'alpha') s.alpha++;

    if (!ptm.has(kelas)) ptm.set(kelas, new Set());
    if (r[iT]) ptm.get(kelas).add(String(r[iT]));
  }

  // 2. Cari Sheet SKOR (Tugas Nyanyi)
  let sk = null;
  for (const name of wb.SheetNames) {
    const r2 = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1 });
    const h2 = (r2[0] || []).map((h) => String(h).trim());
    if (h2.includes('Skor') && h2.some(h => h.toUpperCase().includes('PILIH'))) {
      sk = { rows: r2, head: h2 };
      break;
    }
  }

  const skor = new Map();
  if (sk) {
    const iSkor = sk.head.indexOf('Skor');
    const iSel = sk.head.findIndex(h => h.toUpperCase().includes('PILIH KELAS'));
    const cols = sk.head.map((h, i) => ({ h: String(h).toUpperCase(), i })).filter((x) => x.h.startsWith('PILIH NAMA KELAS'));

    for (const r of sk.rows.slice(1)) {
      const kelasRaw = String(r[iSel] ?? '').trim();
      const kelas = kelasRaw.replace(/\s/g, '').toUpperCase();
      if (!kelas || !/^\d/.test(kelas)) continue;
      
      const letter = kelas.slice(1);
      const col = cols.find((c) => c.h.endsWith(letter));
      const nama = col ? String(r[col.i] ?? '').trim().toUpperCase() : '';
      const v = Number(r[iSkor]);
      
      if (nama && !Number.isNaN(v)) {
        const key = kelas + '|' + nama;
        if (!skor.has(key)) skor.set(key, []);
        skor.get(key).push(v);
      }
    }
  }

  // 3. Gabung & Tulis File TypeScript
  const out = [...map.values()].map((s) => ({
    ...s,
    ptm: ptm.get(s.kelas)?.size ?? 0,
    sumatif: skor.get(s.kelas + '|' + s.nama) ?? []
  }));

  out.sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama));

  const ts = `export interface Siswa2627 { kelas: string; nama: string; lp: 'L' | 'P'; hadir: number; sakit: number; izin: number; alpha: number; ptm: number; sumatif: number[] }\n` +
    `export const ROSTER_2627: Siswa2627[] = ` + JSON.stringify(out, null, 2) + `;\n`;
  
  fs.writeFileSync('data/roster-2026-2027.ts', ts);

  console.log("✅ " + out.length + " siswa berhasil diproses → data/roster-2026-2027.ts");
  const perRombel = out.reduce((a, s) => {
    a[s.kelas] = (a[s.kelas] ?? 0) + 1;
    return a;
  }, {});
  console.log("📊 Per rombel:", perRombel);
  console.log("🎵 Punya skor tugas:", out.filter((s) => s.sumatif.length > 0).length, "siswa");

} catch (err) {
  console.error("❌ Gagal memproses file:", err.message);
  console.log("💡 Pastikan file 'absensi-2627.xlsx' ada di folder senibuda-app!");
}