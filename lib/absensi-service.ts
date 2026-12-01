// lib/absensi-service.ts
export interface RekapAbsensi {
  nama: string;
  lp: "L" | "P";
  kelas: string;
  hadir: number;
  sakit: number;
  izin: number;
  alpha: number;
  total: number;
  persenHadir: number;
}

function teks(cell: any): string {
  if (!cell) return "";
  return String(cell.f ?? cell.v ?? "").trim();
}

function tanggalKeString(cell: any): string {
  if (!cell) return "";
  const val = cell.v ?? cell.f ?? "";
  if (typeof val === "string" && val.startsWith("Date(")) {
    const match = val.match(/Date\((\d+),(\d+),(\d+)/);
    if (match) {
      const year = parseInt(match[1]);
      const month = parseInt(match[2]) + 1;
      const day = parseInt(match[3]);
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }
  return String(val).slice(0, 10);
}

export async function ambilDataAbsensi(): Promise<RekapAbsensi[]> {
  try {
    const url = "/api/absensi"; // Menggunakan proxy
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (json.error) throw new Error(json.error);
    if (json.status === "error") throw new Error(json.errors?.[0]?.message ?? "Sheet error");

    const cols: any[] = json.table?.cols ?? [];
    const rows: any[] = json.table?.rows ?? [];

    const idx = { tanggal: 1, kelas: 2, nama: 5, lp: 6, status: 7 };
    cols.forEach((c, i) => {
      const h = String(c.label ?? "").toLowerCase().trim();
      if (h === "tanggal") idx.tanggal = i;
      else if (h.includes("kelas")) idx.kelas = i;
      else if (h === "nama" || h.includes("nama")) idx.nama = i;
      else if (h === "l/p" || h === "lp") idx.lp = i;
      else if (h.includes("status")) idx.status = i;
    });

    const peta = new Map<string, RekapAbsensi>();
    const seen = new Set<string>();

    for (const row of rows) {
      const c = row.c ?? [];
      const tanggal = tanggalKeString(c[idx.tanggal]);
      const kelasRaw = teks(c[idx.kelas]);
      const namaRaw = teks(c[idx.nama]);
      const lpRaw = teks(c[idx.lp]);
      const statusRaw = teks(c[idx.status]);

      const nama = namaRaw.trim();
      const kelas = kelasRaw.trim().toUpperCase();
      if (!nama || !/^9[A-J]$/.test(kelas)) continue;
      if (nama.toLowerCase() === "nama") continue;

      const kunciBaris = `${tanggal}|${kelas}|${nama.toUpperCase()}`;
      if (seen.has(kunciBaris)) continue;
      seen.add(kunciBaris);

      const kunci = `${kelas}::${nama.toUpperCase()}`;
      let r = peta.get(kunci);
      if (!r) {
        r = { nama, lp: lpRaw.trim().toUpperCase() === "P" ? "P" : "L", kelas, hadir: 0, sakit: 0, izin: 0, alpha: 0, total: 0, persenHadir: 0 };
        peta.set(kunci, r);
      }
      r.total++;
      const st = statusRaw.toLowerCase();
      if (st.includes("sakit")) r.sakit++;
      else if (st.includes("izin")) r.izin++;
      else if (st.includes("alpha")) r.alpha++;
      else r.hadir++;
    }

    return [...peta.values()]
      .map((r) => ({ ...r, persenHadir: r.total > 0 ? Math.round((r.hadir / r.total) * 100) : 0 }))
      .sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama));
  } catch (e: any) {
    console.error(`❌ Error absensi: ${e.message}`);
    throw e;
  }
}

export function rekapPerKelas(data: RekapAbsensi[], kelas: string): RekapAbsensi[] {
  return data.filter((d) => d.kelas === kelas);
}

export function daftarKelasDariAbsensi(data: RekapAbsensi[]): string[] {
  const unik = [...new Set(data.map((d) => d.kelas))];
  return unik.length > 0 ? unik.sort() : ["9A","9B","9C","9D","9E","9F","9G","9H","9I","9J"];
}