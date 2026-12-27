/** Peraga 3D Sistem Kendali Cerdas Modul 3. */
import { persamaan } from "../jangkar.mjs";

export default {
  halaman: "Sistem-Kendali-Cerdas/Modul/Modul-3.html",
  model: [
    { nama: "sisken-03", id: "sisken-03-pemanas", opsi: { jenis: "pemanas" }, judul: "Model 3D Interaktif — Benda Dipanaskan sebagai Sistem Orde Satu", alt: "Blok logam dengan dua elemen pemanas dan termokopel; panah merah menunjukkan kalor yang terbuang", cadangan: "Pakai Persamaan (6).", sesudah: persamaan(6), keterangan: "Ubah q, h, dan C, lalu cocokkan K = 1/h dan τ = C/h dengan bentuk kenaikan suhunya." },
  ],
};
