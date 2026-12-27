/**
 * Peraga 3D Pemodelan CAD Modul 7: profil L Part Extrude, flens berpola polar, loft ruled, cangkang Thickness, muka tirus Draft,
 * pelat dengan boss dan Clone berskala, serta braket flens praktik. Ukuran mengikuti Gambar 2–7 (mm). opsi.simbol = gambar acuan tugas (hanya huruf).
 */
import {
  T, RAD, PUTAR, koma as komaD, ribuan as ribuanD, ekstrusi, persegi, poligon, cakram, kuning, baja, bajaPutar, kaca, mesh, ganti, gabung, bidangBanyak, loft, silinder, jalur, peraga, pilihan,
} from './benda.js';
// nilai yang memang bulat ditulis tanpa desimal nol; hasil pembulatan (mis. 119,0) tetap berdesimal
const utuh = (v, d) => (Math.abs(v - Math.round(v)) < 1e-6 ? 0 : d), koma = (v, d) => komaD(v, utuh(v, d)), ribuan = (v, d = 0) => ribuanD(v, utuh(v, d));

const mm = (v) => `${Math.round(v)} mm`, mm3 = (v, d = 1) => `${ribuan(v, d)} mm³`, massa = (v) => `${ribuan(v * 7.85e-3, 1)} g`, setengah = (v) => `${koma(v, 1).replace(',0', '')} mm`;
const X1 = new T.Vector3(1, 0, 0);
const kacaBening = (o = 0.2) => kaca(0xc9ccd2, o, { roughness: 0.2 }), kacaMerah = () => kaca(0xff5a4d, 0.24, { roughness: 0.3 });
const HURUF = 'Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.';
const persegiPusat = (a, b) => [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]];
const tombol = (nama, daftar) => `<div class="baris"><span class="grup" role="group" aria-label="${nama}" data-pilih>${daftar.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`;
const pilihDaftar = (n) => ({
  perbarui(p, $) { for (const b of $('[data-pilih]')?.children || []) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === p[n])); },
  siap(api) { api.$('[data-pilih]')?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur({ [n]: Number(t.dataset.i) }); }); },
});
/** Lingkaran jari-jari r pada bidang z di sekitar (x, y) sebagai ruas garis. */
const lingkaran = (G, x, y, z, r, w, putus) => { const n = 72, q = (i) => [x + r * Math.cos(PUTAR * i / n), y + r * Math.sin(PUTAR * i / n), z]; for (let i = 0; i < n; i++) if (!putus || i % 3) G.ruas(q(i), q(i + 1), w); };

/* Gambar 2 dan Tugas 1: profil L (Draft Wire) ditebalkan Part Extrude. */
function profil(host, opsi, simbol) {
  const badan = mesh(null, baja()), sketsa = mesh(null, kuning()), f = (p) => [[0, 0], [p.W, 0], [p.W, p.t], [p.t, p.t], [p.t, p.H], [0, p.H]], A = (p) => p.W * p.t + (p.H - p.t) * p.t;
  return peraga(host, opsi, {
    aria: 'Peraga 3D profil L yang ditebalkan Part Extrude', p: simbol ? { W: 100, H: 70, t: 22, L: 50 } : { W: 50, H: 30, t: 6, L: 25 }, lantai: -0.4, simbolDiam: true,
    geseran: simbol ? [] : [{ n: 'W', label: 'Lebar W', min: 30, max: 60, langkah: 1, teks: mm }, { n: 'H', label: 'Tinggi H', min: 20, max: 40, langkah: 1, teks: mm }, { n: 't', label: 'Tebal t', min: 3, max: 15, langkah: 0.5, teks: setengah }, { n: 'L', label: 'Length L', min: 2, max: 40, langkah: 1, teks: mm }],
    benda: [
      { id: 'badan', nama: 'Extrude', info: (p) => `L = ${Math.round(p.L)} mm; tarik untuk mengubah panjang ekstrusi`, mesh: [badan], dof: ['L'], pose: (p, pos) => pos.set(0, 0, p.L - badan.userData.L) },
      { id: 'sketsa', nama: 'Draft Wire (Bidang XY)', info: (p) => `W = ${Math.round(p.W)}, H = ${Math.round(p.H)}, t = ${koma(p.t, 1).replace(',0', '')} mm`, mesh: [sketsa] },
    ],
    susun(p) { badan.userData.L = p.L; ganti(badan, [p.W, p.H, p.t, p.L], () => ekstrusi(poligon(f(p)), p.L, 0.4)); ganti(sketsa, [p.W, p.H, p.t], () => { const g = ekstrusi(poligon(f(p)), 0.4); g.translate(0, 0, -0.4); return g; }); },
    arah: { iso: [0.8, -1, 0.85] }, batas: () => (simbol ? { min: [-10, -12, 0], max: [116, 70, 56] } : { min: [-10, -10, 0], max: [72, 44, 50] }), batasTetap: true,
    ukuran: (p) => [[[0, 0, 0], [p.W, 0, 0], [0, -8, 0], simbol ? 'W' : `W = ${Math.round(p.W)}`, { dy: 12 }], [[0, 0, p.L], [0, p.H, p.L], [-7, 0, 0], simbol ? 'H' : `H = ${Math.round(p.H)}`, { dx: simbol ? -10 : -20, dy: -8 }], [[0, p.H, p.L], [p.t, p.H, p.L], [0, 5, 0], simbol ? 't' : `t = ${koma(p.t, 1).replace(',0', '')}`, { dx: simbol ? 14 : 24, dy: -12 }], [[p.W, 0, 0], [p.W, 0, p.L], [8, 0, 0], simbol ? 'L' : `L = ${Math.round(p.L)}`, { dx: simbol ? 12 : 26 }]],
    nilai: (p) => [['A = W·t + (H − t)·t', `${ribuan(A(p), 1).replace(',0', '')} mm²`], ['V = L·A', mm3(A(p) * p.L)], ['Massa Baja', massa(A(p) * p.L)]],
    ket: simbol ? `Kontur kuning di bidang XY ditebalkan Part Extrude searah sumbu Z. ${HURUF}`
      : 'Tarik muka atas atau geser L: luas profil tetap, volume naik sebanding dengan L. Tebalkan kaki t dan perhatikan sudut dalam L ikut bergeser.',
  });
}

