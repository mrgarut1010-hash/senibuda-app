"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import PinGate from "@/components/PinGate";

const STAMP = "ABSENSI 24.11-SEM";
type Status = "Hadir" | "Sakit" | "Izin" | "Alpha";
type Semester = "ganjil" | "genap";
const STATUS: Status[] = ["Hadir", "Sakit", "Izin", "Alpha"];
const HUE: Record<Status, string> = { Hadir: "#34d399", Sakit: "#fbbf24", Izin: "#38bdf8", Alpha: "#ff5d6c" };
const KELAS = ["9A", "9B", "9C", "9D", "9E", "9F", "9G", "9H", "9I", "9J"];

interface Row { tanggal: string; kelas: string; no: number | null; nama: string; lp: "L" | "P"; status: string; idx: number }
interface SiswaKelas { nama: string; lp: "L" | "P"; no: number | null }

const C = {
  void: "#08041a", stage: "#0f0824", desk: "#160e33", strip: "#1d1442",
  line: "#2c1f5c", line2: "#412f86", ink: "#f7f3ff", mute: "#c0b5e4", dim: "#8a7db8",
  amber: "#ffb020", cyan: "#38bdf8", magenta: "#f472b6", violet: "#a78bfa",
  lime: "#a3e635", green: "#34d399", red: "#ff5d6c", warn: "#fbbf24",
};

function txt(c: unknown): string {
  if (!c || typeof c !== "object") return "";
  const o = c as { f?: unknown; v?: unknown };
  return String(o.f ?? o.v ?? "").trim();
}
function iso(d: unknown): string {
  const s = txt(d);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (m) {
    const a = Number(m[1]); const b = Number(m[2]);
    let y = Number(m[3]); if (y < 100) y += 2000;
    const mo = a > 12 ? b : a; const da = a > 12 ? a : b;
    return `${y}-${String(mo).padStart(2, "0")}-${String(da).padStart(2, "0")}`;
  }
  return s;
}
const keyOf = (kelas: string, tanggal: string, nama: string) => `${kelas}|${tanggal}|${nama}`;

