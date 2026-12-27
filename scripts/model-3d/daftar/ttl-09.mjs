/** Peraga 3D Teknik Tenaga Listrik Modul 9. */
import { gambar } from "../jangkar.mjs";

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "ttl-09", id: `ttl-09-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah: gambar(n), keterangan });
export default {
  halaman: "Teknik-Tenaga-Listrik/Modul/Modul-9.html",
  model: [
    m("susunan", 1, "Susunan Fasa dan GMD", "Menara portal dengan tiga konduktor mendatar dan garis ukur jarak antarfasa", "Bandingkan susunan mendatar, segitiga, dan tegak pada jarak D yang sama, lalu lihat GMD dan induktansinya."),
    m("berkas", 2, "Konduktor Berkas", "Dua sub-konduktor ACSR dengan perentang dan silinder kuning berjari-jari efektif", "Ganti konduktor tunggal dengan berkas dua, lalu ubah jarak s dan perhatikan jari-jari efektif dan SIL-nya."),
  ],
};
