"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import PinGate from "@/components/PinGate";

const STAMP = "PRAKTIK 24.11-SEM";
const LS = "praktik-rubrik-v4";

type Tugas = "solo" | "duet" | "aransemen";
type Saring = "semua" | "belum" | "siap" | "sinkron" | "beda";
type Urut = "kelas" | "nama" | "skor" | "baru";
type Semester = "ganjil" | "genap";

interface Setoran {
  key: string;
  nama: string;
  kelas: string;
  tugas: Tugas;
  tanggal: string;
  link: string;
  embed: string | null;
  sumber: "drive" | "youtube" | "folder" | "foto" | "lain";
  skorSheet: number | null;
}

interface Stat { l: string; v: string | number; c: string }

const ASPEK = [
  { nama: "Teknik Vokal & Pernapasan", pendek: "TEK", hue: "#ffb020", desc: ["Napas dada, suara terputus di akhir frasa", "Napas diafragma belum stabil, artikulasi kabur", "Napas diafragma stabil, artikulasi jelas", "Kontrol napas penuh, artikulasi & resonansi prima"] },
  { nama: "Intonasi & Ketepatan Nada", pendek: "INT", hue: "#38bdf8", desc: ["Sering meleset dari nada dasar", "Sesuai nada hanya dengan bantuan iringan", "Sesuai nada mandiri dan konsisten", "Presisi penuh, mampu menjaga harmoni"] },
  { nama: "Ekspresi & Penjiwaan", pendek: "EKS", hue: "#f472b6", desc: ["Datar, tanpa interpretasi makna lirik", "Ekspresi muncul pada sebagian lagu", "Menjiwai makna lirik secara utuh", "Menjiwai dan mengomunikasikan emosi ke penonton"] },
  { nama: "Kualitas Audio / Video", pendek: "AV", hue: "#a78bfa", desc: ["Suara pecah, gambar gelap atau goyang", "Terdengar namun banyak noise", "Jernih, framing rapi", "Jernih, seimbang, framing sinematik"] },
];
const LEVEL = [65, 80, 90, 100];
const LEVEL_LABEL = ["Perlu Bimbingan", "Cukup", "Baik", "Sangat Baik"];
const TUGAS_LABEL: Record<Tugas, string> = { solo: "Solo", duet: "Duet / Trio", aransemen: "Aransemen" };
const TUGAS_HUE: Record<Tugas, string> = { solo: "#38bdf8", duet: "#f472b6", aransemen: "#a78bfa" };
const KELAS = ["9A", "9B", "9C", "9D", "9E", "9F", "9G", "9H", "9I", "9J"];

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
function numOf(c: unknown): number | null {
  if (!c || typeof c !== "object") return null;
  const o = c as { v?: unknown };
  if (typeof o.v === "number") return Number.isFinite(o.v) ? o.v : null;
  const m = txt(c).match(/-?\d+(\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}
function parseLink(raw: string): { embed: string | null; sumber: Setoran["sumber"] } {
  const s = raw.trim();
  if (!s) return { embed: null, sumber: "lain" };
  const file = s.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (file) return { embed: `https://drive.google.com/file/d/${file[1]}/preview`, sumber: "drive" };
  const open = s.match(/drive\.google\.com\/(?:open|uc)\?id=([\w-]+)/);
  if (open) return { embed: `https://drive.google.com/file/d/${open[1]}/preview`, sumber: "drive" };
  const yt = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/);
  if (yt) return { embed: `https://www.youtube.com/embed/${yt[1]}`, sumber: "youtube" };
  if (s.includes("/folders/") || s.includes("folderview")) return { embed: null, sumber: "folder" };
  if (s.includes("photos.app.goo.gl") || s.includes("photos.google.com")) return { embed: null, sumber: "foto" };
  return { embed: null, sumber: "lain" };
}

export default function RuangPraktikPage() {
  const [data, setData] = useState<Setoran[]>([]);
  const [leger, setLeger] = useState<Record<string, number | null>>({});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [semester, setSemester] = useState<Semester>("ganjil");
  const [kelas, setKelas] = useState("semua");
  const [tugas, setTugas] = useState<"semua" | Tugas>("semua");
  const [saring, setSaring] = useState<Saring>("semua");
  const [cari, setCari] = useState("");
  const [urut, setUrut] = useState<Urut>("kelas");
  const [bobot, setBobot] = useState<number[]>([30, 30, 25, 15]);
  const [kktp, setKktp] = useState(75);
  const [padat, setPadat] = useState(false);
  const [video, setVideo] = useState(true);
  const [suara, setSuara] = useState(true);
  const [narrow, setNarrow] = useState(false);

  const [rubrik, setRubrik] = useState<Record<string, number[]>>({});
  const [aktif, setAktif] = useState<string | null>(null);
  const [pilih, setPilih] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [toast, setToast] = useState<{ teks: string; kind: "ok" | "err" | "info" } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ key: string; prev: number | null }[][]>([]);
  const [link, setLink] = useState<"cek" | "on" | "off">("cek");
  const [pin, setPin] = useState<string | null>(null);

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
      const f = kind === "ok" ? 660 : 165;
      osc.frequency.setValueAtTime(f, t);
      if (kind === "ok") osc.frequency.exponentialRampToValueAtTime(f * 2, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    } catch { return; }
  }, [suara]);

  const bilang = useCallback((teks: string, kind: "ok" | "err" | "info" = "ok") => {
    setToast({ teks, kind });
    if (toastT.current) clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToast(null), 4600);
    bunyi(kind === "err" ? "err" : "ok");
  }, [bunyi]);

  const muat = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const response = await fetch(`/api/asas?semester=${semester}`, { cache: "no-store" });
      if (!response.ok) throw new Error(`/api/asas HTTP ${response.status}`);
      const json = await response.json();
      if (json && json.error) throw new Error(String(json.error));

      const cols: Array<{ label?: string }> = (json && json.table && json.table.cols) || [];
      const rows: Array<{ c?: unknown[] }> = (json && json.table && json.table.rows) || [];
      const ix = { nama: 1, skor: 2, kelas: 3 };
      const perKelas: Array<{ i: number; k: string }> = [];
      cols.forEach((c, i) => {
        const h = String((c && c.label) || "").toLowerCase().trim();
        if (!h) return;
        if (h === "column 18" || h === "nama") ix.nama = i;
        else if (h === "skor") ix.skor = i;
        else if (h.includes("pilih kelas")) ix.kelas = i;
        const m = h.match(/pilih nama kelas 9\s*([a-j])/);
        if (m) perKelas.push({ i, k: `9${m[1].toUpperCase()}` });
      });

      const peta = new Map<string, Setoran>();
      for (const r of rows) {
        const c: unknown[] = (r && r.c) || [];
        const nama = txt(c[ix.nama]).toUpperCase().replace(/\s+/g, " ").trim();
        if (!nama || nama === "NAMA SISWA") continue;
        let kls = txt(c[ix.kelas]).toUpperCase().replace(/\s+/g, "");
        if (!/^9[A-J]$/.test(kls)) {
          const hit = perKelas.find((p) => txt(c[p.i]) !== "");
          kls = hit ? hit.k : "";
        }
        if (!/^9[A-J]$/.test(kls)) continue;

        let rawLink = "";
        let tg: Tugas = "solo";
        for (const cell of c) {
          const v = txt(cell);
          const low = v.toLowerCase();
          if (!rawLink && /drive\.google\.com|youtu\.be|youtube\.com|photos\.app\.goo\.gl/.test(low)) rawLink = v;
          if (low.includes("aransemen")) tg = "aransemen";
          else if (low.includes("duet") || low.includes("trio")) tg = "duet";
          else if (low.includes("solo") || low.includes("tunggal")) tg = "solo";
        }
        const parsed = parseLink(rawLink);
        const key = `${kls}::${nama}`;
        const baru: Setoran = {
          key, nama, kelas: kls, tugas: tg, tanggal: txt(c[0]),
          link: rawLink, embed: parsed.embed, sumber: parsed.sumber, skorSheet: numOf(c[ix.skor]),
        };
        const lama = peta.get(key);
        if (lama) {
          peta.set(key, {
            ...lama,
            ...baru,
            skorSheet: baru.skorSheet ?? lama.skorSheet,
            link: baru.link || lama.link,
            embed: baru.embed ?? lama.embed,
          });
        } else {
          peta.set(key, baru);
        }
      }

      const list = Array.from(peta.values());
      setData(list);
      setAktif((p) => (p && list.some((s) => s.key === p) ? p : list.length ? list[0].key : null));

      const mapLeger: Record<string, number | null> = {};
      try {
        const rn = await fetch(`/api/nilai?semester=${semester}`, { cache: "no-store" });
        if (rn.ok) {
          const jn = await rn.json();
          const rowsN: Array<{ c?: unknown[] }> = (jn && jn.table && jn.table.rows) || [];
          for (const r of rowsN) {
            const c: unknown[] = (r && r.c) || [];
            const n = txt(c[0]).toUpperCase().replace(/\s+/g, " ").trim();
            const k = txt(c[2]).toUpperCase().replace(/\s+/g, "");
            if (!n || !/^9[A-J]$/.test(k)) continue;
            mapLeger[`${k}::${n}`] = numOf(c[6]);
          }
        }
      } catch {
        mapLeger;
      }
      setLeger(mapLeger);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }, [semester]);

  const cekLink = useCallback(async () => {
    setLink("cek");
    try {
      const response = await fetch(`/api/sync-status?semester=${semester}`, { cache: "no-store" });
      const json = await response.json();
      setLink(response.ok && json && json.ok !== false ? "on" : "off");
    } catch {
      setLink("off");
    }
  }, [semester]);

  useEffect(() => { void muat(); void cekLink(); }, [muat, cekLink]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LS);
      if (raw) setRubrik(JSON.parse(raw) as Record<string, number[]>);
    } catch { return; }
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem(LS, JSON.stringify(rubrik)); } catch { return; }
  }, [rubrik]);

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
    const mq = window.matchMedia("(max-width: 1180px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    return () => {
      if (toastT.current) clearTimeout(toastT.current);
      if (flashT.current) clearTimeout(flashT.current);
      if (audio.current) void audio.current.close().catch(() => undefined);
    };
  }, []);

  const skor = useCallback((key: string): number | null => {
    const r = rubrik[key];
    if (!r || r.length < 4 || r.some((x) => !x)) return null;
    const total = r.reduce((a, lv, i) => a + LEVEL[lv - 1] * (bobot[i] / 100), 0);
    return Math.round(total);
  }, [rubrik, bobot]);

  const siap = useCallback((key: string): boolean => skor(key) !== null, [skor]);

  const beda = useCallback((s: Setoran): boolean => {
    const n = skor(s.key);
    return n !== null && s.skorSheet !== n;
  }, [skor]);

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    let arr = data.filter((s) =>
      (kelas === "semua" || s.kelas === kelas) &&
      (tugas === "semua" || s.tugas === tugas) &&
      (!q || s.nama.toLowerCase().includes(q))
    );
    if (saring === "belum") arr = arr.filter((s) => !siap(s.key));
    else if (saring === "siap") arr = arr.filter((s) => siap(s.key));
    else if (saring === "sinkron") arr = arr.filter((s) => s.skorSheet !== null && s.skorSheet === skor(s.key));
    else if (saring === "beda") arr = arr.filter((s) => beda(s));
    if (urut === "nama") return [...arr].sort((a, b) => a.nama.localeCompare(b.nama));
    if (urut === "skor") return [...arr].sort((a, b) => (skor(b.key) ?? b.skorSheet ?? -1) - (skor(a.key) ?? a.skorSheet ?? -1));
    if (urut === "baru") return [...arr].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    return [...arr].sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama));
  }, [data, kelas, tugas, cari, saring, urut, siap, skor, beda]);

  const aktifS = data.find((s) => s.key === aktif) ?? null;
  const totalSiap = data.filter((s) => siap(s.key)).length;
  const totalSinkron = data.filter((s) => s.skorSheet !== null && s.skorSheet === skor(s.key)).length;
  const perluSimpan = data.filter((s) => beda(s));

  const setLevel = (key: string, i: number, lv: number) => {
    setRubrik((r) => {
      const arr = [...(r[key] ?? [0, 0, 0, 0])];
      arr[i] = arr[i] === lv ? 0 : lv;
      return { ...r, [key]: arr };
    });
  };

  const kirim = async (s: Setoran, nilai: number): Promise<{ ditulis?: string[] }> => {
    const endpoint = "/api/update-asas";
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (pin) headers["x-write-pin"] = pin;
    const response = await fetch(`${endpoint}?semester=${semester}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ nama: s.nama, kelas: s.kelas, skor: nilai }),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok || (json && json.error)) throw new Error(String((json && json.error) || `HTTP ${response.status}`));
    return json as { ditulis?: string[] };
  };

  const simpanSatu = async (s: Setoran) => {
    const n = skor(s.key);
    if (n === null) { bilang("Lengkapi keempat aspek rubrik dulu", "err"); return; }
    if (!pin) { bilang("🔒 Masukkan PIN dulu di kanan atas untuk menyimpan.", "err"); return; }
    if (busy) return;
    setBusy(true);
    const prev = s.skorSheet;
    setData((p) => p.map((x) => (x.key === s.key ? { ...x, skorSheet: n } : x)));
    setLeger((p) => ({ ...p, [s.key]: n }));
    try {
      const json = await kirim(s, n);
      setUndo((u) => [...u.slice(-19), [{ key: s.key, prev }]]);
      setFlash(s.key);
      if (flashT.current) clearTimeout(flashT.current);
      flashT.current = setTimeout(() => setFlash(null), 1800);
      const tujuan = (json.ditulis ?? []).join(" · ") || "Google Sheet";
      bilang(`✅ ${s.nama} · ${n} → ${tujuan}`);
    } catch (e) {
      setData((p) => p.map((x) => (x.key === s.key ? { ...x, skorSheet: prev } : x)));
      setLeger((p) => ({ ...p, [s.key]: prev }));
      bilang(`❌ ${s.nama}: ${e instanceof Error ? e.message : "gagal"}`, "err");
    } finally {
      setBusy(false);
    }
  };

  const simpanSemua = async () => {
    if (!pin) { bilang("🔒 Masukkan PIN dulu di kanan atas untuk menyimpan.", "err"); return; }
    if (busy || perluSimpan.length === 0) return;
    setBusy(true);
    const targets = [...perluSimpan];
    setProgress({ done: 0, total: targets.length });
    const batch: { key: string; prev: number | null }[] = [];
    let gagal = 0;
    for (let i = 0; i < targets.length; i++) {
      const s = targets[i];
      const n = skor(s.key);
      if (n === null) continue;
      const prev = s.skorSheet;
      try {
        await kirim(s, n);
        batch.push({ key: s.key, prev });
        setData((p) => p.map((x) => (x.key === s.key ? { ...x, skorSheet: n } : x)));
        setLeger((p) => ({ ...p, [s.key]: n }));
      } catch {
        gagal++;
      }
      setProgress({ done: i + 1, total: targets.length });
    }
    if (batch.length) setUndo((u) => [...u.slice(-19), batch]);
    setProgress(null);
    setBusy(false);
    if (gagal) bilang(`⚠️ ${batch.length} tersimpan, ${gagal} gagal`, "err");
    else bilang(`✅ ${batch.length} nilai ASAS Praktik tersimpan ke Google Sheet & Leger`);
  };

  useEffect(() => { saveRef.current = () => { void simpanSemua(); }; });

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveRef.current();
      }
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
        const s = data.find((x) => x.key === e.key);
        if (!s) continue;
        await kirim(s, e.prev ?? 0);
        setData((p) => p.map((x) => (x.key === e.key ? { ...x, skorSheet: e.prev } : x)));
        setLeger((p) => ({ ...p, [e.key]: e.prev }));
      }
      setUndo((u) => u.slice(0, -1));
      bilang(`↩️ ${batch.length} nilai dikembalikan`);
    } catch (e) {
      bilang(`❌ Undo gagal: ${e instanceof Error ? e.message : "kesalahan"}`, "err");
    } finally {
      setBusy(false);
    }
  };

  const togglePilih = (k: string) => setPilih((p) => {
    const n = new Set(p);
    if (n.has(k)) n.delete(k); else n.add(k);
    return n;
  });

  const massal = (lv: number) => {
    if (pilih.size === 0) { bilang("Centang dulu siswa yang dituju", "err"); return; }
    setRubrik((r) => {
      const c = { ...r };
      pilih.forEach((k) => { c[k] = [lv, lv, lv, lv]; });
      return c;
    });
    bilang(`🎚️ Semua aspek = ${LEVEL_LABEL[lv - 1]} untuk ${pilih.size} siswa · tekan SIMPAN SEMUA`, "info");
  };

  const ekspor = () => {
    const head = ["Kelas", "Nama", "Tugas", "Tanggal", "Teknik", "Intonasi", "Ekspresi", "AV", "Skor Rubrik", "Skor Sheet", "Link"];
    const body = daftar.map((s) => {
      const r = rubrik[s.key] ?? [0, 0, 0, 0];
      return [s.kelas, s.nama, TUGAS_LABEL[s.tugas], s.tanggal, ...r.map((x) => x || ""), skor(s.key) ?? "", s.skorSheet ?? "", s.link];
    });
    const csv = [head, ...body].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `asas-praktik-${semester}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    bilang(`📤 ${daftar.length} baris diekspor`);
  };

  const led = link === "on" ? C.green : link === "off" ? C.red : C.amber;
  const ctl: React.CSSProperties = { background: C.void, border: `1px solid ${C.line2}`, color: C.ink, borderRadius: 8, padding: "7px 10px", fontSize: 12.5, fontWeight: 600 };
  const btn: React.CSSProperties = { ...ctl, cursor: "pointer", background: C.strip, fontWeight: 700 };

  const statistik: Stat[] = [
    { l: "Setoran masuk", v: data.length, c: C.ink },
    { l: "Rubrik lengkap", v: totalSiap, c: C.amber },
    { l: "Sinkron ke sheet", v: totalSinkron, c: C.green },
    { l: "Perlu disimpan", v: perluSimpan.length, c: C.warn },
  ];

  const panel = (s: Setoran) => {
    const nRub = skor(s.key);
    const kartu: Stat[] = [
      { l: "Skor rubrik", v: nRub ?? "—", c: C.amber },
      { l: "Skor di sheet", v: s.skorSheet ?? "—", c: C.cyan },
      { l: "Skor di leger", v: leger[s.key] ?? "—", c: C.violet },
    ];
    return (
      <>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, lineHeight: 1.2 }}>{s.nama}</h2>
            <div style={{ fontSize: 12.5, color: C.mute, marginTop: 3 }}>
              Kelas {s.kelas} · {s.tanggal || "tanggal tidak tercatat"}
            </div>
          </div>
          <span style={{ padding: "5px 12px", borderRadius: 999, fontSize: 11.5, fontWeight: 900, color: "#12061f", background: TUGAS_HUE[s.tugas] }}>
            {TUGAS_LABEL[s.tugas].toUpperCase()}
          </span>
          {s.link ? (
            <a href={s.link} target="_blank" rel="noreferrer" className="pr-b" style={{ ...btn, textDecoration: "none", display: "inline-block" }}>↗ Buka sumber</a>
          ) : null}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12, alignItems: "center" }}>
          {kartu.map((k) => (
            <div key={k.l} style={{ background: C.void, border: `1px solid ${C.line}`, borderRadius: 11, padding: "9px 15px", minWidth: 120 }}>
              <div style={{ fontSize: 10.5, color: C.dim }}>{k.l}</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: k.c }}>{k.v}</div>
            </div>
          ))}
          {flash === s.key ? (
            <div className="pr-eq" style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 40, padding: "0 8px" }}>
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} style={{ height: 30, animationDelay: `${i * 0.09}s` }} />
              ))}
            </div>
          ) : null}
        </div>

        {video ? (
          <div style={{ marginBottom: 14, borderRadius: 13, overflow: "hidden", border: `1px solid ${C.line2}`, background: "#000" }}>
            {s.embed ? (
              <iframe
                src={s.embed}
                title={`Video ${s.nama}`}
                allow="autoplay; encrypted-media; fullscreen"
                allowFullScreen
                style={{ width: "100%", height: narrow ? 240 : 400, border: 0, display: "block" }}
              />
            ) : (
              <div style={{ padding: 26, textAlign: "center", background: C.desk }}>
                <div style={{ fontSize: 13, color: C.warn, fontWeight: 800, marginBottom: 6 }}>
                  {s.sumber === "folder" ? "📁 Tautan berupa folder Drive — tidak dapat diputar di dalam aplikasi"
                    : s.sumber === "foto" ? "🖼️ Tautan Google Photos — tidak dapat disematkan"
                      : "🔗 Tautan tidak dikenali atau kosong"}
                </div>
                <div style={{ fontSize: 12, color: C.mute, marginBottom: 10 }}>Penilaian tetap dapat diberikan; buka videonya lewat tombol di bawah.</div>
                {s.link ? (
                  <a href={s.link} target="_blank" rel="noreferrer" className="pr-b" style={{ ...btn, textDecoration: "none", display: "inline-block" }}>↗ Buka di tab baru</a>
                ) : null}
              </div>
            )}
          </div>
        ) : null}

        <div style={{ display: "grid", gap: 10 }}>
          {ASPEK.map((a, i) => {
            const lv = (rubrik[s.key] ?? [0, 0, 0, 0])[i];
            return (
              <div key={a.pendek} style={{ background: C.desk, border: `1px solid ${lv ? a.hue : C.line}`, borderRadius: 12, padding: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9 }}>
                  <b style={{ fontSize: 13, color: a.hue, flex: 1 }}>{i + 1}. {a.nama}</b>
                  <span style={{ fontSize: 11, color: C.dim, fontWeight: 800 }}>bobot {bobot[i]}%</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr 1fr" : "repeat(4,1fr)", gap: 7 }}>
                  {LEVEL_LABEL.map((l, j) => {
                    const on = lv === j + 1;
                    return (
                      <button
                        key={l}
                        className="pr-b"
                        onClick={() => setLevel(s.key, i, j + 1)}
                        style={{
                          textAlign: "left", cursor: "pointer", borderRadius: 9, padding: "9px 10px",
                          background: on ? a.hue : C.void, color: on ? "#160a24" : C.mute,
                          border: `1px solid ${on ? a.hue : C.line2}`,
                        }}
                      >
                        <div style={{ fontSize: 11.5, fontWeight: 900 }}>{j + 1} · {l} · {LEVEL[j]}</div>
                        <div style={{ fontSize: 10.5, marginTop: 3, lineHeight: 1.4, opacity: on ? 0.85 : 0.7 }}>{a.desc[j]}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 14 }}>
          <button className="pr-b" onClick={() => setRubrik((r) => ({ ...r, [s.key]: [0, 0, 0, 0] }))} style={btn}>✕ Kosongkan rubrik</button>
          <button
            className="pr-b"
            onClick={() => void simpanSatu(s)}
            disabled={busy || nRub === null || !pin}
            title={!pin ? "Buka PIN dulu untuk menyimpan" : undefined}
            style={{
              flex: 1, minWidth: 220, border: 0, borderRadius: 11, padding: "14px",
              fontWeight: 900, fontSize: 14, cursor: nRub !== null && pin ? "pointer" : "default",
              background: nRub !== null && pin ? `linear-gradient(100deg,${C.green},${C.lime})` : C.strip,
              color: nRub !== null && pin ? "#042b1c" : C.dim,
            }}
          >
            💾 SIMPAN {nRub ?? "—"} KE GOOGLE SHEET & LEGER
          </button>
        </div>
      </>
    );
  };

  return (
    <>
      <style>{`
        .pr-root{min-height:100vh;color:${C.ink};font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
          background:
            radial-gradient(1000px 520px at 4% -12%, rgba(167,139,250,.22), transparent 62%),
            radial-gradient(820px 460px at 98% -4%, rgba(56,189,248,.16), transparent 60%),
            radial-gradient(760px 520px at 46% 118%, rgba(244,114,182,.13), transparent 62%),
            ${C.stage};}
        .pr-top{position:sticky;top:0;z-index:40;padding:11px 18px;
          background:linear-gradient(180deg,rgba(8,4,26,.97),rgba(15,8,36,.93));
          border-bottom:1px solid ${C.line2};backdrop-filter:blur(12px)}
        .pr-scroll{overflow:auto;scrollbar-width:thin;scrollbar-color:${C.amber} ${C.desk}}
        .pr-scroll::-webkit-scrollbar{width:12px;height:12px}
        .pr-scroll::-webkit-scrollbar-track{background:${C.desk};border-radius:12px}
        .pr-scroll::-webkit-scrollbar-thumb{border-radius:12px;border:3px solid ${C.desk};background:linear-gradient(120deg,${C.amber},${C.magenta})}
        .pr-scroll::-webkit-scrollbar-thumb:hover{background:linear-gradient(120deg,#ffc85c,#f9a8d4)}
        .pr-scroll::-webkit-scrollbar-corner{background:${C.desk}}
        .pr-b{transition:transform .14s ease,box-shadow .14s ease,background .14s ease,border-color .14s ease}
        .pr-b:hover{transform:translateY(-1px)}
        .pr-b:active{transform:translateY(0)}
        .pr-b:focus-visible{outline:2px solid ${C.amber};outline-offset:2px}
        .pr-range{-webkit-appearance:none;appearance:none;height:6px;border-radius:6px;outline:none;cursor:pointer}
        .pr-range::-webkit-slider-thumb{-webkit-appearance:none;width:17px;height:17px;border-radius:50%;background:${C.amber};border:2px solid ${C.void};cursor:grab}
        .pr-range::-moz-range-thumb{width:15px;height:15px;border-radius:50%;background:${C.amber};border:2px solid ${C.void};cursor:grab}
        @keyframes prToast{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:none}}
        @keyframes prLed{0%,100%{box-shadow:0 0 0 0 rgba(52,211,153,.55)}50%{box-shadow:0 0 0 7px rgba(52,211,153,0)}}
        @keyframes prGlow{0%,100%{box-shadow:0 0 0 0 rgba(52,211,153,.5)}50%{box-shadow:0 0 0 11px rgba(52,211,153,0)}}
        @keyframes prEq{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}
        .pr-toast{animation:prToast .2s ease-out}
        .pr-eq span{display:block;width:3px;border-radius:2px;background:${C.lime};animation:prEq .7s ease-in-out infinite}
        @media print{.pr-top,.pr-toast{display:none!important}}
      `}</style>

      <div className="pr-root">
        <div className="pr-top">
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <Link href="/" className="pr-b" style={{ color: C.amber, textDecoration: "none", fontSize: 13, fontWeight: 800 }}>← Dashboard</Link>
            <span style={{ fontSize: 21, fontWeight: 900, letterSpacing: 0.6, color: C.amber }}>🎬 RUANG PRAKTIK ASAS</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 11px", borderRadius: 999, background: C.desk, border: `1px solid ${led}`, fontSize: 11.5, fontWeight: 800 }}>
              <span style={{ width: 8, height: 8, borderRadius: 8, background: led, animation: link === "on" ? "prLed 2.4s infinite" : undefined }} />
              {link === "on" ? "SINKRON AKTIF" : link === "off" ? "TERPUTUS" : "MEMERIKSA…"}
            </span>
            <span style={{ fontSize: 11, color: C.amber, fontWeight: 900, padding: "4px 10px", borderRadius: 999, background: C.void, border: `1px solid ${C.line2}` }}>
              📅 SEMESTER {semester.toUpperCase()}
            </span>
            {!narrow ? <span style={{ fontSize: 11, color: C.dim }}>{data.length} setoran · {totalSinkron} sinkron · {STAMP}</span> : null}

            <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <PinGate onUnlocked={setPin} />
              {perluSimpan.length > 0 ? (
                <span style={{ fontSize: 11.5, fontWeight: 900, color: C.void, background: C.warn, padding: "4px 10px", borderRadius: 999 }}>
                  {perluSimpan.length} belum ke sheet
                </span>
              ) : null}
              <button className="pr-b" onClick={() => setSuara((v) => !v)} style={{ ...btn, padding: "6px 10px", fontSize: 12 }}>{suara ? "🔊 Bunyi" : "🔇 Bisu"}</button>
              <button className="pr-b" onClick={() => void undoLast()} disabled={busy || undo.length === 0 || !pin} style={{ ...btn, opacity: undo.length && pin ? 1 : 0.45 }}>↩️ Undo</button>
              <button
                className="pr-b"
                onClick={() => void simpanSemua()}
                disabled={busy || perluSimpan.length === 0 || !pin}
                title={!pin ? "Buka PIN dulu untuk menyimpan" : undefined}
                style={{
                  border: 0, cursor: perluSimpan.length && pin ? "pointer" : "default", borderRadius: 999,
                  padding: "10px 20px", fontWeight: 900, fontSize: 13.5,
                  background: perluSimpan.length && pin ? `linear-gradient(100deg,${C.green},${C.lime})` : C.strip,
                  color: perluSimpan.length && pin ? "#042b1c" : C.dim,
                  animation: perluSimpan.length && pin ? "prGlow 2.2s infinite" : undefined,
                }}
              >
                💾 SIMPAN SEMUA ({perluSimpan.length})
              </button>
            </div>
          </div>
          <div style={{ marginTop: 8, fontSize: 12.5, color: pin ? C.green : C.amber, fontWeight: 800 }}>
            {pin ? "🔓 PIN AKTIF — tombol SIMPAN sudah terbuka, silakan edit & simpan." : "🔒 Masukkan PIN pada kotak di kanan atas, lalu klik BUKA untuk mengaktifkan tombol SIMPAN."}
          </div>
          <div style={{ marginTop: 4, fontSize: 12.5, color: C.mute }}>
            Nilai rubrik <b style={{ color: C.amber }}>baru masuk ke Leger & Google Sheet setelah menekan SIMPAN</b>. Ctrl+S menyimpan semua.
          </div>
          {progress ? (
            <div style={{ marginTop: 8 }}>
              <div style={{ height: 7, background: C.desk, borderRadius: 6, overflow: "hidden", border: `1px solid ${C.line}` }}>
                <div style={{ width: `${(progress.done / progress.total) * 100}%`, height: "100%", background: `linear-gradient(90deg,${C.green},${C.lime})`, transition: "width .2s" }} />
              </div>
              <div style={{ fontSize: 10.5, color: C.mute, marginTop: 3 }}>Menyimpan {progress.done}/{progress.total} siswa…</div>
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", flexDirection: narrow ? "column" : "row", alignItems: "stretch", height: narrow ? "auto" : "calc(100vh - 140px)" }}>
          <aside className="pr-scroll" style={{
            width: narrow ? "100%" : 272, flexShrink: 0, padding: 14,
            borderRight: narrow ? "none" : `1px solid ${C.line}`,
            borderBottom: narrow ? `1px solid ${C.line}` : "none",
            background: "linear-gradient(180deg,rgba(29,20,66,.66),rgba(15,8,36,.35))",
          }}>
            <div style={{ fontSize: 11, color: C.dim, fontWeight: 900, letterSpacing: 0.8, marginBottom: 9 }}>PENGATURAN PENILAIAN</div>

            <div style={{ display: "inline-flex", background: C.void, borderRadius: 8, border: `1px solid ${C.line2}`, overflow: "hidden", width: "100%", marginBottom: 7 }}>
              <button className="pr-b" onClick={() => gantiSemester("ganjil")} style={{ ...btn, flex: 1, background: semester === "ganjil" ? C.amber : "transparent", color: semester === "ganjil" ? "#000" : C.ink, border: 0, borderRadius: 0, padding: "6px 12px" }}>GANJIL</button>
              <button className="pr-b" onClick={() => gantiSemester("genap")} style={{ ...btn, flex: 1, background: semester === "genap" ? C.amber : "transparent", color: semester === "genap" ? "#000" : C.ink, border: 0, borderRadius: 0, padding: "6px 12px" }}>GENAP</button>
            </div>

            <select value={kelas} onChange={(e) => setKelas(e.target.value)} aria-label="Kelas" style={{ ...ctl, width: "100%", marginBottom: 7 }}>
              <option value="semua">Semua kelas</option>
              {KELAS.map((k) => <option key={k} value={k}>{k} · {data.filter((s) => s.kelas === k).length}</option>)}
            </select>
            <select value={tugas} onChange={(e) => setTugas(e.target.value as "semua" | Tugas)} aria-label="Jenis tugas" style={{ ...ctl, width: "100%", marginBottom: 7 }}>
              <option value="semua">Semua jenis tugas</option>
              <option value="solo">Solo</option>
              <option value="duet">Duet / Trio</option>
              <option value="aransemen">Aransemen</option>
            </select>
            <select value={saring} onChange={(e) => setSaring(e.target.value as Saring)} aria-label="Status" style={{ ...ctl, width: "100%", marginBottom: 7 }}>
              <option value="semua">Semua status</option>
              <option value="belum">Rubrik belum lengkap</option>
              <option value="siap">Rubrik lengkap</option>
              <option value="beda">Belum tersimpan ke sheet</option>
              <option value="sinkron">Sudah sinkron</option>
            </select>
            <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="🔍 cari nama…" aria-label="Cari nama" style={{ ...ctl, width: "100%", marginBottom: 7, fontWeight: 500 }} />
            <select value={urut} onChange={(e) => setUrut(e.target.value as Urut)} aria-label="Urutkan" style={{ ...ctl, width: "100%", marginBottom: 11 }}>
              <option value="kelas">Urut: Kelas + Nama</option>
              <option value="nama">Urut: Nama</option>
              <option value="skor">Urut: Skor tertinggi</option>
              <option value="baru">Urut: Setoran terbaru</option>
            </select>

            <div style={{ fontSize: 10.5, color: C.dim, fontWeight: 900, letterSpacing: 0.6, marginBottom: 7 }}>BOBOT ASPEK</div>
            {ASPEK.map((a, i) => (
              <div key={a.pendek} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 11, width: 30, color: a.hue, fontWeight: 900 }}>{a.pendek}</span>
                <input
                  className="pr-range" type="range" min={0} max={60} step={5} value={bobot[i]}
                  aria-label={`Bobot ${a.nama}`}
                  onChange={(e) => setBobot((b) => b.map((x, j) => (j === i ? Number(e.target.value) : x)))}
                  style={{ flex: 1, background: `linear-gradient(90deg,${a.hue} ${(bobot[i] / 60) * 100}%,${C.line} ${(bobot[i] / 60) * 100}%)` }}
                />
                <b style={{ fontSize: 11, width: 32, textAlign: "right" }}>{bobot[i]}%</b>
              </div>
            ))}
            <button className="pr-b" onClick={() => setBobot([30, 30, 25, 15])} style={{ ...btn, width: "100%", marginBottom: 11, fontSize: 11.5 }}>↺ Reset bobot 30/30/25/15</button>

            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 11 }}>
              <span style={{ fontSize: 10.5, color: C.dim, fontWeight: 900, letterSpacing: 0.6 }}>KKTP</span>
              <button className="pr-b" onClick={() => setKktp((v) => Math.max(0, v - 5))} style={{ ...btn, padding: "4px 11px" }}>−</button>
              <b style={{ fontSize: 17, color: C.amber, minWidth: 30, textAlign: "center" }}>{kktp}</b>
              <button className="pr-b" onClick={() => setKktp((v) => Math.min(100, v +  1))} style={{ ...btn, padding: "4px 11px" }}>+</button>
            </div>

            <div style={{ display: "flex", gap: 6, marginBottom: 11 }}>
              <button className="pr-b" onClick={() => setVideo((v) => !v)} style={{ ...btn, flex: 1, background: video ? C.cyan : C.strip, color: video ? "#04222e" : C.ink }}>{video ? "📺 Video" : "🚫 Video"}</button>
              <button className="pr-b" onClick={() => setPadat((v) => !v)} style={{ ...btn, flex: 1 }}>{padat ? "🔍 Lega" : "📐 Ringkas"}</button>
            </div>

            <div style={{ background: C.void, border: `1px solid ${C.line}`, borderRadius: 11, padding: 11, marginBottom: 11 }}>
              {statistik.map((k) => (
                <div key={k.l} style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 5 }}>
                  <span style={{ color: C.dim }}>{k.l}</span>
                  <b style={{ color: k.c }}>{k.v}</b>
                </div>
              ))}
            </div>

            <div style={{ fontSize: 10.5, color: C.dim, fontWeight: 900, letterSpacing: 0.6, marginBottom: 6 }}>MASSAL · {pilih.size} dipilih</div>
            <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
              <button className="pr-b" onClick={() => setPilih(new Set(daftar.map((s) => s.key)))} style={{ ...btn, flex: 1, fontSize: 11.5 }}>Pilih semua</button>
              <button className="pr-b" onClick={() => setPilih(new Set())} style={{ ...btn, flex: 1, fontSize: 11.5 }}>Kosongkan</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 11 }}>
              {LEVEL_LABEL.map((l, i) => (
                <button key={l} className="pr-b" onClick={() => massal(i + 1)} style={{ ...btn, fontSize: 10.5, padding: "6px 6px", background: C.violet, color: "#1b0f33", border: 0 }}>{l}</button>
              ))}
            </div>

            <div style={{ display: "grid", gap: 6 }}>
              <button className="pr-b" onClick={ekspor} style={btn}>📤 Ekspor CSV</button>
              <button className="pr-b" onClick={() => { void muat(); void cekLink(); bilang("🔄 Menyegarkan data", "info"); }} style={btn}>♻️ Muat ulang</button>
              <Link href="/rapor" className="pr-b" style={{ ...btn, textAlign: "center", textDecoration: "none", display: "block" }}>📊 Buka Leger & Rapor</Link>
            </div>
          </aside>

          <div className="pr-scroll" style={{ width: narrow ? "100%" : 296, flexShrink: 0, borderRight: narrow ? "none" : `1px solid ${C.line}`, borderBottom: narrow ? `1px solid ${C.line}` : "none", padding: 12, maxHeight: narrow ? 340 : undefined }}>
            <div style={{ fontSize: 11, color: C.dim, fontWeight: 900, letterSpacing: 0.7, marginBottom: 9 }}>SETORAN · {daftar.length}</div>
            {loading ? <div style={{ color: C.mute, fontSize: 12.5 }}>Memuat setoran…</div> : null}
            {err ? <div style={{ padding: 11, borderRadius: 9, background: "#3a1220", border: `1px solid ${C.red}`, fontSize: 12 }}>❌ {err}</div> : null}
            {daftar.map((s, i) => {
              const n = skor(s.key);
              const dirty = beda(s);
              const on = s.key === aktif;
              return (
                <div
                  key={s.key}
                  onClick={() => setAktif(s.key)}
                  style={{
                    display: "flex", gap: 8, alignItems: "center", marginBottom: 6,
                    padding: padat ? "7px 9px" : "10px 10px", borderRadius: 10, cursor: "pointer",
                    background: flash === s.key ? "#0f3d2e" : on ? C.strip : C.desk,
                    border: `1px solid ${flash === s.key ? C.green : on ? C.amber : dirty ? C.warn : C.line}`,
                  }}
                >
                  <input
                    type="checkbox" checked={pilih.has(s.key)}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => togglePilih(s.key)}
                    aria-label={`Pilih ${s.nama}`}
                    style={{ accentColor: C.amber, cursor: "pointer" }}
                  />
                  <span style={{ fontSize: 10, color: C.dim, width: 18 }}>{i + 1}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.nama}</div>
                    <div style={{ fontSize: 10, color: C.dim }}>
                      <span style={{ color: TUGAS_HUE[s.tugas], fontWeight: 800 }}>{s.kelas} · {TUGAS_LABEL[s.tugas]}</span>
                      {dirty ? <span style={{ color: C.warn, fontWeight: 800 }}> · belum simpan</span> : null}
                    </div>
                  </div>
                  <b style={{ fontSize: 15, color: n === null ? C.dim : n >= kktp ? C.green : C.red }}>{n ?? s.skorSheet ?? "—"}</b>
                </div>
              );
            })}
            {!loading && daftar.length === 0 ? <div style={{ color: C.dim, fontSize: 12.5, padding: 12 }}>Tidak ada setoran yang cocok.</div> : null}
          </div>

          <main className="pr-scroll" style={{ flex: 1, minHeight: 0, padding: 16 }}>
            {!aktifS && !loading ? <div style={{ color: C.mute }}>Pilih satu setoran di daftar untuk mulai menilai.</div> : null}
            {aktifS ? panel(aktifS) : null}
          </main>
        </div>

        {toast ? (
          <div className="pr-toast" role="status" style={{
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

