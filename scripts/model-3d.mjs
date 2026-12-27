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
for (const m of MODEL) {
  const berkas = path.join(root, m.halaman);
  const awal = fs.readFileSync(berkas, "utf8");
  for (const f of [`${m.nama}.js`, `${m.nama}.webp`]) if (!fs.existsSync(path.join(root, "Model-3D", f))) throw new Error(`Model-3D/${f} tidak ada`);
  const bersih = awal.replace(BLOK, "");
  if (bersih.split(m.jangkar).length !== 2) throw new Error(`${m.halaman}: jangkar model ${m.nama} harus ada tepat satu kali`);
  const hasil = bersih.replace(m.jangkar, () => m.jangkar + blok(m));
  if (/https?:\/\//i.test(blok(m))) throw new Error(`${m.nama}: blok tidak boleh memuat host luar`);
  if (hasil === awal) continue;
  basi += 1;
  if (periksa) console.log(`belum: ${m.halaman} (${m.nama})`);
  else fs.writeFileSync(berkas, hasil);
}
console.log(`${MODEL.length} model 3D; ${basi} ${periksa ? "perlu diperbarui" : "diperbarui"}.`);
if (periksa && basi) process.exit(1);
