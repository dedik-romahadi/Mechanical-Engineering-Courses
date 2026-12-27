/**
 * Model 3D interaktif (Three.js) di halaman modul.
 *
 * Skrip ini menyisipkan blok bertanda MODEL-3D sesudah jangkar di halaman. Modelnya sendiri ada di
 * Model-3D/<nama>.js; pustakanya Model-3D/three-<versi>.min.js (disimpan di situs, bukan CDN, supaya
 * tetap jalan di jaringan yang memblokir Google/Cloudflare). Keduanya baru diunduh saat blok hampir
 * terlihat. Gambar 2D tetap ada; bila WebGL tidak tersedia, blok menampilkan gambar diam Model-3D/<id>.webp
 * (dibuat dengan scripts/model-3d/gambar-diam.mjs). Semua model memakai satu mesin: Model-3D/mesin.js.
 *
 * Membangun ulang pustaka (hanya bila versi atau daftar ekspor berubah), di folder kosong:
 *   npm i three@0.188.0 esbuild@0.28.2
 *   npx esbuild pustaka.entry.mjs --bundle --minify --format=esm --target=es2020 \
 *     --legal-comments=inline --outfile=three-0.188.0.min.js
 *   (pustaka.entry.mjs disalin dari scripts/model-3d/)
 *
 * Pakai:
 *   node scripts/model-3d.mjs             # pasang / perbarui
 *   node scripts/model-3d.mjs --periksa   # keluar 1 bila ada yang belum terpasang atau basi
 * Dijalankan sebelum tema-premium/terapkan.py --semua.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const periksa = process.argv.includes("--periksa");

const M11 = "Pemodelan-Computer-Aided-Design/Modul/Modul-11.html";
const gambar = (n) => [`<strong>Gambar ${n}</strong> — `, "</figure>\n"], persamaan = (n) => [`<strong>📐 Persamaan (${n})</strong>`, "\n  </div>\n"];
/**
 * Satu entri = satu peraga di halaman. sesudah: [penanda unik, penutup] → blok dipasang tepat sesudah penutup pertama
 * yang mengikuti penanda. id (bawaan: nama) harus unik per halaman; opsi diteruskan ke pasang() model.
 */
