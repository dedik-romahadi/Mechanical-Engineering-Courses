/** Foto render Pemodelan CAD Modul 10 (lihat ekspor.mjs). */
import { ISO35, ATAS, DEPAN, KANAN } from "../kamera.mjs";

const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "cad-10", opsi: { jenis, ...opsi }, aksi, arah: ISO35, px: 1000, lantai: 3, tepi: 12, ...lain });
const s = { simbol: true }, datar = { lantai: 0, tepi: 1 };
// muka yang menghadap kamera depan memantulkan lampu utama penuh: warna bahannya digelapkan khusus untuk foto
const redup = (k) => `;for(const x of Array.isArray(a.bagian)?a.bagian:Object.values(a.benda))x.g.traverse(k=>k.material&&k.material.color.multiplyScalar(${k}))`;
export default {
  keluaran: "Pemodelan-Computer-Aided-Design/Gambar/Modul-10",
  foto: {
    bahu: f("bahu", redup(0.5), { ambil: "^badan$", arah: DEPAN, ...datar }),
    rusuk: f("rusuk", "", { px: 900 }),
    lubang: f("lubang", "", { ambil: "^pelat$", arah: ATAS, ...datar }),
    profil: f("profil", redup(0.5), { ambil: "^badan$", arah: DEPAN, px: 460, ...datar }),
    kotak: f("profil", redup(0.62), { ambil: "^kotak$", arah: DEPAN, px: 460, ...datar }),
    "braket-depan": f("braket", redup(0.5), { ambil: "^kaki$", arah: DEPAN, px: 760, ...datar }),
    "braket-iso": f("braket", "a.p.hr=30;a.p.d=25", { px: 860, tepi: 8 }),
    "tugas-1": f("kantilever", `a.p.h=30${redup(0.5)}`, { ambil: "^balok$", arah: DEPAN, px: 900, ...datar }, s),
    "tugas-1-b": f("kantilever", "", { ambil: "^muka$", arah: KANAN, px: 260, ...datar }, s),
    "tugas-2": f("rusuk", "", { px: 800 }, s),
    "tugas-3": f("lubang", "", { ambil: "^(pelat|induk)$", arah: ATAS, px: 900, ...datar }, s),
    "tugas-4-baja": f("material", `a.p.h=24${redup(0.5)}`, { ambil: "^st$", arah: DEPAN, px: 900, ...datar }, s),
    "tugas-4-al": f("material", `a.p.h=36/Math.cbrt(3)${redup(0.62)}`, { ambil: "^al$", arah: DEPAN, px: 900, ...datar }, s),
    "tugas-5": f("profil", redup(0.5), { ambil: "^badan$", arah: DEPAN, px: 560, ...datar }, s),
  },
};
