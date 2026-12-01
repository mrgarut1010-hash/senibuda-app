export type BarisLokal = {
  id: string; rombel: string; nama: string; urut: number;
  sumatif: (number | null)[]; sts: number | null; sas: number | null;
  hadir: number; ptmDeteksi: number; sakit: number; izin: number; alpha: number;
  presensiAda: boolean;
};

type OverlayNilai = Record<string, { sumatif1?: number | null; sumatif2?: number | null; asts?: number | null; asas?: number | null }>;
type SesiAbsensi = { id: string; tanggal: string; kelas: string; synced: boolean; rows: { no: number; nama: string; status: string }[] };

const kunciNama = (s: string) => s.trim().replace(/\s+/g, " ").toUpperCase().replace(/[^A-Z0-9]/g, "");

function baca<T>(kunci: string, bawaan: T): T {
  if (typeof window === "undefined") return bawaan;
  try {
    const v = localStorage.getItem(kunci);
    return v ? (JSON.parse(v) as T) : bawaan;
  } catch { return bawaan; }
}

export function sesiBelumSync(): SesiAbsensi[] {
  return baca<SesiAbsensi[]>("sb-absensi-sesi", []).filter((s) => !s.synced);
}

export function ptmLokal(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of sesiBelumSync()) out[s.kelas] = (out[s.kelas] ?? 0) + 1;
  return out;
}

export function tambahPtmLokal(dasar: Record<string, number>): Record<string, number> {
  const tambahan = ptmLokal();
  const out = { ...dasar };
  for (const [k, v] of Object.entries(tambahan)) out[k] = (out[k] ?? 0) + v;
  return out;
}

export function terapkanLokal<T extends BarisLokal>(rows: T[]): T[] {
  const overlay = baca<OverlayNilai>("sb-nilai-overlay", {});
  const sesi = sesiBelumSync();
  const peta = new Map<string, { hadir: number; sakit: number; izin: number; alpha: number }>();

  for (const s of sesi) {
    for (const r of s.rows) {
      const key = s.kelas + "|" + kunciNama(r.nama);
      if (!peta.has(key)) peta.set(key, { hadir: 0, sakit: 0, izin: 0, alpha: 0 });
      const rekap = peta.get(key)!;
      const st = r.status.toLowerCase();
      if (st === "hadir") rekap.hadir++;
      else if (st === "sakit") rekap.sakit++;
      else if (st === "izin") rekap.izin++;
      else rekap.alpha++;
    }
  }

  return rows.map((r) => {
    const o = overlay[r.rombel + "|" + r.nama];
    const a = peta.get(r.rombel + "|" + kunciNama(r.nama));
    const sumatif = [...r.sumatif];
    if (o && "sumatif1" in o) sumatif[0] = o.sumatif1 ?? null;
    if (o && "sumatif2" in o) sumatif[1] = o.sumatif2 ?? null;
    return {
      ...r,
      sumatif,
      sts: o && "asts" in o ? (o.asts ?? null) : r.sts,
      sas: o && "asas" in o ? (o.asas ?? null) : r.sas,
      hadir: r.hadir + (a?.hadir ?? 0),
      sakit: r.sakit + (a?.sakit ?? 0),
      izin: r.izin + (a?.izin ?? 0),
      alpha: r.alpha + (a?.alpha ?? 0),
      ptmDeteksi: r.ptmDeteksi + (a ? 1 : 0),
      presensiAda: r.presensiAda || !!a,
    };
  });
}