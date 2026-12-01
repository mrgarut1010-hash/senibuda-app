import * as XLSX from "xlsx";

export type BarisLaporan = {
  urut: number;
  nis: string;
  nisn: string;
  nama: string;
  lp: "L" | "P";
  rombel: string;
  sumatif: (number | null)[];
  sts: number | null;
  sas: number | null;
  hadir: number;
  ptm: number;
  nipres: number;
  hpa: number | null;
  predikat: string;
  rapor: number | null;
  raporManual: boolean;
  raporSementara: boolean;
  tp: ("T" | "R")[];
  catatan: string;
};

export type MetaLaporan = {
  mapel: string;
  tahun: string;
  semester: "ganjil" | "genap";
  kktp: number;
  sekolah: string;
  kepsek: string;
  nipKepsek: string;
  guru: string;
  nipGuru: string;
  tp: { kode: string; deskripsi: string }[];
};

const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
const kosong = (v: number | null | undefined) => (v === null || v === undefined ? "" : v);

function lebar(ws: XLSX.WorkSheet, cols: number[]) {
  ws["!cols"] = cols.map((wch) => ({ wch }));
}

function statistik(rows: BarisLaporan[], pick: (r: BarisLaporan) => number | null) {
  const vals = rows.map(pick).filter((v): v is number => v !== null);
  if (!vals.length) return { min: 0, max: 0, avg: 0 };
  return {
    min: Math.min(...vals),
    max: Math.max(...vals),
    avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
  };
}

function blokDafonil(rows: BarisLaporan[], meta: MetaLaporan, rombel: string): (string | number)[][] {
  const huruf = rombel.replace(/^9/, "");
  const semLabel = meta.semester === "ganjil" ? "GANJIL" : "GENAP";
  const out: (string | number)[][] = [
    [`DAFTAR OLAH NILAI RAPOR STS ${semLabel}`],
    ["TAHUN AJARAN", meta.tahun],
    [],
    ["MATA PELAJARAN", meta.mapel, "", "", "", "", "", "", "", "", "", "", "", "", "KKTP", meta.kktp],
    ["KELAS / SMT", `IX ( SEMBILAN ) ${huruf} / ${meta.semester === "ganjil" ? "1" : "2"}`],
    [],
    ["Urt", "NIS", "NAMA SISWA", "L/P", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10",
      "JML. PRESENSI", "JUML. PTM", "NILAI PRESENSI", "H - STS", "HPA", "PREDIKAT", "NILAI RAPOR"],
  ];

  for (const r of rows) {
    const sum: (number | string)[] = [];
    for (let i = 0; i < 10; i++) sum.push(kosong(r.sumatif[i] ?? null));
    out.push([
      r.urut, r.nis, r.nama, r.lp, ...sum,
      r.hadir, r.ptm, r.nipres, kosong(r.sts), kosong(r.hpa), r.predikat,
      r.rapor === null ? "" : Number(r.rapor.toFixed(2)),
    ]);
  }

  const sHpa = statistik(rows, (r) => r.hpa);
  const sSts = statistik(rows, (r) => r.sts);
  const sRap = statistik(rows, (r) => r.rapor);
  const sPres = statistik(rows, (r) => r.nipres);
  const sSum = Array.from({ length: 10 }, (_, i) => statistik(rows, (r) => r.sumatif[i] ?? null));

  const baris = (label: string, k: "min" | "max" | "avg") => [
    label, "", "", "", ...sSum.map((s) => s[k]),
    "", "", sPres[k], sSts[k], sHpa[k], "", sRap[k],
  ];
  out.push([], baris("NILAI TERENDAH", "min"), baris("NILAI TERTINGGI", "max"), baris("NILAI RATA-RATA", "avg"));

  const tahunCetak = meta.tahun.slice(0, 4);
  out.push(
    [],
    ["MENGETAHUI,", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", `SINDANG, ......................... ${tahunCetak}`],
    ["KEPALA SEKOLAH,", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "GURU MATA PELAJARAN,"],
    [], [], [],
    [meta.kepsek, "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", meta.guru],
    [meta.nipKepsek, "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", meta.nipGuru],
  );
  return out;
}

function sheetDafonil(rows: BarisLaporan[], meta: MetaLaporan, rombel: string) {
  const ws = XLSX.utils.aoa_to_sheet(blokDafonil(rows, meta, rombel));
  lebar(ws, [5, 13, 36, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 9, 8, 9, 8, 7, 9, 12]);
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 20 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 20 } },
    { s: { r: 4, c: 1 }, e: { r: 4, c: 13 } },
  ];
  return ws;
}

