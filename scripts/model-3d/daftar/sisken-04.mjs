/** Peraga 3D Sistem Kendali Cerdas Modul 4. */
import { persamaan } from "../jangkar.mjs";

export default {
  halaman: "Sistem-Kendali-Cerdas/Modul/Modul-4.html",
  model: [
    { nama: "sisken-04", id: "sisken-04-servo", opsi: { jenis: "servo" }, judul: "Model 3D Interaktif — Meja Servo Tanpa dan dengan Umpan Balik", alt: "Dua meja servo berulir bola dengan perintah posisi yang sama; meja kuning memakai encoder", cadangan: "Pakai Persamaan (5).", sesudah: persamaan(5), keterangan: "Geser gain plant dan gain loop, lalu bandingkan pergeseran meja tanpa sensor dengan meja ber-encoder." },
  ],
};
