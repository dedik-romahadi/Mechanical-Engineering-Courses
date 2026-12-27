/** Peraga 3D Optimalisasi dan Automasi Modul 12. */
/** Sesudah blok gambar statis ke-n, di luar penandanya supaya tidak hilang bila gambar itu dibuat ulang. */
const gambar = (n) => [`<!-- ILUSTRASI-STATIS:${n}:START -->`, `<!-- ILUSTRASI-STATIS:${n}:END -->\n`];

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "opt-12", id: `opt-12-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah: gambar(n), keterangan });
export default {
  halaman: "Optimalisasi-dan-Automasi/Modul/Modul-12.html",
  model: [
    m("alarm", 4, "Lampu Susun dan Debounce", "Pompa dengan akselerometer, panel pemantau, dan lampu susun empat tingkat", "Bandingkan kedua aturan: debounce mengabaikan lonjakan satu sampel, sedangkan kenaikan yang bertahan tetap menaikkan status."),
  ],
};
