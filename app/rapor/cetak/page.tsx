"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const KKTP = 76;
const TAHUN = "2026/2027";

const KOP = {
  pemda: "PEMERINTAH KABUPATEN INDRAMAYU",
  dinas: "DINAS PENDIDIKAN DAN KEBUDAYAAN",
  nama: "UPTD SMP NEGERI UNGGULAN SINDANG",
  alamat: "Jalan Raya Terusan Sindang, Desa Terusan, Kecamatan Sindang, Kabupaten Indramayu, Provinsi Jawa Barat",
  kontak: "Telp. 275400 | Email: smpnunggulansindang@gmail.com | Website: www.smpnunggulan.sch.id | NPSN: 20216015",
};
const KEPSEK = { nama: "HARYANTO, M.Pd.", nip: "19680607 200003 1 006" };
const GURU = { nama: "Hafid Maulana, S.Pd.", nip: "19710126 199412 1 002" };

type Semester = "ganjil" | "genap";
interface Siswa {
  no: number; nama: string; lp: string;
  s1: number | null; s2: number | null; asts: number | null; asas: number | null;
  na: number | null; pred: string;
}

function txt(c: unknown): string {
  if (!c || typeof c !== "object") return String(c ?? "").trim();
  const o = c as { f?: unknown; v?: unknown };
  return String(o.f ?? o.v ?? "").trim();
}
function numOf(c: unknown): number | null {
  if (!c || typeof c !== "object") return null;
  const o = c as { v?: unknown };
  if (typeof o.v === "number") return Number.isFinite(o.v) ? o.v : null;
  const s = txt(c).replace(",", ".");
  if (!s) return null;
  const m = s.match(/-?\d+(\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

const td: React.CSSProperties = { border: "1px solid #000", padding: "2px 4px", fontSize: "10px", color: "#000", verticalAlign: "middle" };
const th: React.CSSProperties = { border: "1px solid #000", padding: "3px 4px", fontSize: "9px", fontWeight: "bold", color: "#000", textAlign: "center", background: "#fff" };

export default function CetakLegerPage() {
  const [kelas, setKelas] = useState("9A");
  const [semester, setSemester] = useState<Semester>("ganjil");
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [loading, setLoading] = useState(true);

  const muat = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nilai?semester=${semester}`, { cache: "no-store" });
      const json = await res.json();
      const cols: Array<{ label?: string }> = (json.table && json.table.cols) || [];
      const rows: Array<{ c?: unknown[] }> = (json.table && json.table.rows) || [];
      const ix = { nama: 0, lp: 1, kelas: 2, s1: 3, s2: 4, asts: 5, asas: 6 };
      cols.forEach((c, i) => {
        const h = String(c.label || "").toLowerCase();
        if (h.includes("nama")) ix.nama = i;
        else if (h === "l/p" || h === "lp") ix.lp = i;
        else if (h.includes("kelas")) ix.kelas = i;
        else if (h.includes("sumatif") && h.includes("1")) ix.s1 = i;
        else if (h.includes("sumatif") && h.includes("2")) ix.s2 = i;
        else if (h.includes("asts")) ix.asts = i;
        else if (h.includes("asas")) ix.asas = i;
      });
      const list: Siswa[] = [];
      rows.forEach((row) => {
        const c = (row && row.c) || [];
        const kls = txt(c[ix.kelas]).toUpperCase().replace(/\s+/g, "");
        const nama = txt(c[ix.nama]);
        if (kls !== kelas || !nama) return;
        const s1 = numOf(c[ix.s1]); const s2 = numOf(c[ix.s2]);
        const asts = numOf(c[ix.asts]); const asas = numOf(c[ix.asas]);
        const parts = ([{ v: s1, w: 20 }, { v: s2, w: 20 }, { v: asts, w: 30 }, { v: asas, w: 30 }] as Array<{ v: number | null; w: number }>)
          .filter((p): p is { v: number; w: number } => p.v !== null);
        const tw = parts.reduce((a, p) => a + p.w, 0);
        const na = tw > 0 ? Math.round((parts.reduce((a, p) => a + p.v * p.w, 0) / tw) * 10) / 10 : null;
        const pred = na === null ? "-" : na >= 88 ? "A" : na >= 75 ? "B" : na >= 60 ? "C" : "D";
        list.push({ no: 0, nama, lp: txt(c[ix.lp]), s1, s2, asts, asas, na, pred });
      });
      list.sort((a, b) => a.nama.localeCompare(b.nama));
      list.forEach((s, i) => { s.no = i + 1; });
      setSiswa(list);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [kelas, semester]);

  useEffect(() => { void muat(); }, [muat]);

  const naList = siswa.map((s) => s.na).filter((n): n is number => n !== null);
  const rata = naList.length ? Math.round((naList.reduce((a, b) => a + b, 0) / naList.length) * 10) / 10 : 0;
  const tuntas = naList.filter((n) => n >= KKTP).length;
  const tertinggi = naList.length ? Math.max(...naList) : 0;
  const terendah = naList.length ? Math.min(...naList) : 0;
  const tanggal = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

  const ctl: React.CSSProperties = { padding: "6px 10px", borderRadius: 6, border: "1px solid #ccc", fontSize: 13 };

  return (
    <div style={{ background: "#525659", minHeight: "100vh", padding: 20, fontFamily: '"Times New Roman", Times, serif' }}>
      {/* PANEL KONTROL - TIDAK DICETAK */}
      <div className="no-print" style={{ maxWidth: "190mm", margin: "0 auto 16px auto", background: "#fff", borderRadius: 8, padding: 14, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <Link href="/rapor" style={{ color: "#1a56db", fontWeight: "bold", textDecoration: "none", fontSize: 13 }}>← Kembali</Link>
        <span style={{ fontWeight: "bold", fontSize: 14 }}>🖨️ Cetak Leger Resmi</span>
        <select value={kelas} onChange={(e) => setKelas(e.target.value)} style={ctl}>
          {["9A","9B","9C","9D","9E","9F","9G","9H","9I","9J"].map((k) => <option key={k} value={k}>Kelas {k}</option>)}
        </select>
        <select value={semester} onChange={(e) => setSemester(e.target.value as Semester)} style={ctl}>
          <option value="ganjil">Ganjil</option>
          <option value="genap">Genap</option>
        </select>
        <button onClick={() => window.print()} style={{ background: "#1a56db", color: "#fff", border: 0, padding: "8px 16px", borderRadius: 6, fontWeight: "bold", cursor: "pointer", fontSize: 13 }}>
          🖨️ Cetak / Simpan PDF
        </button>
        {loading && <span style={{ fontSize: 12, color: "#666" }}>Memuat...</span>}
      </div>

      {/* KERTAS A4 - PUTIH BERSIH */}
      <div className="paper" style={{ background: "#fff", color: "#000", width: "190mm", minHeight: "277mm", margin: "0 auto", padding: "6mm 8mm", boxSizing: "border-box", boxShadow: "0 0 10px rgba(0,0,0,.4)" }}>

        {/* KOP SURAT RESMI */}
        <div style={{ textAlign: "center", borderBottom: "3px double #000", paddingBottom: 6, marginBottom: 8 }}>
          <div style={{ fontSize: 11, fontWeight: "bold", letterSpacing: 0.5 }}>{KOP.pemda}</div>
          <div style={{ fontSize: 11, fontWeight: "bold", letterSpacing: 0.5 }}>{KOP.dinas}</div>
          <div style={{ fontSize: 16, fontWeight: "bold", letterSpacing: 1, margin: "2px 0" }}>{KOP.nama}</div>
          <div style={{ fontSize: 8.5 }}>{KOP.alamat}</div>
          <div style={{ fontSize: 8.5 }}>{KOP.kontak}</div>
        </div>

        {/* JUDUL DOKUMEN */}
        <div style={{ textAlign: "center", marginBottom: 6 }}>
          <div style={{ fontSize: 12, fontWeight: "bold", textDecoration: "underline" }}>DAFTAR KUMPULAN NILAI (LEGER)</div>
          <div style={{ fontSize: 10, marginTop: 2 }}>
            Mata Pelajaran: Seni Budaya (Seni Musik) &nbsp;|&nbsp; Kelas: {kelas} &nbsp;|&nbsp; Semester: {semester === "ganjil" ? "Ganjil" : "Genap"} &nbsp;|&nbsp; Tahun Pelajaran {TAHUN}
          </div>
        </div>

        {/* RINGKASAN STATISTIK (MONOKROM) */}
        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 6 }}>
          <tbody>
            <tr>
              <td style={{ ...td, textAlign: "center" }}><b>Peserta Didik</b><br />{siswa.length}</td>
              <td style={{ ...td, textAlign: "center" }}><b>Tuntas KKTP {KKTP}</b><br />{tuntas}/{naList.length}</td>
              <td style={{ ...td, textAlign: "center" }}><b>Rata-rata NA</b><br />{rata}</td>
              <td style={{ ...td, textAlign: "center" }}><b>Tertinggi</b><br />{tertinggi}</td>
              <td style={{ ...td, textAlign: "center" }}><b>Terendah</b><br />{terendah}</td>
            </tr>
          </tbody>
        </table>

        {/* TABEL NILAI */}
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ ...th, width: "5%" }}>NO</th>
              <th style={{ ...th, width: "34%", textAlign: "left" }}>NAMA PESERTA DIDIK</th>
              <th style={{ ...th, width: "6%" }}>L/P</th>
              <th style={{ ...th, width: "11%" }}>SUMATIF 1</th>
              <th style={{ ...th, width: "11%" }}>SUMATIF 2</th>
              <th style={{ ...th, width: "10%" }}>ASTS</th>
              <th style={{ ...th, width: "12%" }}>ASAS PRAKTIK</th>
              <th style={{ ...th, width: "6%" }}>NA</th>
              <th style={{ ...th, width: "5%" }}>PRED</th>
            </tr>
          </thead>
          <tbody>
            {siswa.map((s) => (
              <tr key={s.no}>
                <td style={{ ...td, textAlign: "center" }}>{s.no}</td>
                <td style={{ ...td, textTransform: "uppercase" }}>{s.nama}</td>
                <td style={{ ...td, textAlign: "center" }}>{s.lp}</td>
                <td style={{ ...td, textAlign: "center" }}>{s.s1 ?? "-"}</td>
                <td style={{ ...td, textAlign: "center" }}>{s.s2 ?? "-"}</td>
                <td style={{ ...td, textAlign: "center" }}>{s.asts ?? "-"}</td>
                <td style={{ ...td, textAlign: "center" }}>{s.asas ?? "-"}</td>
                <td style={{ ...td, textAlign: "center", fontWeight: "bold" }}>{s.na ?? "-"}</td>
                <td style={{ ...td, textAlign: "center" }}>{s.pred}</td>
              </tr>
            ))}
            {siswa.length === 0 && (
              <tr><td style={{ ...td, textAlign: "center" }} colSpan={9}>Tidak ada data untuk kelas {kelas}.</td></tr>
            )}
          </tbody>
        </table>

        {/* TANDA TANGAN */}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 10 }}>
          <div style={{ textAlign: "center", width: "45%" }}>
            <div>Mengetahui,</div>
            <div>Kepala Sekolah</div>
            <div style={{ height: 46 }}></div>
            <div style={{ fontWeight: "bold", textDecoration: "underline" }}>{KEPSEK.nama}</div>
            <div>NIP. {KEPSEK.nip}</div>
          </div>
          <div style={{ textAlign: "center", width: "45%" }}>
            <div>Sindang, {tanggal}</div>
            <div>Guru Mata Pelajaran</div>
            <div style={{ height: 46 }}></div>
            <div style={{ fontWeight: "bold", textDecoration: "underline" }}>{GURU.nama}</div>
            <div>NIP. {GURU.nip}</div>
          </div>
        </div>
      </div>

      {/* CSS CETAK: A4, 1 HALAMAN, MONOKROM */}
      <style>{`
        @page { size: A4; margin: 8mm 10mm; }
        @media print {
          html, body { background: #fff !important; margin: 0 !important; padding: 0 !important; }
          .no-print { display: none !important; }
          .paper { box-shadow: none !important; margin: 0 !important; width: 100% !important; min-height: 0 !important; padding: 0 !important; }
          table { page-break-inside: avoid; }
          tr { page-break-inside: avoid; }
        }
      `}</style>
    </div>
  );
}
