/** Peraga 3D Pemodelan CAD Modul 2. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "cad-02", id: `cad-02-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan}.`, sesudah, keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-2.html",
  model: [
    m("trim", persamaan(1), "Persamaan (1)", "Trimex pada Lingkaran", "Garis kuning di atas cakram baja dengan kedua ujung merah yang dibuang", "Ikuti tahap Trimex, lalu geser garisnya. Panjang ruas yang tersisa selalu sama dengan c pada Persamaan (1)."),
    m("offset", gambar(3), "Gambar 3", "Offset ke Luar dan ke Dalam", "Pelat baja 100 × 60 mm di atas pelat kuning hasil offset 10 mm", "Pilih jenis offset dan ubah t. Pada ukuran awal ketiga luasnya sama dengan Gambar 3."),
    m("polar", persamaan(3), "Persamaan (3)", "Pola Lubang Flens", "Flens baja tiga dimensi dengan delapan lubang baut", "Ubah jumlah lubang, radius pola, dan diameternya. Ukuran awalnya sama dengan flens pada Gambar 7."),
    m("orto", persamaan(4), "Persamaan (4)", "Pelat dengan Deret Lubang", "Pelat baja 160 × 90 mm dengan empat lubang sebaris", "Ubah jumlah dan diameter lubang, lalu bandingkan luas bersihnya dengan Persamaan (4)."),
    m("sudut", persamaan(5), "Persamaan (5)", "Dimensi Angular Trapesium", "Pelat trapesium tiga dimensi dengan ukuran sudut antara alas dan sisi miring", "Geser W, H, dan s, lalu amati ukuran mana yang mengubah sudut pada Persamaan (5)."),
  ],
  tugas: [["cad-02", { jenis: "offset" }], ["cad-02", { jenis: "trim" }], ["cad-02", { jenis: "polar" }], ["cad-02", { jenis: "orto" }], ["cad-02", { jenis: "sudut" }]],
};
