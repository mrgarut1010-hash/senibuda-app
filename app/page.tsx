"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageWrapper, PageHeader, StatCard, Card, Button, Badge, SectionHeader } from "@/lib/ui";
import { COLORS } from "@/lib/design";

type Semester = "ganjil" | "genap";

interface Siswa { nama: string; kelas: string; na: number | null; }
interface Peng { tanggal: string; judul: string; isi: string; prioritas: string; }

const BOBOT = { s1: 20, s2: 20, asts: 30, asas: 30 };

function txt(c: unknown): string {
  if (!c || typeof c !== "object") return String(c ?? "").trim();
  const o = c as { f?: unknown; v?: unknown };
  return String(o.f ?? o.v ?? "").trim();
}
function numOf(c: unknown): number | null {
  if (!c || typeof c !== "object") return null;
  const o = c as { v?: unknown };
  if (typeof o.v === "number") return Number.isFinite(o.v) ? o.v : null;
  const s = txt(c).replace(",", ".");
  if (!s) return null;
  const m = s.match(/-?\d+(\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

export default function DashboardPage() {
  const [semester, setSemester] = useState<Semester>("ganjil");
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [absen, setAbsen] = useState({ hadir: 0, sakit: 0, izin: 0, alpha: 0 });
  const [asas, setAsas] = useState({ total: 0, belum: 0 });
  const [peng, setPeng] = useState<Peng[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const hitungNA = (s1: number | null, s2: number | null, asts: number | null, asas: number | null): number | null => {
    const vals = [s1, s2, asts, asas];
    const keys = ["s1", "s2", "asts", "asas"] as const;
    const ada = vals.map((v, i) => (v !== null ? { v, k: keys[i] } : null)).filter((x): x is { v: number; k: typeof keys[number] } => x !== null);
    if (!ada.length) return null;
    const tb = ada.reduce((a, x) => a + BOBOT[x.k], 0);
    if (tb <= 0) return null;
    return Math.round((ada.reduce((a, x) => a + x.v * BOBOT[x.k], 0) / tb) * 10) / 10;
  };

  const muat = useCallback(async () => {
    setLoading(true); setErr(null);
    try {
      const rN = await fetch(`/api/nilai?semester=${semester}`, { cache: "no-store" });
      if (!rN.ok) throw new Error(`nilai HTTP ${rN.status}`);
      const jN = await rN.json();
      const colsN: Array<{ label?: string }> = (jN.table && jN.table.cols) || [];
      const rowsN: Array<{ c?: unknown[] }> = (jN.table && jN.table.rows) || [];
      const ix = { nama: 0, s1: 3, s2: 4, asts: 5, asas: 6, kelas: 2 };
      colsN.forEach((c, i) => {
        const h = String(c.label || "").toLowerCase().trim();
        if (!h) return;
        if (h.includes("nama")) ix.nama = i;
        else if (h.includes("kelas")) ix.kelas = i;
        else if (h.includes("sumatif") && h.includes("1")) ix.s1 = i;
        else if (h.includes("sumatif") && h.includes("2")) ix.s2 = i;
        else if (h.includes("asts")) ix.asts = i;
        else if (h.includes("asas")) ix.asas = i;
      });
      const list: Siswa[] = [];
      for (const row of rowsN) {
        const c = (row && row.c) || [];
        const nama = txt(c[ix.nama]);
        const kelas = txt(c[ix.kelas]).toUpperCase().replace(/\s+/g, "");
        if (!nama || nama.toUpperCase() === "NAMA SISWA" || !/^9[A-J]$/.test(kelas)) continue;
        list.push({ nama, kelas, na: hitungNA(numOf(c[ix.s1]), numOf(c[ix.s2]), numOf(c[ix.asts]), numOf(c[ix.asas])) });
      }
      setSiswa(list);

      try {
        const rA = await fetch(`/api/absensi?semester=${semester}`, { cache: "no-store" });
        const jA = await rA.json();
        const colsA: Array<{ label?: string }> = (jA.table && jA.table.cols) || [];
        const rowsA: Array<{ c?: unknown[] }> = (jA.table && jA.table.rows) || [];
        const ia = { nama: 5, status: 7, sem: 3 };
        colsA.forEach((c, i) => {
          const h = String(c.label || "").toLowerCase().trim();
          if (h === "nama") ia.nama = i;
          else if (h.includes("status")) ia.status = i;
          else if (h.includes("semester")) ia.sem = i;
        });
        const cnt = { hadir: 0, sakit: 0, izin: 0, alpha: 0 };
        for (const row of rowsA) {
          const c = (row && row.c) || [];
          const sem = txt(c[ia.sem]).toLowerCase();
          if (sem && sem !== semester) continue;
          const st = txt(c[ia.status]).toLowerCase();
          if (st.includes("hadir")) cnt.hadir++;
          else if (st.includes("sakit")) cnt.sakit++;
          else if (st.includes("izin")) cnt.izin++;
          else if (st.includes("alpha")) cnt.alpha++;
        }
        setAbsen(cnt);
      } catch { /* ignore */ }

      try {
        const rS = await fetch(`/api/asas?semester=${semester}`, { cache: "no-store" });
        const jS = await rS.json();
        const colsS: Array<{ label?: string }> = (jS.table && jS.table.cols) || [];
        const rowsS: Array<{ c?: unknown[] }> = (jS.table && jS.table.rows) || [];
        const is = { nama: 1, skor: 2 };
        colsS.forEach((c, i) => {
          const h = String(c.label || "").toLowerCase().trim();
          if (h === "column 18" || (h.includes("nama") && !h.includes("kelas"))) is.nama = i;
          else if (h.includes("skor")) is.skor = i;
        });
        let tot = 0, blm = 0;
        for (const row of rowsS) {
          const c = (row && row.c) || [];
          const nama = txt(c[is.nama]);
          if (!nama || nama.toUpperCase() === "NAMA SISWA") continue;
          tot++;
          if (numOf(c[is.skor]) === null) blm++;
        }
        setAsas({ total: tot, belum: blm });
      } catch { /* ignore */ }

      try {
        const rP = await fetch("/api/pengumuman", { cache: "no-store" });
        const jP = await rP.json();
        setPeng(jP.data || []);
      } catch { setPeng([]); }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal memuat dashboard");
    } finally { setLoading(false); }
  }, [semester]);

  useEffect(() => {
    try { const s = window.localStorage.getItem("semester"); if (s === "ganjil" || s === "genap") setSemester(s); } catch { return; }
  }, []);
  useEffect(() => { void muat(); }, [muat]);

  const gantiSemester = (s: Semester) => { setSemester(s); try { window.localStorage.setItem("semester", s); } catch { return; } };

  const naList = siswa.filter((s) => s.na !== null).map((s) => s.na as number);
  const rata = naList.length ? Math.round((naList.reduce((a, b) => a + b, 0) / naList.length) * 10) / 10 : 0;
  const tuntas = naList.filter((n) => n >=  76).length;
  const pctTuntas = naList.length ? Math.round((tuntas / naList.length) * 100) : 0;
  const totalAbsen = absen.hadir + absen.sakit + absen.izin + absen.alpha;
  const pctHadir = totalAbsen ? Math.round((absen.hadir / totalAbsen) * 100) : 0;

  const tren: Array<{ kelas: string; rata: number; jumlah: number }> = [];
  for (let c = 65; c <= 74; c++) {
    const kl = "9" + String.fromCharCode(c);
    const sk = siswa.filter((s) => s.kelas === kl);
    const nk = sk.filter((s) => s.na !== null).map((s) => s.na as number);
    const r = nk.length ? Math.round((nk.reduce((a, b) => a + b, 0) / nk.length) * 10) / 10 : 0;
    if (sk.length) tren.push({ kelas: kl, rata: r, jumlah: sk.length });
  }

  const quickActions = [
    { label: "Sinkron Nilai", ikon: "🔄", href: "/sinkron", warna: COLORS.amber, deskripsi: "Input & kelola nilai" },
    { label: "Absensi", ikon: "📋", href: "/absensi", warna: COLORS.cyan, deskripsi: "Catat kehadiran" },
    { label: "Praktik ASAS", ikon: "🎬", href: "/praktik", warna: COLORS.magenta, deskripsi: "Nilai karya siswa" },
    { label: "Rapor & Leger", ikon: "📊", href: "/rapor", warna: COLORS.violet, deskripsi: "Rekap nilai kelas" },
    { label: "Perangkat Ajar", ikon: "📚", href: "/perangkat-ajar", warna: COLORS.green, deskripsi: "CP, ATP, Prota" },
    { label: "Modul Ajar", ikon: "🎼", href: "/modul", warna: COLORS.lime, deskripsi: "Modul pembelajaran" },
    { label: "Log Audit", ikon: "📜", href: "/log", warna: COLORS.warn, deskripsi: "Jejak perubahan" },
    { label: "Administrasi", ikon: "📁", href: "/administrasi", warna: COLORS.cyan, deskripsi: "Dokumen mengajar" },
  ];

  return (
    <PageWrapper>
      <PageHeader
        icon="🎵"
        title="KONSOL KONSERVATORI"
        subtitle="Dashboard Guru Seni Musik • Kurikulum Merdeka Fase D"
      >
        <div style={{ display: "inline-flex", background: COLORS.void, borderRadius: 10, border: `1px solid ${COLORS.line2}`, overflow: "hidden", padding: 3 }}>
          <button
            onClick={() => gantiSemester("ganjil")}
            style={{
              padding: "8px 18px",
              background: semester === "ganjil" ? COLORS.amber : "transparent",
              color: semester === "ganjil" ? "#08041a" : COLORS.ink,
              border: 0,
              cursor: "pointer",
              fontWeight: 800,
              fontSize: 12,
              borderRadius: 8,
            }}
          >
            🌿 GANJIL
          </button>
          <button
            onClick={() => gantiSemester("genap")}
            style={{
              padding: "8px 18px",
              background: semester === "genap" ? COLORS.amber : "transparent",
              color: semester === "genap" ? "#08041a" : COLORS.ink,
              border: 0,
              cursor: "pointer",
              fontWeight: 800,
              fontSize: 12,
              borderRadius: 8,
            }}
          >
            🌸 GENAP
          </button>
        </div>
      </PageHeader>

      {loading && (
        <Card>
          <div style={{ textAlign: "center", padding: 32, color: COLORS.dim }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🎼</div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Memuat dashboard...</div>
            <div style={{ fontSize: 12, marginTop: 4 }}>Mengambil data dari Google Sheet</div>
          </div>
        </Card>
      )}

      {err && (
        <Card accentColor={COLORS.red}>
          <div style={{ color: COLORS.red, fontSize: 14, fontWeight: 700 }}>❌ {err}</div>
          <Button variant="secondary" icon="🔄" onClick={() => void muat()} style={{ marginTop: 12 }}>
            Coba Lagi
          </Button>
        </Card>
      )}

      {!loading && !err && (
        <>
          {/* STATISTIK UTAMA */}
          <SectionHeader icon="📊" title="Ringkasan Semester" subtitle={`Data real-time dari Google Sheet • ${siswa.length} siswa terdaftar`} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 32 }}>
            <StatCard label="Total Siswa" value={siswa.length} subtitle="Kelas 9A - 9J" icon="👥" color={COLORS.ink} />
            <StatCard label="Rata-rata NA" value={rata} subtitle="Semua kelas" icon="📈" color={COLORS.amber} />
            <StatCard label="Siswa Tuntas" value={`${pctTuntas}%`} subtitle={`${tuntas} dari ${naList.length} siswa`} icon="✅" color={COLORS.green} trend={pctTuntas >=  76 ? "up" : "down"} />
            <StatCard label="Kehadiran" value={`${pctHadir}%`} subtitle={`H:${absen.hadir} S:${absen.sakit} I:${absen.izin} A:${absen.alpha}`} icon="📋" color={COLORS.cyan} />
            <StatCard label="Setoran ASAS" value={asas.total} subtitle={`${asas.belum} belum dinilai`} icon="🎬" color={COLORS.magenta} />
          </div>

          {/* QUICK ACTIONS */}
          <SectionHeader icon="⚡" title="Aksi Cepat" subtitle="Akses fitur utama dalam satu klik" />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 32 }}>
            {quickActions.map((a) => (
              <Link key={a.href} href={a.href} style={{ textDecoration: "none" }}>
                <div
                  style={{
                    background: COLORS.desk,
                    border: `1px solid ${a.warna}40`,
                    borderRadius: 14,
                    padding: 20,
                    cursor: "pointer",
                    transition: "all 0.25s ease",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLDivElement).style.transform = "translateY(-6px)";
                    (e.currentTarget as HTMLDivElement).style.boxShadow = `0 12px 24px ${a.warna}30`;
                    (e.currentTarget as HTMLDivElement).style.borderColor = a.warna;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
                    (e.currentTarget as HTMLDivElement).style.boxShadow = "none";
                    (e.currentTarget as HTMLDivElement).style.borderColor = `${a.warna}40`;
                  }}
                >
                  <div style={{
                    width: 52,
                    height: 52,
                    borderRadius: 12,
                    background: `${a.warna}20`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 28, fontFamily: "Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif",
                  }}>
                    {a.ikon}
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: a.warna, marginBottom: 4 }}>{a.label}</div>
                    <div style={{ fontSize: 11, color: COLORS.dim, lineHeight: 1.4 }}>{a.deskripsi}</div>
                  </div>
                  <div style={{ marginTop: "auto", fontSize: 11, color: a.warna, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
                    Buka →
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* DUA KOLOM: TREN + PENGUMUMAN */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20, marginBottom: 32 }}>
            {/* TREN NILAI */}
            <Card title="Tren Nilai Per Kelas" subtitle="Rata-rata NA per kelas" icon="📊" accentColor={COLORS.violet}>
              {tren.length === 0 ? (
                <div style={{ textAlign: "center", padding: 24, color: COLORS.dim }}>
                  Belum ada data nilai untuk semester {semester.toUpperCase()}.
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 180, paddingTop: 10 }}>
                  {tren.map((k) => {
                    const tinggi = Math.max(8, (k.rata / 100) * 150);
                    return (
                      <div key={k.kelas} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: COLORS.amber }}>{k.rata}</div>
                        <div
                          style={{
                            width: "100%",
                            height: tinggi,
                            background: `linear-gradient(180deg, ${COLORS.violet}, ${COLORS.magenta})`,
                            borderRadius: "6px 6px 0 0",
                            transition: "height 0.4s ease",
                          }}
                        />
                        <div style={{ fontSize: 11, fontWeight: 700, color: COLORS.mute }}>{k.kelas}</div>
                        <div style={{ fontSize: 9, color: COLORS.dim }}>{k.jumlah} siswa</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* PENGUMUMAN */}
            <Card title="Pengumuman & Notifikasi" subtitle="Informasi terbaru" icon="📢" accentColor={COLORS.amber}>
              {peng.length === 0 ? (
                <div style={{ textAlign: "center", padding: 24, color: COLORS.dim }}>
                  Belum ada pengumuman.
                  <div style={{ fontSize: 11, marginTop: 8 }}>Tambahkan di tab <b>PENGUMUMAN</b> Google Sheet</div>
                </div>
              ) : (
                <div style={{ display: "grid", gap: 10, maxHeight: 240, overflowY: "auto" }}>
                  {peng.slice(0, 5).map((p, i) => {
                    const wb = p.prioritas === "tinggi" ? COLORS.red : p.prioritas === "sedang" ? COLORS.amber : COLORS.green;
                    return (
                      <div key={i} style={{
                        padding: 12,
                        background: COLORS.void,
                        borderLeft: `4px solid ${wb}`,
                        borderRadius: 8,
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                          <Badge color={wb} variant="outline">{p.prioritas.toUpperCase()}</Badge>
                          <span style={{ fontSize: 10, color: COLORS.dim }}>{p.tanggal}</span>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: COLORS.ink, marginBottom: 4 }}>{p.judul}</div>
                        <div style={{ fontSize: 12, color: COLORS.mute, lineHeight: 1.4 }}>{p.isi}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* FOOTER INFO */}
          <div style={{
            padding: 16,
            background: COLORS.desk,
            border: `1px solid ${COLORS.line}`,
            borderRadius: 12,
            fontSize: 12,
            color: COLORS.dim,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}>
            <div>
              <b style={{ color: COLORS.amber }}>💡 Tips:</b> Klik tombol di atas untuk mengakses fitur. Data otomatis tersinkron dengan Google Sheet.
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <span>🔒 Aman dengan PIN</span>
              <span>📝 Log Audit Aktif</span>
              <span>🔄 Saklar Semester</span>
            </div>
          </div>
        </>
      )}
    </PageWrapper>
  );
}



