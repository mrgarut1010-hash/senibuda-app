import { describe, expect, it } from "vitest";
import { nrAsli, nrKonversi, nilaiRapor, predikat, hpaDafonil, validasiTp } from "./nilai";
import { KONFIGURASI_DEFAULT as CFG } from "../../data/seed";
import type { NilaiSiswa } from "../types";

const N = (sumatif: (number | null)[], sas: number | null, sts: number | null = null, hadir = 8): NilaiSiswa => ({
  siswaId: "x",
  formatif: [],
  sumatif,
  sas,
  sts,
  presensi: { hadir, ptm: 8 },
  override: null,
});

describe("Pipeline Nilai (Verifikasi Data Riil Bapak)", () => {
  it("ABRHAMS: HPA harus 90 (Predikat B)", () => {
    expect(hpaDafonil(N([90, 85], 84, 84))).toBe(90);
    expect(predikat(90)).toBe("B");
  });

  it("ALIF RADITYA: HPA harus 41 (Predikat D)", () => {
    expect(hpaDafonil(N([0, 0], 76, 76, 7))).toBe(41);
    expect(predikat(41)).toBe("D");
  });

  it("Konversi linear harus match file f_nilai", () => {
    const stat = { min: 10 / 3, max: 10 / 3 + 93 };
    expect(nrKonversi(116 / 3, stat, CFG)).toBeCloseTo(82.8387096774, 6);
    expect(nrKonversi(158 / 3, stat, CFG)).toBeCloseTo(85.5483870968, 6);
  });

  it("Override manual (nilai 78) menang atas rumus", () => {
    const n: NilaiSiswa = {
      ...N([0, 0], 64),
      override: { nilai: 78, alasan: "kebijakan guru", pada: "2025-12-01" },
    };
    expect(nilaiRapor(n, 76.4)).toEqual({ nilai: 78, sumber: "MANUAL" });
  });

  it("Validasi TP T/R (aturan e-Rapor)", () => {
    expect(validasiTp(["T", "T", "T", "R"], 82).valid).toBe(true);
    expect(validasiTp(["T", "T", "T", "T"], 82).valid).toBe(false);
  });
});