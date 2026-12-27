/** Peraga 3D Getaran Mekanik Modul 4. */
import { persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "getaran-04", id: `getaran-04-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan} di halaman ini.`, sesudah, keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-4.html",
  model: [
    m("paksa", persamaan(3), "Persamaan (3)", "Massa yang Dipaksa Bergetar", "Massa baja di atas pegas dan peredam dengan layar rekam gaya putih dan simpangan kuning", "Geser r perlahan dari 0,1 ke 2,5. DMF pada panel dihitung dengan Persamaan (3); beda fase φ terlihat sebagai jarak antara puncak putih dan puncak kuning."),
    m("isolasi", persamaan(5), "Persamaan (5)", "Berapa Gaya yang Sampai ke Pondasi?", "Motor listrik dengan rotor takseimbang di atas empat pegas isolator dan pondasi beton", "Gaya sampai ke pondasi lewat dua jalur, yaitu pegas dan peredam. Karena itu pembilang Persamaan (5) memuat (2ζr)²."),
  ],
};
