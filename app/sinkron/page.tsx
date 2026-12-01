"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";

const C = { void:"#08041a", stage:"#0f0824", desk:"#160e33", strip:"#1d1442", line:"#2c1f5c", line2:"#412f86", ink:"#f7f3ff", mute:"#c0b5e4", dim:"#8a7db8", amber:"#ffb020", cyan:"#38bdf8", green:"#34d399", red:"#ff5d6c", warn:"#fbbf24", orange:"#f97316", violet:"#a78bfa", gold:"#facc15" };
const KELAS_LIST = ["9A","9B","9C","9D","9E","9F","9G","9H","9I","9J"];
const KKTP = 76;

interface Row { row:number; rowSiswa:number; no:string; nisn:string; nis:string; nama:string; lp:string; s1:number|null; s2:number|null; asts:number|null; asas:number|null; na:number|null; pred:string; tuntas:boolean; }

const hitungNA = (
  s1: number | null,
  s2: number | null,
  asts: number | null,
  asas: number | null
): number | null => {
  // Rumus Nilai Rapor: NA = (S12*2 + T12) / 3
  const vals = [s1, s2, asts].filter((v): v is number => v !== null);
  if (vals.length < 2) return null;
  const s12 = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  const t12 = asas;
  if (t12 === null) return null;
  const na = (s12 * 2 + t12) / 3;
  return Math.round(na * 10) / 10;
};
const predikat = (na:number|null) => na === null ? "-" : na >= 88 ? "A" : na >= 75 ? "B" : na >= 60 ? "C" : "D";

