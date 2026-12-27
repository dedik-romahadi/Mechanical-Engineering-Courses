/** Peraga 3D Getaran Mekanik Modul 1. */
import { persamaan } from "../jangkar.mjs";

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "getaran-01", id: `getaran-01-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Persamaan (${n}) dan animasi di halaman ini.`, sesudah: persamaan(n), keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-1.html",
  model: [
    m("shm", 2, "Massa-Pegas yang Menggambar Getarannya Sendiri", "Massa kuning di atas dua rel, ditahan pegas ulir, dengan pena yang menggambar kurva harmonik pada kertas rekam", "Nilai awal m = 5 kg dan k = 2000 N/m memberi ωₙ = 20 rad/s dan T = 0,314 s, sama dengan Animasi 1. Lebar kertas rekam mewakili waktu 1 s, jadi banyaknya gelombang di kertas sama dengan fₙ."),
    m("sdof", 4, "Tiga Gaya pada Sistem Massa-Pegas-Peredam", "Massa baja di atas pegas ulir dan peredam terbuka, dengan panah tiga gaya dan layar rekam simpangan", "Setiap suku Persamaan (4) tampil sebagai panah. Saat massa berada di puncak, gaya redaman nol; saat melewati titik setimbang, gaya pegas nol."),
  ],
};
