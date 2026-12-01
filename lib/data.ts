export type Jenis = "cpto" | "atp" | "kktp" | "prota" | "promes" | "modul" | "instrumen" | "soal";
export type Semester = "ganjil" | "genap";
export type StatusDok = "draf" | "final";

export type Langkah = { tahap: string; kegiatan: string; menit: number; prinsip: string };
export type Kriteria = { rentang: string; label: string; deskripsi: string };
export type Aspek = { nama: string; level: string[] };
export type Soal = { stimulus: string; tanya: string; level: string; kunci: string; bahas: string };

export type Dok = {
  id: string; jenis: Jenis; judul: string; kode: string; semester: Semester;
  status: StatusDok; urut: number; jp: number; elemen: string; isi: string;
  tujuan: string[]; langkah: Langkah[]; kriteria: Kriteria[]; aspek: Aspek[];
  soal: Soal[]; promes: number[][]; refleksi: string[]; catatan: string; diubah: string;
};

export const JENIS: { key: Jenis; label: string; singkat: string; hue: string }[] = [
  { key: "cpto", label: "CP & Tujuan Pembelajaran", singkat: "CP·TP", hue: "var(--pk-1)" },
  { key: "atp", label: "Alur Tujuan Pembelajaran", singkat: "ATP", hue: "var(--pk-2)" },
  { key: "kktp", label: "Kriteria Ketercapaian", singkat: "KKTP", hue: "var(--pk-3)" },
  { key: "prota", label: "Program Tahunan", singkat: "Prota", hue: "var(--pk-4)" },
  { key: "promes", label: "Program Semester", singkat: "Promes", hue: "var(--pk-5)" },
  { key: "modul", label: "Modul Ajar Deep Learning", singkat: "Modul", hue: "var(--pk-6)" },
  { key: "instrumen", label: "Instrumen Asesmen", singkat: "Asesmen", hue: "var(--pk-7)" },
  { key: "soal", label: "Bank Soal Deep Learning", singkat: "Soal", hue: "var(--pk-8)" },
];

