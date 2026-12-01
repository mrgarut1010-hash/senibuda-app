# 🎵 Konsol Konservatori

**Aplikasi Manajemen Pembelajaran Seni Musik untuk SMP**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/hafid-maulana/senibuda-app)

---

## 📖 Tentang Aplikasi

Konsol Konservatori adalah aplikasi web yang membantu guru seni musik mengelola:
- 📝 **Input & Sinkronisasi Nilai** (Sumatif, ASTS, ASAS Praktik)
- 📊 **Rapor & Leger** dengan kop sekolah resmi
- 📚 **Modul Ajar** 4 Bab dengan pendekatan Deep Learning
- 📋 **Perangkat Ajar** (CP, ATP, Prota, Promes)
- 📢 **Pengumuman & Notifikasi** real-time
- 🔐 **Log Audit** (CCTV Digital) untuk akuntabilitas
- 🖨️ **Cetak Dokumen A4/F4** siap tanda tangan

**Tech Stack:** Next.js 14 + TypeScript + Google Sheets API + Vercel

---

## 🚀 Setup untuk Guru Lain (5 Menit)

### Prasyarat
- ✅ Akun GitHub (gratis): https://github.com
- ✅ Akun Vercel (gratis): https://vercel.com
- ✅ Google Account (untuk Google Sheets)
- ✅ Google Cloud Project dengan Sheets API aktif

### Langkah 1: Fork Repository
1. Buka repository ini
2. Klik tombol **Fork** di pojok kanan atas
3. Pilih akun GitHub Anda
4. Tunggu ~30 detik

### Langkah 2: Deploy ke Vercel
**Cara Termudah — Klik Tombol di Atas!**

Atau manual:
1. Buka https://vercel.com/new
2. Klik **Import Git Repository**
3. Pilih repository `senibuda-app` dari akun Anda
4. Klik **Deploy** (tunggu ~2 menit)

### Langkah 3: Siapkan Google Sheet
1. Buat Google Sheet baru dengan struktur berikut:
   - Tab `Gabungan_Ganjil`: No, NISN, NIS, Nama, L/P, Kelas, sumatif1, sumatif2, ASTS, ASAS Praktik
   - Tab `Gabungan_Genap`: (struktur sama untuk semester genap)
   - Tab `DATA_SISWA`: No, NISN, NIS, Nama, L/P, Kelas
2. Isi data siswa Anda
3. Salin **Sheet ID** dari URL (bagian antara `/d/` dan `/edit`)

### Langkah 4: Buat Service Account Google Cloud
1. Buka https://console.cloud.google.com
2. Buat project baru (atau pakai yang ada)
3. Aktifkan **Google Sheets API**
4. Buat **Service Account** → download JSON key
5. Share Google Sheet Anda ke email service account dengan akses **Editor**

### Langkah 5: Set Environment Variables di Vercel
Di Vercel Dashboard → Settings → Environment Variables, tambahkan:

| Nama | Nilai |
|------|-------|
| `GOOGLE_SHEET_ID` | ID Sheet Anda |
| `GOOGLE_CLIENT_EMAIL` | Email dari JSON key |
| `GOOGLE_PRIVATE_KEY` | Private key dari JSON key |

### Langkah 6: Selesai! 🎉
Aplikasi Anda live di: `https://senibuda-app-[nama-anda].vercel.app`

---

## 📁 Struktur Database (Google Sheets)

| Tab | Fungsi | Kolom Utama |
|-----|--------|-------------|
| `Gabungan_Ganjil` | Nilai semester ganjil | Nama, L/P, Kelas, sumatif1, sumatif2, ASTS, ASAS Praktik |
| `Gabungan_Genap` | Nilai semester genap | (sama dengan ganjil) |
| `DATA_SISWA` | Identitas siswa | No, NISN, NIS, Nama, L/P, Kelas |
| `ABSENSI` | Kehadiran | Timestamp, Tanggal, Kelas, Semester, Nama, Status |
| `LOG_SINKRON` | Log audit | Waktu, Pengguna, Aksi, Siswa, Nilai Lama, Nilai Baru |

---

## 🛠️ Development Lokal

```bash
# Clone repository
git clone https://github.com/hafid-maulana/senibuda-app.git
cd senibuda-app

# Install dependencies
npm install

# Setup environment
cp .env.example .env.local
# Edit .env.local dengan nilai Anda

# Jalankan development server
npm run dev