/* Gambar 3 dan Tugas 4: flens cakram dengan PolarPattern. */
function flens(host, opsi, simbol) {
  const badan = mesh(null, bajaPutar()), induk = mesh(null, kuning()), Dbc = (p) => p.Dbc || (p.D + p.d0) / 2;
  const V = (p) => p.h * Math.PI / 4 * (p.D ** 2 - p.d0 ** 2 - p.n * p.db ** 2), di = (p, i, r = Dbc(p) / 2) => [r * Math.cos(PUTAR * i / p.n), r * Math.sin(PUTAR * i / p.n)];
  return peraga(host, opsi, {
    aria: 'Peraga 3D flens cakram berlubang pusat dan pola polar lubang baut', p: simbol ? { n: 5, D: 95, d0: 28, db: 8, h: 12, Dbc: 64 } : { n: 6, D: 90, d0: 26, db: 7, h: 10 }, lantai: 0, simbolDiam: true,
    geseran: simbol ? [] : [{ n: 'n', label: 'Occurrences n', min: 3, max: 12, langkah: 1, teks: (v) => `${Math.round(v)} lubang` }, { n: 'D', label: 'Cakram ⌀D', min: 70, max: 110, langkah: 1, teks: mm }, { n: 'd0', label: 'Lubang Pusat ⌀d₀', min: 16, max: 40, langkah: 1, teks: mm }, { n: 'db', label: 'Lubang Baut', min: 4, max: 10, langkah: 1, teks: mm }],
    benda: [
      { id: 'badan', nama: 'Body Flens', info: (p) => `⌀${Math.round(p.D)} × ${Math.round(p.h)} mm, ${Math.round(p.n)} lubang ⌀${Math.round(p.db)}`, mesh: [badan] },
      { id: 'induk', nama: 'Lubang Induk (Pocket)', info: (p) => `di (${koma(Dbc(p) / 2, 1).replace(',0', '')}, 0); PolarPattern menyalinnya ${Math.round(p.n)} kali`, mesh: [induk] },
    ],
    susun(p) {
      const n = Math.round(p.n); ganti(badan, [n, p.D, p.d0, p.db, p.h], () => ekstrusi(cakram(p.D / 2, [[0, 0, p.d0 / 2], ...Array.from({ length: n }, (_, i) => [...di(p, i), p.db / 2])]), p.h, 0.4, 72));
      ganti(induk, [p.db, p.h, Dbc(p)], () => { const g = ekstrusi(cakram(p.db / 2 + 1.3, [[0, 0, p.db / 2]]), 0.5, 0, 32); g.translate(Dbc(p) / 2, 0, p.h); return g; });
    },
    arah: { iso: [0.45, -1, 1] }, batas: () => ({ min: [-56, -60, 0], max: [66, 56, 22] }), batasTetap: true,
    garis(p, G) { const z = p.h + 0.4, a = PUTAR / p.n, r = Dbc(p) / 2; lingkaran(G, 0, 0, z, r, 'a', true); G.busur([0, 0, z], [1, 0, 0], [0, 1, 0], p.d0 / 2 + 5, 0, a, 'm'); for (const t of [0, a]) G.putus([p.d0 / 2 * Math.cos(t), p.d0 / 2 * Math.sin(t), z], [(r - p.db / 2) * Math.cos(t), (r - p.db / 2) * Math.sin(t), z], 'p', 10); },
    ukuran: (p) => [[[-p.D / 2, 0, 0], [p.D / 2, 0, 0], [0, -p.D / 2 - 9, 0], simbol ? 'øD' : `ø${Math.round(p.D)}`, { dy: 13 }]],
    label: (p) => [{ t: simbol ? 'ød₀' : `ød₀ = ${Math.round(p.d0)}`, k: 'u', p: [0, 0, p.h], dy: 0 }, { t: simbol ? '360°/n' : `${koma(360 / p.n, 1).replace(',0', '')}°`, p: [(p.d0 / 2 + 13) * Math.cos(Math.PI / p.n), (p.d0 / 2 + 13) * Math.sin(Math.PI / p.n), p.h], dy: -10 }, { t: simbol ? 'Induk' : 'Lubang Induk', p: [Dbc(p) / 2, 0, p.h], dx: 8, dy: 20 }],
    nilai: (p) => [['V Persamaan (2)', mm3(V(p))], ['Sudut 360°/n', `${koma(360 / p.n, 1).replace(',0', '')}°`], ['Massa Baja', massa(V(p))]],
    ket: simbol ? `Hanya lubang induk bercincin kuning yang disketsa; lubang lain hasil PolarPattern. ${HURUF}`
      : 'Ubah Occurrences: semua salinan menata ulang jaraknya sendiri karena hanya lubang induk bercincin kuning yang disketsa. Volume berkurang sama banyak untuk setiap lubang tambahan.',
  });
}

