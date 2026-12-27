/** Foto render Teknik Tenaga Listrik Modul 2 (lihat ekspor.mjs). */
import { DEPAN } from "../kamera.mjs";

const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "ttl-02", opsi: { jenis, ...opsi }, aksi, arah: DEPAN, px: 1000, lantai: 0, tepi: 1, ...lain });
const r = (ambil, arah = [0.55, -1, 0.4]) => f("rantai", "", { ambil: `^(${ambil})$`, arah, px: 600 });
export default {
  keluaran: "Teknik-Tenaga-Listrik/Gambar/Modul-2",
  foto: {
    generator: r("gen", [-0.5, -1, 0.35]), penaik: r("t1", [-0.7, -1, 0.35]), pmt: r("pmt", [0.9, -1, 0.3]), rel: r("rel", [0.8, -1, 0.25]), saluran: r("menara", [0.2, -1, 0.12]),
    beban: r("beban", [0.4, -1, 0.35]), distribusi: r("td", [0.4, -1, 0.35]), penyulang: r("jtm", [0.35, -1, 0.2]), kubikel: r("kub", [0.5, -1, 0.3]), penurun: r("t2", [0.6, -1, 0.35]),
    muka: f("generator", "a.p.a=0", { px: 1000 }, { polos: 1 }),
  },
};
