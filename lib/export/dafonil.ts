import * as XLSX from "xlsx";
import { hpaDafonil, predikat, rataTerisi } from "@/lib/engine/nilai";
import { KONFIGURASI_DEFAULT } from "@/data/seed";

type SiswaRow = {
  id: string;
  rombel: string;
  urut: number;
  nis: string;
  nisn: string;
  nama: string;
  lp: "L" | "P";
  sumatif: (number | null)[];
  sts: number | null;
  hadir: number;
  ptm: number;
};

const KEPSEK = { nama: "HARYANTO,M.Pd.", nip: "NIP 196806072000031006" };
const GUMAPEL = { nama: "HAFID MAULANA LUTFI, S.Pd.", nip: "NIP 19710126 199412 1 002" };

function buildSheetRows(
  siswaList: SiswaRow[],
  mapel: string,
  kelas: string,
  tahun: string,
  semester: "1" | "2"
): any[][] {
  const cfg = KONFIGURASI_DEFAULT;
  const maxSum = 10;

  const rows: any[][] = [
    ["DAFTAR OLAH NILAI RAPOR STS GANJIL"],
    ["TAHUN AJARAN", tahun],
    [],
    ["MATA PELAJARAN", mapel, "", "", "", "", "", "KKTP", "KKTP", "KKTP", "KKTP", "KKTP", "KKTP", "KKTP", "KKTP", "", "", "", "", "", cfg.kktp, cfg.kktp],
    ["KELAS / SMT", `IX ( SEMBILAN ) ${kelas.slice(1)} / ${semester}`, "", "", "", "", "", "KKTP", "KKTP", "KKTP", "KKTP", "KKTP", "KKTP", "KKTP", "KKTP", "", "", "", "", "", cfg.kktp, cfg.kktp],
    [],
  ];

  const header = [
    "Urt", "NIS", "NAMA SISWA", "L/P",
    "1", "2", "3", "4", "5", "6", "7", "8", "9", "10",
    "R P S", "JML. PRESENSI", "JUML. PTM", "NILAI PRESENSI", "H - STS",
    "HPA = (2HPH+NIPRES + STS)/4", "PREDIKAT",
  ];
  rows.push(header);
  rows.push(header);

  const dataRows: any[][] = [];
  siswaList.forEach((s, i) => {
    const sum = [...s.sumatif];
    while (sum.length < maxSum) sum.push(null);

    const hph = rataTerisi(sum) ?? 0;
    const nipres = s.ptm > 0 ? Math.round((s.hadir / s.ptm) * 100) : 0;
    const hpa = hpaDafonil({
      sumatif: s.sumatif,
      sts: s.sts,
      presensi: { hadir: s.hadir, ptm: s.ptm },
    });
    const pred = hpa !== null ? predikat(hpa) : "";

    dataRows.push([
      i + 1,
      s.nis,
      s.nama,
      s.lp,
      ...sum.map((v) => (v === null ? "" : v)),
      "",
      s.hadir,
      s.ptm,
      nipres,
      s.sts ?? "",
      hpa ?? "",
      pred,
    ]);
  });
  rows.push(...dataRows);

  const hitungStat = (colIdx: number) => {
    const vals = dataRows.map((r) => Number(r[colIdx])).filter((v) => !Number.isNaN(v));
    if (vals.length === 0) return { min: 0, max: 0, avg: 0 };
    return {
      min: Math.min(...vals),
      max: Math.max(...vals),
      avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
    };
  };

  const statSum = Array.from({ length: maxSum }, (_, i) => hitungStat(4 + i));
  const statHadir = hitungStat(15);
  const statPtm = hitungStat(16);
  const statNipres = hitungStat(17);
  const statSts = hitungStat(18);
  const statHpa = hitungStat(19);

  const barisStat = (label: string, key: "min" | "max" | "avg") => [
    label, label, label, label,
    ...statSum.map((s) => s[key]),
    statHadir[key], statPtm[key], statNipres[key], statSts[key], statHpa[key], "",
  ];

  rows.push(barisStat("NILAI TERENDAH", "min"));
  rows.push(barisStat("NILAI TERTINGGI", "max"));
  rows.push(barisStat("NILAI RATA-RATA", "avg"));

  rows.push([]);
  rows.push(["MENGETAHUI,", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", `SINDANG, ……………………………….${tahun.slice(0, 4)}`, ""]);
  rows.push(["KEPALA SEKOLAH,", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "GUMAPEL,", ""]);
  rows.push([]);
  rows.push([]);
  rows.push([KEPSEK.nama, "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", GUMAPEL.nama, ""]);
  rows.push([KEPSEK.nip, "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", GUMAPEL.nip, ""]);

  return rows;
}

export function exportDafonilRombel(
  data: SiswaRow[],
  rombel: string,
  mapel: string,
  tahun: string,
  semester: "1" | "2"
) {
  const siswaList = data.filter((d) => d.rombel === rombel);
  const rows = buildSheetRows(siswaList, mapel, rombel, tahun, semester);

  const ws = XLSX.utils.aoa_to_sheet(rows);

  ws["!cols"] = [
    { wch: 5 }, { wch: 12 }, { wch: 34 }, { wch: 4 },
    ...Array(10).fill({ wch: 6 }),
    { wch: 5 }, { wch: 8 }, { wch: 6 }, { wch: 8 }, { wch: 7 }, { wch: 10 }, { wch: 8 },
  ];

  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 20 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 20 } },
    { s: { r: 3, c: 7 }, e: { r: 3, c: 14 } },
    { s: { r: 4, c: 7 }, e: { r: 4, c: 14 } },
    { s: { r: 6, c: 4 }, e: { r: 6, c: 13 } },
    { s: { r: 7, c: 4 }, e: { r: 7, c: 13 } },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, rombel);
  XLSX.writeFile(wb, `DAFONIL STS ${mapel.replace(/\s/g, "_")} ${rombel} TA ${tahun}.xlsx`);
}

export function exportDafonilSemua(
  data: SiswaRow[],
  rombelList: string[],
  mapel: string,
  tahun: string,
  semester: "1" | "2"
) {
  const wb = XLSX.utils.book_new();

  rombelList.forEach((rombel) => {
    const siswaList = data.filter((d) => d.rombel === rombel);
    if (siswaList.length === 0) return;
    const rows = buildSheetRows(siswaList, mapel, rombel, tahun, semester);
    const ws = XLSX.utils.aoa_to_sheet(rows);

    ws["!cols"] = [
      { wch: 5 }, { wch: 12 }, { wch: 34 }, { wch: 4 },
      ...Array(10).fill({ wch: 6 }),
      { wch: 5 }, { wch: 8 }, { wch: 6 }, { wch: 8 }, { wch: 7 }, { wch: 10 }, { wch: 8 },
    ];

    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 20 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 20 } },
      { s: { r: 3, c: 7 }, e: { r: 3, c: 14 } },
      { s: { r: 4, c: 7 }, e: { r: 4, c: 14 } },
      { s: { r: 6, c: 4 }, e: { r: 6, c: 13 } },
      { s: { r: 7, c: 4 }, e: { r: 7, c: 13 } },
    ];

    XLSX.utils.book_append_sheet(wb, ws, rombel);
  });

  XLSX.writeFile(wb, `DAFONIL STS ${mapel.replace(/\s/g, "_")} TA ${tahun} (Semua Rombel).xlsx`);
}