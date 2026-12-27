/** Peraga 3D Getaran Mekanik Modul 3. */
import { persamaan } from "../jangkar.mjs";

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "getaran-03", id: `getaran-03-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Persamaan (${n}) dan animasi di halaman ini.`, sesudah: persamaan(n), keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-3.html",
  model: [
    m("viskos", 1, "Isi Sebuah Peredam Viskos", "Tabung peredam terbuka berisi minyak dengan torak kuning berlubang delapan", "Inilah asal suku cẋ pada Persamaan (1). Gaya redaman bergantung pada kecepatan, bukan pada letak torak."),
    m("regim", 3, "Empat Regim Redaman Dilepas Bersama", "Empat massa tergantung pada satu rangka dengan pegas sama dan peredam berbeda", "Keempat sistem memiliki m dan k yang sama (ωₙ = 4 rad/s, seperti Animasi 2). Hanya ζ yang membedakan geraknya."),
    m("dekremen", 4, "Mengukur ζ dari Dua Puncak", "Sistem massa-pegas-peredam dengan layar rekam yang menandai dua puncak getaran berurutan", "Sistemnya sama dengan Animasi 4 (m = 5 kg, k = 2000 N/m). Nilai ζ yang dihitung dari dua puncak harus kembali ke nilai yang Anda pilih pada penggeser."),
  ],
};
