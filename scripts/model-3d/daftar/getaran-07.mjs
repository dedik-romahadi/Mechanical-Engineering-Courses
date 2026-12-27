/** Peraga 3D Getaran Mekanik Modul 7. */
import { persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "getaran-07", id: `getaran-07-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan} di halaman ini.`, sesudah, keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-7.html",
  model: [
    m("mode", persamaan(4), "Persamaan (4)", "Dua Massa, Dua Pola Gerak", "Dua kereta di atas rel yang dihubungkan tiga pegas di antara dua dinding, dengan papan rekam", "Sistemnya sama dengan sistem acuan modul ini (m = 1 kg, k = 100 N/m). Bandingkan regangan pegas tengah pada kedua mode untuk memahami mengapa ω₂ lebih besar."),
    m("absorber", persamaan(5), "Persamaan (5)", "Absorber yang Ditala", "Balok massa utama di atas pegas dengan massa absorber kuning berpegas di atasnya", "Nilai awalnya memenuhi Persamaan (5): kₐ = 5.000 N/m dan mₐ = 50 kg memberi ωₐ = 10 rad/s, sama dengan frekuensi gangguan."),
  ],
};
