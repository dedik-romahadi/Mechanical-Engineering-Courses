/** Peraga 3D Getaran Mekanik Modul 11. */
import { persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "getaran-11", id: `getaran-11-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan} di halaman ini.`, sesudah, keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-11.html",
  model: [
    m("spektrum", persamaan(1), "Persamaan (1)", "Dari Getaran Mesin ke Spektrum", "Rig motor, kopling, poros, dan cakram dengan accelerometer, layar sinyal waktu, dan layar spektrum", "Atur putaran dan besar tiga komponen getaran. Accelerometer merasakan jumlahnya, sedangkan spektrum memisahkannya kembali menurut frekuensi."),
    m("alias", persamaan(6), "Persamaan (6)", "Aliasing pada Cakram yang Disampel", "Dua cakram berputar, satu bergerak terus-menerus dan satu hanya tampak pada saat sampel diambil", "Bandingkan putaran sebenarnya dengan putaran yang terbaca dari hasil sampling, lalu naikkan laju sampling sampai keduanya sama."),
  ],
};
