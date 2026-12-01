import { NextResponse } from "next/server";
import { tambahBaris } from "@/lib/google-sheets";

export async function POST(req: Request) {
  try {
    const { tanggal, kelas, materi, kegiatan, refleksi } = await req.json();
    if (!tanggal || !kelas) return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
    // Sesuaikan urutan kolom dengan sheet JURNAL Bapak
    await tambahBaris("JURNAL", [new Date().toISOString(), tanggal, kelas, materi ?? "", kegiatan ?? "", refleksi ?? ""]);
    return NextResponse.json({ ok: true, appended: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}