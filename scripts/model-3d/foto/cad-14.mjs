/** Foto render Pemodelan CAD Modul 14 (lihat ekspor.mjs). */
import { ISO35, DEPAN, KANAN } from "../kamera.mjs";

const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "cad-14", opsi: { jenis, ...opsi }, aksi, arah: ISO35, px: 1000, lantai: 3, tepi: 12, ...lain });
const s = { simbol: true }, datar = { lantai: 0, tepi: 1 }, depan = { ...datar, arah: DEPAN, ambil: "^badan$" }, ujung = { ...datar, arah: KANAN, px: 700 };
const LENGAN = [0.55, -1, 0.42];                                  // dari kanan depan, supaya tiang tidak menutupi lengan
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-14",
  foto: {
    kaleng: f("kaleng", "", { px: 760 }, s),
    baja: f("dua", "a.p.k=0", { ...ujung, ambil: "^baja$" }),
    aluminium: f("dua", "a.p.k=0", { ...ujung, ambil: "^al$" }),
    lengan: f("lengan", "a.p.k=0;a.p.h=55.85", { ...depan, px: 1200 }),
    penampang: f("lengan", "a.p.k=0;a.p.h=55.85", { ...ujung, ambil: "^badan$" }),
    "profil-i": f("lengan", "a.p.k=0;a.p.desain=1", { ...ujung, ambil: "^badan$" }),
    "tugas-1": f("kaleng", "", { px: 760, arah: [0.25, -1, 0.42] }, s),
    "tugas-2": f("lengan", "", { arah: LENGAN }, { ...s, bahan: "al", h: 90 }),
    "tugas-3": f("poros", "", { px: 760, arah: [0.2, -1, 0.75] }, s),
    "tugas-4": f("pelat", "", { arah: LENGAN }, s),
    "tugas-5": f("dua", "", { arah: [0.75, -1, 0.62] }, s),
  },
};
