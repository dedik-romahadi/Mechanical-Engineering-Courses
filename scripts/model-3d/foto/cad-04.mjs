/** Foto render Pemodelan CAD Modul 4 (lihat ekspor.mjs). Tampilan atas tanpa lantai: garis ukur 2D digambar di atasnya. */
import { ATAS } from "../kamera.mjs";

const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "cad-04", opsi: { jenis, ...opsi }, aksi, arah: ATAS, px: 720, lantai: 0, tepi: 1, ambil: "^badan$", ...lain });
const s = { simbol: true };
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-4",
  foto: {
    pelat: f("pelat", "", { px: 900 }),
    "pelat-label": f("pelat", "a.p.b=50;a.p.d=0", { px: 480 }),
    profil: f("poros", "a.p.s=0", { ambil: "^profil$", px: 800 }, { polos: 1 }),
    ruas: f("toleransi", "a.p.w=0", { ambil: "^chain$", px: 640 }),
    sektor: f("sektor", "", { px: 480 }),
    slot: f("slot", "a.p.L=60;a.p.d=16", { ambil: "^pasak$", px: 640 }, s),
    "tugas-1": f("poros", "a.p.l1=70;a.p.l2=90;a.p.l3=60;a.p.h1=40;a.p.h2=62;a.p.h3=48;a.p.s=0", { ambil: "^profil$" }, { polos: 1, ...s }),
    "tugas-2": f("sektor", "a.p.r=150;a.p.th=55", { px: 560 }, s),
    "tugas-3": f("baseline", "", {}, s),
    "tugas-4": f("slot", "a.p.L=200;a.p.d=60", { ambil: "^pasak$" }, s),
    "tugas-5": f("pelat", "a.p.a=210;a.p.b=120;a.p.c=40;a.p.d=34", {}, s),
  },
};
