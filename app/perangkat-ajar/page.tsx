"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const C = {
  void: "#08041a", stage: "#0f0824", desk: "#160e33", strip: "#1d1442",
  line: "#2c1f5c", line2: "#412f86", ink: "#f7f3ff", mute: "#c0b5e4", dim: "#8a7db8",
  amber: "#ffb020", cyan: "#38bdf8", magenta: "#f472b6", violet: "#a78bfa",
  lime: "#a3e635", green: "#34d399", red: "#ff5d6c", warn: "#fbbf24",
};

type TabKey = "cp" | "atp" | "prota" | "promes_ganjil" | "promes_genap";

const TAB_INFO: Record<TabKey, { label: string; ikon: string; warna: string; deskripsi: string }> = {
  cp: { label: "CP Fase D", ikon: "🎯", warna: C.amber, deskripsi: "Capaian Pembelajaran Fase D - Seni Musik" },
  atp: { label: "ATP Kelas 9", ikon: "🗺️", warna: C.cyan, deskripsi: "Alur Tujuan Pembelajaran Kelas IX" },
  prota: { label: "Prota", ikon: "📅", warna: C.magenta, deskripsi: "Program Tahunan Kelas IX" },
  promes_ganjil: { label: "Promes Ganjil", ikon: "🗓️", warna: C.violet, deskripsi: "Program Semester Ganjil" },
  promes_genap: { label: "Promes Genap", ikon: "🗓️", warna: C.green, deskripsi: "Program Semester Genap" },
};

interface DataItem { [key: string]: string; }

