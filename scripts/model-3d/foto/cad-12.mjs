/** Foto render Pemodelan CAD Modul 12 (lihat ekspor.mjs). */
import { ATAS, DEPAN, ISO35, miring } from "../kamera.mjs";

const f = (jenis, opsi = {}, lain = {}, aksi = "") => ({ model: "cad-12", opsi: { jenis, ...opsi }, aksi, arah: ATAS, px: 800, lantai: 0, tepi: 0, ...lain });
const profil = (nama, lain = {}, opsi = {}) => f("profil", { nama, ...opsi }, { px: 500, ...lain }), iso = { arah: ISO35, lantai: 3, tepi: 6 }, putar = { ambil: "^(lengan|dinding)$" };
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-12",
  foto: {
    tabrak: f("tabrak", { a1: 112, a2: 96, b: 76, d: 13 }),
    irisan: profil("irisan", { arah: miring(35, 30), lantai: 3, tepi: 6 }, { d: 14, b: 66, h: 44 }),
    tajam: profil("tajam"), fillet: profil("fillet"), tipis: profil("tipis"), tebal: profil("tebal"), tepi: profil("tepi", { px: 700 }),
    dinding: profil("dinding"), tirus: profil("tirus"), undercut: profil("undercut"), lubang: profil("lubang", { px: 700 }),
    lengan: f("lengan", { q: -9.7275, td: 91, lw: 12 }, putar),
    "tabrak-depan": f("tabrak", {}, { arah: DEPAN }),
    poros: profil("poros"),
    rumah: f("rumah", {}, iso),
    slot: f("slot", {}, { ambil: "^pelat$" }),
    "lengan-7": f("lengan", { q: 9.7275, td: 31 }, putar),
    "tugas-1": f("tabrak", { a1: 110, a2: 90, b: 70, h: 50, d: 16 }, iso),
    "tugas-2": profil("fit", { ...iso, px: 800 }),
    "tugas-3": f("rumah", { dim: [130, 85, 60], w: 12, dalam: 40 }, iso),
    "tugas-4": f("slot", { dim: [250, 112], L: 118, s: 30 }, { ambil: "^pelat$" }),
    "tugas-5": f("lengan", { q: -7.4069, R: 100, w: 26, W: 140, td: 100, lw: 14 }, putar),
  },
};