/* Gambar 4 dan Tugas 2: loft ruled dua persegi panjang sepusat. */
function loftRuled(host, opsi, simbol) {
  const bawah = mesh(null, baja()), atas = mesh(null, kacaBening(0.22), false), iris = mesh(null, kuning({ mm: true })), s = (p) => (p.utuh ? 1 : Math.min(1, p.z / p.h));
  const di = (p, u) => [p.a1 + (p.a2 - p.a1) * u, p.b1 + (p.b2 - p.b1) * u], V = (p) => { const x = p.a2 - p.a1, y = p.b2 - p.b1; return p.h * (p.a1 * p.b1 + (p.a1 * y + p.b1 * x) / 2 + x * y / 3); };
  const K = (p) => [p.a1, p.b1, p.a2, p.b2, p.h, s(p)];
  return peraga(host, opsi, {
    aria: 'Peraga 3D loft ruled antara dua persegi panjang dengan penampang yang bergerak', p: simbol ? { a1: 100, b1: 60, a2: 50, b2: 30, h: 80, z: 40 } : { a1: 50, b1: 30, a2: 25, b2: 15, h: 40, z: 20 }, lantai: 0, simbolDiam: true,
    geseran: simbol ? [] : [{ n: 'z', label: 'Penampang z', min: 1, max: 60, langkah: 0.5, teks: setengah }, { n: 'a2', label: 'Sisi Atas a₂', min: 10, max: 60, langkah: 1, teks: mm }, { n: 'b2', label: 'Sisi Atas b₂', min: 8, max: 40, langkah: 1, teks: mm }, { n: 'h', label: 'Jarak h', min: 20, max: 60, langkah: 1, teks: mm }],
    benda: [
      { id: 'bawah', nama: 'Loft di Bawah Penampang', info: 'rusuk lurus (ruled)', mesh: [bawah] },
      { id: 'atas', nama: 'Loft di Atas Penampang', info: 'dibuat tembus pandang', mesh: [atas], tampil: (p) => s(p) < 0.999 },
      { id: 'iris', nama: 'Penampang', info: (p) => { const [a, b] = di(p, s(p)); return `${koma(a, 1)} × ${koma(b, 1)} = ${ribuan(a * b, 1)} mm²`; }, mesh: [iris], dof: ['z'], tampil: (p) => !p.utuh, pose: (p, pos) => pos.set(0, 0, p.h * s(p)) },
    ],
    susun(p) {
      const u = s(p), m = persegiPusat(...di(p, u)); ganti(bawah, K(p), () => loft(persegiPusat(p.a1, p.b1), m, 0, p.h * u)); ganti(atas, K(p), () => (u < 0.999 ? loft(m, persegiPusat(p.a2, p.b2), p.h * u + 0.3, p.h) : new T.BufferGeometry()));
      ganti(iris, di(p, u), () => ekstrusi(poligon(m), 0.3));
    },
    arah: { iso: [0.7, -1, 0.62] }, batas: () => (simbol ? { min: [-62, -44, 0], max: [66, 36, 86] } : { min: [-38, -30, 0], max: [40, 22, 64] }), batasTetap: true,
    garis(p, G) { const a = persegiPusat(p.a2, p.b2).map((q) => [...q, p.h]), b = persegiPusat(p.a1, p.b1).map((q) => [...q, 0]); if (p.utuh) return; jalur(G, a, 'p', true); a.forEach((q, i) => G.ruas(b[i].map((v, k) => v + (q[k] - v) * s(p)), q, 'p')); G.putus([0, 0, -4], [0, 0, p.h + (simbol ? 14 : 8)], 'm', 18); },
    ukuran: (p) => { const y = -p.b1 / 2, x = p.a1 / 2; return [[[-x, y, 0], [x, y, 0], [0, -7, 0], simbol ? 'a₁' : `a₁ = ${Math.round(p.a1)}`, { dy: 12 }], [[x, y, 0], [x, -y, 0], [8, 0, 0], simbol ? 'b₁' : `b₁ = ${Math.round(p.b1)}`, { dx: simbol ? 12 : 22, dy: 8 }], [[-Math.max(x, p.a2 / 2), y, 0], [-Math.max(x, p.a2 / 2), y, p.h], [-7, 0, 0], simbol ? 'h' : `h = ${Math.round(p.h)}`, { dx: simbol ? -10 : -24 }]]; },
    label: (p) => [{ t: simbol ? 'a₂ × b₂' : `${Math.round(p.a2)} × ${Math.round(p.b2)}`, p: [p.a2 / 2, p.b2 / 2, p.h], dx: 24, dy: -12 }, ...(simbol || p.utuh || s(p) < 0.12 || s(p) > 0.88 ? [] : [{ t: 'a(z) × b(z)', k: 'u', p: [di(p, s(p))[0] / 2, 0, p.h * s(p)], dx: 44 }])],
    nilai: (p) => { const [a, b] = di(p, s(p)); return [['a(z) × b(z)', `${koma(a, 1)} × ${koma(b, 1)}`], ['A(z)', `${ribuan(a * b, 1)} mm²`], ['V Persamaan (3)', mm3(V(p))]]; },
    jalan: simbol ? undefined : { nama: 'Geser Penampang', detik(p, dt) { p.arah = p.arah || 1; p.z += p.arah * dt * p.h / 3; if (p.z >= p.h) { p.z = p.h; p.arah = -1; } if (p.z <= 1) p.arah = 1; } },
    ket: simbol ? `Kedua sketsa sepusat pada sumbu Z dan dihubungkan rusuk lurus (ruled). ${HURUF}`
      : 'Tarik penampang kuning ke atas: kedua sisinya berubah linear terhadap z, tetapi luasnya tidak. Karena itu volume dihitung dari integral a(z)·b(z), bukan luas rata-rata dikali h.',
  });
}

