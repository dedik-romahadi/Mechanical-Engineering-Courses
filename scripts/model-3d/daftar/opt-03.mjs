/** Peraga 3D Optimalisasi dan Automasi Modul 3. */
/** Sesudah blok gambar statis ke-n, di luar penandanya supaya tidak hilang bila gambar itu dibuat ulang. */
const gambar = (n) => [`<!-- ILUSTRASI-STATIS:${n}:START -->`, `<!-- ILUSTRASI-STATIS:${n}:END -->\n`];

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "opt-03", id: `opt-03-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah: gambar(n), keterangan });
export default {
  halaman: "Optimalisasi-dan-Automasi/Modul/Modul-3.html",
  model: [
    m("rantai", 2, "Akselerometer sampai ADC", "Akselerometer yang dibelah di atas meja getar, kotak penguat, dan layar hasil pembacaan ADC", "Atur percepatan, penguatan, dan jumlah bit: lihat kapan sinyal terpotong dan kapan rentang ADC terbuang percuma."),
  ],
};
