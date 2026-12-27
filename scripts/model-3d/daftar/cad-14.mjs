/** Peraga 3D Pemodelan CAD Modul 14. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, n, judul, alt, keterangan, sesudah = gambar(n)) => ({ nama: "cad-14", id: `cad-14-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah, keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-14.html",
  model: [
    m("pelat", 3, "Pelat Kantilever Dua Kendala", "Pelat kantilever baja yang dijepit pada tiang dan melendut karena beban di ujungnya", "Ubah t dan F, lalu baca kedua kendala. Pada F = 3.000 N, kedua batas tebal sama dengan Gambar 3."),
    m("kaleng", 4, "Kaleng Bervolume Tetap", "Kaleng kuning yang tinggi di samping kaleng optimum yang tingginya sama dengan diameternya", "Geser r dan cocokkan luasnya dengan kurva A(r) pada Gambar 4."),
    { ...m("poros", 4, "Poros Pejal dan Tabung", "Poros baja pejal di samping tabung kuning dengan momen inersia sama", "Pada ⌀50 mm dan k = 0,75, hasilnya sama dengan contoh Persamaan (5).", persamaan(5)), cadangan: "Pakai contoh angka pada Persamaan (5)." },
    m("dua", 6, "Lengan Baja dan Aluminium Sama Kaku", "Lengan baja dan lengan aluminium yang lebih tinggi dijepit pada satu tiang rak", "Tinggi, massa, dan jejak kedua lengan pada F = 4.000 N sama dengan Gambar 6."),
    m("lengan", 7, "Lengan Braket Rak", "Lengan braket kantilever sepanjang 700 mm di dalam ruang pasang setinggi 90 mm", "Bandingkan pelat pejal dengan desain B pada langkah 7: volume, massa, jejak, dan lendutannya sama dengan gambar kerja."),
  ],
  tugas: [["cad-14", { jenis: "kaleng" }], ["cad-14", { jenis: "lengan", bahan: "al", h: 80 }], ["cad-14", { jenis: "poros" }], ["cad-14", { jenis: "pelat" }], ["cad-14", { jenis: "dua" }]],
};
