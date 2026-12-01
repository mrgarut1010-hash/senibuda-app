import * as XLSX from "xlsx";
import { KONFIGURASI_DEFAULT } from "@/data/seed";
import { nrAsli, nrKonversi, nilaiRapor, statistikAngkatan, saranTpMarks, validasiTp } from "@/lib/engine/nilai";

// UUID NILRPT per siswa 9A (dari file f_nilai Bapak)
const NILRPT_9A: Record<string, [string, string]> = {
  "9A-1": ["35a58084-6dcf-47a3-8824-7273048fb5c6", "f6af6338-aa85-4de7-83df-35ebea8e658e"],
  "9A-2": ["e0133b78-17cb-42c1-9630-3d48c2ab3cbd", "813925de-c180-47cb-9001-02d3277862a6"],
  "9A-3": ["595db313-e0e3-4a6f-89ad-20b7bdf399cf", "a0bb1c18-1898-439d-bd24-f16fa5e49184"],
  "9A-4": ["87ab6594-4c3d-43a4-b46e-4495f4ff7394", "deb43077-9109-46ba-9053-33e18597a444"],
  "9A-5": ["fcb91b16-403e-4583-8f83-4b0a3832ce89", "0b7993b0-2ffd-4192-b20a-94216db894bc"],
  "9A-6": ["93e438f5-a7f5-4be7-ae97-a10362d5d5ff", "6e811307-7ecf-4a1e-8476-4f0903167e76"],
  "9A-7": ["f21b963f-a783-4d86-94a8-0654a3098b2b", "3b22cf8e-a94c-4485-b27c-960c6c0e97cd"],
  "9A-8": ["2c9b8dc4-2d37-4324-9eed-78cc7389f0fb", "3bc1a376-6aaf-4be5-a576-9368e25b4c06"],
  "9A-9": ["a9bcd596-c25a-4b84-85a8-cfb24e6a700e", "ba3db0f1-0965-409c-a667-0e9e5338e9e1"],
  "9A-10": ["5d4e4b84-f05f-40a7-9226-bf81b432fd42", "5deeb826-4fa8-4313-9f7a-682115483fb9"],
  "9A-11": ["abcc40dd-5e84-4c67-8e1c-6cab545d679d", "c8d1644e-ee24-4afa-82ec-adb2484626f1"],
  "9A-12": ["fbc99b7b-a2ca-453c-887a-7fc179438fbc", "d6d5d383-95ce-41a2-b1f6-a5518db6eb2e"],
  "9A-13": ["beb301e0-cb3b-40d8-8d69-778eba8ec096", "35084ec7-7328-4b4d-b350-d56572df8d49"],
  "9A-14": ["dd6dbfb9-7133-4588-8763-f5173e5e51fc", "7749fb76-99ee-4309-802d-e99574802dda"],
  "9A-15": ["c9638f86-fa0f-4282-a23a-4d0097c0c46b", "0ac304d0-c432-4a16-a7ca-f0933fb113f6"],
  "9A-16": ["3ec19200-6505-485c-bed3-6859dff33c1b", "a1713880-3399-4026-86dd-b4400cd6b2d9"],
  "9A-17": ["ff8a7ec0-2a15-4134-bb23-d1f8d6e16e95", "eaeb11fe-0113-4117-8ad2-d748e69dfb47"],
  "9A-18": ["72159c45-638a-4224-8478-490a5e500e5f", "7c5f686b-d7ed-443f-881b-4c61434ce6ae"],
  "9A-19": ["1229bd6e-da14-4cf5-9616-1e6384dcc651", "c8a3aaf0-15b4-4404-b310-6b0fb6114594"],
  "9A-20": ["d8bf8f8f-bf64-47d8-bb70-6c1df37bc7ac", "f0a90f28-7ca3-40bd-b4ae-e97fdea94d8b"],
  "9A-21": ["cf47319b-e725-4648-9fbb-5d6efcf2fca8", "5597ce32-02a7-4a73-bb20-447e93abe58d"],
  "9A-22": ["a205bc7f-25f0-427d-8f7a-47d729413d5d", "c27bcb88-484a-4788-8afb-a081d3477d08"],
  "9A-23": ["f58948d3-4620-47bf-8149-bd9cf1c661fb", "5cce7cce-cfbf-4b19-bbe2-e1283c24d366"],
  "9A-24": ["997e7b83-f45b-4640-9124-9e0ddbd08f30", "659dd29f-10d8-4075-bc2e-c181106858c9"],
  "9A-25": ["ad2c6d17-e232-4f4f-9064-b9fc30282d9b", "45aa111f-2291-46cd-82c3-2ad8b0ec3725"],
  "9A-26": ["e7bc2489-a42e-42cb-aa9c-40c6b03f2ee2", "b499afad-8d2f-426f-a305-739c381a570f"],
  "9A-27": ["9933f47b-d178-42f5-81ee-f5dabab33109", "11937c90-ad92-490f-9f22-acb9090a3ef4"],
  "9A-28": ["74ac6963-c2c2-4c6c-88c5-9430c7dcc84d", "f9a8f865-9eee-41e2-931d-06394a343a29"],
  "9A-29": ["d942d616-b1ab-4212-b829-0f66338d898e", "6eb459e0-a2c1-42a7-bf44-d336f661e088"],
  "9A-30": ["927c362a-0f7a-4e96-b1a7-6455e0b8faf6", "c9220d93-d454-4e0b-a2af-5ff79e8927db"],
  "9A-31": ["8d68b79a-cde0-45f2-bd78-ecfe4dc61e8b", "a0691f2a-de34-4541-aef2-a6965eb6d059"],
  "9A-32": ["b8215b21-2874-4068-8520-f73b9d12f281", "c0bab790-4d00-4235-a944-9d33ded75b70"],
};

