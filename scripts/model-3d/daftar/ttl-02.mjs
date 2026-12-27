/** Peraga 3D Teknik Tenaga Listrik Modul 2. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, sesudah, cadangan, judul, alt, keterangan) => ({ nama: "ttl-02", id: `ttl-02-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan, sesudah, keterangan });
export default {
  halaman: "Teknik-Tenaga-Listrik/Modul/Modul-2.html",
  model: [
    m("rantai", gambar(1), "Pakai Gambar 1.", "Rantai Komponen Sistem Tenaga", "Generator, trafo penaik, PMT, rel, menara, trafo penurun, kubikel 20 kV, tiang, trafo distribusi, dan rumah yang tersambung penghantar", "Pilih tingkat tegangan dan ubah daya semu, lalu bandingkan arus nominalnya menurut Persamaan (1)."),
    m("generator", gambar(2), "Pakai Gambar 2.", "Generator Sinkron", "Stator bersirip dengan belitan tiga fasa dan rotor empat kutub berkumparan medan", "Ubah jumlah kutub dan putaran sampai frekuensinya 50 Hz, lalu putar rotornya."),
    m("trafo", persamaan(3), "Pakai Animasi 1.", "Belitan dan Inti Transformator", "Inti berlaminasi dengan belitan primer tembaga dan belitan sekunder kuning", "Ubah jumlah lilitan dan beban, lalu bandingkan tegangan dan arus kedua sisi."),
    m("konduktor", gambar(4), "Pakai Gambar 4.", "Empat Ukuran Konduktor ACSR", "Empat konduktor ACSR berjajar dari 70 sampai 400 mm² dengan inti baja terlihat", "Pilih ukuran, panjang, dan arus, lalu periksa resistansi, rugi, dan batas arusnya."),
    m("bay", gambar(5), "Pakai Gambar 5.", "Bay Gardu Induk 150 kV", "Bay gardu induk tiga fasa: rel, pemisah, pemutus tenaga, trafo arus, arester, dan portal saluran", "Ikuti urutan membuka PMT lalu PMS, dan ubah daya hubung singkat untuk memilih rating PMT."),
  ],
};
