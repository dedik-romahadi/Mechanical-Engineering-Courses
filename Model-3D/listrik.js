/**
 * Pustaka peralatan listrik untuk peraga 3D Teknik Tenaga Listrik (Model-3D/ttl-NN.js), di atas benda.js.
 * Satu alat = daftar bagian [bahan, geometri]; geser() menempatkannya dan rakit() menyatukannya menjadi satu mesh per bahan.
 * Ukuran alat ditulis dalam cm (nilai khas), lalu diskalakan oleh pemakainya. Sumbu Z ke atas.
 */
import { T, PUTAR, logam, bajaHitam, perunggu, karet, kuning, kaca, mesh, revolusi, bidangBanyak, ekstrusi, kotakBulat } from './benda.js';

export * from './benda.js';

export const tepi = (host, x) => (host.clientWidth < 520 ? x : 0);                          // ruang label tambahan di layar ponsel
/** Di layar ponsel hanya baris nilai pilihan yang ditampilkan supaya panelnya tidak menutupi benda. */
export const ringkas = (host, baris, buang) => (host.clientWidth < 520 ? baris.filter((_, i) => !buang.includes(i)) : baris);
export const tombol = (nama, data, isi) => `<div class="baris"><span class="grup" role="group" aria-label="${nama}" data-${data}>${isi.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`;
/** Baris tombol: tombol ke-i memasang keadaan daftar[i]; cocok(p, i) menandai yang sedang berlaku. */
export const kelompok = (data, daftar, cocok) => ({
  perbarui(p, $) { for (const b of $(`[data-${data}]`)?.children || []) b.setAttribute('aria-pressed', String(cocok(p, Number(b.dataset.i)))); },
  siap(api) { api.$(`[data-${data}]`)?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur(daftar[Number(t.dataset.i)]); }); },
});

/* ── Bahan ── */
export const galvanis = (o) => logam(0xa9adb2, { roughness: 0.52, ...o }), alum = (o) => logam(0xc4c6ca, { roughness: 0.36, ...o });
export const semen = (warna = 0xb9bbbd, o = {}) => new T.MeshPhysicalMaterial({ color: warna, metalness: 0, roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.12, ...o });
const cat = (warna, o = {}) => new T.MeshPhysicalMaterial({ color: warna, metalness: 0, roughness: 0.48, clearcoat: 0.25, clearcoatRoughness: 0.3, ...o }), kusam = (warna) => new T.MeshStandardMaterial({ color: warna, metalness: 0, roughness: 0.92 });
export const BAHAN = {
  galv: galvanis, alum, baja: bajaHitam, inti: () => logam(0x74777c, { roughness: 0.44 }), porselen: () => semen(0x6a3a26), polimer: () => semen(0x90959b, { roughness: 0.5, clearcoat: 0.15 }), tembaga: () => perunggu({ color: 0xc47a48, roughness: 0.32 }),
  cat: () => cat(0xa3a8ad), catTua: () => cat(0x5a5f65), putih: () => cat(0xdcdcd8), beton: () => kusam(0x97968f), tanah: () => kusam(0x4b4a47), atap: () => kusam(0x7a4a3a), kayu: () => kusam(0x8a6a48), karet, kuning: () => kuning({ roughness: 0.4 }), nyala: () => cat(0xffd60a, { emissive: 0xffb000, emissiveIntensity: 0.55 }), serat: () => cat(0xb8772c, { roughness: 0.35, clearcoat: 0.6 }), kaca: () => kaca(0x9fb4c4, 0.28),
};

