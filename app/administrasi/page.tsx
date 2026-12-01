"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const C = { stage: "#0f0824", desk: "#160e33", strip: "#1d1442", line: "#2c1f5c", line2: "#412f86", ink: "#f7f3ff", mute: "#c0b5e4", dim: "#8a7db8", amber: "#ffb020", cyan: "#38bdf8", green: "#34d399", violet: "#a78bfa", warn: "#fbbf24" };

export default function AdministrasiPage() {
  const [headers, setHeaders] = useState<string[]>([]);
  const [data, setData] = useState<Array<Record<string, string>>>([]);
  const [warning, setWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const muat = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/administrasi", { cache: "no-store" });
      const json = await res.json();
      setHeaders(json.headers || []);
      setData(json.data || []);
      setWarning(json.warning || null);
    } catch { setWarning("Gagal memuat data administrasi."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void muat(); }, [muat]);

  const kartu = [
    { ikon: "📚", label: "Perangkat Ajar", desk: "CP, ATP, Prota, Promes", href: "/perangkat-ajar", warna: C.green },
    { ikon: "🎵", label: "Modul Ajar", desk: "Modul 9.1 - 9.4 Deep Learning", href: "/modul", warna: C.amber },
    { ikon: "🖨️", label: "Cetak Perangkat", desk: "Dokumen A4 resmi bertanda tangan", href: "/perangkat-ajar/cetak", warna: C.cyan },
    { ikon: "📑", label: "Cetak Modul", desk: "Modul lengkap format A4", href: "/modul/cetak", warna: C.violet },
  ];

  return (
    <div style={{ minHeight: "100vh", color: C.ink, fontFamily: "system-ui, sans-serif", background: C.stage, padding: "20px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <Link href="/" style={{ color: C.violet, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Dashboard</Link>
        <span style={{ fontSize: 21, fontWeight: 900, color: C.violet }}>🗂️ ADMINISTRASI MENGAJAR</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 24 }}>
        {kartu.map((k) => (
          <Link key={k.href} href={k.href} style={{ textDecoration: "none" }}>
            <div style={{ background: C.desk, border: `1px solid ${k.warna}40`, borderRadius: 12, padding: 18, height: "100%" }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>{k.ikon}</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: k.warna, marginBottom: 4 }}>{k.label}</div>
              <div style={{ fontSize: 11, color: C.dim }}>{k.desk}</div>
            </div>
          </Link>
        ))}
      </div>

      {warning && (
        <div style={{ padding: 12, background: "#3a2a12", border: `1px solid ${C.warn}`, borderRadius: 10, color: C.warn, fontSize: 12, marginBottom: 16 }}>
          ⚠️ {warning} Buat tab bernama <b>ADMINISTRASI</b> di Google Sheet jika ingin menampilkan tabel di bawah.
        </div>
      )}

      {loading && <div style={{ padding: 24, textAlign: "center", color: C.dim }}>Memuat...</div>}

      {!loading && data.length > 0 && (
        <div style={{ border: `1px solid ${C.line}`, borderRadius: 12, overflow: "auto", background: C.desk }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: C.strip }}>
                {headers.map((h) => <th key={h} style={{ padding: "10px 8px", fontSize: 11, color: C.amber, textAlign: "left", whiteSpace: "nowrap" }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={i} style={{ borderTop: `1px solid ${C.line}` }}>
                  {headers.map((h) => <td key={h} style={{ padding: "8px", color: C.ink, verticalAlign: "top" }}>{d[h] || "-"}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