// UUID TP Seni Rupa (dari file f_nilai Bapak)
const UUID_TP = [
  "9d601b1d-8374-4b6b-ad1e-918b0b25a47c",
  "ef5ec5fd-b372-4d82-8360-d506777691fe",
  "c3939b7a-da8f-4942-b3dd-d4f8ca1b7362",
  "1c73f2a4-5ca4-4838-badd-8070ae2a3fa5",
];

const TP_SENI_RUPA = [
  { kode: "TP.9111", deskripsi: "Menggambar perspektif dengan pencahayaan dan memberikan bayangan" },
  { kode: "TP.9112", deskripsi: "Memahami prinsip desain dalam poster" },
  { kode: "TP.9113", deskripsi: "Memilih dan menjelaskan bahan dan media untuk menggambar" },
  { kode: "TP.9114", deskripsi: "Membuat karya desain poster sebagai penunjang sebuah pameran" },
];

export function exportFNilai(data: any[], rombel: string) {
  const cfg = KONFIGURASI_DEFAULT;
  const siswaRombel = data.filter((d) => d.rombel === rombel);

  // Hitung statistik angkatan (semua siswa)
  const asliList = data.map((d) => {
    const ns = d.sumatif.filter((v: number | null) => v !== null);
    const avg = ns.length ? ns.reduce((a: number, b: number) => a + b, 0) / ns.length : 0;
    return d.sas !== null ? Math.round((2 * avg + d.sas) / 3) : null;
  });
  const minAsli = Math.min(...asliList.filter((v): v is number => v !== null));
  const maxAsli = Math.max(...asliList.filter((v): v is number => v !== null));
  const stat = { min: minAsli, max: maxAsli };

  const rows: any[][] = [
    [`FORMAT IMPORT NILAI RAPOR SENI RUPA, KELAS IX ${rombel.slice(1)}`],
    [],
    ["NO", "NILRPT", "NILRPT", "NILRPT", "NISN", "NAMA SISWA", "NILAI RAPOR",
     "TINGKAT KETERCAPAIAN TP", "TINGKAT KETERCAPAIAN TP", "TINGKAT KETERCAPAIAN TP", "TINGKAT KETERCAPAIAN TP",
     "VALIDASI", "VALIDASI", "VALIDASI"],
    ["NO", "NILRPT", "NILRPT", "NILRPT", "NISN", "NAMA SISWA", "NILAI RAPOR",
     ...UUID_TP, "", "", ""],
    ["NO", "NILRPT", "NILRPT", "NILRPT", "NISN", "NAMA SISWA", "NILAI RAPOR",
     ...TP_SENI_RUPA.map((t) => t.deskripsi), "", "", ""],
    ["NO", "NILRPT", "NILRPT", "NILRPT", "NISN", "NAMA SISWA", "NILAI RAPOR",
     ...TP_SENI_RUPA.map((t) => t.kode), "TR", "OP", "NILAI"],
  ];

  siswaRombel.forEach((d, i) => {
    const ns = d.sumatif.filter((v: number | null) => v !== null);
    const avg = ns.length ? ns.reduce((a: number, b: number) => a + b, 0) / ns.length : 0;
    const asli = d.sas !== null ? Math.round((2 * avg + d.sas) / 3) : null;
    const konv = asli !== null ? nrKonversi(asli, stat, cfg) : null;
    const rapor = konv !== null ? nilaiRapor(d, konv) : null;
    const marks = d.tpMarks ?? (rapor ? saranTpMarks(rapor.nilai, TP_SENI_RUPA.length, cfg) : Array(TP_SENI_RUPA.length).fill("T"));
    const val = validasiTp(marks, rapor?.nilai ?? 0);
    const nilrpt = NILRPT_9A[d.id] ?? ["", ""];

    rows.push([
      i + 1,
      nilrpt[0],
      nilrpt[1],
      1,
      d.nisn,
      d.nama,
      rapor ? rapor.nilai : "",
      ...marks,
      val.tr,
      val.op,
      val.valid ? "Valid" : "Cek",
    ]);
  });

  rows.push(
    [],
    ["KETERANGAN :"],
    ...TP_SENI_RUPA.map((t) => [` > ${t.kode} : ${t.deskripsi}`]),
    [],
    ["Catatan Validasi:"],
    [" > Jika Nilai Rapor Siswa kurang dari 100, silahkah dipilih Tujuan Pembelajaran mana saja yang masih perlu peningkatan (minimal 1)"],
    [" > Selain memilih Tujuan Pembelajaran yang masih perlu peningkatan, pilih juga Tujuan Pembelajaran yang mana saja sudah dicapai dengan sangat optimal (minimal 1)"],
    [" > Tidak mesti semua Tujuan Pembelajaran yarus dipilih, minimal pilih satu yang paling optimal dan satu yang paling minimal"],
    [" > Pahami Konsep Pembelajaran dan Asesmen sebagaimana telah dimuat pada Buku Panduan PPA agar tidak keliru dalam memahami format nilai rapor ini."],
  );

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [
    { wch: 4 }, { wch: 38 }, { wch: 38 }, { wch: 4 }, { wch: 12 }, { wch: 34 }, { wch: 16 },
    ...TP_SENI_RUPA.map(() => ({ wch: 10 })),
    { wch: 4 }, { wch: 4 }, { wch: 8 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `IX ${rombel.slice(1)}`);
  XLSX.writeFile(wb, `f_nilai IX ${rombel.slice(1)} Seni Rupa.xlsx`);
}