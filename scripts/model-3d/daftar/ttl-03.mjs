/** Peraga 3D Teknik Tenaga Listrik Modul 3. */
import { gambar } from "../jangkar.mjs";

export default {
  halaman: "Teknik-Tenaga-Listrik/Modul/Modul-3.html",
  model: [
    { nama: "ttl-03", id: "ttl-03-kabel", opsi: { jenis: "kabel" }, judul: "Model 3D Interaktif — Jatuh Tegangan Kabel DC", alt: "Baterai 48 V memasok kompresor lewat kabel 30 m; batang di belakang kabel menunjukkan tegangan yang menurun menuju beban", cadangan: "Pakai Gambar 6 dan Animasi 4.", sesudah: gambar(6), keterangan: "Ganti penampang kabel, panjang, atau arusnya, lalu lihat batang mana yang turun melewati batas 3%." },
  ],
};
