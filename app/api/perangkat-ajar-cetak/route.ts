import { NextResponse } from "next/server";
import { bacaRange } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TAB_MAP: Record<string, { nama: string; kolom: string; headers: string[] }> = {
  cp: { nama: "CP_FaseD", kolom: "A:C", headers: ["Fase", "Elemen", "Capaian Pembelajaran"] },
  atp: { nama: "ATP_Kelas9", kolom: "A:E", headers: ["Unit", "Bab", "Tujuan Pembelajaran", "Alokasi Waktu (JP)", "Profil Pelajar Pancasila"] },
  kktp: { nama: "KKTP", kolom: "A:E", headers: ["Kriteria", "Perlu Bimbingan (1)", "Cukup (2)", "Baik (3)", "Sangat Baik (4)"] },
  prota: { nama: "Prota_Kelas9", kolom: "A:D", headers: ["Semester", "Unit/Bab", "Alokasi Waktu (JP)", "Keterangan"] },
  promes_ganjil: { nama: "Promes_Ganjil", kolom: "A:G", headers: ["Minggu Ke", "Bulan", "Unit/Bab", "Materi", "Alokasi Waktu (JP)", "Kegiatan Pembelajaran", "Keterangan"] },
  promes_genap: { nama: "Promes_Genap", kolom: "A:G", headers: ["Minggu Ke", "Bulan", "Unit/Bab", "Materi", "Alokasi Waktu (JP)", "Kegiatan Pembelajaran", "Keterangan"] },
};

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const tab = (url.searchParams.get("tab") || "cp").toLowerCase();
    const config = TAB_MAP[tab];

    if (!config) {
      return NextResponse.json(
        { error: `Tab tidak valid. Pilihan: ${Object.keys(TAB_MAP).join(", ")}` },
        { status: 400 }
      );
    }

    const rows = await bacaRange(config.nama, config.kolom);

    if (!rows || rows.length <= 1) {
      return NextResponse.json({ ok: true, tab, headers: config.headers, data: [] });
    }

    const data = rows.slice(1)
      .filter((r: unknown[]) => r.some((cell: unknown) => String(cell ?? "").trim() !== ""))
      .map((r: unknown[]) => {
        const obj: Record<string, string> = {};
        config.headers.forEach((h, i) => {
          obj[h] = String(r[i] ?? "");
        });
        return obj;
      });

    return NextResponse.json({ ok: true, tab, headers: config.headers, data });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal membaca data perangkat ajar" },
      { status: 500 }
    );
  }
}
