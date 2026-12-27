/** Peraga 3D Pemodelan CAD Modul 7. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "cad-07", id: `cad-07-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan}.`, sesudah, keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-7.html",
  model: [
    m("profil", gambar(2), "Gambar 2", "Part Extrude Profil L", "Profil L baja tiga dimensi yang ditebalkan dari kontur kuning di bidang XY", "Pada ukuran awal luas profil dan volumenya sama dengan contoh Persamaan (1). Tarik muka atasnya untuk mengubah Length."),
    m("flens", gambar(3), "Gambar 3", "Flens dengan PolarPattern", "Flens cakram baja dengan lubang pusat dan enam lubang baut; lubang induk bercincin kuning", "Nilai awalnya sama dengan contoh Persamaan (2). Ubah Occurrences dari 6 menjadi 8 lalu bandingkan sudut dan volumenya."),
    m("loft", gambar(4), "Gambar 4", "Loft Ruled dan Penampangnya", "Loft ruled dari 50 × 30 mm ke 25 × 15 mm dengan penampang kuning yang dapat digeser", "Volume awal sama dengan contoh Persamaan (3). Samakan sisi atas dengan sisi bawah (50 × 30) dan periksa bahwa hasilnya kembali menjadi prisma."),
    m("shell", gambar(5), "Gambar 5", "Cangkang Thickness", "Cangkang baja terbuka atas yang dibelah sehingga tebal dinding dan dasarnya terlihat kuning", "Nilai awalnya sama dengan contoh Persamaan (4). Pilih Utuh lalu angkat rongganya untuk melihat bahan yang dibuang Thickness."),
    m("tirus", persamaan(5), "Gambar 5", "Muka Tirus (Draft)", "Balok baja dengan empat muka miring dan baji merah tembus pandang yang dibuang Draft", "Pada α = 5° sisi atasnya sama dengan contoh Persamaan (5). Besarkan α dan lihat bahan yang hilang dari keempat sisi."),
    m("blok", gambar(6), "Gambar 6", "Boss Induk dan Draft Clone", "Pelat baja dengan boss kuning dan Clone yang ukurannya mengikuti Scale k", "Nilai awalnya sama dengan contoh Persamaan (6). Pasang k = 1 untuk meniru App::Link, lalu k = 2 untuk melihat pengaruh k³."),
    m("braket", gambar(7), "Gambar 7", "Braket Flens Praktik", "Braket flens tiga dimensi dengan satu boss induk kuning dan dua App::Link", "Benda ini sama dengan gambar kerja di atas. Periksa letak boss 30°, 150°, dan 270° sebelum Anda mengisi Placement."),
  ],
  tugas: [["cad-07", { jenis: "profil" }], ["cad-07", { jenis: "loft" }], ["cad-07", { jenis: "shell" }], ["cad-07", { jenis: "flens" }], ["cad-07", { jenis: "blok" }]],
};
