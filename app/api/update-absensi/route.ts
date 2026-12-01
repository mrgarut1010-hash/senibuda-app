import { NextResponse } from "next/server";
import { bacaRange, tulisCell, tambahBaris, catatLog } from "@/lib/google-sheets";
import { cekPin } from "@/lib/auth-pin";
import { getSheetNames } from "@/lib/sheet-names";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const STATUS_VALID = ["Hadir", "Sakit", "Izin", "Alpha"];
const norm = (v: unknown): string => String(v ?? "").trim().toUpperCase();

function iso(d: unknown): string {
  const s = String(d ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (m) {
    const a = Number(m[1]); const b = Number(m[2]);
    let y = Number(m[3]); if (y < 100) y += 2000;
    const mo = a > 12 ? b : a; const da = a > 12 ? a : b;
    return `${y}-${String(mo).padStart(2, "0")}-${String(da).padStart(2, "0")}`;
  }
  return s;
}

export async function POST(req: Request) {
  try {
    const tolak = await cekPin(req);
    if (tolak) return tolak;

    const url = new URL(req.url);
    const semester = (url.searchParams.get("semester") as "ganjil" | "genap") || "ganjil";
    const sheets = getSheetNames(semester);

    const body: unknown = await req.json();
    const b = (body ?? {}) as { tanggal?: unknown; kelas?: unknown; nama?: unknown; status?: unknown; lp?: unknown };
    const tanggal = iso(b.tanggal);
    const kelas = String(b.kelas ?? "").trim().toUpperCase();
    const nama = String(b.nama ?? "").trim();
    const status = String(b.status ?? "").trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || !kelas || !nama || !STATUS_VALID.includes(status)) {
      return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
    }

    const rows = await bacaRange(sheets.absensi, "A:I");
    const idx = rows.findIndex(
      (r, i) => i > 0 && iso(r[1]) === tanggal && norm(r[2]) === kelas && norm(r[5]) === nama
    );

    const nilaiLamaRaw = idx >= 0 ? rows[idx][7] : null;
    const nilaiLama = nilaiLamaRaw === null || nilaiLamaRaw === undefined ? "Belum Ada" : String(nilaiLamaRaw);

    if (idx >= 0) {
      await tulisCell(sheets.absensi, `H${idx + 1}`, status);
    } else {
      const ref = rows.find((r, i) => i > 0 && norm(r[2]) === kelas && norm(r[5]) === nama);
      const no = ref ? String(ref[4] ?? "") : "";
      const lp = String(b.lp ?? (ref ? String(ref[6] ?? "") : ""));
      await tambahBaris(sheets.absensi, [new Date().toLocaleString("id-ID"), tanggal, kelas, semester === "ganjil" ? "Ganjil" : "Genap", no, nama, lp, status, ""]);
    }

    await catatLog("Guru (PIN)", "Ubah Absensi", nama, kelas, `Status (${tanggal})`, nilaiLama, status);

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menyimpan" }, { status: 500 });
  }
}
