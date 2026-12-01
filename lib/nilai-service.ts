// lib/nilai-service.ts

export interface NilaiSiswa {
  nama: string;
  jenisKelamin: "L" | "P";
  kelas: string;
  sumatif1: number | null;
  sumatif2: number | null;
  asts: number | null;
  asasPraktik: number | null;
}

export interface SetoranAsas {
  timestamp: string;
  nama: string;
  namaAsli: string;
  kelas: string;
  kelasAsli: string;
  link: string;
  tugas: string;
}

export interface LaporanSelisih {
  totalSetoran: number;
  diRoster: number;
  tidakCocok: SetoranAsas[];
  duplikat: { nama: string; kelas: string; jumlah: number }[];
  belumKirim: { nama: string; kelas: string }[];
}

function teks(cell: any): string {
  if (!cell) return "";
  const v = cell.f ?? cell.v ?? "";
  return String(v).trim();
}

function angka(cell: any): number | null {
  if (!cell) return null;
  if (typeof cell.v === "number") return cell.v;
  const s = teks(cell).replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function cekAsasPraktik(cell: any): number | null {
  if (!cell) return null;
  const val = cell.v ?? cell.f ?? "";
  const strVal = String(val).trim();
  if (!strVal || strVal === "0" || strVal === "-") return null;
  const num = Number(strVal.replace(",", "."));
  if (!Number.isNaN(num) && num > 0) return num;
  if (strVal.length > 10) return 1;
  return null;
}

export async function ambilSemuaNilai(): Promise<NilaiSiswa[]> {
  console.log("🔄 Mengambil data nilai via API proxy...");
  const url = "/api/nilai"; // Menggunakan proxy agar tidak diblokir Vercel

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (json.error) throw new Error(json.error);
    if (json.status === "error") throw new Error(json.errors?.[0]?.message ?? "Sheet error");

    const cols: any[] = json.table?.cols ?? [];
    const rows: any[] = json.table?.rows ?? [];

    const idx = { nama: 0, lp: 1, kelas: 2, s1: 3, s2: 4, asts: 5, asas: 6 };
    cols.forEach((c, i) => {
      const h = String(c.label ?? "").toLowerCase().trim();
      if (h.includes("nama")) idx.nama = i;
      else if (h === "l/p" || h === "lp") idx.lp = i;
      else if (h.includes("kelas")) idx.kelas = i;
      else if (h.includes("sumatif") && h.includes("1")) idx.s1 = i;
      else if (h.includes("sumatif") && h.includes("2")) idx.s2 = i;
      else if (h.includes("asts")) idx.asts = i;
      else if (h.includes("asas")) idx.asas = i;
    });

    const peta = new Map<string, NilaiSiswa>();
    for (const row of rows) {
      const c = row.c ?? [];
      const nama = teks(c[idx.nama]);
      const kelas = teks(c[idx.kelas]).toUpperCase();
      if (!nama || nama.toUpperCase() === "NAMA SISWA" || !kelas || !/^9[A-J]$/.test(kelas)) continue;

      const kunci = `${kelas}::${nama.toUpperCase()}`;
      const baru: NilaiSiswa = {
        nama,
        jenisKelamin: teks(c[idx.lp]).toUpperCase() === "P" ? "P" : "L",
        kelas,
        sumatif1: angka(c[idx.s1]),
        sumatif2: angka(c[idx.s2]),
        asts: angka(c[idx.asts]),
        asasPraktik: cekAsasPraktik(c[idx.asas]),
      };

      const lama = peta.get(kunci);
      if (lama) {
        peta.set(kunci, {
          ...lama, ...baru,
          sumatif1: lama.sumatif1 ?? baru.sumatif1,
          sumatif2: lama.sumatif2 ?? baru.sumatif2,
          asts: lama.asts ?? baru.asts,
          asasPraktik: lama.asasPraktik ?? baru.asasPraktik,
        });
      } else {
        peta.set(kunci, baru);
      }
    }

    const hasil = [...peta.values()].sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama));
    console.log(`✅ BERHASIL: ${hasil.length} siswa terload.`);
    return hasil;
  } catch (error: any) {
    console.error("❌ Gagal mengambil data live:", error.message);
    throw error;
  }
}