const MODEL = [
  {
    halaman: M11, nama: "joint-rakitan", judul: "Model 3D Interaktif — Enam Jenis Joint",
    alt: "Rakitan tiga dimensi untuk enam jenis joint: Fixed, Revolute, Cylindrical, Slider, Ball, dan Distance",
    cadangan: "Pakai Gambar 2.", sesudah: gambar(2),
    keterangan: "Pilih jenis joint, lalu tarik komponen kuning. Komponen hanya bergerak ke arah yang masih bebas; enam kotak derajat kebebasan menunjukkan arah mana yang tersisa.",
  },
  {
    halaman: M11, nama: "engkol-peluncur", judul: "Model 3D Interaktif — Rakitan Engkol-Peluncur",
    alt: "Rakitan engkol-peluncur tiga dimensi: dasar beralur, engkol, batang, dan peluncur pada sudut engkol 60°",
    cadangan: "Pakai Gambar 3 dan Gambar 7.",
    // Sesudah tabel posisi khusus x(θ) di Bagian 04.
    sesudah: ["<td>Jarak tempuh peluncur per putaran</td>", "\n  </div>\n"],
    keterangan: "Ukurannya sama dengan Gambar 7 (r = 25, l = 90, satuan mm). Coba tarik peluncur dari titik mati luar ke titik mati dalam dan baca x: 115 menjadi 65 mm, yaitu langkah 2r = 50 mm. Lalu atur θ = 60° dan cocokkan x = 99,857 mm dengan Persamaan (2).",
  },
  {
    halaman: M11, nama: "kelonggaran", judul: "Model 3D Interaktif — Kelonggaran Poros di dalam Bus",
    alt: "Poros di dalam bus tiga dimensi yang dipotong seperempat sehingga celah radialnya terlihat",
    cadangan: "Pakai Gambar 4.", sesudah: gambar(4),
    keterangan: "Geser diameter poros d dari kelonggaran sampai interferensi dan amati celahnya. Celah digambar lebih besar daripada ukuran sebenarnya agar terlihat; angka c yang tampil tetap nilai sebenarnya, c = (D − d)/2.",
  },
  {
    halaman: M11, nama: "balon-bom", judul: "Model 3D Interaktif — Balloon dan Daftar Komponen",
    alt: "Rakitan pelat, dua pin, dan boss tiga dimensi dengan balloon bernomor 1 sampai 3",
    cadangan: "Pakai Gambar 5.", sesudah: gambar(5),
    keterangan: "Klik balloon, komponen, atau baris daftar: ketiganya memakai nomor yang sama. Urai rakitan untuk melihat bahwa dua pin memakai satu nomor dengan jumlah 2.",
  },
  {
    halaman: M11, nama: "pusat-massa", judul: "Model 3D Interaktif — Pusat Massa Gabungan",
    alt: "Pelat dan boss tiga dimensi tembus pandang dengan titik pusat massa G₁, G₂, dan G gabungan",
    cadangan: "Pakai Gambar 6.", sesudah: persamaan(4),
    keterangan: "Tarik boss di atas pelat atau ubah tingginya. Titik G selalu berada pada garis G₁–G₂ dan lebih dekat ke komponen yang volumenya lebih besar, sesuai Persamaan (4).",
  },
  {
    halaman: M11, nama: "sabuk-puli", judul: "Model 3D Interaktif — Transmisi Sabuk Dua Puli",
    alt: "Transmisi sabuk tiga dimensi: puli kecil abu-abu, puli besar kuning, dan sabuk karet hitam",
    cadangan: "Pakai Gambar 6.", sesudah: persamaan(5),
    keterangan: "Tarik salah satu puli untuk memutarnya: puli besar berputar lebih lambat sebesar rasio i. Ubah D₂ dan C, lalu bandingkan panjang sabuk L dengan Persamaan (5).",
  },
  {
    halaman: M11, id: "engkol-peluncur-urai", nama: "engkol-peluncur", opsi: { awal: "urai" }, judul: "Model 3D Interaktif — Komponen dan Urutan Rakitan",
    alt: "Rakitan engkol-peluncur tiga dimensi yang terurai menjadi dasar, engkol, batang, dan peluncur",
    cadangan: "Pakai Gambar 7.", sesudah: gambar(7),
    keterangan: "Rakitan dibuka terurai supaya keempat Body dan letak lubangnya terlihat. Rapatkan kembali dengan penggeser Urai, lalu cocokkan susunannya dengan langkah 2–4.",
  },
  {
    halaman: M11, nama: "pendorong-kotak", judul: "Model 3D Interaktif — Modul Pendorong Kotak",
    alt: "Modul pendorong kotak tiga dimensi: puli motor, sabuk, puli engkol, engkol-peluncur, dan konveyor",
    cadangan: "Pakai gambar di atasnya.", sesudah: ["Modul pendorong: puli motor → sabuk → puli engkol", "</p>\n"],
    keterangan: "Putar puli atau tarik peluncur dan ikuti geraknya dari motor sampai kotak. Perhatikan pasangan mana yang memakai Revolute dan mana yang memakai Slider sebelum menjawab pertanyaan diskusi.",
  },
];

/** Tombol "Lihat 3D" di bawah gambar acuan tugas: hanya huruf, tanpa angka; dimuat setelah diklik. */
const TUGAS = [
  { halaman: M11, jangkar: "\n  <!-- Pertanyaan Diskusi -->\n", soal: [["pusat-massa", { varian: "pin" }], ["kelonggaran"], ["pusat-massa"], ["engkol-peluncur"], ["sabuk-puli"]] },
];

