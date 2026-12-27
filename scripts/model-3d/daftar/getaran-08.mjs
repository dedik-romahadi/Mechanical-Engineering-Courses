/** Peraga 3D Getaran Mekanik Modul 8. */
import { persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "getaran-08", id: `getaran-08-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan} di halaman ini.`, sesudah, keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-8.html",
  model: [
    m("seperempat", persamaan(5), "Persamaan (5)", "Model Seperempat Kendaraan", "Roda dengan ban karet, garpu, pegas suspensi, dan bodi kuning di atas permukaan jalan", "Dua massa dan dua pegas ini menghasilkan matriks 2 × 2 seperti pada Persamaan (5), dengan m₁ = 250 kg, m₂ = 40 kg, k₁ = 16.000 N/m, dan k₂ = 160.000 N/m."),
    m("awal", persamaan(6), "Persamaan (6)", "Syarat Awal Menentukan Campuran Mode", "Dua kereta di atas rel yang dihubungkan tiga pegas, dengan papan rekam dua kurva", "x₁ dan x₂ saling memengaruhi karena matriks kekakuannya punya unsur di luar diagonal. Jumlah dan selisihnya, η₁ dan η₂, tidak."),
  ],
};