export function daftarKelas(data: NilaiSiswa[]): string[] {
  return [...new Set(data.map((d) => d.kelas))].sort();
}

export function siswaPerKelas(data: NilaiSiswa[], kelas: string): NilaiSiswa[] {
  return data.filter((d) => d.kelas === kelas);
}

export function progresASAS(data: NilaiSiswa[]): Record<string, { terkirim: number; total: number }> {
  const out: Record<string, { terkirim: number; total: number }> = {};
  for (const s of data) {
    out[s.kelas] = out[s.kelas] || { terkirim: 0, total: 0 };
    out[s.kelas].total++;
    if (s.asasPraktik !== null) out[s.kelas].terkirim++;
  }
  return out;
}

// ==================== DETEKTOR SELISIH ASAS ====================
export async function ambilDataAsasPraktik(): Promise<SetoranAsas[]> {
  try {
    const res = await fetch("/api/asas", { cache: "no-store" });
    if (!res.ok) return [];
    const json = await res.json();
    if (json.error || json.status === "error") return [];

    const cols: any[] = json.table?.cols ?? [];
    const rows: any[] = json.table?.rows ?? [];

    let idxNama = 1;
    let idxKelas = 3;
    cols.forEach((c, i) => {
      const h = String(c.label ?? "").toLowerCase().trim();
      if (h === "nama" || h.includes("nama lengkap")) idxNama = i;
      else if (h.includes("pilih kelas") || h === "kelas") idxKelas = i;
    });

    const hasil: SetoranAsas[] = [];
    for (const row of rows) {
      const c = row.c ?? [];
      const timestamp = teks(c[0]);
      const namaAsli = teks(c[idxNama]);
      const kelasAsli = teks(c[idxKelas]);
      if (!namaAsli || !kelasAsli) continue;

      const kelasMatch = kelasAsli.match(/(\d+)\s*([A-Ja-j])/);
      if (!kelasMatch) continue;
      const kelas = `${kelasMatch[1]}${kelasMatch[2].toUpperCase()}`;
      const nama = namaAsli.toUpperCase().replace(/\s+/g, " ").trim();

      let link = "";
      let tugas = "";
      for (const cell of c) {
        const val = teks(cell).toLowerCase();
        if (val.includes("drive.google.com") || val.includes("youtu.be") || val.includes("photos.app.goo.gl")) link = teks(cell);
        if (val.includes("solo") || val.includes("duet") || val.includes("trio") || val.includes("aransemen")) tugas = teks(cell);
      }
      if (!link) continue;
      hasil.push({ timestamp, nama, namaAsli, kelas, kelasAsli, link, tugas });
    }
    console.log(`✅ Detektor: ${hasil.length} setoran ASAS dibaca.`);
    return hasil;
  } catch (e) {
    return [];
  }
}

export function deteksiSelisih(roster: NilaiSiswa[], setoran: SetoranAsas[]): LaporanSelisih {
  const kunciRoster = new Set(roster.map((s) => `${s.kelas}::${s.nama.toUpperCase()}`));
  const tidakCocok: SetoranAsas[] = [];
  const hitungNama = new Map<string, number>();

  for (const s of setoran) {
    const kunci = `${s.kelas}::${s.nama}`;
    if (!kunciRoster.has(kunci)) tidakCocok.push(s);
    hitungNama.set(kunci, (hitungNama.get(kunci) ?? 0) + 1);
  }

  const duplikat = [...hitungNama.entries()]
    .filter(([, n]) => n > 1)
    .map(([k, jumlah]) => {
      const [kelas, nama] = k.split("::");
      return { kelas, nama, jumlah };
    });

  const setoranUnik = new Map<string, boolean>();
  for (const s of setoran) setoranUnik.set(`${s.kelas}::${s.nama}`, true);
  const belumKirim = roster
    .filter((s) => !setoranUnik.has(`${s.kelas}::${s.nama.toUpperCase()}`))
    .map((s) => ({ nama: s.nama, kelas: s.kelas }));

  const diRoster = setoran.filter((s) => kunciRoster.has(`${s.kelas}::${s.nama}`)).length;
  return { totalSetoran: setoran.length, diRoster, tidakCocok, duplikat, belumKirim };
}