export default function PerangkatAjarPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("cp");
  const [data, setData] = useState<DataItem[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterSemester, setFilterSemester] = useState("Semua");

  const muat = useCallback(async (tab: TabKey) => {
    setLoading(true); setErr(null);
    try {
      const response = await fetch(`/api/perangkat-ajar?tab=${tab}`, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();
      if (json.error) throw new Error(json.error);
      setData(json.data ?? []);
      setHeaders(json.headers ?? []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal memuat data");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void muat(activeTab); }, [activeTab, muat]);

  const kategoriList = ["Semua", ...Array.from(new Set(data.map((d) => d["Semester"]).filter(Boolean)))];

  const filteredData = data.filter((d) => {
    const matchSearch = search.trim() === "" || Object.values(d).some((v) => v.toLowerCase().includes(search.toLowerCase()));
    const matchSemester = filterSemester === "Semua" || d["Semester"] === filterSemester;
    return matchSearch && matchSemester;
  });

  const ctl: React.CSSProperties = { background: C.void, border: `1px solid ${C.line2}`, color: C.ink, borderRadius: 8, padding: "8px 12px", fontSize: 12.5, fontWeight: 600 };
  const btn: React.CSSProperties = { ...ctl, cursor: "pointer", background: C.strip, fontWeight: 700 };

  return (
    <div style={{ minHeight: "100vh", color: C.ink, fontFamily: "system-ui, sans-serif", background: `radial-gradient(1000px 520px at 6% -12%, rgba(167,139,250,.22), transparent 62%), ${C.stage}`, padding: "20px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
        <Link href="/" style={{ color: C.violet, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Dashboard</Link>
        <span style={{ fontSize: 21, fontWeight: 900, color: C.violet }}>📚 RUANG PERANGKAT AJAR</span>
        <span style={{ marginLeft: "auto", fontSize: 11, color: C.dim }}>Kurikulum Merdeka • Fase D • Kelas IX</span>
      </div>

      {/* TAB NAVIGATION */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20, padding: 12, background: C.desk, borderRadius: 12, border: `1px solid ${C.line}` }}>
        {(Object.keys(TAB_INFO) as TabKey[]).map((key) => {
          const info = TAB_INFO[key];
          const isActive = activeTab === key;
          return (
            <button key={key} onClick={() => setActiveTab(key)}
              style={{
                padding: "10px 16px", borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 12.5,
                background: isActive ? info.warna : C.strip,
                color: isActive ? "#08041a" : C.ink,
                border: `1px solid ${isActive ? info.warna : C.line2}`,
                display: "flex", alignItems: "center", gap: 6,
              }}>
              <span style={{ fontSize: 16 }}>{info.ikon}</span>
              {info.label}
            </button>
          );
        })}
      </div>

      {/* INFO BAR + TOMBOL CETAK DENGAN PARAMETER */}
      <div style={{ padding: 12, background: `${TAB_INFO[activeTab].warna}15`, border: `1px solid ${TAB_INFO[activeTab].warna}40`, borderRadius: 10, marginBottom: 16, fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <span>
          <b style={{ color: TAB_INFO[activeTab].warna }}>{TAB_INFO[activeTab].ikon} {TAB_INFO[activeTab].label}:</b>{" "}
          <span style={{ color: C.mute }}>{TAB_INFO[activeTab].deskripsi}</span>
          <span style={{ marginLeft: 12, color: C.dim, fontSize: 11 }}>{data.length} baris data</span>
        </span>
        <Link href={`/perangkat-ajar/cetak?doc=${activeTab}`}
          style={{
            background: C.green, color: "#042b1c", textDecoration: "none", fontWeight: 900,
            padding: "10px 18px", borderRadius: 999, fontSize: 13, display: "inline-flex",
            alignItems: "center", gap: 6, boxShadow: "0 4px 12px rgba(52,211,153,.3)",
          }}>
          🖨️ Cetak {TAB_INFO[activeTab].label}
        </Link>
      </div>

      {/* FILTER BAR */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Cari dalam perangkat ajar..." style={{ ...ctl, minWidth: 240 }} />
        {(activeTab === "prota" || activeTab === "promes_ganjil" || activeTab === "promes_genap") && (
          <select value={filterSemester} onChange={(e) => setFilterSemester(e.target.value)} style={ctl}>
            {kategoriList.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        )}
        <button onClick={() => void muat(activeTab)} style={btn}>♻️ Muat Ulang</button>
        <button onClick={() => { setSearch(""); setFilterSemester("Semua"); }} style={btn}>✕ Reset</button>
      </div>

      {/* CONTENT */}
      {loading && <div style={{ color: C.mute, padding: 24, textAlign: "center" }}>Memuat data dari Google Sheet...</div>}

      {err && (
        <div style={{ padding: 16, borderRadius: 11, background: "#3a1220", border: `1px solid ${C.red}`, marginBottom: 16 }}>
          ❌ {err} — <button onClick={() => void muat(activeTab)} style={{ ...btn, padding: "4px 10px", marginLeft: 8 }}>Coba lagi</button>
        </div>
      )}

      {!loading && !err && (
        <div style={{ borderRadius: 12, border: `1px solid ${C.line}`, background: "rgba(22,14,51,.62)", overflow: "hidden" }}>
          <div style={{ overflow: "auto", maxHeight: "calc(100vh - 340px)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, minWidth: 700 }}>
              <thead>
                <tr style={{ background: C.strip, position: "sticky", top: 0, zIndex: 5 }}>
                  <th style={{ padding: "10px 8px", fontSize: 11, color: C.dim, width: 40 }}>#</th>
                  {headers.map((h) => (
                    <th key={h} style={{ padding: "10px 8px", fontSize: 11, color: TAB_INFO[activeTab].warna, textAlign: "left", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredData.map((d, i) => (
                  <tr key={i} style={{ borderTop: `1px solid ${C.line}` }}>
                    <td style={{ padding: "8px", color: C.dim, fontSize: 11 }}>{i + 1}</td>
                    {headers.map((h) => (
                      <td key={h} style={{ padding: "8px", color: C.ink, verticalAlign: "top", lineHeight: 1.5 }}>
                        {d[h] || <span style={{ color: C.dim }}>—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
                {filteredData.length === 0 && (
                  <tr>
                    <td colSpan={headers.length + 1} style={{ padding: 32, textAlign: "center", color: C.dim }}>
                      {data.length === 0
                        ? `Tab ${TAB_INFO[activeTab].label} masih kosong. Silakan isi di Google Sheet.`
                        : "Tidak ada data yang cocok dengan filter."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{ marginTop: 20, padding: 12, background: C.desk, borderRadius: 10, border: `1px solid ${C.line}`, fontSize: 11, color: C.dim }}>
        💡 <b style={{ color: C.amber }}>Tips:</b> Klik tombol <b style={{ color: C.green }}>🖨️ Cetak</b> untuk mencetak dokumen {TAB_INFO[activeTab].label} dalam format A4 resmi dengan tanda tangan Kepala Sekolah (HARYANTO, M.Pd.) dan Guru (Hafid Maulana, S.Pd.).
      </div>
    </div>
  );
}
