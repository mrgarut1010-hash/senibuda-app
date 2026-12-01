"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  JENIS, ELEMEN, PRINSIP, BULAN_GANJIL, BULAN_GENAP, LEVEL_LABEL, SEED,
  type Dok, type Jenis, type Semester, type StatusDok,
} from "@/lib/perangkat-data";
import "./perangkat.css";

type Cfg = {
  skala: number; rapat: "rapat" | "normal" | "luas"; tema: "panggung" | "kertas";
  aksen: string; jpMinggu: number; mingguEfektif: number; levelRubrik: number;
  panduan: boolean; guides: boolean; mode: "sunting" | "baca";
};
const CFG_AWAL: Cfg = {
  skala: 100, rapat: "normal", tema: "panggung", aksen: "#ffb020",
  jpMinggu: 2, mingguEfektif: 18, levelRubrik: 4, panduan: true, guides: false, mode: "sunting",
};
const SWATCH = ["#ffb020", "#22d3ee", "#a3e635", "#f0338f", "#a78bfa", "#38bdf8", "#fb7185", "#34d399"];
const KUNCI_DOK = "pk-dok"; const KUNCI_CFG = "pk-cfg"; const KUNCI_VIEW = "pk-views";
const hue = (j: Jenis) => JENIS.find((x) => x.key === j)?.hue ?? "var(--pk-aksen)";
const labelJenis = (j: Jenis) => JENIS.find((x) => x.key === j)?.label ?? j;
const uid = () => "pk" + Date.now().toString(36) + Math.floor(Math.random() * 999);
const tglID = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
function baca<T>(k: string, d: T): T {
  if (typeof window === "undefined") return d;
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; }
}