/** Cangkang terbuka atas a × b × h berdinding t; y0 > 0 = hanya bagian y ≥ y0 (muka potong dikembalikan terpisah). */
function cangkang(a, b, h, t, y0 = 0) {
  const c = b - t, d = a - t, v = y0 || t, L = [
    [[0, y0, 0], [0, b, 0], [a, b, 0], [a, y0, 0]], [[a, y0, 0], [a, b, 0], [a, b, h], [a, y0, h]], [[a, b, 0], [0, b, 0], [0, b, h], [a, b, h]], [[0, b, 0], [0, y0, 0], [0, y0, h], [0, b, h]],
    [[t, v, t], [d, v, t], [d, c, t], [t, c, t]], [[t, v, t], [t, c, t], [t, c, h], [t, v, h]], [[t, c, t], [d, c, t], [d, c, h], [t, c, h]], [[d, c, t], [d, v, t], [d, v, h], [d, c, h]],
    [[0, y0, h], [t, v, h], [t, c, h], [0, b, h]], [[0, b, h], [t, c, h], [d, c, h], [a, b, h]], [[a, b, h], [d, c, h], [d, v, h], [a, y0, h]],
  ];
  if (!y0) L.push([[0, 0, 0], [a, 0, 0], [a, 0, h], [0, 0, h]], [[d, t, t], [t, t, t], [t, t, h], [d, t, h]], [[0, 0, h], [a, 0, h], [d, t, h], [t, t, h]]);
  return bidangBanyak(L);
}
/* Gambar 5 dan Tugas 3: Thickness dengan muka atas dibuang. */
function shell(host, opsi, simbol) {
  const badan = mesh(null, baja()), depan = mesh(null, kacaBening(0.2), false), muka = mesh(null, kuning({ mm: true })), rongga = mesh(null, kacaMerah(), false), lepas = simbol ? {} : pilihDaftar('belah');
  const VR = (p) => (p.a - 2 * p.t) * (p.b - 2 * p.t) * (p.h - p.t), V = (p) => p.a * p.b * p.h - VR(p), K = (p) => [p.a, p.b, p.h, p.t, p.belah];
  return peraga(host, opsi, {
    aria: 'Peraga 3D cangkang Thickness terbuka atas yang dapat dibelah', p: simbol ? { a: 110, b: 70, h: 60, t: 8, belah: 0, u: 0 } : { a: 70, b: 45, h: 35, t: 2.5, belah: 1, u: 0 }, lantai: 0, simbolDiam: true,
    geseran: simbol ? [] : [{ n: 't', label: 'Thickness t', min: 1, max: 10, langkah: 0.5, teks: setengah }, { n: 'h', label: 'Pad h', min: 20, max: 45, langkah: 1, teks: mm }, { n: 'u', label: 'Angkat Rongga', min: 0, max: 30, langkah: 1, teks: mm }],
    benda: [
      { id: 'badan', nama: 'Cangkang', info: (p) => `dinding dan dasar ${koma(p.t, 1).replace(',0', '')} mm; ukuran luar tetap`, mesh: [badan] },
      { id: 'depan', nama: 'Belahan Depan', info: 'dibuat tembus pandang', mesh: [depan], tampil: (p) => p.belah === 1 && p.u < 0.5 },
      { id: 'muka', nama: 'Penampang Dinding', info: 'tebal t di sisi dan di dasar', mesh: [muka], tampil: (p) => p.belah === 1 },
      { id: 'rongga', nama: 'Rongga yang Dibuang', info: (p) => mm3(VR(p)), mesh: [rongga], dof: ['u'], tampil: (p) => p.u >= 0.5, pose: (p, pos) => pos.set(0, 0, p.u) },
    ],
    susun(p) {
      const { a, b, h, t } = p, y = p.belah ? b / 2 : 0; ganti(badan, K(p), () => cangkang(a, b, h, t, y));
      ganti(depan, K(p), () => { if (!y) return new T.BufferGeometry(); const g = cangkang(a, b, h, t, y); g.rotateZ(Math.PI); g.translate(a, b, 0); return g; });
      ganti(muka, K(p), () => { const g = ekstrusi(poligon([[0, 0], [a, 0], [a, h], [a - t, h], [a - t, t], [t, t], [t, h], [0, h]]), 0.3); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return g; });
      ganti(rongga, K(p), () => { const g = ekstrusi(persegi(t + 0.15, t + 0.15, a - 2 * t - 0.3, b - 2 * t - 0.3), h - t - 0.2); g.translate(0, 0, t + 0.15); return g; });
    },
    arah: { iso: simbol ? [0.7, -1, 1] : [0.55, -1, 0.75] }, batas: () => (simbol ? { min: [-14, -14, 0], max: [126, 72, 70] } : { min: [-12, -14, 0], max: [84, 48, 74] }), batasTetap: true,
    ukuran: (p) => [[[0, 0, 0], [p.a, 0, 0], [0, -9, 0], simbol ? 'a' : `a = ${p.a}`, { dy: 12 }], [[p.a, 0, 0], [p.a, p.b, 0], [9, 0, 0], simbol ? 'b' : `b = ${p.b}`, { dx: simbol ? 12 : 20, dy: 8 }], [[0, 0, 0], [0, 0, p.h], [-8, 0, 0], simbol ? 'h' : `h = ${Math.round(p.h)}`, { dx: simbol ? -10 : -24 }]],
    label: (p) => (simbol ? [{ t: 'Dinding t', k: 'u', p: [p.a - p.t / 2, p.b / 2, p.h], dx: 36, dy: -12 }] : [{ t: `t = ${koma(p.t, 1).replace(',0', '')}`, k: 'u', p: p.belah ? [p.a - p.t / 2, p.b / 2, p.h] : [p.a - p.t / 2, p.b / 2, p.h], dx: 28, dy: -14 }]),
    nilai: (p) => [['Rongga', mm3(VR(p))], ['V = abh − Rongga', mm3(V(p))], ['Massa Baja', massa(V(p))]],
    atas: simbol ? '' : tombol('Tampilan cangkang', ['Utuh', 'Terbelah']), ...lepas,
    ket: simbol ? `Thickness membuang muka atas dan menyisakan dinding serta dasar setebal t ke arah dalam. ${HURUF}`
      : 'Geser t: ukuran luar tidak berubah karena dinding tumbuh ke dalam. Angkat Rongga memperlihatkan balok (a − 2t)(b − 2t)(h − t) yang dikurangkan pada Persamaan (4).',
  });
}

