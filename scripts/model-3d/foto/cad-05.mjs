/** Foto render Pemodelan CAD Modul 5 (lihat ekspor.mjs). */
import { ISO35, ATAS, DEPAN } from "../kamera.mjs";

const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "cad-05", opsi: { jenis, ...opsi }, aksi, arah: ISO35, px: 1000, lantai: 3, tepi: 12, ...lain });
const s = { simbol: true };
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-5",
  foto: {
    pad: f("pad"),
    bus: f("bus", "a.p.s=270", { tepi: 10 }),
    siku: f("pipa", "", { tepi: 10 }),
    fillet: f("rusuk", "", { ambil: "^badan$", arah: ATAS, lantai: 0, px: 700, tepi: 1 }),
    chamfer: f("rusuk", "a.p.miring=1", { ambil: "^badan$", arah: ATAS, lantai: 0, px: 700, tepi: 1 }),
    poros: f("poros", "a.p.s=270", { tepi: 10 }),
    "braket-profil": f("braket", "", { arah: DEPAN, lantai: 0, tepi: 1 }),
    braket: f("braket", "", { arah: [0.7233, -0.5064, 0.4695], tepi: 10 }),
    "tugas-1": f("pad", "", { px: 760 }, { ...s, varian: "polos" }),
    "tugas-2": f("bus", "", { px: 760, tepi: 8 }, s),
    "tugas-3": f("pipa", "", { px: 760, tepi: 10 }, s),
    "tugas-4": f("rusuk", "", { px: 760 }, s),
    "tugas-5": f("poros", "", { px: 760, tepi: 9 }, s),
  },
};