export const ELEMEN = [
  "Mengalami", "Merefleksikan", "Berpikir dan Bekerja Artistik", "Menciptakan", "Berdampak",
];
export const PRINSIP = ["Berkesadaran", "Bermakna", "Menggembirakan"];
export const BULAN_GANJIL = ["Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const BULAN_GENAP = ["Januari", "Februari", "Maret", "April", "Mei", "Juni"];
export const LEVEL_LABEL = ["Perlu Bimbingan", "Cukup", "Baik", "Sangat Baik", "Istimewa"];

export const CP_FASE_D =
  "Pada akhir Fase D, peserta didik mampu mengapresiasi dan mengekspresikan karya musik " +
  "secara mandiri maupun kolaboratif melalui pengalaman bermusik yang berkesadaran. " +
  "Peserta didik memahami unsur-unsur musik (melodi, ritme, harmoni, dinamika, timbre, dan bentuk) " +
  "serta menerapkannya dalam penyajian lagu populer, lagu daerah Nusantara, dan kreasi ansambel sederhana. " +
  "Peserta didik merefleksikan proses berkaryanya, memberi umpan balik yang membangun, " +
  "serta menunjukkan kepekaan terhadap nilai budaya dan dampak musik bagi kehidupan sosial.";

let urutGlobal = 0;
function dok(p: Partial<Dok> & { jenis: Jenis; judul: string }): Dok {
  urutGlobal += 1;
  return {
    id: `pk-${p.jenis}-${urutGlobal}`,
    kode: "", semester: "ganjil", status: "final", urut: urutGlobal, jp: 4,
    elemen: ELEMEN[0], isi: "", tujuan: [], langkah: [], kriteria: [], aspek: [],
    soal: [], promes: [], refleksi: [], catatan: "",
    diubah: new Date("2026-11-10T08:00:00").toISOString(),
    ...p,
  };
}

const KRITERIA_UMUM: Kriteria[] = [
  { rentang: "0–60", label: "Perlu Bimbingan", deskripsi: "Belum mampu menampilkan teknik dasar; memerlukan pendampingan langsung dan latihan terbimbing." },
  { rentang: "61–75", label: "Cukup", deskripsi: "Menampilkan sebagian teknik dasar dengan bantuan; ketepatan masih berubah-ubah." },
  { rentang: "76–90", label: "Baik", deskripsi: "Menampilkan teknik dasar secara mandiri dan konsisten; mampu memperbaiki kesalahan sendiri." },
  { rentang: "91–100", label: "Sangat Baik", deskripsi: "Menampilkan teknik dengan kontrol penuh, ekspresif, dan mampu membimbing teman sebaya." },
];

export const SEED: Dok[] = [
  dok({
    jenis: "cpto", judul: "Capaian Pembelajaran Fase D — Seni Musik", kode: "CP-D-MUS",
    jp: 0, elemen: "Mengalami", isi: CP_FASE_D,
    tujuan: [
      "Menyajikan lagu populer secara tunggal dengan teknik pernapasan dan intonasi yang tepat",
      "Memahami unsur melodi, ritme, dan harmoni dalam pertunjukan ansambel sederhana",
      "Mengapresiasi keragaman musik daerah Nusantara beserta konteks budayanya",
      "Menciptakan kreasi pola irama dan aransemen singkat secara berkelompok",
      "Merefleksikan proses bermusik diri dan teman melalui jurnal dan umpan balik lisan",
      "Menunjukkan tanggung jawab dalam latihan kelompok serta menghargai perbedaan peran",
    ],
    refleksi: [
      "Unsur musik mana yang paling menantang bagi peserta didik kelas IX tahun ini?",
      "Bagaimana pengalaman bermusik dapat menumbuhkan kepekaan budaya lokal Indramayu?",
    ],
    catatan: "Diselaraskan dengan CP Fase D Kurikulum Merdeka dan konteks SMPN Unggulan Sindang.",
  }),
  dok({
    jenis: "cpto", judul: "TP.9211 — Solo Lagu Populer", kode: "TP.9211",
    jp: 6, elemen: "Menciptakan",
    isi: "Peserta didik menyajikan satu lagu populer pilihan secara tunggal dengan pernapasan diafragma, artikulasi jelas, dan intonasi stabil, serta menjelaskan alasan pemilihan lagu.",
    tujuan: [
      "Melakukan pemanasan vokal dan latihan pernapasan diafragma",
      "Menyanyikan lagu dengan pitch dan tempo yang konsisten",
      "Menjelaskan makna lirik dan alasan pemilihan lagu",
    ],
    refleksi: ["Apa yang berubah pada kualitas suara setelah latihan pernapasan?"]
  }),
  dok({
    jenis: "cpto", judul: "TP.9212 — Unsur Musik dalam Ansambel", kode: "TP.9212",
    jp: 6, elemen: "Berpikir dan Bekerja Artistik",
    isi: "Peserta didik mengidentifikasi peran melodi, ritme, dan harmoni dalam ansambel sederhana serta menyajikan satu bagian secara bertanggung jawab.",
    tujuan: [
      "Membedakan lapisan melodi, ritme, dan harmoni pada rekaman ansambel",
      "Memainkan satu bagian pola irama secara konsisten dalam kelompok",
    ],
    refleksi: ["Bagaimana satu bagian yang salah tempo memengaruhi keseluruhan ansambel?"]
  }),
  dok({
    jenis: "cpto", judul: "TP.9213 — Apresiasi Musik Daerah Nusantara", kode: "TP.9213",
    jp: 4, elemen: "Merefleksikan",
    isi: "Peserta didik mengapresiasi keragaman musik daerah Nusantara, mengaitkan fungsi sosial dan nilai budaya lagu daerah dengan kehidupan masyarakat pendukungnya.",
    tujuan: [
      "Mengidentifikasi ciri musikal lagu daerah dari minimal tiga provinsi",
      "Menjelaskan fungsi sosial lagu daerah dalam upacara atau kehidupan sehari-hari",
    ],
    refleksi: ["Lagu daerah Indramayu apa yang masih hidup di lingkungan tempat tinggalku?"]
  }),
  dok({
    jenis: "cpto", judul: "TP.9214 — Kreasi Pola Irama Kelompok", kode: "TP.9214",
    jp: 6, elemen: "Menciptakan",
    isi: "Peserta didik menciptakan aransemen pola irama singkat berdurasi 32 birama secara berkelompok dan menyajikannya dengan alat musik sederhana atau body percussion.",
    tujuan: [
      "Merancang pola irama dasar dan variasinya",
      "Menyusun aransemen 32 birama dengan pembagian peran yang jelas",
      "Menyajikan dan mengevaluasi hasil kreasi kelompok",
    ],
    refleksi: ["Keputusan musikal apa yang kelompok kami ambil dan mengapa?"]
  }),
  dok({
    jenis: "atp", judul: "Alur Tujuan Pembelajaran — Semester Ganjil", kode: "ATP-GANJIL",
    jp: 36, elemen: "Berpikir dan Bekerja Artistik",
    isi: "Urutan disusun dari pengalaman mendengar menuju penyajian mandiri, lalu kreasi kolaboratif. Seret kartu pada daftar untuk mengubah urutan; alokasi JP menyesuaikan otomatis pada Program Semester.",
    tujuan: [
      "TP.9213 · Apresiasi Musik Daerah — 4 JP — Juli–Agustus",
      "TP.9211 · Solo Lagu Populer — 6 JP — Agustus–September",
      "TP.9212 · Unsur Musik Ansambel — 6 JP — September–Oktober",
      "TP.9214 · Kreasi Pola Irama — 6 JP — Oktober–November",
      "Sumatif Tengah Semester — 4 JP — September",
      "Sumatif Akhir Semester Praktik — 4 JP — 30 November",
      "Cadangan remedial dan pengayaan — 6 JP — Desember",
    ],
    catatan: "Total 36 JP untuk 18 minggu efektif × 2 JP per minggu."
  }),
  dok({
    jenis: "kktp", judul: "KKTP Unjuk Kerja Menyanyi Solo", kode: "KKTP-9211",
    jp: 0, elemen: "Menciptakan", kriteria: KRITERIA_UMUM,
    isi: "Kriteria ketercapaian ditetapkan pada interval 76 sebagai batas tuntas. Peserta didik di bawah 76 mengikuti remedial terjadwal dengan pendampingan teknik pernapasan.",
    refleksi: ["Apakah interval 76 sudah adil bagi peserta didik dengan pengalaman bermusik berbeda?"]
  }),
  dok({
    jenis: "prota", judul: "Program Tahunan Seni Musik Kelas IX", kode: "PROTA-IX",
    jp: 72, elemen: "Mengalami",
    isi: "Alokasi 2 JP per minggu selama 36 minggu efektif menghasilkan 72 JP setahun, terbagi 36 JP semester ganjil dan 36 JP semester genap.",
    tujuan: [
      "Semester Ganjil — 36 JP — apresiasi musik daerah, solo lagu populer, ansambel, kreasi irama",
      "Semester Genap — 36 JP — musik ansambel lanjut, aransemen lagu daerah, pertunjukan kelas",
    ],
    catatan: "Menyesuaikan kalender pendidikan Kabupaten Indramayu TA 2026/2027."
  }),
  dok({
    jenis: "promes", judul: "Program Semester Ganjil — Peta JP", kode: "PROMES-GANJIL",
    jp: 36, elemen: "Berpikir dan Bekerja Artistik",
    isi: "Setiap sel menunjukkan jumlah JP pada minggu tersebut. Ubah angka untuk melihat total dan beban mingguan menyesuaikan seketika.",
    promes: [[2, 2, 0, 0], [2, 2, 2, 2], [2, 2, 2, 0], [2, 2, 2, 2], [2, 2, 2, 0], [2, 2, 0, 0]],
    catatan: "Sel bernilai 0 menandai pekan asesmen, libur, atau kegiatan sekolah."
  }),
  dok({
    jenis: "modul", judul: "Modul Ajar 1 — Menyanyi Solo dengan Berkesadaran", kode: "MA-01",
    jp: 6, elemen: "Menciptakan",
    isi: "Peserta didik mengalami siklus dengar–tiru–rekam–refleksi untuk membangun kesadaran tubuh saat bernyanyi, lalu menampilkan lagu pilihan di depan kelas.",
    tujuan: [
      "Menerapkan pernapasan diafragma secara sadar saat bernyanyi",
      "Menampilkan lagu populer dengan intonasi stabil",
      "Merefleksikan perubahan kualitas suara melalui rekaman diri",
    ],
    langkah: [
      { tahap: "Pendahuluan", kegiatan: "Hening 60 detik merasakan napas, lalu pemanasan vokal humming dan lip trill.", menit: 10, prinsip: "Berkesadaran" },
      { tahap: "Inti 1", kegiatan: "Menyimak dua versi lagu, membandingkan artikulasi dan penjiwaan secara berpasangan.", menit: 15, prinsip: "Bermakna" },
      { tahap: "Inti 2", kegiatan: "Latihan frase sulit dengan tempo lambat, merekam 30 detik dan mendengarkan ulang.", menit: 25, prinsip: "Berkesadaran" },
      { tahap: "Inti 3", kegiatan: "Penampilan solo bergilir; teman memberi satu apresiasi dan satu saran.", menit: 20, prinsip: "Menggembirakan" },
      { tahap: "Penutup", kegiatan: "Menulis satu kalimat refleksi dan menentukan target latihan pekan depan.", menit: 10, prinsip: "Bermakna" },
    ],
    refleksi: [
      "Bagian tubuh mana yang terasa tegang saat bernyanyi, dan bagaimana mengendurkannya?",
      "Apa satu hal yang ingin kuperbaiki pada penampilan berikutnya?",
    ],
    catatan: "Media: pengeras suara, perekam ponsel, lirik cetak. Asesmen: rubrik unjuk kerja menyanyi."
  }),
  dok({
    jenis: "modul", judul: "Modul Ajar 2 — Ansambel Sekolah yang Bermakna", kode: "MA-02",
    jp: 6, elemen: "Berpikir dan Bekerja Artistik",
    isi: "Kelompok kecil membangun ansambel dari alat musik sederhana dan body percussion, menyadari peran setiap bagian terhadap keseluruhan bunyi.",
    tujuan: [
      "Mengidentifikasi lapisan melodi, ritme, dan harmoni",
      "Memainkan bagian sendiri secara konsisten dalam kelompok",
      "Memberi umpan balik yang membangun kepada anggota kelompok",
    ],
    langkah: [
      { tahap: "Pendahuluan", kegiatan: "Permainan tepuk berantai untuk menyamakan pulsa bersama.", menit: 10, prinsip: "Menggembirakan" },
      { tahap: "Inti 1", kegiatan: "Membedah rekaman ansambel: menandai lapisan melodi, ritme, harmoni.", menit: 20, prinsip: "Bermakna" },
      { tahap: "Inti 2", kegiatan: "Latihan per bagian lalu penggabungan bertahap dengan aba-aba.", menit: 30, prinsip: "Berkesadaran" },
      { tahap: "Penutup", kegiatan: "Refleksi lingkaran: apa yang terjadi bila satu bagian hilang?", menit: 10, prinsip: "Bermakna" },
    ],
    refleksi: ["Peran apa yang saya ambil, dan bagaimana saya menjaganya tetap stabil?"]
  }),
  dok({
    jenis: "modul", judul: "Modul Ajar 3 — Panggung Musik Daerah Menggembirakan", kode: "MA-03",
    jp: 6, elemen: "Berdampak",
    isi: "Kelas menyiapkan mini panggung lagu daerah Indramayu dan Nusantara, menghubungkan karya dengan penonton nyata dari warga sekolah.",
    tujuan: [
      "Menjelaskan fungsi sosial lagu daerah yang dipilih",
      "Menyajikan lagu daerah dengan penjiwaan dan kostum sederhana",
      "Mengumpulkan tanggapan penonton sebagai umpan balik karya",
    ],
    langkah: [
      { tahap: "Pendahuluan", kegiatan: "Menonton cuplikan pertunjukan tari topeng Indramayu dan musiknya.", menit: 10, prinsip: "Bermakna" },
      { tahap: "Inti 1", kegiatan: "Riset singkat asal-usul lagu dan maknanya bagi masyarakat.", menit: 20, prinsip: "Bermakna" },
      { tahap: "Inti 2", kegiatan: "Latihan dan gladi bersih mini panggung di halaman sekolah.", menit: 30, prinsip: "Menggembirakan" },
      { tahap: "Penutup", kegiatan: "Menuliskan dampak yang dirasakan penonton dan diri sendiri.", menit: 10, prinsip: "Berkesadaran" },
    ],
    refleksi: ["Apa dampak pertunjukan kami bagi penonton?"]
  }),
  dok({
    jenis: "instrumen", judul: "Rubrik Unjuk Kerja & Observasi Sikap", kode: "AS-01",
    jp: 0, elemen: "Merefleksikan",
    isi: "Rubrik empat level dipakai untuk unjuk kerja menyanyi dan ansambel. Observasi sikap dicatat selama proses latihan, bukan hanya saat penampilan.",
    aspek: [
      { nama: "Teknik pernapasan", level: ["Napas dada, suara terputus", "Napas diafragma belum stabil", "Napas diafragma stabil pada frase panjang", "Kontrol napas penuh, mampu mengatur dinamika"] },
      { nama: "Intonasi dan pitch", level: ["Sering meleset dari nada", "Sesuai nada dengan bantuan iringan", "Sesuai nada mandiri dan konsisten", "Sangat presisi, mampu menyesuaikan harmoni"] },
      { nama: "Ekspresi dan penjiwaan", level: ["Datar tanpa interpretasi", "Ekspresi muncul di sebagian lagu", "Menjiwai makna lirik secara utuh", "Menjiwai dan mengomunikasikan emosi kepada penonton"] },
      { nama: "Tanggung jawab kelompok", level: ["Mengabaikan peran", "Menjalankan peran bila diingatkan", "Menjalankan peran mandiri dan tepat waktu", "Menggerakkan dan membantu anggota lain"] },
    ],
    refleksi: [
      "Apa yang paling saya nikmati dari proses latihan hari ini?",
      "Kesulitan apa yang masih saya hadapi dan bantuan apa yang saya perlukan?",
      "Apa kontribusi saya bagi kelompok hari ini?",
      "Bagaimana perasaan saya sebelum dan sesudah tampil?",
      "Target kecil apa yang akan saya capai pekan depan?",
    ],
    catatan: "Jurnal refleksi diisi siswa setiap akhir pertemuan; guru menindaklanjuti pada pertemuan berikutnya."
  }),
  dok({
    jenis: "soal", judul: "Bank Soal Deep Learning — Apresiasi & Kreasi Musik", kode: "SOAL-DL-01",
    jp: 4, elemen: "Merefleksikan",
    isi: "Soal menuntut penalaran tingkat tinggi dengan stimulus autentik. Setiap butir disertai kunci dan pembahasan untuk umpan balik pembelajaran.",
    soal: [
      {
        stimulus: "Sebuah kelompok menampilkan lagu daerah dengan tempo dua kali lebih cepat dari versi aslinya, memakai gitar listrik dan drum.",
        tanya: "Analisis dua dampak perubahan tersebut terhadap makna budaya lagu, lalu tentukan apakah perubahan itu masih dapat disebut pelestarian. Berikan alasan musikal dan kultural.",
        level: "C4 · Analisis", kunci: "Jawaban memuat dampak pada karakter ritual/emosi lagu dan argumen pelestarian adaptif vs distorsi makna.",
        bahas: "Perubahan tempo dan timbre menggeser afek lagu dari khidmat menjadi energik. Pelestarian tetap mungkin bila unsur inti (melodi pokok, teks, fungsi) dipertahankan dan konteks baru dijelaskan.",
      },
      {
        stimulus: "Rekaman ansambel kelas menunjukkan bagian ritme mendahului melodi sekitar seperempat ketuk secara berulang.",
        tanya: "Rancang tiga langkah latihan perbaikan yang paling efisien dan jelaskan mengapa urutan itu dipilih.",
        level: "C5 · Evaluasi", kunci: "Urutan: samakan pulsa dengan metronom → latihan bagian terpisah → gabung bertahap dengan aba-aba.",
        bahas: "Masalah bersumber pada pulsa bersama, bukan notasi. Memperbaiki referensi waktu lebih dahulu mencegah pengulangan kesalahan saat penggabungan.",
      },
      {
        stimulus: "Sekolah akan mengadakan pentas seni bertema kearifan lokal Indramayu dengan penonton warga sekitar.",
        tanya: "Ciptakan konsep aransemen 32 birama yang menggabungkan satu lagu daerah dan satu lagu populer. Jelaskan pembagian peran, alur dinamika, dan alasan pemilihan.",
        level: "C6 · Kreasi", kunci: "Konsep memuat struktur birama, pembagian peran, kurva dinamika, dan justifikasi kultural.",
        bahas: "Kriteria keberhasilan: koherensi transisi, kejelasan peran, kesesuaian tema, dan keterlibatan penonton.",
      },
      {
        stimulus: "Dua penyanyi menyanyikan lagu sama; satu terdengar lebih nyaring meski volume mikrofon identik.",
        tanya: "Jelaskan penyebab akustik perbedaan tersebut dan hubungkan dengan teknik resonansi.",
        level: "C4 · Analisis", kunci: "Perbedaan formant penyanyi dan efisiensi resonansi rongga vokal.",
        bahas: "Kenyaringan bukan semata amplitudo napas; penguatan formant 2–3 kHz membuat suara menembus iringan tanpa menambah tenaga.",
      },
      {
        stimulus: "Hasil refleksi kelas menunjukkan 60% siswa merasa cemas sebelum tampil.",
        tanya: "Evaluasi strategi pembelajaran yang dapat menurunkan kecemasan tampil tanpa menurunkan standar mutu penampilan.",
        level: "C5 · Evaluasi", kunci: "Panggung bertahap, latihan rekaman privat, umpan balik apresiatif, gladi bersih berulang.",
        bahas: "Paparan bertahap menurunkan aktivasi fisiologis; standar mutu dijaga melalui rubrik yang sama pada setiap tahap.",
      },
      {
        stimulus: "Sebuah lagu populer memiliki lirik tentang kehilangan yang dikemas dengan harmoni mayor cerah.",
        tanya: "Analisis efek kontras antara lirik dan harmoni terhadap penjiwaan, lalu usulkan satu perubahan musikal untuk memperkuat pesan.",
        level: "C4 · Analisis", kunci: "Kontras menciptakan ironi/jarak emosional; usulanmisalnya modulasi ke minor relatif pada refrain.",
        bahas: "Kontras dapat disengaja sebagai ironi artistik. Perubahan warna harmoni pada bagian puncak memperkuat pesan tanpa mengubah melodi.",
      },
    ],
  }),
];