/* ── Geometri ── */
const kurang = (a, b) => a.map((v, i) => v - b[i]), silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const satuan = (a) => { const p = Math.hypot(...a) || 1; return a.map((v) => v / p); }, titik = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const jadi = (pos, nor) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g; };
/** Menyatukan geometri besar (posisi dan normal) tanpa menyebar larik ke tumpukan panggilan. */
export function gabung(daftar) {
  const d = daftar.map((g) => (g.index ? g.toNonIndexed() : g)), n = d.reduce((a, g) => a + g.attributes.position.array.length, 0), pos = new Float32Array(n), nor = new Float32Array(n);
  let i = 0; for (const g of d) { pos.set(g.attributes.position.array, i); nor.set(g.attributes.normal.array, i); i += g.attributes.position.array.length; }
  return jadi(pos, nor);
}
/** Batang bersisi `sisi` sepanjang titik-titik; `rata` dengan sisi 4 untuk batang siku, selain itu pipa halus. */
export function pipa(ttk, r, sisi = 14, rata = false) {
  const pos = [], nor = [], n = ttk.length; let u = null;
  const cincin = ttk.map((c, i) => {
    const t = satuan(kurang(ttk[Math.min(i + 1, n - 1)], ttk[Math.max(i - 1, 0)]));
    if (!u) u = satuan(silang(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    u = satuan(u.map((v, k) => v - titik(u, t) * t[k])); const w = silang(t, u);
    return { c, t, d: Array.from({ length: sisi }, (_, j) => { const a = (j + 0.5) / sisi * PUTAR; return u.map((v, k) => v * Math.cos(a) + w[k] * Math.sin(a)); }) };
  });
  const di = (q, j) => q.c.map((v, k) => v + r * q.d[j][k]);
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < sisi; j++) {
    const a = cincin[i], b = cincin[i + 1], l = (j + 1) % sisi, m = rata ? satuan(a.d[j].map((v, k) => v + a.d[l][k])) : null;
    for (const [q, k] of [[a, j], [a, l], [b, l], [a, j], [b, l], [b, j]]) { pos.push(...di(q, k)); nor.push(...(m || q.d[k])); }
  }
  for (const [q, s] of [[cincin[0], -1], [cincin[n - 1], 1]]) for (let j = 0; j < sisi; j++) {
    const l = (j + 1) % sisi; for (const v of [q.c, di(q, s > 0 ? j : l), di(q, s > 0 ? l : j)]) { pos.push(...v); nor.push(...q.t.map((x) => x * s)); }
  }
  return jadi(pos, nor);
}
/** Batang siku/kanal bersisi datar dari a ke b, lebar w. */
export const batang = (a, b, w) => pipa([a, b], w * 0.707, 4, true);
export const heliks = (R, fase, lay, x0, x1, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n, a = fase + x / lay * PUTAR; return [x, R * Math.cos(a), R * Math.sin(a)]; });
/** Satu lapis kawat terpilin sepanjang X: jumlah kawat, jari-jari lapis R, jari-jari kawat r, langkah pilin (tanda = arah). */
export const lapis = (jumlah, R, r, lay, x0, x1, sisi = 14, ruas = 26) => gabung(Array.from({ length: jumlah }, (_, i) => pipa(heliks(R, i / jumlah * PUTAR, lay, x0, x1, ruas), r, sisi)));
/** Titik-titik penghantar lentur dari a ke b yang melendut sejauh s di tengah. */
export const lentur = (a, b, s, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return a.map((v, k) => v + (b[k] - v) * t - (k === 2 ? 4 * s * t * (1 - t) : 0)); });
export const kawat = (a, b, s, r = 1, sisi = 8) => pipa(lentur(a, b, s), r, sisi);
/** Balok bersudut tajam dari pojok ke pojok. */
export function dus(x0, y0, z0, x1, y1, z1) {
  const v = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0], m = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]].map((f) => f.map(v));
  const g = bidangBanyak(m); return jadi(g.attributes.position.array, g.attributes.normal.array);
}
/** Balok berpusat (x, y), alas z, ukuran w × d × h, sudut tegak dibulatkan f. */
export function balok(x, y, z, w, d, h, f = 0) { if (!f) return dus(x - w / 2, y - d / 2, z, x + w / 2, y + d / 2, z + h); const g = ekstrusi(kotakBulat(-w / 2, -d / 2, w, d, f, [], false, 5), h, Math.min(1, f * 0.3)); g.translate(x, y, z); return g; }
export const tabung = (x, y, z, r, h, ruas = 32) => { const g = revolusi([[0, z], [r, z], [r, z + h], [0, z + h]], PUTAR, ruas); g.translate(x, y, 0); return g; };
export const kerucut = (x, y, z, r0, r1, h, ruas = 28) => { const g = revolusi([[0, z], [r0, z], [r1, z + h], [0, z + h]], PUTAR, ruas); g.translate(x, y, 0); return g; };
/** Badan isolator bersirip: jari-jari batang r, sirip R (selang-seling R dan 0,82R), n sirip, tegak dari z setinggi h. */
export function sirip(x, y, z, r, R, h, n, ruas = 20) {
  const q = [[0, z], [r, z]], d = h / n;
  for (let i = 0; i < n; i++) { const a = z + d * i, k = i % 2 ? r + (R - r) * 0.72 : R; q.push([r, a + d * 0.18], [k, a + d * 0.34], [k, a + d * 0.46], [r, a + d * 0.86]); }
  q.push([r, z + h], [0, z + h]); const g = revolusi(q, PUTAR, ruas); g.translate(x, y, 0); return g;
}
/** Memutar geometri: sumbu Z menjadi sumbu X (keX) atau sumbu Y (keY). */
export const keX = (g) => { g.rotateY(Math.PI / 2); return g; }, keY = (g) => { g.rotateX(-Math.PI / 2); return g; };

