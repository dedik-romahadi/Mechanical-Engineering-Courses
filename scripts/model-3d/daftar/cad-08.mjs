/** Peraga 3D Pemodelan CAD Modul 8. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, n, judul, alt, keterangan, sesudah = gambar(n)) => ({ nama: "cad-08", id: `cad-08-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah, keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-8.html",
  model: [
    m("elemen", 3, "Elemen Tet4 dan Tet10", "Satu elemen tetrahedron tiga dimensi yang dilenturkan dengan simpul kuning di sudutnya", "Ganti orde elemen lalu tambah lentur. Rusuk tet4 tetap lurus, sedangkan rusuk tet10 melengkung lewat simpul tengahnya."),
    m("mesh", 3, "Mesh Kasar dan Halus", "Kantilever baja tiga dimensi dengan mesh tetrahedron dan garis lendutan menurut rumus", "Bandingkan δ hasil CalculiX dari praktik Bagian 09 dengan garis kuning Persamaan (3). Orde elemen lebih berpengaruh daripada ukurannya."),
    m("beban", 4, "Force dan Pressure", "Balok yang dijepit di satu ujung dengan panah beban dan kontur tegangan", "Balok dan jepitannya sama, hanya bebannya yang diganti. Perhatikan letak tegangan terbesar pada tiap jenis beban."),
    m("statik", 5, "Kantilever yang Melendut", "Kantilever tiga dimensi yang melendut dengan kontur tegangan dari biru sampai merah", "Defleksi dan tegangan dihitung dengan rumus di Gambar 5. Pada F = 500 N, L = 180 mm, dan h = 15 mm nilainya sama dengan contoh modul."),
    m("termal", 6, "Hantaran Kalor Tunak", "Batang baja tiga dimensi dengan warna suhu dari merah di muka panas ke biru di muka dingin", "Suhu turun lurus sepanjang batang. Laju kalor q dihitung dengan Persamaan (5).", persamaan(5)),
    m("getar", 6, "Mode Getar Kantilever", "Kantilever tiga dimensi pada bentuk mode lentur dengan warna simpangan", "Pilih mode, lalu ubah L dan h. Frekuensinya dihitung dengan Persamaan (6).", persamaan(6)),
    m("praktik", 7, "Kantilever Bertahap", "Kantilever tiga dimensi pada enam tahap praktik dari geometri sampai frekuensi", "Ikuti urutan langkah praktik dan cocokkan angkanya dengan hasil Anda di FreeCAD."),
  ],
  tugas: [["cad-08", { jenis: "statik", varian: "polos" }], ["cad-08", { jenis: "statik", b: 20, h: 10 }], ["cad-08", { jenis: "beban", kasus: 1, b: 20, h: 10 }], ["cad-08", { jenis: "termal" }], ["cad-08", { jenis: "getar", b: 20 }]],
};
