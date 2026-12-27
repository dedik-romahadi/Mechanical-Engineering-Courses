/** Peraga 3D Pemodelan CAD Modul 10. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "cad-10", id: `cad-10-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan}.`, sesudah, keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-10.html",
  model: [
    m("bahu", gambar(2), "Gambar 2", "Fillet pada Bahu Bertingkat", "Batang bertingkat baja yang dijepit di ujung tebal dengan daerah merah di kaki fillet", "Nilai awalnya sama dengan contoh Persamaan (1). Samakan r dan h dengan baris tabel di bawah lalu cocokkan tegangan puncaknya."),
    m("rusuk", gambar(3), "Gambar 3", "Pelat dengan Rusuk Segitiga", "Pelat baja dengan rusuk segitiga kuning di tepi dan garis putus-putus sumbu netral", "Volume dan momen inersia awal sama dengan contoh Persamaan (2). Kecilkan r₂ dan lihat betapa cepat kekakuannya hilang."),
    m("lubang", gambar(4), "Gambar 4", "Pelat Tiga Lubang Penghemat Massa", "Pelat baja dengan tiga lubang sebaris yang ditarik gaya F; tepi lubang bertegangan puncak berwarna merah", "Nilai awalnya sama dengan contoh Persamaan (4). Pilih d = 10, 20, dan 25 mm lalu cocokkan dengan tabel pertukaran massa dan tegangan."),
    m("kantilever", persamaan(3), "Persamaan (3)", "Kantilever Bertinggi Minimum", "Kantilever baja yang dijepit pada dinding, tingginya mengikuti beban dan tegangan izin", "Nilai awalnya sama dengan contoh Persamaan (3). Turunkan tegangan izin dan lihat balok menebal sendiri."),
    m("material", persamaan(5), "Gambar 5", "Dua Material dengan Kekakuan Sama", "Kantilever baja dan kantilever kuning bermaterial lain yang melendut sama besar", "Massa awal sama dengan contoh Persamaan (5). Bandingkan ketiga material pengganti dengan batang pada Gambar 5."),
    m("profil", gambar(6), "Gambar 6", "Profil I dan Persegi Panjang Ber-I Sama", "Batang profil I baja di samping balok persegi panjang kuning yang momen inersianya sama", "Nilai awalnya sama dengan contoh Persamaan (6). Ubah B dan H lalu perhatikan perbandingan massanya."),
    m("braket", gambar(7), "Gambar 7", "Iterasi Braket L Praktik", "Braket L tiga dimensi dengan fillet, rusuk kuning, dan lubang penghemat massa yang dapat diubah", "Lima tombol mengikuti langkah praktik. Bandingkan massa, σ, δ, dan SF pada versi awal dengan versi aluminium yang terpilih."),
  ],
  tugas: [["cad-10", { jenis: "kantilever" }], ["cad-10", { jenis: "rusuk" }], ["cad-10", { jenis: "lubang" }], ["cad-10", { jenis: "material" }], ["cad-10", { jenis: "profil" }]],
};
