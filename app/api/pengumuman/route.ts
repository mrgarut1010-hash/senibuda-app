import { NextResponse } from "next/server";
import { bacaRange } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const rows = await bacaRange("PENGUMUMAN", "A:D");
    if (!rows || rows.length <= 1) {
      return NextResponse.json({ ok: true, data: [] });
    }
    const data = rows.slice(1)
      .filter((r) => r && r.some((c) => String(c ?? "").trim() !== ""))
      .map((r) => ({
        tanggal: String(r[0] ?? ""),
        judul: String(r[1] ?? ""),
        isi: String(r[2] ?? ""),
        prioritas: (String(r[3] ?? "normal").trim().toLowerCase()) || "normal",
      }));
    return NextResponse.json({ ok: true, data });
  } catch {
    return NextResponse.json({ ok: true, data: [] });
  }
}
