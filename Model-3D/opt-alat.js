/**
 * Bentuk bersama peraga 3D Optimalisasi dan Automasi (Model-3D/opt-NN.js): bearing 6205 dengan kinematikanya, rumah bearing,
 * akselerometer, kabel, dan layar pemantau. Satuan mm, sumbu Z ke atas; bearing dan rumahnya bersumbu Y menghadap pembaca.
 */
import { T, PUTAR, ribuan, logam, mesh, kotakBulat, ekstrusi, poligon, persegi, cakram, silinder, revolusi } from './benda.js';

/** Angka bergaya Indonesia tanpa desimal nol: 30 (bukan 30,00), 107,5. */
export const angka = (v, d = 0) => { const t = ribuan(v, d), u = t.includes(',') ? t.replace(/0+$/, '').replace(/,$/, '') : t; return u === '-0' ? '0' : u.replace(/^-/, '−'); };
export const tepi = (host, x) => (host.clientWidth < 520 ? x : 0);                  // ruang label tambahan di layar ponsel
/** Di layar ponsel baris nilai bernomor `buang` disembunyikan supaya panelnya tidak menutupi benda. */
export const ringkas = (host, baris, buang) => (host.clientWidth < 520 ? baris.filter((_, i) => !buang.includes(i)) : baris);
export const tombol = (nama, data, isi) => `<div class="baris"><span class="grup" role="group" aria-label="${nama}" data-${data}>${isi.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`;
/** Baris tombol: tombol ke-i memasang keadaan daftar[i]; cocok(p, i) menandai yang sedang berlaku. */
export const kelompok = (data, daftar, cocok) => ({
  perbarui(p, $) { for (const b of $(`[data-${data}]`)?.children || []) b.setAttribute('aria-pressed', String(cocok(p, Number(b.dataset.i)))); },
  siap(api) { api.$(`[data-${data}]`)?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) { api.henti(); api.atur(daftar[Number(t.dataset.i)]); } }); },
});

/* ── Bahan ── */
export const baja = (o) => logam(0xa4a7ac, { roughness: 0.36, ...o });
export const bajaKilap = (o) => logam(0xd2d4d8, { roughness: 0.16, ...o });
export const bajaGelap = (o) => logam(0x65686d, { roughness: 0.44, ...o });
export const cat = (warna = 0x4c4f54, o = {}) => new T.MeshPhysicalMaterial({ color: warna, metalness: 0, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4, ...o });
/** Merah: cacat atau batas yang terlampaui. */
export const merah = (o = {}) => new T.MeshStandardMaterial({ color: 0xe0382c, metalness: 0, roughness: 0.5, ...o });
/** Bahan bercahaya untuk layar dan lampu; warnanya tidak berubah saat benda disorot. */
export const nyala = (warna, kuat = 1, o = {}) => { const m = new T.MeshStandardMaterial({ color: 0x050505, emissive: warna, emissiveIntensity: kuat, metalness: 0, roughness: 0.6, ...o }); m.userData.tetap = true; return m; };

