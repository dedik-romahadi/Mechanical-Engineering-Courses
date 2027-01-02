/**
 * Mesin bersama peraga 3D halaman modul: gaya tampilan, bentuk dasar, garis ukur, tarikan langsung, dan satu
 * perender WebGL untuk semua peraga di halaman. Dipakai berkas Model-3D/<nama>.js (Pedoman-Modul.md 6.10).
 * Satuan mm, sumbu Z ke atas. Tampilan dibuat di shadow DOM supaya pewarnaan Tema Premium tidak menyentuhnya.
 */
import * as T from './three-0.188.0.min.js';

export { T };
export const RAD = Math.PI / 180, PUTAR = Math.PI * 2;
export const koma = (v, d) => v.toFixed(d).replace('.', ',').replace(/^-(?=.*[1-9])/, '−').replace(/^-/, '');
/** Angka bergaya Indonesia dengan pemisah ribuan. */
export const ribuan = (v, d = 0) => { const [a, b] = v.toFixed(d).split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? `,${b}` : ''); };

/** Tekstur kekasaran bergaris halus (bekas pemesinan), dibuat dengan bilangan acak berbenih. */
export function teksturGerinda() {
  const n = 128, d = new Uint8Array(n * n * 4);
  let a = 7;
  const acak = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < n; y++) {
    const baris = 150 + acak() * 80;
    let v = baris;
    for (let x = 0; x < n; x++) {
      v += (acak() - 0.5) * 14 + (baris - v) * 0.12;
      const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, v)); d[i + 3] = 255;
    }
  }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 70, 1 / 26);   // UV ekstrusi bersatuan mm
  t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export const GAYA = `
:host{display:block;color:#f5f5f5;font-family:'Plus Jakarta Sans','Inter',system-ui,sans-serif;font-size:14px;line-height:1.5}
*{box-sizing:border-box}
.pentas{position:relative;height:clamp(320px,56vw,500px);background:#141416;overflow:hidden;user-select:none;-webkit-user-select:none}
.akar:fullscreen{background:#0a0a0a;display:flex;flex-direction:column;overflow:auto}
.akar:fullscreen .pentas{flex:1;height:auto;min-height:50vh}
canvas{display:block;width:100%;height:100%;outline:none}
.nilai{position:absolute;left:14px;top:12px;display:grid;grid-template-columns:auto auto;gap:1px 10px;padding:9px 13px;background:rgba(10,10,10,.86);border:1px solid #38383c;border-radius:10px;pointer-events:none;font-variant-numeric:tabular-nums}
.nilai span{color:#b9b9bf}.nilai b{color:#FFD60A;font-weight:700;text-align:right}
.alat{position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:6px}
.alat button{width:40px;height:40px;padding:0;font-size:18px;line-height:1}
.info{position:absolute;left:14px;bottom:12px;right:14px;pointer-events:none;display:flex}
.info div{padding:7px 12px;background:rgba(10,10,10,.86);border:1px solid #38383c;border-radius:10px;font-size:13px;max-width:100%}
.info b{color:#FFD60A}
.lab{position:absolute;left:0;top:0;padding:1px 7px;border-radius:6px;background:rgba(10,10,10,.82);color:#f5f5f5;font-size:12.5px;font-weight:600;white-space:nowrap;pointer-events:none;font-variant-numeric:tabular-nums}
.lab.u{color:#FFD60A}
.kendali{padding:16px 20px 18px;display:grid;gap:14px;border-top:1px solid #2a2a2e}
.baris{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center}
.grup{display:inline-flex;border:1px solid #45454b;border-radius:10px;overflow:hidden}
.grup button{border:0;border-radius:0}.grup button+button{border-left:1px solid #45454b}
button{font:600 13px/1.2 inherit;font-family:inherit;color:#f5f5f5;background:#1c1c1f;border:1px solid #45454b;border-radius:10px;padding:10px 14px;min-height:40px;cursor:pointer}
button:hover{background:#2a2a2e}
button[aria-pressed=true]{background:#FFD60A;color:#0a0a0a}
[data-komponen] button{display:inline-flex;align-items:center;gap:7px}
[data-komponen] button::before{content:'';width:9px;height:9px;border-radius:50%;background:#FFD60A}
[data-komponen] button[aria-pressed=true]{background:#1c1c1f;color:#f5f5f5}
[data-komponen] button[aria-pressed=false]{color:#9a9aa1;text-decoration:line-through}
[data-komponen] button[aria-pressed=false]::before{background:transparent;box-shadow:inset 0 0 0 2px #6a6a70}
button:focus-visible,input:focus-visible{outline:2px solid #FFD60A;outline-offset:2px}
label{display:flex;align-items:center;gap:12px;flex:1 1 240px;color:#d6d6da;font-size:13px}
input[type=range]{flex:1;min-width:110px;height:28px;accent-color:#FFD60A;cursor:pointer}
.ket{color:#b9b9bf;font-size:13px;margin:0}
.aktif{position:absolute;inset:0;display:none;align-items:flex-end;justify-content:center;background:rgba(10,10,10,.28);border:0;border-radius:0;width:100%;padding:0 0 14px}
.aktif span{background:#FFD60A;color:#0a0a0a;border-radius:12px;padding:12px 18px;font-size:14px;font-weight:700}
.sentuh .aktif{display:flex}.sentuh.hidup .aktif{display:none}
.lab.balon{padding:0;width:26px;height:26px;line-height:24px;text-align:center;border-radius:50%;border:1.5px solid #FFD60A;color:#FFD60A;font-size:14px;font-weight:700;background:#0a0a0a}
.lab.titik{font-size:13px}
output{min-width:4.6em;text-align:right;color:#FFD60A;font-weight:700;font-variant-numeric:tabular-nums}
.nilai b.awas{color:#ff7a70}
.dof{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;font-size:13px;color:#d6d6da}
.dof i{font-style:normal;padding:4px 10px;border-radius:8px;border:1px solid #45454b;color:#8f8f96;text-decoration:line-through}
.dof i.ada{background:#FFD60A;border-color:#FFD60A;color:#0a0a0a;font-weight:700;text-decoration:none}
.gulir{overflow-x:auto}
table{border-collapse:collapse;width:100%;min-width:440px;font-size:13.5px}
th,td{padding:8px 12px;text-align:left;border-bottom:1px solid #2a2a2e;color:#f5f5f5}
th{color:#b9b9bf;font-weight:600}td.k,th.k{text-align:right;font-variant-numeric:tabular-nums}
tbody tr{cursor:pointer}tbody tr:hover{background:#1c1c1f}tbody tr.nyala td{background:rgba(255,214,10,.14)}
[hidden]{display:none!important}
@media(max-width:560px){.grup{flex-wrap:wrap;gap:1px;background:#45454b;max-width:100%}.grup button{flex:1 1 auto}.grup button+button{border-left:0}.kendali{padding:14px}.nilai{left:8px;top:8px;padding:6px 9px;font-size:13px}.alat{right:8px;top:8px}.info{left:8px;right:8px;bottom:8px}}
`;