export function eksporDafonil(rows: BarisLaporan[], rombel: string, meta: MetaLaporan) {
  const daftar = rows.filter((r) => r.rombel === rombel).sort((a, b) => a.urut - b.urut);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheetDafonil(daftar, meta, rombel), rombel);
  XLSX.writeFile(wb, `DAFONIL ${meta.mapel} ${rombel} ${meta.semester} ${meta.tahun.replace("/", "-")}.xlsx`);
}

export function eksporDafonilSemua(rows: BarisLaporan[], rombelList: string[], meta: MetaLaporan) {
  const wb = XLSX.utils.book_new();
  for (const rombel of rombelList) {
    const daftar = rows.filter((r) => r.rombel === rombel).sort((a, b) => a.urut - b.urut);
    if (!daftar.length) continue;
    XLSX.utils.book_append_sheet(wb, sheetDafonil(daftar, meta, rombel), rombel);
  }
  XLSX.writeFile(wb, `DAFONIL ${meta.mapel} SEMUA ROMBEL ${meta.semester} ${meta.tahun.replace("/", "-")}.xlsx`);
}

export function eksporFNilai(rows: BarisLaporan[], rombel: string, meta: MetaLaporan) {
  const daftar = rows.filter((r) => r.rombel === rombel).sort((a, b) => a.urut - b.urut);
  const huruf = rombel.replace(/^9/, "");
  const nTp = meta.tp.length;
  const out: (string | number)[][] = [
    [`FORMAT IMPORT NILAI RAPOR ${meta.mapel.toUpperCase()}, KELAS ${ROMAWI[8]} ${huruf}`],
    [`TAHUN AJARAN ${meta.tahun} — SEMESTER ${meta.semester.toUpperCase()}`],
    [],
    ["NO", "NILRPT", "NILRPT", "NILRPT", "NISN", "NAMA SISWA", "NILAI RAPOR",
      ...Array(nTp).fill("TINGKAT KETERCAPAIAN TP"), "VALIDASI", "VALIDASI", "VALIDASI"],
    ["NO", "NILRPT", "NILRPT", "NILRPT", "NISN", "NAMA SISWA", "NILAI RAPOR",
      ...Array(nTp).fill("(UUID TP dari e-Rapor)"), "", "", ""],
    ["NO", "NILRPT", "NILRPT", "NILRPT", "NISN", "NAMA SISWA", "NILAI RAPOR",
      ...meta.tp.map((t) => t.deskripsi), "", "", ""],
    ["NO", "NILRPT", "NILRPT", "NILRPT", "NISN", "NAMA SISWA", "NILAI RAPOR",
      ...meta.tp.map((t) => t.kode), "TR", "OP", "NILAI"],
  ];

  for (const r of daftar) {
    const tr = r.tp.filter((m) => m === "R").length;
    const op = r.tp.filter((m) => m === "T").length;
    const nilai = r.rapor === null ? "" : Number(r.rapor.toFixed(6));
    const valid = r.rapor === null ? "BELUM" : r.rapor >= 100 || (tr >= 1 && op >= 1) ? "Valid" : "Cek";
    out.push([r.urut, "", "", 1, r.nisn, r.nama, nilai, ...r.tp, tr, op, valid]);
  }

  out.push(
    [],
    ["KETERANGAN :"],
    ...meta.tp.map((t) => [` > ${t.kode} : ${t.deskripsi}`]),
    [],
    ["Catatan Validasi:"],
    [" > Jika Nilai Rapor kurang dari 100, pilih minimal 1 TP yang masih perlu peningkatan (R)."],
    [" > Pilih juga minimal 1 TP yang sudah dicapai paling optimal (T)."],
    [" > Kolom NILRPT dan UUID TP diisi dari template e-Rapor terbaru sebelum diimpor."],
    [" > Nilai bertanda MANUAL adalah kebijakan guru; lihat kolom catatan pada DAFONIL."],
  );

  const ws = XLSX.utils.aoa_to_sheet(out);
  lebar(ws, [5, 38, 38, 6, 14, 36, 16, ...Array(nTp).fill(11), 6, 6, 10]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `${ROMAWI[8]} ${huruf}`);
  XLSX.writeFile(wb, `f_nilai ${ROMAWI[8]} ${huruf} ${meta.mapel} ${meta.semester}.xlsx`);
}

