export type Semester = "Ganjil" | "Genap";

export const KELAS = ["9A", "9B", "9C", "9D", "9E", "9F", "9G", "9H", "9I", "9J"];

export const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export type Blok = {
  hari: number; kelas: string; jamMulai: number; jamAkhir: number; waktu: string; jp: number;
};

export const JADWAL: Blok[] = [
  { hari: 1, kelas: "9H", jamMulai: 1, jamAkhir: 2, waktu: "07.35 - 08.55", jp: 2 },
  { hari: 1, kelas: "9B", jamMulai: 3, jamAkhir: 4, waktu: "08.55 - 10.45", jp: 2 },
  { hari: 1, kelas: "9E", jamMulai: 5, jamAkhir: 6, waktu: "10.45 - 12.55", jp: 2 },
  { hari: 2, kelas: "9A", jamMulai: 3, jamAkhir: 4, waktu: "08.55 - 10.45", jp: 2 },
  { hari: 2, kelas: "9D", jamMulai: 5, jamAkhir: 6, waktu: "10.45 - 12.55", jp: 2 },
  { hari: 3, kelas: "9F", jamMulai: 3, jamAkhir: 4, waktu: "08.55 - 10.45", jp: 2 },
  { hari: 3, kelas: "9I", jamMulai: 5, jamAkhir: 6, waktu: "10.45 - 12.55", jp: 2 },
  { hari: 3, kelas: "9J", jamMulai: 7, jamAkhir: 8, waktu: "12.55 - 14.15", jp: 2 },
  { hari: 4, kelas: "9C", jamMulai: 5, jamAkhir: 6, waktu: "10.45 - 12.55", jp: 2 },
  { hari: 4, kelas: "9G", jamMulai: 7, jamAkhir: 8, waktu: "12.55 - 14.15", jp: 2 },
];

export const HARI_AKTIF = [1, 2, 3, 4];

export type Materi = { kode: string; bab: number; judul: string; tp: string };

export const MATERI: Materi[] = [
  { kode: "9.1.1", bab: 1, judul: "Anatomi Organ Vokal & Kesehatan Suara", tp: "Peserta didik mampu menjelaskan fungsi organ vokal dan menerapkan tindakan preventif menjaga kesehatan suara." },
  { kode: "9.1.2", bab: 1, judul: "Pernapasan Diafragma & Kontrol Napas", tp: "Peserta didik mampu mempraktikkan pernapasan diafragma untuk menopang frase lagu secara stabil." },
  { kode: "9.1.3", bab: 1, judul: "Resonansi, Artikulasi, dan Phrasing", tp: "Peserta didik mampu memperbaiki resonansi dan artikulasi serta menentukan pemenggalan kalimat lagu." },
  { kode: "9.1.4", bab: 1, judul: "Intonasi & Latihan Interval Nada", tp: "Peserta didik mampu menyanyikan interval lebar secara tepat melalui latihan bertahap." },
  { kode: "9.1.5", bab: 1, judul: "Bernyanyi Unisono Lagu Daerah", tp: "Peserta didik mampu membawakan lagu daerah secara unisono dengan ketepatan nada dan lirik." },
  { kode: "9.2.1", bab: 2, judul: "Unsur Musik dalam Analisis Lagu", tp: "Peserta didik mampu mengidentifikasi melodi, ritme, harmoni, dinamika, dan tekstur sebuah lagu." },
  { kode: "9.2.2", bab: 2, judul: "Bentuk & Struktur Lagu", tp: "Peserta didik mampu membedakan bentuk strophic, binary, dan through-composed beserta fungsinya." },
  { kode: "9.2.3", bab: 2, judul: "Umpan Balik Teman Sebaya", tp: "Peserta didik mampu menyusun umpan balik spesifik, teknis, dan berdampak pada makna karya." },
  { kode: "9.2.4", bab: 2, judul: "Hubungan Lirik, Musik, dan Makna", tp: "Peserta didik mampu menganalisis keselarasan atau ironi antara lirik dan elemen musik." },
  { kode: "9.3.1", bab: 3, judul: "Tessitura & Pembagian Suara SATB", tp: "Peserta didik mampu menempatkan peran vokal sesuai wilayah nada nyaman tiap penyanyi." },
  { kode: "9.3.2", bab: 3, judul: "Harmoni Dua Suara & Kanon", tp: "Peserta didik mampu menyanyikan bagian sendiri sambil menjaga harmoni kelompok." },
  { kode: "9.3.3", bab: 3, judul: "Aransemen Lagu Daerah Gaya Modern", tp: "Peserta didik mampu mentransformasi lagu daerah menjadi aransemen baru tanpa kehilangan esensi." },
  { kode: "9.3.4", bab: 3, judul: "Dinamika & Ekspresi Aransemen", tp: "Peserta didik mampu menerapkan crescendo, decrescendo, dan rubato secara interpretatif." },
  { kode: "9.4.1", bab: 4, judul: "Body Percussion & Vocal Percussion", tp: "Peserta didik mampu menciptakan ilusi instrumen perkusi menggunakan tubuh dan mulut." },
  { kode: "9.4.2", bab: 4, judul: "Layering & Looping pada DAW", tp: "Peserta didik mampu menyusun kreasi musik berlapis secara runtut menggunakan aplikasi digital." },
  { kode: "9.4.3", bab: 4, judul: "Soundscape Berbahan Barang Bekas", tp: "Peserta didik mampu merancang pemandangan suara yang selaras dengan tema lingkungan." },
  { kode: "9.4.4", bab: 4, judul: "Jingle Kampanye 30 Detik", tp: "Peserta didik mampu mencipta jingle bermuatan unsur lokal yang komunikatif bagi generasi muda." },
  { kode: "9.5.1", bab: 5, judul: "Persiapan Konser Mini Kelas", tp: "Peserta didik mampu menjalankan peran vokal maupun non-vokal secara inklusif dalam proyek musik." },
  { kode: "9.5.2", bab: 5, judul: "Penampilan, Apresiasi & Refleksi", tp: "Peserta didik mampu tampil, mengapresiasi karya teman, dan merefleksi proses belajarnya." },
];

