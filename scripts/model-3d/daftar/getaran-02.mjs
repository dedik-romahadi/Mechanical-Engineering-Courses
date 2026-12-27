/** Peraga 3D Getaran Mekanik Modul 2. */
import { persamaan } from "../jangkar.mjs";

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "getaran-02", id: `getaran-02-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Persamaan (${n}) dan animasi di halaman ini.`, sesudah: persamaan(n), keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-2.html",
  model: [
    m("energi", 2, "Ke Mana Energinya Pergi", "Sistem massa-pegas-peredam di samping tiga tabung penakar energi kinetik, potensial, dan terbuang", "Isi ketiga tabung dihitung dari Persamaan (1): massa menyimpan energi kinetik, pegas menyimpan energi potensial, dan peredam membuangnya. Jumlahnya selalu sama dengan energi awal ½kA²."),
    m("dof", 4, "Satu, Dua, dan Tiga Derajat Kebebasan", "Rangka bertingkat dengan pelat massa kuning dan baja yang ditopang kolom lentur di atas dasar berbaut", "Tambahkan massa satu per satu. Jumlah koordinat yang diperlukan selalu sama dengan jumlah frekuensi pribadi, sesuai hierarki pada Persamaan (4)."),
  ],
};