/* ── Pencahayaan studio ───────────────────────────────────────────── */
/* studio.webp = HDRI studio_small_01 (Poly Haven, CC0) 512 × 256, dinetralkan dan ditambah kotak lampu, disandikan (v / 60)^(1/4) per kanal. */
const NYARIS = new Float32Array(1), BIT = new Uint32Array(NYARIS.buffer);
function separuh(v) { NYARIS[0] = v; const x = BIT[0], e = (x >> 23 & 255) - 112; return e <= 0 ? 0 : Math.min(31743, (e << 10) | (x >> 13 & 1023)); }
async function muatStudio() {
  const g = new Image(); g.src = new URL('./studio.webp', import.meta.url).href; await g.decode();
  const c = document.createElement('canvas'); c.width = g.naturalWidth; c.height = g.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(g, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data, tabel = new Uint16Array(256), isi = new Uint16Array(d.length);
  for (let i = 0; i < 256; i++) tabel[i] = separuh((i / 255) ** 4 * 60);
  for (let y = 0; y < c.height; y++) for (let k = 0; k < c.width; k++) {
    const dari = (y * c.width + k) * 4, ke = ((c.height - 1 - y) * c.width + k) * 4;
    isi[ke] = tabel[d[dari]]; isi[ke + 1] = tabel[d[dari + 1]]; isi[ke + 2] = tabel[d[dari + 2]]; isi[ke + 3] = 15360;
  }
  return { isi, w: c.width, h: c.height };
}
const studio = await muatStudio().catch(() => null);
const SETENGAH = 1016, EQUIREKT = 303;         // T.HalfFloatType dan T.EquirectangularReflectionMapping (tidak diekspor pustaka)
/** Peta pantulan untuk satu perender: HDRI studio; ruang buatan bila berkasnya gagal dimuat. */
export function lingkungan(perender) {
  const pm = new T.PMREMGenerator(perender); let peta;
  if (studio) {
    const t = new T.DataTexture(studio.isi, studio.w, studio.h, T.RGBAFormat, SETENGAH, EQUIREKT);
    t.wrapS = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
    peta = pm.fromEquirectangular(t).texture; t.dispose();
  } else peta = pm.fromScene(new T.RoomEnvironment(), 0.03).texture;
  pm.dispose(); return peta;
}
/** Memasang pantulan studio pada adegan bersumbu Z ke atas. */
export function pasangStudio(adegan, peta, kuat = 0.72) {
  adegan.environment = peta; adegan.environmentRotation.set(Math.PI / 2, 0, 0); adegan.environmentIntensity = kuat * (studio ? 1 : 0.62);
}

/* ── Bahan dan bentuk ─────────────────────────────────────────────── */
/** Bintik halus acak berbenih: permukaan cat bubuk, karet, dan meja kerja. */
function teksturBintik(n, dasar, rentang, ulang, benih) {
  const d = new Uint8Array(n * n * 4); let a = benih; const acak = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  const kasar = Array.from({ length: n * n }, acak), di = (x, y) => kasar[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = (di(x, y) * 2 + di(x + 1, y) + di(x, y + 1) + di(x + 1, y + 1)) / 5, i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, dasar + (v - 0.5) * rentang)); d[i + 3] = 255;
  }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(ulang, ulang);
  t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
let gerinda = null, bintik = null;
/** Logam abu-abu netral. `mm: true` bila UV geometrinya bersatuan mm (hasil ekstrusi): permukaannya bergaris gerinda. */
export function logam(warna, o = {}) {
  const { mm, ...lain } = o;
  if (mm) gerinda = gerinda || teksturGerinda();
  return new T.MeshStandardMaterial({ color: warna, metalness: 1, roughness: mm ? 0.5 : 0.3, ...(mm ? { roughnessMap: gerinda, bumpMap: gerinda, bumpScale: 0.12 } : {}), ...lain });
}
/** Cat bubuk kuning Tema Premium: komponen yang bergerak atau yang sedang dibahas. */
export function kuning(o = {}) {
  const { mm, ...lain } = o;
  if (mm) bintik = bintik || teksturBintik(128, 128, 255, 1 / 24, 11);
  return new T.MeshPhysicalMaterial({ color: 0xf2a900, metalness: 0, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.3, ...(mm ? { bumpMap: bintik, bumpScale: 0.25 } : {}), ...lain });
}
export const ABU = { gelap: 0x55585c, dasar: 0x7d8187, sedang: 0x9a9da2, terang: 0xc9cbce };
export const perunggu = (o) => logam(0xb8863c, { roughness: 0.34, ...o });
export const bajaHitam = (o) => logam(0x4a4b4e, { roughness: 0.46, ...o });
export const karet = (o) => new T.MeshStandardMaterial({ color: 0x1a1a1b, metalness: 0, roughness: 0.82, ...o });
let mejaKerja = null;
/** Meja kerja gelap yang menerima bayangan. */
export function alas(ukuran) {
  mejaKerja = mejaKerja || teksturBintik(256, 190, 90, 1, 5);
  const t = mejaKerja.clone(); t.repeat.set(ukuran / 60, ukuran / 60); t.needsUpdate = true;
  return new T.Mesh(new T.PlaneGeometry(ukuran, ukuran), new T.MeshStandardMaterial({ color: 0x1d1d1f, metalness: 0, roughness: 0.95, roughnessMap: t, bumpMap: t, bumpScale: 0.3 }));
}

