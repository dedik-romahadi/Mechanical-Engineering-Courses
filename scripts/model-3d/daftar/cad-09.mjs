/** Peraga 3D Pemodelan CAD Modul 9. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, n, judul, alt, keterangan, sesudah = gambar(n)) => ({ nama: "cad-09", id: `cad-09-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah, keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-9.html",
  model: [
    m("kantilever", 2, "Kontur Tegangan dan Faktor Keamanan", "Kantilever tiga dimensi dengan kontur von Mises dari jepitan sampai ujung bebas", "Pada F = 500 N, L = 200 mm, dan h = 20 mm nilainya sama dengan Gambar 2 dan Gambar 4. Bandingkan dua skala warna pada beban yang sama."),
    m("tumpuan", 3, "Balok Tumpuan Sederhana", "Balok tiga dimensi di atas sendi dan rol yang melendut di tengah bentang", "Cari tebal h terkecil yang masih memenuhi batas L/250 untuk beban dan bentang yang Anda pilih."),
    m("konvergensi", 5, "Konvergensi Mesh", "Pelat berlubang tiga dimensi dengan mesh yang makin halus di sekitar lubang", "Perhalus mesh satu tingkat demi satu tingkat, lalu perhatikan perubahan σ maks seperti pada grafik Gambar 5."),
    m("pelat", 6, "Konsentrasi Tegangan di Lubang", "Pelat berlubang tiga dimensi yang ditarik dengan tegangan tertinggi di tepi lubang", "Ubah d dan W untuk melihat K<sub>t</sub>, σ<sub>nom</sub>, dan σ maks menurut Persamaan (4). Nilai awalnya sama dengan contoh Gambar 6."),
    { ...m("kolom", 3, "Tekuk Kolom Euler", "Kolom baja tiga dimensi dengan sendi di kedua ujung dan beban tekan dari atas", "Naikkan P sampai melewati P kritis dari Persamaan (5), lalu ubah L dan h untuk melihat mana yang paling berpengaruh.", persamaan(5)), cadangan: "Pakai Persamaan (5)." },
    m("praktik", 7, "Pelat Berlubang Bertahap", "Pelat berlubang tiga dimensi pada enam tahap praktik dari Pad sampai konvergensi", "Ikuti urutan langkah praktik dan cocokkan angkanya dengan hasil Anda di FreeCAD."),
  ],
  tugas: [["cad-09", { jenis: "kantilever" }], ["cad-09", { jenis: "kantilever" }], ["cad-09", { jenis: "tumpuan" }], ["cad-09", { jenis: "pelat" }], ["cad-09", { jenis: "kolom" }]],
};
