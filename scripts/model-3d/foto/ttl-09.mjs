/** Foto render Teknik Tenaga Listrik Modul 9 (lihat ekspor.mjs). */
import { DEPAN } from "../kamera.mjs";

const f = (opsi, lain) => ({ model: "ttl-09", opsi, aksi: "", lantai: 0, tepi: 1, px: 1000, ...lain });
export default {
  keluaran: "Teknik-Tenaga-Listrik/Gambar/Modul-9",
  foto: { mendatar: f({ jenis: "susunan", H: 4.5 }, { arah: DEPAN }), tunggal: f({ jenis: "berkas", n: 1, polos: 1 }, { arah: [0.42, -1, 0.36], px: 700 }), berkas: f({ jenis: "berkas", n: 2, polos: 1 }, { arah: [0.42, -1, 0.36] }) },
};
