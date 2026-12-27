/** Foto render Pemodelan CAD Modul 3 (lihat ekspor.mjs). Tampilan atas tanpa lantai: garis ukur 2D digambar di atasnya. */
import { ATAS } from "../kamera.mjs";

const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "cad-03", opsi: { jenis, ...opsi }, aksi, arah: ATAS, px: 640, lantai: 0, tepi: 1, ambil: "^asal$", ...lain });
const s = { simbol: true };
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-3",
  foto: {
    "heks-0": f("skala", "", {}, { arah: 0 }),
    "heks-30": f("skala", "", {}, { arah: 90 }),
    persegi: f("pindah"),
    "persegi-kecil": f("pindah", "a.p.a=80;a.p.b=30", { px: 480 }),
    segitiga: f("segitiga", "", { ambil: "^badan$", px: 720 }),
    "tugas-1": f("pindah", "a.p.a=130;a.p.b=70", {}, s),
    "tugas-4": f("segitiga", "", { ambil: "^badan$", px: 720 }, s),
    "tugas-5": f("kotak", "", { ambil: "^badan$", px: 720 }, s),
  },
};
