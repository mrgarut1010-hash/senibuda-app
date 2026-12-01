"use client";

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

const KELAS_LIST = ['9A','9B','9C','9D','9E','9F','9G','9H','9I','9J'];
const KKTP = 76;
const GURU = 'Hafid Maulana, S.Pd.';
const KEPSEK = 'HARYANTO, M.Pd.';
const NIP_KEPSEK = '19680607 200003 1 006';
const NIP_GURU = '19710126 199412 1 002';

interface Row {
  row: number;
  no: string;
  nisn: string;
  nis: string;
  nama: string;
  lp: string;
  s1: number | null;
  s2: number | null;
  asts: number | null;
  asas: number | null;
  na: number | null;
  pred: string;
  tuntas: boolean;
}

export default function RaporPage() {
  const [kelas, setKelas] = useState('9A');
  const [semester, setSemester] = useState<'ganjil' | 'genap'>('ganjil');
  const [data, setData] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const s = window.localStorage.getItem('semester');
      if (s === 'ganjil' || s === 'genap') setSemester(s);
    } catch {}
  }, []);

  const muat = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nilai-siswa?kelas=${kelas}&semester=${semester}`, { cache: 'no-store' });
      const json = await res.json();
      setData(json.data || []);
    } catch {
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [kelas, semester]);

  useEffect(() => {
    void muat();
  }, [muat]);

  const naList = data.map((d) => d.na).filter((n): n is number => n !== null);
  const rata = naList.length ? Math.round((naList.reduce((a, b) => a + b, 0) / naList.length) * 10) / 10 : 0;
  const tuntas = naList.filter((n) => n >= KKTP).length;
  const tertinggi = naList.length ? Math.max(...naList) : 0;
  const terendah = naList.length ? Math.min(...naList) : 0;
  const siswaTertinggi = data.find((d) => d.na === tertinggi);
  const siswaTerendah = data.find((d) => d.na === terendah);

  return (
    <div style={{ minHeight: '100vh', background: '#525659', padding: 20, fontFamily: 'Times New Roman, Times, serif' }}>
      {/* PANEL KONTROL */}
      <div className="no-print" style={{ maxWidth: '210mm', margin: '0 auto 14px auto', background: '#fff', borderRadius: 8, padding: 12, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <Link href="/sinkron" style={{ color: '#1a56db', fontWeight: 'bold', textDecoration: 'none', fontSize: 13 }}>← Edit & Sinkron</Link>
        <span style={{ fontWeight: 'bold', fontSize: 14 }}>📊 RAPOR & LEGER</span>
        <select value={kelas} onChange={(e) => setKelas(e.target.value)} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #ccc', fontSize: 13 }}>
          {KELAS_LIST.map((k) => <option key={k} value={k}>Kelas {k}</option>)}
        </select>
        <select value={semester} onChange={(e) => setSemester(e.target.value as 'ganjil' | 'genap')} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #ccc', fontSize: 13 }}>
          <option value="ganjil">Ganjil</option>
          <option value="genap">Genap</option>
        </select>
        <button onClick={() => window.print()} style={{ background: '#1a56db', color: '#fff', border: 0, padding: '8px 16px', borderRadius: 6, fontWeight: 'bold', cursor: 'pointer', fontSize: 12 }}>🖨️ Cetak</button>
      </div>

      {/* DOKUMEN */}
      <div className="paper" style={{ background: '#fff', color: '#000', width: '210mm', margin: '0 auto', padding: '15mm 20mm', boxSizing: 'border-box', boxShadow: '0 0 10px rgba(0,0,0,.4)' }}>
        {/* KOP */}
        <div style={{ textAlign: 'center', borderBottom: '2pt double #000', paddingBottom: '2mm', marginBottom: '3mm' }}>
          <div style={{ fontSize: 11, fontWeight: 'bold' }}>PEMERINTAH KABUPATEN INDRAMAYU</div>
          <div style={{ fontSize: 11, fontWeight: 'bold' }}>DINAS PENDIDIKAN DAN KEBUDAYAAN</div>
          <div style={{ fontSize: 14, fontWeight: 'bold', textDecoration: 'underline', margin: '2mm 0' }}>UPTD SMP NEGERI UNGGULAN SINDANG</div>
          <div style={{ fontSize: 8 }}>Jalan Raya Terusan Sindang, Desa Terusan, Kec. Sindang, Kab. Indramayu, Jawa Barat</div>
          <div style={{ fontSize: 8 }}>Telp. 275400 | smpnunggulansindang@gmail.com | www.smpnunggulan.sch.id | NPSN: 20216015</div>
        </div>

        {/* JUDUL */}
        <div style={{ textAlign: 'center', marginBottom: '3mm' }}>
          <div style={{ fontSize: 12, fontWeight: 'bold', textDecoration: 'underline' }}>DAFTAR OLAH NILAI HASIL ASESMEN PESERTA DIDIK</div>
          <div style={{ fontSize: 11, fontWeight: 'bold' }}>SEMESTER {semester === 'ganjil' ? 'GANJIL' : 'GENAP'} — TAHUN AJARAN 2026/2027</div>
        </div>

        {/* INFO */}
        <div style={{ fontSize: 10, marginBottom: '2mm', display: 'flex', gap: 16 }}>
          <span><b>Mata Pelajaran:</b> Seni Budaya (Seni Musik)</span>
          <span><b>Kelas:</b> IX ({kelas.replace('9', '')})</span>
          <span><b>Guru:</b> {GURU}</span>
        </div>

        {/* STATISTIK */}
        <div style={{ fontSize: 9, border: '0.5pt solid #000', padding: '1mm 2mm', marginBottom: '2mm', display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <span><b>Peserta:</b> {data.length}</span>
          <span><b>Rata-rata NA:</b> {rata}</span>
          <span><b>Tuntas KKTP {KKTP}:</b> {tuntas}/{naList.length}</span>
          <span><b>🏆 Tertinggi:</b> {tertinggi} ({siswaTertinggi?.nama || '-'})</span>
          <span><b>📉 Terendah:</b> {terendah} ({siswaTerendah?.nama || '-'})</span>
        </div>

        {/* TABEL */}
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 9 }}>
          <thead>
            <tr>
              <th style={th} rowSpan={2}>No</th>
              <th style={th} rowSpan={2}>NISN</th>
              <th style={th} rowSpan={2}>NIS</th>
              <th style={th} rowSpan={2}>Nama Peserta Didik</th>
              <th style={th} rowSpan={2}>L/P</th>
              <th style={th} colSpan={4}>NILAI ASESMEN</th>
              <th style={th} rowSpan={2}>NA</th>
              <th style={th} rowSpan={2}>Pred</th>
              <th style={th} rowSpan={2}>Ket</th>
            </tr>
            <tr>
              <th style={th}>Sum1</th>
              <th style={th}>Sum2</th>
              <th style={th}>ASTS</th>
              <th style={th}>ASAS</th>
            </tr>
          </thead>
          <tbody>
            {data.map((b) => (
              <tr key={b.row}>
                <td style={td}>{b.no}</td>
                <td style={td}>{b.nisn || '-'}</td>
                <td style={td}>{b.nis || '-'}</td>
                <td style={{ ...td, textTransform: 'uppercase', paddingLeft: '1mm' }}>{b.nama}</td>
                <td style={td}>{b.lp}</td>
                <td style={td}>{b.s1 ?? ''}</td>
                <td style={td}>{b.s2 ?? ''}</td>
                <td style={td}>{b.asts ?? ''}</td>
                <td style={td}>{b.asas ?? ''}</td>
                <td style={{ ...td, fontWeight: 'bold' }}>{b.na ?? ''}</td>
                <td style={{ ...td, fontWeight: 'bold' }}>{b.pred}</td>
                <td style={td}>{b.na === null ? '-' : b.tuntas ? 'T' : 'R'}</td>
              </tr>
            ))}
            {data.length === 0 && <tr><td style={td} colSpan={12}>Tidak ada data.</td></tr>}
          </tbody>
        </table>

        {/* TANDA TANGAN */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '5mm', fontSize: 10 }}>
          <div style={{ textAlign: 'center', width: '45%' }}>
            <div>Mengetahui,</div>
            <div>Kepala Sekolah</div>
            <div style={{ height: '15mm' }}></div>
            <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>{KEPSEK}</div>
            <div>NIP. {NIP_KEPSEK}</div>
          </div>
          <div style={{ textAlign: 'center', width: '45%' }}>
            <div>Sindang, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            <div>Guru Mata Pelajaran</div>
            <div style={{ height: '15mm' }}></div>
            <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>{GURU}</div>
            <div>NIP. {NIP_GURU}</div>
          </div>
        </div>
      </div>

      <style>{`
        @page {
          size: A4 portrait;
          margin: 0;
        }
        @media print {
          html, body {
            background: #fff !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .no-print {
            display: none !important;
          }
          .paper {
            box-shadow: none !important;
            margin: 0 !important;
            width: 100% !important;
            padding: 0 !important;
          }
          table {
            page-break-inside: avoid;
          }
          tr {
            page-break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
}

const td: React.CSSProperties = {
  border: '0.5pt solid #000',
  padding: '1mm 1.5mm',
  fontSize: 9,
  color: '#000',
  verticalAlign: 'middle',
  lineHeight: 1.1,
};

const th: React.CSSProperties = {
  border: '0.5pt solid #000',
  padding: '1.5mm 1.5mm',
  fontSize: 9,
  fontWeight: 'bold',
  color: '#000',
  textAlign: 'center',
  background: '#fff',
  lineHeight: 1.1,
};