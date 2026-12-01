"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

const STAMP = "KONSOL · 24.11";

type Field = "sumatif1" | "sumatif2" | "asts" | "asasPraktik";
type Filter = "semua" | "tuntas" | "remedial" | "kosong" | "draf";
type Urut = "no" | "nama" | "na" | "draf";

interface Siswa {
  nama: string;
  lp: "L" | "P";
  kelas: string;
  sumatif1: number | null;
  sumatif2: number | null;
  asts: number | null;
  asasPraktik: number | null;
}
interface Undo { key: string; field: Field; prev: number | null; next: number | null }
interface View { id: string; nama: string; kelas: string; cari: string; urut: Urut; filter: Filter }

const FIELDS: Field[] = ["sumatif1", "sumatif2", "asts", "asasPraktik"];
const SHORT: Record<Field, string> = { sumatif1: "S1", sumatif2: "S2", asts: "AST", asasPraktik: "PRK" };
const LABEL: Record<Field, string> = { sumatif1: "Sumatif 1", sumatif2: "Sumatif 2", asts: "ASTS", asasPraktik: "ASAS Praktik" };
const HUE: Record<Field, string> = { sumatif1: "#ffb020", sumatif2: "#38bdf8", asts: "#f472b6", asasPraktik: "#a78bfa" };
const KELAS = ["9A", "9B", "9C", "9D", "9E", "9F", "9G", "9H", "9I", "9J"];

const C = {
  void: "#08041a", stage: "#0f0824", desk: "#160e33", strip: "#1d1442",
  line: "#2c1f5c", line2: "#412f86", ink: "#f7f3ff", mute: "#c0b5e4", dim: "#8a7db8",
  amber: "#ffb020", cyan: "#38bdf8", magenta: "#f472b6", violet: "#a78bfa",
  lime: "#a3e635", green: "#34d399", red: "#ff5d6c", warn: "#fbbf24",
};

const txt = (c: unknown): string => {
  if (!c || typeof c !== "object") return "";
  const o = c as { f?: unknown; v?: unknown };
  return String(o.f ?? o.v ?? "").trim();
};
const num = (c: unknown): number | null => {
  if (!c || typeof c !== "object") return null;
  const o = c as { v?: unknown };
  if (typeof o.v === "number") return Number.isFinite(o.v) ? o.v : null;
  const s = txt(c).replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};
const keyOf = (s: Siswa) => `${s.kelas}::${s.nama}`;
const clamp = (n: number) => Math.max(0, Math.min(100, n));

