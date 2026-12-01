"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const C = {
  void: "#08041a", stage: "#0f0824", desk: "#160e33", strip: "#1d1442",
  line: "#2c1f5c", line2: "#412f86", ink: "#f7f3ff", mute: "#c0b5e4", dim: "#8a7db8",
  amber: "#ffb020", cyan: "#38bdf8", magenta: "#f472b6", violet: "#a78bfa",
  lime: "#a3e635", green: "#34d399", red: "#ff5d6c", warn: "#fbbf24",
};

type TabKey = "komponen" | "deep_learning" | "asesmen" | "glosarium" | "lampiran";
type BabKey = "9.1" | "9.2" | "9.3" | "9.4";

const BAB_INFO: Record<BabKey, { judul: string; semester: string; jp: string; warna: string; ikon: string }> = {
  "9.1": { judul: "Bermain Musik Ansambel", semester: "Ganjil", jp: "12 JP (6 Pertemuan)", warna: C.amber, ikon: "🥁" },
  "9.2": { judul: "Bernyanyi, Kreasi, dan Analisis Karya Musik", semester: "Ganjil", jp: "12 JP (6 Pertemuan)", warna: C.magenta, ikon: "🎤" },
  "9.3": { judul: "Dokumentasi Musik & Festival Musik Digital", semester: "Genap", jp: "16 JP (8 Pertemuan)", warna: C.cyan, ikon: "🎬" },
  "9.4": { judul: "Asesmen PTS/PAS/PAT", semester: "Lintas Semester", jp: "4 JP", warna: C.violet, ikon: "📝" },
};

const TAB_INFO: Record<TabKey, { label: string; ikon: string; warna: string; deskripsi: string }> = {
  komponen: { label: "Komponen Modul", ikon: "📋", warna: C.amber, deskripsi: "Informasi umum modul ajar: tujuan, alokasi waktu, pemahaman bermakna" },
  deep_learning: { label: "Aktivitas Deep Learning", ikon: "🧠", warna: C.cyan, deskripsi: "Rangkaian kegiatan Mindful, Meaningful, Joyful, dan Refleksi per pertemuan" },
  asesmen: { label: "Asesmen & Penilaian", ikon: "📊", warna: C.magenta, deskripsi: "Instrumen asesmen formatif dan sumatif beserta bobotnya" },
  glosarium: { label: "Glosarium", ikon: "📖", warna: C.violet, deskripsi: "Istilah-istilah penting dalam seni musik dan teknologi musik" },
  lampiran: { label: "Lampiran Digital", ikon: "📎", warna: C.green, deskripsi: "Komponen pendukung dalam format digital" },
};

const FASE_HUE: Record<string, string> = {
  Mindful: C.cyan, Meaningful: C.amber, Joyful: C.green, Refleksi: C.violet,
  "Joyful & Meaningful": C.lime,
};

interface DataItem { [key: string]: string; }