/** Ekstrusi ke +Z mulai z = 0; tepi ditumpulkan ke DALAM sehingga ukuran luar tetap persis. */
export function ekstrusi(bentuk, tebal, b = 0, ruas = 40) {
  const g = new T.ExtrudeGeometry(bentuk, b
    ? { depth: tebal - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: ruas }
    : { depth: tebal, bevelEnabled: false, curveSegments: ruas });
  if (b) g.translate(0, 0, b);
  return g;
}
/** Persegi panjang dari titik-titik, dengan lubang lingkaran [cx, cy, r]. */
export function poligon(titik, lubang = []) {
  const s = new T.Shape(); titik.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
  for (const [cx, cy, r] of lubang) { const h = new T.Path(); h.absarc(cx, cy, r, 0, PUTAR, true); s.holes.push(h); }
  return s;
}
export const persegi = (x0, y0, p, l, lubang) => poligon([[x0, y0], [x0 + p, y0], [x0 + p, y0 + l], [x0, y0 + l]], lubang);
export function cakram(r, lubang = []) {
  const s = new T.Shape(); s.absarc(0, 0, r, 0, PUTAR, false);
  for (const [cx, cy, q] of lubang) { const h = new T.Path(); h.absarc(cx, cy, q, 0, PUTAR, true); s.holes.push(h); }
  return s;
}
/** Benda putar mengelilingi sumbu Z dari profil [r, z]; `halus` untuk permukaan lengkung (bola). */
export function putaran(profil, halus = false, ruas = 56) {
  const pos = [], nor = [], n = profil.length;
  const arah = profil.slice(1).map(([r, z], i) => { const dr = r - profil[i][0], dz = z - profil[i][1], p = Math.hypot(dr, dz) || 1; return [dz / p, -dr / p]; });
  const di = (i, sisi) => {
    if (!halus) return arah[sisi];
    const a = arah[Math.max(0, i - 1)], b = arah[Math.min(n - 2, i)], x = a[0] + b[0], y = a[1] + b[1], p = Math.hypot(x, y) || 1; return [x / p, y / p];
  };
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < ruas; k++) {
    const t0 = k / ruas * PUTAR, t1 = (k + 1) / ruas * PUTAR;
    const v = (j, t, q) => { const [r, z] = profil[j]; pos.push(r * Math.cos(t), r * Math.sin(t), z); nor.push(q[0] * Math.cos(t), q[0] * Math.sin(t), q[1]); };
    const a = di(i, i), b = di(i + 1, i);
    if (profil[i][0] > 1e-9) { v(i, t0, a); v(i, t1, a); v(i + 1, t1, b); }
    if (profil[i + 1][0] > 1e-9) { v(i, t0, a); v(i + 1, t1, b); v(i + 1, t0, b); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  return g;
}
/** Silinder pejal sepanjang Z dari z0 setinggi h, dengan tepi sedikit ditumpulkan. */
export const silinder = (r, z0, h, b = Math.min(0.5, r * 0.08)) => putaran([[0, z0], [r - b, z0], [r, z0 + b], [r, z0 + h - b], [r - b, z0 + h], [0, z0 + h]]);
/** Busur profil bola berpusat z = 0, dari lintang a sampai b (radian). */
export const busurBola = (r, a, b, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [Math.max(0, r * Math.cos(t)), r * Math.sin(t)]; });
export const bola = (r) => putaran(busurBola(r, -Math.PI / 2, Math.PI / 2), true);

/* ── Garis ukur ───────────────────────────────────────────────────── */
const WARNA = { u: '#FFD60A', p: '#f5f5f5', a: '#a6a6ac', m: '#ff6a60' };
/** Pengumpul ruas garis; warna: u kuning, p putih, a abu-abu, m merah. */
class Garis {
  constructor() { this.pos = []; this.warna = []; }
  ruas(a, b, w = 'u') { this.pos.push(...a, ...b); this.warna.push(w); }
  putus(a, b, w = 'a', n = 14) {
    const di = (t) => a.map((v, i) => v + (b[i] - v) * t);
    for (let i = 0; i < n; i++) this.ruas(di(i / n), di((i + 0.6) / n), w);
  }
  /** Panah dari a ke b; `sisi` = arah lebar kepala panah. */
  panah(a, b, sisi, w = 'u', k = 5) {
    this.ruas(a, b, w);
    const d = a.map((v, i) => v - b[i]), p = Math.hypot(...d) || 1;
    for (const s of [1, -1]) this.ruas(b, b.map((v, i) => v + d[i] / p * k + sisi[i] * s * k * 0.45), w);
  }
  /** Garis ukur antara titik a dan b yang digeser sejauh vektor g (garis bantu ikut digambar). */
  ukur(a, b, g, w = 'u') {
    const p = Math.hypot(...g) || 1, a1 = a.map((v, i) => v + g[i]), b1 = b.map((v, i) => v + g[i]), lebih = g.map((v) => v / p * 3);
    this.ruas(a, a1.map((v, i) => v + lebih[i]), 'a'); this.ruas(b, b1.map((v, i) => v + lebih[i]), 'a');
    const sisi = g.map((v) => v / p), d = Math.hypot(...a1.map((v, i) => b1[i] - v)), k = Math.min(5, d * 0.3);
    this.panah(a1, b1, sisi, w, k); this.panah(b1, a1, sisi, w, k);
    return a1.map((v, i) => (v + b1[i]) / 2);
  }
  /** Busur berpanah di bidang (u, v) sekitar pusat c. */
  busur(c, u, v, r, a, b, w = 'u', dua = false) {
    const di = (t) => c.map((q, i) => q + r * (Math.cos(t) * u[i] + Math.sin(t) * v[i])), n = 28;
    for (let i = 0; i < n; i++) this.ruas(di(a + (b - a) * i / n), di(a + (b - a) * (i + 1) / n), w);
    const ujung = (t, s) => { const p = di(t), k = Math.min(5, r * 0.4) / r; for (const f of [1 - k * 0.45, 1 + k * 0.45]) this.ruas(p, c.map((q, i) => q + r * f * (Math.cos(t - s * k) * u[i] + Math.sin(t - s * k) * v[i])), w); };
    ujung(b, Math.sign(b - a)); if (dua) ujung(a, -Math.sign(b - a));
  }
}

