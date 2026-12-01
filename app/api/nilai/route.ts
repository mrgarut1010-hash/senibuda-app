import { NextResponse } from "next/server";
import { bacaRange, tulisCell, catatLog } from "@/lib/google-sheets";
import { cekPin } from "@/lib/auth-pin";
import { getSheetNames } from "@/lib/sheet-names";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const KOLOM: Record<string, string> = { sumatif1: "D", sumatif2: "E", asts: "F" };
const IDX_KOLOM: Record<string, number> = { sumatif1: 3, sumatif2: 4, asts: 5 };
const LABEL: Record<string, string> = { sumatif1: "Sumatif 1", sumatif2: "Sumatif 2", asts: "ASTS" };
const norm = (v: unknown): string => String(v ?? "").trim().toUpperCase();

// --- GET: Untuk membaca data nilai ---
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const semester = (url.searchParams.get("semester") as "ganjil" | "genap") || "ganjil";
    const sheets = getSheetNames(semester);

    const rows = await bacaRange(sheets.gabungan, "A:G");
    
    if (!rows || rows.length === 0) {
      return NextResponse.json({ table: { cols: [], rows: [] } });
    }

    const cols = rows[0].map((h: unknown, i: number) => ({
      id: `c${i}`,
      label: String(h ?? ""),
      type: "string"
    }));

    const formattedRows = rows.slice(1).map((row: unknown[]) => ({
      c: row.map((cell: unknown) => ({ v: cell }))
    }));

    return NextResponse.json({ table: { cols, rows: formattedRows } });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal membaca data nilai" },
      { status: 500 }
    );
  }
}

// --- POST: Untuk mengupdate nilai ---
export async function POST(req: Request) {
  try {
    const tolak = await cekPin(req);
    if (tolak) return tolak;

    const url = new URL(req.url);
    const semester = (url.searchParams.get("semester") as "ganjil" | "genap") || "ganjil";
    const sheets = getSheetNames(semester);

    const body: unknown = await req.json();
    const b = (body ?? {}) as { nama?: unknown; kelas?: unknown; field?: unknown; nilai?: unknown };
    const nama = String(b.nama ?? "").trim();
    const kelas = String(b.kelas ?? "").trim().toUpperCase();
    const field = String(b.field ?? "");
    const nilai = b.nilai === null || b.nilai === "" ? null : Number(b.nilai);

    if (!nama || !kelas || !KOLOM[field]) {
      return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
    }

    const rows = await bacaRange(sheets.gabungan, "A:G");
    const idx = rows.findIndex(
      (r, i) => i > 0 && norm(r[0]) === nama.toUpperCase() && norm(r[2]) === kelas
    );
    
    if (idx < 0) {
      return NextResponse.json({ error: `Siswa ${nama} (${kelas}) tidak ditemukan` }, { status: 404 });
    }

    const nilaiLamaRaw = rows[idx][IDX_KOLOM[field]];
    const nilaiLama = nilaiLamaRaw === null || nilaiLamaRaw === undefined ? "Kosong" : String(nilaiLamaRaw);
    
    const sel = `${KOLOM[field]}${idx + 1}`;
    await tulisCell(sheets.gabungan, sel, nilai === null ? "" : nilai);
    
    await catatLog("Guru (PIN)", "Ubah Nilai", nama, kelas, `${LABEL[field]} (${semester})`, nilaiLama, nilai === null ? "Kosong" : String(nilai));

    return NextResponse.json({ ok: true, sel, semester });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menyimpan" }, { status: 500 });
  }
}
