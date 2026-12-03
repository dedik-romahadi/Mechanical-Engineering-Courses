/**
 * Data rekaman layar Praktik Terbimbing (Bagian 09) tiap modul CAD.
 * Dibaca scripts/video-praktik.mjs (pemasang) dan scripts/validate-public-security.mjs (validator).
 *
 * `narasi: true` = video bernarasi suara (ElevenLabs sejak Des 2026; sebelumnya Edge TTS id-ID-ArdiNeural) + caption; catatan panel menyesuaikan.
 * `bab` = [label, detik mulai]; waktu mengikuti komposisi Remotion (repo video terpisah,
 * C:\Video-Remotion, komposisi PraktikModul<N>). Berkas MP4 + poster JPG berada di
 * Pemodelan-Computer-Aided-Design/Video/ dan ikut tersebar lewat rsync folder kursus di deploy-slides.yml.
 */
export const KURSUS = "Pemodelan-Computer-Aided-Design";

export const VIDEO_PRAKTIK = [
  {
    modul: 1,
    berkas: "Modul-1-Praktik-Pelat-Berlubang.mp4",
    poster: "Modul-1-Praktik-Pelat-Berlubang.jpg",
    judul: "Pelat Berlubang",
    durasi: "4:03",
    narasi: true, // 3 Des 2026: narasi ElevenLabs (komposisi PraktikModul1El)
    bab: [
      ["1 · Siapkan dokumen", 15.2],
      ["2 · Bidang kerja", 44.1],
      ["3 · Pelat", 58.4],
      ["4 · Lubang", 102.5],
      ["5 · Cut", 142.1],
      ["6 · Baca luas", 188.8],
      ["7 · Simpan", 215.2],
    ],
  },
  {
    modul: 2,
    berkas: "Modul-2-Praktik-Flens-Delapan-Baut.mp4",
    poster: "Modul-2-Praktik-Flens-Delapan-Baut.jpg",
    judul: "Flens Pelat Delapan Baut",
    durasi: "9:35",
    narasi: true, // 3 Des 2026: narasi ElevenLabs (komposisi PraktikModul2El)
    bab: [
      ["1 · Dokumen dan layer", 12.4],
      ["2 · Acuan konstruksi", 130],
      ["3 · Lubang baut", 205.7],
      ["4 · Kontur flens", 253.9],
      ["5 · Potong", 301],
      ["6 · Dimensi", 355.9],
      ["7 · Simpan", 547.1],
    ],
  },
  {
    modul: 3,
    berkas: "Modul-3-Praktik-Panel-Heksagon.mp4",
    poster: "Modul-3-Praktik-Panel-Heksagon.jpg",
    judul: "Panel Heksagon dengan Tiga Transformasi",
    durasi: "7:14",
    narasi: true, // 3 Des 2026: narasi ElevenLabs (komposisi PraktikModul3El)
    bab: [
      ["1 · Dokumen, layer, dan panel", 15],
      ["2 · Heksagon induk", 131.2],
      ["3 · Salin dengan Move", 173.9],
      ["4 · Putar", 233.3],
      ["5 · Skala", 318.1],
      ["6 · Periksa BoundBox", 386.5],
      ["7 · Simpan", 409.8],
    ],
  },
  {
    modul: 4,
    berkas: "Modul-4-Praktik-Gambar-Kerja-Pelat.mp4",
    poster: "Modul-4-Praktik-Gambar-Kerja-Pelat.jpg",
    judul: "Gambar Kerja Pelat Berpinggul",
    durasi: "14:08",
    narasi: true, // 3 Des 2026: narasi ElevenLabs (komposisi PraktikModul4El)
    bab: [
      ["1 · Dokumen, layer, gaya", 11.8],
      ["2 · Kontur, lubang, sumbu", 168],
      ["3 · Dimensi Draft", 324.7],
      ["4 · Label dan teks", 498.3],
      ["5 · Periksa", 575.2],
      ["6 · Lembar TechDraw", 603],
      ["7 · Simpan dan ekspor", 813.1],
    ],
  },
  {
    modul: 6,
    berkas: "Modul-6-Praktik-Balok-Bertingkat.mp4",
    poster: "Modul-6-Praktik-Balok-Bertingkat.jpg",
    judul: "Gambar Kerja Balok Bertingkat",
    durasi: "13:21",
    narasi: true, // 3 Des 2026: narasi ElevenLabs (komposisi PraktikModul6El)
    bab: [
      ["1 · Model balok", 13.1],
      ["2 · Pandangan dan kamera", 264.5],
      ["3 · Lembar dan Projection Group", 294.6],
      ["4 · Isometrik padat", 386.2],
      ["5 · Section View A-A", 483.1],
      ["6 · Kepala gambar dan dimensi", 538.3],
      ["7 · Bacaan, simpan, ekspor", 728.7],
    ],
  },
  {
    modul: 5,
    berkas: "Modul-5-Praktik-Braket-L.mp4",
    poster: "Modul-5-Praktik-Braket-L.jpg",
    judul: "Braket L Tiga Dimensi",
    durasi: "8:21",
    narasi: true, // 3 Des 2026: narasi ElevenLabs (komposisi PraktikModul5El)
    bab: [
      ["1 · Body dan sketsa", 16.7],
      ["2 · Pad", 130.7],
      ["3 · Lubang", 168.9],
      ["4 · Fillet dalam", 331.3],
      ["5 · Chamfer luar", 372.5],
      ["6 · Ubah parameter", 405],
      ["7 · Massa dan simpan", 465.9],
    ],
  },
  {
    modul: 7,
    berkas: "Modul-7-Praktik-Braket-Flens.mp4",
    poster: "Modul-7-Praktik-Braket-Flens.jpg",
    judul: "Braket Flens dengan Pola Lubang dan Link Boss",
    durasi: "12:14",
    narasi: true, // 3 Des 2026: narasi ElevenLabs (komposisi PraktikModul7El)
    bab: [
      ["1 · Body Flens", 12.7],
      ["2 · Lubang pusat", 111.8],
      ["3 · Lubang baut dan Polar Pattern", 193.5],
      ["4 · Boss sekali saja", 333.3],
      ["5 · Link boss ×2", 441.5],
      ["6 · Part container dan rakitan", 571.2],
      ["7 · Periksa dan simpan", 661.9],
    ],
  },
  {
    modul: 8,
    berkas: "Modul-8-Praktik-Kantilever-FEM.mp4",
    poster: "Modul-8-Praktik-Kantilever-FEM.jpg",
    judul: "Kantilever Statik, Termal, dan Frekuensi",
    durasi: "12:11",
    narasi: true, // 3 Des 2026: narasi ElevenLabs (komposisi PraktikModul8El)
    bab: [
      ["1 · Geometri dan massa", 16.2],
      ["2 · Analysis dan material", 79],
      ["3 · Tumpuan dan beban", 128.6],
      ["4 · Mesh Gmsh", 206],
      ["5 · Solver statik", 243.1],
      ["6 · Validasi dan konvergensi", 313.1],
      ["7 · Termal", 502.1],
      ["7 · Frekuensi dan simpan", 641.3],
    ],
  },
  {
    modul: 9,
    berkas: "Modul-9-Praktik-Pelat-Berlubang-FEM.mp4",
    poster: "Modul-9-Praktik-Pelat-Berlubang-FEM.jpg",
    judul: "Pelat Berlubang Tarik",
    durasi: "11:53",
    narasi: true, // 3 Des 2026: narasi ElevenLabs (komposisi PraktikModul9El)
    bab: [
      ["1 · Model pelat", 22],
      ["2 · Analysis dan material", 215.6],
      ["3 · Tumpuan dan beban", 253.6],
      ["4 · Mesh awal dan solver", 318.1],
      ["5 · Membaca hasil", 379.5],
      ["6 · Konvergensi", 429.1],
      ["7 · Kesimpulan dan simpan", 615],
    ],
  },
  {
    modul: 10,
    berkas: "Modul-10-Praktik-Braket-Iteratif.mp4",
    poster: "Modul-10-Praktik-Braket-Iteratif.jpg",
    judul: "Optimasi Braket L Berbasis Spreadsheet",
    durasi: "37:44",
    narasi: true, // 2 Des 2026: narasi ElevenLabs (komposisi PraktikModul10El)
    bab: [
      ["1 · Parameter Spreadsheet", 18.7],
      ["1 · Model parametrik", 112.6],
      ["2 · FEM iterasi 0", 471],
      ["3 · Fillet daerah kritis", 712.5],
      ["4 · Rusuk untuk kekakuan", 853.4],
      ["4 · Singularitas dan fillet rusuk", 1164.6],
      ["5 · Pengurangan massa", 1453.9],
      ["6 · Alternatif material", 1791.7],
      ["7 · Tabel iterasi dan simpan", 1996.5],
    ],
  },
  {
    modul: 11,
    berkas: "Modul-11-Praktik-Rakitan-Engkol-Peluncur.mp4",
    poster: "Modul-11-Praktik-Rakitan-Engkol-Peluncur.jpg",
    judul: "Rakitan Engkol-Peluncur",
    durasi: "19:55",
    narasi: true, // 2 Des 2026: narasi ElevenLabs (komposisi PraktikModul11El)
    bab: [
      ["1 · Dasar beralur rel", 13.4],
      ["1 · Engkol, batang, peluncur", 170.9],
      ["2 · Rakitan dan acuan", 474.9],
      ["3 · Joint engkol", 537.8],
      ["4 · Joint batang dan peluncur", 587.9],
      ["5 · Kunci dan ukur", 711.9],
      ["6 · Titik mati dan tabrakan", 766.8],
      ["7 · BOM dan gambar rakitan", 856.1],
      ["7 · Massa dan simpan", 1103.2],
    ],
  },
  {
    modul: 12,
    berkas: "Modul-12-Praktik-Audit-Dokumen.mp4",
    poster: "Modul-12-Praktik-Audit-Dokumen.jpg",
    judul: "Audit Satu Dokumen dari Fit sampai Gerak",
    durasi: "17:33",
    narasi: true, // 2 Des 2026: narasi ElevenLabs (komposisi PraktikModul12El)
    bab: [
      ["1–2 · Tabrakan A–B", 13.5],
      ["3 · Perbaiki lalu verifikasi", 141.4],
      ["4 · Fit ekstrem ⌀12 H7/g6", 205.9],
      ["5 · Rumah berdinding tipis", 402.2],
      ["6 · Slot dan jarak tepi", 618.4],
      ["7 · Jarak bebas gerak", 810.9],
      ["7 · Check Geometry dan simpan", 992.3],
    ],
  },
  {
    modul: 13,
    berkas: "Modul-13-Praktik-Housing-Jejak.mp4",
    poster: "Modul-13-Praktik-Housing-Jejak.jpg",
    judul: "Housing Ringan Berlabel Jejak",
    durasi: "11:28",
    narasi: true, // 2 Des 2026: narasi ElevenLabs (komposisi PraktikModul13El)
    bab: [
      ["1 · Body housing dan Spreadsheet", 15.2],
      ["2 · Massa pejal", 159.1],
      ["3 · Cangkang Thickness", 193.2],
      ["4 · Sapuan tebal dinding", 267.1],
      ["5 · Neraca jejak", 387.8],
      ["6 · Alternatif material", 508.7],
      ["7 · Dokumentasi dan simpan", 634.8],
    ],
  },
  {
    modul: 14,
    berkas: "Modul-14-Praktik-Lengan-Braket.mp4",
    poster: "Modul-14-Praktik-Lengan-Braket.jpg",
    judul: "Optimasi Lengan Braket dari Rumusan sampai Laporan",
    durasi: "24:03",
    narasi: true, // 2 Des 2026: narasi ElevenLabs (komposisi PraktikModul14El)
    bab: [
      ["1 · Rumuskan masalahnya", 16.5],
      ["2 · Model parametrik", 256],
      ["3 · Tinggi dari kendala", 376.2],
      ["4 · Sapu parameter", 491.4],
      ["5 · Bandingkan alternatif", 548.7],
      ["6 · Matriks keputusan", 633],
      ["7 · Desain pemenang (profil I)", 824.9],
      ["8 · Gambar kerja sudut ketiga", 1093.3],
    ],
  },
];
