/** Foto render Pemodelan CAD Modul 6 (lihat ekspor.mjs). */
import { ISO35, ATAS, DEPAN, KANAN, miring } from "../kamera.mjs";

const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "cad-06", opsi: { jenis, ...opsi }, aksi, arah: ISO35, px: 1000, lantai: 3, tepi: 12, ...lain });
const s = { simbol: true }, datar = { lantai: 0, tepi: 1 };
const pandangan = (arah) => f("proyeksi", "", { ambil: "^badan$", arah, px: 460, ...datar }, s);
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-6",
  foto: {
    balok: f("pandangan", "", { ambil: "^badan$", px: 900 }),
    "takik-depan": pandangan(DEPAN),
    "takik-atas": pandangan(ATAS),
    "takik-kanan": pandangan(KANAN),
    isometrik: f("diagonal", "a.p.padat=1", { arah: miring(45, 35.264), px: 900 }),
    "potong-atas": f("potong", "a.p.y=0", { ambil: "^belakang$", arah: ATAS, px: 800, ...datar }),
    "potong-aa": f("potong", "", { ambil: "^belakang$", arah: DEPAN, px: 760, ...datar }),
    "kotak-putar": f("kotak", "", { arah: ATAS, px: 900, ...datar }),
    tingkat: f("tingkat", "a.p.potong=0", { arah: [1, -1, 1.0001], px: 700, tepi: 10 }),
    "tugas-1": f("proyeksi", "", { px: 760 }, s),
    "tugas-2": f("diagonal", "a.p.padat=1", { px: 760 }, s),
    "tugas-3": f("kotak", "", { arah: ATAS, px: 760, ...datar }, s),
    "tugas-4": f("potong", "", { ambil: "^(belakang|muka)$", px: 760 }, s),
    "tugas-5": f("baji", "", { px: 760 }, s),
  },
};
