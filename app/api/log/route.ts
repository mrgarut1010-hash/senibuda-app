import { NextResponse } from "next/server";
import { bacaRange } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const rows = await bacaRange("LOG_SINKRON", "A:H");
    
    if (!rows || rows.length === 0) {
      return NextResponse.json({ ok: true, data: [], headers: [] });
    }

    const headers: string[] = rows[0].map((h: unknown): string => String(h ?? ""));
    const data = rows.slice(1).map((r: unknown[]) => ({
      waktu: String(r[0] ?? ""),
      pengguna: String(r[1] ?? ""),
      aksi: String(r[2] ?? ""),
      siswa: String(r[3] ?? ""),
      kelas: String(r[4] ?? ""),
      kolom: String(r[5] ?? ""),
      nilaiLama: String(r[6] ?? ""),
      nilaiBaru: String(r[7] ?? ""),
    }));

    return NextResponse.json({ ok: true, headers, data });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal membaca log" },
      { status: 500 }
    );
  }
}
