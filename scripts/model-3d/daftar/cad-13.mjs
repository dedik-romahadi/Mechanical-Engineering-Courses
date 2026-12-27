/** Peraga 3D Pemodelan CAD Modul 13. */
import { gambar, persamaan } from "../jangkar.mjs";

const m = (jenis, n, judul, alt, keterangan, sesudah = gambar(n)) => ({ nama: "cad-13", id: `cad-13-${jenis}`, opsi: { jenis }, judul: `Model 3D Interaktif — ${judul}`, alt, cadangan: `Pakai Gambar ${n}.`, sesudah, keterangan });
export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-13.html",
  model: [
    m("balok", 2, "Lima Balok Sama Kaku", "Lima balok tiga dimensi dari baja, aluminium, titanium, magnesium, dan CFRP dengan tinggi berbeda", "Pilih material dan ubah tinggi balok baja. Pada h = 28 mm, tinggi, massa, dan persentasenya sama dengan Gambar 2 dan tabel material."),
    m("billet", 3, "Braket L dari Billet", "Braket L baja tiga dimensi di dalam billet dengan bahan terbuang berwarna merah dan pisau frais", "Tekan Pesin Billet untuk melihat bahan menjadi serpihan. Pada t = 25 mm, U sama dengan Persamaan (3)."),
    m("rakit", 4, "Berbaut dan Dilem", "Dua pelat baja yang dilepas dari dua baut M8", "Geser Bongkar pada kedua cara menyambung, lalu bandingkan apa yang tersisa untuk didaur ulang."),
    m("jejak", 5, "Rakitan Dudukan", "Pelat baja 400 × 250 × 20 mm dengan blok aluminium 100 × 100 × 60 mm di tengahnya", "Massa dan jejak dihitung dengan Persamaan (4). Ukuran awal menghasilkan 50,840 kg CO₂, sama dengan Gambar 5."),
    m("cangkang", 6, "Housing Pejal Menjadi Cangkang", "Housing baja terbuka di atas dengan dinding setebal 5 mm", "Ganti bentuknya dan ubah tebal dinding. Volume dan massanya dihitung dengan Persamaan (5)."),
    { ...m("tabung", 6, "Tabung Aluminium", "Tabung aluminium rebah dengan profil cincin kuning di ujungnya", "Pada ⌀60/⌀45 × 400 mm, volume dan energinya sama dengan contoh Persamaan (6).", persamaan(6)), cadangan: "Pakai contoh angka pada Persamaan (6)." },
    m("alternatif", 7, "Housing Baja dan Aluminium", "Housing baja dan housing aluminium berdinding lebih tebal berdampingan", "Kedua housing sama kaku. Bandingkan massa dan jejaknya dengan hasil langkah 5 dan 6 praktik terbimbing."),
  ],
  tugas: [["cad-13", { jenis: "pelat" }], ["cad-13", { jenis: "tabung" }], ["cad-13", { jenis: "billet" }], ["cad-13", { jenis: "cangkang" }], ["cad-13", { jenis: "jejak" }]],
};