const CSS_CETAK = `
  @page { size: A4 portrait; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: "Times New Roman", Times, serif; font-size: 10.5pt; color: #000; margin: 0; }
  .kop { text-align: center; border-bottom: 3px double #000; padding-bottom: 8px; margin-bottom: 14px; }
  .kop h2, .kop h3, .kop p { margin: 1px 0; }
  .kop h2 { font-size: 13pt; letter-spacing: .5px; }
  .kop h3 { font-size: 12pt; }
  .kop p { font-size: 9.5pt; font-style: italic; }
  .judul { text-align: center; margin: 12px 0 14px; }
  .judul b { font-size: 11.5pt; text-decoration: underline; display: block; }
  .judul span { font-size: 10pt; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #000; padding: 3px 5px; }
  th { background: #eee; font-size: 9pt; text-align: center; }
  td.c { text-align: center; }
  td.r { text-align: right; font-variant-numeric: tabular-nums; }
  tbody tr:nth-child(even) { background: #fafafa; }
  .info { border: 0; margin-bottom: 10px; font-size: 10pt; }
  .info td { border: 0; padding: 1px 4px; }
  .ttd { display: flex; justify-content: space-between; margin-top: 26px; page-break-inside: avoid; }
  .ttd div { width: 44%; text-align: center; font-size: 10pt; }
  .ttd .ruang { height: 62px; }
  .ttd .nm { font-weight: bold; text-decoration: underline; }
  .kaki { margin-top: 14px; font-size: 8.5pt; font-style: italic; }
  .kartu { border: 1px solid #000; padding: 10px 12px; margin-bottom: 12px; }
  .kartu h4 { margin: 0 0 6px; font-size: 10.5pt; }
  .rumus { font-family: "Courier New", monospace; font-size: 9pt; background: #f3f3f3; padding: 6px 8px; border: 1px dashed #999; }
`;

function htmlKop(meta: MetaLaporan, judul: string, sub: string) {
  return `
    <div class="kop">
      <h2>PEMERINTAH KABUPATEN INDRAMAYU</h2>
      <h2>DINAS PENDIDIKAN</h2>
      <h3>${meta.sekolah}</h3>
      <p>Kecamatan Sindang, Kabupaten Indramayu, Jawa Barat</p>
    </div>
    <div class="judul"><b>${judul}</b><span>${sub}</span></div>`;
}

function htmlTtd(meta: MetaLaporan) {
  return `
    <div class="ttd">
      <div>
        <p>Mengetahui,</p><p>Kepala Sekolah</p>
        <div class="ruang"></div>
        <p class="nm">${meta.kepsek}</p><p>${meta.nipKepsek}</p>
      </div>
      <div>
        <p>Sindang, ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
        <p>Guru Mata Pelajaran</p>
        <div class="ruang"></div>
        <p class="nm">${meta.guru}</p><p>${meta.nipGuru}</p>
      </div>
    </div>`;
}

