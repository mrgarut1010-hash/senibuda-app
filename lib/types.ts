export type Gender = "L" | "P";
export type Predikat = "A" | "B" | "C" | "D";
export type TpMark = "T" | "R";
export type SumberNilai = "FORMULA" | "MANUAL";

export interface TahunAjaran { id: string; label: string; mulai: string; selesai: string; aktif: boolean; }
export interface Rombel    { id: string; tahunId: string; nama: string; }

export interface Siswa {
  id: string; tahunId: string; rombelId: string;
  nis: string; nisn: string; nama: string; lp: Gender;
  urut: number; status: "aktif" | "pindah" | "keluar";
}

export interface NilaiSiswa {
    siswaId: string;
    formatif: (number | null)[];
    sumatif:  (number | null)[];
    sas:  number | null;
    sts:  number | null;
    presensi?: { hadir: number; ptm: number };
    override?: { nilai: number; alasan: string; pada?: string } | null; // <--- TAMBAHKAN TANDA TANYA (?)
    tpMarks?: TpMark[] | null;
  }

export interface Konfigurasi {
  kktp: number;
  batasPredikat: { A: number; B: number; C: number };
  konversi: { min: number; max: number };
  ambangDuaR: number;
  pembulatan: "round" | "floor" | "ceil";
}

export interface TujuanPembelajaran { kode: string; deskripsi: string; }