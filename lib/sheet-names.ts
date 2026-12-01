// lib/sheet-names.ts
// Pengaturan nama sheet berdasarkan semester aktif

export type Semester = "ganjil" | "genap";

export function getSheetNames(semester: Semester = "ganjil") {
  if (semester === "genap") {
    return {
      gabungan: "Gabungan_Genap",
      asas: "ASAS praktik Genap",
      absensi: "ABSENSI", // Absensi biasanya tetap satu sheet
    };
  }
  // Default: Ganjil
  return {
    gabungan: "Gabungan_Ganjil",
    asas: "ASAS praktik",
    absensi: "ABSENSI",
  };
}