/* Persamaan (5): muka tirus (Draft). */
function tirus(host, opsi) {
  const badan = mesh(null, baja()), buang = mesh(null, kacaMerah(), false), S = (p) => p.h * Math.tan(p.al * RAD), at = (p) => [p.a - 2 * S(p), p.b - 2 * S(p)];
  const geserP = (p, z, k) => persegiPusat(p.a - 2 * z * k, p.b - 2 * z * k).map(([x, y]) => [x + p.a / 2, y + p.b / 2]);
  return peraga(host, opsi, {
    aria: 'Peraga 3D balok dengan keempat muka tegak dimiringkan Draft', p: { al: 5, a: 70, b: 45, h: 35 }, lantai: 0,
    geseran: [{ n: 'al', label: 'Sudut Draft α', min: 0, max: 15, langkah: 0.5, teks: (v) => `${koma(v, 1).replace(',0', '')}°` }, { n: 'h', label: 'Tinggi h', min: 20, max: 50, langkah: 1, teks: mm }],
    benda: [
      { id: 'badan', nama: 'Balok Bertirus', info: (p) => `muka atas ${at(p).map((v) => koma(v, 2)).join(' × ')} mm`, mesh: [badan] },
      { id: 'buang', nama: 'Bahan yang Dibuang Draft', info: (p) => `${koma(S(p), 2)} mm di setiap sisi atas`, mesh: [buang], tampil: (p) => p.al > 0.2 },
    ],
    susun(p) {
      const k = Math.tan(p.al * RAD), A = geserP(p, 0, k), B = geserP(p, p.h, k), K = [p.al, p.a, p.b, p.h]; ganti(badan, K, () => loft(A, B, 0, p.h));
      ganti(buang, K, () => (k < 1e-3 ? new T.BufferGeometry() : bidangBanyak(A.flatMap((q, i) => { const j = (i + 1) % 4, z = p.h, a = [...q, 0], b = [...A[j], 0], c = [...A[j], z], d = [...q, z], e = [...B[i], z], f = [...B[j], z]; return [[a, b, c, d], [d, c, f, e]]; }))));
    },
    arah: { iso: [0.6, -1, 0.6] }, batas: () => ({ min: [-12, -14, 0], max: [86, 48, 58] }), batasTetap: true,
    garis(p, G) { if (p.al > 0.4) { G.putus([p.a, 0, 0], [p.a, 0, p.h + 4], 'p', 14); G.ruas([p.a, 0, 0], [p.a - S(p), S(p), p.h], 'm'); } },
    ukuran: (p) => [[[0, 0, 0], [p.a, 0, 0], [0, -9, 0], `a = ${p.a}`, { dy: 12 }], [[p.a, 0, 0], [p.a, p.b, 0], [9, 0, 0], `b = ${p.b}`, { dx: 20, dy: 8 }], [[0, 0, 0], [0, 0, p.h], [-8, 0, 0], `h = ${Math.round(p.h)}`, { dx: -24 }], [[S(p), S(p), p.h], [p.a - S(p), S(p), p.h], [0, 0, 9], 'a Atas', { dy: -14 }]],
    label: (p) => (p.al > 0.4 ? [{ t: 'α', p: [p.a - S(p) * 0.35, 0, p.h * 0.78], dx: 18, dy: 0 }] : []),
    nilai: (p) => [['Penyusutan 2h·tan α', `${koma(2 * S(p), 2)} mm`], ['a Atas', `${koma(at(p)[0], 2)} mm`], ['b Atas', `${koma(at(p)[1], 2)} mm`]],
    ket: 'Muka alas menjadi bidang netral: ukurannya tetap, sedangkan sisi atas menyusut 2h·tan α. Baji merah adalah bahan yang hilang sehingga produk cetakan mudah dilepas ke atas.',
  });
}

