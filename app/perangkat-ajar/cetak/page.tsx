"use client";

import React, { useCallback, useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const C = {
  ink: "#000000", paper: "#ffffff", line: "#000000", headerBg: "#f0f0f0",
  accent: "#1a56db", text: "#1f2937", muted: "#4b5563",
};

type DocType = "cp" | "atp" | "kktp" | "prota" | "promes_ganjil" | "promes_genap";

const DOC_INFO: Record<DocType, { label: string; judul: string; ikon: string }> = {
  cp: { label: "CP Fase D", judul: "Capaian Pembelajaran Fase D — Seni Musik", ikon: "🎯" },
  atp: { label: "ATP Kelas 9", judul: "Alur Tujuan Pembelajaran Kelas IX — Seni Musik", ikon: "🗺️" },
  kktp: { label: "KKTP", judul: "Kriteria Ketercapaian Tujuan Pembelajaran", ikon: "📊" },
  prota: { label: "Prota", judul: "Program Tahunan Kelas IX — Seni Musik", ikon: "📅" },
  promes_ganjil: { label: "Promes Ganjil", judul: "Program Semester Ganjil — Seni Musik Kelas IX", ikon: "🗓️" },
  promes_genap: { label: "Promes Genap", judul: "Program Semester Genap — Seni Musik Kelas IX", ikon: "🗓️" },
};

interface DataItem { [key: string]: string; }

const KEPALA_SEKOLAH = { nama: "HARYANTO, M.Pd.", nip: "19680607 200003 1 006" };
const GURU = { nama: "Hafid Maulana, S.Pd.", nip: "19710126 199412 1 002" };
const SEKOLAH = "SMP NEGERI UNGGULAN SINDANG";
const TAHUN = "2026/2027";

function CetakContent() {
  const searchParams = useSearchParams();
  const docFromUrl = (searchParams.get("doc") as DocType) || "cp";

  const [docType, setDocType] = useState<DocType>(docFromUrl);
  const [data, setData] = useState<DataItem[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const muat = useCallback(async (tab: DocType) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/perangkat-ajar-cetak?tab=${tab}`, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();
      if (json.error) throw new Error(json.error);
      setData(json.data ?? []);
      setHeaders(json.headers ?? []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void muat(docType); }, [docType, muat]);

  const handlePrint = () => { window.print(); };

  const td: React.CSSProperties = { border: "1px solid #333", padding: "6px 8px", verticalAlign: "top", fontSize: "13px" };
  const th: React.CSSProperties = { border: "1px solid #333", padding: "6px 8px", background: "#f0f0f0", fontWeight: "bold", fontSize: "12px", textAlign: "left" };

  const info = DOC_INFO[docType];

  return (
    <div style={{ background: "#e5e7eb", minHeight: "100vh", padding: "20px", fontFamily: "Times New Roman, serif" }}>
      {/* CONTROL PANEL */}
      <div className="no-print" style={{ background: "white", padding: "16px 20px", borderRadius: "8px", marginBottom: "20px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)", position: "sticky", top: 0, zIndex: 100, display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
        <Link href="/perangkat-ajar" style={{ color: C.accent, textDecoration: "none", fontWeight: "bold" }}>← Kembali</Link>
        <span style={{ fontWeight: "bold", fontSize: "16px" }}>🖨️ Cetak Perangkat Ajar</span>
        <select value={docType} onChange={(e) => setDocType(e.target.value as DocType)} style={{ padding: "6px 10px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "13px" }}>
          {(Object.keys(DOC_INFO) as DocType[]).map((k) => <option key={k} value={k}>{DOC_INFO[k].ikon} {DOC_INFO[k].label}</option>)}
        </select>
        <button onClick={handlePrint} style={{ background: C.accent, color: "white", border: "none", padding: "8px 16px", borderRadius: "4px", fontWeight: "bold", cursor: "pointer", fontSize: "13px" }}>🖨️ Cetak / Simpan PDF</button>
        {loading && <span style={{ fontSize: "12px", color: C.muted }}>Memuat...</span>}
      </div>

      {/* DOKUMEN A4 */}
      <div className="a4-document" style={{ background: "white", width: "210mm", minHeight: "297mm", margin: "0 auto", padding: "20mm 20mm", boxShadow: "0 0 10px rgba(0,0,0,0.15)", boxSizing: "border-box", color: C.text }}>

        {/* HEADER */}
        <div style={{ textAlign: "center", borderBottom: "3px double #000", paddingBottom: "12px", marginBottom: "24px" }}>
          <div style={{ fontSize: "11px", color: C.muted, marginBottom: "4px" }}>{SEKOLAH}</div>
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: "bold", textTransform: "uppercase" }}>PERANGKAT AJAR SENI MUSIK</h1>
          <h2 style={{ margin: "4px 0 0 0", fontSize: "16px", fontWeight: "normal" }}>Kurikulum Merdeka — Fase D (Kelas IX)</h2>
          <p style={{ margin: "8px 0 0 0", fontSize: "13px" }}>Tahun Pelajaran {TAHUN}</p>
          <p style={{ margin: "4px 0 0 0", fontSize: "14px", fontWeight: "bold", color: C.accent }}>{info.ikon} {info.judul}</p>
        </div>

        {/* KONTEN */}
        <section className="doc-section" style={{ marginBottom: "24px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", marginTop: "8px" }}>
            <thead>
              <tr>
                {headers.map((h, i) => (<th key={i} style={{ ...th, textAlign: "left" }}>{h}</th>))}
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={i}>
                  {headers.map((h, j) => (<td key={j} style={{ ...td, textAlign: j === 0 ? "center" : "left" }}>{d[h]}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* PENGESAHAN - TANPA page-break-before */}
        <section className="doc-section doc-pengesahan" style={{ marginTop: "40px" }}>
          <h3 style={{ borderBottom: "2px solid #000", paddingBottom: "4px", fontSize: "14px", textTransform: "uppercase", margin: "0 0 20px 0" }}>Lembar Pengesahan</h3>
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
          .doc-pengesahan { break-before: auto; page-break-before: auto; }
          table { break-inside: auto; }
          tr { break-inside: avoid; page-break-inside: avoid; }
          h3 { break-after: avoid; page-break-after: avoid; }
        }
      `}</style>
    </div>
  );
}

export default function CetakPerangkatAjarPage() {
  return (
    <Suspense fallback={<div style={{ padding: "40px", textAlign: "center" }}>Memuat halaman cetak...</div>}>
      <CetakContent />
    </Suspense>
  );
}
