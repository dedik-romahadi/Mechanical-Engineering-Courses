/** Peraga 3D Optimalisasi dan Automasi Modul 7. */
/** Sesudah blok gambar statis ke-n, di luar penandanya supaya tidak hilang bila gambar itu dibuat ulang. */
const gambar = (n) => [`<!-- ILUSTRASI-STATIS:${n}:START -->`, `<!-- ILUSTRASI-STATIS:${n}:END -->\n`];

const m = (jenis, cadangan, sesudah, judul, alt, keterangan) => ({ nama: "opt-07", id: `opt-07-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan, sesudah, keterangan });
export default {
  halaman: "Optimalisasi-dan-Automasi/Modul/Modul-7.html",
  model: [
    m("bearing", "Pakai Gambar 4.", gambar(4), "Frekuensi Khas Bearing 6205", "Bearing 6205 dengan cincin terbelah, sembilan bola, sangkar kuningan, dan cacat merah pada cincin luar", "Pilih letak cacat, lalu putar porosnya: hitung benturan tiap putaran dan cocokkan dengan BPFO, BPFI, BSF, dan FTF pada Persamaan (4)."),
    m("gigi", "Pakai kartu Gear Mesh Frequency di atas.", ["<h3>Gear Mesh Frequency &amp; Sideband</h3>", "\n  </div>\n"], "Frekuensi Kait Roda Gigi", "Pinion kuning dengan satu gigi cacat berwarna merah berkait dengan roda gigi 40 gigi", "Ubah jumlah gigi dan putaran: GMF mengikuti jumlah gigi, sedangkan pita sampingnya mengikuti putaran poros."),
  ],
};
