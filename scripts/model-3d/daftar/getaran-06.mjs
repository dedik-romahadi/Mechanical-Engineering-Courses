/** Peraga 3D Getaran Mekanik Modul 6. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "getaran-06", id: `getaran-06-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai ${cadangan} di halaman ini.`, sesudah, keterangan });
export default {
  halaman: "Getaran-Mekanik/Modul/Modul-6.html",
  model: [
    m("basis", persamaan(2), "Persamaan (2)", "Pondasi yang Bergerak", "Massa di atas pegas dan peredam yang dasarnya digerakkan penggetar, dengan layar rekam dua kurva", "Persamaan (2) sama bentuknya dengan transmisibilitas gaya. Batas antara diperbesar dan terisolasi selalu di r = √2, berapa pun ζ."),
    m("rotor", persamaan(4), "Persamaan (4)", "Rotor Takseimbang di Atas Pegas", "Rotor bercakram dengan massa kuning di luar sumbu, ditopang dua bantalan di atas rangka berpegas", "Massa kecil m₀ yang berjarak e dari sumbu cukup untuk menggetarkan mesin 50 kg. Panah kuning adalah gaya sentrifugal yang ikut berputar."),
    m("balancing", gambar(5), "Gambar 5", "Penyeimbangan Satu Bidang dan Dua Bidang", "Rotor dua cakram pada dua bantalan dengan beban takseimbang kuning dan beban koreksi putih", "Rotor panjang memerlukan dua bidang koreksi karena selain gaya juga ada kopel. Bandingkan gaya bantalan pada ketiga pilihan."),
  ],
};