export default function RuangPerangkat() {
  const [dok, setDok] = useState<Dok[]>([]);
  const [cfg, setCfg] = useState<Cfg>(CFG_AWAL);
  const [siap, setSiap] = useState(false);
  const [jenisFilter, setJenisFilter] = useState<Jenis | "semua">("semua");
  const [semFilter, setSemFilter] = useState<Semester | "semua">("semua");
  const [statusFilter, setStatusFilter] = useState<StatusDok | "semua">("semua");
  const [q, setQ] = useState("");
  const [urutKey, setUrutKey] = useState<"urut" | "judul" | "jp" | "diubah">("urut");
  const [arah, setArah] = useState<1 | -1>(1);
  const [aktifId, setAktifId] = useState<string | null>(null);
  const [pilih, setPilih] = useState<string[]>([]);
  const [laci, setLaci] = useState(false);
  const [undo, setUndo] = useState<{ dok: Dok[]; label: string } | null>(null);
  const [views, setViews] = useState<{ id: string; nama: string; cfg: Cfg; jenis: Jenis | "semua"; q: string }[]>([]);
  const [bunyi, setBunyi] = useState(true);
  const [pesan, setPesan] = useState<string | null>(null);
  const [seret, setSeret] = useState<string | null>(null);
  const [jatuh, setJatuh] = useState<string | null>(null);
  const cariRef = useRef<HTMLInputElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const jamUndo = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jamPesan = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const d = baca<Dok[] | null>(KUNCI_DOK, null);
    setDok(Array.isArray(d) && d.length ? d : SEED);
    setCfg({ ...CFG_AWAL, ...baca<Partial<Cfg>>(KUNCI_CFG, {}) });
    setViews(baca<typeof views>(KUNCI_VIEW, []));
    setSiap(true);
  }, []);
  useEffect(() => { if (siap) localStorage.setItem(KUNCI_DOK, JSON.stringify(dok)); }, [dok, siap]);
  useEffect(() => { if (siap) localStorage.setItem(KUNCI_CFG, JSON.stringify(cfg)); }, [cfg, siap]);
  useEffect(() => { if (siap) localStorage.setItem(KUNCI_VIEW, JSON.stringify(views)); }, [views, siap]);
  useEffect(() => { document.documentElement.dataset.tema = cfg.tema; }, [cfg.tema]);

  const tik = useCallback((f: number, d = 0.1) => {
    if (!bunyi || typeof window === "undefined") return;
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!audio.current) audio.current = new Ctx();
      const ctx = audio.current;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.07, ctx.currentTime + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d);
      o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + d + 0.02);
    } catch { /* audio tidak tersedia */ }
  }, [bunyi]);

  const kabar = useCallback((t: string) => {
    setPesan(t);
    if (jamPesan.current) clearTimeout(jamPesan.current);
    jamPesan.current = setTimeout(() => setPesan(null), 5000);
  }, []);

  const tampak = useMemo(() => {
    const teks = q.trim().toLowerCase();
    const out = dok.filter((d) => {
      if (jenisFilter !== "semua" && d.jenis !== jenisFilter) return false;
      if (semFilter !== "semua" && d.semester !== semFilter) return false;
      if (statusFilter !== "semua" && d.status !== statusFilter) return false;
      if (teks && !(d.judul + " " + d.kode + " " + d.isi + " " + d.tujuan.join(" ")).toLowerCase().includes(teks)) return false;
      return true;
    });
    return [...out].sort((a, b) => {
      let r = 0;
      if (urutKey === "judul") r = a.judul.localeCompare(b.judul);
      else if (urutKey === "jp") r = a.jp - b.jp;
      else if (urutKey === "diubah") r = a.diubah.localeCompare(b.diubah);
      else r = a.urut - b.urut;
      return r * arah;
    });
  }, [dok, jenisFilter, semFilter, statusFilter, q, urutKey, arah]);

  const aktif = useMemo(() => dok.find((d) => d.id === aktifId) ?? null, [dok, aktifId]);
  useEffect(() => {
    if (!aktifId && tampak.length) setAktifId(tampak[0].id);
    else if (aktifId && !tampak.some((d) => d.id === aktifId)) setAktifId(tampak[0]?.id ?? null);
  }, [tampak, aktifId]);

  const stat = useMemo(() => {
    const perJenis = JENIS.map((j) => ({ ...j, n: dok.filter((d) => d.jenis === j.key).length }));
    const jpGanjil = dok.filter((d) => d.jenis === "promes" && d.semester === "ganjil")
      .reduce((a, d) => a + d.promes.flat().reduce((x, y) => x + y, 0), 0);
    return {
      total: dok.length, perJenis, jpGanjil,
      final: dok.filter((d) => d.status === "final").length,
      draf: dok.filter((d) => d.status === "draf").length,
      soal: dok.reduce((a, d) => a + d.soal.length, 0),
      langkah: dok.reduce((a, d) => a + d.langkah.length, 0),
      target: cfg.jpMinggu * cfg.mingguEfektif,
    };
  }, [dok, cfg.jpMinggu, cfg.mingguEfektif]);

  const pasangUndo = useCallback((snapshot: Dok[], label: string) => {
    setUndo({ dok: snapshot, label });
    if (jamUndo.current) clearTimeout(jamUndo.current);
    jamUndo.current = setTimeout(() => setUndo(null), 8000);
  }, []);
  const urungkan = useCallback(() => {
    if (!undo) return;
    setDok(undo.dok); setUndo(null);
    if (jamUndo.current) clearTimeout(jamUndo.current);
    tik(659, 0.13); kabar("Dibatalkan: " + undo.label);
  }, [undo, tik, kabar]);

  const ubah = useCallback((id: string, patch: Partial<Dok>) => {
    setDok((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch, diubah: new Date().toISOString() } : d)));
  }, []);

  const tambah = useCallback((jenis: Jenis) => {
    const baru: Dok = {
      id: uid(), jenis, judul: labelJenis(jenis) + " Baru", kode: "", semester: "ganjil", status: "draf",
      urut: dok.length + 1, jp: jenis === "promes" ? stat.target : 4, elemen: ELEMEN[0], isi: "",
      tujuan: [], langkah: [], kriteria: [], aspek: [], soal: [],
      promes: jenis === "promes" ? BULAN_GANJIL.map(() => [0, 0, 0, 0]) : [],
      refleksi: [], catatan: "", diubah: new Date().toISOString(),
    };
    setDok((p) => [...p, baru]);
    setJenisFilter(jenis); setAktifId(baru.id); tik(1046, 0.14);
    kabar("Dokumen baru dibuat. Silakan lengkapi isinya.");
  }, [dok.length, stat.target, tik, kabar]);

  const hapus = useCallback((ids: string[]) => {
    if (!ids.length) return;
    pasangUndo(dok, ids.length + " dokumen dihapus");
    setDok((p) => p.filter((d) => !ids.includes(d.id)));
    setPilih([]); setLaci(false); tik(196, 0.2);
  }, [dok, pasangUndo, tik]);

  const gandakan = useCallback((d: Dok) => {
    const c: Dok = { ...d, id: uid(), judul: d.judul + " (salinan)", status: "draf", urut: dok.length + 1, diubah: new Date().toISOString() };
    setDok((p) => [...p, c]); setAktifId(c.id); tik(880, 0.12); kabar("Dokumen digandakan sebagai draf.");
  }, [dok.length, tik, kabar]);

  const jatuhKe = useCallback((targetId: string) => {
    if (!seret || seret === targetId) { setSeret(null); setJatuh(null); return; }
    setDok((prev) => {
      const urutList = [...prev].sort((a, b) => a.urut - b.urut);
      const dari = urutList.findIndex((d) => d.id === seret);
      const ke = urutList.findIndex((d) => d.id === targetId);
      if (dari < 0 || ke < 0) return prev;
      const [p] = urutList.splice(dari, 1); urutList.splice(ke, 0, p);
      const nomor = new Map(urutList.map((d, i) => [d.id, i + 1]));
      return prev.map((d) => (nomor.has(d.id) ? { ...d, urut: nomor.get(d.id)! } : d));
    });
    setSeret(null); setJatuh(null); setUrutKey("urut"); setArah(1); tik(440, 0.09);
  }, [seret, tik]);

  const acakJP = useCallback(() => {
    pasangUndo(dok, "distribusi JP diacak");
    setDok((prev) => prev.map((d) => {
      if (d.jenis !== "promes") return d;
      const grid = d.promes.map((b) => b.map(() => (Math.random() < 0.22 ? 0 : cfg.jpMinggu)));
      return { ...d, promes: grid, jp: grid.flat().reduce((a, b) => a + b, 0), diubah: new Date().toISOString() };
    }));
    tik(740, 0.14);
  }, [dok, cfg.jpMinggu, pasangUndo, tik]);

  const unduh = (nama: string, isi: string, tipe: string) => {
    const blob = new Blob([isi], { type: tipe });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nama; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    tik(622, 0.15); kabar("Berkas " + nama + " diunduh.");
  };

  const markdown = (d: Dok): string => {
    const bulan = d.semester === "ganjil" ? BULAN_GANJIL : BULAN_GENAP;
    const l: string[] = ["# " + d.judul, "", "**Jenis:** " + labelJenis(d.jenis) + " - **Kode:** " + (d.kode || "-") + " - **Semester:** " + d.semester + " - **JP:** " + d.jp, "", d.isi, ""];
    if (d.tujuan.length) { l.push("## Tujuan / Butir"); d.tujuan.forEach((t, i) => l.push((i + 1) + ". " + t)); l.push(""); }
    if (d.langkah.length) { l.push("## Langkah", "", "| Tahap | Kegiatan | Menit | Prinsip |", "|---|---|---|---|"); d.langkah.forEach((s) => l.push("| " + s.tahap + " | " + s.kegiatan + " | " + s.menit + " | " + s.prinsip + " |")); l.push(""); }
    if (d.kriteria.length) { l.push("## Kriteria", "", "| Rentang | Predikat | Deskripsi |", "|---|---|---|"); d.kriteria.forEach((k) => l.push("| " + k.rentang + " | " + k.label + " | " + k.deskripsi + " |")); l.push(""); }
    if (d.aspek.length) { l.push("## Rubrik", "", "| Aspek | " + LEVEL_LABEL.slice(0, cfg.levelRubrik).join(" | ") + " |", "|---|" + "---|".repeat(cfg.levelRubrik)); d.aspek.forEach((a) => l.push("| " + a.nama + " | " + Array.from({ length: cfg.levelRubrik }, (_, i) => a.level[i] ?? "-").join(" | ") + " |")); l.push(""); }
    if (d.promes.length) { l.push("## Peta JP", "", "| Bulan | M1 | M2 | M3 | M4 | Total |", "|---|---|---|---|---|---|"); d.promes.forEach((b, i) => l.push("| " + (bulan[i] ?? i + 1) + " | " + b.join(" | ") + " | " + b.reduce((x, y) => x + y, 0) + " |")); l.push(""); }
    if (d.soal.length) { l.push("## Bank Soal"); d.soal.forEach((s, i) => l.push("", "### Butir " + (i + 1) + " - " + s.level, "**Stimulus:** " + s.stimulus, "", "**Tanya:** " + s.tanya, "", "**Kunci:** " + s.kunci, "", "**Bahasan:** " + s.bahas)); l.push(""); }
    if (d.refleksi.length) { l.push("## Refleksi"); d.refleksi.forEach((r) => l.push("- " + r)); l.push(""); }
    if (d.catatan) l.push("> " + d.catatan, "");
    return l.join("\n");
  };

  const cetak = (d: Dok) => {
    const bulan = d.semester === "ganjil" ? BULAN_GANJIL : BULAN_GENAP;
    const esc = (s: string) => s.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c] ?? c));
    const bag: string[] = ["<p>" + esc(d.isi) + "</p>"];
    if (d.tujuan.length) bag.push("<h4>Tujuan / Butir</h4><ol>" + d.tujuan.map((t) => "<li>" + esc(t) + "</li>").join("") + "</ol>");
    if (d.langkah.length) bag.push("<h4>Langkah</h4><table><thead><tr><th>Tahap</th><th>Kegiatan</th><th>Menit</th><th>Prinsip</th></tr></thead><tbody>" + d.langkah.map((s) => "<tr><td>" + esc(s.tahap) + "</td><td>" + esc(s.kegiatan) + "</td><td class='c'>" + s.menit + "</td><td>" + esc(s.prinsip) + "</td></tr>").join("") + "</tbody></table>");
    if (d.kriteria.length) bag.push("<h4>Kriteria</h4><table><thead><tr><th>Rentang</th><th>Predikat</th><th>Deskripsi</th></tr></thead><tbody>" + d.kriteria.map((k) => "<tr><td class='c'>" + esc(k.rentang) + "</td><td>" + esc(k.label) + "</td><td>" + esc(k.deskripsi) + "</td></tr>").join("") + "</tbody></table>");
    if (d.aspek.length) bag.push("<h4>Rubrik</h4><table><thead><tr><th>Aspek</th>" + LEVEL_LABEL.slice(0, cfg.levelRubrik).map((x) => "<th>" + x + "</th>").join("") + "</tr></thead><tbody>" + d.aspek.map((a) => "<tr><td>" + esc(a.nama) + "</td>" + Array.from({ length: cfg.levelRubrik }, (_, i) => "<td>" + esc(a.level[i] ?? "-") + "</td>").join("") + "</tr>").join("") + "</tbody></table>");
    if (d.promes.length) bag.push("<h4>Peta JP</h4><table><thead><tr><th>Bulan</th><th>M1</th><th>M2</th><th>M3</th><th>M4</th><th>Total</th></tr></thead><tbody>" + d.promes.map((b, i) => "<tr><td>" + (bulan[i] ?? i + 1) + "</td>" + b.map((v) => "<td class='c'>" + v + "</td>").join("") + "<td class='c'><b>" + b.reduce((x, y) => x + y, 0) + "</b></td></tr>").join("") + "</tbody></table>");
    if (d.soal.length) bag.push("<h4>Bank Soal</h4>" + d.soal.map((s, i) => "<div class='butir'><b>Butir " + (i + 1) + " - " + esc(s.level) + "</b><p><i>" + esc(s.stimulus) + "</i></p><p>" + esc(s.tanya) + "</p><p><b>Kunci:</b> " + esc(s.kunci) + "</p><p><b>Bahas:</b> " + esc(s.bahas) + "</p></div>").join(""));
    if (d.refleksi.length) bag.push("<h4>Refleksi</h4><ul>" + d.refleksi.map((r) => "<li>" + esc(r) + "</li>").join("") + "</ul>");
    if (d.catatan) bag.push("<p class='kaki'>" + esc(d.catatan) + "</p>");
    const html = "<!doctype html><html lang='id'><head><meta charset='utf-8'><title>" + esc(d.judul) + "</title><style>" +
      "@page{size:A4 portrait;margin:16mm}body{font-family:'Times New Roman',serif;font-size:10.5pt;color:#000;margin:0}" +
      ".kop{text-align:center;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:14px}.kop h2,.kop h3,.kop p{margin:1px 0}.kop h2{font-size:13pt}.kop p{font-size:9.5pt;font-style:italic}" +
      ".judul{text-align:center;margin:12px 0}.judul b{font-size:12pt;text-decoration:underline;display:block}.judul span{font-size:10pt}" +
      "h4{margin:12px 0 5px}table{width:100%;border-collapse:collapse;margin-bottom:8px}th,td{border:1px solid #000;padding:4px 6px;vertical-align:top}th{background:#eee;font-size:9.5pt}td.c{text-align:center}" +
      ".butir{border:1px solid #999;padding:7px 9px;margin-bottom:8px;page-break-inside:avoid}.kaki{font-size:9pt;font-style:italic}" +
      ".ttd{display:flex;justify-content:space-between;margin-top:26px;page-break-inside:avoid}.ttd div{width:44%;text-align:center;font-size:10pt}.ttd .ruang{height:60px}.ttd .nm{font-weight:bold;text-decoration:underline}" +
      "</style></head><body><div class='kop'><h2>PEMERINTAH KABUPATEN INDRAMAYU</h2><h2>DINAS PENDIDIKAN</h2><h3>UPTD SMPN UNGGULAN SINDANG</h3><p>Kecamatan Sindang, Kabupaten Indramayu</p></div>" +
      "<div class='judul'><b>" + esc(d.judul.toUpperCase()) + "</b><span>" + labelJenis(d.jenis) + " - Seni Musik Kelas IX - Semester " + (d.semester === "ganjil" ? "Ganjil" : "Genap") + " - TA 2026/2027" + (d.kode ? " - " + esc(d.kode) : "") + "</span></div>" +
      bag.join("") +
      "<div class='ttd'><div><p>Mengetahui,</p><p>Kepala Sekolah</p><div class='ruang'></div><p class='nm'>HARYANTO, M.Pd.</p></div>" +
      "<div><p>Sindang, " + new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) + "</p><p>Guru Mata Pelajaran</p><div class='ruang'></div><p class='nm'>HAFID MAULANA LUTFI, S.Pd.</p></div></div>" +
      "<script>window.onload=function(){setTimeout(function(){window.print()},250)}<\/script></body></html>";
    const w = window.open("", "_blank");
    if (!w) { kabar("Jendela cetak diblokir. Izinkan pop-up untuk situs ini."); return; }
    w.document.write(html); w.document.close(); tik(988, 0.16);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) {
        if (e.key === "Escape") (t as HTMLInputElement).blur();
        return;
      }
      if (e.key === "Escape") setLaci(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); cariRef.current?.focus(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); urungkan(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [urungkan]);
  useEffect(() => () => {
    if (jamUndo.current) clearTimeout(jamUndo.current);
    if (jamPesan.current) clearTimeout(jamPesan.current);
  }, []);

  const gaya = { "--pk-skala": cfg.skala / 100, "--pk-aksen": cfg.aksen } as CSSProperties;

  if (!siap) {
    return (
      <div className="pk-akar" style={gaya}>
        <div className="pk-kosong" style={{ paddingTop: 90 }}>Memuat ruang perangkat...</div>
      </div>
    );
  }

  return (
    <div className={"pk-akar" + (cfg.guides ? " pk-guides" : "")} data-tema={cfg.tema} data-rapat={cfg.rapat} style={gaya}>
      <header className="pk-kep">
        <div className="pk-kep-dalam">
          <div className="pk-logo">*</div>
          <div style={{ marginRight: "auto" }}>
            <div className="pk-judul">Ruang Perangkat Ajar</div>
            <div className="pk-sub">Seni Musik Kelas IX - UPTD SMPN Unggulan Sindang</div>
          </div>
          <nav className="pk-baris">
            <a className="pk-tombol pk-tombol-kecil" href="/">Dashboard</a>
            <a className="pk-tombol pk-tombol-kecil" href="/absensi">Absensi</a>
            <a className="pk-tombol pk-tombol-kecil" href="/nilai">Input Nilai</a>
            <a className="pk-tombol pk-tombol-kecil" href="/praktik">Praktik</a>
            <a className="pk-tombol pk-tombol-kecil" href="/jurnal">Jurnal</a>
          </nav>
          <button type="button" className="pk-tombol pk-tombol-ikon" title={bunyi ? "Senyapkan" : "Nyalakan bunyi"} aria-pressed={bunyi}
            onClick={() => { const v = !bunyi; setBunyi(v); if (v) setTimeout(() => tik(880, 0.12), 30); }}>{bunyi ? "o" : "x"}</button>
          <button type="button" className="pk-tombol pk-tombol-utama" onClick={() => tambah(jenisFilter === "semua" ? "modul" : jenisFilter)}>+ Dokumen</button>
        </div>
      </header>

      <main className="pk-wadah">
        <section className="pk-pita">
          <div className="pk-ubin" style={{ "--pk-warna": "var(--pk-aksen)" } as CSSProperties}>
            <div className="pk-ubin-l">Total Dokumen</div><div className="pk-ubin-n">{stat.total}</div>
            <div className="pk-ubin-k">{stat.final} final - {stat.draf} draf</div>
          </div>
          <div className="pk-ubin" style={{ "--pk-warna": "var(--pk-2)" } as CSSProperties}>
            <div className="pk-ubin-l">JP Terpetakan</div>
            <div className="pk-ubin-n" style={{ color: stat.jpGanjil === stat.target ? "var(--pk-3)" : "var(--pk-1)" }}>{stat.jpGanjil}</div>
            <div className="pk-ubin-k">target {stat.target} JP ({cfg.jpMinggu}x{cfg.mingguEfektif})</div>
          </div>
          <div className="pk-ubin" style={{ "--pk-warna": "var(--pk-3)" } as CSSProperties}>
            <div className="pk-ubin-l">Tujuan Pembelajaran</div>
            <div className="pk-ubin-n">{dok.filter((d) => d.jenis === "cpto" && d.kode.startsWith("TP")).length}</div>
            <div className="pk-ubin-k">pada {dok.filter((d) => d.jenis === "cpto").length} dokumen CP-TP</div>
          </div>
          <div className="pk-ubin" style={{ "--pk-warna": "var(--pk-4)" } as CSSProperties}>
            <div className="pk-ubin-l">Modul Ajar</div><div className="pk-ubin-n">{dok.filter((d) => d.jenis === "modul").length}</div>
            <div className="pk-ubin-k">{stat.langkah} langkah bernuansa DL</div>
          </div>
          <div className="pk-ubin" style={{ "--pk-warna": "var(--pk-5)" } as CSSProperties}>
            <div className="pk-ubin-l">Butir Soal DL</div><div className="pk-ubin-n">{stat.soal}</div>
            <div className="pk-ubin-k">C4 analisis - C5 evaluasi - C6 kreasi</div>
          </div>
        </section>

        <nav className="pk-jenis-strip" aria-label="Jenis dokumen">
          <button type="button" className="pk-jenis" data-on={jenisFilter === "semua" ? 1 : 0}
            style={{ "--pk-warna": "var(--pk-aksen)" } as CSSProperties}
            onClick={() => { setJenisFilter("semua"); tik(587, 0.08); }}><i />Semua - {dok.length}</button>
          {stat.perJenis.map((j) => (
            <button type="button" key={j.key} className="pk-jenis" data-on={jenisFilter === j.key ? 1 : 0}
              style={{ "--pk-warna": j.hue } as CSSProperties}
              onClick={() => { setJenisFilter(j.key); tik(620, 0.08); }}><i />{j.singkat} - {j.n}</button>
          ))}
        </nav>

        {pesan && <div className="pk-panduan" style={{ borderLeftColor: "var(--pk-aksen)", background: "color-mix(in srgb,var(--pk-aksen) 12%,transparent)" }}>{pesan}</div>}

        <div className="pk-panel" style={{ marginBottom: 12 }}>
          <div className="pk-panel-kep">
            <input ref={cariRef} className="pk-input" style={{ maxWidth: 280 }} placeholder="Cari judul, kode, isi... (Ctrl+K)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari dokumen" />
            <select className="pk-pilih" style={{ width: 130 }} value={semFilter} onChange={(e) => setSemFilter(e.target.value as Semester | "semua")} aria-label="Saring semester">
              <option value="semua">Semua semester</option><option value="ganjil">Ganjil</option><option value="genap">Genap</option>
            </select>
            <select className="pk-pilih" style={{ width: 120 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusDok | "semua")} aria-label="Saring status">
              <option value="semua">Semua status</option><option value="final">Final</option><option value="draf">Draf</option>
            </select>
            <select className="pk-pilih" style={{ width: 140 }} value={urutKey} onChange={(e) => setUrutKey(e.target.value as typeof urutKey)} aria-label="Urutkan">
              <option value="urut">Urutan susun</option><option value="judul">Judul A-Z</option><option value="jp">Alokasi JP</option><option value="diubah">Terakhir diubah</option>
            </select>
            <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => setArah(arah === 1 ? -1 : 1)}>{arah === 1 ? "^" : "v"}</button>
            <span className="pk-tumbuh" />
            <span style={{ fontSize: 11.5, opacity: .7 }}>{tampak.length} dokumen tampil</span>
          </div>
        </div>

        {pilih.length > 0 && (
          <div className="pk-massal">
            <b>{pilih.length} dipilih</b>
            <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => { pasangUndo(dok, pilih.length + " dokumen difinalkan"); setDok((p) => p.map((d) => pilih.includes(d.id) ? { ...d, status: "final" } : d)); setPilih([]); tik(784, 0.12); }}>Tandai Final</button>
            <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => { pasangUndo(dok, pilih.length + " dokumen dijadikan draf"); setDok((p) => p.map((d) => pilih.includes(d.id) ? { ...d, status: "draf" } : d)); setPilih([]); tik(392, 0.12); }}>Jadikan Draf</button>
            <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => unduh("perangkat-terpilih.md", dok.filter((d) => pilih.includes(d.id)).map(markdown).join("\n\n---\n\n"), "text/markdown")}>Unduh Markdown</button>
            <button type="button" className="pk-tombol pk-tombol-kecil" style={{ borderColor: "#f43f5e", color: "#fda4af" }} onClick={() => hapus(pilih)}>Hapus</button>
            <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => setPilih([])}>Batal</button>
          </div>
        )}

        <div className="pk-kerja">
          <section className="pk-panel" aria-label="Daftar dokumen">
            <div className="pk-panel-kep">
              <input type="checkbox" className="pk-cekbok" aria-label="Pilih semua"
                checked={tampak.length > 0 && tampak.every((d) => pilih.includes(d.id))}
                onChange={(e) => setPilih(e.target.checked ? tampak.map((d) => d.id) : [])} />
              <b style={{ fontSize: 11.5, letterSpacing: ".5px", textTransform: "uppercase" }}>Daftar Dokumen</b>
            </div>
            <div className="pk-daftar">
              {tampak.length === 0 && (
                <div className="pk-kosong">
                  <b>Tidak ada dokumen yang cocok.</b>
                  <div style={{ marginTop: 8 }}>
                    <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => { setQ(""); setJenisFilter("semua"); setSemFilter("semua"); setStatusFilter("semua"); }}>Bersihkan saringan</button>
                  </div>
                </div>
              )}
              {tampak.map((d) => (
                <button type="button" key={d.id} className="pk-kartu" data-on={aktifId === d.id ? 1 : 0}
                  style={{ "--pk-warna": hue(d.jenis) } as CSSProperties}
                  onClick={() => { setAktifId(d.id); tik(700, 0.07); }}
                  onDragOver={(e) => { e.preventDefault(); setJatuh(d.id); }}
                  onDragLeave={() => setJatuh((v) => (v === d.id ? null : v))}
                  onDrop={() => jatuhKe(d.id)}>
                  <span className="pk-gagang" draggable onDragStart={() => setSeret(d.id)} onDragEnd={() => { setSeret(null); setJatuh(null); }} title="Seret untuk menyusun ulang">::</span>
                  <span>
                    <span className="pk-kartu-judul">{d.judul}</span>
                    <span className="pk-kartu-meta">{d.kode || labelJenis(d.jenis)} - {d.jp} JP - {tglID(d.diubah)}</span>
                  </span>
                  <span style={{ display: "grid", gap: 5, justifyItems: "end" }}>
                    <input type="checkbox" className="pk-cekbok" checked={pilih.includes(d.id)} aria-label={"Pilih " + d.judul}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setPilih((p) => e.target.checked ? [...p, d.id] : p.filter((x) => x !== d.id))} />
                    <span className="pk-lencana" data-s={d.status}>{d.status}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="pk-panel" aria-label="Editor dokumen">
            {aktif ? (
              <>
                <div className="pk-panel-kep">
                  <span style={{ width: 9, height: 9, borderRadius: 99, background: hue(aktif.jenis), display: "inline-block" }} />
                  <b style={{ fontSize: 12.5 }}>{labelJenis(aktif.jenis)}</b>
                  <span className="pk-lencana" data-s={aktif.status}>{aktif.status}</span>
                  <span className="pk-tumbuh" />
                  <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => { setCfg((c) => ({ ...c, mode: c.mode === "sunting" ? "baca" : "sunting" })); tik(660, 0.09); }}>
                    {cfg.mode === "sunting" ? "Mode Baca" : "Mode Sunting"}
                  </button>
                  <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => { setLaci(true); tik(784, 0.1); }}>Layar Penuh</button>
                  <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => gandakan(aktif)}>Gandakan</button>
                  <button type="button" className="pk-tombol pk-tombol-utama pk-tombol-kecil" onClick={() => cetak(aktif)}>Cetak Berkop</button>
                </div>
                <div className="pk-panel-isi" style={{ maxHeight: "calc(100vh - 320px)", overflowY: "auto" }}>
                  <Editor d={aktif} cfg={cfg} onUbah={(p) => ubah(aktif.id, p)} tik={tik} />
                </div>
              </>
            ) : (
              <div className="pk-kosong">
                <b>Belum ada dokumen terpilih.</b>
                <div style={{ marginTop: 6, opacity: .8 }}>Klik salah satu kartu di daftar kiri untuk membuka isinya, atau buat dokumen baru.</div>
                <div style={{ marginTop: 10 }}>
                  <button type="button" className="pk-tombol pk-tombol-utama" onClick={() => tambah("modul")}>+ Buat Modul Ajar</button>
                </div>
              </div>
            )}
          </section>

          <aside className="pk-rel" aria-label="Panel kendali">
            <div className="pk-panel pk-blok">
              <div className="pk-blok-judul">* Kendali Tampilan</div>
              <div className="pk-alat">
                <div className="pk-alat-atas"><span className="pk-label">Skala teks</span><span className="pk-nil">{cfg.skala}%</span></div>
                <input className="pk-slider" type="range" min={85} max={130} value={cfg.skala} onChange={(e) => setCfg((c) => ({ ...c, skala: Number(e.target.value) }))} aria-label="Skala teks" />
              </div>
              <div className="pk-alat">
                <div className="pk-alat-atas"><span className="pk-label">Kepadatan</span></div>
                <div className="pk-segmen">{(["rapat", "normal", "luas"] as const).map((r) => (
                  <button type="button" key={r} data-on={cfg.rapat === r ? 1 : 0} onClick={() => { setCfg((c) => ({ ...c, rapat: r })); tik(620, 0.07); }}>{r[0].toUpperCase() + r.slice(1)}</button>))}</div>
              </div>
              <div className="pk-alat">
                <div className="pk-alat-atas"><span className="pk-label">Warna aksen</span><span className="pk-nil">{cfg.aksen}</span></div>
                <input className="pk-warna" type="color" value={cfg.aksen} onChange={(e) => setCfg((c) => ({ ...c, aksen: e.target.value }))} aria-label="Warna aksen" />
                <div className="pk-swatch">{SWATCH.map((w) => (
                  <button type="button" key={w} data-on={cfg.aksen.toLowerCase() === w ? 1 : 0} style={{ background: w }} onClick={() => { setCfg((c) => ({ ...c, aksen: w })); tik(740, 0.07); }} aria-label={"Aksen " + w} />))}</div>
              </div>
              <div className="pk-alat">
                <div className="pk-alat-atas"><span className="pk-label">Tema</span></div>
                <div className="pk-segmen">{(["panggung", "kertas"] as const).map((t) => (
                  <button type="button" key={t} data-on={cfg.tema === t ? 1 : 0} onClick={() => { setCfg((c) => ({ ...c, tema: t })); tik(t === "panggung" ? 494 : 880, 0.09); }}>{t === "panggung" ? "Panggung" : "Kertas"}</button>))}</div>
              </div>
              <label className="pk-sakelar"><input type="checkbox" checked={cfg.panduan} onChange={(e) => setCfg((c) => ({ ...c, panduan: e.target.checked }))} /><span className="pk-rel-rel" />Panduan Deep Learning</label>
              <label className="pk-sakelar"><input type="checkbox" checked={cfg.guides} onChange={(e) => setCfg((c) => ({ ...c, guides: e.target.checked }))} /><span className="pk-rel-rel" />Garis bantu tabel</label>
              <label className="pk-sakelar"><input type="checkbox" checked={bunyi} onChange={(e) => { setBunyi(e.target.checked); if (e.target.checked) setTimeout(() => tik(880, 0.12), 30); }} /><span className="pk-rel-rel" />Umpan bunyi nada</label>
            </div>

            <div className="pk-panel pk-blok">
              <div className="pk-blok-judul">* Struktur Waktu</div>
              <div className="pk-alat">
                <div className="pk-alat-atas"><span className="pk-label">JP per pekan</span><span className="pk-nil">{cfg.jpMinggu}</span></div>
                <div className="pk-stepper">
                  <button type="button" onClick={() => setCfg((c) => ({ ...c, jpMinggu: Math.max(1, c.jpMinggu - 1) }))}>-</button>
                  <input className="pk-input" type="number" min={1} max={6} value={cfg.jpMinggu} onChange={(e) => setCfg((c) => ({ ...c, jpMinggu: Math.max(1, Math.min(6, Number(e.target.value) || 1)) }))} />
                  <button type="button" onClick={() => setCfg((c) => ({ ...c, jpMinggu: Math.min(6, c.jpMinggu + 1) }))}>+</button>
                </div>
              </div>
              <div className="pk-alat">
                <div className="pk-alat-atas"><span className="pk-label">Pekan efektif</span><span className="pk-nil">{cfg.mingguEfektif}</span></div>
                <input className="pk-slider" type="range" min={12} max={20} value={cfg.mingguEfektif} onChange={(e) => setCfg((c) => ({ ...c, mingguEfektif: Number(e.target.value) }))} aria-label="Pekan efektif" />
              </div>
              <div className="pk-alat">
                <div className="pk-alat-atas"><span className="pk-label">Level rubrik</span><span className="pk-nil">{cfg.levelRubrik}</span></div>
                <div className="pk-stepper">
                  <button type="button" onClick={() => setCfg((c) => ({ ...c, levelRubrik: Math.max(3, c.levelRubrik - 1) }))}>-</button>
                  <input className="pk-input" type="number" min={3} max={5} value={cfg.levelRubrik} onChange={(e) => setCfg((c) => ({ ...c, levelRubrik: Math.max(3, Math.min(5, Number(e.target.value) || 3)) }))} />
                  <button type="button" onClick={() => setCfg((c) => ({ ...c, levelRubrik: Math.min(5, c.levelRubrik + 1) }))}>+</button>
                </div>
              </div>
              <div className="pk-baris">
                <button type="button" className="pk-tombol pk-tombol-kecil pk-tumbuh" onClick={acakJP}>Acak JP</button>
                <button type="button" className="pk-tombol pk-tombol-kecil pk-tumbuh" onClick={() => { pasangUndo(dok, "perangkat direset"); setDok(SEED); setCfg(CFG_AWAL); tik(440, 0.16); }}>Reset</button>
              </div>
            </div>

            <div className="pk-panel pk-blok">
              <div className="pk-blok-judul">* Ekspor</div>
              <div style={{ display: "grid", gap: 6 }}>
                <button type="button" className="pk-tombol pk-tombol-utama" disabled={!aktif} onClick={() => aktif && cetak(aktif)}>Cetak dokumen aktif</button>
                <button type="button" className="pk-tombol" disabled={!aktif} onClick={() => aktif && unduh((aktif.kode || aktif.jenis) + ".md", markdown(aktif), "text/markdown")}>Unduh Markdown aktif</button>
                <button type="button" className="pk-tombol" onClick={() => unduh("perangkat-ajar-lengkap.md", dok.map(markdown).join("\n\n---\n\n"), "text/markdown")}>Unduh seluruh perangkat</button>
                <button type="button" className="pk-tombol" onClick={() => unduh("perangkat-ajar.json", JSON.stringify(dok, null, 2), "application/json")}>Cadangan JSON</button>
                <label className="pk-tombol" style={{ cursor: "pointer" }}>Pulihkan JSON
                  <input type="file" accept="application/json" style={{ display: "none" }} onChange={async (e) => {
                    const f = e.target.files?.[0]; if (!f) return;
                    try {
                      const isi = JSON.parse(await f.text()) as Dok[];
                      if (Array.isArray(isi) && isi.length) { pasangUndo(dok, "perangkat dipulihkan"); setDok(isi); kabar("Cadangan berhasil dipulihkan."); }
                    } catch { kabar("Berkas JSON tidak valid."); }
                    e.target.value = "";
                  }} />
                </label>
              </div>
            </div>

            <div className="pk-panel pk-blok">
              <div className="pk-blok-judul">* Pandangan Tersimpan</div>
              <button type="button" className="pk-tombol pk-tombol-kecil" style={{ width: "100%", marginBottom: 8 }}
                onClick={() => {
                  const nama = (jenisFilter === "semua" ? "Semua" : labelJenis(jenisFilter)) + " - " + cfg.rapat;
                  setViews((v) => [...v.filter((x) => x.nama !== nama), { id: uid(), nama, cfg, jenis: jenisFilter, q }].slice(-6));
                  tik(1046, 0.12); kabar("Pandangan disimpan: " + nama);
                }}>Simpan pandangan ini</button>
              {views.length === 0 ? (
                <p style={{ fontSize: 11.5, opacity: .7, margin: 0 }}>Belum ada pandangan tersimpan.</p>
              ) : (
                <div style={{ display: "grid", gap: 5 }}>
                  {views.map((v) => (
                    <div key={v.id} className="pk-baris" style={{ gap: 5 }}>
                      <button type="button" className="pk-tombol pk-tombol-kecil pk-tumbuh" style={{ justifyContent: "flex-start" }}
                        onClick={() => { setCfg(v.cfg); setJenisFilter(v.jenis); setQ(v.q); tik(698, 0.1); }}>{v.nama}</button>
                      <button type="button" className="pk-hapus" onClick={() => setViews((x) => x.filter((y) => y.id !== v.id))} aria-label="Hapus pandangan">x</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>

      {laci && aktif && (
        <>
          <div className="pk-scrim" onClick={() => setLaci(false)} />
          <section className="pk-laci" role="dialog" aria-label={aktif.judul}>
            <div className="pk-panel-kep">
              <b style={{ fontSize: 13.5 }}>{aktif.judul}</b>
              <span className="pk-tumbuh" />
              <button type="button" className="pk-tombol pk-tombol-ikon" onClick={() => setLaci(false)} aria-label="Tutup">x</button>
            </div>
            <div className="pk-laci-isi"><Editor d={aktif} cfg={cfg} onUbah={(p) => ubah(aktif.id, p)} tik={tik} /></div>
            <div className="pk-laci-kaki">
              <button type="button" className="pk-tombol pk-tombol-utama pk-tumbuh" onClick={() => cetak(aktif)}>Cetak Berkop</button>
              <button type="button" className="pk-tombol" onClick={() => unduh((aktif.kode || aktif.jenis) + ".md", markdown(aktif), "text/markdown")}>Markdown</button>
              <button type="button" className="pk-tombol" style={{ borderColor: "#f43f5e", color: "#fda4af" }} onClick={() => hapus([aktif.id])}>Hapus</button>
            </div>
          </section>
        </>
      )}

      {undo && (
        <div className="pk-toast" role="status">
          <span style={{ fontWeight: 700 }}>{undo.label}</span>
          <button type="button" className="pk-tombol pk-tombol-kecil pk-tombol-utama" onClick={urungkan}>Urungkan</button>
          <button type="button" className="pk-tombol pk-tombol-kecil pk-tombol-ikon" onClick={() => setUndo(null)} aria-label="Tutup">x</button>
        </div>
      )}
    </div>
  );
}

function Editor({ d, cfg, onUbah, tik }: { d: Dok; cfg: Cfg; onUbah: (p: Partial<Dok>) => void; tik: (f: number, d?: number) => void }) {
  const bulan = d.semester === "ganjil" ? BULAN_GANJIL : BULAN_GENAP;
  const modeBaca = cfg.mode === "baca";
  const totalPromes = d.promes.flat().reduce((a, b) => a + b, 0);
  const target = cfg.jpMinggu * cfg.mingguEfektif;
  const setList = (key: "tujuan" | "refleksi", i: number, v: string) => { const a = [...d[key]]; a[i] = v; onUbah({ [key]: a } as Partial<Dok>); };
  const addList = (key: "tujuan" | "refleksi") => { onUbah({ [key]: [...d[key], ""] } as Partial<Dok>); tik(880, 0.09); };
  const delList = (key: "tujuan" | "refleksi", i: number) => { onUbah({ [key]: d[key].filter((_, x) => x !== i) } as Partial<Dok>); tik(330, 0.08); };

  if (modeBaca) {
    return (
      <div className="pk-baca">
        <h2 style={{ marginTop: 0 }}>{d.judul}</h2>
        <p style={{ opacity: .7 }}>{d.kode || "-"} - {labelJenis(d.jenis)} - {d.semester} - {d.jp} JP - {d.elemen}</p>
        <p>{d.isi}</p>
        {d.tujuan.length > 0 && <><h4>Tujuan / Butir</h4><ol>{d.tujuan.map((t, i) => <li key={i}>{t}</li>)}</ol></>}
        {d.langkah.length > 0 && <><h4>Langkah Pembelajaran</h4><ul>{d.langkah.map((s, i) => <li key={i}><b>{s.tahap}</b> ({s.menit} menit, {s.prinsip}) - {s.kegiatan}</li>)}</ul></>}
        {d.kriteria.length > 0 && <><h4>Kriteria Ketercapaian</h4><ul>{d.kriteria.map((k, i) => <li key={i}><b>{k.rentang} - {k.label}</b> - {k.deskripsi}</li>)}</ul></>}
        {d.aspek.length > 0 && <><h4>Rubrik</h4><ul>{d.aspek.map((a, i) => <li key={i}><b>{a.nama}</b>: {a.level.slice(0, cfg.levelRubrik).map((l, x) => LEVEL_LABEL[x] + " - " + l).join("; ")}</li>)}</ul></>}
        {d.promes.length > 0 && <><h4>Peta JP</h4><ul>{d.promes.map((b, i) => <li key={i}>{bulan[i]}: {b.join(" - ")} = <b>{b.reduce((x, y) => x + y, 0)} JP</b></li>)}</ul><p>Total <b>{totalPromes} JP</b> dari target {target} JP.</p></>}
        {d.soal.length > 0 && <><h4>Bank Soal</h4>{d.soal.map((s, i) => <div key={i} style={{ marginBottom: 12 }}><b>Butir {i + 1} - {s.level}</b><p><i>{s.stimulus}</i></p><p>{s.tanya}</p><p><b>Kunci:</b> {s.kunci}</p><p><b>Bahas:</b> {s.bahas}</p></div>)}</>}
        {d.refleksi.length > 0 && <><h4>Refleksi</h4><ul>{d.refleksi.map((r, i) => <li key={i}>{r}</li>)}</ul></>}
        {d.catatan && <p style={{ fontStyle: "italic", opacity: .7 }}>{d.catatan}</p>}
      </div>
    );
  }

  return (
    <div>
      {cfg.panduan && (
        <div className="pk-panduan">
          <b>Deep Learning:</b> rancang pengalaman yang <b>berkesadaran</b> (murid tahu apa dan mengapa ia belajar), <b>bermakna</b> (terhubung kehidupan nyata dan budaya lokal), dan <b>menggembirakan</b> (menantang tanpa menakutkan). Semua perubahan tersimpan otomatis di perangkat ini.
        </div>
      )}
      <div className="pk-medan"><span className="pk-label">Judul dokumen</span>
        <input className="pk-input" value={d.judul} onChange={(e) => onUbah({ judul: e.target.value })} /></div>
      <div className="pk-grid3">
        <div className="pk-medan"><span className="pk-label">Kode</span>
          <input className="pk-input" value={d.kode} placeholder="mis. TP.9215" onChange={(e) => onUbah({ kode: e.target.value })} /></div>
        <div className="pk-medan"><span className="pk-label">Semester</span>
          <select className="pk-pilih" value={d.semester} onChange={(e) => onUbah({ semester: e.target.value as Semester })}><option value="ganjil">Ganjil</option><option value="genap">Genap</option></select></div>
        <div className="pk-medan"><span className="pk-label">Status</span>
          <select className="pk-pilih" value={d.status} onChange={(e) => { onUbah({ status: e.target.value as StatusDok }); tik(660, 0.08); }}><option value="draf">Draf</option><option value="final">Final</option></select></div>
      </div>
      <div className="pk-grid2">
        <div className="pk-medan"><span className="pk-label">Elemen CP</span>
          <select className="pk-pilih" value={d.elemen} onChange={(e) => onUbah({ elemen: e.target.value })}>{ELEMEN.map((x) => <option key={x} value={x}>{x}</option>)}</select></div>
        <div className="pk-medan"><span className="pk-label">Alokasi JP</span>
          <input className="pk-input" type="number" min={0} max={80} value={d.jp} onChange={(e) => onUbah({ jp: Math.max(0, Math.min(80, Number(e.target.value) || 0)) })} /></div>
      </div>
      <div className="pk-medan"><span className="pk-label">Narasi utama</span>
        <textarea className="pk-area" value={d.isi} onChange={(e) => onUbah({ isi: e.target.value })} /></div>

      {(d.jenis === "cpto" || d.jenis === "atp" || d.jenis === "prota" || d.jenis === "modul") && (
        <div className="pk-medan">
          <span className="pk-label">{d.jenis === "atp" ? "Urutan alur" : d.jenis === "prota" ? "Program per semester" : "Tujuan / butir"}</span>
          {d.tujuan.map((t, i) => (
            <div key={i} className="pk-baris-item">
              <span className="pk-nomor">{i + 1}</span>
              <input className="pk-input" value={t} onChange={(e) => setList("tujuan", i, e.target.value)} />
              <button type="button" className="pk-hapus" onClick={() => delList("tujuan", i)} aria-label="Hapus butir">x</button>
            </div>))}
          <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => addList("tujuan")}>+ Tambah butir</button>
        </div>
      )}

      {d.jenis === "modul" && (
        <div className="pk-medan">
          <span className="pk-label">Langkah pembelajaran - total {d.langkah.reduce((a, s) => a + s.menit, 0)} menit</span>
          {d.langkah.map((s, i) => (
            <div key={i} className="pk-langkah">
              <div className="pk-langkah-atas">
                <input className="pk-input" value={s.tahap} placeholder="Tahap" onChange={(e) => { const a = [...d.langkah]; a[i] = { ...s, tahap: e.target.value }; onUbah({ langkah: a }); }} />
                <input className="pk-input" type="number" min={0} max={120} value={s.menit} onChange={(e) => { const a = [...d.langkah]; a[i] = { ...s, menit: Number(e.target.value) || 0 }; onUbah({ langkah: a }); }} />
                <select className="pk-pilih" value={s.prinsip} onChange={(e) => { const a = [...d.langkah]; a[i] = { ...s, prinsip: e.target.value }; onUbah({ langkah: a }); tik(700, 0.07); }}>{PRINSIP.map((p) => <option key={p} value={p}>{p}</option>)}</select>
                <button type="button" className="pk-hapus" onClick={() => { onUbah({ langkah: d.langkah.filter((_, x) => x !== i) }); tik(330, 0.08); }} aria-label="Hapus langkah">x</button>
              </div>
              <textarea className="pk-area" style={{ minHeight: 60 }} value={s.kegiatan} onChange={(e) => { const a = [...d.langkah]; a[i] = { ...s, kegiatan: e.target.value }; onUbah({ langkah: a }); }} />
              <span className="pk-prinsip" data-p={s.prinsip}>{s.prinsip}</span>
            </div>))}
          <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => { onUbah({ langkah: [...d.langkah, { tahap: "Inti", kegiatan: "", menit: 15, prinsip: "Bermakna" }] }); tik(880, 0.09); }}>+ Tambah langkah</button>
        </div>
      )}

      {d.jenis === "kktp" && (
        <div className="pk-medan">
          <span className="pk-label">Kriteria ketercapaian</span>
          {d.kriteria.map((k, i) => (
            <div key={i} className="pk-langkah">
              <div className="pk-langkah-atas" style={{ gridTemplateColumns: "110px minmax(0,1fr) 28px" }}>
                <input className="pk-input" value={k.rentang} placeholder="76-90" onChange={(e) => { const a = [...d.kriteria]; a[i] = { ...k, rentang: e.target.value }; onUbah({ kriteria: a }); }} />
                <input className="pk-input" value={k.label} placeholder="Baik" onChange={(e) => { const a = [...d.kriteria]; a[i] = { ...k, label: e.target.value }; onUbah({ kriteria: a }); }} />
                <button type="button" className="pk-hapus" onClick={() => { onUbah({ kriteria: d.kriteria.filter((_, x) => x !== i) }); tik(330, 0.08); }} aria-label="Hapus kriteria">x</button>
              </div>
              <textarea className="pk-area" style={{ minHeight: 56 }} value={k.deskripsi} onChange={(e) => { const a = [...d.kriteria]; a[i] = { ...k, deskripsi: e.target.value }; onUbah({ kriteria: a }); }} />
            </div>))}
          <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => { onUbah({ kriteria: [...d.kriteria, { rentang: "", label: "", deskripsi: "" }] }); tik(880, 0.09); }}>+ Tambah kriteria</button>
        </div>
      )}

      {d.jenis === "promes" && (
        <div className="pk-medan">
          <span className="pk-label">Peta JP per pekan - {totalPromes} / {target} JP</span>
          <div style={{ overflowX: "auto" }}>
            <table className="pk-promes">
              <thead><tr><th>Bulan</th><th>M1</th><th>M2</th><th>M3</th><th>M4</th><th>Total</th></tr></thead>
              <tbody>
                {d.promes.map((baris, bi) => (
                  <tr key={bi}>
                    <td>{bulan[bi] ?? "Bulan " + (bi + 1)}</td>
                    {baris.map((v, mi) => (
                      <td key={mi}>
                        <input className="pk-sel" type="number" min={0} max={8} value={v} data-nol={v === 0 ? 1 : 0} data-padat={v > cfg.jpMinggu ? 1 : 0}
                          onChange={(e) => { const g = d.promes.map((b) => [...b]); g[bi][mi] = Math.max(0, Math.min(8, Number(e.target.value) || 0)); onUbah({ promes: g, jp: g.flat().reduce((a, b) => a + b, 0) }); }}
                          onBlur={() => tik(660, 0.05)} aria-label={(bulan[bi] ?? String(bi)) + " pekan " + (mi + 1)} />
                      </td>))}
                    <td className="pk-total">{baris.reduce((a, b) => a + b, 0)}</td>
                  </tr>))}
                <tr><td colSpan={5} style={{ textAlign: "right", fontWeight: 800 }}>Jumlah semester</td><td className="pk-total">{totalPromes}</td></tr>
              </tbody>
            </table>
          </div>
          <div className="pk-baris" style={{ marginTop: 8 }}>
            <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => { const g = d.promes.map((b) => b.map(() => cfg.jpMinggu)); onUbah({ promes: g, jp: g.flat().reduce((a, b) => a + b, 0) }); tik(784, 0.11); }}>Isi penuh {cfg.jpMinggu} JP</button>
            <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => { const g = d.promes.map((b) => b.map(() => 0)); onUbah({ promes: g, jp: 0 }); tik(392, 0.11); }}>Kosongkan</button>
            {totalPromes !== target && <span style={{ fontSize: 11.5, color: "var(--pk-1)" }}>selisih {totalPromes - target > 0 ? "+" : ""}{totalPromes - target} JP dari target</span>}
          </div>
        </div>
      )}

      {d.jenis === "instrumen" && (
        <div className="pk-medan">
          <span className="pk-label">Rubrik - {cfg.levelRubrik} level</span>
          <div style={{ overflowX: "auto" }}>
            <table className="pk-rubrik">
              <thead><tr><th style={{ textAlign: "left" }}>Aspek</th>{LEVEL_LABEL.slice(0, cfg.levelRubrik).map((l, i) => <th key={l} className={"pk-lvl-" + (i + 1)}>{l}</th>)}<th style={{ width: 34 }} /></tr></thead>
              <tbody>
                {d.aspek.map((a, ai) => (
                  <tr key={ai}>
                    <td><input className="pk-input" value={a.nama} onChange={(e) => { const arr = [...d.aspek]; arr[ai] = { ...a, nama: e.target.value }; onUbah({ aspek: arr }); }} /></td>
                    {Array.from({ length: cfg.levelRubrik }, (_, li) => (
                      <td key={li}>
                        <textarea className="pk-area" value={a.level[li] ?? ""} onChange={(e) => {
                          const arr = [...d.aspek]; const lv = [...a.level];
                          while (lv.length < cfg.levelRubrik) lv.push("");
                          lv[li] = e.target.value; arr[ai] = { ...a, level: lv }; onUbah({ aspek: arr });
                        }} />
                      </td>))}
                    <td><button type="button" className="pk-hapus" onClick={() => { onUbah({ aspek: d.aspek.filter((_, x) => x !== ai) }); tik(330, 0.08); }} aria-label="Hapus aspek">x</button></td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          <button type="button" className="pk-tombol pk-tombol-kecil" style={{ marginTop: 8 }} onClick={() => { onUbah({ aspek: [...d.aspek, { nama: "Aspek baru", level: Array(cfg.levelRubrik).fill("") }] }); tik(880, 0.09); }}>+ Tambah aspek</button>
        </div>
      )}

      {d.jenis === "soal" && (
        <div className="pk-medan">
          <span className="pk-label">Butir soal - {d.soal.length}</span>
          {d.soal.map((s, i) => (
            <div key={i} className="pk-soal">
              <div className="pk-soal-kep">
                <span className="pk-level">Butir {i + 1}</span>
                <select className="pk-pilih" style={{ width: 150 }} value={s.level} onChange={(e) => { const a = [...d.soal]; a[i] = { ...s, level: e.target.value }; onUbah({ soal: a }); tik(700, 0.07); }}>
                  {["C4 - Analisis", "C5 - Evaluasi", "C6 - Kreasi"].map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
                <span className="pk-tumbuh" />
                <button type="button" className="pk-hapus" onClick={() => { onUbah({ soal: d.soal.filter((_, x) => x !== i) }); tik(330, 0.08); }} aria-label="Hapus butir">x</button>
              </div>
              {(["stimulus", "tanya", "kunci", "bahas"] as const).map((f) => (
                <div key={f} className="pk-medan">
                  <span className="pk-label">{f === "tanya" ? "Pertanyaan" : f === "bahas" ? "Pembahasan" : f}</span>
                  <textarea className="pk-area" style={{ minHeight: 56 }} value={s[f]} onChange={(e) => { const a = [...d.soal]; a[i] = { ...s, [f]: e.target.value }; onUbah({ soal: a }); }} />
                </div>))}
            </div>))}
          <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => { onUbah({ soal: [...d.soal, { stimulus: "", tanya: "", level: "C4 - Analisis", kunci: "", bahas: "" }] }); tik(880, 0.09); }}>+ Tambah butir</button>
        </div>
      )}

      <div className="pk-medan">
        <span className="pk-label">Pertanyaan refleksi</span>
        {d.refleksi.map((r, i) => (
          <div key={i} className="pk-baris-item">
            <span className="pk-nomor">{i + 1}</span>
            <input className="pk-input" value={r} onChange={(e) => setList("refleksi", i, e.target.value)} />
            <button type="button" className="pk-hapus" onClick={() => delList("refleksi", i)} aria-label="Hapus refleksi">x</button>
          </div>))}
        <button type="button" className="pk-tombol pk-tombol-kecil" onClick={() => addList("refleksi")}>+ Tambah refleksi</button>
      </div>
      <div className="pk-medan">
        <span className="pk-label">Catatan guru</span>
        <textarea className="pk-area" style={{ minHeight: 60 }} value={d.catatan} onChange={(e) => onUbah({ catatan: e.target.value })} />
      </div>
      <p style={{ fontSize: 11, opacity: .6, margin: 0 }}>Terakhir diubah {tglID(d.diubah)} - tersimpan otomatis di perangkat ini.</p>
    </div>
  );
}