/** Foto render Pemodelan CAD Modul 1 (lihat ekspor.mjs). Tampilan atas tanpa lantai: garis ukur 2D digambar di atasnya. */
import { ATAS } from "../kamera.mjs";

const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "cad-01", opsi: { jenis, ...opsi }, aksi, arah: ATAS, px: 1000, lantai: 0, tepi: 1, ...lain });
const s = { simbol: true };
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-1",
  foto: {
    bidang: f("bidang", "", { ambil: "^pelat$", arah: [1, 1, 1], px: 700 }),
    "profil-l": f("berat", "", { ambil: "^(bawah|tegak)$", px: 800 }),
    pelat: f("pelat"),
    "tugas-1": f("pelat", "", { px: 760 }, { ...s, varian: "polos" }),
    "tugas-2": f("busur", "", { px: 700 }, s),
    "tugas-3": f("segi", "", { px: 700 }, s),
    "tugas-4": f("pelat", "a.p.b=55;a.p.d=15", { px: 760 }, s),
    "tugas-5": f("berat", "a.p.H=70", { ambil: "^bawah$", px: 700 }, s),
  },
};
