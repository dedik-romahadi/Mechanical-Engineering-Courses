/** Peraga 3D Optimalisasi dan Automasi Modul 9. */
/** Sesudah blok gambar statis ke-n, di luar penandanya supaya tidak hilang bila gambar itu dibuat ulang. */
const gambar = (n) => [`<!-- ILUSTRASI-STATIS:${n}:START -->`, `<!-- ILUSTRASI-STATIS:${n}:END -->\n`];

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "opt-09", id: `opt-09-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah: gambar(n), keterangan });
export default {
  halaman: "Optimalisasi-dan-Automasi/Modul/Modul-9.html",
  model: [
    m("tangki", 4, "Tangki Bervolume Tetap", "Tangki silinder ramping bertutup kuning di samping tangki optimum yang tingginya sama dengan diameternya", "Geser R dan perhatikan luas pelatnya: titik terendah tercapai saat H = 2R, sama dengan contoh konkret tangki pada bagian ini."),
    m("pegas", 5, "Pegas Suspensi dengan Tiga Kendala", "Pegas coil kuning di antara dua dudukan baja pada batang pengarah", "Atur d, N, dan L untuk mencari massa terkecil yang memenuhi kendala tegangan, lendutan, dan panjang bebas."),
  ],
};
