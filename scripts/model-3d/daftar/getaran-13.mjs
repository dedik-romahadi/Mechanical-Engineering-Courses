/** Peraga 3D Getaran Mekanik Modul 13. */
import { persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "getaran-13", id: `getaran-13-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan} di halaman ini.`, sesudah, keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-13.html",
  model: [
    m("bantalan", persamaan(5), "Persamaan (5)", "Bantalan Bola 6205 dengan Cacat", "Penampang bantalan bola dengan cincin, sangkar, sembilan bola, cacat berwarna merah, dan layar sinyal", "Pilih letak cacat dan atur putaran poros. Gerak sangkar dan bola mengikuti FTF dan BSF, dan setiap sentuhan dengan cacat memberi satu denyut pada layar."),
    m("rodagigi", persamaan(6), "Persamaan (6)", "Frekuensi Temu Gigi dan Pita Sisi", "Pasangan roda gigi lurus dengan satu gigi rusak berwarna merah, layar sinyal, dan spektrum di sekitar GMF", "Atur putaran pinyon, jumlah gigi roda besar, dan tingkat kerusakan. GMF ditentukan oleh jumlah gigi, sedangkan jarak pita sisi menunjukkan poros yang giginya rusak."),
  ],
};
