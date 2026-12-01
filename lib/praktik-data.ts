// lib/praktik-data.ts

export const KELAS = ["9A", "9B", "9C", "9D", "9E", "9F", "9G", "9H", "9I", "9J"];
export const BATAS_ASAS = "2026-11-30";

export type TugasKey = "solo" | "duet" | "aransemen";

export interface Kiriman {
  tanggal: string;
  tugas: TugasKey;
  link: string;
  drive: string;
  nilaiSheet: number;
  kelompok?: string;
}

export interface Tugas {
  label: string;
  singkat: string;
  durasi: string;
  kriteria: string[];
}

export const TUGAS: Record<TugasKey, Tugas> = {
  solo: {
    label: "Bernyanyi Solo",
    singkat: "Solo",
    durasi: "2–4 menit",
    kriteria: [
      "Penguasaan lirik dan nada",
      "Teknik pernapasan dan artikulasi",
      "Ekspresi dan interpretasi lagu",
      "Kualitas audio dan video",
    ],
  },
  duet: {
    label: "Bernyanyi Duet/Trio",
    singkat: "Duet/Trio",
    durasi: "3–5 menit",
    kriteria: [
      "Keseimbangan suara antar anggota",
      "Harmoni dan kekompakan",
      "Pembagian peran vokal",
      "Kualitas audio dan video",
    ],
  },
  aransemen: {
    label: "Aransemen Vokal",
    singkat: "Aransemen",
    durasi: "3–5 menit",
    kriteria: [
      "Kreativitas aransemen",
      "Kompleksitas harmoni",
      "Koordinasi kelompok",
      "Kualitas audio dan video",
    ],
  },
};

export const ASPEK = [
  {
    key: "teknik",
    nama: "Teknik Vokal",
    desc: [
      "Belum menunjukkan teknik dasar",
      "Teknik dasar ada tapi belum konsisten",
      "Teknik baik dengan sedikit kekurangan",
      "Teknik sangat baik dan konsisten",
    ],
  },
  {
    key: "intonasi",
    nama: "Intonasi & Nada",
    desc: [
      "Nada sering fals",
      "Nada kadang fals",
      "Nada cukup tepat",
      "Nada sangat tepat dan stabil",
    ],
  },
  {
    key: "ekspresi",
    nama: "Ekspresi & Penampilan",
    desc: [
      "Kurang ekspresi",
      "Ekspresi terbatas",
      "Ekspresi cukup baik",
      "Ekspresi sangat baik dan menyentuh",
    ],
  },
  {
    key: "kualitas",
    nama: "Kualitas Audio/Video",
    desc: [
      "Kualitas sangat rendah",
      "Kualitas rendah",
      "Kualitas cukup baik",
      "Kualitas sangat baik",
    ],
  },
];

export const LEVEL_LABEL = ["Kurang", "Cukup", "Baik", "Sangat Baik"];
export const LEVEL_NILAI = [60,  76, 85, 95];

// ✅ VERSI SYNC: Data kosong (tidak ada fetch). 
// Data ASAS live tetap terbaca di Dashboard via nilai-service.ts.
export const KIRIMAN: Record<string, Kiriman> = {};

// ✅ VERSI SYNC: Mengembalikan array kosong (sync, bukan Promise)
export function roster(kelas: string): string[] {
  return [];
}

export function bobot(teknikPersen: number): number[] {
  const teknik = teknikPersen;
  const intonasi = teknik;
  const ekspresi = 50 - teknik;
  const kualitas = 50 - teknik;
  return [teknik, intonasi, ekspresi, kualitas];
}

export function hitungSkor(level: number[], teknikPersen: number): number {
  const w = bobot(teknikPersen);
  let total = 0;
  for (let i = 0; i < 4; i++) {
    if (level[i] > 0) total += LEVEL_NILAI[level[i] - 1] * (w[i] / 100);
  }
  return Math.round(total);
}
