import { NextResponse } from "next/server";
import { bacaRange } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function txt(c: unknown): string {
  if (!c || typeof c !== "object") return String(c ?? "").trim();
  const o = c as { f?: unknown; v?: unknown };
  return String(o.f ?? o.v ?? "").trim();
}

const NAMES = ["ADMINISTRASI", "Administrasi", "JURNAL", "Jurnal"];

export async function GET() {
  for (const n of NAMES) {
    try {
      const rows = await bacaRange(n, "A:E");
      if (!rows || rows.length <= 1) continue;
      const headers = (rows[0] || []).map((c) => txt(c)).filter((h) => h !== "");
      const data = rows.slice(1)
        .filter((r: unknown[]) => r && r.some((cell: unknown) => txt(cell) !== ""))
        .map((r: unknown[]) => {
          const obj: Record<string, string> = {};
          headers.forEach((h, i) => { obj[h] = txt(r[i]); });
          return obj;
        });
      return NextResponse.json({ ok: true, sheet: n, headers, data });
    } catch { /* coba sheet berikutnya */ }
  }
  return NextResponse.json({ ok: true, sheet: null, headers: [], data: [], warning: "Sheet ADMINISTRASI belum ada di Google Sheet." });
}