/* ── Pembentuk ── */
const satuan = (v) => { const p = Math.hypot(...v) || 1; return v.map((x) => x / p); }, silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const jadi = (pos, nor) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g; };
/** Menyatukan geometri (posisi dan normal) tanpa menyebar larik ke tumpukan panggilan. */
export function gabung(daftar) {
  const d = daftar.map((g) => (g.index ? g.toNonIndexed() : g)), n = d.reduce((a, g) => a + g.attributes.position.array.length, 0), pos = new Float32Array(n), nor = new Float32Array(n);
  let i = 0; for (const g of d) { pos.set(g.attributes.position.array, i); nor.set(g.attributes.normal.array, i); i += g.attributes.position.array.length; }
  return jadi(pos, nor);
}
export const pindah = (g, x = 0, y = 0, z = 0) => { g.translate(x, y, z); return g; };
export const keX = (g) => { g.rotateY(Math.PI / 2); return g; };                    // sumbu Z → sumbu X
export const keY = (g) => { g.rotateX(-Math.PI / 2); return g; };                   // sumbu Z → sumbu Y
/** Ekstrusi gambar tampak depan (x, z) setebal t, berpusat di y. */
export const tegak = (bentuk, t, y = 0, b = 0) => { const g = ekstrusi(bentuk, t, b); g.rotateX(Math.PI / 2); g.translate(0, y + t / 2, 0); return g; };
/** Balok bersudut tumpul: pusat alas (x, y), dari z0 setinggi h. */
export const balok = (x, y, z0, a, b, h, f = 2, tumpul = 0.6) => pindah(ekstrusi(kotakBulat(-a / 2, -b / 2, a, b, f), h, tumpul), x, y, z0);
/** Kepala baut segi enam, jarak antarsisi s. */
export const segiEnam = (s, h, b = 0.4) => ekstrusi(poligon(Array.from({ length: 6 }, (_, i) => [s / Math.sqrt(3) * Math.cos(i * Math.PI / 3), s / Math.sqrt(3) * Math.sin(i * Math.PI / 3)])), h, b);
/** Pipa bulat sepanjang titik-titik. */
export function pipa(ttk, r, sisi = 14) {
  const pos = [], nor = [], n = ttk.length; let u = null;
  const cincin = ttk.map((c, i) => {
    const a = ttk[Math.min(i + 1, n - 1)], b = ttk[Math.max(i - 1, 0)], t = satuan(a.map((v, k) => v - b[k]));
    if (!u) u = satuan(silang(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const p = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = satuan(u.map((v, k) => v - p * t[k])); const w = silang(t, u);
    return { c, t, d: Array.from({ length: sisi }, (_, j) => { const q = j / sisi * PUTAR; return u.map((v, k) => v * Math.cos(q) + w[k] * Math.sin(q)); }) };
  });
  const di = (q, j) => q.c.map((v, k) => v + r * q.d[j][k]);
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < sisi; j++) { const a = cincin[i], b = cincin[i + 1], l = (j + 1) % sisi; for (const [q, k] of [[a, j], [a, l], [b, l], [a, j], [b, l], [b, j]]) { pos.push(...di(q, k)); nor.push(...q.d[k]); } }
  for (const [q, s] of [[cincin[0], -1], [cincin[n - 1], 1]]) for (let j = 0; j < sisi; j++) { const l = (j + 1) % sisi; for (const v of [q.c, di(q, s > 0 ? j : l), di(q, s > 0 ? l : j)]) { pos.push(...v); nor.push(...q.t.map((x) => x * s)); } }
  return jadi(pos, nor);
}
/** Kabel lentur melalui titik-titik kendali (Catmull-Rom). */
export function kabel(k, r = 1.4, ruas = 12) {
  const t = [], q = [k[0], ...k, k[k.length - 1]];
  for (let i = 1; i + 2 < q.length; i++) for (let j = 0; j < ruas; j++) { const u = j / ruas; t.push([0, 1, 2].map((s) => 0.5 * (2 * q[i][s] + (q[i + 1][s] - q[i - 1][s]) * u + (2 * q[i - 1][s] - 5 * q[i][s] + 4 * q[i + 1][s] - q[i + 2][s]) * u * u + (3 * q[i][s] - q[i - 1][s] - 3 * q[i + 1][s] + q[i + 2][s]) * u ** 3))); }
  t.push(k[k.length - 1]); return pipa(t, r, 10);
}
/** Garis tipis di bidang tegak y = tetap yang menghadap −Y (jejak sinyal pada layar): titik [x, z]. */
export function pita(ttk, w, y) {
  const pos = [], nor = [];
  for (let i = 0; i + 1 < ttk.length; i++) {
    const [x0, z0] = ttk[i], [x1, z1] = ttk[i + 1], p = Math.hypot(x1 - x0, z1 - z0) || 1, a = -(z1 - z0) / p * w / 2, b = (x1 - x0) / p * w / 2, e = (x1 - x0) / p * w / 3, f = (z1 - z0) / p * w / 3;
    const A = [x0 + a - e, y, z0 + b - f], B = [x0 - a - e, y, z0 - b - f], C = [x1 - a + e, y, z1 - b + f], D = [x1 + a + e, y, z1 + b + f];
    for (const v of [A, B, C, A, C, D]) { pos.push(...v); nor.push(0, -1, 0); }
  }
  return jadi(pos, nor);
}
/** Titik-titik bulat pada layar. */
export const bintik = (ttk, r, y) => { const pos = [], nor = []; for (const [x, z] of ttk) for (let k = 0; k < 12; k++) { const a = k / 12 * PUTAR, b = (k + 1) / 12 * PUTAR; pos.push(x, y, z, x + r * Math.cos(a), y, z + r * Math.sin(a), x + r * Math.cos(b), y, z + r * Math.sin(b)); nor.push(0, -1, 0, 0, -1, 0, 0, -1, 0); } return jadi(pos, nor); };

/* ── Bearing 6205: n = 9 bola, d = 7,94 mm, D = 39,04 mm, α = 0° ── */
export const B6205 = { n: 9, d: 7.94, D: 39.04 };
const RASIO = B6205.d / B6205.D;
/** Orde (kelipatan putaran poros) keempat frekuensi khas, Persamaan (4) Modul 7 dengan α = 0. */
export const ORDE = { BPFO: B6205.n / 2 * (1 - RASIO), BPFI: B6205.n / 2 * (1 + RASIO), BSF: B6205.D / (2 * B6205.d) * (1 - RASIO ** 2), FTF: (1 - RASIO) / 2 };
/** Sudut sangkar dan sudut putar bola mutlak saat poros berputar θ (menggelinding tanpa slip di cincin luar diam). */
export const gerak = (th) => ({ sangkar: th * ORDE.FTF, bola: th * (ORDE.FTF - ORDE.BSF) });
const RB = B6205.d / 2, RP = B6205.D / 2, G = RB + 0.12;                             // G = jari-jari alur lintasan
/** Alur lintasan: titik [r, y] dari y = a ke b; tanda s = +1 cincin luar, −1 cincin dalam. */
const alur = (s, a, b, bahu) => { const q = (u) => RP + s * Math.sqrt(Math.max(0, G * G - u * u)), t = []; for (let i = 0; i <= 14; i++) { const u = a + (b - a) * i / 14; t.push([s > 0 ? Math.max(bahu, q(u)) : Math.min(bahu, q(u)), u]); } return t; };
/** Cincin bersumbu Y; belah = separuh yang menghadap pembaca (y < 0) dibuang supaya bola dan lintasannya terlihat. */
function cincin(profil, balikArah) { return keY(revolusi(balikArah ? [...profil].reverse() : profil, PUTAR, 112)); }
// keY memetakan z → +y sehingga profil ditulis langsung sebagai [r, y].
export function cincinLuar(belah, ruasB = 7.5) { const a = belah ? 0 : -ruasB, L = alur(1, Math.max(a, -4), 4, 21.9); return cincin([[26, a], [26, ruasB - 0.6], [25.4, ruasB], [21.9, ruasB], ...L.reverse(), ...(belah ? [] : [[21.9, a]])]); }
export function cincinDalam(belah, ruasB = 7.5) { const a = belah ? 0 : -ruasB, L = alur(-1, Math.max(a, -4), 4, 17.1); return cincin([[12.5, a], ...(belah ? [] : [[17.1, a]]), ...L, [17.1, ruasB], [13.1, ruasB], [12.5, ruasB - 0.6]]); }
/** Sangkar kuningan: jembatan di antara bola, disatukan cincin di belakang bola. */
export function sangkar() {
  const n = B6205.n, r0 = 17.75, r1 = 21.3, k = RB + 0.14, g = [];
  for (let i = 0; i < n; i++) {
    const t = [], batas = (r) => Math.acos((r * r + RP * RP - k * k) / (2 * r * RP)), e = PUTAR / n, a0 = i * e;
    for (let j = 0; j <= 10; j++) { const r = r1 + (r0 - r1) * j / 10; t.push([r, a0 + e - batas(r)]); }
    for (let j = 0; j <= 10; j++) { const r = r0 + (r1 - r0) * j / 10; t.push([r, a0 + batas(r)]); }
    const A = t[t.length - 1][1], Z = t[0][1]; for (let j = 1; j < 8; j++) t.push([r1, A + (Z - A) * j / 8]);
    const s = t.slice(0, 11), m = t.slice(11), P = s[10][1], Q = m[0][1], sela = []; for (let j = 1; j < 8; j++) sela.push([r0, P + (Q - P) * j / 8]);
    g.push(tegak(poligon([...s, ...sela, ...m].map(([r, a]) => [r * Math.cos(a), r * Math.sin(a)]).reverse()), 6.6, 0.9, 0));
  }
  g.push(tegak(cakram(r1, [[0, 0, r0]]), 1.1, 4.7, 0.2));
  return gabung(g);
}
export const bolaBaja = (r = RB) => { const p = []; for (let i = 0; i <= 28; i++) { const t = -Math.PI / 2 + Math.PI * i / 28; p.push([Math.max(0, r * Math.cos(t)), r * Math.sin(t)]); } const g = new T.BufferGeometry(), pos = [], nor = [], n = 40; for (let i = 0; i < 28; i++) for (let k = 0; k < n; k++) { const a = k / n * PUTAR, b = (k + 1) / n * PUTAR, v = (j, t) => { const [q, z] = p[j]; pos.push(q * Math.cos(t), q * Math.sin(t), z); nor.push(q / r * Math.cos(t), q / r * Math.sin(t), z / r); }; v(i, a); v(i, b); v(i + 1, b); v(i, a); v(i + 1, b); v(i + 1, a); } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g; };
/** Letak bola ke-i saat sangkar berputar sc: putaran positif di sekitar sumbu Y. */
export const letakBola = (i, sc) => { const f = PUTAR * i / B6205.n - sc; return [RP * Math.cos(f), 0, RP * Math.sin(f)]; };
const SY = new T.Vector3(0, 1, 0);
export const putarY = (q, a) => q.setFromAxisAngle(SY, a);
/** Bagian cincin [r0, r1] selebar sudut `lebar` di sudut `pusat` bidang depan, dari y0 ke y1 (tanda cacat). */
export function juring(r0, r1, pusat, lebar, y0, y1) { const t = [], n = 8; for (let i = 0; i <= n; i++) { const a = pusat - lebar / 2 + lebar * i / n; t.push([r1 * Math.cos(a), r1 * Math.sin(a)]); } for (let i = n; i >= 0; i--) { const a = pusat - lebar / 2 + lebar * i / n; t.push([r0 * Math.cos(a), r0 * Math.sin(a)]); } return tegak(poligon(t), y1 - y0, (y0 + y1) / 2); }

/* ── Rumah bearing tegak: lubang ⌀52 di (0, 0), kaki di z = −h, bersumbu Y ── */
export function rumah(h = 48, t = 30, lubang = 26.05) {
  const s = new T.Shape(), a = 66, k = 14, r = 37, f = Math.asin(Math.min(0.98, (h - k) / r)) * 0.62;
  s.moveTo(-a, -h); s.lineTo(a, -h); s.lineTo(a, -h + k); s.lineTo(r * Math.cos(f) + 6, -h + k); s.lineTo(r * Math.cos(f), -r * Math.sin(f)); s.absarc(0, 0, r, -f, Math.PI + f, false); s.lineTo(-r * Math.cos(f) - 6, -h + k); s.lineTo(-a, -h + k); s.closePath();
  const l = new T.Path(); l.absarc(0, 0, lubang, 0, PUTAR, true); s.holes.push(l);
  const g = [tegak(s, t, 0, 0.9), pindah(silinder(11, 0, 5.4, 0.5), 0, 0, 35)];
  return gabung(g);
}
export const bautKaki = (h = 48, x = 54, y = 0) => gabung([-1, 1].flatMap((s) => [pindah(silinder(9, 0, 1.6, 0.3), s * x, y, -h + 14), pindah(segiEnam(13, 7), s * x, y, -h + 15.6)]));

/* ── Akselerometer IEPE: alas segi enam di z = 0, konektor di puncak (z = 34) ── */
export const TINGGI_SENSOR = 34;
export const badanSensor = () => gabung([segiEnam(17, 7), silinder(8, 7, 17, 0.8), silinder(5, 24, 2, 0.3)]);
export const konektor = () => gabung([silinder(4.2, 26, 5, 0.4), silinder(3, 31, 3, 0.4)]);

/* ── Layar pemantau: bidang gambar (a × b) berpusat di (x, z), menghadap −Y; mengembalikan geometri badan dan kaca ── */
export function layar(x, z, a, b, y = 0, dasar = null) {
  const g = [pindah(tegak(kotakBulat(-a / 2 - 6, -b / 2 - 6, a + 12, b + 12, 5), 12, 0, 0.8), x, y + 6.2, z)];
  if (dasar !== null) { const zb = z - b / 2 - 6; g.push(balok(x, y + 8, dasar + 4, 16, 6, zb - dasar - 4 + 1, 1), balok(x, y + 8, dasar, a * 0.55, 34, 4, 3)); }
  return { badan: gabung(g), kaca: pindah(tegak(persegi(-a / 2, -b / 2, a, b), 0.4), x, y, z) };
}
export const bahanLayar = () => new T.MeshStandardMaterial({ color: 0x0b0c0e, metalness: 0, roughness: 0.35 });
/** Bilangan acak berbenih dan derau normal baku (tetap sama setiap kali halaman dibuka). */
export function acak(benih) { let a = benih >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const derau = (r) => { let s = null; return () => { if (s !== null) { const v = s; s = null; return v; } const u = Math.sqrt(-2 * Math.log(1 - r())), f = PUTAR * r(); s = u * Math.sin(f); return u * Math.cos(f); }; };
/** Benda bearing 6205 lengkap (separuh depan cincin dibelah) untuk peraga(); p.th = sudut poros dalam derajat. */
export function bendaBearing(poros, bahanPoros) {
  const th = (p) => p.th * Math.PI / 180, mula = -Math.PI / 2 + PUTAR / B6205.n / 2, bahanBola = bajaKilap(), putar = (p, a, q) => putarY(q, th(p));
  return [
    { id: 'luar', nama: 'Cincin Luar', info: 'diam di dalam rumah', mesh: [mesh(cincinLuar(true), baja({ roughness: 0.26 }))] }, { id: 'dalam', nama: 'Cincin Dalam', info: 'berputar bersama poros', mesh: [mesh(cincinDalam(true), baja({ roughness: 0.26 }))], pose: putar },
    { id: 'poros', nama: 'Poros', mesh: [mesh(poros, bahanPoros), mesh(balok(0, -2.4, 10.2, 4, 4.4, 3.4, 0.3, 0.2), bajaGelap())], pose: putar },
    { id: 'sangkar', nama: 'Sangkar', info: 'menjaga jarak antarbola', mesh: [mesh(sangkar(), logam(0xe0b060, { metalness: 0.55, roughness: 0.42 }))], pose: (p, a, q) => putarY(q, gerak(th(p)).sangkar - mula) },
    ...Array.from({ length: B6205.n }, (_, i) => ({ id: `b${i}`, nama: 'Bola', info: '⌀7,94 mm, sembilan buah', mesh: [mesh(bolaBaja(), bahanBola)], pose: (p, a, q) => { a.set(...letakBola(i, gerak(th(p)).sangkar - mula)); putarY(q, gerak(th(p)).bola); } })),
  ];
}
export const porosPendek = () => gabung([keY(silinder(12.45, -5, 40, 0.8)), keY(silinder(15.5, 7.6, 6, 0.4))]);
