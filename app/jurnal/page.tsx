"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  BAB_JUDUL, BATAS_SEMESTER, HARI_AKTIF, JADWAL, KELAS, MATERI, NAMA_HARI, PRINSIP_DL,
  STATUS_KBM, JURNAL_AWAL, blokKelas, blokPada, daftarTanggal, fmtPendek, fmtTanggal,
  hariDari, hariIniISO, pertemuanBerikutnya, seninPekan, tambahHari,
  type Entri, type Semester, type StatusKbm,
} from "@/lib/jurnal-data";
import "./jurnal.css";

type Peta = Record<string, Entri>;
type Cfg = {
  skala: number; rapat: "rapat" | "normal" | "luas"; tema: "panggung" | "kertas";
  aksen: string; jp: number; target: number; autoMateri: boolean;
  tampilJadwal: boolean; garis: boolean; semester: Semester;
};

const BAWAAN: Cfg = {
  skala: 100, rapat: "normal", tema: "panggung", aksen: "#2dd4bf",
  jp: 2, target: 36, autoMateri: true, tampilJadwal: true, garis: false, semester: "Ganjil",
};
const SWATCH = ["#2dd4bf", "#38bdf8", "#a3e635", "#fbbf24", "#f472b6", "#c084fc"];
const KUNCI = "sb-jurnal-entri";
const KUNCI_CFG = "sb-jurnal-cfg";
const kunci = (t: string, k: string) => t + "|" + k;

function baca<T>(k: string, d: T): T {
  if (typeof window === "undefined") return d;
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
}

function entriKosong(t: string, k: string, sem: Semester, jp: number): Entri {
  return {
    tanggal: t, kelas: k, semester: sem, jp,
    kode: "", judul: "", tp: "", kegiatan: "", refleksi: "",
    dl: [], lanjut: "", status: "Terlaksana", diubah: null,
  };
}

