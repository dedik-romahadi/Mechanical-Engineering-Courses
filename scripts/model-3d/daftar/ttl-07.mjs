/** Peraga 3D Teknik Tenaga Listrik Modul 7. */
import { gambar } from "../jangkar.mjs";

export default {
  halaman: "Teknik-Tenaga-Listrik/Modul/Modul-7.html",
  model: [
    { nama: "ttl-07", id: "ttl-07-gangguan", opsi: { jenis: "gangguan" }, judul: "Model 3D Interaktif — Hubung Singkat di Tiap Rel", alt: "Dua generator memasok rel A, lalu transformator, rel B, saluran 150 kV, dan rel C; batang di belakang tiap rel menunjukkan daya hubung singkatnya", cadangan: "Pakai Gambar 5 dan Animasi 4.", sesudah: gambar(5), keterangan: "Pindahkan letak gangguan, lepas generator kedua, atau ubah impedansi trafo, lalu bandingkan tinggi ketiga batangnya." },
  ],
};
