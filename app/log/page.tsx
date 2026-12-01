"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

const STAMP = "LOG VIEWER 24.11";

interface LogEntry {
  waktu: string;
  pengguna: string;
  aksi: string;
  siswa: string;
  kelas: string;
  kolom: string;
  nilaiLama: string;
  nilaiBaru: string;
}

const C = {
  void: "#08041a", stage: "#0f0824", desk: "#160e33", strip: "#1d1442",
  line: "#2c1f5c", line2: "#412f86", ink: "#f7f3ff", mute: "#c0b5e4", dim: "#8a7db8",
  amber: "#ffb020", cyan: "#38bdf8", magenta: "#f472b6", violet: "#a78bfa",
  lime: "#a3e635", green: "#34d399", red: "#ff5d6c", warn: "#fbbf24",
};

const AKSI_HUE: Record<string, string> = {
  "Ubah Nilai": "#ffb020",
  "Ubah ASAS Praktik": "#f472b6",
  "Ubah Absensi": "#38bdf8",
};

export default function LogViewerPage() {
  const [data, setData] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [cari, setCari] = useState("");
  const [kelas, setKelas] = useState("semua");
  const [aksi, setAksi] = useState("semua");
  const [tanggal, setTanggal] = useState("");
  const [narrow, setNarrow] = useState(false);
  const toastT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<{ teks: string; kind: "ok" | "err" | "info" } | null>(null);

  const bilang = useCallback((teks: string, kind: "ok" | "err" | "info" = "ok") => {
    setToast({ teks, kind });
    if (toastT.current) clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const muat = useCallback(async () => {
    setLoading(true); setErr(null);
    try {
      const r = await fetch("/api/log", { cache: "no-store" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      if (j && j.error) throw new Error(String(j.error));
      setData(j.data ?? []);
    } catch (e) { setErr(e instanceof Error ? e.message : "Gagal memuat log"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void muat(); }, [muat]);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const on = () => setNarrow(mq.matches);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  useEffect(() => () => { if (toastT.current) clearTimeout(toastT.current); }, []);

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return data.filter((d) => {
      const cocokNama = !q || d.siswa.toLowerCase().includes(q);
      const cocokKelas = kelas === "semua" || d.kelas === kelas;
      const cocokAksi = aksi === "semua" || d.aksi === aksi;
      const cocokTanggal = !tanggal || d.waktu.includes(tanggal);
      return cocokNama && cocokKelas && cocokAksi && cocokTanggal;
    });
  }, [data, cari, kelas, aksi, tanggal]);

  const statistik = useMemo(() => {
    const total = data.length;
    const today = new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" });
    const hariIni = data.filter((d) => d.waktu.includes(today)).length;
    return {
      total, hariIni,
      nilai: data.filter((d) => d.aksi === "Ubah Nilai").length,
      absensi: data.filter((d) => d.aksi === "Ubah Absensi").length,
      praktik: data.filter((d) => d.aksi === "Ubah ASAS Praktik").length,
    };
  }, [data]);

  const kelasList = useMemo(() => Array.from(new Set(data.map((d) => d.kelas).filter((k) => k))).sort(), [data]);
  const aksiList = useMemo(() => Array.from(new Set(data.map((d) => d.aksi).filter((a) => a))).sort(), [data]);

  const ekspor = () => {
    const head = ["Waktu", "Pengguna", "Aksi", "Siswa", "Kelas", "Kolom", "Nilai Lama", "Nilai Baru"];
    const body = daftar.map((d) => [d.waktu, d.pengguna, d.aksi, d.siswa, d.kelas, d.kolom, d.nilaiLama, d.nilaiBaru]);
    const csv = [head, ...body].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `log-sinkron-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    bilang(`📤 ${daftar.length} baris log diekspor`);
  };

  const ctl: React.CSSProperties = { background: C.void, border: `1px solid ${C.line2}`, color: C.ink, borderRadius: 8, padding: "7px 10px", fontSize: 12.5, fontWeight: 600 };
  const btn: React.CSSProperties = { ...ctl, cursor: "pointer", background: C.strip, fontWeight: 700 };

  return (
    <>
      <style>{`
        .lg-root{min-height:100vh;color:${C.ink};font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
          background:radial-gradient(1000px 520px at 6% -12%, rgba(167,139,250,.22), transparent 62%),
            radial-gradient(820px 460px at 98% -4%, rgba(56,189,248,.16), transparent 60%),
            radial-gradient(760px 520px at 46% 118%, rgba(52,211,153,.12), transparent 62%),${C.stage};}
        .lg-top{position:sticky;top:0;z-index:40;padding:12px 18px;
          background:linear-gradient(180deg,rgba(8,4,26,.97),rgba(15,8,36,.93));
          border-bottom:1px solid ${C.line2};backdrop-filter:blur(12px)}
        .lg-scroll{overflow:auto;scrollbar-width:thin;scrollbar-color:${C.violet} ${C.desk}}
        .lg-scroll::-webkit-scrollbar{width:12px;height:12px}
        .lg-scroll::-webkit-scrollbar-track{background:${C.desk};border-radius:12px}
        .lg-scroll::-webkit-scrollbar-thumb{border-radius:12px;border:3px solid ${C.desk};background:linear-gradient(120deg,${C.violet},${C.magenta})}
        .lg-b{transition:transform .14s ease}
        .lg-b:hover{transform:translateY(-1px)}
        .lg-row:hover{background:rgba(167,139,250,.08)}
        @keyframes lgToast{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:none}}
        .lg-toast{animation:lgToast .2s ease-out}
      `}</style>
      <div className="lg-root">
        <div className="lg-top">
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <Link href="/" className="lg-b" style={{ color: C.violet, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Dashboard</Link>
            <span style={{ fontSize: 21, fontWeight: 900, color: C.violet }}>📜 LOG AUDIT</span>
            <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
              <button className="lg-b" onClick={ekspor} style={btn}>📤 Ekspor CSV</button>
              <button className="lg-b" onClick={() => { void muat(); bilang("🔄 Log disegarkan", "info"); }} style={btn}>♻️ Muat ulang</button>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
            {[
              { l: "Total Log", v: String(statistik.total), c: C.ink },
              { l: "Hari Ini", v: String(statistik.hariIni), c: C.amber },
              { l: "Ubah Nilai", v: String(statistik.nilai), c: "#ffb020" },
              { l: "Ubah Absensi", v: String(statistik.absensi), c: "#38bdf8" },
              { l: "Ubah Praktik", v: String(statistik.praktik), c: "#f472b6" },
            ].map((s) => (
              <div key={s.l} style={{ background: C.desk, border: `1px solid ${C.line}`, borderRadius: 12, padding: "9px 16px", minWidth: 110 }}>
                <div style={{ fontSize: 11, color: C.dim }}>{s.l}</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: s.c }}>{s.v}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="🔍 cari nama…" style={{ ...ctl, minWidth: 180 }} />
            <select value={kelas} onChange={(e) => setKelas(e.target.value)} style={ctl}>
              <option value="semua">Semua Kelas</option>
              {kelasList.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <select value={aksi} onChange={(e) => setAksi(e.target.value)} style={ctl}>
              <option value="semua">Semua Aksi</option>
              {aksiList.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
            <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} style={ctl} />
            {(cari || kelas !== "semua" || aksi !== "semua" || tanggal) && (
              <button className="lg-b" onClick={() => { setCari(""); setKelas("semua"); setAksi("semua"); setTanggal(""); }} style={btn}>✕ Reset</button>
            )}
          </div>
          <div style={{ marginTop: 8, fontSize: 12.5, color: C.mute }}>
            📋 Menampilkan <b style={{ color: C.violet }}>{daftar.length}</b> dari <b>{data.length}</b> rekaman
          </div>
        </div>
        <div className="lg-scroll" style={{ padding: 16 }}>
          {loading && <div style={{ color: C.mute, padding: 20 }}>Memuat log…</div>}
          {err && <div style={{ padding: 14, borderRadius: 11, background: "#3a1220", border: `1px solid ${C.red}` }}>❌ {err}</div>}
          {!loading && !err && (
            <div style={{ borderRadius: 13, border: `1px solid ${C.line}`, background: "rgba(22,14,51,.62)", overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, minWidth: narrow ? 0 : 900 }}>
                <thead>
                  <tr style={{ background: C.strip }}>
                    {["WAKTU", "PENGGUNA", "AKSI", "SISWA", "KELAS", "KOLOM", "NILAI LAMA", "NILAI BARU"].map((h) => (
                      <th key={h} style={{ padding: "10px 8px", fontSize: 11, color: C.mute }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {daftar.map((d, i) => (
                    <tr key={i} className="lg-row" style={{ borderTop: `1px solid ${C.line}` }}>
                      <td style={{ padding: "7px 8px", fontSize: 11, color: C.dim }}>{d.waktu}</td>
                      <td style={{ padding: "7px 8px", fontSize: 11 }}>{d.pengguna}</td>
                      <td style={{ padding: "7px 8px" }}>
                        <span style={{ padding: "3px 8px", borderRadius: 999, fontSize: 10.5, fontWeight: 800, color: "#08131a", background: AKSI_HUE[d.aksi] ?? C.violet }}>{d.aksi}</span>
                      </td>
                      <td style={{ padding: "7px 8px", fontWeight: 700 }}>{d.siswa}</td>
                      <td style={{ padding: "7px 8px", fontWeight: 900, color: C.cyan }}>{d.kelas}</td>
                      <td style={{ padding: "7px 8px", color: C.mute }}>{d.kolom}</td>
                      <td style={{ padding: "7px 8px", fontWeight: 800, color: C.red }}>{d.nilaiLama}</td>
                      <td style={{ padding: "7px 8px", fontWeight: 800, color: C.green }}>{d.nilaiBaru}</td>
                    </tr>
                  ))}
                  {daftar.length === 0 && <tr><td colSpan={8} style={{ padding: 24, textAlign: "center", color: C.dim }}>Tidak ada log yang cocok.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {toast && (
          <div className="lg-toast" style={{ position: "fixed", right: 18, bottom: 76, zIndex: 90, padding: "13px 17px", borderRadius: 12, fontSize: 13, fontWeight: 700, color: C.ink, background: toast.kind === "ok" ? "#0f3d2e" : "#3a1220", border: `1px solid ${toast.kind === "ok" ? C.green : C.red}` }}>{toast.teks}</div>
        )}
      </div>
    </>
  );
}