/** Sampul 3D: hiasan di belakang judul cover tab Modul; roda gigi Tema Premium menjadi cadangannya. */
const SAMPUL = [
  { halaman: M11, nama: "sampul-engkol-peluncur", jangkar: "\n<!-- COUNTDOWN -->\n" },
];
const BLOK_SAMPUL = /<!-- SAMPUL-3D:BLOK BEGIN v\d+ -->\n[\s\S]*?<!-- SAMPUL-3D:BLOK END v\d+ -->\n/g;
/** Sidik isi model beserta semua berkas yang diimpornya (mesin.js, model lain) dan gambar studio. */
function versi(nama) {
  const h = crypto.createHash("sha256"), sudah = new Set(), antre = [`${nama}.js`];
  while (antre.length) {
    const f = antre.shift(); if (sudah.has(f)) continue; sudah.add(f);
    const isi = fs.readFileSync(path.join(root, "Model-3D", f)), teks = f.endsWith(".js") ? isi.toString("utf8").replace(/\r\n/g, "\n") : isi;
    h.update(teks);
    if (f.endsWith(".js") && !f.startsWith("three-")) for (const [, g] of teks.matchAll(/['"]\.\/([\w.-]+\.(?:js|webp))['"]/g)) antre.push(g);
  }
  return h.digest("hex").slice(0, 10);
}

function blokSampul(m) {
  return `<!-- SAMPUL-3D:BLOK BEGIN v1 -->
<style>
.sampul-3d{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;opacity:0;transition:opacity .8s ease}
.sampul-3d canvas{display:block;width:100%;height:100%;background:transparent!important}
.sampul-3d-siap>.sampul-3d{opacity:1}
#page-modul .hero.academic-hero.sampul-3d-siap>.hero-waves{display:none!important}
@media print{.sampul-3d{display:none}}
</style>
<script>
(function () {
  var hero = document.querySelector('#page-modul .hero.academic-hero');
  if (!hero || !('IntersectionObserver' in window) || (navigator.connection && navigator.connection.saveData)) return;
  function terbuka() {                      // jangan memuat apa pun selama layar login menutupi cover
    var r = hero.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, Math.min(innerHeight - 5, Math.max(5, r.bottom - 40)));
    return r.width > 0 && r.bottom > 60 && r.top < innerHeight && !!e && hero.contains(e);
  }
  var jam = setInterval(function () {
    if (document.hidden || !terbuka()) return;
    clearInterval(jam);
    var w = document.createElement('div'); w.className = 'sampul-3d'; w.setAttribute('aria-hidden', 'true');
    hero.insertBefore(w, hero.firstChild);
    function batal() { hero.classList.remove('sampul-3d-siap'); w.remove(); }
    import('../../Model-3D/${m.nama}.js?v=${versi(m.nama)}').then(function (mod) {
      w.sampul = mod.pasang(w, { gagal: batal }); hero.classList.add('sampul-3d-siap');
    }).catch(function (e) { console.warn('[Sampul 3D]', e); batal(); });
  }, 700);
})();
</script>
<!-- SAMPUL-3D:BLOK END v1 -->
`;
}

const BLOK = /<!-- MODEL-3D:BLOK BEGIN v\d+ -->\n[\s\S]*?<!-- MODEL-3D:BLOK END v\d+ -->\n/g;

const js = (o) => JSON.stringify(o).replace(/"/g, "'");
const GAYA = `  <style>
  .model-3d{margin:0 0 24px;border:1px solid #2a2a2e;border-radius:20px;overflow:hidden;background:#0f0f10}
  .model-3d .m3-kepala{padding:15px 22px;font-weight:700;font-size:15px;color:#f5f5f5;border-bottom:1px solid #2a2a2e}
  .model-3d .m3-diam{position:relative;background:#141416}
  .model-3d .m3-diam img{display:block;width:100%;height:clamp(320px,56vw,500px);object-fit:contain}
  .model-3d .m3-diam p{margin:0;padding:12px 22px;font-size:13px;color:#d6d6da}
  .model-3d figcaption{padding:14px 22px 18px;font-size:14px;line-height:1.6;color:#d6d6da;border-top:1px solid #2a2a2e;text-align:left}
  .model-3d [hidden]{display:none}
  @media print{.model-3d{display:none}}
  </style>
`;

function blok(m, pertama) {
  const id = m.id || m.nama;
  return `<!-- MODEL-3D:BLOK BEGIN v1 -->
${pertama ? GAYA : ""}  <figure class="model-3d" id="model-3d-${id}">
    <div class="m3-kepala">${m.judul}</div>
    <div class="m3-diam"><img src="../../Model-3D/${id}.webp" alt="${m.alt}" loading="lazy" decoding="async"><p>Memuat model 3D…</p></div>
    <div class="m3-hidup" hidden></div>
    <figcaption>${m.keterangan}</figcaption>
  </figure>
  <script>
  (function () {
    var f = document.getElementById('model-3d-${id}'), diam = f.querySelector('.m3-diam'), hidup = f.querySelector('.m3-hidup');
    function gagal() { hidup.hidden = true; diam.hidden = false; diam.querySelector('p').textContent = 'Model 3D tidak bisa ditampilkan di perangkat atau jaringan ini. ${m.cadangan}'; }
    function muat() {
      import('../../Model-3D/${m.nama}.js?v=${versi(m.nama)}').then(function (mod) {
        hidup.hidden = false; mod.pasang(hidup, Object.assign(${js(m.opsi || {})}, { gagal: gagal })); diam.hidden = true;
      }).catch(function (e) { console.warn('[Model 3D]', e); gagal(); });
    }
    if (!('IntersectionObserver' in window)) { muat(); return; }
    var io = new IntersectionObserver(function (k) { if (k.some(function (x) { return x.isIntersecting; })) { io.disconnect(); muat(); } }, { rootMargin: '600px 0px' });
    io.observe(f);
  })();
  </script>
<!-- MODEL-3D:BLOK END v1 -->
`;
}

const BLOK_TUGAS = /<!-- TUGAS-3D:BLOK BEGIN v\d+ -->\n[\s\S]*?<!-- TUGAS-3D:BLOK END v\d+ -->\n/g;
function blokTugas(m) {
  const daftar = m.soal.map(([nama, opsi]) => [`${nama}.js?v=${versi(nama)}`, { ...opsi, simbol: true }]);
  return `<!-- TUGAS-3D:BLOK BEGIN v1 -->
<style>
.t3d-tombol{display:block;margin:8px auto 0;min-height:40px;padding:8px 18px;border:1px solid #ffd60a;border-radius:999px;background:transparent;color:#ffd60a;font:600 13px/1.3 inherit;font-family:inherit;cursor:pointer}
.t3d-tombol:hover,.t3d-tombol:focus-visible{background:#ffd60a;color:#0a0a0a}
.t3d-wadah{margin:10px 0 4px;border:1px solid #2a2a2e;border-radius:16px;overflow:hidden;background:#0f0f10}
.t3d-wadah[hidden]{display:none}
.t3d-pesan{margin:0;padding:14px 18px;font-size:13px;color:#d6d6da}
@media print{.t3d-tombol,.t3d-wadah{display:none}}
</style>
<script>
// Gambar acuan tugas dalam bentuk 3D: hanya huruf, tanpa angka mahasiswa; tidak menyentuh isian dan penilaian.
(function () {
  ${js(daftar)}.forEach(function (d, i) {
    var g = document.getElementById('gambar-c' + (i + 1)); if (!g) return;
    var b = document.createElement('button'), w = document.createElement('div'), sudah = false;
    b.type = 'button'; b.className = 't3d-tombol'; b.textContent = 'Lihat 3D'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Lihat 3D gambar acuan Tugas ' + (i + 1));
    w.className = 't3d-wadah'; w.hidden = true; g.after(b, w);
    function gagal() { sudah = false; w.innerHTML = '<p class="t3d-pesan">Model 3D tidak bisa ditampilkan di perangkat atau jaringan ini. Pakai gambar di atas.</p>'; }
    b.addEventListener('click', function () {
      w.hidden = !w.hidden; b.setAttribute('aria-expanded', String(!w.hidden)); b.textContent = w.hidden ? 'Lihat 3D' : 'Tutup 3D';
      if (w.hidden || sudah) return;
      sudah = true; w.innerHTML = '<p class="t3d-pesan">Memuat model 3D…</p>';
      import('../../Model-3D/' + d[0]).then(function (mod) {
        var h = document.createElement('div'); w.replaceChildren(h); mod.pasang(h, Object.assign({}, d[1], { gagal: gagal }));
      }).catch(function (e) { console.warn('[Model 3D]', e); gagal(); });
    });
  });
})();
</script>
<!-- TUGAS-3D:BLOK END v1 -->
`;
}

let basi = 0;
const luar = (nama, isi) => { if (/https?:\/\//i.test(isi)) throw new Error(`${nama}: blok tidak boleh memuat host luar`); return isi; };
/** Memasang satu blok tepat sebelum jangkar (sekali di halaman); mengembalikan isi baru halaman. */
function pasangBlok(m, bersih, isi) {
  const i = bersih.lastIndexOf(m.jangkar), awal = m.jangkar.startsWith("\n") ? 1 : 0;
  if (i < 0) throw new Error(`${m.halaman}: jangkar ${m.nama || "tugas 3D"} tidak ada`);
  return bersih.slice(0, i + awal) + luar(m.nama || "tugas 3D", isi) + bersih.slice(i + awal);
}
function pasangModel(m, bersih, isi) {
  const [penanda, penutup] = m.sesudah;
  if (bersih.split(penanda).length !== 2) throw new Error(`${m.halaman}: penanda "${penanda}" harus ada tepat satu kali`);
  const i = bersih.indexOf(penutup, bersih.indexOf(penanda)) + penutup.length;
  return bersih.slice(0, i) + luar(m.nama, isi) + bersih.slice(i);
}
const perluAda = (f) => { if (!fs.existsSync(path.join(root, "Model-3D", f))) throw new Error(`Model-3D/${f} tidak ada`); };
for (const halaman of new Set([...MODEL, ...SAMPUL, ...TUGAS].map((m) => m.halaman))) {
  const berkas = path.join(root, halaman), milik = (d) => d.filter((x) => x.halaman === halaman);
  const awal = fs.readFileSync(berkas, "utf8");
  let hasil = [BLOK, BLOK_SAMPUL, BLOK_TUGAS].reduce((t, pola) => t.replace(pola, ""), awal);
  milik(MODEL).forEach((m, i) => { perluAda(`${m.nama}.js`); perluAda(`${m.id || m.nama}.webp`); hasil = pasangModel(m, hasil, blok(m, i === 0)); });
  for (const m of milik(SAMPUL)) { perluAda(`${m.nama}.js`); hasil = pasangBlok(m, hasil, blokSampul(m)); }
  for (const m of milik(TUGAS)) hasil = pasangBlok(m, hasil, blokTugas(m));
  if (hasil === awal) continue;
  basi += 1;
  if (periksa) console.log(`belum: ${halaman}`);
  else fs.writeFileSync(berkas, hasil);
}
console.log(`${MODEL.length} model 3D, ${SAMPUL.length} sampul 3D, ${TUGAS.reduce((n, m) => n + m.soal.length, 0)} tombol 3D tugas; ${basi} halaman ${periksa ? "perlu diperbarui" : "diperbarui"}.`);
if (periksa && basi) process.exit(1);
