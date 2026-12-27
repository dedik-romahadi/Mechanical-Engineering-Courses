/** Peraga 3D Getaran Mekanik Modul 12. */
import { persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "getaran-12", id: `getaran-12-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan} di halaman ini.`, sesudah, keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-12.html",
  model: [
    m("indikator", persamaan(5), "Persamaan (5)", "RMS, Crest Factor, Kurtosis, dan Zona ISO", "Rig putar dengan accelerometer, layar sinyal bergaris RMS dan puncak, dan menara lampu empat zona", "Ubah getaran putaran dan denyut cacat bantalan secara terpisah, lalu lihat indikator mana yang bereaksi terhadap masing-masing perubahan."),
  ],
};