export default function RuangJurnal() {
  const [peta, setPeta] = useState<Peta>({});
  const [cfg, setCfg] = useState<Cfg>(BAWAAN);
  const [siap, setSiap] = useState(false);
  const [hariIni, setHariIni] = useState("2026-11-20");
  const [tanggal, setTanggal] = useState("2026-11-20");
  const [kelas, setKelas] = useState("9H");
  const [q, setQ] = useState("");
  const [saring, setSaring] = useState<"semua" | "terisi" | "kelas">("semua");
  const [urut, setUrut] = useState<"baru" | "lama" | "kelas">("baru");
  const [bunyi, setBunyi] = useState(true);
  const [pesan, setPesan] = useState<string | null>(null);
  const [undo, setUndo] = useState<Peta | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const t = hariIniISO();
    setHariIni(t);
    const awal = baca<Peta>(KUNCI, {});
    const gabung: Peta = { ...JURNAL_AWAL, ...awal };
    setPeta(gabung);
    const c = { ...BAWAAN, ...baca<Partial<Cfg>>(KUNCI_CFG, {}) };
    setCfg(c);
    const blokHari = blokPada(t);
    if (blokHari.length > 0) {
      setTanggal(t);
      setKelas(blokHari[0].kelas);
    } else {
      const next = pertemuanBerikutnya(t);
      if (next) { setTanggal(next.tanggal); setKelas(next.blok[0].kelas); }
    }
    setSiap(true);
  }, []);
  useEffect(() => { if (siap) localStorage.setItem(KUNCI, JSON.stringify(peta)); }, [peta, siap]);
  useEffect(() => { if (siap) localStorage.setItem(KUNCI_CFG, JSON.stringify(cfg)); }, [cfg, siap]);

  const tik = useCallback((f: number, d: number, tipe: OscillatorType = "sine") => {
    if (!bunyi) return;
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audio.current) audio.current = new Ctx();
      const ctx = audio.current;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = tipe;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + d + 0.02);
    } catch {
      /* audio tidak tersedia */
    }
  }, [bunyi]);

  const kabar = useCallback((t: string) => {
    setPesan(t);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setPesan(null), 5000);
  }, []);

  const keyAktif = kunci(tanggal, kelas);
  const aktif: Entri = useMemo(
    () => peta[keyAktif] ?? entriKosong(tanggal, kelas, cfg.semester, cfg.jp),
    [peta, keyAktif, tanggal, kelas, cfg.semester, cfg.jp]
  );
  const blokAktif = blokKelas(kelas);
  const hariTerpilih = hariDari(tanggal);
  const cocokJadwal = blokAktif ? blokAktif.hari === hariTerpilih : false;

  const simpan = useCallback((ubah: Partial<Entri>) => {
    setUndo(peta);
    setPeta((p) => {
      const dasar = p[keyAktif] ?? entriKosong(tanggal, kelas, cfg.semester, cfg.jp);
      return { ...p, [keyAktif]: { ...dasar, ...ubah, tanggal, kelas, diubah: new Date().toISOString() } };
    });
  }, [peta, keyAktif, tanggal, kelas, cfg.semester, cfg.jp]);

  const batal = useCallback(() => {
    if (!undo) return;
    setPeta(undo);
    setUndo(null);
    tik(220, 0.14, "sawtooth");
    kabar("Perubahan terakhir dibatalkan.");
  }, [undo, tik, kabar]);

  const pilihMateri = (kode: string) => {
    const m = MATERI.find((x) => x.kode === kode);
    if (!m) { simpan({ kode: "", tp: "" }); return; }
    simpan({
      kode: m.kode,
      tp: m.tp,
      judul: cfg.autoMateri ? BAB_JUDUL[m.bab] + " - " + m.judul : aktif.judul,
    });
    tik(660, 0.08, "triangle");
  };

  const togglesDl = (k: string) => {
    const ada = aktif.dl.includes(k);
    simpan({ dl: ada ? aktif.dl.filter((x) => x !== k) : [...aktif.dl, k] });
    tik(ada ? 320 : 780, 0.07);
  };

  const bukaSlot = (t: string, k: string) => {
    setTanggal(t);
    setKelas(k);
    tik(600, 0.06);
  };

  const daftar = useMemo(() => {
    let a = Object.values(peta).filter((e) => e.semester === cfg.semester);
    if (saring === "terisi") a = a.filter((e) => e.judul.trim() !== "" || e.kegiatan.trim() !== "");
    if (saring === "kelas") a = a.filter((e) => e.kelas === kelas);
    if (q.trim()) {
      const c = q.trim().toLowerCase();
      a = a.filter((e) => (e.judul + " " + e.kegiatan + " " + e.kelas + " " + e.kode).toLowerCase().includes(c));
    }
    a = [...a];
    if (urut === "kelas") a.sort((x, y) => x.kelas.localeCompare(y.kelas) || y.tanggal.localeCompare(x.tanggal));
    else if (urut === "lama") a.sort((x, y) => x.tanggal.localeCompare(y.tanggal));
    else a.sort((x, y) => y.tanggal.localeCompare(x.tanggal));
    return a;
  }, [peta, cfg.semester, saring, kelas, q, urut]);

  const rekap = useMemo(() => {
    return KELAS.map((k) => {
      const entri = Object.values(peta).filter((e) => e.kelas === k && e.semester === cfg.semester);
      const jp = entri.reduce((s, e) => s + (e.jp || 0), 0);
      const terjadwal = daftarTanggal(k, cfg.semester, hariIni).length;
      return { kelas: k, pertemuan: entri.length, jp, terjadwal, kurang: Math.max(0, terjadwal - entri.length) };
    });
  }, [peta, cfg.semester, hariIni]);

  const global = useMemo(() => {
    const semua = Object.values(peta).filter((e) => e.semester === cfg.semester);
    const jp = semua.reduce((s, e) => s + (e.jp || 0), 0);
    const kosong = semua.filter((e) => e.judul.trim() === "" && e.kegiatan.trim() === "").length;
    const pekan = seninPekan(hariIni);
    const akhirPekan = tambahHari(pekan, 6);
    const wajibPekan = JADWAL.filter((b) => {
      const t = tambahHari(pekan, b.hari - 1);
      return t <= hariIni && t <= akhirPekan;
    });
    const belumPekan = wajibPekan.filter((b) => {
      const t = tambahHari(pekan, b.hari - 1);
      const e = peta[kunci(t, b.kelas)];
      return !e || (e.judul.trim() === "" && e.kegiatan.trim() === "");
    });
    return { entri: semua.length, jp, kosong, belumPekan, wajibPekan: wajibPekan.length };
  }, [peta, cfg.semester, hariIni]);

  const blokHariIni = useMemo(() => blokPada(hariIni), [hariIni]);
  const berikut = useMemo(() => pertemuanBerikutnya(tambahHari(hariIni, 1)), [hariIni]);

  const isiContoh = () => {
    setUndo(peta);
    const baru: Peta = { ...peta };
    let n = 0;
    for (const b of JADWAL) {
      const t = tambahHari(seninPekan(hariIni), b.hari - 1);
      if (t > hariIni) continue;
      const k = kunci(t, b.kelas);
      if (baru[k]) continue;
      const m = MATERI[(n +  1) % MATERI.length];
      baru[k] = {
        ...entriKosong(t, b.kelas, cfg.semester, b.jp),
        kode: m.kode,
        judul: BAB_JUDUL[m.bab] + " - " + m.judul,
        tp: m.tp,
        kegiatan: "Apersepsi dan pemanasan vokal, penjelasan konsep " + m.judul.toLowerCase() + ", latihan kelompok, lalu presentasi singkat dan umpan balik teman sebaya.",
        refleksi: "Sebagian besar peserta didik aktif. Perlu penguatan pada peserta didik yang masih ragu tampil.",
        dl: ["berkesadaran", "bermakna", "menggembirakan"],
        lanjut: "Melanjutkan ke tujuan pembelajaran berikutnya dan memberi pendampingan individual.",
        diubah: new Date().toISOString(),
      };
      n++;
    }
    setPeta(baru);
    tik(760, 0.18);
    kabar(n > 0 ? n + " jurnal contoh dibuat untuk pekan ini." : "Semua jurnal pekan ini sudah terisi.");
  };

  const kosongkan = () => {
    setUndo(peta);
    const baru: Peta = { ...peta };
    delete baru[keyAktif];
    setPeta(baru);
    tik(200, 0.16, "sawtooth");
    kabar("Jurnal " + kelas + " tanggal " + fmtPendek(tanggal) + " dikosongkan.");
  };

  const salin = async (teks: string, label: string) => {
    try {
      await navigator.clipboard.writeText(teks);
      tik(900, 0.12);
      kabar(label + " disalin ke papan klip.");
    } catch {
      kabar("Gagal menyalin - periksa izin papan klip browser.");
    }
  };

  const barisTSV = (e: Entri) => [
    e.diubah ? new Date(e.diubah).toLocaleString("id-ID") : "",
    e.tanggal, e.kelas, e.semester,
    (e.kode ? "[" + e.kode + "] " : "") + e.judul,
    e.kegiatan + (e.refleksi ? " | Refleksi: " + e.refleksi : "") + (e.lanjut ? " | Tindak lanjut: " + e.lanjut : ""),
  ].join("\t");

  const tsvSemua = () => {
    const a = Object.values(peta)
      .filter((e) => e.semester === cfg.semester)
      .sort((x, y) => x.tanggal.localeCompare(y.tanggal) || x.kelas.localeCompare(y.kelas));
    return ["Timestamp\tTanggal\tKelas\tSemester\tMateri\tCatatan", ...a.map(barisTSV)].join("\n");
  };

  const unduh = () => {
    const blob = new Blob([tsvSemua()], { type: "text/tab-separated-values;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Jurnal-" + cfg.semester + "-2026-2027.tsv";
    a.click();
    URL.revokeObjectURL(a.href);
    tik(780, 0.12);
    kabar("Berkas jurnal " + cfg.semester + " diunduh.");
  };

  const kop = () =>
    '<div class="kop"><h1>PEMERINTAH KABUPATEN INDRAMAYU</h1><h2>SMPN UNGGULAN SINDANG</h2>' +
    '<p>Mata Pelajaran Seni Musik - Kelas IX - Tahun Ajaran 2026/2027</p></div>';

  const gayaCetak = () =>
    '@page{size:A4 portrait;margin:16mm}' +
    'body{font-family:"Segoe UI",Arial,sans-serif;color:#1a1a1a;font-size:10.5pt}' +
    '.kop{border-bottom:3px double #1a1a1a;padding-bottom:8px;margin-bottom:14px;text-align:center}' +
    '.kop h1{margin:0;font-size:14pt;letter-spacing:.5px}' +
    '.kop h2{margin:2px 0 0;font-size:12pt}' +
    '.kop p{margin:2px 0 0;font-size:9pt}' +
    'h3{text-align:center;margin:0 0 4px;font-size:12pt;text-decoration:underline}' +
    '.sub{text-align:center;margin:0 0 12px;font-size:9.5pt}' +
    'table{width:100%;border-collapse:collapse;font-size:9pt}' +
    'th,td{border:1px solid #444;padding:5px 7px;vertical-align:top}' +
    'th{background:#eee;text-transform:uppercase;font-size:8pt;letter-spacing:.3px}' +
    'td.lbl{width:32%;background:#f7f7f7;font-weight:700}' +
    'td.ct{text-align:center}' +
    '.blok{margin-top:10px}' +
    '.blok h4{margin:0 0 4px;font-size:10pt}' +
    '.blok p{margin:0;font-size:9.5pt;line-height:1.55;text-align:justify}' +
    '.ttd{margin-top:24px;display:flex;justify-content:space-between}' +
    '.ttd div{width:220px;text-align:center;font-size:9.5pt}' +
    '.ttd .garis{margin-top:52px;border-top:1px solid #1a1a1a;padding-top:3px}' +
    '.note{margin-top:12px;font-size:8.5pt;line-height:1.5}';

  const bukaCetak = (judul: string, isi: string) => {
    const win = window.open("", "_blank");
    if (!win) { kabar("Jendela cetak diblokir browser - izinkan pop-up untuk situs ini."); return; }
    win.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' +
      judul + '</title><style>' + gayaCetak() + '</style></head><body>' + kop() + isi + '</body></html>');
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 400);
    tik(660, 0.14);
  };

  const cetakHarian = () => {
    const dlNama = aktif.dl.map((k) => {
      const p = PRINSIP_DL.find((x) => x.key === k);
      return p ? p.nama : k;
    }).join(", ") || "-";
    const jam = blokAktif ? "Jam ke-" + blokAktif.jamMulai + " s.d. " + blokAktif.jamAkhir + " (" + blokAktif.waktu + ")" : "Di luar jadwal tetap";
    const isi =
      '<h3>JURNAL PEMBELAJARAN HARIAN</h3>' +
      '<p class="sub">Semester ' + cfg.semester + ' - ' + fmtTanggal(tanggal) + '</p>' +
      '<table><tbody>' +
      '<tr><td class="lbl">Hari / Tanggal</td><td>' + fmtTanggal(tanggal) + '</td></tr>' +
      '<tr><td class="lbl">Kelas</td><td>' + kelas + '</td></tr>' +
      '<tr><td class="lbl">Alokasi Waktu</td><td>' + aktif.jp + ' JP - ' + jam + '</td></tr>' +
      '<tr><td class="lbl">Status Pelaksanaan</td><td>' + aktif.status + '</td></tr>' +
      '<tr><td class="lbl">Kode Tujuan Pembelajaran</td><td>' + (aktif.kode || "-") + '</td></tr>' +
      '<tr><td class="lbl">Materi</td><td>' + (aktif.judul || "-") + '</td></tr>' +
      '<tr><td class="lbl">Tujuan Pembelajaran</td><td>' + (aktif.tp || "-") + '</td></tr>' +
      '</tbody></table>' +
      '<div class="blok"><h4>A. Kegiatan Pembelajaran</h4><p>' + (aktif.kegiatan || "-").replace(/\n/g, "<br>") + '</p></div>' +
      '<div class="blok"><h4>B. Refleksi Guru</h4><p>' + (aktif.refleksi || "-").replace(/\n/g, "<br>") + '</p></div>' +
      '<div class="blok"><h4>C. Prinsip Pembelajaran Mendalam</h4><p>' + dlNama + '</p></div>' +
      '<div class="blok"><h4>D. Tindak Lanjut</h4><p>' + (aktif.lanjut || "-") + '</p></div>' +
      '<div class="ttd"><div>Mengetahui,<br>Kepala Sekolah<div class="garis">............................</div></div>' +
      '<div>Indramayu, ' + fmtTanggal(hariIni) + '<br>Guru Mata Pelajaran<div class="garis">Hafid Maulana, S.Pd.</div></div></div>';
    bukaCetak("Jurnal Harian " + kelas + " " + tanggal, isi);
  };

  const cetakRekap = () => {
    const a = Object.values(peta)
      .filter((e) => e.semester === cfg.semester)
      .sort((x, y) => x.tanggal.localeCompare(y.tanggal) || x.kelas.localeCompare(y.kelas));
    const rows = a.map((e, i) =>
      '<tr><td class="ct">' + (i + 1) + '</td><td>' + fmtPendek(e.tanggal) + '</td><td class="ct">' +
      e.kelas + '</td><td class="ct">' + e.jp + '</td><td>' + (e.kode || "-") + '</td><td>' +
      (e.judul || "-") + '</td><td class="ct">' + e.status + '</td></tr>'
    ).join("");
    const rek = rekap.map((r) =>
      '<tr><td class="ct">' + r.kelas + '</td><td class="ct">' + r.pertemuan + '</td><td class="ct">' +
      r.jp + '</td><td class="ct">' + cfg.target + '</td><td class="ct">' +
      Math.min(100, Math.round((r.jp / cfg.target) * 100)) + '%</td><td class="ct">' + r.kurang + '</td></tr>'
    ).join("");
    const isi =
      '<h3>REKAPITULASI JURNAL MENGAJAR</h3>' +
      '<p class="sub">Semester ' + cfg.semester + ' - Dicetak ' + fmtTanggal(hariIni) +
      ' - Total ' + a.length + ' pertemuan / ' + global.jp + ' JP</p>' +
      '<table><thead><tr><th>No</th><th>Tanggal</th><th>Kelas</th><th>JP</th><th>Kode TP</th><th>Materi</th><th>Status</th></tr></thead>' +
      '<tbody>' + (rows || '<tr><td colspan="7" class="ct">Belum ada jurnal.</td></tr>') + '</tbody></table>' +
      '<div class="blok"><h4>Rekap Per Kelas</h4></div>' +
      '<table><thead><tr><th>Kelas</th><th>Pertemuan</th><th>JP Tercatat</th><th>Target JP</th><th>Capaian</th><th>Belum Dijurnal</th></tr></thead>' +
      '<tbody>' + rek + '</tbody></table>' +
      '<p class="note">Target JP per kelas per semester ditetapkan ' + cfg.target +
      ' JP. Kolom "Belum Dijurnal" dihitung dari jumlah pertemuan terjadwal sampai tanggal cetak.</p>' +
      '<div class="ttd"><div>Mengetahui,<br>Kepala Sekolah<div class="garis">............................</div></div>' +
      '<div>Indramayu, ' + fmtTanggal(hariIni) + '<br>Guru Mata Pelajaran<div class="garis">Hafid Maulana, S.Pd.</div></div></div>';
    bukaCetak("Rekap Jurnal " + cfg.semester, isi);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); batal(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") { e.preventDefault(); cetakHarian(); return; }
      if (e.key === "ArrowRight") { e.preventDefault(); setTanggal((x) => tambahHari(x, 1)); }
      if (e.key === "ArrowLeft") { e.preventDefault(); setTanggal((x) => tambahHari(x, -1)); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const gaya = { "--jr-skala": cfg.skala / 100, "--jr-aksen": cfg.aksen } as CSSProperties;
  const persenAktif = Math.min(100, Math.round(((rekap.find((r) => r.kelas === kelas)?.jp ?? 0) / cfg.target) * 100));

  return (
    <div className={"jr-akar" + (cfg.garis ? " jr-garis" : "")} data-tema={cfg.tema} data-rapat={cfg.rapat} style={gaya}>
      <header className="jr-kep">
        <div className="jr-kep-dalam">
          <div className="jr-logo">&#9834;</div>
          <div>
            <div className="jr-judul">Ruang Jurnal &amp; Jadwal</div>
            <div className="jr-sub">Seni Musik Kelas IX - SMPN Unggulan Sindang - 20 JP / pekan</div>
          </div>
          <div className="jr-tumbuh" />
          <a className="jr-tombol jr-tombol-kecil" href="/">Dashboard</a>
          <a className="jr-tombol jr-tombol-kecil" href="/absensi">Absensi</a>
          <a className="jr-tombol jr-tombol-kecil" href="/nilai">Nilai</a>
          <a className="jr-tombol jr-tombol-kecil" href="/perangkat">Perangkat</a>
          <a className="jr-tombol jr-tombol-kecil" href="/praktik">Praktik</a>
          <button className="jr-tombol jr-tombol-kecil" onClick={() => { setBunyi((b) => !b); if (!bunyi) tik(700, 0.1); }}>
            {bunyi ? "Bunyi ON" : "Senyap"}
          </button>
          <button className="jr-tombol jr-tombol-utama" onClick={cetakHarian}>Cetak Jurnal</button>
        </div>
      </header>

      <main className="jr-wadah">
        <section className="jr-pita">
          <div className="jr-ubin" style={{ "--jr-warna": "var(--jr-1)" } as CSSProperties}>
            <div className="jr-ubin-l">Jurnal {cfg.semester}</div>
            <div className="jr-ubin-n">{global.entri}</div>
            <div className="jr-ubin-k">{global.kosong} masih kosong isinya</div>
          </div>
          <div className="jr-ubin" style={{ "--jr-warna": "var(--jr-2)" } as CSSProperties}>
            <div className="jr-ubin-l">Total JP Tercatat</div>
            <div className="jr-ubin-n">{global.jp}</div>
            <div className="jr-ubin-k">target {cfg.target} JP per kelas</div>
          </div>
          <div className="jr-ubin" style={{ "--jr-warna": "var(--jr-3)" } as CSSProperties}>
            <div className="jr-ubin-l">Jadwal Pekan Ini</div>
            <div className="jr-ubin-n">{global.wajibPekan - global.belumPekan.length}/{global.wajibPekan}</div>
            <div className="jr-ubin-k">{global.belumPekan.length} belum dijurnal</div>
          </div>
          <div className="jr-ubin" style={{ "--jr-warna": "var(--jr-5)" } as CSSProperties}>
            <div className="jr-ubin-l">Kelas {kelas}</div>
            <div className="jr-ubin-n">{persenAktif}%</div>
            <div className="jr-ubin-k">capaian JP semester ini</div>
            <div className="jr-mini"><span style={{ width: persenAktif + "%" }} /></div>
          </div>
          <div className="jr-ubin" style={{ "--jr-warna": "var(--jr-6)" } as CSSProperties}>
            <div className="jr-ubin-l">Beban Mengajar</div>
            <div className="jr-ubin-n">20</div>
            <div className="jr-ubin-k">JP / pekan - 10 rombel</div>
          </div>
        </section>

        <div className="jr-hari">
          <div>
            <div className="jr-hari-judul">Hari ini {fmtTanggal(hariIni)}</div>
            <div className="jr-sub">
              {blokHariIni.length > 0
                ? "Ada " + blokHariIni.length + " kelas terjadwal hari ini."
                : berikut
                  ? "Tidak ada jadwal mengajar. Pertemuan berikutnya " + fmtTanggal(berikut.tanggal) + " - " + berikut.blok.map((b) => b.kelas).join(", ") + "."
                  : "Tidak ada jadwal dalam dua pekan ke depan."}
            </div>
          </div>
          <div className="jr-tumbuh" />
          {blokHariIni.length > 0 ? blokHariIni.map((b) => {
            const ada = !!peta[kunci(hariIni, b.kelas)];
            return (
              <button key={b.kelas} className="jr-chip" data-on={ada ? 1 : 0} onClick={() => bukaSlot(hariIni, b.kelas)}>
                <b>{b.kelas}</b> jam {b.jamMulai}-{b.jamAkhir} {ada ? "- terisi" : "- isi jurnal"}
              </button>
            );
          }) : (
            <button className="jr-chip" onClick={() => { if (berikut) bukaSlot(berikut.tanggal, berikut.blok[0].kelas); }}>
              Siapkan jurnal pertemuan berikutnya
            </button>
          )}
        </div>

        {cfg.tampilJadwal && (
          <div className="jr-pekan">
            {HARI_AKTIF.map((h) => {
              const t = tambahHari(seninPekan(hariIni), h - 1);
              const slot = JADWAL.filter((b) => b.hari === h);
              return (
                <div key={h} className="jr-hari-kol" data-hariini={hariTerpilih === h ? 1 : 0}>
                  <div className="jr-hari-kep">{NAMA_HARI[h]} - {fmtPendek(t)}</div>
                  {slot.map((b) => {
                    const e = peta[kunci(t, b.kelas)];
                    const ada = !!e && (e.judul.trim() !== "" || e.kegiatan.trim() !== "");
                    return (
                      <button key={b.kelas} className="jr-slot" onClick={() => bukaSlot(t, b.kelas)}>
                        <span>
                          <b>{b.kelas}</b>
                          <small>Jam {b.jamMulai}-{b.jamAkhir} - {b.waktu}</small>
                        </span>
                        <span className="jr-tanda" data-ada={ada ? 1 : 0} />
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}

        <div className="jr-kerja">
          <section className="jr-panel">
            <div className="jr-panel-kep">
              <input className="jr-input" style={{ flex: 1, minWidth: 110 }} placeholder="Cari materi / kelas..." value={q} onChange={(e) => setQ(e.target.value)} />
              <select className="jr-pilih" style={{ width: "auto" }} value={saring} onChange={(e) => setSaring(e.target.value as typeof saring)}>
                <option value="semua">Semua</option>
                <option value="terisi">Terisi</option>
                <option value="kelas">Kelas {kelas}</option>
              </select>
              <select className="jr-pilih" style={{ width: "auto" }} value={urut} onChange={(e) => setUrut(e.target.value as typeof urut)}>
                <option value="baru">Terbaru</option>
                <option value="lama">Terlama</option>
                <option value="kelas">Per kelas</option>
              </select>
            </div>
            <div className="jr-daftar">
              {daftar.length === 0 && <div className="jr-kosong">Belum ada jurnal untuk penyaring ini.</div>}
              {daftar.map((e) => (
                <button key={kunci(e.tanggal, e.kelas)} className="jr-kartu"
                  data-on={kunci(e.tanggal, e.kelas) === keyAktif ? 1 : 0}
                  onClick={() => bukaSlot(e.tanggal, e.kelas)}>
                  <span>
                    <span className="jr-kartu-t">{e.judul || "(materi belum diisi)"}</span>
                    <span className="jr-kartu-m">{fmtPendek(e.tanggal)} - {e.kelas} - {e.jp} JP</span>
                  </span>
                  <span className="jr-badge">{e.kode || e.status}</span>
                </button>
              ))}
            </div>
            <div className="jr-panel-kep" style={{ borderBottom: 0, borderTop: "1px solid rgba(255,255,255,.12)" }}>
              <table className="jr-tabel">
                <thead><tr><th>Kelas</th><th>Pertemuan</th><th>JP</th><th>Kurang</th></tr></thead>
                <tbody>
                  {rekap.map((r) => (
                    <tr key={r.kelas}>
                      <td><b>{r.kelas}</b></td>
                      <td className="num">{r.pertemuan}</td>
                      <td className="num">{r.jp}</td>
                      <td className="num" style={{ color: r.kurang > 0 ? "var(--jr-4)" : "var(--jr-2)" }}>{r.kurang}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="jr-panel">
            <div className="jr-panel-isi">
              <div className="jr-baris2">
                <div className="jr-medan">
                  <span className="jr-label">Tanggal pertemuan</span>
                  <input className="jr-input" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
                </div>
                <div className="jr-medan">
                  <span className="jr-label">Kelas</span>
                  <select className="jr-pilih" value={kelas} onChange={(e) => setKelas(e.target.value)}>
                    {KELAS.map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>
              </div>

              <div className="jr-info">
                <b>{fmtTanggal(tanggal)}</b>
                <div>
                  {cocokJadwal && blokAktif
                    ? "Sesuai jadwal tetap - Jam ke-" + blokAktif.jamMulai + " s.d. " + blokAktif.jamAkhir + " (" + blokAktif.waktu + ")"
                    : blokAktif
                      ? "Di luar jadwal tetap. Jadwal normal kelas " + kelas + " adalah hari " + NAMA_HARI[blokAktif.hari] + " jam " + blokAktif.jamMulai + "-" + blokAktif.jamAkhir + "."
                      : "Kelas ini belum memiliki blok jadwal."}
                </div>
              </div>

              <div className="jr-baris2">
                <div className="jr-medan">
                  <span className="jr-label">Alokasi JP pertemuan ini</span>
                  <div className="jr-stepper">
                    <button onClick={() => simpan({ jp: Math.max(1, aktif.jp - 1) })}>-</button>
                    <input className="jr-input" readOnly value={aktif.jp} />
                    <button onClick={() => simpan({ jp: Math.min(4, aktif.jp + 1) })}>+</button>
                  </div>
                </div>
                <div className="jr-medan">
                  <span className="jr-label">Status pelaksanaan</span>
                  <div className="jr-segmen">
                    {STATUS_KBM.map((s) => (
                      <button key={s} data-on={aktif.status === s ? 1 : 0} onClick={() => { simpan({ status: s as StatusKbm }); tik(520, 0.06); }}>{s}</button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="jr-medan">
                <span className="jr-label">Tujuan Pembelajaran (dari perangkat ajar)</span>
                <select className="jr-pilih" value={aktif.kode} onChange={(e) => pilihMateri(e.target.value)}>
                  <option value="">- pilih tujuan pembelajaran -</option>
                  {[1, 2, 3, 4, 5].map((bab) => (
                    <optgroup key={bab} label={BAB_JUDUL[bab]}>
                      {MATERI.filter((m) => m.bab === bab).map((m) => (
                        <option key={m.kode} value={m.kode}>{m.kode} - {m.judul}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                {aktif.tp && <div className="jr-tp"><b>TP:</b> {aktif.tp}</div>}
              </div>

              <div className="jr-medan">
                <span className="jr-label">Materi / judul pertemuan</span>
                <input className="jr-input" placeholder="Contoh: Bab 3 - Harmoni Dua Suara & Kanon"
                  value={aktif.judul} onChange={(e) => simpan({ judul: e.target.value })} />
              </div>

              <div className="jr-medan">
                <span className="jr-label">A. Kegiatan pembelajaran</span>
                <textarea className="jr-area" placeholder="Apersepsi, kegiatan inti, latihan kelompok, presentasi, asesmen formatif..."
                  value={aktif.kegiatan} onChange={(e) => simpan({ kegiatan: e.target.value })} />
              </div>

              <div className="jr-medan">
                <span className="jr-label">B. Refleksi guru</span>
                <textarea className="jr-area" placeholder="Apa yang berhasil, apa yang perlu diperbaiki, peserta didik mana yang perlu pendampingan..."
                  value={aktif.refleksi} onChange={(e) => simpan({ refleksi: e.target.value })} />
              </div>

              <div className="jr-medan">
                <span className="jr-label">C. Prinsip pembelajaran mendalam yang diterapkan</span>
                <div className="jr-dl">
                  {PRINSIP_DL.map((p) => (
                    <button key={p.key} className="jr-dl-item" data-on={aktif.dl.includes(p.key) ? 1 : 0} onClick={() => togglesDl(p.key)}>
                      <b>{aktif.dl.includes(p.key) ? "[v] " : "[ ] "}{p.nama}</b>
                      <small>{p.desc}</small>
                    </button>
                  ))}
                </div>
              </div>

              <div className="jr-medan">
                <span className="jr-label">D. Tindak lanjut</span>
                <input className="jr-input" placeholder="Rencana pertemuan berikutnya / remedial / pengayaan"
                  value={aktif.lanjut} onChange={(e) => simpan({ lanjut: e.target.value })} />
              </div>

              <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                <button className="jr-tombol" onClick={batal} disabled={!undo}>Batalkan</button>
                <button className="jr-tombol" onClick={kosongkan}>Kosongkan</button>
                <button className="jr-tombol" onClick={() => void salin(barisTSV(aktif), "Baris jurnal")}>Salin baris</button>
                <div className="jr-tumbuh" />
                <button className="jr-tombol jr-tombol-utama" onClick={cetakHarian}>Cetak Jurnal Harian</button>
              </div>
              {aktif.diubah && (
                <p style={{ fontSize: 11, opacity: .6, marginTop: 10, marginBottom: 0 }}>
                  Tersimpan otomatis di perangkat ini - terakhir diubah {new Date(aktif.diubah).toLocaleString("id-ID")}
                </p>
              )}
            </div>
          </section>

          <aside className="jr-rel">
            <div className="jr-panel jr-blok">
              <div className="jr-blok-judul">Pengaturan Jurnal</div>
              <div className="jr-alat">
                <div className="jr-alat-atas"><span className="jr-label">Semester aktif</span></div>
                <div className="jr-segmen">
                  {(["Ganjil", "Genap"] as const).map((s) => (
                    <button key={s} data-on={cfg.semester === s ? 1 : 0} onClick={() => setCfg({ ...cfg, semester: s })}>{s}</button>
                  ))}
                </div>
                <div style={{ fontSize: 10.5, opacity: .65, marginTop: 5 }}>
                  {fmtPendek(BATAS_SEMESTER[cfg.semester].mulai)} s.d. {fmtPendek(BATAS_SEMESTER[cfg.semester].akhir)}
                </div>
              </div>
              <div className="jr-alat">
                <div className="jr-alat-atas"><span className="jr-label">Target JP / kelas</span><span className="jr-nil">{cfg.target} JP</span></div>
                <input className="jr-slider" type="range" min={24} max={48} step={2} value={cfg.target}
                  onChange={(e) => setCfg({ ...cfg, target: Number(e.target.value) })} />
              </div>
              <div className="jr-alat">
                <div className="jr-alat-atas"><span className="jr-label">JP bawaan pertemuan baru</span><span className="jr-nil">{cfg.jp} JP</span></div>
                <div className="jr-stepper">
                  <button onClick={() => setCfg({ ...cfg, jp: Math.max(1, cfg.jp - 1) })}>-</button>
                  <input className="jr-input" readOnly value={cfg.jp} />
                  <button onClick={() => setCfg({ ...cfg, jp: Math.min(4, cfg.jp + 1) })}>+</button>
                </div>
              </div>
              <label className="jr-sakelar">
                <input type="checkbox" checked={cfg.autoMateri} onChange={(e) => setCfg({ ...cfg, autoMateri: e.target.checked })} />
                <span className="jr-rel-rel" /> Isi judul materi otomatis dari TP
              </label>
              <label className="jr-sakelar">
                <input type="checkbox" checked={cfg.tampilJadwal} onChange={(e) => setCfg({ ...cfg, tampilJadwal: e.target.checked })} />
                <span className="jr-rel-rel" /> Tampilkan papan jadwal pekan
              </label>
              <label className="jr-sakelar">
                <input type="checkbox" checked={cfg.garis} onChange={(e) => setCfg({ ...cfg, garis: e.target.checked })} />
                <span className="jr-rel-rel" /> Garis bantu kolom isian
              </label>
            </div>

            <div className="jr-panel jr-blok">
              <div className="jr-blok-judul">Tampilan</div>
              <div className="jr-alat">
                <div className="jr-alat-atas"><span className="jr-label">Skala teks</span><span className="jr-nil">{cfg.skala}%</span></div>
                <input className="jr-slider" type="range" min={85} max={130} step={1} value={cfg.skala}
                  onChange={(e) => setCfg({ ...cfg, skala: Number(e.target.value) })} />
              </div>
              <div className="jr-alat">
                <div className="jr-alat-atas"><span className="jr-label">Kepadatan</span></div>
                <div className="jr-segmen">
                  {(["rapat", "normal", "luas"] as const).map((r) => (
                    <button key={r} data-on={cfg.rapat === r ? 1 : 0} onClick={() => setCfg({ ...cfg, rapat: r })}>{r}</button>
                  ))}
                </div>
              </div>
              <div className="jr-alat">
                <div className="jr-alat-atas"><span className="jr-label">Tema</span></div>
                <div className="jr-segmen">
                  {(["panggung", "kertas"] as const).map((t) => (
                    <button key={t} data-on={cfg.tema === t ? 1 : 0} onClick={() => setCfg({ ...cfg, tema: t })}>{t}</button>
                  ))}
                </div>
              </div>
              <div className="jr-alat" style={{ marginBottom: 0 }}>
                <div className="jr-alat-atas"><span className="jr-label">Warna aksen</span></div>
                <input className="jr-warna" type="color" value={cfg.aksen} onChange={(e) => setCfg({ ...cfg, aksen: e.target.value })} />
                <div className="jr-swatch">
                  {SWATCH.map((s) => (
                    <button key={s} data-on={cfg.aksen.toLowerCase() === s ? 1 : 0} style={{ background: s }}
                      onClick={() => setCfg({ ...cfg, aksen: s })} aria-label={"Aksen " + s} />
                  ))}
                </div>
              </div>
            </div>

            <div className="jr-panel jr-blok">
              <div className="jr-blok-judul">Ekspor &amp; Administrasi</div>
              <div style={{ display: "grid", gap: 6 }}>
                <button className="jr-tombol" onClick={() => void salin(tsvSemua(), "Rekap jurnal " + cfg.semester)}>Salin rekap ke clipboard</button>
                <button className="jr-tombol" onClick={unduh}>Unduh .tsv</button>
                <button className="jr-tombol" onClick={cetakHarian}>Cetak jurnal harian</button>
                <button className="jr-tombol jr-tombol-utama" onClick={cetakRekap}>Cetak rekap semester</button>
              </div>
              <p style={{ fontSize: 10.5, opacity: .65, lineHeight: 1.55, marginTop: 9, marginBottom: 0 }}>
                Kolom hasil salin sudah berurutan <b>Timestamp, Tanggal, Kelas, Semester, Materi, Catatan</b> - sama dengan sheet JURNAL.
              </p>
            </div>

            <div className="jr-panel jr-blok">
              <div className="jr-blok-judul">Tindakan Cepat</div>
              <div style={{ display: "grid", gap: 6 }}>
                <button className="jr-tombol" onClick={isiContoh}>Isi contoh jurnal pekan ini</button>
                <button className="jr-tombol" onClick={() => { setTanggal(hariIni); tik(500, 0.08); }}>Lompat ke hari ini</button>
                <button className="jr-tombol" onClick={() => { setCfg(BAWAAN); tik(500, 0.1); kabar("Pengaturan dikembalikan ke bawaan."); }}>Reset pengaturan</button>
              </div>
              {global.belumPekan.length > 0 && (
                <div style={{ marginTop: 10, fontSize: "calc(11px * var(--jr-skala))", lineHeight: 1.6 }}>
                  <b>Belum dijurnal pekan ini:</b>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 6 }}>
                    {global.belumPekan.map((b) => (
                      <button key={b.kelas} className="jr-chip" onClick={() => bukaSlot(tambahHari(seninPekan(hariIni), b.hari - 1), b.kelas)}>
                        {b.kelas}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>

      <footer className="jr-kaki">
        <span className="jr-kbd">Ctrl+Z</span> batal
        <span className="jr-kbd">Ctrl+P</span> cetak
        <span className="jr-kbd">Kiri / Kanan</span> geser tanggal
        <div className="jr-tumbuh" />
        <span>Aktif: <b>{kelas}</b> - {fmtPendek(tanggal)} - {aktif.jp} JP</span>
        <span>-</span>
        <span>{daftar.length} jurnal ditampilkan</span>
      </footer>

      {pesan && (
        <div className="jr-toast">
          <span>{pesan}</span>
          <span className="jr-jam"><span /></span>
          {undo && <button className="jr-tombol jr-tombol-kecil" onClick={batal}>Batalkan</button>}
        </div>
      )}
    </div>
  );
}
