/** Peraga 3D Pemodelan CAD Modul 12. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, acuan, sesudah, judul, alt, keterangan) => ({ nama: "cad-12", id: `cad-12-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${acuan}.`, sesudah, keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-12.html",
  model: [
    m("fit", "Gambar 2", persamaan(1), "Suaian Lubang dan Poros", "Cincin tiga dimensi yang dipotong seperempat dengan poros di dalam lubangnya", "Bandingkan H7/g6, H7/k6, dan H7/p6 pada kedua keadaan batas. Nilainya dihitung dengan Persamaan (1) dan sama dengan tabel suaian ⌀12."),
    m("tabrak", "Gambar 3", gambar(3), "Dua Balok yang Bertabrakan", "Dua balok tiga dimensi yang saling masuk dengan irisan di antaranya", "Seret komponen B atau geser δ. Volume irisan dihitung dengan Persamaan (2) dan nilai awalnya sama dengan contoh modul."),
    m("rumah", "Persamaan (4)", persamaan(4), "Rumah Berdinding Tipis", "Rumah baja tiga dimensi berongga dari Pad dan Pocket", "Ubah w dan p, lalu cocokkan volume solid dengan Persamaan (4). Pilih Dipotong untuk melihat dinding dan dasarnya."),
    m("slot", "Persamaan (5)", persamaan(5), "Jarak Tepi Slot", "Pelat baja tiga dimensi dengan slot obround di pusatnya", "Cari slot terpanjang yang masih memenuhi batas 1,5·t menurut Persamaan (5)."),
    m("lengan", "Gambar 6", gambar(6), "Lengan Berputar di Dekat Dinding", "Lengan tiga dimensi yang berputar pada satu ujung di dekat dinding", "Seret lengan atau tekan Putar Lengan. Jarak bebas dihitung dengan Persamaan (6); perpanjang R sampai putarannya tertahan."),
    m("praktik", "Gambar 7", gambar(7), "Audit Satu Dokumen Bertahap", "Benda praktik tiga dimensi pada enam tahap audit dari tabrakan sampai jarak bebas lengan", "Ikuti urutan langkah praktik dan cocokkan angkanya dengan hasil Anda di FreeCAD."),
  ],
  tugas: [["cad-12", { jenis: "tabrak" }], ["cad-12", { jenis: "fit" }], ["cad-12", { jenis: "rumah" }], ["cad-12", { jenis: "slot" }], ["cad-12", { jenis: "lengan" }]],
};
