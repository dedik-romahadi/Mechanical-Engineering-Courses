/** Peraga 3D Teknik Tenaga Listrik Modul 12. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "ttl-12", id: `ttl-12-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan, sesudah, keterangan });
export default {
  halaman: "Teknik-Tenaga-Listrik/Modul/Modul-12.html",
  model: [
    // dua model pada jangkar yang sama: yang ditulis belakangan tampil lebih dulu di halaman
    m("hampa", gambar(3), "Pakai Gambar 3.", "Ruang Hampa PMT dan Recloser", "Ruang hampa terpotong dengan dua kontak tembaga, busur, perisai, dan bellow", "Geser waktu dan perhatikan kapan busur padam."),
    m("penyulang", gambar(3), "Pakai Gambar 3.", "Urutan Kerja Proteksi Penyulang", "Penyulang 20 kV dengan kubikel PMT, LBS, recloser, sectionalizer, fuse cut-out bertrafo, dan arester pada tiangnya", "Pilih jenis gangguan, lalu geser urutannya untuk melihat alat mana yang bekerja dan seksi mana yang padam."),
    m("fco", persamaan(3), "Pakai Persamaan (3).", "Fuse Cut-Out dan Pemilihan Link", "Fuse cut-out dengan tabung lebur terpotong dan link fuse di dalamnya", "Ubah daya trafo dan link sampai rasionya 2–3 kali arus nominal, lalu lihat tabungnya jatuh saat link lebur."),
  ],
};
