/** Peraga 3D Pemodelan CAD Modul 4. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "cad-04", id: `cad-04-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan}.`, sesudah, keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-4.html",
  model: [
    m("pelat", gambar(1), "Gambar 1", "Pelat Berpinggul dan Ukurannya", "Pelat baja berpinggul C15 dengan lubang 20 mm beserta garis ukurnya", "Ubah chamfer dan lubang, lalu lihat garis ukur dan luas bersihnya ikut berubah. Ukuran awalnya sama dengan Gambar 1."),
    m("poros", persamaan(1), "Persamaan (1)", "Dari Setengah Profil ke Poros", "Setengah profil kuning di atas poros bertingkat yang terbelah pada sumbunya", "Putar profil dan bandingkan luasnya dengan Persamaan (1). Ukuran awalnya sama dengan Gambar 2."),
    m("toleransi", persamaan(2), "Persamaan (2)", "Penyimpangan Berantai dan Baseline", "Dua pelat berlubang; lubang pada pelat berantai makin menjauh dari lingkaran nominal", "Ubah jumlah ruas dan toleransi, lalu bandingkan kedua pelat dengan Persamaan (2) dan Gambar 3."),
    m("sektor", persamaan(3), "Persamaan (3)", "Radius dan Sudut Sektor", "Pelat sektor 60 derajat di atas cakram penuh", "Ubah R dan θ, lalu bandingkan luasnya dengan Persamaan (3). Ukuran awalnya sama dengan Gambar 4."),
    m("slot", persamaan(4), "Persamaan (4)", "Alur Obround dan Pasaknya", "Pelat baja beralur obround dengan pasak kuning yang terangkat", "Turunkan pasak ke dalam alur dan bandingkan luasnya dengan Persamaan (4). Ukuran awalnya sama dengan Gambar 4."),
  ],
  tugas: [["cad-04", { jenis: "poros" }], ["cad-04", { jenis: "sektor" }], ["cad-04", { jenis: "baseline" }], ["cad-04", { jenis: "slot" }], ["cad-04", { jenis: "pelat" }]],
};
