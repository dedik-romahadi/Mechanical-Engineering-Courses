/** Peraga 3D Getaran Mekanik Modul 10. */
import { persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "getaran-10", id: `getaran-10-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan} di halaman ini.`, sesudah, keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-10.html",
  model: [
    m("tmd", persamaan(3), "Persamaan (3)", "Absorber Tertala dengan Redaman Optimal", "Struktur satu lantai dengan absorber massa, pegas, dan peredam di atapnya serta rekaman simpangan keduanya", "Bandingkan struktur tanpa absorber, dengan absorber tanpa redaman, dan dengan redaman optimal. Penalaan f dan redaman ζ dihitung dari rasio massa μ dengan rumus Den Hartog."),
    m("isolasi", persamaan(6), "Persamaan (6)", "Merancang Isolator dari Sasaran TR", "Kompresor di atas empat pegas isolator dengan lendutan statis pegas ditandai", "Tentukan sasaran TR dan putaran mesin, lalu baca rasio frekuensi, frekuensi pribadi, lendutan statis, dan kekakuan pegas yang diperlukan."),
  ],
};