export default function AbsensiSyncPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [semester, setSemester] = useState<Semester>("ganjil");
  const [kelas, setKelas] = useState("9A");
  const [tanggal, setTanggal] = useState("");
  const [tanggalBaru, setTanggalBaru] = useState("");
  const [pakaiBaru, setPakaiBaru] = useState(false);
  const [cari, setCari] = useState("");
  const [mode, setMode] = useState<"pertemuan" | "rekap">("pertemuan");
  const [narrow, setNarrow] = useState(false);

  const [draf, setDraf] = useState<Record<string, Status>>({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [toast, setToast] = useState<{ teks: string; kind: "ok" | "err" | "info" } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ nama: string; prev: string }[][]>([]);
  const [link, setLink] = useState<"cek" | "on" | "off">("cek");
  const [pin, setPin] = useState<string | null>(null);

  const toastT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef<() => void>(() => undefined);

  const bilang = useCallback((teks: string, kind: "ok" | "err" | "info" = "ok") => {
    setToast({ teks, kind });
    if (toastT.current) clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const muat = useCallback(async () => {
    setLoading(true); setErr(null);
    try {
      const response = await fetch(`/api/absensi?semester=${semester}`, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();
      if (json && json.error) throw new Error(String(json.error));
      const cols: Array<{ label?: string }> = (json && json.table && json.table.cols) || [];
      const raw: Array<{ c?: unknown[] }> = (json && json.table && json.table.rows) || [];
      const ix = { t: 1, k: 2, no: 4, n: 5, lp: 6, st: 7 };
      cols.forEach((c, i) => {
        const h = String((c && c.label) || "").toLowerCase().trim();
        if (!h) return;
        if (h === "tanggal") ix.t = i;
        else if (h.includes("kelas")) ix.k = i;
        else if (h === "no") ix.no = i;
        else if (h === "nama") ix.n = i;
        else if (h === "l/p" || h === "lp") ix.lp = i;
        else if (h.includes("status")) ix.st = i;
      });
      const list: Row[] = [];
      raw.forEach((row, i) => {
        const c: unknown[] = (row && row.c) || [];
        const nama = txt(c[ix.n]);
        const k = txt(c[ix.k]).toUpperCase().replace(/\s+/g, "");
        const t = iso(c[ix.t]);
        if (!nama || !/^9[A-J]$/.test(k) || !t) return;
        const noRaw = Number(txt(c[ix.no]));
        list.push({
          tanggal: t, kelas: k, no: Number.isFinite(noRaw) ? noRaw : null,
          nama, lp: txt(c[ix.lp]).toUpperCase() === "P" ? "P" : "L",
          status: txt(c[ix.st]), idx: i + 2,
        });
      });
      setRows(list);
      setTanggal((p) => {
        const dates = Array.from(new Set(list.filter((x) => x.kelas === kelas).map((x) => x.tanggal))).sort().reverse();
        return p && dates.includes(p) ? p : dates[0] ?? "";
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal memuat absensi");
    } finally { setLoading(false); }
  }, [kelas, semester]);

  const cekLink = useCallback(async () => {
    setLink("cek");
    try {
      const response = await fetch(`/api/sync-status?semester=${semester}`, { cache: "no-store" });
      const json = await response.json();
      setLink(response.ok && json && json.ok !== false ? "on" : "off");
    } catch { setLink("off"); }
  }, [semester]);

  useEffect(() => { void muat(); void cekLink(); }, [muat, cekLink]);

  useEffect(() => {
    try {
      const s = window.localStorage.getItem("semester");
      if (s === "ganjil" || s === "genap") setSemester(s);
    } catch { return; }
  }, []);

  const gantiSemester = (s: Semester) => {
    setSemester(s);
    try { window.localStorage.setItem("semester", s); } catch { return; }
    bilang(`🔄 Beralih ke semester ${s.toUpperCase()}`, "info");
  };

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => () => {
    if (toastT.current) clearTimeout(toastT.current);
    if (flashT.current) clearTimeout(flashT.current);
  }, []);

  const tanggalAktif = pakaiBaru ? tanggalBaru : tanggal;
  const rowsKelas = useMemo(() => rows.filter((r) => r.kelas === kelas), [rows, kelas]);
  const dates = useMemo(() => Array.from(new Set(rowsKelas.map((r) => r.tanggal))).sort().reverse(), [rowsKelas]);
  const roster: SiswaKelas[] = useMemo(() => {
    const m = new Map<string, SiswaKelas>();
    rowsKelas.forEach((r) => {
      const ada = m.get(r.nama);
      if (!ada) m.set(r.nama, { nama: r.nama, lp: r.lp, no: r.no });
      else if (ada.no === null && r.no !== null) m.set(r.nama, { ...ada, no: r.no });
    });
    return Array.from(m.values()).sort((a, b) => (a.no ?? 99) - (b.no ?? 99) || a.nama.localeCompare(b.nama));
  }, [rowsKelas]);

  const statusPada = useCallback((nama: string): string | null => {
    const r = rows.find((x) => x.kelas === kelas && x.tanggal === tanggalAktif && x.nama === nama);
    return r ? r.status : null;
  }, [rows, kelas, tanggalAktif]);

  const efektif = useCallback((nama: string): Status | null => {
    const d = draf[keyOf(kelas, tanggalAktif, nama)];
    if (d) return d;
    const s = statusPada(nama);
    return (STATUS as string[]).includes(s ?? "") ? (s as Status) : null;
  }, [draf, kelas, tanggalAktif, statusPada]);

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return roster.filter((s) => !q || s.nama.toLowerCase().includes(q));
  }, [roster, cari]);

  const dirtyKeys = useMemo(
    () => daftar.filter((s) => {
      const d = draf[keyOf(kelas, tanggalAktif, s.nama)];
      return d !== undefined && d !== statusPada(s.nama);
    }).map((s) => s.nama),
    [daftar, draf, kelas, tanggalAktif, statusPada]
  );

  const rekap = useMemo(() => roster.map((s) => {
    const milik = rowsKelas.filter((r) => r.nama === s.nama);
    const hit = (st: Status) => milik.filter((r) => r.status === st).length;
    const total = milik.length;
    return { ...s, hadir: hit("Hadir"), sakit: hit("Sakit"), izin: hit("Izin"), alpha: hit("Alpha"), total, persen: total ? Math.round((hit("Hadir") / total) * 100) : 0 };
  }), [roster, rowsKelas]);

  const kirim = async (s: SiswaKelas, status: Status) => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (pin) headers["x-write-pin"] = pin;
    const response = await fetch(`/api/update-absensi?semester=${semester}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ tanggal: tanggalAktif, kelas, nama: s.nama, status, lp: s.lp }),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok || (json && json.error)) throw new Error(String((json && json.error) || `HTTP ${response.status}`));
    return json as { sel?: string; appended?: boolean; metode?: string };
  };

  const terapkanLokal = (s: SiswaKelas, status: Status) => {
    setRows((p) => {
      const i = p.findIndex((x) => x.kelas === kelas && x.tanggal === tanggalAktif && x.nama === s.nama);
      if (i >= 0) return p.map((x, xi) => (xi === i ? { ...x, status } : x));
      return [...p, { tanggal: tanggalAktif, kelas, no: s.no, nama: s.nama, lp: s.lp, status, idx: -1 }];
    });
  };

  const simpanSemua = async () => {
    if (!pin) { bilang("🔒 Masukkan PIN dulu di kanan atas untuk menyimpan.", "err"); return; }
    if (busy || dirtyKeys.length === 0) return;
    setBusy(true);
    const targets = daftar.filter((s) => dirtyKeys.includes(s.nama));
    setProgress({ done: 0, total: targets.length });
    const batch: { nama: string; prev: string }[] = [];
    let gagal = 0;
    let lastError = "";
    for (let i = 0; i < targets.length; i++) {
      const s = targets[i];
      const next = draf[keyOf(kelas, tanggalAktif, s.nama)] as Status;
      const prev = statusPada(s.nama) ?? "";
      try {
        await kirim(s, next);
        batch.push({ nama: s.nama, prev });
        terapkanLokal(s, next);
        setDraf((p) => { const c = { ...p }; delete c[keyOf(kelas, tanggalAktif, s.nama)]; return c; });
      } catch (e) {
        gagal++;
        lastError = e instanceof Error ? e.message : "error tidak diketahui";
        console.warn(`[absensi] Gagal simpan ${s.nama}:`, lastError);
      }
      setProgress({ done: i + 1, total: targets.length });
    }
    if (batch.length) setUndo((u) => [...u.slice(-19), batch]);
    setFlash(tanggalAktif);
    if (flashT.current) clearTimeout(flashT.current);
    flashT.current = setTimeout(() => setFlash(null), 1600);
    setProgress(null); setBusy(false);
    if (gagal) bilang(`⚠️ ${batch.length} tersimpan, ${gagal} gagal. Error: ${lastError}`, "err");
    else bilang(`✅ Absensi ${kelas} · ${tanggalAktif} → ${batch.length} siswa tersimpan ke Google Sheet`);
  };

  useEffect(() => { saveRef.current = () => { void simpanSemua(); }; });

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveRef.current(); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const undoLast = async () => {
    if (!pin) { bilang("🔒 Masukkan PIN dulu untuk undo.", "err"); return; }
    const batch = undo[undo.length - 1];
    if (!batch || busy) return;
    setBusy(true);
    try {
      for (const e of [...batch].reverse()) {
        if (!e.prev) continue;
        const s = roster.find((x) => x.nama === e.nama);
        if (!s) continue;
        await kirim(s, e.prev as Status);
        terapkanLokal(s, e.prev as Status);
      }
      setUndo((u) => u.slice(0, -1));
      bilang(`↩️ ${batch.length} status dikembalikan`);
    } catch (e) {
      bilang(`❌ Undo gagal: ${e instanceof Error ? e.message : "kesalahan"}`, "err");
    } finally { setBusy(false); }
  };

  const setStatus = (s: SiswaKelas, st: Status) => {
    setDraf((p) => ({ ...p, [keyOf(kelas, tanggalAktif, s.nama)]: st }));
  };

  const semuaHadir = () => {
    setDraf((p) => {
      const c = { ...p };
      daftar.forEach((s) => { c[keyOf(kelas, tanggalAktif, s.nama)] = "Hadir"; });
      return c;
    });
    bilang(`🟢 Seluruh daftar ditandai Hadir · tekan SIMPAN SEMUA`, "info");
  };

  const ekspor = () => {
    const head = ["No", "Nama", "L/P", "Hadir", "Sakit", "Izin", "Alpha", "Total", "% Hadir"];
    const body = rekap.map((s) => [s.no ?? "", s.nama, s.lp, s.hadir, s.sakit, s.izin, s.alpha, s.total, s.persen]);
    const csv = [head, ...body].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `rekap-absensi-${semester}-${kelas}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    bilang(`📤 Rekap ${kelas} diekspor`);
  };

  const led = link === "on" ? C.green : link === "off" ? C.red : C.amber;
  const ctl: React.CSSProperties = { background: C.void, border: `1px solid ${C.line2}`, color: C.ink, borderRadius: 8, padding: "7px 10px", fontSize: 12.5, fontWeight: 600 };
  const btn: React.CSSProperties = { ...ctl, cursor: "pointer", background: C.strip, fontWeight: 700 };

  return (
    <>
      <style>{`
        .ab-root{min-height:100vh;color:${C.ink};font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
          background:
            radial-gradient(1000px 520px at 6% -12%, rgba(56,189,248,.20), transparent 62%),
            radial-gradient(820px 460px at 98% -4%, rgba(167,139,250,.16), transparent 60%),
            radial-gradient(760px 520px at 46% 118%, rgba(52,211,153,.12), transparent 62%),
            ${C.stage};}
        .ab-top{position:sticky;top:0;z-index:40;padding:12px 18px;
          background:linear-gradient(180deg,rgba(8,4,26,.97),rgba(15,8,36,.93));
          border-bottom:1px solid ${C.line2};backdrop-filter:blur(12px)}
        .ab-scroll{overflow:auto;scrollbar-width:thin;scrollbar-color:${C.cyan} ${C.desk}}
        .ab-scroll::-webkit-scrollbar{width:12px;height:12px}
        .ab-scroll::-webkit-scrollbar-track{background:${C.desk};border-radius:12px}
        .ab-scroll::-webkit-scrollbar-thumb{border-radius:12px;border:3px solid ${C.desk};background:linear-gradient(120deg,${C.cyan},${C.violet})}
        .ab-scroll::-webkit-scrollbar-thumb:hover{background:linear-gradient(120deg,#7dd3fc,#c4b5fd)}
        .ab-scroll::-webkit-scrollbar-corner{background:${C.desk}}
        .ab-b{transition:transform .14s ease,box-shadow .14s ease,background .14s ease,border-color .14s ease}
        .ab-b:hover{transform:translateY(-1px)}
        .ab-b:active{transform:translateY(0)}
        .ab-b:focus-visible{outline:2px solid ${C.cyan};outline-offset:2px}
        .ab-row:hover{background:rgba(56,189,248,.07)}
        @keyframes abToast{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:none}}
        @keyframes abLed{0%,100%{box-shadow:0 0 0 0 rgba(52,211,153,.55)}50%{box-shadow:0 0 0 7px rgba(52,211,153,0)}}
        @keyframes abGlow{0%,100%{box-shadow:0 0 0 0 rgba(52,211,153,.5)}50%{box-shadow:0 0 0 11px rgba(52,211,153,0)}}
        .ab-toast{animation:abToast .2s ease-out}
        @media print{.ab-top,.ab-toast{display:none!important}}
      `}</style>

      <div className="ab-root">
        <div className="ab-top">
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <Link href="/" className="ab-b" style={{ color: C.cyan, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Dashboard</Link>
            <span style={{ fontSize: 21, fontWeight: 900, letterSpacing: 0.6, color: C.cyan }}>📋 SINKRON ABSENSI → GOOGLE SHEET</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 11px", borderRadius: 999, background: C.desk, border: `1px solid ${led}`, fontSize: 11.5, fontWeight: 800 }}>
              <span style={{ width: 8, height: 8, borderRadius: 8, background: led, animation: link === "on" ? "abLed 2.4s infinite" : undefined }} />
              {link === "on" ? "SINKRON AKTIF" : link === "off" ? "TERPUTUS" : "MEMERIKSA…"}
            </span>
            <span style={{ fontSize: 11, color: C.cyan, fontWeight: 900, padding: "4px 10px", borderRadius: 999, background: C.void, border: `1px solid ${C.line2}` }}>
              📅 SEMESTER {semester.toUpperCase()}
            </span>
            {!narrow ? <span style={{ fontSize: 11, color: C.dim }}>{rows.length} baris absensi · {dates.length} pertemuan · {STAMP}</span> : null}
            <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <PinGate onUnlocked={setPin} />
              {dirtyKeys.length > 0 ? (
                <span style={{ fontSize: 11.5, fontWeight: 900, color: C.void, background: C.amber, padding: "4px 10px", borderRadius: 999 }}>{dirtyKeys.length} belum disimpan</span>
              ) : null}
              <button className="ab-b" onClick={() => void undoLast()} disabled={busy || undo.length === 0 || !pin} style={{ ...btn, opacity: undo.length && pin ? 1 : 0.45 }}>↩️ Undo</button>
              <button
                className="ab-b"
                onClick={() => void simpanSemua()}
                disabled={busy || dirtyKeys.length === 0 || !pin}
                title={!pin ? "Buka PIN dulu untuk menyimpan" : "Simpan semua ke Google Sheet"}
                style={{
                  border: 0, cursor: dirtyKeys.length && pin ? "pointer" : "default", borderRadius: 999,
                  padding: "10px 20px", fontWeight: 900, fontSize: 13.5,
                  background: dirtyKeys.length && pin ? `linear-gradient(100deg,${C.green},${C.lime})` : C.strip,
                  color: dirtyKeys.length && pin ? "#042b1c" : C.dim,
                  animation: dirtyKeys.length && pin ? "abGlow 2.2s infinite" : undefined,
                }}
              >
                💾 SIMPAN SEMUA ({dirtyKeys.length})
              </button>
            </div>
          </div>

          <div style={{ marginTop: 9, fontSize: 12.5, fontWeight: 800, color: pin ? C.green : C.amber }}>
            {pin ? "🔓 PIN AKTIF — tombol SIMPAN sudah terbuka, silakan edit & simpan." : "🔒 Masukkan PIN pada kotak di kanan atas, lalu klik BUKA untuk mengaktifkan tombol SIMPAN."}
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 10 }}>
            <div style={{ display: "inline-flex", background: C.void, borderRadius: 8, border: `1px solid ${C.line2}`, overflow: "hidden" }}>
              <button className="ab-b" onClick={() => gantiSemester("ganjil")} style={{ ...btn, background: semester === "ganjil" ? C.cyan : "transparent", color: semester === "ganjil" ? "#04222e" : C.ink, border: 0, borderRadius: 0, padding: "7px 14px" }}>GANJIL</button>
              <button className="ab-b" onClick={() => gantiSemester("genap")} style={{ ...btn, background: semester === "genap" ? C.cyan : "transparent", color: semester === "genap" ? "#04222e" : C.ink, border: 0, borderRadius: 0, padding: "7px 14px" }}>GENAP</button>
            </div>
            <select value={kelas} onChange={(e) => { setKelas(e.target.value); setPakaiBaru(false); }} aria-label="Kelas" style={ctl}>
              {KELAS.map((k) => <option key={k} value={k}>{k} · {roster.length ? (k === kelas ? roster.length : rows.filter((r) => r.kelas === k).length) : 0} siswa</option>)}
            </select>
            <select
              value={pakaiBaru ? "__baru" : tanggal}
              onChange={(e) => {
                if (e.target.value === "__baru") { setPakaiBaru(true); return; }
                setPakaiBaru(false); setTanggal(e.target.value);
              }}
              aria-label="Pertemuan"
              style={ctl}
            >
              {dates.map((d) => <option key={d} value={d}>{d}</option>)}
              <option value="__baru">＋ Pertemuan baru…</option>
            </select>
            {pakaiBaru ? (
              <input type="date" value={tanggalBaru} onChange={(e) => setTanggalBaru(e.target.value)} aria-label="Tanggal pertemuan baru" style={ctl} />
            ) : null}
            <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="🔍 cari nama…" aria-label="Cari nama" style={{ ...ctl, fontWeight: 500, minWidth: 150 }} />
            <button className="ab-b" onClick={() => setMode("pertemuan")} style={{ ...btn, background: mode === "pertemuan" ? C.cyan : C.strip, color: mode === "pertemuan" ? "#04222e" : C.ink }}>🗓️ Per Pertemuan</button>
            <button className="ab-b" onClick={() => setMode("rekap")} style={{ ...btn, background: mode === "rekap" ? C.violet : C.strip, color: mode === "rekap" ? "#1b0f33" : C.ink }}>📊 Rekap</button>
            <button className="ab-b" onClick={semuaHadir} style={btn}>🟢 Tandai semua Hadir</button>
            <button className="ab-b" onClick={ekspor} style={btn}>📤 Ekspor CSV</button>
            <button className="ab-b" onClick={() => { void muat(); void cekLink(); bilang("🔄 Menyegarkan data", "info"); }} style={btn}>♻️ Muat ulang</button>
          </div>

          {progress ? (
            <div style={{ marginTop: 9 }}>
              <div style={{ height: 7, background: C.desk, borderRadius: 6, overflow: "hidden", border: `1px solid ${C.line}` }}>
                <div style={{ width: `${(progress.done / progress.total) * 100}%`, height: "100%", background: `linear-gradient(90deg,${C.green},${C.lime})`, transition: "width .2s" }} />
              </div>
              <div style={{ fontSize: 10.5, color: C.mute, marginTop: 3 }}>Menyimpan {progress.done}/{progress.total} siswa…</div>
            </div>
          ) : null}

          <div style={{ marginTop: 8, fontSize: 12.5, color: C.mute }}>
            ✏️ Klik tombol <b>H / S / I / A</b> pada nama untuk mengubah status pertemuan {tanggalAktif || "(pilih tanggal)"} — perubahan menjadi draf kuning, lalu <b>SIMPAN SEMUA</b> menulisnya ke kolom Status tab ABSENSI. Ctrl+S menyimpan semua.
          </div>
        </div>

        <div className="ab-scroll" style={{ padding: 16 }}>
          {loading ? <div style={{ color: C.mute, padding: 20 }}>Memuat absensi dari Google Sheet…</div> : null}
          {err ? (
            <div style={{ padding: 14, borderRadius: 11, background: "#3a1220", border: `1px solid ${C.red}`, fontSize: 13 }}>
              ❌ {err} — <button className="ab-b" onClick={() => void muat()} style={{ ...btn, padding: "4px 10px" }}>Coba lagi</button>
            </div>
          ) : null}

          {!loading && !err && mode === "pertemuan" ? (
            <div style={{ borderRadius: 13, border: `1px solid ${C.line}`, background: "rgba(22,14,51,.62)", overflow: "hidden" }}>
              <div className="ab-scroll">
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: narrow ? 0 : 760 }}>
                  <thead>
                    <tr style={{ background: C.strip, textAlign: "left" }}>
                      <th style={{ padding: "10px 8px", fontSize: 11, color: C.mute }}>NO</th>
                      <th style={{ padding: "10px 8px", fontSize: 11, color: C.mute }}>NAMA</th>
                      <th style={{ padding: "10px 8px", fontSize: 11, color: C.mute }}>L/P</th>
                      <th style={{ padding: "10px 8px", fontSize: 11, color: C.mute }}>STATUS {tanggalAktif}</th>
                      <th style={{ padding: "10px 8px", fontSize: 11, color: C.mute }}>PILIHAN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {daftar.map((s) => {
                      const ef = efektif(s.nama);
                      const k = keyOf(kelas, tanggalAktif, s.nama);
                      const dirty = draf[k] !== undefined && draf[k] !== statusPada(s.nama);
                      return (
                        <tr key={s.nama} className="ab-row" style={{ borderTop: `1px solid ${C.line}`, background: flash === tanggalAktif && dirty ? "rgba(52,211,153,.12)" : undefined }}>
                          <td style={{ padding: "7px 8px", color: C.dim }}>{s.no ?? "—"}</td>
                          <td style={{ padding: "7px 8px", fontWeight: 700, whiteSpace: "nowrap" }}>
                            {s.nama}
                            {dirty ? <span style={{ marginLeft: 6, fontSize: 9.5, fontWeight: 900, color: C.void, background: C.amber, padding: "1px 6px", borderRadius: 999 }}>DRAF</span> : null}
                          </td>
                          <td style={{ padding: "7px 8px", fontWeight: 900, color: s.lp === "P" ? C.magenta : C.cyan }}>{s.lp}</td>
                          <td style={{ padding: "7px 8px" }}>
                            <span style={{
                              padding: "4px 12px", borderRadius: 999, fontSize: 11.5, fontWeight: 900,
                              color: ef ? "#08131a" : C.dim,
                              background: ef ? HUE[ef] : C.void,
                              border: `1px solid ${ef ? HUE[ef] : C.line2}`,
                            }}>
                              {ef ?? "BELUM ADA"}
                            </span>
                          </td>
                          <td style={{ padding: "7px 8px" }}>
                            <div style={{ display: "inline-flex", gap: 5 }}>
                              {STATUS.map((st) => (
                                <button
                                  key={st}
                                  className="ab-b"
                                  onClick={() => setStatus(s, st)}
                                  aria-label={`${st} untuk ${s.nama}`}
                                  style={{
                                    width: 34, padding: "5px 0", borderRadius: 8, cursor: "pointer",
                                    fontWeight: 900, fontSize: 12,
                                    background: ef === st ? HUE[st] : C.void,
                                    color: ef === st ? "#08131a" : HUE[st],
                                    border: `1px solid ${ef === st ? HUE[st] : C.line2}`,
                                  }}
                                >
                                  {st[0]}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {daftar.length === 0 ? <tr><td colSpan={5} style={{ padding: 24, textAlign: "center", color: C.dim }}>Tidak ada siswa yang cocok.</td></tr> : null}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {!loading && !err && mode === "rekap" ? (
            <div style={{ borderRadius: 13, border: `1px solid ${C.line}`, background: "rgba(22,14,51,.62)", overflow: "hidden" }}>
              <div className="ab-scroll">
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: narrow ? 0 : 720 }}>
                  <thead>
                    <tr style={{ background: C.strip, textAlign: "left" }}>
                      {["NO", "NAMA", "L/P", "HADIR", "SAKIT", "IZIN", "ALPHA", "TOTAL", "% HADIR"].map((h) => (
                        <th key={h} style={{ padding: "10px 8px", fontSize: 11, color: C.mute }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rekap.map((s) => (
                      <tr key={s.nama} className="ab-row" style={{ borderTop: `1px solid ${C.line}` }}>
                        <td style={{ padding: "7px 8px", color: C.dim }}>{s.no ?? "—"}</td>
                        <td style={{ padding: "7px 8px", fontWeight: 700, whiteSpace: "nowrap" }}>{s.nama}</td>
                        <td style={{ padding: "7px 8px", fontWeight: 900, color: s.lp === "P" ? C.magenta : C.cyan }}>{s.lp}</td>
                        <td style={{ padding: "7px 8px", fontWeight: 800, color: C.green }}>{s.hadir}</td>
                        <td style={{ padding: "7px 8px", fontWeight: 800, color: C.warn }}>{s.sakit}</td>
                        <td style={{ padding: "7px 8px", fontWeight: 800, color: C.cyan }}>{s.izin}</td>
                        <td style={{ padding: "7px 8px", fontWeight: 800, color: C.red }}>{s.alpha}</td>
                        <td style={{ padding: "7px 8px", color: C.mute }}>{s.total}</td>
                        <td style={{ padding: "7px 8px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ width: 90, height: 9, background: C.void, borderRadius: 5, overflow: "hidden", border: `1px solid ${C.line}` }}>
                              <div style={{ width: `${s.persen}%`, height: "100%", background: s.persen >= 90 ? C.green : s.persen >= 75 ? C.warn : C.red, transition: "width .4s" }} />
                            </div>
                            <b style={{ fontSize: 12, color: s.persen >= 90 ? C.green : s.persen >= 75 ? C.warn : C.red }}>{s.persen}%</b>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>

        {toast ? (
          <div className="ab-toast" role="status" style={{
            position: "fixed", right: 18, bottom: 76, zIndex: 90, maxWidth: 420,
            padding: "13px 17px", borderRadius: 12, fontSize: 13, fontWeight: 700, color: C.ink,
            background: toast.kind === "ok" ? "linear-gradient(100deg,#0f3d2e,#14352a)"
              : toast.kind === "err" ? "linear-gradient(100deg,#3a1220,#3a1524)"
                : "linear-gradient(100deg,#1c2b4a,#22224a)",
            border: `1px solid ${toast.kind === "ok" ? C.green : toast.kind === "err" ? C.red : C.cyan}`,
            boxShadow: "0 18px 46px rgba(0,0,0,.6)",
          }}>{toast.teks}</div>
        ) : null}
      </div>
    </>
  );
}