export default function KonsolNilaiPage() {
  const [rows, setRows] = useState<Siswa[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [kelas, setKelas] = useState("9A");
  const [cari, setCari] = useState("");
  const [urut, setUrut] = useState<Urut>("no");
  const [filter, setFilter] = useState<Filter>("semua");
  const [kktp, setKktp] = useState(75);
  const [bobot, setBobot] = useState<Record<Field, number>>({ sumatif1: 20, sumatif2: 20, asts: 30, asasPraktik: 30 });
  const [padat, setPadat] = useState(false);
  const [mode, setMode] = useState<"fader" | "tabel">("tabel");
  const [narrow, setNarrow] = useState(false);

  const [draf, setDraf] = useState<Record<string, Partial<Record<Field, number | null>>>>({});
  const [pilih, setPilih] = useState<Set<string>>(new Set());
  const [undo, setUndo] = useState<Undo[][]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [toast, setToast] = useState<{ teks: string; kind: "ok" | "err" | "info" } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<string | null>(null);
  const [bulkField, setBulkField] = useState<Field>("asasPraktik");
  const [bulkVal, setBulkVal] = useState("85");

  const [link, setLink] = useState<"cek" | "on" | "off">("cek");
  const [sheet, setSheet] = useState("");
  const [suara, setSuara] = useState(true);
  const [views, setViews] = useState<View[]>([]);
  const [viewName, setViewName] = useState("");

  const audio = useRef<AudioContext | null>(null);
  const toastT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef<() => void>(() => undefined);

  const bunyi = useCallback((kind: "ok" | "err") => {
    if (!suara || typeof window === "undefined") return;
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      if (!audio.current) audio.current = new Ctor();
      const ctx = audio.current;
      if (ctx.state === "suspended") void ctx.resume();
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = kind === "err" ? "sawtooth" : "triangle";
      const f = kind === "ok" ? 880 : 170;
      osc.frequency.setValueAtTime(f, t);
      if (kind === "ok") osc.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.07);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.045, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.2);
    } catch { /* audio tidak tersedia */ }
  }, [suara]);

  const bilang = useCallback((teks: string, kind: "ok" | "err" | "info" = "ok") => {
    setToast({ teks, kind });
    if (toastT.current) clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToast(null), 4200);
    bunyi(kind === "err" ? "err" : "ok");
  }, [bunyi]);

  const muat = useCallback(async () => {
    setLoading(true); setErr(null);
    try {
      const r = await fetch("/api/nilai", { cache: "no-store" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      if (j?.error) throw new Error(String(j.error));
      const cols: Array<{ label?: string }> = j?.table?.cols ?? [];
      const raw: Array<{ c?: unknown[] }> = j?.table?.rows ?? [];
      const ix = { nama: 0, lp: 1, kelas: 2, s1: 3, s2: 4, asts: 5, asas: 6 };
      cols.forEach((c, i) => {
        const h = String(c?.label ?? "").toLowerCase().trim();
        if (!h) return;
        if (h.includes("nama")) ix.nama = i;
        else if (h === "l/p" || h === "lp") ix.lp = i;
        else if (h.includes("kelas")) ix.kelas = i;
        else if (h.includes("sumatif") && h.includes("1")) ix.s1 = i;
        else if (h.includes("sumatif") && h.includes("2")) ix.s2 = i;
        else if (h.includes("asts")) ix.asts = i;
        else if (h.includes("asas")) ix.asas = i;
      });
      const peta = new Map<string, Siswa>();
      for (const row of raw) {
        const c = row?.c ?? [];
        const nama = txt(c[ix.nama]);
        const k = txt(c[ix.kelas]).toUpperCase().replace(/\s+/g, "");
        if (!nama || nama.toUpperCase() === "NAMA SISWA" || !/^9[A-J]$/.test(k)) continue;
        const key = `${k}::${nama.toUpperCase()}`;
        const baru: Siswa = {
          nama, lp: txt(c[ix.lp]).toUpperCase() === "P" ? "P" : "L", kelas: k,
          sumatif1: num(c[ix.s1]), sumatif2: num(c[ix.s2]), asts: num(c[ix.asts]), asasPraktik: num(c[ix.asas]),
        };
        const lama = peta.get(key);
        peta.set(key, lama ? {
          ...lama,
          sumatif1: lama.sumatif1 ?? baru.sumatif1, sumatif2: lama.sumatif2 ?? baru.sumatif2,
          asts: lama.asts ?? baru.asts, asasPraktik: lama.asasPraktik ?? baru.asasPraktik,
        } : baru);
      }
      const list = [...peta.values()];
      setRows(list);
      setKelas((p) => (list.some((s) => s.kelas === p) ? p : (list[0]?.kelas ?? p)));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal memuat data");
    } finally { setLoading(false); }
  }, []);

  const cekLink = useCallback(async () => {
    setLink("cek");
    try {
      const r = await fetch("/api/sync-status", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok || j?.ok === false) throw new Error("off");
      setSheet(String(j?.properties?.title ?? "Google Sheet"));
      setLink("on");
    } catch { setLink("off"); }
  }, []);

  useEffect(() => { void muat(); void cekLink(); }, [muat, cekLink]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("konsol-views");
      if (raw) setViews(JSON.parse(raw) as View[]);
    } catch { /* abaikan */ }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1000px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => () => {
    if (toastT.current) clearTimeout(toastT.current);
    if (flashT.current) clearTimeout(flashT.current);
    void audio.current?.close().catch(() => undefined);
  }, []);

  const val = useCallback((s: Siswa, f: Field): number | null => {
    const d = draf[keyOf(s)];
    return d && d[f] !== undefined ? (d[f] as number | null) : s[f];
  }, [draf]);

  const isDirty = useCallback((s: Siswa) => {
    const d = draf[keyOf(s)];
    return !!d && FIELDS.some((f) => d[f] !== undefined && d[f] !== s[f]);
  }, [draf]);

  const na = useCallback((s: Siswa): number | null => {
    const ada = FIELDS.filter((f) => val(s, f) != null);
    if (!ada.length) return null;
    const tb = ada.reduce((a, f) => a + bobot[f], 0);
    if (tb <= 0) return null;
    return Math.round((ada.reduce((a, f) => a + (val(s, f) as number) * bobot[f], 0) / tb) * 10) / 10;
  }, [val, bobot]);

  const pred = (n: number | null) => (n == null ? "—" : n >= 90 ? "A" : n >= 80 ? "B" : n >= 70 ? "C" : "D");

  const ubah = (s: Siswa, f: Field, v: number | null) => {
    const k = keyOf(s);
    setDraf((d) => ({ ...d, [k]: { ...d[k], [f]: v } }));
  };

  const roster = useMemo(() => rows.filter((s) => s.kelas === kelas), [rows, kelas]);

  const kanal = useMemo(() => {
    const q = cari.trim().toLowerCase();
    let arr = roster.filter((s) => !q || s.nama.toLowerCase().includes(q));
    if (filter === "tuntas") arr = arr.filter((s) => { const n = na(s); return n != null && n >= kktp; });
    else if (filter === "remedial") arr = arr.filter((s) => { const n = na(s); return n != null && n < kktp; });
    else if (filter === "kosong") arr = arr.filter((s) => na(s) == null);
    else if (filter === "draf") arr = arr.filter(isDirty);
    if (urut === "nama") return [...arr].sort((a, b) => a.nama.localeCompare(b.nama));
    if (urut === "na") return [...arr].sort((a, b) => (na(b) ?? -1) - (na(a) ?? -1));
    if (urut === "draf") return [...arr].sort((a, b) => Number(isDirty(b)) - Number(isDirty(a)));
    return arr;
  }, [roster, cari, filter, urut, na, kktp, isDirty]);

  const dirtyKeys = useMemo(() => roster.filter(isDirty).map(keyOf), [roster, isDirty]);
  const nilaiKelas = roster.map(na).filter((n): n is number => n != null);
  const tuntas = nilaiKelas.filter((n) => n >= kktp).length;
  const rata = nilaiKelas.length ? Math.round((nilaiKelas.reduce((a, b) => a + b, 0) / nilaiKelas.length) * 10) / 10 : null;
  const praktik = roster.filter((s) => s.asasPraktik != null).length;
  const dist = (["A", "B", "C", "D"] as const).map((p) => ({ p, n: nilaiKelas.filter((x) => pred(x) === p).length }));
  const distMax = Math.max(1, ...dist.map((d) => d.n));
  const siswaDrawer = drawer ? roster.find((s) => keyOf(s) === drawer) ?? null : null;

  const kirim = async (s: Siswa, f: Field, v: number | null) => {
    const url = f === "asasPraktik" ? "/api/update-asas" : "/api/update-nilai";
    const body = f === "asasPraktik"
      ? { nama: s.nama, kelas: s.kelas, skor: v ?? 0 }
      : { nama: s.nama, kelas: s.kelas, field: f, nilai: v };
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (r.status === 404) throw new Error(`Endpoint ${url} belum tersedia`);
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j?.error) throw new Error(String(j?.error ?? `HTTP ${r.status}`));
  };

  const simpanSatu = async (s: Siswa) => {
    if (busy) return;
    const k = keyOf(s);
    const d = draf[k];
    if (!d) return;
    const jobs = FIELDS.filter((f) => d[f] !== undefined && d[f] !== s[f]);
    if (!jobs.length) { bilang("Tidak ada perubahan pada siswa ini", "info"); return; }
    setBusy(true);
    const batch: Undo[] = [];
    try {
      for (const f of jobs) {
        const next = d[f] as number | null;
        await kirim(s, f, next);
        batch.push({ key: k, field: f, prev: s[f], next });
        setRows((p) => p.map((x) => (keyOf(x) === k ? { ...x, [f]: next } : x)));
      }
      setDraf((p) => { const c = { ...p }; delete c[k]; return c; });
      setUndo((u) => [...u.slice(-19), batch]);
      setFlash(k);
      if (flashT.current) clearTimeout(flashT.current);
      flashT.current = setTimeout(() => setFlash(null), 1700);
      bilang(`✅ ${s.nama} · ${jobs.length} nilai tersimpan ke Google Sheet`);
    } catch (e) {
      if (batch.length) setUndo((u) => [...u.slice(-19), batch]);
      bilang(`❌ ${s.nama}: ${e instanceof Error ? e.message : "gagal"}`, "err");
    } finally { setBusy(false); }
  };

  const simpanSemua = async () => {
    if (busy || !dirtyKeys.length) return;
    setBusy(true);
    const targets = roster.filter((s) => dirtyKeys.includes(keyOf(s)));
    setProgress({ done: 0, total: targets.length });
    const batch: Undo[] = [];
    let gagal = 0;
    for (let i = 0; i < targets.length; i++) {
      const s = targets[i];
      const k = keyOf(s);
      const d = draf[k] ?? {};
      for (const f of FIELDS.filter((x) => d[x] !== undefined && d[x] !== s[x])) {
        const next = d[f] as number | null;
        try {
          await kirim(s, f, next);
          batch.push({ key: k, field: f, prev: s[f], next });
          setRows((p) => p.map((x) => (keyOf(x) === k ? { ...x, [f]: next } : x)));
          setDraf((p) => {
            const c = { ...p }; const dd = { ...c[k] }; delete dd[f];
            if (Object.keys(dd).length) c[k] = dd; else delete c[k];
            return c;
          });
        } catch { gagal++; }
      }
      setProgress({ done: i + 1, total: targets.length });
    }
    if (batch.length) setUndo((u) => [...u.slice(-19), batch]);
    setProgress(null); setBusy(false);
    if (gagal) bilang(`⚠️ ${batch.length} tersimpan, ${gagal} gagal`, "err");
    else bilang(`✅ ${batch.length} nilai dari ${targets.length} siswa tersimpan ke Google Sheet`);
  };

  useEffect(() => { saveRef.current = () => { void simpanSemua(); }; });

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer(null);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveRef.current(); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const undoLast = async () => {
    const batch = undo[undo.length - 1];
    if (!batch || busy) return;
    setBusy(true);
    try {
      for (const e of [...batch].reverse()) {
        const s = rows.find((x) => keyOf(x) === e.key);
        if (!s) continue;
        await kirim(s, e.field, e.prev);
        setRows((p) => p.map((x) => (keyOf(x) === e.key ? { ...x, [e.field]: e.prev } : x)));
      }
      setUndo((u) => u.slice(0, -1));
      bilang(`↩️ ${batch.length} perubahan dikembalikan`);
    } catch (e) {
      bilang(`❌ Undo gagal: ${e instanceof Error ? e.message : "kesalahan"}`, "err");
    } finally { setBusy(false); }
  };

  const togglePilih = (k: string) => setPilih((p) => {
    const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n;
  });

  const terapkanMassal = () => {
    const v = bulkVal.trim() === "" ? null : Number(bulkVal);
    if (v !== null && (!Number.isFinite(v) || v < 0 || v > 100)) { bilang("❌ Nilai massal harus 0–100", "err"); return; }
    if (!pilih.size) { bilang("❌ Centang dulu siswa yang dituju", "err"); return; }
    setDraf((d) => {
      const c = { ...d };
      pilih.forEach((k) => { c[k] = { ...c[k], [bulkField]: v }; });
      return c;
    });
    bilang(`🎚️ ${LABEL[bulkField]} = ${v ?? "kosong"} untuk ${pilih.size} siswa · tekan SIMPAN SEMUA`, "info");
  };

  const simpanView = () => {
    const nama = viewName.trim() || `${kelas} · ${filter}`;
    const v: View = { id: String(Date.now()), nama, kelas, cari, urut, filter };
    const next = [...views, v].slice(-12);
    setViews(next); setViewName("");
    try { window.localStorage.setItem("konsol-views", JSON.stringify(next)); } catch { /* abaikan */ }
    bilang(`🔖 Tampilan "${nama}" disimpan`);
  };

  const hapusView = (id: string) => {
    const next = views.filter((v) => v.id !== id);
    setViews(next);
    try { window.localStorage.setItem("konsol-views", JSON.stringify(next)); } catch { /* abaikan */ }
    bilang("🗑️ Tampilan tersimpan dihapus", "info");
  };

  const ekspor = () => {
    const head = ["Kelas", "Nama", "L/P", "Sumatif 1", "Sumatif 2", "ASTS", "ASAS Praktik", "NA", "Predikat", "Keterangan"];
    const body = kanal.map((s) => {
      const n = na(s);
      return [s.kelas, s.nama, s.lp, ...FIELDS.map((f) => val(s, f) ?? ""), n ?? "", pred(n), n == null ? "" : n >= kktp ? "Tuntas" : "Remedial"];
    });
    const csv = [head, ...body].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `leger-${kelas}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    bilang(`📤 ${kanal.length} baris diekspor`);
  };

  const led = link === "on" ? C.green : link === "off" ? C.red : C.amber;
  const pakaiFader = mode === "fader" && !narrow;
  const stripW = padat ? 118 : 150;
  const faderH = padat ? 88 : 120;

  const ctl: React.CSSProperties = {
    background: C.void, border: `1px solid ${C.line2}`, color: C.ink,
    borderRadius: 8, padding: "7px 10px", fontSize: 12.5, fontWeight: 600,
  };
  const btn: React.CSSProperties = { ...ctl, cursor: "pointer", background: C.strip, fontWeight: 700 };

  const angkaInput = (s: Siswa, f: Field, lebar: number) => {
    const v = val(s, f);
    const d = draf[keyOf(s)];
    const berubah = d?.[f] !== undefined && d?.[f] !== s[f];
    return (
      <input
        type="number" min={0} max={100} value={v ?? ""}
        aria-label={`${LABEL[f]} untuk ${s.nama}`}
        onChange={(e) => ubah(s, f, e.target.value.trim() === "" ? null : clamp(Number(e.target.value)))}
        style={{
          width: lebar, textAlign: "center", padding: "5px 3px", fontSize: 13, fontWeight: 800,
          background: berubah ? "#33210a" : C.void, color: v == null ? C.dim : C.ink,
          border: `1px solid ${berubah ? C.amber : C.line2}`, borderRadius: 7,
        }}
      />
    );
  };

  return (
    <>
      <style>{`
        .kn-root{min-height:100vh;color:${C.ink};font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
          background:
            radial-gradient(1000px 520px at 6% -12%, rgba(167,139,250,.22), transparent 62%),
            radial-gradient(820px 460px at 98% -4%, rgba(56,189,248,.16), transparent 60%),
            radial-gradient(760px 520px at 44% 118%, rgba(244,114,182,.13), transparent 62%),
            ${C.stage};}
        .kn-top{position:sticky;top:0;z-index:40;padding:11px 18px;
          background:linear-gradient(180deg,rgba(8,4,26,.97),rgba(15,8,36,.93));
          border-bottom:1px solid ${C.line2};backdrop-filter:blur(12px)}
        .kn-scroll{overflow:auto;scrollbar-width:thin;scrollbar-color:${C.amber} ${C.desk}}
        .kn-scroll::-webkit-scrollbar{width:12px;height:12px}
        .kn-scroll::-webkit-scrollbar-track{background:${C.desk};border-radius:12px}
        .kn-scroll::-webkit-scrollbar-thumb{border-radius:12px;border:3px solid ${C.desk};
          background:linear-gradient(120deg,${C.amber},${C.magenta})}
        .kn-scroll::-webkit-scrollbar-thumb:hover{background:linear-gradient(120deg,#ffc85c,#f9a8d4)}
        .kn-scroll::-webkit-scrollbar-corner{background:${C.desk}}
        .kn-b{transition:transform .14s ease,box-shadow .14s ease,background .14s ease,border-color .14s ease}
        .kn-b:hover{transform:translateY(-1px)}
        .kn-b:active{transform:translateY(0)}
        .kn-b:focus-visible{outline:2px solid ${C.amber};outline-offset:2px}
        .kn-row:hover{background:rgba(167,139,250,.08)}
        .kn-range{-webkit-appearance:none;appearance:none;height:6px;border-radius:6px;outline:none;cursor:pointer}
        .kn-range::-webkit-slider-thumb{-webkit-appearance:none;width:17px;height:17px;border-radius:50%;
          background:var(--thumb,${C.amber});border:2px solid ${C.void};cursor:grab;box-shadow:0 0 0 3px rgba(255,255,255,.09)}
        .kn-range::-webkit-slider-thumb:active{cursor:grabbing}
        .kn-range::-moz-range-thumb{width:15px;height:15px;border-radius:50%;background:var(--thumb,${C.amber});border:2px solid ${C.void};cursor:grab}
        .kn-vert::-webkit-slider-thumb{width:22px;height:13px;border-radius:4px}
        .kn-vert::-moz-range-thumb{width:20px;height:12px;border-radius:4px}
        @keyframes knIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        @keyframes knToast{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:none}}
        @keyframes knLed{0%,100%{box-shadow:0 0 0 0 rgba(52,211,153,.55)}50%{box-shadow:0 0 0 7px rgba(52,211,153,0)}}
        @keyframes knGlow{0%,100%{box-shadow:0 0 0 0 rgba(255,176,32,.5)}50%{box-shadow:0 0 0 11px rgba(255,176,32,0)}}
        @keyframes knSlide{from{opacity:0;transform:translateX(26px)}to{opacity:1;transform:none}}
        .kn-in{animation:knIn .3s cubic-bezier(.2,.8,.3,1) both}
        .kn-toast{animation:knToast .2s ease-out}
        .kn-drawer{animation:knSlide .24s cubic-bezier(.2,.85,.3,1)}
        @media print{.kn-top,.kn-toast,.kn-drawer{display:none!important}}
      `}</style>

      <div className="kn-root">
        {/* TRANSPORT */}
        <div className="kn-top">
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <Link href="/" className="kn-b" style={{ color: C.amber, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Dashboard</Link>
            <div style={{ display: "flex", alignItems: "baseline", gap: 9 }}>
              <span style={{ fontSize: 21, fontWeight: 900, letterSpacing: .6, background: `linear-gradient(100deg,${C.amber},${C.magenta} 60%,${C.violet})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
                🎚️ KONSOL NILAI
              </span>
              <span style={{ fontSize: 11.5, color: C.dim }}>Seni Musik · Kelas IX</span>
            </div>

            <span style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 11px", borderRadius: 999, background: C.desk, border: `1px solid ${led}`, fontSize: 11.5, fontWeight: 800 }}>
              <span style={{ width: 8, height: 8, borderRadius: 8, background: led, animation: link === "on" ? "knLed 2.4s infinite" : undefined }} />
              {link === "on" ? "SINKRON AKTIF" : link === "off" ? "TERPUTUS" : "MEMERIKSA…"}
            </span>

            {!narrow && <span style={{ fontSize: 11, color: C.dim, maxWidth: 230, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sheet || "Google Sheet"} · {rows.length} siswa</span>}

            <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              {dirtyKeys.length > 0 && (
                <span style={{ fontSize: 11.5, fontWeight: 900, color: C.void, background: C.amber, padding: "4px 10px", borderRadius: 999 }}>
                  {dirtyKeys.length} belum disimpan
                </span>
              )}
              <button className="kn-b" onClick={() => setSuara((v) => !v)} style={{ ...btn, padding: "6px 10px", fontSize: 12 }}
                aria-label={suara ? "Matikan bunyi" : "Nyalakan bunyi"}>{suara ? "🔊 Bunyi" : "🔇 Bisu"}</button>
              <button className="kn-b" onClick={() => void undoLast()} disabled={busy || !undo.length}
                style={{ ...btn, opacity: undo.length ? 1 : .45 }}>↩️ Undo</button>
              <button className="kn-b" onClick={() => void simpanSemua()} disabled={busy || !dirtyKeys.length}
                style={{
                  border: 0, cursor: dirtyKeys.length ? "pointer" : "default", borderRadius: 999,
                  padding: "10px 20px", fontWeight: 900, fontSize: 13.5,
                  background: dirtyKeys.length ? `linear-gradient(100deg,${C.green},${C.lime})` : C.strip,
                  color: dirtyKeys.length ? "#042b1c" : C.dim,
                  animation: dirtyKeys.length ? "knGlow 2.2s infinite" : undefined,
                }}>
                💾 SIMPAN SEMUA ({dirtyKeys.length})
              </button>
              {!narrow && <span style={{ fontSize: 10, color: C.dim, letterSpacing: .5 }}>{STAMP}</span>}
            </div>
          </div>

          <div style={{ marginTop: 9, fontSize: 12.5, color: C.mute }}>
            ✏️ <b style={{ color: C.amber }}>Semua angka di bawah sudah bisa langsung diubah</b> — ketik atau geser, lalu tekan <b>SIMPAN</b> pada baris siswa atau <b>SIMPAN SEMUA</b> di kanan atas. Ctrl+S · Esc menutup panel.
          </div>

          {progress && (
            <div style={{ marginTop: 8 }}>
              <div style={{ height: 7, background: C.desk, borderRadius: 6, overflow: "hidden", border: `1px solid ${C.line}` }}>
                <div style={{ width: `${(progress.done / progress.total) * 100}%`, height: "100%", background: `linear-gradient(90deg,${C.green},${C.lime})`, transition: "width .2s" }} />
              </div>
              <div style={{ fontSize: 10.5, color: C.mute, marginTop: 3 }}>Menyimpan {progress.done}/{progress.total} siswa…</div>
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: narrow ? "column" : "row", alignItems: "stretch", height: narrow ? "auto" : "calc(100vh - 118px)" }}>
          {/* MASTER RAIL */}
          <aside className="kn-scroll" style={{
            width: narrow ? "100%" : 286, flexShrink: 0, padding: 15,
            borderRight: narrow ? "none" : `1px solid ${C.line}`,
            borderBottom: narrow ? `1px solid ${C.line}` : "none",
            background: "linear-gradient(180deg,rgba(29,20,66,.66),rgba(15,8,36,.35))",
          }}>
            <div style={{ fontSize: 11, color: C.dim, fontWeight: 900, letterSpacing: .8, marginBottom: 9 }}>MASTER</div>

            <select value={kelas} onChange={(e) => { setKelas(e.target.value); setPilih(new Set()); setDrawer(null); }}
              aria-label="Kelas" style={{ ...ctl, width: "100%", marginBottom: 8 }}>
              {KELAS.map((k) => <option key={k} value={k}>{k} · {rows.filter((s) => s.kelas === k).length} siswa</option>)}
            </select>

            <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="🔍 cari nama…"
              aria-label="Cari nama" style={{ ...ctl, width: "100%", marginBottom: 8, fontWeight: 500 }} />

            <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
              <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} aria-label="Saring" style={{ ...ctl, flex: 1 }}>
                <option value="semua">Semua siswa</option>
                <option value="tuntas">Tuntas saja</option>
                <option value="remedial">Remedial saja</option>
                <option value="kosong">Belum ada NA</option>
                <option value="draf">Belum disimpan</option>
              </select>
              <select value={urut} onChange={(e) => setUrut(e.target.value as Urut)} aria-label="Urutkan" style={{ ...ctl, flex: 1 }}>
                <option value="no">No. absen</option>
                <option value="nama">Nama</option>
                <option value="na">NA ↓</option>
                <option value="draf">Draf dulu</option>
              </select>
            </div>

            <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
              <button className="kn-b" onClick={() => setMode("tabel")}
                style={{ ...btn, flex: 1, background: !pakaiFader ? C.cyan : C.strip, color: !pakaiFader ? "#04222e" : C.ink }}>▦ Tabel</button>
              <button className="kn-b" onClick={() => setMode("fader")} disabled={narrow}
                style={{ ...btn, flex: 1, background: pakaiFader ? C.amber : C.strip, color: pakaiFader ? "#2b1400" : C.ink, opacity: narrow ? .45 : 1 }}>🎚️ Fader</button>
              <button className="kn-b" onClick={() => setPadat((v) => !v)} aria-label="Kepadatan" style={{ ...btn, padding: "7px 10px" }}>{padat ? "🔍" : "📐"}</button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <span style={{ fontSize: 10.5, color: C.dim, fontWeight: 900, letterSpacing: .6 }}>KKTP</span>
              <button className="kn-b" onClick={() => setKktp((v) => Math.max(0, v - 5))} style={{ ...btn, padding: "4px 11px" }}>−</button>
              <b style={{ fontSize: 17, color: C.amber, minWidth: 30, textAlign: "center" }}>{kktp}</b>
              <button className="kn-b" onClick={() => setKktp((v) => Math.min(100, v +  1))} style={{ ...btn, padding: "4px 11px" }}>+</button>
            </div>

            <div style={{ fontSize: 10.5, color: C.dim, fontWeight: 900, letterSpacing: .6, marginBottom: 7 }}>BOBOT NILAI AKHIR</div>
            {FIELDS.map((f) => (
              <div key={f} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 11, width: 30, color: HUE[f], fontWeight: 900 }}>{SHORT[f]}</span>
                <input className="kn-range" type="range" min={0} max={60} step={5} value={bobot[f]}
                  aria-label={`Bobot ${LABEL[f]}`}
                  onChange={(e) => setBobot((b) => ({ ...b, [f]: Number(e.target.value) }))}
                  style={{ flex: 1, background: `linear-gradient(90deg,${HUE[f]} ${(bobot[f] / 60) * 100}%,${C.line} ${(bobot[f] / 60) * 100}%)`, ["--thumb" as string]: HUE[f] }} />
                <b style={{ fontSize: 11, width: 32, textAlign: "right" }}>{bobot[f]}%</b>
              </div>
            ))}
            <button className="kn-b" onClick={() => setBobot({ sumatif1: 20, sumatif2: 20, asts: 30, asasPraktik: 30 })}
              style={{ ...btn, width: "100%", marginBottom: 12, fontSize: 11.5 }}>↺ Reset bobot 20/20/30/30</button>

            <div style={{ background: C.void, border: `1px solid ${C.line}`, borderRadius: 11, padding: 11, marginBottom: 12 }}>
              {[["Rata-rata NA", rata ?? "—", C.amber], ["Tuntas", `${tuntas}/${roster.length}`, C.green], ["ASAS Praktik", `${praktik}/${roster.length}`, C.cyan]].map(([l, v, w]) => (
                <div key={String(l)} style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 6 }}>
                  <span style={{ color: C.dim }}>{l}</span><b style={{ color: String(w) }}>{v}</b>
                </div>
              ))}
              <div style={{ height: 1, background: C.line, margin: "8px 0" }} />
              {dist.map((d, i) => {
                const hue = [C.green, C.cyan, C.amber, C.red][i];
                return (
                  <div key={d.p} style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
                    <b style={{ fontSize: 11, width: 12, color: hue }}>{d.p}</b>
                    <div style={{ flex: 1, height: 11, background: C.desk, borderRadius: 6, overflow: "hidden", border: `1px solid ${C.line}` }}>
                      <div style={{ width: `${(d.n / distMax) * 100}%`, height: "100%", background: hue, transition: "width .4s cubic-bezier(.2,.8,.3,1)" }} />
                    </div>
                    <span style={{ fontSize: 10.5, width: 22, textAlign: "right", color: C.mute }}>{d.n}</span>
                  </div>
                );
              })}
            </div>

            <div style={{ fontSize: 10.5, color: C.dim, fontWeight: 900, letterSpacing: .6, marginBottom: 6 }}>MASSAL · {pilih.size} dipilih</div>
            <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
              <select value={bulkField} onChange={(e) => setBulkField(e.target.value as Field)} aria-label="Komponen massal" style={{ ...ctl, flex: 1 }}>
                {FIELDS.map((f) => <option key={f} value={f}>{LABEL[f]}</option>)}
              </select>
              <input value={bulkVal} onChange={(e) => setBulkVal(e.target.value)} type="number" min={0} max={100}
                aria-label="Nilai massal" style={{ ...ctl, width: 62, textAlign: "center" }} />
            </div>
            <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
              <button className="kn-b" onClick={() => setPilih(new Set(kanal.map(keyOf)))} style={{ ...btn, flex: 1, fontSize: 11.5 }}>Pilih semua</button>
              <button className="kn-b" onClick={() => setPilih(new Set())} style={{ ...btn, flex: 1, fontSize: 11.5 }}>Kosongkan</button>
            </div>
            <button className="kn-b" onClick={terapkanMassal}
              style={{ ...btn, width: "100%", marginBottom: 12, background: C.violet, color: "#1b0f33", border: 0 }}>
              🎚️ Terapkan ke {pilih.size} siswa
            </button>

            <div style={{ fontSize: 10.5, color: C.dim, fontWeight: 900, letterSpacing: .6, marginBottom: 6 }}>TAMPILAN TERSIMPAN</div>
            <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
              <input value={viewName} onChange={(e) => setViewName(e.target.value)} placeholder="nama tampilan…"
                aria-label="Nama tampilan" style={{ ...ctl, flex: 1, fontWeight: 500 }} />
              <button className="kn-b" onClick={simpanView} style={{ ...btn, padding: "7px 10px" }}>🔖</button>
            </div>
            {views.length === 0 && <div style={{ fontSize: 11, color: C.dim, marginBottom: 10 }}>Belum ada tampilan tersimpan.</div>}
            {views.map((v) => (
              <div key={v.id} style={{ display: "flex", gap: 5, marginBottom: 5 }}>
                <button className="kn-b" onClick={() => { setKelas(v.kelas); setCari(v.cari); setUrut(v.urut); setFilter(v.filter); bilang(`🔖 "${v.nama}" diterapkan`, "info"); }}
                  style={{ ...btn, flex: 1, textAlign: "left", fontSize: 11.5, padding: "6px 9px" }}>{v.nama}</button>
                <button className="kn-b" onClick={() => hapusView(v.id)} aria-label={`Hapus ${v.nama}`}
                  style={{ ...btn, padding: "6px 9px", color: C.red }}>🗑</button>
              </div>
            ))}

            <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
              <button className="kn-b" onClick={ekspor} style={btn}>📤 Ekspor CSV</button>
              <button className="kn-b" onClick={() => { setDraf({}); bilang("↩️ Draf dibatalkan", "info"); }} disabled={!dirtyKeys.length}
                style={{ ...btn, opacity: dirtyKeys.length ? 1 : .45 }}>✕ Batalkan draf</button>
              <button className="kn-b" onClick={() => { void muat(); void cekLink(); bilang("🔄 Menyegarkan data", "info"); }} style={btn}>♻️ Muat ulang</button>
            </div>
          </aside>

          {/* KANAL */}
          <main className="kn-scroll" style={{ flex: 1, minHeight: 0, padding: 15 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>Kelas {kelas}</h2>
              <span style={{ fontSize: 12, color: C.mute }}>{kanal.length} dari {roster.length} siswa ditampilkan</span>
            </div>

            {loading && <div style={{ color: C.mute, padding: 22 }}>Memuat data dari Google Sheet…</div>}
            {err && (
              <div style={{ padding: 14, borderRadius: 11, background: "#3a1220", border: `1px solid ${C.red}`, fontSize: 13 }}>
                ❌ {err} — <button className="kn-b" onClick={() => void muat()} style={{ ...btn, padding: "4px 10px" }}>Coba lagi</button>
              </div>
            )}

            {!loading && !err && pakaiFader && (
              <div style={{ display: "flex", gap: 10, paddingBottom: 8 }}>
                {kanal.map((s, i) => {
                  const k = keyOf(s); const n = na(s); const dirty = isDirty(s);
                  return (
                    <div key={k} className="kn-in" style={{
                      width: stripW, flexShrink: 0, borderRadius: 13, padding: "10px 8px",
                      background: flash === k ? "linear-gradient(180deg,#0f3d2e,#12261f)" : `linear-gradient(180deg,${C.strip},${C.desk})`,
                      border: `1px solid ${flash === k ? C.green : dirty ? C.amber : C.line}`,
                      display: "flex", flexDirection: "column", gap: 8,
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <input type="checkbox" checked={pilih.has(k)} onChange={() => togglePilih(k)} aria-label={`Pilih ${s.nama}`} style={{ accentColor: C.amber, cursor: "pointer" }} />
                        <span style={{ fontSize: 9.5, color: C.dim }}>{i + 1}</span>
                        <span style={{ marginLeft: "auto", fontSize: 9.5, fontWeight: 900, color: s.lp === "P" ? C.magenta : C.cyan }}>{s.lp}</span>
                      </div>
                      <button className="kn-b" onClick={() => setDrawer(k)} title={s.nama}
                        style={{ background: "transparent", border: 0, padding: 0, textAlign: "left", cursor: "pointer", color: C.ink, fontSize: 10.5, fontWeight: 800, lineHeight: 1.25, height: 28, overflow: "hidden" }}>
                        {s.nama}
                      </button>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                        {FIELDS.map((f) => {
                          const v = val(s, f); const pct = v ?? 0; const hue = HUE[f];
                          return (
                            <div key={f} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                              <span style={{ fontSize: 9.5, fontWeight: 900, color: hue, letterSpacing: .5 }}>{SHORT[f]}</span>
                              <div style={{ position: "relative", width: 28, height: faderH }}>
                                <div style={{ position: "absolute", left: "50%", top: 0, transform: "translateX(-50%)", width: 6, height: "100%", borderRadius: 6, background: C.void, border: `1px solid ${C.line}` }} />
                                <input className="kn-range kn-vert" type="range" min={0} max={100} value={pct}
                                  aria-label={`${LABEL[f]} ${s.nama}`}
                                  onChange={(e) => ubah(s, f, Number(e.target.value))}
                                  style={{
                                    position: "absolute", left: "50%", top: "50%", width: faderH, height: 24,
                                    transform: "translate(-50%,-50%) rotate(-90deg)",
                                    background: `linear-gradient(90deg,${hue} 0%,${hue} ${pct}%,${C.line} ${pct}%,${C.line} 100%)`,
                                    ["--thumb" as string]: hue,
                                  }} />
                              </div>
                              {angkaInput(s, f, 44)}
                            </div>
                          );
                        })}
                      </div>
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, color: C.dim, marginBottom: 3 }}>
                          <span>NA</span><span>{pred(n)}</span>
                        </div>
                        <div style={{ height: 9, background: C.void, borderRadius: 5, overflow: "hidden", border: `1px solid ${C.line}`, display: "flex" }}>
                          {Array.from({ length: 10 }).map((_, si) => {
                            const on = n != null && n >= (si + 1) * 10;
                            const hue = si < 5 ? C.red : si < 7 ? C.amber : si < 9 ? C.lime : C.green;
                            return <div key={si} style={{ flex: 1, marginRight: si < 9 ? 1 : 0, background: on ? hue : "transparent", opacity: on ? 1 : .18 }} />;
                          })}
                        </div>
                        <div style={{ textAlign: "center", fontSize: 16, fontWeight: 900, marginTop: 3, color: n == null ? C.dim : n >= kktp ? C.green : C.red }}>{n ?? "—"}</div>
                      </div>
                      <button className="kn-b" onClick={() => void simpanSatu(s)} disabled={busy || !dirty}
                        style={{ border: 0, borderRadius: 7, padding: "7px 4px", fontSize: 10.5, fontWeight: 900, cursor: dirty ? "pointer" : "default", background: dirty ? C.green : C.void, color: dirty ? "#042b1c" : C.dim }}>
                        {dirty ? "💾 SIMPAN" : "✓ TERSIMPAN"}
                      </button>
                    </div>
                  );
                })}
                {!kanal.length && <div style={{ color: C.dim, padding: 22 }}>Tidak ada siswa yang cocok.</div>}
              </div>
            )}

            {!loading && !err && !pakaiFader && (
              <div style={{ borderRadius: 13, border: `1px solid ${C.line}`, background: "rgba(22,14,51,.62)", overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: narrow ? 0 : 900 }}>
                  <thead>
                    <tr style={{ background: C.strip, textAlign: "left" }}>
                      <th style={{ padding: "10px 8px", width: 34 }}>
                        <input type="checkbox" aria-label="Pilih semua"
                          checked={kanal.length > 0 && kanal.every((s) => pilih.has(keyOf(s)))}
                          onChange={(e) => setPilih(e.target.checked ? new Set(kanal.map(keyOf)) : new Set())}
                          style={{ accentColor: C.amber, cursor: "pointer" }} />
                      </th>
                      {["NO", "NAMA", "L/P"].map((h) => <th key={h} style={{ padding: "10px 8px", fontSize: 11, color: C.mute, letterSpacing: .5 }}>{h}</th>)}
                      {FIELDS.map((f) => <th key={f} style={{ padding: "10px 8px", fontSize: 11, color: HUE[f], letterSpacing: .5, whiteSpace: "nowrap" }}>{SHORT[f]} ✏️</th>)}
                      {["NA", "PRED", ""].map((h, i) => <th key={i} style={{ padding: "10px 8px", fontSize: 11, color: C.mute, letterSpacing: .5 }}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {kanal.map((s, i) => {
                      const k = keyOf(s); const n = na(s); const dirty = isDirty(s);
                      return (
                        <tr key={k} className="kn-row" style={{ borderTop: `1px solid ${C.line}`, background: flash === k ? "rgba(52,211,153,.14)" : undefined }}>
                          <td style={{ padding: "7px 8px" }}>
                            <input type="checkbox" checked={pilih.has(k)} onChange={() => togglePilih(k)} aria-label={`Pilih ${s.nama}`} style={{ accentColor: C.amber, cursor: "pointer" }} />
                          </td>
                          <td style={{ padding: "7px 8px", color: C.dim }}>{i + 1}</td>
                          <td style={{ padding: "7px 8px" }}>
                            <button className="kn-b" onClick={() => setDrawer(k)}
                              style={{ background: "transparent", border: 0, padding: 0, cursor: "pointer", color: C.ink, fontWeight: 700, fontSize: 13, textAlign: "left" }}>
                              {s.nama}
                            </button>
                            {dirty && <span style={{ marginLeft: 6, fontSize: 9.5, fontWeight: 900, color: C.void, background: C.amber, padding: "1px 6px", borderRadius: 999 }}>DRAF</span>}
                          </td>
                          <td style={{ padding: "7px 8px", fontWeight: 900, color: s.lp === "P" ? C.magenta : C.cyan }}>{s.lp}</td>
                          {FIELDS.map((f) => {
                            const v = val(s, f);
                            return (
                              <td key={f} style={{ padding: "7px 8px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                  {!narrow && (
                                    <input className="kn-range" type="range" min={0} max={100} value={v ?? 0}
                                      aria-label={`Geser ${LABEL[f]} ${s.nama}`}
                                      onChange={(e) => ubah(s, f, Number(e.target.value))}
                                      style={{ width: 62, background: `linear-gradient(90deg,${HUE[f]} ${v ?? 0}%,${C.line} ${v ?? 0}%)`, ["--thumb" as string]: HUE[f] }} />
                                  )}
                                  {angkaInput(s, f, 54)}
                                </div>
                              </td>
                            );
                          })}
                          <td style={{ padding: "7px 8px", fontWeight: 900, color: n == null ? C.dim : n >= kktp ? C.green : C.red }}>{n ?? "—"}</td>
                          <td style={{ padding: "7px 8px", fontWeight: 900, color: C.violet }}>{pred(n)}</td>
                          <td style={{ padding: "7px 8px" }}>
                            <button className="kn-b" onClick={() => void simpanSatu(s)} disabled={busy || !dirty}
                              style={{ border: 0, borderRadius: 7, padding: "6px 12px", fontSize: 11, fontWeight: 900, cursor: dirty ? "pointer" : "default", background: dirty ? C.green : C.void, color: dirty ? "#042b1c" : C.dim, whiteSpace: "nowrap" }}>
                              {dirty ? "💾 SIMPAN" : "✓"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {!kanal.length && <tr><td colSpan={10} style={{ padding: 24, textAlign: "center", color: C.dim }}>Tidak ada siswa yang cocok dengan saringan.</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
          </main>
        </div>

        {/* DRAWER */}
        {siswaDrawer && (
          <>
            <div onClick={() => setDrawer(null)} style={{ position: "fixed", inset: 0, background: "rgba(8,4,26,.7)", zIndex: 55, backdropFilter: "blur(3px)" }} />
            <div className="kn-drawer kn-scroll" role="dialog" aria-label={`Detail ${siswaDrawer.nama}`}
              style={{
                position: "fixed", top: 0, right: 0, bottom: 0, width: narrow ? "100%" : 400, zIndex: 60,
                background: `linear-gradient(180deg,${C.strip},${C.void})`, borderLeft: `1px solid ${C.line2}`,
                padding: 20, boxShadow: "-24px 0 60px rgba(0,0,0,.6)",
              }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 14 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 10.5, color: C.dim, letterSpacing: .6, fontWeight: 900 }}>DETAIL SISWA</div>
                  <h3 style={{ margin: "4px 0 0", fontSize: 19, fontWeight: 900, lineHeight: 1.25 }}>{siswaDrawer.nama}</h3>
                  <div style={{ fontSize: 12, color: C.mute, marginTop: 3 }}>
                    Kelas {siswaDrawer.kelas} · {siswaDrawer.lp === "P" ? "Perempuan" : "Laki-laki"}
                  </div>
                </div>
                <button className="kn-b" onClick={() => setDrawer(null)} aria-label="Tutup detail" style={{ ...btn, padding: "5px 10px" }}>✕</button>
              </div>

              <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
                <div style={{ flex: 1, background: C.void, border: `1px solid ${C.line}`, borderRadius: 11, padding: 12, textAlign: "center" }}>
                  <div style={{ fontSize: 10.5, color: C.dim }}>NILAI AKHIR</div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: (na(siswaDrawer) ?? 0) >= kktp ? C.green : C.red }}>{na(siswaDrawer) ?? "—"}</div>
                </div>
                <div style={{ width: 96, background: C.void, border: `1px solid ${C.line}`, borderRadius: 11, padding: 12, textAlign: "center" }}>
                  <div style={{ fontSize: 10.5, color: C.dim }}>PREDIKAT</div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: C.violet }}>{pred(na(siswaDrawer))}</div>
                </div>
              </div>

              {FIELDS.map((f) => {
                const d = draf[keyOf(siswaDrawer)];
                const berubah = d?.[f] !== undefined && d?.[f] !== siswaDrawer[f];
                return (
                  <div key={f} style={{ marginBottom: 11, background: C.desk, border: `1px solid ${berubah ? C.amber : C.line}`, borderRadius: 11, padding: 11 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
                      <span style={{ fontSize: 12, fontWeight: 900, color: HUE[f], flex: 1 }}>{LABEL[f]}</span>
                      <span style={{ fontSize: 10.5, color: C.dim }}>sheet: {siswaDrawer[f] ?? "—"}</span>
                      {berubah && (
                        <button className="kn-b" onClick={() => ubah(siswaDrawer, f, siswaDrawer[f])}
                          style={{ ...btn, padding: "3px 8px", fontSize: 10.5 }}>↺</button>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                      <input className="kn-range" type="range" min={0} max={100} value={val(siswaDrawer, f) ?? 0}
                        aria-label={`${LABEL[f]} ${siswaDrawer.nama}`}
                        onChange={(e) => ubah(siswaDrawer, f, Number(e.target.value))}
                        style={{ flex: 1, background: `linear-gradient(90deg,${HUE[f]} ${val(siswaDrawer, f) ?? 0}%,${C.line} ${val(siswaDrawer, f) ?? 0}%)`, ["--thumb" as string]: HUE[f] }} />
                      {angkaInput(siswaDrawer, f, 58)}
                    </div>
                  </div>
                );
              })}

              <button className="kn-b" onClick={() => void simpanSatu(siswaDrawer)} disabled={busy || !isDirty(siswaDrawer)}
                style={{
                  width: "100%", border: 0, borderRadius: 11, padding: "13px", marginTop: 6,
                  fontWeight: 900, fontSize: 13.5, cursor: isDirty(siswaDrawer) ? "pointer" : "default",
                  background: isDirty(siswaDrawer) ? `linear-gradient(100deg,${C.green},${C.lime})` : C.strip,
                  color: isDirty(siswaDrawer) ? "#042b1c" : C.dim,
                }}>
                💾 SIMPAN KE GOOGLE SHEET
              </button>
            </div>
          </>
        )}

        {toast && (
          <div className="kn-toast" role="status" style={{
            position: "fixed", right: 18, bottom: 18, zIndex: 90, maxWidth: 400,
            padding: "13px 17px", borderRadius: 12, fontSize: 13, fontWeight: 700, color: C.ink,
            background: toast.kind === "ok" ? "linear-gradient(100deg,#0f3d2e,#14352a)"
              : toast.kind === "err" ? "linear-gradient(100deg,#3a1220,#3a1524)"
                : "linear-gradient(100deg,#1c2b4a,#22224a)",
            border: `1px solid ${toast.kind === "ok" ? C.green : toast.kind === "err" ? C.red : C.cyan}`,
            boxShadow: "0 18px 46px rgba(0,0,0,.6)",
          }}>{toast.teks}</div>
        )}
      </div>
    </>
  );
}
