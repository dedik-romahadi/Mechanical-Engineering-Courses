/** Peraga 3D Getaran Mekanik Modul 5. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "getaran-05", id: `getaran-05-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan} di halaman ini.`, sesudah, keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-5.html",
  model: [
    m("sisir", persamaan(1), "Persamaan (1)", "Lima Bilah di Atas Satu Penggetar", "Lima bilah baja berujung massa kuning dengan panjang berbeda di atas meja getar", "Semua bilah menerima getaran yang sama, tetapi hanya bilah dengan r = 1 yang berayun lebar."),
    m("isolator", persamaan(3), "Persamaan (3)", "Mesin Dibaut Langsung dan Mesin Berisolator", "Dua motor yang sama di atas pondasi beton, kiri dibaut langsung dan kanan di atas pegas isolator", "Nilai awalnya sama dengan Animasi 3: r = 2,5 dan ζ = 0,08 memberi Tr = 0,205, jadi hanya sekitar 20% gaya yang lolos."),
    m("jenis", gambar(5), "Gambar 5", "Memilih Jenis Isolator", "Motor di atas empat isolator yang jenisnya dapat diganti: karet, pegas heliks, pneumatik, tali baja, dan polimer", "Bandingkan kelima isolator pada frekuensi mesin yang sama. Lendutan statis menjelaskan mengapa isolator sangat lunak biasanya berupa pegas udara."),
  ],
};
