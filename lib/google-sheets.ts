import fs from "node:fs";
import path from "node:path";
import { google } from "googleapis";

export const SPREADSHEET_ID = "1vjyYUugMYZUImf0VVTl4GWyZCobqtd8wcLn0XQtIJWc";

type Kredensial = { client_email: string; private_key: string };
type Baris = (string | number | boolean | null | undefined)[];

function normalisasi(key: string): string {
  return key.includes("\\n") ? key.replace(/\\n/g, "\n") : key;
}

function ambilKredensial(): Kredensial {
  const mentah = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (mentah && mentah.trim()) {
    const j = JSON.parse(mentah) as { client_email?: string; private_key?: string };
    if (j.client_email && j.private_key) {
      return { client_email: j.client_email, private_key: normalisasi(j.private_key) };
    }
  }

  const email = process.env.GOOGLE_CLIENT_EMAIL;
  const kunci = process.env.GOOGLE_PRIVATE_KEY;
  if (email && kunci) {
    return { client_email: email, private_key: normalisasi(kunci) };
  }

  const lokasi = path.join(process.cwd(), "credentials", "service-account.json");
  if (fs.existsSync(lokasi)) {
    const j = JSON.parse(fs.readFileSync(lokasi, "utf8")) as { client_email?: string; private_key?: string };
    if (j.client_email && j.private_key) {
      return { client_email: j.client_email, private_key: normalisasi(j.private_key) };
    }
  }

  throw new Error(
    "Kredensial Google tidak ditemukan. Set GOOGLE_SERVICE_ACCOUNT_JSON di Vercel Environment Variables, atau sediakan credentials/service-account.json."
  );
}

let klien: ReturnType<typeof google.sheets> | null = null;

export async function getSheets() {
  if (klien) return klien;
  const k = ambilKredensial();
  const auth = new google.auth.GoogleAuth({
    credentials: { client_email: k.client_email, private_key: k.private_key },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  klien = google.sheets({ version: "v4", auth });
  return klien;
}

export async function bacaRange(sheet: string, range: string): Promise<Baris[]> {
  const s = await getSheets();
  const r = await s.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheet}!${range}`,
    valueRenderOption: "FORMATTED_VALUE",
  });
  return (r.data.values ?? []) as Baris[];
}

export async function bacaFormula(sheet: string, range: string): Promise<Baris[]> {
  const s = await getSheets();
  const r = await s.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheet}!${range}`,
    valueRenderOption: "FORMULA",
  });
  return (r.data.values ?? []) as Baris[];
}

export async function tulisCell(sheet: string, a1: string, nilai: string | number): Promise<void> {
  const s = await getSheets();
  await s.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheet}!${a1}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [[nilai]] },
  });
}

export async function tambahBaris(sheet: string, baris: (string | number)[]): Promise<void> {
  const s = await getSheets();
  await s.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheet}!A1`,
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [baris] },
  });
}

// Fungsi untuk mencatat jejak perubahan ke tab LOG_SINKRON
export async function catatLog(
  pengguna: string,
  aksi: string,
  siswa: string,
  kelas: string,
  kolom: string,
  nilaiLama: string | number | null,
  nilaiBaru: string | number | null
) {
  try {
    const s = await getSheets();
    // Format waktu Indonesia
    const waktu = new Date().toLocaleString("id-ID", { 
      timeZone: "Asia/Jakarta", 
      day: "2-digit", month: "2-digit", year: "numeric", 
      hour: "2-digit", minute: "2-digit", second: "2-digit" 
    });
    
    await s.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "LOG_SINKRON!A1",
      valueInputOption: "USER_ENTERED",
      insertDataOption: "INSERT_ROWS",
      requestBody: {
        values: [[waktu, pengguna, aksi, siswa, kelas, kolom, nilaiLama ?? "-", nilaiBaru ?? "-"]],
      },
    });
  } catch (e) {
    // Jika gagal log (misal tab belum ada), jangan gagalkan proses simpan utama
    console.error("Gagal mencatat log audit:", e);
  }
}
// ====== TAMBAHAN: tulisRange (dibangun di atas tulisCell yang sudah ada) ======
function trColToIdx(col: string): number {
  let n = 0;
  for (let i = 0; i < col.length; i++) n = n * 26 + (col.charCodeAt(i) - 64);
  return n;
}
function trIdxToCol(n: number): string {
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}
export async function tulisRange(
  namaSheet: string,
  range: string,
  values: Array<Array<string | number | null>>
): Promise<void> {
  const m = range.trim().match(/^([A-Za-z]+)(\d+)(?::([A-Za-z]+)(\d+))?$/);
  if (!m) throw new Error("Format range tidak dikenali: " + range);
  const c0 = trColToIdx(m[1].toUpperCase());
  const r0 = Number(m[2]);
  const c1 = m[3] ? trColToIdx(m[3].toUpperCase()) : c0;
  const r1 = m[4] ? Number(m[4]) : r0;
  let ri = 0;
  for (let r = r0; r <= r1; r++) {
    const rowVals = values[ri] || [];
    let ci = 0;
    for (let c = c0; c <= c1; c++) {
      const v = rowVals[ci];
      await tulisCell(namaSheet, trIdxToCol(c) + String(r), (v === null || v === undefined ? "" : v) as never);
      ci++;
    }
    ri++;
  }
}
