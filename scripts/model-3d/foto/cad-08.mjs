/** Foto render Pemodelan CAD Modul 8 (lihat ekspor.mjs). Kontur memakai peta warna FEM yang sama dengan peraga. */
import { ISO35, DEPAN, KANAN, miring } from "../kamera.mjs";

const SERONG = miring(20, 20), ATASDEPAN = miring(0, 20);          // ATASDEPAN: sumbu X tetap mendatar dan sebenarnya
const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "cad-08", opsi: { jenis, ...opsi }, aksi, arah: ATASDEPAN, px: 1000, lantai: 0, tepi: 4, ...lain });
const s = { simbol: true }, badan = { ambil: "^(balok|dinding)$" }, muka = { ambil: "^balok$", tepi: 0 };
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-8",
  foto: {
    "mesh-kasar": f("mesh", "a.p.s=0;a.p.u=10", { arah: SERONG }, { jepit: [-7, 22] }),
    "mesh-halus": f("mesh", "a.p.s=0;a.p.u=10/3", { arah: SERONG }, { jepit: [-7, 22] }),
    tet4: f("elemen", "a.p.o=0;a.p.s=0.5", { arah: miring(19, 22), px: 500 }),
    tet10: f("elemen", "a.p.s=0.5", { arah: miring(19, 22), px: 500 }),
    gaya: f("beban", "", {}, { polos: true, jepit: [-7, 22] }),
    tarik: f("beban", "", {}, { polos: true, kasus: 1, jepit: [-7, 22] }),
    tekanan: f("beban", "", {}, { polos: true, kasus: 2, jepit: [-7, 22] }),
    statik: f("statik", "", {}, { jepit: [-9, 24] }),
    skala: f("skala", "", { arah: DEPAN, px: 500, tepi: 0 }),
    termal: f("termal", "", badan, { jepit: [-7, 22] }),
    getar: f("getar", "", badan, { am: 15, jepit: [-17, 32] }),
    "muka-depan": f("praktik", "a.p.i=0", { ...muka, arah: DEPAN }),
    "muka-ujung": f("praktik", "a.p.i=0", { ...muka, arah: KANAN, px: 400 }),
    "suhu-depan": f("termal", "", { ...muka, arah: DEPAN }),
    "tugas-1": f("statik", "", { arah: ISO35, px: 900 }, { ...s, varian: "polos", jepit: [-10, 28] }),
    "tugas-2": f("statik", "", { px: 900 }, { ...s, b: 20, h: 10, jepit: [-10, 20] }),
    "tugas-3": f("beban", "", { px: 900 }, { ...s, polos: true, kasus: 1, b: 20, h: 10, jepit: [-10, 20] }),
    "tugas-4": f("termal", "", { ...badan, px: 900 }, { ...s, jepit: [-7, 22] }),
    "tugas-5": f("getar", "", { ...badan, px: 900 }, { ...s, b: 20, am: 22, jepit: [-26, 38] }),
  },
};