function bukaCetak(html: string, judul: string) {
  const w = window.open("", "_blank", "width=980,height=760");
  if (!w) {
    alert("Jendela cetak diblokir browser. Izinkan pop-up untuk localhost, lalu ulangi.");
    return;
  }
  w.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${judul}</title><style>${CSS_CETAK}</style></head><body>${html}<script>window.onload=function(){setTimeout(function(){window.print()},220)}<\/script></body></html>`);
  w.document.close();
}

export function cetakKelas(rows: BarisLaporan[], rombel: string, meta: MetaLaporan) {
  const daftar = rows.filter((r) => r.rombel === rombel).sort((a, b) => a.urut - b.urut);
  const huruf = rombel.replace(/^9/, "");
  const body = daftar.map((r) => `
    <tr>
      <td class="c">${r.urut}</td>
      <td>${r.nama}</td>
      <td class="c">${r.lp}</td>
      <td class="c">${kosong(r.sumatif[0])}</td>
      <td class="c">${kosong(r.sumatif[1])}</td>
      <td class="c">${kosong(r.sts)}</td>
      <td class="c">${kosong(r.sas)}</td>
      <td class="c">${r.hadir}/${r.ptm}</td>
      <td class="c">${r.nipres}</td>
      <td class="c"><b>${kosong(r.hpa)}</b></td>
      <td class="c"><b>${r.predikat}</b></td>
      <td class="r">${r.rapor === null ? "–" : r.rapor.toFixed(2)}${r.raporManual ? " *" : r.raporSementara ? " †" : ""}</td>
    </tr>`).join("");

  const sHpa = statistik(daftar, (r) => r.hpa);
  const html = `
    ${htmlKop(meta, `DAFTAR OLAH NILAI ${meta.mapel.toUpperCase()}`,
      `Kelas IX ${huruf} · Semester ${meta.semester === "ganjil" ? "Ganjil" : "Genap"} · Tahun Ajaran ${meta.tahun} · KKTP ${meta.kktp}`)}
    <table>
      <thead><tr>
        <th>No</th><th>Nama Siswa</th><th>L/P</th><th>S1</th><th>S2</th><th>ASTS</th><th>ASAS</th>
        <th>Hadir</th><th>NIPRES</th><th>HPA</th><th>Pred</th><th>Rapor</th>
      </tr></thead>
      <tbody>${body}</tbody>
      <tfoot><tr>
        <td colspan="9" class="r"><b>Rata-rata HPA</b></td>
        <td class="c"><b>${sHpa.avg}</b></td><td colspan="2"></td>
      </tr></tfoot>
    </table>
    <p class="kaki">* nilai kebijakan guru (override manual) &nbsp;·&nbsp; † nilai sementara memakai HPA karena ASAS belum diisi.<br>
    HPA = (2 × rata-rata sumatif + NIPRES + ASTS) ÷ 4 &nbsp;·&nbsp; NIPRES = hadir ÷ PTM × 100.</p>
    ${htmlTtd(meta)}`;
  bukaCetak(html, `Nilai ${meta.mapel} IX ${huruf}`);
}

export function cetakSiswa(r: BarisLaporan, meta: MetaLaporan) {
  const huruf = r.rombel.replace(/^9/, "");
  const tpRows = meta.tp.map((t, i) => `
    <tr><td class="c">${i + 1}</td><td>${t.kode}</td><td>${t.deskripsi}</td>
    <td class="c"><b>${r.tp[i] ?? "T"}</b></td>
    <td>${r.tp[i] === "R" ? "Perlu pendampingan lanjutan" : "Tercapai dengan baik"}</td></tr>`).join("");

  const perlu = meta.tp.filter((_, i) => r.tp[i] === "R").map((t) => t.kode);
  const optimal = meta.tp.filter((_, i) => r.tp[i] === "T").map((t) => t.kode);
  const nilaiAkhir = r.rapor === null ? "–" : r.rapor.toFixed(2);

  const html = `
    ${htmlKop(meta, "LEMBAR CAPAIAN HASIL BELAJAR",
      `${meta.mapel} · Semester ${meta.semester === "ganjil" ? "Ganjil" : "Genap"} · Tahun Ajaran ${meta.tahun}`)}
    <table class="info">
      <tr><td width="130">Nama Peserta Didik</td><td>: <b>${r.nama}</b></td><td width="90">Kelas</td><td>: IX ${huruf}</td></tr>
      <tr><td>NIS / NISN</td><td>: ${r.nis || "–"} / ${r.nisn || "–"}</td><td>L/P</td><td>: ${r.lp}</td></tr>
    </table>
    <div class="kartu">
      <h4>A. Rekapitulasi Nilai</h4>
      <table>
        <thead><tr><th>Sumatif 1</th><th>Sumatif 2</th><th>ASTS</th><th>ASAS</th><th>Kehadiran</th><th>NIPRES</th><th>HPA</th><th>Predikat</th><th>Nilai Rapor</th></tr></thead>
        <tbody><tr>
          <td class="c">${kosong(r.sumatif[0])}</td><td class="c">${kosong(r.sumatif[1])}</td>
          <td class="c">${kosong(r.sts)}</td><td class="c">${kosong(r.sas)}</td>
          <td class="c">${r.hadir} / ${r.ptm}</td><td class="c">${r.nipres}</td>
          <td class="c"><b>${kosong(r.hpa)}</b></td><td class="c"><b>${r.predikat}</b></td>
          <td class="c"><b>${nilaiAkhir}</b>${r.raporManual ? " *" : r.raporSementara ? " †" : ""}</td>
        </tr></tbody>
      </table>
      <p class="rumus">HPA = (2 × ${r.sumatif.filter((v) => v !== null).length ? (r.sumatif.filter((v): v is number => v !== null).reduce((a, b) => a + b, 0) / r.sumatif.filter((v) => v !== null).length).toFixed(2) : "0"} + ${r.nipres} + ${kosong(r.sts) || 0}) ÷ 4 = ${kosong(r.hpa) || "–"}</p>
    </div>
    <div class="kartu">
      <h4>B. Ketercapaian Tujuan Pembelajaran</h4>
      <table>
        <thead><tr><th width="26">No</th><th width="72">Kode</th><th>Tujuan Pembelajaran</th><th width="46">Status</th><th width="150">Tindak Lanjut</th></tr></thead>
        <tbody>${tpRows}</tbody>
      </table>
    </div>
    <div class="kartu">
      <h4>C. Deskripsi Capaian</h4>
      <p>${r.hpa !== null && r.hpa >= meta.kktp
        ? `Menunjukkan penguasaan yang ${r.predikat === "A" ? "sangat baik" : "baik"} pada ${optimal.length ? optimal.join(", ") : "seluruh tujuan pembelajaran"}. Perlu dipertahankan dan diperkaya melalui praktik mandiri.`
        : `Sudah mengikuti proses pembelajaran, namun masih memerlukan pendampingan terarah pada ${perlu.length ? perlu.join(", ") : "beberapa tujuan pembelajaran"}. Disarankan mengikuti remedial terjadwal dan latihan terbimbing.`}</p>
      ${r.catatan ? `<p><b>Catatan guru:</b> ${r.catatan}</p>` : ""}
      ${r.raporManual ? `<p><b>Kebijakan penilaian:</b> nilai rapor ditetapkan manual oleh guru mata pelajaran.</p>` : ""}
    </div>
    ${htmlTtd(meta)}`;
  bukaCetak(html, `Lembar Capaian ${r.nama}`);
}