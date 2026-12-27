/**
 * Model 3D interaktif (Three.js) di halaman modul.
 *
 * Skrip ini menyisipkan blok bertanda MODEL-3D sesudah jangkar di halaman. Modelnya sendiri ada di
 * Model-3D/<nama>.js; pustakanya Model-3D/three-<versi>.min.js (disimpan di situs, bukan CDN, supaya
 * tetap jalan di jaringan yang memblokir Google/Cloudflare). Keduanya baru diunduh saat blok hampir
 * terlihat. Gambar 2D tetap ada; bila WebGL tidak tersedia, blok menampilkan gambar diam.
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

const MODEL = [
  {
    halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-11.html",
    nama: "engkol-peluncur",
    judul: "Model 3D Interaktif — Rakitan Engkol-Peluncur",
    alt: "Rakitan engkol-peluncur tiga dimensi: dasar beralur, engkol, batang, dan peluncur pada sudut engkol 60°",
    cadangan: "Pakai Gambar 3 dan Gambar 7.",
    // Sesudah tabel posisi khusus x(θ) di Bagian 04.
    jangkar: "        <tr><td>langkah</td><td>2r</td><td>Jarak tempuh peluncur per putaran</td><td>50 mm</td></tr>\n      </tbody>\n    </table>\n  </div>\n",
    keterangan: "Ukurannya sama dengan Gambar 7 (r = 25, l = 90, satuan mm). Coba tarik peluncur dari titik mati luar ke titik mati dalam dan baca x: 115 menjadi 65 mm, yaitu langkah 2r = 50 mm. Lalu atur θ = 60° dan cocokkan x = 99,857 mm dengan Persamaan (2).",
  },
];

/** Sampul 3D: hiasan di belakang judul cover tab Modul; roda gigi Tema Premium menjadi cadangannya. */
const SAMPUL = [
  { halaman: "Pemodelan-Computer-Aided-Design/Modul/Modul-11.html", nama: "sampul-engkol-peluncur", jangkar: "\n<!-- COUNTDOWN -->\n" },
];
const BLOK_SAMPUL = /<!-- SAMPUL-3D:BLOK BEGIN v\d+ -->\n[\s\S]*?<!-- SAMPUL-3D:BLOK END v\d+ -->\n/g;
const versiBerkas = (...daftar) => {
  const h = crypto.createHash("sha256");
  for (const f of daftar) h.update(fs.readFileSync(path.join(root, "Model-3D", f), "utf8").replace(/\r\n/g, "\n"));
  return h.digest("hex").slice(0, 10);
};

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
    import('../../Model-3D/${m.nama}.js?v=${versiBerkas(`${m.nama}.js`, "engkol-peluncur.js")}').then(function (mod) {
      w.sampul = mod.pasang(w, { gagal: batal }); hero.classList.add('sampul-3d-siap');
    }).catch(function (e) { console.warn('[Sampul 3D]', e); batal(); });
  }, 700);
})();
</script>
<!-- SAMPUL-3D:BLOK END v1 -->
`;
}

const BLOK = /<!-- MODEL-3D:BLOK BEGIN v\d+ -->\n[\s\S]*?<!-- MODEL-3D:BLOK END v\d+ -->\n/g;

function blok(m) {
  const versi = crypto.createHash("sha256").update(fs.readFileSync(path.join(root, "Model-3D", `${m.nama}.js`), "utf8").replace(/\r\n/g, "\n")).digest("hex").slice(0, 10);
  return `<!-- MODEL-3D:BLOK BEGIN v1 -->
  <style>
  .model-3d{margin:0 0 24px;border:1px solid #2a2a2e;border-radius:20px;overflow:hidden;background:#0f0f10}
  .model-3d .m3-kepala{padding:15px 22px;font-weight:700;font-size:15px;color:#f5f5f5;border-bottom:1px solid #2a2a2e}
  .model-3d .m3-diam{position:relative;background:#141416}
  .model-3d .m3-diam img{display:block;width:100%;height:clamp(320px,56vw,500px);object-fit:contain}
  .model-3d .m3-diam p{margin:0;padding:12px 22px;font-size:13px;color:#d6d6da}
  .model-3d figcaption{padding:14px 22px 18px;font-size:14px;line-height:1.6;color:#d6d6da;border-top:1px solid #2a2a2e;text-align:left}
  .model-3d [hidden]{display:none}
  @media print{.model-3d{display:none}}
  </style>
  <figure class="model-3d" id="model-3d-${m.nama}">
    <div class="m3-kepala">${m.judul}</div>
    <div class="m3-diam"><img src="../../Model-3D/${m.nama}.webp" alt="${m.alt}" loading="lazy" decoding="async"><p>Memuat model 3D…</p></div>
    <div class="m3-hidup" hidden></div>
    <figcaption>${m.keterangan}</figcaption>
  </figure>
  <script>
  (function () {
    var f = document.getElementById('model-3d-${m.nama}'), diam = f.querySelector('.m3-diam'), hidup = f.querySelector('.m3-hidup');
    function gagal() { hidup.hidden = true; diam.hidden = false; diam.querySelector('p').textContent = 'Model 3D tidak bisa ditampilkan di perangkat atau jaringan ini. ${m.cadangan}'; }
    function muat() {
      import('../../Model-3D/${m.nama}.js?v=${versi}').then(function (mod) {
        hidup.hidden = false; mod.pasang(hidup, { gagal: gagal }); diam.hidden = true;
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

let basi = 0;
/** Memasang satu blok di jangkarnya; mengembalikan isi baru halaman. */
function pasangBlok(m, awal, pola, isi, sesudah) {
  const bersih = awal.replace(pola, "");
  if (bersih.split(m.jangkar).length !== 2) throw new Error(`${m.halaman}: jangkar ${m.nama} harus ada tepat satu kali`);
  if (/https?:\/\//i.test(isi)) throw new Error(`${m.nama}: blok tidak boleh memuat host luar`);
  return bersih.replace(m.jangkar, () => (sesudah ? m.jangkar + isi : "\n" + isi + m.jangkar.slice(1)));
}
const perluAda = (f) => { if (!fs.existsSync(path.join(root, "Model-3D", f))) throw new Error(`Model-3D/${f} tidak ada`); };
for (const halaman of new Set([...MODEL, ...SAMPUL].map((m) => m.halaman))) {
  const berkas = path.join(root, halaman);
  const awal = fs.readFileSync(berkas, "utf8");
  let hasil = awal;
  for (const m of MODEL.filter((x) => x.halaman === halaman)) { perluAda(`${m.nama}.js`); perluAda(`${m.nama}.webp`); hasil = pasangBlok(m, hasil, BLOK, blok(m), true); }
  for (const m of SAMPUL.filter((x) => x.halaman === halaman)) { perluAda(`${m.nama}.js`); hasil = pasangBlok(m, hasil, BLOK_SAMPUL, blokSampul(m), false); }
  if (hasil === awal) continue;
  basi += 1;
  if (periksa) console.log(`belum: ${halaman}`);
  else fs.writeFileSync(berkas, hasil);
}
console.log(`${MODEL.length} model 3D, ${SAMPUL.length} sampul 3D; ${basi} halaman ${periksa ? "perlu diperbarui" : "diperbarui"}.`);
if (periksa && basi) process.exit(1);
