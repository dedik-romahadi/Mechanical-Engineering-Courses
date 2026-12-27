/** Peraga 3D Optimalisasi dan Automasi Modul 10. */
/** Sesudah blok gambar statis ke-n, di luar penandanya supaya tidak hilang bila gambar itu dibuat ulang. */
const gambar = (n) => [`<!-- ILUSTRASI-STATIS:${n}:START -->`, `<!-- ILUSTRASI-STATIS:${n}:END -->\n`];

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "opt-10", id: `opt-10-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah: gambar(n), keterangan });
export default {
  halaman: "Optimalisasi-dan-Automasi/Modul/Modul-10.html",
  model: [
    m("bubut", 5, "Pembubutan dengan Larik L9", "Benda kerja baja pada cekam tiga rahang yang disayat pahat bersisipan kuning", "Pilih trial 1–9 untuk melihat pasangan kecepatan potong, laju makan, dan kedalaman potong yang dicoba pada studi kasus Sandvik."),
  ],
};
