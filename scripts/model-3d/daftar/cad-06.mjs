/** Peraga 3D Pemodelan CAD Modul 6. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "cad-06", id: `cad-06-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan}.`, sesudah, keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-6.html",
  model: [
    m("pandangan", gambar(1), "Gambar 1", "Enam Pandangan Standar", "Balok baja tiga dimensi dengan enam panah arah pandangan standar bernomor 1 sampai 6", "Tekan tombol angka seperti di FreeCAD, lalu tebak dua ukuran yang akan tampak sebelum kamera berhenti. Pandangan Depan memperlihatkan XZ, Atas XY, dan Kanan YZ."),
    m("kamera", gambar(2), "Gambar 2", "Kamera Ortografik dan Perspektif", "Titik mata, bidang gambar, dan dua muka setinggi 80 mm pada jarak berbeda dengan garis proyeksinya", "Pada nilai awal h′ sama dengan contoh Persamaan (1): 32 mm dan 24,6 mm. Ganti ke Ortografik dan perhatikan kedua bayangan menjadi sama tinggi."),
    m("proyeksi", gambar(3), "Gambar 3", "Kotak Proyeksi Sudut Pertama dan Ketiga", "Balok bertakik di dalam kotak kaca dengan pandangan Depan, Atas, dan Kanan pada bidang-bidangnya", "Bidang gambar dibuka seperti kotak kertas. Setelah rata, susunannya sama dengan Gambar 3 untuk metode yang dipilih."),
    m("baji", persamaan(2), "rumus di atasnya", "Panjang Sebenarnya Muka Miring", "Baji baja tiga dimensi dengan muka miring kuning dan panah arah pandangan bantu", "Bandingkan pandangan Atas dengan Pandangan Bantu pada muka miring yang sama. Nilai awalnya sama dengan contoh Persamaan (2)."),
    m("diagonal", gambar(4), "Gambar 4", "Diagonal Ruang Balok", "Balok tembus pandang 100 × 60 × 40 mm dengan diagonal ruang kuning", "Putar balok untuk melihat diagonal menembus bagian dalamnya. Pada nilai awal d sama dengan Persamaan (3), yaitu 123,288 mm."),
    m("potong", gambar(5), "Gambar 5", "Bidang Potong A-A", "Balok berlubang tiga dimensi yang dipotong bidang A-A dengan penampang kuning", "Geser bidang potong menjauhi pusat lubang dan ikuti lebar celah w. Pada y₀ = 35 dan y₀ = 45 mm nilainya sama dengan dua contoh Persamaan (4)."),
    m("kotak", gambar(6), "Gambar 6", "Kotak Pembatas (BoundBox)", "Balok yang diputar 30° terhadap sumbu Z di dalam kotak pembatas putus-putus", "Pada θ = 30° nilainya sama dengan Gambar 6. Cari sudut yang membuat XLength paling besar, lalu cocokkan dengan √(a² + b²)."),
    m("tingkat", gambar(7), "Gambar 7", "Balok Bertingkat dan Potongan A-A", "Balok bertingkat berlubang tiga dimensi dengan penampang A-A kuning", "Benda ini sama dengan lembar Gambar 7. Periksa letak anak tangga dan lubang dari ketiga pandangan sebelum Anda menyusun Projection Group."),
  ],
  tugas: [["cad-06", { jenis: "proyeksi" }], ["cad-06", { jenis: "diagonal" }], ["cad-06", { jenis: "kotak" }], ["cad-06", { jenis: "potong" }], ["cad-06", { jenis: "baji" }]],
};