/* Gambar 6 dan Tugas 5: pelat, boss induk, dan Draft Clone berskala k. */
function blok(host, opsi, simbol) {
  const pelat = mesh(null, baja()), boss = mesh(null, kuning({ mm: false })), klon = mesh(null, bajaPutar()), VP = (p) => p.a * p.b * p.t, VB = (p) => Math.PI / 4 * p.dB ** 2 * p.hB;
  const d = (v) => koma(v, 1).replace(',0', '');
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat dengan boss induk dan Draft Clone berskala k', p: simbol ? { a: 140, b: 80, t: 12, dB: 24, hB: 20, k: 1.4, u: 0 } : { a: 80, b: 45, t: 6, dB: 14, hB: 10, k: 1.5, u: 0 }, lantai: 0, simbolDiam: true,
    geseran: simbol ? [] : [{ n: 'k', label: 'Scale k', min: 0.5, max: 2, langkah: 0.05, teks: (v) => koma(v, 2).replace(/(,\d*?)0+$/, '$1').replace(/,$/, '') }, { n: 'dB', label: 'Boss ⌀', min: 8, max: 16, langkah: 1, teks: mm }, { n: 'hB', label: 'Tinggi Boss', min: 5, max: 16, langkah: 1, teks: mm }, { n: 'u', label: 'Angkat Blok', min: 0, max: 30, langkah: 1, teks: mm }],
    benda: [
      { id: 'pelat', nama: 'Body Pelat', info: (p) => `${p.a} × ${p.b} × ${p.t} mm`, mesh: [pelat] },
      { id: 'boss', nama: 'Body Boss (Induk)', info: (p) => `⌀${d(p.dB)} × ${d(p.hB)} mm di (a/4, b/2, t)`, mesh: [boss], dof: ['u'], pose: (p, pos) => pos.set(p.a / 4, p.b / 2, p.t + p.u) },
      { id: 'klon', nama: 'Draft Clone', info: (p) => `⌀${d(p.k * p.dB)} × ${d(p.k * p.hB)} mm di (3a/4, b/2, t)`, mesh: [klon], dof: ['u'], pose: (p, pos) => pos.set(3 * p.a / 4, p.b / 2, p.t + p.u) },
    ],
    susun(p) { ganti(pelat, [p.a, p.b, p.t], () => ekstrusi(persegi(0, 0, p.a, p.b), p.t, 0.4)); ganti(boss, [p.dB, p.hB], () => silinder(p.dB / 2, 0, p.hB)); ganti(klon, [p.dB, p.hB, p.k], () => silinder(p.k * p.dB / 2, 0, p.k * p.hB)); },
    arah: { iso: [0.6, -1, 0.8] }, batas: () => (simbol ? { min: [-8, -18, 0], max: [156, 84, 46] } : { min: [-6, -14, 0], max: [92, 48, 44] }), batasTetap: true,
    garis(p, G) { for (const [x, h] of [[p.a / 4, p.hB], [3 * p.a / 4, p.k * p.hB]]) { if (p.u > 1) G.putus([x, p.b / 2, p.t], [x, p.b / 2, p.t + p.u + h + 4], 'a', 14); if (p.u > 1) lingkaran(G, x, p.b / 2, p.t + 0.2, (x < p.a / 2 ? 1 : p.k) * p.dB / 2, 'u', true); } },
    ukuran: (p) => [[[0, 0, 0], [p.a, 0, 0], [0, -9, 0], simbol ? 'a' : `a = ${p.a}`, { dy: 12 }], [[p.a, 0, 0], [p.a, p.b, 0], [9, 0, 0], simbol ? 'b' : `b = ${p.b}`, { dx: simbol ? 12 : 20, dy: 8 }], [[0, 0, 0], [0, 0, p.t], [-6, 0, 0], simbol ? 't' : `t = ${p.t}`, { dx: simbol ? -10 : -22 }]],
    label: (p) => [{ t: 'Boss Induk', k: 'u', p: [p.a / 4, p.b / 2, p.t + p.u + p.hB], dy: -24 }, { t: simbol ? 'Clone Skala k' : `Clone k = ${koma(p.k, 2).replace(/(,\d*?)0+$/, '$1').replace(/,$/, '')}`, p: [3 * p.a / 4, p.b / 2, p.t + p.u + p.k * p.hB], dy: -24 }],
    nilai: (p) => [['V Boss', mm3(VB(p))], ['V Clone = k³·V Boss', mm3(p.k ** 3 * VB(p))], ['V Union', mm3(VP(p) + VB(p) * (1 + p.k ** 3))]],
    ket: simbol ? `Boss kuning dibuat sekali; Clone memakai geometri yang sama dengan Scale k ke tiga arah. ${HURUF}`
      : 'Geser k menjadi 2: ukuran Clone dua kali lipat, tetapi volumenya delapan kali. Ubah ⌀ atau tinggi boss kuning dan Clone langsung ikut karena mengikuti objek asalnya.',
  });
}