export const BAB_JUDUL: Record<number, string> = {
  1: "Bab 1 - Bernyanyi & Teknik Vokal",
  2: "Bab 2 - Apresiasi & Umpan Balik Karya Musik",
  3: "Bab 3 - Aransemen Vokal",
  4: "Bab 4 - Kreasi Musik Sederhana",
  5: "Bab 5 - Pertunjukan & Refleksi",
};

export const PRINSIP_DL = [
  { key: "berkesadaran", nama: "Berkesadaran", desc: "Siswa memahami tujuan belajar dan memantau kemajuannya sendiri." },
  { key: "bermakna", nama: "Bermakna", desc: "Materi dikaitkan dengan pengalaman dan konteks kehidupan nyata siswa." },
  { key: "menggembirakan", nama: "Menggembirakan", desc: "Suasana belajar menantang namun menyenangkan dan bebas rasa takut." },
];

export const STATUS_KBM = ["Terlaksana", "Daring", "Remedial", "Libur"] as const;
export type StatusKbm = (typeof STATUS_KBM)[number];

export type Entri = {
  tanggal: string; kelas: string; semester: Semester; jp: number;
  kode: string; judul: string; tp: string;
  kegiatan: string; refleksi: string; dl: string[]; lanjut: string;
  status: StatusKbm; diubah: string | null;
};

export const JURNAL_AWAL: Record<string, Entri> = {
  "2026-10-01|9C": {
    tanggal: "2026-10-01", kelas: "9C", semester: "Ganjil", jp: 2,
    kode: "9.2.3",
    judul: "Bab 2 Umpan Balik Karya Musik",
    tp: "Peserta didik mampu menyusun umpan balik spesifik, teknis, dan berdampak pada makna karya.",
    kegiatan: "Mengerjakan 3 soal Bab 2: (1) kesan dan pesan lagu Tanah Airku; (2) instrumen yang cocok untuk mengiringi lagu tersebut; (3) paduan alat musik yang cocok untuk memainkannya secara instrumentalia.",
    refleksi: "Sebagian siswa masih menjawab pada tataran kesan umum. Perlu contoh umpan balik teknis sebagai model sebelum latihan berikutnya.",
    dl: ["bermakna"],
    lanjut: "Menyediakan contoh umpan balik spesifik dan mengulang latihan pada pertemuan berikutnya.",
    status: "Terlaksana",
    diubah: "2026-09-30T22:51:00.000Z",
  },
};

export const BATAS_SEMESTER: Record<Semester, { mulai: string; akhir: string }> = {
  Ganjil: { mulai: "2026-07-13", akhir: "2026-12-19" },
  Genap: { mulai: "2027-01-04", akhir: "2027-06-19" },
};

export function hariIniISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}

export function tanggalObj(iso: string): Date {
  return new Date(iso + "T00:00:00");
}

export function hariDari(iso: string): number {
  return tanggalObj(iso).getDay();
}

export function tambahHari(iso: string, n: number): string {
  const d = tanggalObj(iso);
  d.setDate(d.getDate() + n);
  const p = (x: number) => String(x).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}

export function fmtTanggal(iso: string): string {
  return tanggalObj(iso).toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}

export function fmtPendek(iso: string): string {
  return tanggalObj(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export function blokPada(iso: string): Blok[] {
  const h = hariDari(iso);
  return JADWAL.filter((b) => b.hari === h);
}

export function blokKelas(k: string): Blok | undefined {
  return JADWAL.find((b) => b.kelas === k);
}

export function seninPekan(iso: string): string {
  const h = hariDari(iso);
  const geser = h === 0 ? -6 : 1 - h;
  return tambahHari(iso, geser);
}

export function daftarTanggal(kelas: string, sem: Semester, sampai: string): string[] {
  const b = blokKelas(kelas);
  if (!b) return [];
  const rentang = BATAS_SEMESTER[sem];
  const out: string[] = [];
  let t = rentang.mulai;
  let guard = 0;
  while (t <= rentang.akhir && t <= sampai && guard < 400) {
    if (hariDari(t) === b.hari) out.push(t);
    t = tambahHari(t, 1);
    guard++;
  }
  return out;
}

export function pertemuanBerikutnya(iso: string): { tanggal: string; blok: Blok[] } | null {
  for (let i = 0; i < 15; i++) {
    const t = tambahHari(iso, i);
    const b = blokPada(t);
    if (b.length > 0) return { tanggal: t, blok: b };
  }
  return null;
}