export default function SinkronPage() {
  const [kelas,setKelas] = useState("9A");
  const [semester,setSemester] = useState<"ganjil"|"genap">("ganjil");
  const [data,setData] = useState<Row[]>([]);
  const [edit,setEdit] = useState<Record<number,{s1:number|null;s2:number|null;asts:number|null;asas:number|null}>>({});
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [pin,setPin] = useState("");
  const [showPin,setShowPin] = useState(false);
  const [msg,setMsg] = useState<string|null>(null);
  const [orientasi,setOrientasi] = useState<"landscape"|"portrait">("landscape");
  const [showCetak,setShowCetak] = useState(false);

  useEffect(() => { try { const s = window.localStorage.getItem("semester"); if (s === "ganjil" || s === "genap") setSemester(s); } catch { return; } }, []);

  const muat = useCallback(async () => {
    setLoading(true); setMsg(null); setEdit({});
    try {
      const res = await fetch(`/api/nilai-siswa?kelas=${kelas}&semester=${semester}`, { cache: "no-store" });
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setData(json.data || []);
    } catch (e) { setMsg(e instanceof Error ? e.message : "Gagal memuat"); }
    finally { setLoading(false); }
  }, [kelas, semester]);
  useEffect(() => { void muat(); }, [muat]);

  const getEdit = (b: Row) => edit[b.row] || { s1:b.s1, s2:b.s2, asts:b.asts, asas:b.asas };
  const setVal = (row:number, key:"s1"|"s2"|"asts"|"asas", v:string) => {
    setEdit((prev) => {
      const base = prev[row] || (() => { const b = data.find((d) => d.row === row)!; return { s1:b.s1, s2:b.s2, asts:b.asts, asas:b.asas }; })();
      const next = { ...base };
      (next as any)[key] = v === "" ? null : Number(v);
      return { ...prev, [row]: next };
    });
  };

  const simpan = async () => {
    setSaving(true);
    try {
      const changes = Object.entries(edit).map(([row, v]) => ({ row: Number(row), ...v }));
      const res = await fetch("/api/nilai-siswa", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ semester, changes, pin }) });
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setShowPin(false); setPin("");
      await muat();
      alert("✅ Tersimpan ke Google Sheet.");
    } catch (e) { alert("❌ " + (e instanceof Error ? e.message : "Gagal menyimpan")); }
    finally { setSaving(false); }
  };

  // ===== DATA FINAL (gabungkan edit + sheet) =====
  const dataFinal = data.map((b) => {
    const e = getEdit(b);
    const na = hitungNA(e.s1, e.s2, e.asts, e.asas);
    return {
      "No": b.no, "NISN": b.nisn, "NIS": b.nis, "Nama": b.nama, "L/P": b.lp,
      "Sumatif 1": e.s1, "Sumatif 2": e.s2, "ASTS": e.asts, "ASAS Praktik": e.asas,
      "NA": na, "Predikat": predikat(na), "Keterangan": na === null ? "-" : na >= KKTP ? "TUNTAS" : "REMEDI",
    };
  });

  // ===== STATISTIK =====
  const naList = dataFinal.map((d) => d["NA"] as number | null).filter((n): n is number => n !== null);
  const rata = naList.length ? Math.round((naList.reduce((a,b)=>a+b,0)/naList.length)*10)/10 : 0;
  const tuntas = naList.filter((n) => n >= KKTP).length;
  const tertinggi = naList.length ? Math.max(...naList) : 0;
  const terendah = naList.length ? Math.min(...naList) : 0;
  const siswaTertinggi = dataFinal.find((d) => d["NA"] === tertinggi);
  const siswaTerendah = dataFinal.find((d) => d["NA"] === terendah);

  // ===== UNDUH EXCEL =====
  const unduhExcel = () => {
    try {
      const ws = XLSX.utils.json_to_sheet(dataFinal);
      ws["!cols"] = [{wch:5},{wch:14},{wch:12},{wch:32},{wch:5},{wch:10},{wch:10},{wch:8},{wch:14},{wch:8},{wch:9},{wch:12}];
      ws["!pageSetup"] = { orientation: orientasi === "landscape" ? "landscape" : "portrait", paperSize: 9 };
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, `Nilai ${kelas} ${semester}`);
      XLSX.writeFile(wb, `Nilai_${kelas}_${semester}_TA2026-2027.xlsx`);
    } catch (e) { alert("❌ Gagal membuat Excel: " + (e instanceof Error ? e.message : "Error")); }
  };

  // ===== UNDUH CSV =====
  const unduhCSV = () => {
    try {
      const header = ["No","NISN","NIS","Nama","L/P","Sumatif 1","Sumatif 2","ASTS","ASAS Praktik","NA","Predikat","Keterangan"];
      const escape = (v: any) => {
        const s = v === null || v === undefined ? "" : String(v);
        return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const rows = dataFinal.map((d) => header.map((h) => escape((d as any)[h])).join(","));
      const csv = "\uFEFF" + [header.join(","), ...rows].join("\r\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Nilai_${kelas}_${semester}_TA2026-2027.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) { alert("❌ Gagal membuat CSV: " + (e instanceof Error ? e.message : "Error")); }
  };

  // ===== CETAK =====
  const cetakData = () => {
    const w = window.open("", "_blank");
    if (!w) { alert("⚠️ Izinkan popup untuk mencetak."); return; }
    const rows = dataFinal.map((d, i) => `
      <tr>
        <td>${i+1}</td>
        <td>${d["NISN"]}</td>
        <td>${d["NIS"]}</td>
        <td>${d["Nama"]}</td>
        <td>${d["L/P"]}</td>
        <td>${d["Sumatif 1"] ?? ""}</td>
        <td>${d["Sumatif 2"] ?? ""}</td>
        <td>${d["ASTS"] ?? ""}</td>
        <td>${d["ASAS Praktik"] ?? ""}</td>
        <td style="font-weight:bold">${d["NA"] ?? ""}</td>
        <td>${d["Predikat"]}</td>
        <td>${d["Keterangan"]}</td>
      </tr>`).join("");
    w.document.write(`<!DOCTYPE html><html><head><title>Nilai ${kelas} ${semester}</title>
      <style>
        @page { size: A4 ${orientasi}; margin: 15mm; }
        body { font-family: Arial, sans-serif; font-size: 11px; }
        h2 { text-align: center; margin: 0 0 4px 0; }
        .info { margin-bottom: 12px; font-size: 10px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #000; padding: 3px 5px; text-align: center; }
        th { background: #f0f0f0; }
        td.nama { text-align: left; text-transform: uppercase; }
        .stats { margin: 10px 0; display: flex; gap: 16px; font-size: 10px; }
        .stats span { background: #f5f5f5; padding: 4px 8px; border-radius: 4px; }
      </style></head><body>
      <h2>DAFTAR NILAI SISWA KELAS ${kelas}</h2>
      <div class="info">Semester: ${semester.toUpperCase()} | Tahun Ajaran: 2026/2027 | Mata Pelajaran: Seni Budaya (Seni Musik) | Orientasi: ${orientasi.toUpperCase()}</div>
      <div class="stats">
        <span><b>Peserta:</b> ${data.length}</span>
        <span><b>Rata-rata NA:</b> ${rata}</span>
        <span><b>Tertinggi:</b> ${tertinggi} (${siswaTertinggi?.["Nama"] || "-"})</span>
        <span><b>Terendah:</b> ${terendah} (${siswaTerendah?.["Nama"] || "-"})</span>
        <span><b>Tuntas KKTP ${KKTP}:</b> ${tuntas}/${naList.length}</span>
      </div>
      <table>
        <thead><tr><th>No</th><th>NISN</th><th>NIS</th><th>Nama</th><th>L/P</th><th>Sumatif 1</th><th>Sumatif 2</th><th>ASTS</th><th>ASAS Praktik</th><th>NA</th><th>Predikat</th><th>Keterangan</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <script>window.onload = () => { window.print(); }</script>
      </body></html>`);
    w.document.close();
  };

  const changedRows = Object.keys(edit).length;
  const thG: React.CSSProperties = { background: C.orange, color:"#fff", padding:"8px 6px", fontSize:11, fontWeight:900, textAlign:"center", border:`1px solid ${C.line}`, position:"sticky", top:0, zIndex:3 };
  const tdS: React.CSSProperties = { padding:4, border:`1px solid ${C.line}`, fontSize:11, color:C.ink, textAlign:"center" };
  const inp: React.CSSProperties = { width:52, background:C.void, border:`1px solid ${C.line2}`, color:C.ink, borderRadius:4, padding:"4px 2px", fontSize:11, textAlign:"center" };
  const btn: React.CSSProperties = { padding:"9px 14px", borderRadius:8, border:0, cursor:"pointer", fontWeight:800, fontSize:12, display:"inline-flex", alignItems:"center", gap:6 };

  return (
    <div style={{ minHeight:"100vh", color:C.ink, fontFamily:"system-ui, sans-serif", background:C.stage, padding:"16px 20px" }}>
      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:14, flexWrap:"wrap" }}>
        <Link href="/" style={{ color:C.violet, textDecoration:"none", fontSize:13, fontWeight:800 }}>← Dashboard</Link>
        <span style={{ fontSize:20, fontWeight:900, color:C.violet }}>📝 EDIT & SINKRON NILAI</span>
        <div style={{ display:"inline-flex", background:C.void, borderRadius:8, border:`1px solid ${C.line2}`, overflow:"hidden" }}>
          <button onClick={() => setSemester("ganjil")} style={{ padding:"6px 12px", background:semester==="ganjil"?C.amber:"transparent", color:semester==="ganjil"?"#08041a":C.ink, border:0, cursor:"pointer", fontWeight:800, fontSize:11 }}>GANJIL</button>
          <button onClick={() => setSemester("genap")} style={{ padding:"6px 12px", background:semester==="genap"?C.amber:"transparent", color:semester==="genap"?"#08041a":C.ink, border:0, cursor:"pointer", fontWeight:800, fontSize:11 }}>GENAP</button>
        </div>
      </div>

      <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:12 }}>
        {KELAS_LIST.map((k) => (
          <button key={k} onClick={() => setKelas(k)} style={{ padding:"7px 14px", borderRadius:8, cursor:"pointer", fontWeight:800, fontSize:12, background:kelas===k?C.amber:C.strip, color:kelas===k?"#08041a":C.ink, border:`1px solid ${kelas===k?C.amber:C.line2}` }}>{k}</button>
        ))}
      </div>

      {/* KARTU STATISTIK */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))", gap:10, marginBottom:12 }}>
        <div style={{ background:C.desk, border:`1px solid ${C.line}`, borderRadius:10, padding:"10px 14px" }}>
          <div style={{ fontSize:10, color:C.dim, fontWeight:700 }}>PESERTA</div>
          <div style={{ fontSize:24, fontWeight:900, color:C.ink }}>{data.length}</div>
        </div>
        <div style={{ background:C.desk, border:`1px solid ${C.line}`, borderRadius:10, padding:"10px 14px" }}>
          <div style={{ fontSize:10, color:C.dim, fontWeight:700 }}>RATA-RATA NA</div>
          <div style={{ fontSize:24, fontWeight:900, color:C.amber }}>{rata}</div>
        </div>
        <div style={{ background:C.desk, border:`1px solid ${C.line}`, borderRadius:10, padding:"10px 14px" }}>
          <div style={{ fontSize:10, color:C.dim, fontWeight:700 }}>TUNTAS KKTP {KKTP}</div>
          <div style={{ fontSize:24, fontWeight:900, color:C.green }}>{tuntas}/{naList.length}</div>
        </div>
        <div style={{ background:C.desk, border:`2px solid ${C.gold}`, borderRadius:10, padding:"10px 14px", boxShadow:`0 0 12px ${C.gold}40` }}>
          <div style={{ fontSize:10, color:C.gold, fontWeight:700 }}>🏆 TERTINGGI</div>
          <div style={{ fontSize:24, fontWeight:900, color:C.gold }}>{tertinggi}</div>
          <div style={{ fontSize:9, color:C.mute, marginTop:2 }}>{siswaTertinggi?.["Nama"] || "-"}</div>
        </div>
        <div style={{ background:C.desk, border:`2px solid ${C.red}`, borderRadius:10, padding:"10px 14px", boxShadow:`0 0 12px ${C.red}40` }}>
          <div style={{ fontSize:10, color:C.red, fontWeight:700 }}>📉 TERENDAH</div>
          <div style={{ fontSize:24, fontWeight:900, color:C.red }}>{terendah}</div>
          <div style={{ fontSize:9, color:C.mute, marginTop:2 }}>{siswaTerendah?.["Nama"] || "-"}</div>
        </div>
      </div>

      {/* TOOLBAR */}
      <div style={{ display:"flex", gap:8, flexWrap:"wrap", alignItems:"center", marginBottom:12, background:C.desk, border:`1px solid ${C.line}`, borderRadius:10, padding:12 }}>
        <span style={{ fontSize:11, fontWeight:800, color:C.mute }}>📥 Unduh:</span>
        <select value={orientasi} onChange={(e) => setOrientasi(e.target.value as "landscape"|"portrait")} style={{ padding:"6px 8px", borderRadius:6, border:`1px solid ${C.line2}`, background:C.void, color:C.ink, fontSize:11, fontWeight:700 }}>
          <option value="landscape">🖼️ Landscape</option>
          <option value="portrait">📄 Portrait</option>
        </select>
        <button onClick={unduhExcel} disabled={loading || data.length === 0} style={{ ...btn, background:`linear-gradient(135deg, #217346, #1a5c38)`, color:"#fff", opacity: loading || data.length === 0 ? 0.4 : 1 }}>📊 Excel</button>
        <button onClick={unduhCSV} disabled={loading || data.length === 0} style={{ ...btn, background:`linear-gradient(135deg, #4a90e2, #2c5aa0)`, color:"#fff", opacity: loading || data.length === 0 ? 0.4 : 1 }}>📄 CSV</button>
        <div style={{ flex:1 }}></div>
        <button onClick={() => setShowCetak(true)} disabled={loading || data.length === 0} style={{ ...btn, background:C.violet, color:"#fff", opacity: loading || data.length === 0 ? 0.4 : 1 }}>🖨️ Cetak</button>
        <button onClick={() => setShowPin(true)} disabled={!changedRows} style={{ ...btn, background:changedRows?C.green:C.strip, color:changedRows?"#042b1c":C.dim, opacity: changedRows ? 1 : 0.5 }}>💾 Simpan ({changedRows})</button>
        <Link href="/rapor" style={{ ...btn, background:C.strip, color:C.ink, border:`1px solid ${C.line2}`, textDecoration:"none" }}>📊 Rapor</Link>
      </div>

      {msg && <div style={{ padding:10, background:"#3a2a12", border:`1px solid ${C.warn}`, borderRadius:8, color:C.warn, fontSize:12, marginBottom:12 }}>⚠️ {msg}</div>}
      {loading && <div style={{ padding:30, textAlign:"center", color:C.dim }}>Memuat kelas {kelas}...</div>}

      {!loading && data.length > 0 && (
        <div style={{ border:`1px solid ${C.line}`, borderRadius:10, overflow:"auto", maxHeight:"calc(100vh - 380px)", background:C.desk }}>
          <table style={{ borderCollapse:"collapse", fontSize:11, minWidth:"max-content" }}>
            <thead>
              <tr>
                <th style={thG}>No</th><th style={thG}>NISN</th><th style={thG}>NIS</th>
                <th style={{...thG, minWidth:230, textAlign:"left", paddingLeft:8}}>Nama Peserta Didik</th>
                <th style={thG}>L/P</th><th style={thG}>Sumatif 1</th><th style={thG}>Sumatif 2</th>
                <th style={thG}>ASTS</th><th style={thG}>ASAS Praktik</th>
                <th style={{...thG, background:C.cyan, color:"#082b3a"}}>NA</th>
                <th style={{...thG, background:C.violet}}>Predikat</th>
                <th style={{...thG, background:C.green, color:"#042b1c"}}>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.map((b) => {
                const e = getEdit(b);
                const na = hitungNA(e.s1,e.s2,e.asts,e.asas);
                const pred = predikat(na);
                const isTuntas = na !== null && na >= KKTP;
                const bg = edit[b.row] ? `${C.amber}12` : C.desk;
                return (
                  <tr key={b.row}>
                    <td style={{...tdS, background:bg, fontWeight:700}}>{b.no}</td>
                    <td style={{...tdS, background:bg, fontSize:10}}>{b.nisn || "-"}</td>
                    <td style={{...tdS, background:bg, fontSize:10}}>{b.nis || "-"}</td>
                    <td style={{...tdS, background:bg, textAlign:"left", textTransform:"uppercase", paddingLeft:8}}>{b.nama}</td>
                    <td style={{...tdS, background:bg}}>{b.lp}</td>
                    <td style={tdS}><input style={inp} type="number" value={e.s1 ?? ""} onChange={(ev) => setVal(b.row,"s1",ev.target.value)} /></td>
                    <td style={tdS}><input style={inp} type="number" value={e.s2 ?? ""} onChange={(ev) => setVal(b.row,"s2",ev.target.value)} /></td>
                    <td style={tdS}><input style={inp} type="number" value={e.asts ?? ""} onChange={(ev) => setVal(b.row,"asts",ev.target.value)} /></td>
                    <td style={tdS}><input style={inp} type="number" value={e.asas ?? ""} onChange={(ev) => setVal(b.row,"asas",ev.target.value)} /></td>
                    <td style={{...tdS, background:`${C.cyan}22`, fontWeight:900, color:C.cyan}}>{na ?? "-"}</td>
                    <td style={{...tdS, background:`${C.violet}22`, fontWeight:900, color:C.violet}}>{pred}</td>
                    <td style={{...tdS, fontWeight:800, color:isTuntas?C.green:C.red, background:isTuntas?`${C.green}18`:`${C.red}18`}}>{na === null ? "-" : isTuntas ? "TUNTAS" : "REMEDI"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL CETAK */}
      {showCetak && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.7)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:50 }}>
          <div style={{ background:C.desk, border:`1px solid ${C.line2}`, borderRadius:14, padding:24, width:380 }}>
            <div style={{ fontSize:16, fontWeight:900, marginBottom:16 }}>🖨️ Pengaturan Cetak</div>
            <div style={{ marginBottom:14 }}>
              <div style={{ fontSize:11, color:C.mute, marginBottom:6 }}>Orientasi Kertas:</div>
              <select value={orientasi} onChange={(e) => setOrientasi(e.target.value as "landscape"|"portrait")} style={{ width:"100%", padding:10, borderRadius:8, border:`1px solid ${C.line2}`, background:C.void, color:C.ink, fontSize:13 }}>
                <option value="landscape">🖼️ Landscape (mendatar) — cocok untuk tabel lebar</option>
                <option value="portrait">📄 Portrait (tegak) — cocok untuk daftar panjang</option>
              </select>
            </div>
            <div style={{ fontSize:11, color:C.dim, marginBottom:16, padding:10, background:C.void, borderRadius:8 }}>
              💡 <b>Landscape</b> recommended untuk {data.length} siswa (12 kolom). <b>Portrait</b> cocok jika ingin mencetak per-siswa dengan detail.
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={() => { cetakData(); setShowCetak(false); }} style={{ flex:1, padding:10, borderRadius:8, border:0, background:C.green, color:"#042b1c", fontWeight:900, cursor:"pointer" }}>✅ Cetak Sekarang</button>
              <button onClick={() => setShowCetak(false)} style={{ flex:1, padding:10, borderRadius:8, background:C.strip, color:C.ink, border:`1px solid ${C.line2}`, cursor:"pointer" }}>Batal</button>
            </div>
          </div>
        </div>
      )}

      {showPin && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.7)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:50 }}>
          <div style={{ background:C.desk, border:`1px solid ${C.line2}`, borderRadius:14, padding:24, width:320 }}>
            <div style={{ fontSize:15, fontWeight:900, marginBottom:12 }}>🔐 Masukkan PIN untuk menyimpan</div>
            <input type="password" value={pin} onChange={(e) => setPin(e.target.value)} style={{ width:"100%", padding:10, borderRadius:8, border:`1px solid ${C.line2}`, background:C.void, color:C.ink, fontSize:14 }} placeholder="PIN" />
            <div style={{ display:"flex", gap:8, marginTop:14 }}>
              <button onClick={() => void simpan()} disabled={saving} style={{ flex:1, padding:10, borderRadius:8, border:0, background:C.green, color:"#042b1c", fontWeight:900, cursor:"pointer" }}>{saving ? "Menyimpan..." : "✅ Simpan"}</button>
              <button onClick={() => setShowPin(false)} style={{ flex:1, padding:10, borderRadius:8, background:C.strip, color:C.ink, border:`1px solid ${C.line2}`, cursor:"pointer" }}>Batal</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