/* ── Satu perender untuk semua peraga ─────────────────────────────── */
/* Peramban membatasi jumlah konteks WebGL per halaman, jadi semua peraga memakai satu konteks dan hasilnya
   disalin ke kanvas 2D masing-masing. */
let bersama = null;
function ambilPerender() {
  if (bersama) return bersama;
  const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });      // melempar galat bila WebGL tidak ada
  r.setPixelRatio(1); r.setScissorTest(true);
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 0.92;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const env = lingkungan(r);
  const ini = { r, env, w: 0, h: 0, pemakai: new Set() };
  r.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (bersama === ini) bersama = null; for (const f of ini.pemakai) f(); ini.pemakai.clear(); });
  return (bersama = ini);
}

const ISI = (spek) => `
<div class="akar">
  <div class="pentas">
    <div class="labels"></div>
    <div class="nilai"></div>
    <button type="button" class="aktif"><span>Ketuk untuk Mulai</span></button>
    <div class="alat">
      <button type="button" data-a="dekat" aria-label="Perbesar" title="Perbesar">+</button>
      <button type="button" data-a="jauh" aria-label="Perkecil" title="Perkecil">−</button>
      <button type="button" data-a="penuh" aria-label="Layar penuh" title="Layar penuh">⛶</button>
    </div>
    <div class="info" hidden><div></div></div>
  </div>
  <div class="kendali">
    ${spek.atas || ''}
    <div class="baris" data-geseran></div>
    <div class="baris">
      <span class="grup" role="group" aria-label="Pandangan">
        <button type="button" data-p="iso">Isometrik</button><button type="button" data-p="atas">Atas</button><button type="button" data-p="depan">Depan</button><button type="button" data-p="kanan">Kanan</button>
      </span>
      <button type="button" data-a="ukuran" aria-pressed="true">Ukuran</button>
      ${spek.jalan ? '<button type="button" data-a="jalan" aria-pressed="false"></button>' : ''}
      ${spek.sela || ''}
    </div>
    ${spek.bawah || ''}
    <p class="ket"></p>
  </div>
</div>`;

const ARAH = { iso: [1, -1, 1], atas: [0, -0.0001, 1], depan: [0, -1, 0.0001], kanan: [1, 0, 0.0001] };

/**
 * Memasang peraga 3D. spek:
 *   aria, ket            teks aksesibel dan keterangan bawah (string atau fungsi p)
 *   p                    keadaan awal {nama: angka}
 *   geseran              [{n, label, min, max, langkah, teks(v), tampil(p)}]
 *   benda                [{id, nama, info(p), mesh: [Mesh], pose(p, pos, q), dof: ['nama'], tampil(p)}]
 *   batas(p)             kotak {min, max} yang harus masuk bingkai
 *   garis(p, G), label(p), nilai(p)
 *   rem(p)               menjepit keadaan ke daerah yang sah; dipanggil setiap ada perubahan
 *   susun(p)             memperbarui geometri yang bergantung keadaan
 *   jalan: {nama, detik(p, dt)}
 *   skala                {nama: mm gerak per satuan} untuk tarikan (bawaan 1; sudut memakai jari-jari benda)
 *   siap(api, $)         memasang tombol tambahan
 * opsi.simbol: gambar acuan soal; angka, geseran, dan keterangan ukuran tidak ditampilkan.
 */
