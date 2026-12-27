/** Foto render Pemodelan CAD Modul 7 (lihat ekspor.mjs). */
import { ISO35, ATAS, DEPAN } from "../kamera.mjs";

const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "cad-07", opsi: { jenis, ...opsi }, aksi, arah: ISO35, px: 1000, lantai: 3, tepi: 12, ...lain });
const s = { simbol: true }, datar = { lantai: 0, tepi: 1 };
// muka miring loft memantulkan lampu utama penuh: warna bahannya digelapkan khusus untuk foto
const redup = (k) => `;for(const x of Array.isArray(a.bagian)?a.bagian:Object.values(a.benda))x.g.traverse(k=>k.material&&k.material.color.multiplyScalar(${k}))`;
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-7",
  foto: {
    profil: f("profil", "", { px: 860, tepi: 8 }),
    flens: f("flens", "", { arah: ATAS, ...datar }),
    loft: f("loft", `a.p.utuh=1${redup(0.5)}`, { px: 860, tepi: 8 }),
    shell: f("shell", "", { ambil: "^(badan|muka)$", arah: DEPAN, px: 860, ...datar }),
    tirus: f("tirus", "a.p.a=37.5;a.p.h=35;a.p.al=Math.atan(18/84)*180/Math.PI", { ambil: "^badan$", arah: DEPAN, px: 460, ...datar }),
    blok: f("blok", "", { px: 900 }),
    "braket-atas": f("braket", "", { arah: ATAS, ...datar }),
    "braket-depan": f("braket", "", { arah: DEPAN, px: 900, ...datar }),
    "tugas-1": f("profil", "", { px: 760 }, s),
    "tugas-2": f("loft", `a.p.utuh=1${redup(0.4)}`, { px: 760 }, s),
    "tugas-3": f("shell", "", { px: 760 }, s),
    "tugas-4": f("flens", "", { arah: ATAS, px: 900, ...datar }, s),
    "tugas-5": f("blok", "", { px: 760 }, s),
  },
};
