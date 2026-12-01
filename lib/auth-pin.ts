// lib/auth-pin.ts
// Pintu PIN untuk SEMUA operasi tulis ke Google Sheet.
// PIN dibaca dari env WRITE_PIN (Vercel) / .env.local (dev).
// Jika env kosong -> proteksi nonaktif (mode dev tanpa PIN).

export const PIN_HEADER = "x-write-pin";

export function pinAktif(): boolean {
  return Boolean(process.env.WRITE_PIN && String(process.env.WRITE_PIN).trim());
}

export function pinBenar(pin: unknown): boolean {
  const expected = process.env.WRITE_PIN;
  if (!expected || !String(expected).trim()) return true; // dev: izinkan
  return String(pin ?? "").trim() === String(expected).trim();
}

/**
 * Kembalikan Response 401 jika PIN tidak valid, atau null jika lolos.
 * Panggil di awal setiap POST route tulis.
 */
export async function cekPin(req: Request): Promise<Response | null> {
  if (!pinAktif()) return null;
  const dariHeader = req.headers.get(PIN_HEADER);
  if (pinBenar(dariHeader)) return null;
  return new Response(
    JSON.stringify({ error: "PIN salah / tidak dikirim. Akses tulis ditolak." }),
    { status: 401, headers: { "Content-Type": "application/json" } }
  );
}