/** Foto render Pemodelan CAD Modul 2 (lihat ekspor.mjs). Tampilan atas tanpa lantai: garis ukur 2D digambar di atasnya. */
import { ATAS } from "../kamera.mjs";

const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "cad-02", opsi: { jenis, ...opsi }, aksi, arah: ATAS, px: 800, lantai: 0, tepi: 1, ambil: "^badan$", ...lain });
const s = { simbol: true };
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-2",
  foto: {
    asal: f("offset", "", { ambil: "^asal$", px: 700 }),
    orto: f("orto", "", {}, { baris: 2 }),
    polar: f("polar", "", { px: 640 }, { varian: "pola" }),
    flens: f("polar"),
    "tugas-1": f("offset", "", { ambil: "^asal$", px: 700 }, s),
    "tugas-4": f("orto", "a.p.b=60.8;a.p.d=14.08", {}, s),
    "tugas-5": f("sudut", "a.p.s=44.545", { px: 760 }, s),
  },
};
