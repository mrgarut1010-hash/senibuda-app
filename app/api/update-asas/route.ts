import { NextResponse } from "next/server";
import { bacaRange, bacaFormula, tulisCell, tambahBaris, catatLog } from "@/lib/google-sheets";
import { cekPin } from "@/lib/auth-pin";
import { getSheetNames } from "@/lib/sheet-names";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const norm = (v: unknown): string => String(v ?? "").trim().toUpperCase();

export async function POST(req: Request) {
  try {
    const tolak = await cekPin(req);
    if (tolak) return tolak;

    const url = new URL(req.url);
    const semester = (url.searchParams.get("semester") as "ganjil" | "genap") || "ganjil";
    const sheets = getSheetNames(semester);

    const body: unknown = await req.json();
    const b = (body ?? {}) as { nama?: unknown; kelas?: unknown; skor?: unknown };
    const nama = String(b.nama ?? "").trim();
    const kelas = String(b.kelas ?? "").trim().toUpperCase();
    const angka = Number(b.skor);

    if (!nama || !Number.isFinite(angka)) {
      return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
    }
    const skor = Math.max(0, Math.min(100, Math.round(angka)));

    const rowsAsas = await bacaRange(sheets.asas, "A:D");
    const iAsas = rowsAsas.findIndex((r, i) => i > 0 && norm(r[1]) === nama.toUpperCase());
    const nilaiLamaAsasRaw = iAsas >= 0 ? rowsAsas[iAsas][2] : null;
    const nilaiLamaAsas = nilaiLamaAsasRaw === null || nilaiLamaAsasRaw === undefined ? "Belum Ada" : String(nilaiLamaAsasRaw);
    
    if (iAsas >= 0) {
      await tulisCell(sheets.asas, `C${iAsas + 1}`, skor);
    } else {
      await tambahBaris(sheets.asas, [new Date().toLocaleString("id-ID"), nama, skor, kelas]);
    }

    const rowsG = await bacaFormula(sheets.gabungan, "A:G");
    const iG = rowsG.findIndex((r, i) => {
      if (i === 0) return false;
      return norm(r[0]) === nama.toUpperCase() && (kelas === "" || norm(r[2]) === kelas);
    });
    
    let nilaiLamaG = "Belum Ada";
    if (iG >= 0) {
      const raw = rowsG[iG][6];
      if (raw !== null && raw !== undefined) {
        const str = String(raw);
        if (!str.startsWith("=")) {
          await tulisCell(sheets.gabungan, `G${iG + 1}`, skor);
          nilaiLamaG = str;
        }
      }
    }

    await catatLog("Guru (PIN)", "Ubah ASAS Praktik", nama, kelas, `ASAS Praktik (${semester})`, nilaiLamaAsas, String(skor));

    return NextResponse.json({ ok: true, skor });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menyimpan" }, { status: 500 });
  }
}