export function pasangPeraga(host, opsi, spek) {
  const mesin = ambilPerender();
  const bayang = host.shadowRoot || host.attachShadow({ mode: 'open' });
  bayang.innerHTML = `<style>${GAYA}</style>${ISI(spek)}`;
  const $ = (s) => bayang.querySelector(s), $$ = (s) => [...bayang.querySelectorAll(s)];
  const akar = $('.akar'), pentas = $('.pentas'), simbol = !!opsi.simbol;
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches, layarSentuh = matchMedia('(pointer: coarse)').matches;
  const kanvas = document.createElement('canvas'), ctx = kanvas.getContext('2d');
  kanvas.__tpMode = 'asli';   // garisnya sudah memakai palet tema; tanpa ini Tema Premium mengubah merah menjadi kuning
  kanvas.setAttribute('role', 'img'); kanvas.setAttribute('aria-label', spek.aria); pentas.prepend(kanvas);

  /* Adegan */
  const adegan = new T.Scene(); adegan.background = new T.Color(0x141416);
  pasangStudio(adegan, mesin.env);
  const kamera = new T.PerspectiveCamera(26, 1, 5, 6000); kamera.up.set(0, 0, 1);
  const p = { ...spek.p };
  const awal = spek.batas(p), pusat = new T.Vector3(...awal.min).add(new T.Vector3(...awal.max)).multiplyScalar(0.5);
  const jangkau = new T.Vector3(...awal.max).sub(new T.Vector3(...awal.min)).length() * 0.75, dasar = spek.lantai ?? 0;
  const lampu = new T.DirectionalLight(0xffffff, 2.3);
  lampu.position.set(pusat.x - jangkau * 0.25, pusat.y - jangkau * 0.8, pusat.z + jangkau * 1.4); lampu.target.position.copy(pusat); lampu.castShadow = true;
  lampu.shadow.mapSize.setScalar(layarSentuh ? 1024 : 2048); lampu.shadow.bias = -0.0004; lampu.shadow.normalBias = jangkau / 900; lampu.shadow.radius = 4;
  Object.assign(lampu.shadow.camera, { left: -jangkau, right: jangkau, top: jangkau, bottom: -jangkau, near: 1, far: jangkau * 3.2 });
  adegan.add(lampu, lampu.target);
  const lantai = alas(jangkau * 24); lantai.position.set(pusat.x, pusat.y, dasar - 0.3); lantai.receiveShadow = true; adegan.add(lantai);
  adegan.fog = { isFog: true, name: '', color: new T.Color(0x141416), near: 1, far: 2 };   // T.Fog tidak ada di berkas three ringkas; hanya lantai yang memudar ke latar, supaya tepinya tidak terlihat sebagai garis

  /* Benda: bahan disalin per benda supaya sorotan tidak menular */
  const benda = spek.benda.map((b) => {
    const g = new T.Group(), salin = new Map();
    for (const m of b.mesh) {
      if (!salin.has(m.material)) { const c = m.material.clone(); c.fog = false; salin.set(m.material, c); }
      m.material = salin.get(m.material); m.userData.id = b.id; if (m.castShadow !== null) m.castShadow = m.receiveShadow = true; g.add(m);
    }
    adegan.add(g); return { ...b, g, bahan: [...salin.values()] };
  });
  const per = Object.fromEntries(benda.map((b) => [b.id, b]));
  let ruasGaris = null;                                  // digambar di kanvas 2D supaya tebal dan tajam

  /* Keadaan */
  const st = { ukuran: true, jalan: false, sorot: null, pilih: null };
  let perlu = true, animasi = null, animKamera = null, labelIsi = [];
  const minta = () => { perlu = true; };
  const v1 = new T.Vector3(), v2 = new T.Vector3(), q1 = new T.Quaternion();
  const batasDof = Object.fromEntries((spek.geseran || []).map((g) => [g.n, g]));
  const jepit = () => { for (const g of spek.geseran || []) p[g.n] = g.putar ? ((p[g.n] - g.min) % (g.max - g.min) + (g.max - g.min)) % (g.max - g.min) + g.min : Math.min(g.max, Math.max(g.min, p[g.n])); spek.rem?.(p); };

  const wadahLabel = $('.labels');
  function pasangLabel(daftar) {
    while (wadahLabel.children.length < daftar.length) { const e = document.createElement('div'); wadahLabel.append(e); }
    [...wadahLabel.children].forEach((e, i) => {
      const l = daftar[i]; e.hidden = !l; if (!l) return;
      const k = 'lab ' + (l.k || ''); if (e.className !== k) e.className = k;
      if (e.dataset.t !== l.t) { e.dataset.t = l.t; e.innerHTML = l.t; }
    });
    labelIsi = daftar.map((l, i) => ({ ...l, e: wadahLabel.children[i] }));
  }
  function susun() {
    spek.susun?.(p);
    for (const b of benda) {
      b.g.visible = b.tampil ? b.tampil(p) : true;
      b.g.position.set(0, 0, 0); b.g.quaternion.identity(); b.pose?.(p, b.g.position, b.g.quaternion); b.g.updateMatrixWorld();
    }
    const G = new Garis(); if (st.ukuran) spek.garis?.(p, G);
    ruasGaris = G;
    pasangLabel((st.ukuran ? spek.label?.(p) : (spek.label?.(p) || []).filter((l) => l.tetap)) || []);
    const nilai = simbol ? [] : spek.nilai?.(p) || [], isi = nilai.map(([a, b, k]) => `<span>${a}</span><b class="${k || ''}">${b}</b>`).join('');
    if ($nilai.dataset.t !== isi) { $nilai.dataset.t = isi; $nilai.innerHTML = isi; $nilai.hidden = !isi; }
    for (const g of geseranEl) {
      g.el.hidden = !!(g.tampil && !g.tampil(p));
      const s = String(g.langkah >= 1 ? Math.round(p[g.n]) : p[g.n]); if (g.input.value !== s) g.input.value = s;
      const t = g.teks ? g.teks(p[g.n]) : String(Math.round(p[g.n])); if (g.out.textContent !== t) { g.out.textContent = t; g.input.setAttribute('aria-valuetext', t); }
    }
    spek.perbarui?.(p, $);
    const kt = typeof spek.ket === 'function' ? spek.ket(p) : spek.ket; if ($ket.dataset.t !== kt) { $ket.dataset.t = kt; $ket.innerHTML = kt; }
  }
  const $nilai = $('.nilai'), $ket = $('.ket'), $info = $('.info');

  /* Label diproyeksikan ke layar; yang bertabrakan dengan label lebih penting (lebih awal) disembunyikan. */
  function taruhLabel(w, h) {
    const terisi = [];
    for (const r of [$nilai, $('.alat')]) if (r.offsetWidth) terisi.push([r.offsetLeft, r.offsetTop, r.offsetLeft + r.offsetWidth, r.offsetTop + r.offsetHeight]);
    for (const l of labelIsi) {
      v1.set(...l.p).project(kamera);
      const lw = l.e.offsetWidth, lh = l.e.offsetHeight, px = (v1.x + 1) / 2 * w - lw / 2 + (l.dx || 0), py = (1 - v1.y) / 2 * h - lh / 2 + (l.dy || 0);
      const k = [px - 2, py - 1, px + lw + 2, py + lh + 1];
      const bentrok = k[0] < 0 || k[1] < 0 || k[2] > w || k[3] > h || terisi.some((o) => k[0] < o[2] && k[2] > o[0] && k[1] < o[3] && k[3] > o[1]);
      l.e.style.visibility = bentrok ? 'hidden' : 'visible'; l.e.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
      if (!bentrok) terisi.push(k);
    }
  }

  /* Kamera */
  const kendali = new T.OrbitControls(kamera, kanvas);
  kendali.enableDamping = !tenang; kendali.dampingFactor = 0.12; kendali.minDistance = jangkau * 0.5; kendali.maxDistance = jangkau * 9; kendali.enableZoom = false;
  kendali.addEventListener('change', minta);
  const tengah = (b) => new T.Vector3((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2);
  /** Jarak kamera terdekat yang masih memuat kotak batas dari arah tertentu. */
  function jarakPas(arah, b) {
    const c = kamera.clone(), t = tengah(b), sudut = [];
    for (const x of [b.min[0], b.max[0]]) for (const y of [b.min[1], b.max[1]]) for (const z of [b.min[2], b.max[2]]) sudut.push(new T.Vector3(x, y, z));
    let lo = 20, hi = 6000;
    for (let i = 0; i < 24; i++) {
      const j = (lo + hi) / 2; c.position.copy(arah).multiplyScalar(j).add(t); c.lookAt(t); c.updateMatrixWorld();
      if (sudut.every((s) => { v2.copy(s).project(c); return v2.z < 1 && Math.abs(v2.x) < 0.98 && Math.abs(v2.y) < 0.94; })) hi = j; else lo = j;
    }
    return hi;
  }
  function tuju(arah, langsung, kali = 1) {
    const b = spek.batas(p), t = tengah(b), pos = arah.clone().normalize().multiplyScalar(jarakPas(arah.clone().normalize(), b) * kali).add(t);
    if (langsung || tenang) { kamera.position.copy(pos); kendali.target.copy(t); kendali.update(); animKamera = null; } else animKamera = { mulai: performance.now(), p0: kamera.position.clone(), t0: kendali.target.clone(), p: pos, t };
    minta();
  }
  const pandang = (nama, langsung) => tuju(new T.Vector3(...((spek.arah || {})[nama] || ARAH[nama])), langsung);
  /** Menyesuaikan bingkai sesudah batas berubah; arah pandang dan perbesaran pengguna dipertahankan. */
  function pertahankan(ubah, langsung) {
    const arah = v1.copy(kamera.position).sub(kendali.target).clone(), jauh = arah.length(), kali = lebar ? jauh / jarakPas(arah.clone().normalize(), spek.batas(p)) : 1;
    ubah(); tuju(arah, langsung, Math.min(3, Math.max(0.35, kali)));
  }
  function zum(f) {
    v1.copy(kamera.position).sub(kendali.target);
    v1.setLength(Math.min(kendali.maxDistance, Math.max(kendali.minDistance, v1.length() * f))); kamera.position.copy(kendali.target).add(v1); minta();
  }
  const halus = (t) => 1 - (1 - t) ** 3;

  /* Mengubah keadaan */
  function atur(ubah, langsung = true) { animasi = null; pertahankan(() => { Object.assign(p, ubah); jepit(); }, langsung); }
  function menuju(ubah, lama = 600) {
    if (tenang) { atur(ubah); return; }
    animasi = { mulai: performance.now(), lama, dari: Object.fromEntries(Object.keys(ubah).map((k) => [k, p[k]])), ke: ubah }; minta();
  }
  function henti() { if (st.jalan) { st.jalan = false; tombolJalan(); } }
  const tombolJalan = () => { const t = $('[data-a=jalan]'); if (!t) return; t.textContent = st.jalan ? '⏸ Jeda' : `▶ ${spek.jalan.nama}`; t.setAttribute('aria-pressed', String(st.jalan)); };

  /* Tarikan: mencari perubahan DOF yang membawa titik terpegang ke kursor (kuadrat terkecil teredam). */
  const sinar = new T.Raycaster(), penunjuk = new T.Vector2();
  let tarik = null, cubit = 0; const jari = new Map();
  const arahkan = (e) => {
    const r = kanvas.getBoundingClientRect();
    penunjuk.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); sinar.setFromCamera(penunjuk, kamera);
  };
  const kena = () => sinar.intersectObjects(benda.filter((b) => b.g.visible).map((b) => b.g), true)[0] || null;
  const dofAktif = (b) => (simbol && spek.simbolDiam ? [] : (b.dof || []));
  function layarLokal(b, lokal) {
    v1.set(0, 0, 0); q1.identity(); b.pose?.(p, v1, q1); v2.copy(lokal).applyQuaternion(q1).add(v1).project(kamera);
    return [v2.x * kamera.aspect, v2.y];
  }
  function ikuti() {
    const { b, lokal } = tarik, dof = dofAktif(b), sk = dof.map((n) => (spek.skala || {})[n] || 1);
    for (let ulang = 0; ulang < 6; ulang++) {
      const [x, y] = layarLokal(b, lokal), rx = penunjuk.x * kamera.aspect - x, ry = penunjuk.y - y;
      if (Math.hypot(rx, ry) < 5e-4) break;
      const J = dof.map((n, i) => { const h = 0.02 / sk[i], a = p[n]; p[n] = a + h; const [x1, y1] = layarLokal(b, lokal); p[n] = a; return [(x1 - x) / 0.02, (y1 - y) / 0.02]; });
      let a = 0, c = 0, d = 0; for (const [u, v] of J) { a += u * u; c += u * v; d += v * v; }
      const l = 0.004 * (a + d) + 1e-12; a += l; d += l; const det = a * d - c * c, wx = (d * rx - c * ry) / det, wy = (a * ry - c * rx) / det;
      const langkah = J.map(([u, v]) => u * wx + v * wy), besar = Math.hypot(...langkah), maks = jangkau * 0.12, f = besar > maks ? maks / besar : 1;
      dof.forEach((n, i) => { p[n] += langkah[i] * f / sk[i]; }); jepit();
    }
    minta();
  }
  function mulaiTarik(e) {
    if (e.button !== undefined && e.button > 0) return;
    jari.set(e.pointerId, [e.clientX, e.clientY]);
    if (e.pointerType !== 'mouse' && !akar.classList.contains('hidup')) return;
    if (tarik) { if (jari.size === 2) { selesaiTarik(); cubit = jarakJari(); kendali.enabled = false; } return; }
    arahkan(e); hidupkan();
    const h = kena(); if (!h) { pilih(null); return; }
    const b = per[h.object.userData.id]; pilih(b.id); animKamera = null;
    if (!dofAktif(b).length) return;                       // komponen diam: tarikan memutar pandangan
    henti(); animasi = null;
    v1.set(0, 0, 0); q1.identity(); b.pose?.(p, v1, q1);
    tarik = { b, id: e.pointerId, lokal: h.point.clone().sub(v1).applyQuaternion(q1.clone().invert()) };
    kendali.enabled = false; kanvas.setPointerCapture(e.pointerId); kanvas.style.cursor = 'grabbing'; e.preventDefault();
  }
  const jarakJari = () => { const [a, b] = [...jari.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  function gerakTarik(e) {
    if (jari.has(e.pointerId)) jari.set(e.pointerId, [e.clientX, e.clientY]);
    if (cubit && jari.size === 2) { const j = jarakJari(); if (j > 0) { zum(cubit / j); cubit = j; } return; }
    if (!tarik) { if (e.pointerType === 'mouse' && !e.buttons) { arahkan(e); const h = kena(); sorot(h ? h.object.userData.id : null); } return; }
    if (e.pointerId === tarik.id) { arahkan(e); ikuti(); }
  }
  function selesaiTarik() {
    if (!tarik) return;
    const dof = dofAktif(tarik.b); tarik = null;
    for (const n of dof) { const g = batasDof[n]; if (g) p[n] = Math.round(p[n] / g.langkah) * g.langkah; }     // berhenti di langkah geseran
    jepit(); kendali.enabled = bolehPutar(); kanvas.style.cursor = '';
    const b = spek.batas(p), kini = kendali.target.distanceTo(tengah(b)); if (kini > 0.5) { const arah = kamera.position.clone().sub(kendali.target); tuju(arah, false, spek.batasTetap ? arah.length() / jarakPas(arah.clone().normalize(), b) : 1); }
    minta();
  }
  function lepasJari(e) {
    jari.delete(e.pointerId);
    if (cubit) { if (jari.size === 0) { cubit = 0; kendali.enabled = bolehPutar(); } return; }
    if (tarik && e.pointerId === tarik.id) selesaiTarik();
  }
  pentas.addEventListener('pointerdown', (e) => { if (e.target === kanvas) mulaiTarik(e); }, true);   // sebelum OrbitControls
  kanvas.addEventListener('pointermove', gerakTarik);
  for (const n of ['pointerup', 'pointercancel']) kanvas.addEventListener(n, lepasJari);
  kanvas.addEventListener('pointerleave', () => { if (!tarik) sorot(null); });

  /* Aktif/tidak: di layar sentuh halaman harus tetap bisa digulir sampai peraga diketuk. */
  akar.classList.toggle('sentuh', layarSentuh);
  const bolehPutar = () => !layarSentuh || akar.classList.contains('hidup');
  function hidupkan() { akar.classList.add('hidup'); kendali.enabled = !tarik; kendali.enableZoom = true; kanvas.style.touchAction = 'none'; }
  function matikan() { akar.classList.remove('hidup'); kendali.enableZoom = false; kendali.enabled = bolehPutar(); kanvas.style.touchAction = 'pan-y'; }
  $('.aktif').addEventListener('click', hidupkan);
  document.addEventListener('pointerdown', (e) => { if (!e.composedPath().includes(host)) matikan(); }, true);
  matikan();

  /* Sorot dan keterangan komponen */
  function sorot(id) { if (st.sorot === id) return; st.sorot = id; kanvas.style.cursor = id && dofAktif(per[id]).length ? 'grab' : ''; warnai(); }
  function pilih(id) { st.pilih = id; warnai(); }
  function warnai() {
    for (const b of benda) { const nyala = b.id === st.pilih ? 0.16 : b.id === st.sorot ? 0.09 : 0; for (const m of b.bahan) { if (!m.emissive || m.userData.tetap) continue; m.emissive.setHex(0xffd60a); m.emissiveIntensity = nyala; } }
    const b = per[st.sorot || st.pilih], info = b && (simbol ? '' : typeof b.info === 'function' ? b.info(p) : b.info); $info.hidden = !b;
    if (b) $info.firstElementChild.innerHTML = `<b>${b.nama}</b>${info ? ` · ${info}` : ''}`;
    spek.dipilih?.(st.sorot || st.pilih, $$); minta();
  }

  /* Kendali */
  const wadahGeser = $('[data-geseran]');
  const geseranEl = simbol ? [] : (spek.geseran || []).filter((g) => g.label).map((g) => {
    const el = document.createElement('label'); el.innerHTML = `<span>${g.label}</span><input type="range" min="${g.min}" max="${g.max}" step="${g.langkah}"><output></output>`;
    const input = el.querySelector('input'); input.setAttribute('aria-label', g.aria || g.label.replace(/<[^>]*>/g, '')); wadahGeser.append(el);
    input.addEventListener('input', () => { henti(); atur({ [g.n]: Number(input.value) }); });
    return { ...g, el, input, out: el.querySelector('output') };
  });
  if (!geseranEl.length) wadahGeser.hidden = true;
  if (simbol) $$('[data-angka]').forEach((e) => { e.hidden = true; });
  const aksi = {
    dekat: () => zum(0.85), jauh: () => zum(1 / 0.85),
    penuh: () => { if (document.fullscreenElement) document.exitFullscreen(); else akar.requestFullscreen?.().then(hidupkan).catch(() => {}); },
    jalan: () => { st.jalan = !st.jalan; animasi = null; waktu = performance.now(); tombolJalan(); minta(); },
    ukuran: () => { st.ukuran = !st.ukuran; $('[data-a=ukuran]').setAttribute('aria-pressed', String(st.ukuran)); minta(); },
  };
  if (!akar.requestFullscreen) $('[data-a=penuh]').hidden = true;
  if (!spek.garis) $('[data-a=ukuran]').hidden = true;
  akar.addEventListener('click', (e) => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.a) aksi[t.dataset.a]?.(); else if (t.dataset.p) pandang(t.dataset.p); });
  tombolJalan();

  /* Ukuran kanvas dan putaran gambar (hanya menggambar bila ada perubahan) */
  let lebar = 0, tinggi = 0, terlihat = true, waktu = 0, berhenti = false, rasio = 1;
  function ukur() {
    const w = pentas.clientWidth, h = pentas.clientHeight; if (!w || !h || (w === lebar && h === tinggi)) return;
    const pertama = !lebar, lama = kamera.aspect; rasio = Math.min(devicePixelRatio || 1, 2);
    const pasangUkuran = () => { lebar = w; tinggi = h; kamera.aspect = w / h; kamera.updateProjectionMatrix(); kanvas.width = Math.round(w * rasio); kanvas.height = Math.round(h * rasio); };
    if (pertama) { pasangUkuran(); pandang('iso', true); } else {
      if (Math.abs(lama - w / h) > 1e-3) pertahankan(pasangUkuran, true); else pasangUkuran();
      if (terlihat && !berhenti) tampilkan(); else minta();   // mengubah ukuran mengosongkan kanvas: gambar lagi sebelum layar dilukis
    }
  }
  function gambarGaris(W, H) {
    const { pos, warna } = ruasGaris, xy = [];
    for (let i = 0; i < pos.length; i += 3) { v1.set(pos[i], pos[i + 1], pos[i + 2]).project(kamera); xy.push((v1.x + 1) / 2 * W, (1 - v1.y) / 2 * H); }
    const coret = (pilih, tebal, gaya) => { ctx.beginPath(); warna.forEach((w, i) => { if (pilih && w !== pilih) return; const k = i * 4; ctx.moveTo(xy[k], xy[k + 1]); ctx.lineTo(xy[k + 2], xy[k + 3]); }); ctx.lineWidth = tebal * rasio; ctx.strokeStyle = gaya; ctx.stroke(); };
    ctx.lineCap = 'round'; coret(null, 4.4, 'rgba(8,8,8,.5)'); coret('a', 1.3, WARNA.a); for (const w of 'pmu') coret(w, 2, WARNA[w]);
  }
  function tampilkan() { perlu = false; susun(); gambar(); taruhLabel(lebar, tinggi); }
  function gambar() {
    const W = kanvas.width, H = kanvas.height, m = mesin;
    if (W > m.w || H > m.h) { m.w = Math.max(W, m.w); m.h = Math.max(H, m.h); m.r.setSize(m.w, m.h, false); }
    const jauh = kamera.position.distanceTo(kendali.target); adegan.fog.near = jauh * 1.5; adegan.fog.far = jauh * 5;
    m.r.setViewport(0, 0, W, H); m.r.setScissor(0, 0, W, H); m.r.render(adegan, kamera);
    ctx.drawImage(m.r.domElement, 0, m.h - H, W, H, 0, 0, W, H);
    gambarGaris(W, H);
  }
  const pengamat = new ResizeObserver(ukur); pengamat.observe(pentas);
  const mata = new IntersectionObserver((k) => { terlihat = k[k.length - 1].isIntersecting; if (!terlihat) matikan(); else { waktu = performance.now(); minta(); } }); mata.observe(pentas);
  function akhiri() { berhenti = true; pengamat.disconnect(); mata.disconnect(); opsi.gagal?.(); }
  mesin.pemakai.add(akhiri);
  function putaranGambar(t) {
    if (berhenti) return;
    requestAnimationFrame(putaranGambar);
    if (!terlihat || !lebar) return;
    if (st.jalan) { spek.jalan.detik(p, Math.min(0.5, Math.max(0, (t - waktu) / 1000))); waktu = t; jepit(); perlu = true; }
    if (animasi) {
      const k = Math.min(1, Math.max(0, (t - animasi.mulai) / animasi.lama)), h = halus(k), a = animasi;
      pertahankan(() => { for (const n in a.ke) p[n] = a.dari[n] + (a.ke[n] - a.dari[n]) * h; jepit(); }, true); if (k >= 1) animasi = null;
    }
    if (animKamera) {
      const k = Math.min(1, Math.max(0, (t - animKamera.mulai) / 450)), h = halus(k);
      kendali.target.lerpVectors(animKamera.t0, animKamera.t, h);
      const a = animKamera.p0.clone().sub(animKamera.t0), b = animKamera.p.clone().sub(animKamera.t), r = a.length() + (b.length() - a.length()) * h;
      kamera.position.copy(a.lerp(b, h).setLength(r)).add(kendali.target); perlu = true; if (k >= 1) animKamera = null;
    }
    if (kendali.enabled) kendali.update();
    if (!perlu) return;
    tampilkan();
  }
  const api = {
    p, st, benda: per, kamera, kendali, atur, menuju, pandang, henti, minta, pilih, akar, $, $$,
    /** Waktu CPU satu kali gambar (ms) dan jumlah segitiga; dipakai uji kinerja. */
    ukurGambar() { const t = performance.now(); susun(); gambar(); return { ms: performance.now() - t, ...mesin.r.info.render }; },
    /** Titik layar (piksel klien) untuk titik dunia; dipakai uji otomatis. */
    layar(x, y, z) { v1.set(x, y, z).project(kamera); const r = kanvas.getBoundingClientRect(); return [r.left + (v1.x + 1) / 2 * r.width, r.top + (1 - v1.y) / 2 * r.height]; },
  };
  jepit(); spek.siap?.(api); warnai(); ukur(); requestAnimationFrame(putaranGambar);
  return api;
}
