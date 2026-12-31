/** Peraga 3D Teknik Tenaga Listrik Modul 4. */
import { gambar } from "../jangkar.mjs";

export default {
  halaman: "Teknik-Tenaga-Listrik/Modul/Modul-4.html",
  model: [
    { nama: "ttl-04", id: "ttl-04-paralel", opsi: { jenis: "dua" }, judul: "Model 3D Interaktif — Dua Baterai Paralel", alt: "Dua baterai terhubung ke satu rel dan memasok motor DC; panah dan batang menunjukkan arus tiap baterai dan arus beban", cadangan: "Pakai Gambar 6 dan Animasi 4.", sesudah: gambar(6), keterangan: "Lepas bebannya, samakan GGL-nya, atau lemahkan baterai kedua, lalu lihat siapa yang memasok dan siapa yang diisi." },
  ],
};
