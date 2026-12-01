"use client";

import React, { useCallback, useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const C = {
  ink: "#000000", paper: "#ffffff", line: "#000000", headerBg: "#f0f0f0",
  accent: "#1a56db", text: "#1f2937", muted: "#4b5563",
};

type BabKey = "9.1" | "9.2" | "9.3" | "9.4";

const BAB_INFO: Record<BabKey, { judul: string; semester: string; jp: string }> = {
  "9.1": { judul: "Bermain Musik Ansambel", semester: "Ganjil", jp: "12 JP (6 Pertemuan × 2 JP × 40 menit)" },
  "9.2": { judul: "Bernyanyi, Kreasi, dan Analisis Karya Musik", semester: "Ganjil", jp: "12 JP (6 Pertemuan × 2 JP × 40 menit)" },
  "9.3": { judul: "Dokumentasi Musik & Festival Musik Digital", semester: "Genap", jp: "16 JP (8 Pertemuan × 2 JP × 40 menit)" },
  "9.4": { judul: "Asesmen PTS/PAS/PAT", semester: "Lintas Semester", jp: "4 JP" },
};

interface DataItem { [key: string]: string; }

const KEPALA_SEKOLAH = { nama: "HARYANTO, M.Pd.", nip: "19680607 200003 1 006" };
const GURU = { nama: "Hafid Maulana, S.Pd.", nip: "19710126 199412 1 002" };
const SEKOLAH = "SMP NEGERI UNGGULAN SINDANG";
const TAHUN = "2026/2027";

function CetakContent() {
  const searchParams = useSearchParams();
  const babFromUrl = (searchParams.get("bab") as BabKey) || "9.1";

  const [bab, setBab] = useState<BabKey>(babFromUrl);
  const [data, setData] = useState<Record<string, DataItem[]>>({ komponen: [], deep_learning: [], asesmen: [], glosarium: [], lampiran: [] });
  const [loading, setLoading] = useState(false);

  const muatSemua = useCallback(async () => {
    setLoading(true);
    try {
      const tabs = ["komponen", "deep_learning", "asesmen", "glosarium", "lampiran"];
      const results = await Promise.all(
        tabs.map(async (tab) => {
          const res = await fetch(`/api/modul?tab=${tab}`, { cache: "no-store" });
          const json = await res.json();
          return { tab, data: (json.data || []) as DataItem[] };
        })
      );
      const newData: Record<string, DataItem[]> = { komponen: [], deep_learning: [], asesmen: [], glosarium: [], lampiran: [] };
      results.forEach((r) => { newData[r.tab] = r.data; });
      setData(newData);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void muatSemua(); }, [muatSemua]);

  const handlePrint = () => { window.print(); };

  const td: React.CSSProperties = { border: "1px solid #333", padding: "6px 8px", verticalAlign: "top", fontSize: "13px" };
  const th: React.CSSProperties = { border: "1px solid #333", padding: "6px 8px", background: "#f0f0f0", fontWeight: "bold", fontSize: "12px", textAlign: "left" };

  const komponen = data.komponen.filter((c) => c["Komponen"]?.includes(bab) || !c["Komponen"]?.match(/Modul 9\.\d/));
  const deepLearning = data.deep_learning.filter((d) => d["Pertemuan"]?.includes(bab));
  const asesmen = data.asesmen.filter((a) => a["Jenis Asesmen"]?.includes(bab));
  const glosarium = data.glosarium;

  const info = BAB_INFO[bab];

  const groupedDL = deepLearning.reduce((acc, item) => {
    const p = item["Pertemuan"] || "Lainnya";
    if (!acc[p]) acc[p] = [];
    acc[p].push(item);
    return acc;
  }, {} as Record<string, DataItem[]>);

  return (
    <div style={{ background: "#e5e7eb", minHeight: "100vh", padding: "20px", fontFamily: "Times New Roman, serif" }}>
      {/* CONTROL PANEL */}
      <div className="no-print" style={{ background: "white", padding: "16px 20px", borderRadius: "8px", marginBottom: "20px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)", position: "sticky", top: 0, zIndex: 100, display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
        <Link href="/modul" style={{ color: C.accent, textDecoration: "none", fontWeight: "bold" }}>← Kembali</Link>
        <span style={{ fontWeight: "bold", fontSize: "16px" }}>🖨️ Cetak Modul A4 Resmi</span>
        <select value={bab} onChange={(e) => setBab(e.target.value as BabKey)} style={{ padding: "6px 10px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "13px" }}>
          {(Object.keys(BAB_INFO) as BabKey[]).map((k) => <option key={k} value={k}>Modul {k} - {BAB_INFO[k].judul}</option>)}
        </select>
        <button onClick={handlePrint} style={{ background: C.accent, color: "white", border: "none", padding: "8px 16px", borderRadius: "4px", fontWeight: "bold", cursor: "pointer", fontSize: "13px" }}>🖨️ Cetak / Simpan PDF</button>
        {loading && <span style={{ fontSize: "12px", color: C.muted }}>Memuat...</span>}
      </div>

      {/* DOKUMEN A4 */}
      <div className="a4-document" style={{ background: "white", width: "210mm", minHeight: "297mm", margin: "0 auto", padding: "20mm 20mm", boxShadow: "0 0 10px rgba(0,0,0,0.15)", boxSizing: "border-box", color: C.text }}>

        {/* HEADER */}
        <div style={{ textAlign: "center", borderBottom: "3px double #000", paddingBottom: "12px", marginBottom: "24px" }}>
          <div style={{ fontSize: "11px", color: C.muted, marginBottom: "4px" }}>{SEKOLAH}</div>
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: "bold", textTransform: "uppercase" }}>MODUL AJAR SENI MUSIK</h1>
          <h2 style={{ margin: "4px 0 0 0", fontSize: "16px", fontWeight: "normal" }}>Kurikulum Merdeka — Fase D (Kelas IX)</h2>
          <p style={{ margin: "8px 0 0 0", fontSize: "13px" }}>Tahun Pelajaran {TAHUN}</p>
        </div>

        {/* A. IDENTITAS */}
        <section className="doc-section" style={{ marginBottom: "24px" }}>
          <h3 style={{ borderBottom: "2px solid #000", paddingBottom: "4px", fontSize: "14px", textTransform: "uppercase", margin: "0 0 10px 0" }}>A. Informasi Umum</h3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <tbody>
              <tr><td style={td}>Nama Penyusun</td><td style={td}>{GURU.nama}</td></tr>
              <tr><td style={td}>Satuan Pendidikan</td><td style={td}>{SEKOLAH}</td></tr>
              <tr><td style={td}>Mata Pelajaran</td><td style={td}>Seni Musik</td></tr>
              <tr><td style={td}>Kelas / Fase</td><td style={td}>IX (Sembilan) / D</td></tr>
              <tr><td style={td}>Semester</td><td style={td}>{info.semester}</td></tr>
              <tr><td style={td}>Modul Ke</td><td style={td}>Modul {bab} — <b>{info.judul}</b></td></tr>
              <tr><td style={td}>Alokasi Waktu</td><td style={td}>{info.jp}</td></tr>
              <tr><td style={td}>Pendekatan</td><td style={td}>Pembelajaran Mendalam (Deep Learning): Berkesadaran, Bermakna, Menggembirakan</td></tr>
              <tr><td style={td}>Praktik Pedagogis</td><td style={td}>Memahami – Mengaplikasi – Merefleksi</td></tr>
              <tr><td style={td}>Profil Pelajar Pancasila</td><td style={td}>Kreatif, Bernalar Kritis, Gotong Royong, Mandiri, Berkebinekaan Global</td></tr>
            </tbody>
          </table>
        </section>

        {/* B. CP & TP */}
        <section className="doc-section" style={{ marginBottom: "24px" }}>
          <h3 style={{ borderBottom: "2px solid #000", paddingBottom: "4px", fontSize: "14px", textTransform: "uppercase", margin: "0 0 10px 0" }}>B. Capaian dan Tujuan Pembelajaran</h3>
          {komponen.filter((c) => c["Komponen"]?.includes("Capaian")).map((c, i) => (
            <div key={i} style={{ marginBottom: "10px", fontSize: "13px", lineHeight: "1.6", textAlign: "justify" }}>
              <p style={{ margin: "4px 0" }}><b>Capaian Pembelajaran:</b> {c["Deskripsi"]}</p>
            </div>
          ))}
          {komponen.filter((c) => c["Komponen"]?.includes("Pemahaman")).map((c, i) => (
            <div key={i} style={{ marginBottom: "10px", fontSize: "13px", lineHeight: "1.6", textAlign: "justify" }}>
              <p style={{ margin: "4px 0" }}><b>Pemahaman Bermakna:</b> {c["Deskripsi"]}</p>
            </div>
          ))}
        </section>

        {/* C. KEGIATAN PEMBELAJARAN */}
        <section className="doc-section" style={{ marginBottom: "24px" }}>
          <h3 style={{ borderBottom: "2px solid #000", paddingBottom: "4px", fontSize: "14px", textTransform: "uppercase", margin: "0 0 10px 0" }}>C. Kegiatan Pembelajaran</h3>
          {Object.keys(groupedDL).length === 0 && <p style={{ fontSize: "13px", fontStyle: "italic" }}>Data kegiatan pembelajaran untuk Modul {bab} belum tersedia.</p>}
          {Object.entries(groupedDL).map(([pertemuan, activities], idx) => (
            <div key={idx} className="doc-pertemuan" style={{ marginBottom: "18px" }}>
              <h4 style={{ background: "#f0f0f0", padding: "6px 10px", margin: "0 0 8px 0", fontSize: "14px", borderLeft: "4px solid #1a56db" }}>{pertemuan}</h4>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead>
                  <tr>
                    <th style={{ ...th, width: "15%" }}>Fase</th>
                    <th style={{ ...th, width: "10%" }}>Durasi</th>
                    <th style={{ ...th, width: "50%" }}>Aktivitas Pembelajaran</th>
                    <th style={{ ...th, width: "25%" }}>Metode/Strategi</th>
                  </tr>
                </thead>
                <tbody>
                  {activities.map((act, i) => (
                    <tr key={i}>
                      <td style={{ ...td, fontWeight: "bold" }}>{act["Fase Deep Learning"]}</td>
                      <td style={{ ...td, textAlign: "center" }}>{act["Durasi"]}</td>
                      <td style={{ ...td, textAlign: "justify" }}>{act["Aktivitas Pembelajaran"]}</td>
                      <td style={td}>{act["Metode/Strategi"]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </section>

        {/* D. ASESMEN */}
        <section className="doc-section" style={{ marginBottom: "24px" }}>
          <h3 style={{ borderBottom: "2px solid #000", paddingBottom: "4px", fontSize: "14px", textTransform: "uppercase", margin: "0 0 10px 0" }}>D. Asesmen dan Penilaian</h3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", marginTop: "8px" }}>
            <thead>
              <tr>
                <th style={{ ...th, width: "20%" }}>Jenis</th>
                <th style={{ ...th, width: "30%" }}>Instrumen</th>
                <th style={{ ...th, width: "35%" }}>Kriteria</th>
                <th style={{ ...th, width: "15%", textAlign: "center" }}>Bobot</th>
              </tr>
            </thead>
            <tbody>
              {asesmen.map((a, i) => (
                <tr key={i}>
                  <td style={{ ...td, fontWeight: "bold" }}>{a["Jenis Asesmen"]}</td>
                  <td style={td}>{a["Instrumen"]}</td>
                  <td style={{ ...td, textAlign: "justify" }}>{a["Kriteria Penilaian"]}</td>
                  <td style={{ ...td, textAlign: "center" }}>{a["Bobot"]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* E. GLOSARIUM */}
        <section className="doc-section" style={{ marginBottom: "24px" }}>
          <h3 style={{ borderBottom: "2px solid #000", paddingBottom: "4px", fontSize: "14px", textTransform: "uppercase", margin: "0 0 10px 0" }}>E. Glosarium</h3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
            <tbody>
              {glosarium.map((g, i) => (
                <tr key={i}>
                  <td style={{ ...td, width: "20%", fontWeight: "bold" }}>{g["Istilah"]}</td>
                  <td style={{ ...td, width: "15%" }}>{g["Kategori"]}</td>
                  <td style={{ ...td, textAlign: "justify" }}>{g["Definisi"]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* F. PENGESAHAN - TANPA page-break-before */}
        <section className="doc-section doc-pengesahan" style={{ marginTop: "40px" }}>
          <h3 style={{ borderBottom: "2px solid #000", paddingBottom: "4px", fontSize: "14px", textTransform: "uppercase", margin: "0 0 20px 0" }}>F. Lembar Pengesahan</h3>
          <p style={{ fontSize: "12px", fontStyle: "italic", marginBottom: "20px" }}>
            Dokumen ini disusun berdasarkan Kurikulum Merdeka Fase D Seni Musik dan telah diverifikasi sesuai konteks sekolah.
          </p>
          <div style={{ marginTop: "40px", display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
            <div style={{ textAlign: "center", width: "30%" }}>
              <p>Mengetahui,<br/>Kepala Sekolah</p>
              <div style={{ height: "70px" }}></div>
              <p style={{ borderTop: "1px solid #000", paddingTop: "4px", minWidth: "160px" }}><b>{KEPALA_SEKOLAH.nama}</b></p>
              <p>NIP. {KEPALA_SEKOLAH.nip}</p>
            </div>
            <div style={{ textAlign: "center", width: "30%" }}>
              <p>Koordinator Kurikulum</p>
              <div style={{ height: "70px" }}></div>
              <p style={{ borderTop: "1px solid #000", paddingTop: "4px", minWidth: "160px" }}><b>.....................................</b></p>
              <p>NIP. ...................................</p>
            </div>
            <div style={{ textAlign: "center", width: "30%" }}>
              <p>Sindang, {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}<br/>Guru Mata Pelajaran</p>
              <div style={{ height: "70px" }}></div>
              <p style={{ borderTop: "1px solid #000", paddingTop: "4px", minWidth: "160px" }}><b>{GURU.nama}</b></p>
              <p>NIP. {GURU.nip}</p>
            </div>
          </div>
        </section>
      </div>

      <style>{`
        @page { size: A4; margin: 20mm; }
        @media print {
          body { background: white !important; margin: 0 !important; padding: 0 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .no-print { display: none !important; }
          .a4-document { box-shadow: none !important; margin: 0 !important; width: 100% !important; padding: 0 !important; min-height: auto !important; }
          .doc-section { break-inside: avoid; page-break-inside: avoid; }
          .doc-pertemuan { break-inside: avoid; page-break-inside: avoid; }
          .doc-pengesahan { break-before: auto; page-break-before: auto; }
          table { break-inside: auto; }
          tr { break-inside: avoid; page-break-inside: avoid; }
          h3, h4 { break-after: avoid; page-break-after: avoid; }
        }
      `}</style>
    </div>
  );
}

export default function CetakModulPage() {
  return (
    <Suspense fallback={<div style={{ padding: "40px", textAlign: "center" }}>Memuat halaman cetak...</div>}>
      <CetakContent />
    </Suspense>
  );
}
