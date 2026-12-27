/** Foto render Teknik Tenaga Listrik Modul 8 (lihat ekspor.mjs). */
import { DEPAN, KANAN } from "../kamera.mjs";

const f = (jenis, aksi = "", lain = {}, opsi = {}) => ({ model: "ttl-08", opsi: { jenis, ...opsi }, aksi, arah: DEPAN, px: 1000, lantai: 0, tepi: 1, ...lain });
const SERONG = [0.8, -1, 0.5], MIRING = [0.3, -1, 0.12];
export default {
  keluaran: "Teknik-Tenaga-Listrik/Gambar/Modul-8",
  foto: {
    sutt: f("menara", "a.p.k=1;a.p.t=5", { arah: MIRING, px: 900 }),
    sutet: f("menara", "a.p.k=3;a.p.t=7", { arah: MIRING, px: 1100 }),
    sktt: f("kabel", "", { arah: [0.75, -1, 0.4], px: 900 }),
    acsr: f("konduktor", "", { arah: SERONG, px: 900 }),
    penampang: f("konduktor", "", { arah: KANAN, px: 700 }, { irisan: 1 }),
    berkas: f("berkas", "a.p.n=4;a.p.s=45;a.p.V=150", { arah: [0.45, -1, 0.35], px: 800 }),
    rentengan: f("isolator", "", { arah: [0.15, -1, 0.1], px: 900 }, { polos: 1 }),
    menara: f("andongan", "", { arah: [0.12, -1, 0.02], px: 900, ambil: "^menara$" }, { satu: 1 }),
  },
};
