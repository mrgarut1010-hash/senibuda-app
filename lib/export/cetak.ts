import { hpaDafonil, predikat, rataTerisi } from "@/lib/engine/nilai";

type RowData = {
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

const KEPSEK = { nama: "HARYANTO, M.Pd.", nip: "NIP. 19680607 200003 1 006" };
const GUMAPEL = { nama: "HAFID MAULANA LUTFI, S.Pd.", nip: "NIP. 19710126 199412 1 002" };

export function cetakLaporanPDF(
  data: RowData[],
  rombel: string,
  mapel: string,
  tahun: string
) {
  const siswaList = data.filter((d) => d.rombel === rombel);
  const tanggalCetak = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Generate baris tabel
  const rowsHtml = siswaList
    .map((s, i) => {
      const hph = rataTerisi(s.sumatif) ?? 0;
      const nipres = s.ptm > 0 ? Math.round((s.hadir / s.ptm) * 100) : 0;
      const hpa = hpaDafonil({ sumatif: s.sumatif, sts: s.sts, presensi: { hadir: s.hadir, ptm: s.ptm } });
      const pred = hpa !== null ? predikat(hpa) : "-";
      const sumStr = s.sumatif.map((v) => (v === null ? "-" : v)).join("</td><td>");

      return `
        <tr>
          <td class="text-center">${i + 1}</td>
          <td>${s.nama}</td>
          <td class="text-center">${s.lp}</td>
          <td class="text-center">${sumStr}</td>
          <td class="text-center">${s.sts ?? "-"}</td>
          <td class="text-center">${s.hadir}</td>
          <td class="text-center">${s.ptm}</td>
          <td class="text-center font-bold">${hpa ?? "-"}</td>
          <td class="text-center font-bold">${pred}</.td>
        </tr>
      `;
    })
    .join("");

  // Tentukan jumlah kolom sumatif untuk header
  const maxSum = Math.max(2, ...siswaList.map((s) => s.sumatif.length));
  const sumHeaders = Array.from({ length: maxSum }, (_, i) => `<th class="border px-2 py-1 text-xs">Sum-${i + 1}</th>`).join("");

  const html = `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8">
      <title>Cetak Laporan Nilai - ${rombel}</title>
      <style>
        body { font-family: 'Times New Roman', Times, serif; font-size: 11pt; margin: 20mm 15mm; color: #000; }
        .kop { text-align: center; margin-bottom: 20px; border-bottom: 3px double #000; padding-bottom: 10px; }
        .kop h2, .kop h3, .kop h4 { margin: 2px 0; font-weight: bold; text-transform: uppercase; }
        .kop h2 { font-size: 14pt; }
        .kop h3 { font-size: 12pt; }
        .kop h4 { font-size: 11pt; font-weight: normal; }
        .judul { text-align: center; margin: 20px 0; font-weight: bold; font-size: 12pt; text-decoration: underline; }
        .info { margin-bottom: 15px; font-size: 11pt; }
        .info table { border: none; }
        .info td { padding: 2px 5px; border: none; }
        table.data { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
        table.data th, table.data td { border: 1px solid #000; padding: 4px 6px; text-align: left; }
        table.data th { background-color: #f0f0f0; text-align: center; font-weight: bold; }
        .ttd { display: flex; justify-content: space-between; margin-top: 40px; page-break-inside: avoid; }
        .ttd-box { text-align: center; width: 40%; }
        .ttd-box p { margin: 2px 0; }
        .ttd-space { height: 70px; }
        .ttd-name { font-weight: bold; text-decoration: underline; }
        @media print {
          body { margin: 0; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="kop">
        <h2>PEMERINTAH KABUPATEN INDRAMAYU</h2>
        <h3>DINAS PENDIDIKAN</h3>
        <h3>UPTD SMPN UNGGULAN SINDANG</h3>
        <h4>Jl. Raya Sindang, Kabupaten Indramayu, Jawa Barat</h4>
      </div>

      <div class="judul">
        DAFTAR NILAI RAPOR ${mapel.toUpperCase()}<br>
        KELAS ${rombel} • SEMESTER GANJIL • TAHUN AJARAN ${tahun}
      </div>

      <div class="info">
        <table>
          <tr><td width="100">Mata Pelajaran</td><td>: ${mapel}</td></tr>
          <tr><td>Kelas / Semester</td><td>: IX (Sembilan) ${rombel.slice(1)} / Ganjil</td></tr>
          <tr><td>Tahun Ajaran</td><td>: ${tahun}</td></tr>
        </table>
      </div>

      <table class="data">
        <thead>
          <tr>
            <th class="border px-2 py-1 text-xs" rowspan="2">No</th>
            <th class="border px-2 py-1 text-xs" rowspan="2">Nama Siswa</th>
            <th class="border px-2 py-1 text-xs" rowspan="2">L/P</th>
            ${sumHeaders}
            <th class="border px-2 py-1 text-xs" rowspan="2">STS</th>
            <th class="border px-2 py-1 text-xs" rowspan="2">Hadir</th>
            <th class="border px-2 py-1 text-xs" rowspan="2">PTM</th>
            <th class="border px-2 py-1 text-xs" rowspan="2">HPA</th>
            <th class="border px-2 py-1 text-xs" rowspan="2">Pred</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="ttd">
        <div class="ttd-box">
          <p>Mengetahui,</p>
          <p>Kepala Sekolah</p>
          <div class="ttd-space"></div>
          <p class="ttd-name">${KEPSEK.nama}</p>
          <p>${KEPSEK.nip}</p>
        </div>
        <div class="ttd-box">
          <p>Sindang, ${tanggalCetak}</p>
          <p>Guru Mata Pelajaran</p>
          <div class="ttd-space"></div>
          <p class="ttd-name">${GUMAPEL.nama}</p>
          <p>${GUMAPEL.nip}</p>
        </div>
      </div>

      <script>
        window.onload = function() { window.print(); }
      </script>
    </body>
    </html>
  `;

  const printWindow = window.open("", "_blank");
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
  } else {
    alert("Gagal membuka jendela cetak. Pastikan pop-up tidak diblokir oleh browser.");
  }
}