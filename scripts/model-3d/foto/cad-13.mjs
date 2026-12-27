/** Foto render Pemodelan CAD Modul 13 (lihat ekspor.mjs). */
import { ISO35, DEPAN } from "../kamera.mjs";

const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "cad-13", opsi: { jenis, ...opsi }, aksi, arah: ISO35, px: 1000, lantai: 3, tepi: 12, ...lain });
const s = { simbol: true }, depan = { arah: DEPAN, lantai: 0, tepi: 1 };
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-13",
  foto: {
    balok: f("balok", "", { ...depan, ambil: "^b[0-4]$", px: 1200 }),
    billet: f("billet", "a.p.p=0", { ...depan }),
    baut: f("rakit", "a.p.e=55", { tepi: 10 }),
    lem: f("rakit", "a.p.cara=1;a.p.e=0", { tepi: 10 }),
    pejal: f("cangkang", "a.p.bentuk=0", { ...depan }),
    cangkang: f("cangkang", "a.p.bentuk=2", { ...depan }),
    housing: f("cangkang", "", { tepi: 14 }),
    "tugas-1": f("pelat", "", { px: 760 }, s),
    "tugas-2": f("tabung", "", { px: 760 }, s),
    "tugas-3": f("billet", "", { ...depan, px: 760 }, s),
    "tugas-4": f("cangkang", "", { ...depan, px: 760 }, s),
    "tugas-5": f("jejak", "", { px: 760 }, s),
  },
};
