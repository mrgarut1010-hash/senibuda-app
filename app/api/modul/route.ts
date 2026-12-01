import { NextResponse } from "next/server";
import { bacaRange } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TAB_MAP: Record<string, { nama: string; kolom: string; headers: string[] }> = {
  komponen: { nama: "Modul_Komponen", kolom: "A:B", headers: ["Komponen", "Deskripsi"] },
  deep_learning: { nama: "Modul_DeepLearning", kolom: "A:E", headers: ["Pertemuan", "Fase Deep Learning", "Durasi", "Aktivitas Pembelajaran", "Metode/Strategi"] },
  asesmen: { nama: "Modul_Asesmen", kolom: "A:D", headers: ["Jenis Asesmen", "Instrumen", "Kriteria Penilaian", "Bobot"] },
  glosarium: { nama: "Modul_Glosarium", kolom: "A:C", headers: ["Istilah", "Definisi", "Kategori"] },
  lampiran: { nama: "Modul_Lampiran", kolom: "A:C", headers: ["Komponen Lampiran", "Format Digital", "Fitur Aplikasi yang Direkomendasikan"] },
};

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const tab = (url.searchParams.get("tab") || "komponen").toLowerCase();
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
      { error: e instanceof Error ? e.message : "Gagal membaca data modul" },
      { status: 500 }
    );
  }
}
