/** Peraga 3D Pemodelan CAD Modul 1. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "cad-01", id: `cad-01-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan}.`, sesudah, keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-1.html",
  model: [
    m("bidang", gambar(4), "Gambar 4", "Tiga Bidang Kerja", "Pelat baja tiga dimensi pada bidang Top dengan bidang Front dan Side tembus pandang", "Pindahkan pelat yang sama ke bidang Top, Front, dan Side, lalu bandingkan koordinat (u, v) yang diketik dengan koordinat globalnya."),
    m("segi", persamaan(2), "Persamaan (2)", "Poligon dari Segitiga Kongruen", "Pelat segi enam baja tiga dimensi dengan satu segitiga kuning", "Ubah jumlah sisi dan radius. Luas pelat selalu n kali luas segitiga kuning, sama dengan Persamaan (2)."),
    m("busur", persamaan(3), "Persamaan (3)", "Panjang Busur dari Batang Lurus", "Batang baja melengkung 120 derajat dan batang lurus kuning yang sama panjang", "Tekan Tekuk Batang dan bandingkan batang lengkung dengan batang lurusnya. Panjangnya selalu sama dengan r·θ pada Persamaan (3)."),
    m("berat", gambar(5), "Gambar 5", "Titik Berat Profil L", "Profil L tiga dimensi dari dua persegi panjang dengan bola kuning penanda titik berat", "Ubah lebar, tinggi, dan tebal profil. Pada ukuran awal (100 × 80, tebal 15) titik beratnya sama dengan Gambar 5."),
    m("pelat", gambar(7), "Gambar 7", "Pelat Dua Lubang", "Pelat baja 120 × 60 mm tiga dimensi dengan dua lubang berdiameter 16 mm", "Ikuti tahap Rectangle, dua Circle, lalu Cut seperti langkah 3 sampai 5 praktik. Pada ukuran awal luasnya sama dengan hasil Persamaan (4)."),
  ],
  tugas: [["cad-01", { jenis: "pelat", varian: "polos" }], ["cad-01", { jenis: "busur" }], ["cad-01", { jenis: "segi" }], ["cad-01", { jenis: "pelat" }], ["cad-01", { jenis: "berat" }]],
};