/* Gambar 7: braket flens praktik terbimbing sebagai Part container. */
function braket(host, opsi) {
  const D = 90, D0 = 26, DB = 7, HF = 10, N = 6, RB = 29, DO = 14, HB = 10, VF = HF * Math.PI / 4 * (D * D - D0 * D0 - N * DB * DB), VB = Math.PI / 4 * DO * DO * HB;
  const flens7 = mesh(ekstrusi(cakram(D / 2, [[0, 0, D0 / 2], ...Array.from({ length: N }, (_, i) => [RB * Math.cos(PUTAR * i / N), RB * Math.sin(PUTAR * i / N), DB / 2])]), HF, 0.4, 72), bajaPutar());
  const S = [30, 150, 270], boss = S.map((_, i) => mesh(silinder(DO / 2, 0, HB), i ? baja({ mm: false, roughness: 0.3 }) : kuning())), v = new T.Vector3();
  /** Titik lokal Part → adegan: Rotation terhadap X lalu dinaikkan supaya tetap bertumpu di lantai. */
  const g = (p, t) => { v.set(...t).applyAxisAngle(X1, p.th * RAD); return [v.x, v.y, v.z + D / 2 * Math.sin(p.th * RAD)]; }, pos7 = (p, i, z = HF + p.u) => [RB * Math.cos(S[i] * RAD), RB * Math.sin(S[i] * RAD), z];
  const letak = (t) => (p, pos, q) => { pos.set(...g(p, t(p))); q.setFromAxisAngle(X1, p.th * RAD); };
  return peraga(host, opsi, {
    aria: 'Peraga 3D braket flens: cakram berlubang, satu boss induk, dan dua App::Link', p: { th: 0, u: 0 }, lantai: 0, skala: { th: 1.2 },
    geseran: [{ n: 'u', label: 'Urai Boss', min: 0, max: 30, langkah: 1, teks: mm }, { n: 'th', label: 'Putar Part (X)', min: 0, max: 90, langkah: 1, teks: (w) => `${Math.round(w)}°` }],
    benda: [
      { id: 'flens', nama: 'Body Flens', info: `⌀${D} × ${HF} mm; lubang ⌀${D0} dan ${N} × ⌀${DB}`, mesh: [flens7], pose: letak(() => [0, 0, 0]) },
      ...boss.map((m, i) => ({ id: `boss${i}`, nama: i ? `App::Link Boss ${S[i]}°` : 'Body Boss (Induk) 30°', info: `⌀${DO} × ${HB} mm pada jari-jari ${RB} mm`, mesh: [m], dof: ['u'], pose: letak((p) => pos7(p, i)) })),
    ],
    susun() {},
    arah: { iso: [0.6, -1, 0.95] }, batas: (p) => { const s = Math.sin(p.th * RAD); return { min: [-54, -52, 0], max: [58, 50, 26 + 70 * s] }; },
    garis(p, G) {
      const L = (a, b, w, n) => G.putus(g(p, a), g(p, b), w, n); if (p.u > 1) S.forEach((_, i) => L(pos7(p, i, HF), pos7(p, i, HF + p.u), 'u', 8));
      L([-D / 2 - 6, 0, 0], [D / 2 + 10, 0, 0], 'm', 30);
    },
    label: (p) => [...S.map((s, i) => ({ t: i ? `Link ${s}°` : 'Boss Induk 30°', k: i ? '' : 'u', p: g(p, pos7(p, i, HF + p.u + HB)), dx: [22, -10, 0][i], dy: [-18, -18, 20][i] })), { t: 'Sumbu X', p: g(p, [D / 2 + 10, 0, 0]), dx: 8, dy: 16 }],
    nilai: () => [['V Flens', mm3(VF)], ['V Boss × 3', mm3(3 * VB)], ['V Union', mm3(VF + 3 * VB)], ['Massa Baja', massa(VF + 3 * VB)]],
    ket: 'Urai Boss mengangkat ketiga blok dari muka flens; dua di antaranya App::Link dari boss kuning. Putar Part 90° terhadap X: seluruh isi Braket ikut berdiri tanpa mengubah Placement tiap boss.',
  });
}

export const pasang = pilihan({ profil, flens, loft: loftRuled, shell, tirus, blok, braket });
