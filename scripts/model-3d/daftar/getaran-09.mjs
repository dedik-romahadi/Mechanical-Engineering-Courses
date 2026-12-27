/** Peraga 3D Getaran Mekanik Modul 9. */
import { persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "getaran-09", id: `getaran-09-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan} di halaman ini.`, sesudah, keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-9.html",
  model: [
    m("mode", persamaan(2), "Persamaan (2)", "Pola Gerak Gedung Geser", "Gedung geser lima lantai berkolom lentur di atas pondasi beton, dengan kurva pola gerak di sampingnya", "Nilai awalnya gedung lima lantai dengan m = 1.000 kg dan k = 1.600 kN/m per tingkat. Setiap pasangan ω dan φ adalah satu penyelesaian Persamaan (2)."),
    m("superposisi", persamaan(6), "Persamaan (6)", "Berapa Mode yang Perlu Dihitung?", "Dua gedung lima lantai berdampingan, kiri dihitung lengkap dan kanan dari sebagian mode", "Persamaan (6) menjumlahkan sumbangan setiap mode. Lihat pada panel seberapa kecil sumbangan mode tinggi untuk tarikan statis di atap."),
  ],
};
