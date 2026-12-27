/** Peraga 3D Pemodelan CAD Modul 11. */
import { gambar, persamaan } from "../jangkar.mjs";

export default {
  halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-11.html",
  model: [
    {
      nama: "joint-rakitan", judul: "Model 3D Interaktif — Enam Jenis Joint",
      alt: "Rakitan tiga dimensi untuk enam jenis joint: Fixed, Revolute, Cylindrical, Slider, Ball, dan Distance",
      cadangan: "Pakai Gambar 2.", sesudah: gambar(2),
      keterangan: "Pilih jenis joint, lalu tarik komponen kuning. Komponen hanya bergerak ke arah yang masih bebas; enam kotak derajat kebebasan menunjukkan arah mana yang tersisa.",
    },
    {
      nama: "engkol-peluncur", judul: "Model 3D Interaktif — Rakitan Engkol-Peluncur",
      alt: "Rakitan engkol-peluncur tiga dimensi: dasar beralur, engkol, batang, dan peluncur pada sudut engkol 60°",
      cadangan: "Pakai Gambar 3 dan Gambar 7.",
      // Sesudah tabel posisi khusus x(θ) di Bagian 04.
      sesudah: ["<td>Jarak tempuh peluncur per putaran</td>", "\n  </div>\n"],
      keterangan: "Ukurannya sama dengan Gambar 7 (r = 25, l = 90, satuan mm). Coba tarik peluncur dari titik mati luar ke titik mati dalam dan baca x: 115 menjadi 65 mm, yaitu langkah 2r = 50 mm. Lalu atur θ = 60° dan cocokkan x = 99,857 mm dengan Persamaan (2).",
    },
    {
      nama: "kelonggaran", judul: "Model 3D Interaktif — Kelonggaran Poros di dalam Bus",
      alt: "Poros di dalam bus tiga dimensi yang dipotong seperempat sehingga celah radialnya terlihat",
      cadangan: "Pakai Gambar 4.", sesudah: gambar(4),
      keterangan: "Geser diameter poros d dari kelonggaran sampai interferensi dan amati celahnya. Celah digambar lebih besar daripada ukuran sebenarnya agar terlihat; angka c yang tampil tetap nilai sebenarnya, c = (D − d)/2.",
    },
    {
      nama: "balon-bom", judul: "Model 3D Interaktif — Balloon dan Daftar Komponen",
      alt: "Rakitan pelat, dua pin, dan boss tiga dimensi dengan balloon bernomor 1 sampai 3",
      cadangan: "Pakai Gambar 5.", sesudah: gambar(5),
      keterangan: "Klik balloon, komponen, atau baris daftar: ketiganya memakai nomor yang sama. Urai rakitan untuk melihat bahwa dua pin memakai satu nomor dengan jumlah 2.",
    },
    {
      nama: "pusat-massa", judul: "Model 3D Interaktif — Pusat Massa Gabungan",
      alt: "Pelat dan boss tiga dimensi tembus pandang dengan titik pusat massa G₁, G₂, dan G gabungan",
      cadangan: "Pakai Gambar 6.", sesudah: persamaan(4),
      keterangan: "Tarik boss di atas pelat atau ubah tingginya. Titik G selalu berada pada garis G₁–G₂ dan lebih dekat ke komponen yang volumenya lebih besar, sesuai Persamaan (4).",
    },
    {
      nama: "sabuk-puli", judul: "Model 3D Interaktif — Transmisi Sabuk Dua Puli",
      alt: "Transmisi sabuk tiga dimensi: puli kecil abu-abu, puli besar kuning, dan sabuk karet hitam",
      cadangan: "Pakai Gambar 6.", sesudah: persamaan(5),
      keterangan: "Tarik salah satu puli untuk memutarnya: puli besar berputar lebih lambat sebesar rasio i. Ubah D₂ dan C, lalu bandingkan panjang sabuk L dengan Persamaan (5).",
    },
    {
      id: "engkol-peluncur-urai", nama: "engkol-peluncur", opsi: { awal: "urai" }, judul: "Model 3D Interaktif — Komponen dan Urutan Rakitan",
      alt: "Rakitan engkol-peluncur tiga dimensi yang terurai menjadi dasar, engkol, batang, dan peluncur",
      cadangan: "Pakai Gambar 7.", sesudah: gambar(7),
      keterangan: "Rakitan dibuka terurai supaya keempat Body dan letak lubangnya terlihat. Rapatkan kembali dengan penggeser Urai, lalu cocokkan susunannya dengan langkah 2–4.",
    },
    {
      nama: "pendorong-kotak", judul: "Model 3D Interaktif — Modul Pendorong Kotak",
      alt: "Modul pendorong kotak tiga dimensi: puli motor, sabuk, puli engkol, engkol-peluncur, dan konveyor",
      cadangan: "Pakai gambar di atasnya.", sesudah: ["Modul pendorong: puli motor → sabuk → puli engkol", "</p>\n"],
      keterangan: "Putar puli atau tarik peluncur dan ikuti geraknya dari motor sampai kotak. Perhatikan pasangan mana yang memakai Revolute dan mana yang memakai Slider sebelum menjawab pertanyaan diskusi.",
    },
  ],
  tugas: [["pusat-massa", { varian: "pin" }], ["kelonggaran"], ["pusat-massa"], ["engkol-peluncur"], ["sabuk-puli"]],
};
