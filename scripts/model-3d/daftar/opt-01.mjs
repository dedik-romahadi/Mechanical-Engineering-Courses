/** Peraga 3D Optimalisasi dan Automasi Modul 1. */
/** Sesudah blok gambar statis ke-n, di luar penandanya supaya tidak hilang bila gambar itu dibuat ulang. */
const gambar = (n) => [`<!-- ILUSTRASI-STATIS:${n}:START -->`, `<!-- ILUSTRASI-STATIS:${n}:END -->\n`];

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "opt-01", id: `opt-01-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah: gambar(n), keterangan });
export default {
  halaman: "Optimalisasi-dan-Automasi/Modul/Modul-1.html",
  model: [
    m("sampling", 4, "Sampling dan Aliasing", "Piringan bertanda kuning yang berputar di depan sensor dan layar berisi titik sampel serta sinyal yang terbaca", "Mulai dari contoh 600 Hz pada laju 1 kHz yang terbaca 400 Hz, lalu naikkan laju samplingnya sampai lebih dari dua kali frekuensi sinyal."),
  ],
};
