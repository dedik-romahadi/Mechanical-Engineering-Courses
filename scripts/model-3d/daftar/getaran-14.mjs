/** Peraga 3D Getaran Mekanik Modul 14. */
import { persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "getaran-14", id: `getaran-14-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan} di halaman ini.`, sesudah, keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-14.html",
  model: [
    m("pemasangan", persamaan(2), "Persamaan (2)", "Cara Memasang Accelerometer", "Empat accelerometer di atas rumah mesin: dipegang, magnet, lem, dan baut tanam, dengan kurva tanggapan frekuensi", "Pilih cara pemasangan dan frekuensi getaran, lalu periksa apakah nilai yang terbaca masih dapat dipakai."),
    m("rig", persamaan(6), "Persamaan (6)", "Mengenali Gangguan dari Spektrum", "Rig motor, kopling, poros, cakram, dan dua bantalan dengan layar sinyal dan spektrum", "Pilih takseimbang, ketidaklurusan, atau longgar, lalu cocokkan pola garis 1×, 2×, dan kelipatannya dengan gerak mesinnya."),
  ],
};
