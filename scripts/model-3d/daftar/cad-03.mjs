/** Peraga 3D Pemodelan CAD Modul 3. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "cad-03", id: `cad-03-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan}.`, sesudah, keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-3.html",
  model: [
    m("mode", persamaan(1), "Persamaan (1)", "Inscribed dan Circumscribed", "Pelat segi enam baja di atas pelat segi enam kuning yang lebih besar dengan satu lingkaran acuan", "Ubah jumlah sisi dan radius, lalu bandingkan kedua luasnya dengan Persamaan (1). Ukuran awalnya sama dengan Gambar 2."),
    m("pindah", persamaan(2), "Persamaan (2)", "Vektor Pindah Draft Move", "Pelat baja dan salinan kuning yang digeser 80 mm dan 45 mm", "Tarik pelat kuning dan amati Placement.Base serta panjang vektor pada Persamaan (2)."),
    m("segitiga", gambar(5), "Gambar 5", "Titik Berat dan Jarak pada Segitiga", "Pelat segitiga tiga dimensi dengan titik berat dan garis tegak lurus ke sisi BC", "Geser letak puncak C dan bandingkan ketiga nilai ukurnya. Ukuran awalnya sama dengan Gambar 5."),
    m("putar", persamaan(4), "Persamaan (4)", "Rotate terhadap Titik Asal", "Tuas baja dan tuas kuning yang diputar 40 derajat pada pena di titik asal", "Putar tuas kuning dan bandingkan jarak kedua ujungnya dengan Persamaan (4)."),
    m("kotak", gambar(6), "Gambar 6", "Kotak Pembatas Pelat yang Diputar", "Pelat baja yang diputar 30 derajat dengan garis kotak pembatas kuning", "Putar pelat dan amati YMax serta lebar kotak pembatasnya, sedangkan luas pelat tetap."),
    m("skala", persamaan(5), "Persamaan (5)", "Pengaruh Skala pada Luas", "Heksagon baja beradius 40 mm di atas heksagon kuning hasil Scale 1,5 kali", "Ubah faktor k dan bandingkan perubahan panjang dengan perubahan luas pada Persamaan (5)."),
  ],
  tugas: [["cad-03", { jenis: "pindah" }], ["cad-03", { jenis: "putar" }], ["cad-03", { jenis: "skala" }], ["cad-03", { jenis: "segitiga" }], ["cad-03", { jenis: "kotak" }]],
};
