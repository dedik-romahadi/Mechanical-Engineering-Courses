/** Peraga 3D Teknik Tenaga Listrik Modul 8. */
import { gambar } from "../jangkar.mjs";

const m = (jenis, n, judul, alt, keterangan) => ({ nama: "ttl-08", id: `ttl-08-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah: gambar(n), keterangan });
export default {
  halaman: "Teknik-Tenaga-Listrik/Modul/Modul-8.html",
  model: [
    m("menara", 1, "Menara SUTT dan SUTET", "Menara kisi dua sirkit dengan rentengan isolator, konduktor kuning, dan kawat tanah di puncaknya", "Pilih tingkat tegangan, lalu bandingkan menara, rentengan, jumlah konduktor per fasa, dan ruginya."),
    m("kabel", 1, "Kabel Tanah XLPE 150 kV", "Kabel tanah satu inti yang dikupas: selubung, layar tembaga, isolasi XLPE putih, dan konduktor tembaga", "Ubah penampang tembaga dari 630 sampai 2.000 mm² dan bandingkan ruginya dengan ACSR 240."),
    m("konduktor", 3, "Konduktor ACSR 240/40", "Konduktor ACSR yang dikupas: dua lapis kawat aluminium dan inti baja tujuh kawat", "Ubah suhu dan arus. Pada 75 °C dan 600 A, resistansi serta dayanya sama dengan Gambar 3."),
    m("isolator", 4, "Rentengan Isolator Piring", "Rentengan lima isolator piring yang menggantung dari lengan menara dan memegang konduktor kuning", "Ubah n dan k, lalu amati piring mana yang paling terbebani menurut Persamaan (3)."),
    m("andongan", 5, "Andongan dan Jarak Bebas", "Konduktor kuning melendut di antara dua menara kisi dengan ukuran andongan dan jarak bebas", "Ubah gawang, gaya tarik, dan tinggi titik gantung. Tombol suhu memuat kedua keadaan pada Gambar 5."),
    m("berkas", 6, "Konduktor Berkas dan Korona", "Berkas dua sub-konduktor dengan pemisah dan lingkaran putus-putus jari-jari efektif", "Ubah jumlah sub-konduktor dan tegangan, lalu bandingkan tegangan kritisnya dengan Gambar 6."),
  ],
};
