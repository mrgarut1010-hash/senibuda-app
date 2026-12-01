import type { Konfigurasi, TujuanPembelajaran } from "@/lib/types";

export const KONFIGURASI_DEFAULT: Konfigurasi = {
  kktp: 76,
  batasPredikat: { A: 91, B: 85, C: 76 },
  konversi: { min: 76, max: 94 },
  ambangDuaR: 79,
  pembulatan: "round",
};

export const TP_SENI_RUPA: TujuanPembelajaran[] = [
  { kode: "TP.9111", deskripsi: "Menggambar perspektif dengan pencahayaan dan memberikan bayangan" },
  { kode: "TP.9112", deskripsi: "Memahami prinsip desain dalam poster" },
  { kode: "TP.9113", deskripsi: "Memilih dan menjelaskan bahan dan media untuk menggambar" },
  { kode: "TP.9114", deskripsi: "Membuat karya desain poster sebagai penunjang sebuah pameran" },
];

export const ROSTER_9A_SAMPLE = [
  { nis: "242508336", nisn: "0102832699", nama: "ABRHAMS ARCHA ADDIN", lp: "L" as const, s1: 90, s2: 85, sts: 84, hadir: 8 },
  { nis: "232407001", nisn: "0116796222", nama: "ADARA BELVA PUTRI IBRAHIM", lp: "P" as const, s1: 95, s2: 85, sts: 72, hadir: 8 },
  { nis: "232407269", nisn: "0119155106", nama: "ALIF RADITYA", lp: "L" as const, s1: 0, s2: 0, sts: 76, hadir: 7 },
  { nis: "232407108", nisn: "0116713304", nama: "FANY AURA", lp: "P" as const, s1: 100, s2: 97, sts: 84, hadir: 8 },
  { nis: "232407314", nisn: "3114447372", nama: "HANA KHAIRUNNISA AZ ZAHRA", lp: "P" as const, s1: 95, s2: 97, sts: 96, hadir: 8 },
];
