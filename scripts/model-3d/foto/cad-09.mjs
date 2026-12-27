/** Foto render Pemodelan CAD Modul 9 (lihat ekspor.mjs). Kontur memakai peta warna FEM yang sama dengan peraga. */
import { ATAS, DEPAN, miring } from "../kamera.mjs";

const ATASDEPAN = miring(0, 20);                                  // sumbu X tetap mendatar dan sebenarnya
const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "cad-09", opsi: { jenis, ...opsi }, aksi, arah: ATASDEPAN, px: 1000, lantai: 0, tepi: 4, ...lain });
const s = { simbol: true }, atas = { arah: ATAS, ambil: "^balok$", tepi: 0 };
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-9",
  foto: {
    kontur: f("kantilever", "", {}, { lurus: true, jepit: [-9, 29] }),
    kantilever: f("kantilever", "a.p.F=1200", {}, { jepit: [-9, 29] }),
    tumpuan: f("tumpuan", "a.p.F=5000", { px: 1200 }),
    "mesh-8": f("konvergensi", "a.p.i=0", { ...atas, px: 500 }, { L: 60 }),
    "mesh-4": f("konvergensi", "a.p.i=1", { ...atas, px: 500 }, { L: 60 }),
    "mesh-2": f("konvergensi", "a.p.i=2", { ...atas, px: 500 }, { L: 60 }),
    pelat: f("pelat", "", atas),
    "pelat-atas": f("praktik", "a.p.i=1", atas),
    "pelat-depan": f("praktik", "a.p.i=1", { ...atas, arah: DEPAN }),
    "tugas-1": f("kantilever", "", { px: 900 }, { ...s, lurus: true, jepit: [-9, 29] }),
    "tugas-3": f("tumpuan", "a.p.F=5000", { px: 1100 }, s),
    "tugas-4": f("pelat", "", { ...atas, px: 900 }, s),
    "tugas-5": f("kolom", "", { arah: miring(25, 12), px: 500 }, s),
  },
};
