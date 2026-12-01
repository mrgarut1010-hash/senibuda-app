// lib/sync-client.ts

export async function syncNilai(
  nama: string,
  kelas: string,
  field: "sumatif1" | "sumatif2" | "asts" | "asasPraktik",
  nilai: number | null
) {
  const res = await fetch("/api/update-nilai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nama, kelas, field, nilai }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err.error || "Gagal menyimpan");
  }
  return res.json();
}

export async function syncAbsensi(
  tanggal: string,
  kelas: string,
  nama: string,
  status: "Hadir" | "Sakit" | "Izin" | "Alpha",
  lp: "L" | "P"
) {
  const res = await fetch("/api/update-absensi", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tanggal, kelas, nama, status, lp }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err.error || "Gagal menyimpan");
  }
  return res.json();
}

export async function syncASAS(
  nama: string,
  kelas: string,
  skor: number
) {
  const res = await fetch("/api/update-asas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nama, kelas, skor }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err.error || "Gagal menyimpan");
  }
  return res.json();
}

export async function syncJurnal(data: {
  tanggal: string;
  kelas: string;
  materi?: string;
  kegiatan?: string;
  refleksi?: string;
}) {
  const res = await fetch("/api/update-jurnal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err.error || "Gagal menyimpan");
  }
  return res.json();
}