/* ── Menyusun ── */
/** Salinan bagian yang diskalakan s, diputar az radian mengelilingi Z, lalu dipindah ke (x, y, z). */
export const geser = (bagian, x = 0, y = 0, z = 0, az = 0, s = 1) => bagian.map(([k, g]) => { const c = g.clone(); if (s !== 1) c.scale(s, s, s); if (az) c.rotateZ(az); c.translate(x, y, z); return [k, c]; });
/** Bagian → satu mesh per bahan. ubah = {bahan: fungsi bahan pengganti}. */
export function rakit(bagian, ubah = {}) {
  const per = new Map(); for (const [k, g] of bagian) { if (!per.has(k)) per.set(k, []); per.get(k).push(g); }
  return [...per].map(([k, g]) => mesh(gabung(g), (ubah[k] || BAHAN[k])()));
}

/* ── Peralatan (cm) ── */
/** Rangka penyangga baja kisi setinggi h, lebar w. */
export function rangka(h, w, b = 4) {
  const g = [], q = [[-w / 2, -w / 2], [w / 2, -w / 2], [w / 2, w / 2], [-w / 2, w / 2]], n = Math.max(1, Math.round(h / (w * 1.4)));
  q.forEach(([x, y], i) => { const [u, v] = q[(i + 1) % 4]; g.push(batang([x, y, 0], [x, y, h], b)); for (let k = 0; k < n; k++) { const a = h * k / n, c = h * (k + 1) / n; g.push(batang(k % 2 ? [u, v, a] : [x, y, a], k % 2 ? [x, y, c] : [u, v, c], b * 0.6)); } g.push(batang([x, y, h - b / 2], [u, v, h - b / 2], b)); });
  return [['galv', gabung(g)], ['beton', balok(0, 0, -8, w * 1.7, w * 1.7, 10)]];
}
/** Tiang beton bulat meruncing. */
export const tiang = (h, r0 = 17, r1 = 9.5) => [['beton', kerucut(0, 0, 0, r0, r1, h, 32)]];
/** Trafo distribusi 20 kV/400 V berpendingin minyak: tangki bersirip, 3 bushing TM (arah −Y) dan 4 bushing TR (arah +Y). */
export function trafoDistribusi() {
  const p = [['cat', balok(0, 0, 14, 92, 44, 84, 4)], ['cat', balok(0, 0, 98, 104, 56, 5, 3)], ['baja', balok(-34, 0, 0, 8, 64, 14)], ['baja', balok(34, 0, 0, 8, 64, 14)]], s = [];
  for (let i = 0; i < 15; i++) for (const d of [-1, 1]) s.push(dus(-42 + i * 6 - 0.9, d > 0 ? 22 : -36, 22, -42 + i * 6 + 0.9, d > 0 ? 36 : -22, 90));
  for (let i = 0; i < 6; i++) for (const d of [-1, 1]) s.push(dus(d > 0 ? 46 : -58, -15 + i * 6 - 0.9, 22, d > 0 ? 58 : -46, -15 + i * 6 + 0.9, 90));
  p.push(['cat', gabung(s)], ['catTua', balok(0, 0, 103, 24, 14, 7, 2)], ['baja', tabung(44, 16, 103, 5, 13, 20)]);
  for (const x of [-30, 0, 30]) p.push(['porselen', sirip(x, -14, 103, 3.6, 8, 30, 5)], ['tembaga', tabung(x, -14, 133, 1.4, 6, 12)]);
  for (const x of [-30, -10, 10, 30]) p.push(['porselen', sirip(x, 16, 103, 2.6, 4.6, 10, 2, 18)], ['tembaga', tabung(x, 16, 113, 1.6, 6, 12)]);
  return p;
}
export const TRAFO_D = { tm: [-30, 0, 30].map((x) => [x, -14, 138]), tr: [-30, -10, 10, 30].map((x) => [x, 16, 118]) };
/** Fuse cut-out: isolator miring pada penyangga; engsel bawah di titik asal, tabung lebur ke atas-depan (−Y). [tetap, tabung]. */
export function cutOut() {
  const iso = sirip(0, 0, -4, 3, 7.5, 44, 7), g = [['polimer', iso], ['galv', batang([0, 0, 18], [0, 16, 18], 4)], ['galv', batang([0, 0, 40], [0, -13, 40], 3)], ['galv', batang([0, 0, -2], [0, -13, -2], 3)], ['tembaga', dus(-2.2, -15, 38.6, 2.2, -10, 41.4)], ['tembaga', dus(-3, -15, -4, 3, -11, -1)]];
  return [g, [['serat', tabung(0, 0, 3, 1.9, 32, 18)], ['tembaga', tabung(0, 0, 0, 2.4, 4, 18)], ['tembaga', tabung(0, 0, 34, 2.6, 4, 18)], ['galv', batang([0, -2, 36], [0, -8, 36], 1.4)]]];
}
/** Arester oksida logam: badan polimer bersirip, terminal atas, kaki, dan penghitung/putus di bawah. */
export const arester = (h = 34, r = 3.4, R = 7.5, n = 7) => [['polimer', sirip(0, 0, 4, r, R, h, n)], ['alum', tabung(0, 0, h + 4, r * 0.9, 3.4, 18)], ['tembaga', tabung(0, 0, h + 7.4, 1.1, 5, 12)], ['alum', tabung(0, 0, 0, r * 1.1, 4, 18)]];
/** Kotak hubung bagi tegangan rendah (PHB-TR) berpintu dua, menghadap −Y. */
export const phb = (w = 90, d = 45, h = 110) => [['cat', balok(0, 0, 0, w, d, h, 3)], ['cat', balok(0, -1, h, w + 8, d + 10, 4, 2)], ['catTua', dus(-0.6, -d / 2 - 0.8, 6, 0.6, -d / 2, h - 6)], ['catTua', dus(-w / 2 + 5, -d / 2 - 0.7, h - 22, -8, -d / 2, h - 14)], ['catTua', dus(8, -d / 2 - 0.7, h - 22, w / 2 - 5, -d / 2, h - 14)], ['baja', dus(4, -d / 2 - 3, h * 0.44, 7, -d / 2, h * 0.58)]];
/** Trafo daya gardu induk: tangki, radiator dua sisi, konservator, 3 bushing tinggi (−X) dan 3 bushing rendah (+X). */
export function trafoDaya() {
  const p = [['cat', balok(0, 0, 40, 330, 190, 250, 10)], ['cat', balok(0, 0, 290, 350, 210, 12, 6)], ['baja', dus(-150, -80, 14, 150, -60, 40)], ['baja', dus(-150, 60, 14, 150, 80, 40)], ['beton', balok(0, 0, 0, 460, 420, 14)]], s = [];
  for (const d of [-1, 1]) for (let i = 0; i < 17; i++) s.push(dus(-136 + i * 17 - 3, d > 0 ? 110 : -190, 66, -136 + i * 17 + 3, d > 0 ? 190 : -110, 270));
  for (const d of [-1, 1]) for (const z of [80, 256]) s.push(keX(tabung(-z, d * 130, -140, 7, 280, 14)));
  p.push(['cat', gabung(s)], ['cat', keY(tabung(110, -375, -95, 34, 190, 32))], ['baja', batang([110, -70, 300], [110, -70, 345], 9)], ['baja', batang([110, 70, 300], [110, 70, 345], 9)], ['baja', pipa([[40, 0, 300], [70, 0, 330], [84, 0, 350]], 6, 12)]);
  for (const y of [-70, 0, 70]) p.push(['cat', tabung(-110, y, 300, 15, 26, 24)], ['porselen', sirip(-110, y, 326, 9, 17, 140, 13)], ['alum', tabung(-110, y, 466, 4, 18, 14)]);
  for (const y of [-55, 0, 55]) p.push(['porselen', sirip(20, y, 302, 6, 11, 44, 5)], ['alum', tabung(20, y, 346, 3, 12, 12)]);
  return p;
}
export const TRAFO_G = { tinggi: [-70, 0, 70].map((y) => [-110, y, 482]), rendah: [-55, 0, 55].map((y) => [20, y, 356]) };
/** Menara kisi (m × s), sama bentuknya dengan peraga Modul 8. lengan: [[z, sisi, jarak ujung], …] ke arah X. */
export function menaraKisi({ dasar, atas, pinggang, lengan, tebal, puncak, tinggi, w }, s) {
  const g = [], B = (a, b, k = 1) => g.push(batang(a.map((v) => v * s), b.map((v) => v * s), w * k * s));
  const lebar = (z) => (z < pinggang ? dasar + (atas - dasar) * z / pinggang : atas), sudut = (z) => { const q = lebar(z); return [[-q, -q, z], [q, -q, z], [q, q, z], [-q, q, z]]; };
  const lantai = [0]; while (lantai.at(-1) < pinggang - 0.6 * lebar(lantai.at(-1))) lantai.push(Math.min(pinggang, lantai.at(-1) + Math.max(1.5, 1.9 * lebar(lantai.at(-1)))));
  lantai[lantai.length - 1] = pinggang; const ruas = Math.max(2, Math.round((puncak - pinggang) / (2 * atas))); for (let i = 1; i <= ruas; i++) lantai.push(pinggang + (puncak - pinggang) * i / ruas);
  for (let i = 0; i + 1 < lantai.length; i++) { const a = sudut(lantai[i]), b = sudut(lantai[i + 1]); for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; B(a[k], b[k], 1.7); B(a[k], b[l]); B(a[l], b[k]); if (i) B(a[k], a[l]); } }
  const p = sudut(puncak); for (let k = 0; k < 4; k++) { B(p[k], p[(k + 1) % 4]); B(p[k], [0, 0, tinggi], 1.3); }
  for (const [z, sisi, x] of lengan) {
    const u = [sisi * x, 0, z], a = [[sisi * atas, -atas, z], [sisi * atas, atas, z]], c = a.map(([q, y]) => [q, y, z + tebal]), di = (v, t) => v.map((q, i) => q + (u[i] - q) * t);
    for (const v of a) B(v, u, 1.4); for (const v of c) B(v, u, 1.2); B(a[0], a[1]); B(c[0], c[1]);
    for (const t of [0.33, 0.66]) { B(di(a[0], t), di(a[1], t)); for (const k of [0, 1]) B(di(a[k], t), di(c[k], t)); }
  }
  return gabung(g);
}
/** Rentengan isolator piring sederhana: n piring sepanjang p, puncak di z = 0, jari-jari r. */
export const rantai = (n, p, r) => { const d = p / n, q = []; for (let i = 0; i < n; i++) q.push([r * 0.3, -d * i - d * 0.1], [r, -d * i - d * 0.55], [r * 0.95, -d * i - d * 0.7], [r * 0.25, -d * i - d * 0.72]); return revolusi([[0, -p], ...[...q].reverse(), [0, 0]], PUTAR, 20); };
