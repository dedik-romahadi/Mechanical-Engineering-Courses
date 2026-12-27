/** Peraga 3D Optimalisasi dan Automasi Modul 11. */
/** Sesudah blok gambar statis ke-n, di luar penandanya supaya tidak hilang bila gambar itu dibuat ulang. */
const gambar = (n) => [`<!-- ILUSTRASI-STATIS:${n}:START -->`, `<!-- ILUSTRASI-STATIS:${n}:END -->\n`];

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "opt-11", id: `opt-11-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah: gambar(n), keterangan });
export default {
  halaman: "Optimalisasi-dan-Automasi/Modul/Modul-11.html",
  model: [
    m("pompa", 2, "Pompa 50 kW dan Zona ISO 10816", "Motor listrik dan pompa sentrifugal di satu landasan, akselerometer kuning, serta layar tren berpita zona", "Geser bulan operasi: RMS getaran pompa pada contoh melewati zona A, B, C, lalu D."),
  ],
};