export default function ModulAjarPage() {
  const [bab, setBab] = useState<BabKey>("9.1");
  const [activeTab, setActiveTab] = useState<TabKey>("komponen");
  const [data, setData] = useState<Record<TabKey, DataItem[]>>({ komponen: [], deep_learning: [], asesmen: [], glosarium: [], lampiran: [] });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterPertemuan, setFilterPertemuan] = useState("Semua");
  const [filterFase, setFilterFase] = useState("Semua");
  const [filterKategori, setFilterKategori] = useState("Semua");

  const muat = useCallback(async () => {
    setLoading(true); setErr(null);
    try {
      const tabs: TabKey[] = ["komponen", "deep_learning", "asesmen", "glosarium", "lampiran"];
      const results = await Promise.all(
        tabs.map(async (tab) => {
          const response = await fetch(`/api/modul?tab=${tab}`, { cache: "no-store" });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const json = await response.json();
          if (json.error) throw new Error(json.error);
          return { tab, items: (json.data ?? []) as DataItem[] };
        })
      );
      const newData = { komponen: [], deep_learning: [], asesmen: [], glosarium: [], lampiran: [] } as Record<TabKey, DataItem[]>;
      results.forEach((r) => { newData[r.tab] = r.items; });
      setData(newData);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal memuat data modul");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void muat(); }, [muat]);

  // Filter data per bab terpilih
  const isBabMatch = (d: DataItem) => {
    const s = JSON.stringify(d);
    return s.includes(`Modul ${bab}`) || s.includes(`9.${bab.split(".")[1]}`) || true; // fallback
  };

  const komponenFiltered = data.komponen.filter((d) => d["Komponen"]?.includes(bab) || !d["Komponen"]?.match(/Modul 9\.\d/));
  const deepLearningFiltered = data.deep_learning.filter((d) => d["Pertemuan"]?.includes(bab));
  const asesmenFiltered = data.asesmen.filter((d) => d["Jenis Asesmen"]?.includes(bab));

  const pertemuanList = ["Semua", ...Array.from(new Set(deepLearningFiltered.map((d) => d["Pertemuan"]).filter(Boolean)))];
  const faseList = ["Semua", ...Array.from(new Set(deepLearningFiltered.map((d) => d["Fase Deep Learning"]).filter(Boolean)))];
  const kategoriList = ["Semua", ...Array.from(new Set(data.glosarium.map((d) => d["Kategori"]).filter(Boolean)))];

  const q = search.trim().toLowerCase();
  const filteredData = (() => {
    if (activeTab === "komponen") return komponenFiltered.filter((d) => !q || Object.values(d).some((v) => v.toLowerCase().includes(q)));
    if (activeTab === "deep_learning") return deepLearningFiltered.filter((d) => {
      const matchSearch = !q || Object.values(d).some((v) => v.toLowerCase().includes(q));
      const matchPertemuan = filterPertemuan === "Semua" || d["Pertemuan"] === filterPertemuan;
      const matchFase = filterFase === "Semua" || d["Fase Deep Learning"] === filterFase;
      return matchSearch && matchPertemuan && matchFase;
    });
    if (activeTab === "asesmen") return asesmenFiltered.filter((d) => !q || Object.values(d).some((v) => v.toLowerCase().includes(q)));
    if (activeTab === "glosarium") return data.glosarium.filter((d) => {
      const matchSearch = !q || Object.values(d).some((v) => v.toLowerCase().includes(q));
      const matchKategori = filterKategori === "Semua" || d["Kategori"] === filterKategori;
      return matchSearch && matchKategori;
    });
    if (activeTab === "lampiran") return data.lampiran.filter((d) => !q || Object.values(d).some((v) => v.toLowerCase().includes(q)));
    return [];
  })();

  const ctl: React.CSSProperties = { background: C.void, border: `1px solid ${C.line2}`, color: C.ink, borderRadius: 8, padding: "8px 12px", fontSize: 12.5, fontWeight: 600 };
  const btn: React.CSSProperties = { ...ctl, cursor: "pointer", background: C.strip, fontWeight: 700 };

  const info = BAB_INFO[bab];

  return (
    <div style={{ minHeight: "100vh", color: C.ink, fontFamily: "system-ui, sans-serif", background: `radial-gradient(1000px 520px at 6% -12%, rgba(167,139,250,.22), transparent 62%), ${C.stage}`, padding: "20px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <Link href="/perangkat-ajar" style={{ color: C.violet, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Perangkat Ajar</Link>
        <span style={{ fontSize: 21, fontWeight: 900, color: C.violet }}>🎬 MODUL AJAR</span>
        <span style={{ marginLeft: "auto", fontSize: 11, color: C.dim }}>Kurikulum Merdeka • Fase D • Kelas IX</span>
      </div>

      {/* PEMILIH BAB */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16, padding: 12, background: C.desk, borderRadius: 12, border: `1px solid ${C.line}`, alignItems: "center" }}>
        <span style={{ fontSize: 11, color: C.dim, fontWeight: 900, letterSpacing: 0.6 }}>PILIH MODUL:</span>
        {(Object.keys(BAB_INFO) as BabKey[]).map((key) => {
          const b = BAB_INFO[key];
          const isActive = bab === key;
          return (
            <button key={key} onClick={() => { setBab(key); setFilterPertemuan("Semua"); setFilterFase("Semua"); }}
              style={{
                padding: "8px 14px", borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 12,
                background: isActive ? b.warna : C.strip,
                color: isActive ? "#08041a" : C.ink,
                border: `1px solid ${isActive ? b.warna : C.line2}`,
                display: "flex", alignItems: "center", gap: 6,
              }}>
              <span style={{ fontSize: 14 }}>{b.ikon}</span>
              Modul {key}
            </button>
          );
        })}
        <Link href="/modul/cetak" style={{ ...btn, marginLeft: "auto", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6, background: C.green, color: "#042b1c", border: 0, padding: "9px 16px", fontWeight: 900 }}>
          🖨️ Cetak Modul A4
        </Link>
      </div>

      {/* HERO DOKUMEN */}
      <div style={{ background: `linear-gradient(135deg, ${info.warna}20, ${C.cyan}10)`, border: `1px solid ${info.warna}40`, borderRadius: 14, padding: 20, marginBottom: 20 }}>
        <div style={{ fontSize: 11, color: info.warna, fontWeight: 900, letterSpacing: 1, marginBottom: 6 }}>
          MODUL {bab} • SEMESTER {info.semester.toUpperCase()} • {info.jp}
        </div>
        <h1 style={{ margin: "0 0 8px 0", fontSize: 24, fontWeight: 900, color: C.ink }}>
          {info.ikon} {info.judul}
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: C.mute, lineHeight: 1.6, maxWidth: 900 }}>
          Pendekatan: Pembelajaran Mendalam (Deep Learning) — Berkesadaran, Bermakna, Menggembirakan.
        </p>
      </div>

      {/* TAB INTERNAL */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16, padding: 10, background: C.desk, borderRadius: 12, border: `1px solid ${C.line}` }}>
        {(Object.keys(TAB_INFO) as TabKey[]).map((key) => {
          const t = TAB_INFO[key];
          const isActive = activeTab === key;
          return (
            <button key={key} onClick={() => setActiveTab(key)}
              style={{
                padding: "10px 14px", borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 12,
                background: isActive ? t.warna : C.strip,
                color: isActive ? "#08041a" : C.ink,
                border: `1px solid ${isActive ? t.warna : C.line2}`,
                display: "flex", alignItems: "center", gap: 6,
              }}>
              <span style={{ fontSize: 15 }}>{t.ikon}</span>
              {t.label}
            </button>
          );
        })}
      </div>

      {/* INFO BAR */}
      <div style={{ padding: 10, background: `${TAB_INFO[activeTab].warna}15`, border: `1px solid ${TAB_INFO[activeTab].warna}40`, borderRadius: 8, marginBottom: 14, fontSize: 12, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <span><b style={{ color: TAB_INFO[activeTab].warna }}>{TAB_INFO[activeTab].ikon} {TAB_INFO[activeTab].label}:</b> <span style={{ color: C.mute }}>{TAB_INFO[activeTab].deskripsi}</span></span>
        <span style={{ color: C.dim, fontSize: 11 }}>{filteredData.length} item</span>
      </div>

      {/* FILTER BAR */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Cari dalam modul..." style={{ ...ctl, minWidth: 220 }} />
        {activeTab === "deep_learning" && (
          <>
            <select value={filterPertemuan} onChange={(e) => setFilterPertemuan(e.target.value)} style={ctl}>
              {pertemuanList.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <select value={filterFase} onChange={(e) => setFilterFase(e.target.value)} style={ctl}>
              {faseList.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </>
        )}
        {activeTab === "glosarium" && (
          <select value={filterKategori} onChange={(e) => setFilterKategori(e.target.value)} style={ctl}>
            {kategoriList.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        )}
        <button onClick={() => void muat()} style={btn}>♻️ Muat</button>
        <button onClick={() => { setSearch(""); setFilterPertemuan("Semua"); setFilterFase("Semua"); setFilterKategori("Semua"); }} style={btn}>✕ Reset</button>
      </div>

      {/* CONTENT */}
      {loading && <div style={{ color: C.mute, padding: 32, textAlign: "center" }}>Memuat data modul dari Google Sheet...</div>}
      {err && <div style={{ padding: 16, background: "#3a1220", border: `1px solid ${C.red}`, borderRadius: 10, color: C.red }}>❌ {err}</div>}

      {!loading && !err && filteredData.length === 0 && (
        <div style={{ padding: 32, textAlign: "center", color: C.dim, background: C.desk, borderRadius: 12, border: `1px solid ${C.line}` }}>
          Tidak ada data untuk Modul {bab} pada tab ini. Pastikan tab Google Sheet sudah terisi dengan prefix "Modul {bab}".
        </div>
      )}

      {!loading && !err && filteredData.length > 0 && (
        <div style={{ display: "grid", gap: 12 }}>
          {activeTab === "komponen" && filteredData.map((d, i) => (
            <div key={i} style={{ background: C.desk, border: `1px solid ${C.line}`, borderRadius: 10, padding: 16, display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
              <div style={{ minWidth: 200, fontSize: 13, fontWeight: 800, color: info.warna }}>{d["Komponen"]}</div>
              <div style={{ flex: 1, fontSize: 13, color: C.ink, lineHeight: 1.6 }}>{d["Deskripsi"]}</div>
            </div>
          ))}

          {activeTab === "deep_learning" && (() => {
            const grouped = filteredData.reduce((acc, item) => {
              const p = item["Pertemuan"] || "Lainnya";
              if (!acc[p]) acc[p] = [];
              acc[p].push(item);
              return acc;
            }, {} as Record<string, DataItem[]>);
            return Object.entries(grouped).map(([pertemuan, items]) => (
              <div key={pertemuan} style={{ background: C.desk, border: `1px solid ${C.line}`, borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 15, fontWeight: 900, color: C.cyan, marginBottom: 12, paddingBottom: 8, borderBottom: `1px solid ${C.line}` }}>🎯 {pertemuan}</div>
                <div style={{ display: "grid", gap: 8 }}>
                  {items.map((act, i) => {
                    const fase = act["Fase Deep Learning"];
                    const hue = FASE_HUE[fase] ?? C.dim;
                    return (
                      <div key={i} style={{ display: "grid", gridTemplateColumns: "140px 80px 1fr 160px", gap: 12, padding: 10, background: C.void, borderRadius: 8, alignItems: "center" }}>
                        <span style={{ fontSize: 11, fontWeight: 900, color: hue, padding: "4px 8px", background: `${hue}20`, borderRadius: 6, textAlign: "center" }}>{fase}</span>
                        <span style={{ fontSize: 11, color: C.amber, fontWeight: 700, textAlign: "center" }}>⏱️ {act["Durasi"]}</span>
                        <span style={{ fontSize: 12, color: C.ink, lineHeight: 1.5 }}>{act["Aktivitas Pembelajaran"]}</span>
                        <span style={{ fontSize: 11, color: C.mute, fontStyle: "italic", textAlign: "right" }}>{act["Metode/Strategi"]}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ));
          })()}

          {activeTab === "asesmen" && filteredData.map((d, i) => {
            const isFormatif = d["Jenis Asesmen"]?.includes("Formatif");
            const hue = isFormatif ? C.cyan : C.magenta;
            return (
              <div key={i} style={{ background: C.desk, border: `1px solid ${hue}40`, borderRadius: 10, padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 900, color: hue, padding: "3px 10px", background: `${hue}20`, borderRadius: 999 }}>{d["Jenis Asesmen"]}</span>
                  <span style={{ fontSize: 14, fontWeight: 900, color: C.amber }}>{d["Bobot"]}</span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.ink, marginBottom: 4 }}>{d["Instrumen"]}</div>
                <div style={{ fontSize: 12, color: C.mute, lineHeight: 1.5 }}>{d["Kriteria Penilaian"]}</div>
              </div>
            );
          })}

          {activeTab === "glosarium" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 10 }}>
              {filteredData.map((d, i) => (
                <div key={i} style={{ background: C.desk, border: `1px solid ${C.line}`, borderRadius: 10, padding: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <span style={{ fontSize: 14, fontWeight: 900, color: C.violet }}>{d["Istilah"]}</span>
                    <span style={{ fontSize: 10, color: C.dim, padding: "2px 8px", background: C.void, borderRadius: 999 }}>{d["Kategori"]}</span>
                  </div>
                  <div style={{ fontSize: 12, color: C.mute, lineHeight: 1.5 }}>{d["Definisi"]}</div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "lampiran" && filteredData.map((d, i) => (
            <div key={i} style={{ background: C.desk, border: `1px solid ${C.line}`, borderRadius: 10, padding: 14, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <div><div style={{ fontSize: 10, color: C.dim, marginBottom: 4 }}>KOMPONEN</div><div style={{ fontSize: 13, fontWeight: 800, color: C.green }}>{d["Komponen Lampiran"]}</div></div>
              <div><div style={{ fontSize: 10, color: C.dim, marginBottom: 4 }}>FORMAT</div><div style={{ fontSize: 12, color: C.ink }}>{d["Format Digital"]}</div></div>
              <div><div style={{ fontSize: 10, color: C.dim, marginBottom: 4 }}>FITUR APLIKASI</div><div style={{ fontSize: 12, color: C.cyan }}>{d["Fitur Aplikasi yang Direkomendasikan"]}</div></div>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 20, padding: 12, background: C.desk, borderRadius: 10, border: `1px solid ${C.line}`, fontSize: 11, color: C.dim }}>
        💡 <b style={{ color: C.amber }}>Tips:</b> Klik tombol <b style={{ color: C.green }}>🖨️ Cetak Modul A4</b> di kanan atas untuk menghasilkan dokumen resmi siap tanda tangan Kepala Sekolah.
      </div>
    </div>
  );
}
