/** Peraga 3D Pemodelan CAD Modul 5. */
import { gambar } from "../jangkar.mjs";

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "cad-05", id: `cad-05-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah: gambar(n), keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-5.html",
  model: [
    m("pad", 2, "Pad dan Pocket", "Balok baja 80 × 50 × 25 mm tiga dimensi dengan lubang tembus dan sketsa kuning di alasnya", "Ubah tinggi Pad dan diameter Pocket, lalu cocokkan volumenya dengan Persamaan (1). Pada ukuran awal (80 × 50 × 25, ⌀16) nilainya sama dengan Gambar 2."),
    m("bus", 3, "Revolution Profil XZ", "Bus baja tiga dimensi yang terbuka sebagian dengan profil kuning di bidang XZ", "Tekan Putar Profil untuk melihat bus terbentuk dari satu persegi panjang. Pada 360° volumenya sama dengan Persamaan (2)."),
    m("pipa", 4, "Siku Pipa dari Additive Pipe", "Siku pipa tiga dimensi dengan lintasan busur seperempat lingkaran", "Ubah sapuan, jari-jari profil, dan jari-jari lintasan. Volume selalu sama dengan luas profil dikali panjang busur, sesuai Persamaan (3)."),
    m("rusuk", 5, "Fillet dan Chamfer", "Balok tiga dimensi dengan empat rusuk vertikal dibulatkan dan bahan yang dibuang ditandai merah", "Ganti antara Fillet dan Chamfer pada ukuran f yang sama, lalu bandingkan bahan yang dibuang dengan rumus di Gambar 5."),
    m("poros", 6, "Poros Bertingkat", "Poros bertingkat dua diameter tiga dimensi dengan chamfer ujung", "Dua diameter dan satu chamfer lahir dari satu setengah profil. Pada 360° dan c = 2,5 mm volumenya sama dengan Gambar 6."),
    m("braket", 7, "Braket L Bertahap", "Braket L baja tiga dimensi dengan dua lubang, fillet dalam, dan chamfer luar", "Ikuti tahap Sketch, Pad, Pocket, lalu Fillet dan Chamfer. Bandingkan bentuk dan Shape.Volume tiap tahap dengan hasil Anda di FreeCAD."),
  ],
  tugas: [["cad-05", { jenis: "pad", varian: "polos" }], ["cad-05", { jenis: "bus" }], ["cad-05", { jenis: "pipa" }], ["cad-05", { jenis: "rusuk" }], ["cad-05", { jenis: "poros" }]],
};
