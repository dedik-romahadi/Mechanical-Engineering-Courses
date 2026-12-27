/** Peraga 3D Optimalisasi dan Automasi Modul 6. */
/** Sesudah blok gambar statis ke-n, di luar penandanya supaya tidak hilang bila gambar itu dibuat ulang. */
const gambar = (n) => [`<!-- ILUSTRASI-STATIS:${n}:START -->`, `<!-- ILUSTRASI-STATIS:${n}:END -->\n`];

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "opt-06", id: `opt-06-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah: gambar(n), keterangan });
export default {
  halaman: "Optimalisasi-dan-Automasi/Modul/Modul-6.html",
  model: [
    m("getaran", 4, "Impak Bearing dan Fiturnya", "Akselerometer kuning di atas rumah bearing dengan cincin luar cacat, tersambung ke layar sinyal getaran", "Naikkan amplitudo impak, lalu deraunya: bandingkan laju perubahan RMS, crest factor, dan kurtosis dengan Gambar 4."),
  ],
};
