/**
 * Peraga 3D Teknik Tenaga Listrik Modul 3 (kabel DC): tegangan sepanjang kabel dari baterai 48 V ke beban, seperti Gambar 6.
 * ΔV = 2ρLI/A dengan ρ tembaga = 0,0172 Ω·mm²/m (Persamaan 10); batas jatuh tegangan 3 %.
 */
import { koma, mesh, ganti, peraga, pilihan, tepi, ringkas, tombol, kelompok, BAHAN, gabung, pipa, dus, balok, tabung, keX, keY, rakit, geser, baterai, motorDC } from './dc.js';

const V0 = 48, RHO = 0.0172, BATAS = 3, K = 13, UKURAN = [6, 10, 16, 25, 35];
export const jatuh = ({ L, I, A }) => 2 * RHO * L * I / A;

function kabel(host, opsi) {
  const X0 = -130, X1 = 130, XB = -186, XM = 188, YK = [-6, 6], ZK = 15, Y = 46, X = Array.from({ length: K }, (_, i) => X0 + (X1 - X0) * i / (K - 1));
  /* Empat blok 12 V diserikan pada rak dua tingkat: 48 V. */
  const aki = rakit([...[-1, 1].flatMap((s) => [0, 1].flatMap((t) => baterai(XB + s * 19, 14, 4 + t * 38))), ['galv', gabung([0, 1].map((t) => dus(XB - 41, -2, t * 38, XB + 41, 30, 4 + t * 38)).concat([-40, 40].flatMap((a) => [0, 28].map((c) => dus(XB + a - 1.5, c - 1.5, 0, XB + a + 1.5, c + 1.5, 76)))))]]);
  const jembatan = mesh(gabung([pipa([[XB - 8, 9, 36], [XB, 5, 39], [XB + 8, 9, 36]], 1.1, 8), pipa([[XB - 8, 9, 74], [XB, 5, 78], [XB + 8, 9, 74]], 1.1, 8), pipa([[XB - 30, 9, 36], [XB - 47, 4, 42], [XB - 47, 4, 68], [XB - 30, 9, 74]], 1.1, 8)]), BAHAN.kuning());
  /* Kompresor: tangki mendatar dan motor DC di atasnya. */
  const beban = rakit([['cat', gabung([keX(tabung(-26, 8, XM - 40, 17, 80, 40))])], ['catTua', gabung([keX(tabung(-26, 8, XM - 41, 17.6, 3, 40)), keX(tabung(-26, 8, XM + 38, 17.6, 3, 40)), dus(XM - 30, 0, 0, XM - 24, 16, 12), dus(XM + 24, 0, 0, XM + 30, 16, 12), balok(XM, 8, 42, 62, 24, 3)])], ...geser(motorDC(0, 0, 0.72), XM - 6, 8, 44), ['alum', tabung(XM + 34, 8, 43, 5, 9, 24)]]);
  const tumpu = rakit([['galv', gabung(Array.from({ length: 5 }, (_, i) => { const x = X0 + 30 + i * 50; return [dus(x - 1.2, -11, 0, x + 1.2, -9, 12), dus(x - 1.2, 9, 0, x + 1.2, 11, 12), dus(x - 1.5, -13, 10.5, x + 1.5, 13, 12)]; }).flat())]]);
  const urat = YK.map((_, i) => mesh(null, i ? BAHAN.karet() : BAHAN.kuning()));
  const TINGGI = (v) => Math.max(2, (v - 40) * 8), sel = X.map(() => mesh(null, BAHAN.kuning({ roughness: 0.5 })));
  const zb = TINGGI(V0 * (1 - BATAS / 100)), batas = mesh(gabung([pipa([[X0 - 13, Y - 9, zb], [X1 + 13, Y - 9, zb]], 0.7, 8), dus(X0 - 14, Y - 10, 0, X0 - 12, Y - 8, zb), dus(X1 + 12, Y - 10, 0, X1 + 14, Y - 8, zb)]), BAHAN.alum());
  /* Penampang kabel diperbesar di depan: inti tembaga berurat dalam isolasi. */
  const PX = 0, PY = -66, inti = mesh(null, BAHAN.tembaga()), kulit = mesh(null, BAHAN.kuning({ roughness: 0.55 }));
  const V = (p, i) => V0 - jatuh(p) * i / (K - 1), sisa = (p) => V0 - jatuh(p), persen = (p) => jatuh(p) / V0 * 100, ok = (p) => persen(p) <= BATAS;
  const jari = (A) => Math.sqrt(A / Math.PI), kel = kelompok('ukuran', UKURAN.map((A) => ({ A })), (p, i) => p.A === UKURAN[i]);
  const b = (id, nama, info, m) => ({ id, nama, info, mesh: m });
  return peraga(host, opsi, {
    aria: 'Peraga 3D kabel DC dari baterai 48 V ke kompresor, dengan batang yang tingginya mengikuti tegangan di sepanjang kabel', p: { A: 6, L: 30, I: 25 }, lantai: -1, simbolDiam: true,
    geseran: [{ n: 'L', label: 'Panjang Kabel, L', min: 5, max: 60, langkah: 1, teks: (v) => `${v} m` }, { n: 'I', label: 'Arus Beban, I', min: 5, max: 60, langkah: 1, teks: (v) => `${v} A` }, { n: 'A', min: 6, max: 35, langkah: 1, tampil: () => false }],
    benda: [b('aki', 'Baterai 48 V', 'empat blok 12 V diserikan', [...aki, jembatan]), b('beban', 'Kompresor DC', (p) => `menerima ${koma(sisa(p), 2)} V, ${p.I} A`, beban), b('tumpu', 'Penyangga Kabel', '', tumpu), b('pergi', 'Kabel Pergi (+)', (p) => `${p.A} mm², ${p.L} m`, [urat[0]]), b('pulang', 'Kabel Pulang (−)', (p) => `${p.A} mm², ${p.L} m`, [urat[1]]),
      ...X.map((_, i) => b(`v${i}`, 'Tegangan Setempat', (p) => `${koma(i / (K - 1) * p.L, 1)} m dari baterai: ${koma(V(p, i), 2)} V`, [sel[i]])), b('batas', 'Batas Jatuh Tegangan 3 %', '46,56 V', [batas]), b('penampang', 'Penampang Kabel', (p) => `${p.A} mm² tembaga, garis tengah inti ±${koma(2 * jari(p.A), 1)} mm`, [inti, kulit])],
    susun(p) {
      const r = jari(p.A) * 1.05, R = r * 1.3 + 0.5;
      YK.forEach((y, i) => ganti(urat[i], p.A, () => pipa([[XB + 30, 9, i ? 37 : 75], [XB + 42, 6, i ? 36 : 72], [X0 - 7, y, i ? 26 : 46], [X0 + 8, y, ZK + R], ...Array.from({ length: 9 }, (_, k) => [X0 + 20 + k * 27.5, y, 12 + R]), [X1 - 4, y, 14 + R], [X1 + 6, y, 30], [XM - 22, 4 + i * 6, 72], [XM - 10, 6 + i * 4, 74]], R, 14)));
      X.forEach((x, i) => { const v = V(p, i); ganti(sel[i], v.toFixed(3), () => dus(x - 8, Y - 6, 0, x + 8, Y + 6, TINGGI(v))); sel[i].material.color.setHex((V0 - v) / V0 * 100 <= BATAS + 1e-9 ? 0xf2a900 : 0xd0402c); });
      const q = jari(p.A) * 5, w = q + 4, z = 21;
      ganti(inti, p.A, () => { const u = q / 5.2, g = [[0, 0]]; for (const [n, d] of [[6, 2], [12, 4]]) for (let k = 0; k < n; k++) g.push([d * u * Math.cos(k / n * 2 * Math.PI), d * u * Math.sin(k / n * 2 * Math.PI)]); return gabung(g.map(([a, c]) => { const t = keY(tabung(a, -c, 0, u * 1.02, 46, 18)); t.translate(PX, PY - 3, z); return t; })); });
      ganti(kulit, p.A, () => { const t = keY(tabung(0, 0, 0, w, 34, 48)); t.translate(PX, PY + 9, z); return t; });
    },
    arah: { iso: tepi(host, 1) ? [-0.4, -1, 0.9] : [-0.12, -1, 0.5] }, batas: () => ({ min: [-236, -72, 0], max: [236, 56, 88 + tepi(host, 100)] }), batasTetap: true, garis() {},
    label: (p) => [{ t: 'Baterai 48 V', p: [XB, 14, 80], dy: -14 }, { t: 'Kompresor', p: [XM, 8, 76], dy: -14 }, { t: `${koma(V0, 2)} V`, k: 'u', p: [X0, Y, TINGGI(V0)], dy: -12 }, { t: `${koma(sisa(p), 2)} V`, k: 'u', p: [X1, Y, Math.max(TINGGI(sisa(p)), zb)], dy: -14 }, { t: 'Batas 3 %', p: [0, Y - 9, zb], dy: -26 }, { t: `${p.L} m`, p: [70, -14, 0], dy: 16 }, { t: `${p.A} mm²`, k: 'u', p: [PX, PY - 4, 0], dy: 20 }],
    nilai: (p) => ringkas(host, [['ΔV', `${koma(jatuh(p), 2)} V`, ok(p) ? '' : 'awas'], ['Terhadap 48 V', `${koma(persen(p), 1)} %`, ok(p) ? '' : 'awas'], ['Rugi', `${koma(jatuh(p) * p.I, 1)} W`], ['A<sub>min</sub>', `${koma(2 * RHO * p.L * p.I / (V0 * BATAS / 100), 1)} mm²`]], [2]),
    atas: tombol('Penampang kabel', 'ukuran', UKURAN.map((A) => `${A} mm²`)), ...kel,
    ket: 'Tinggi batang menunjukkan tegangan setempat; skalanya dimulai dari 40 V supaya perbedaannya terlihat. Batang kuning masih di dalam batas 3 %, batang merah di bawahnya. Penampang di depan digambar diperbesar. Nilai awalnya sama dengan Gambar 6 dan Tabel 6. Bentuk peralatan khas, tidak berskala.',
  });
}

export const pasang = pilihan({ kabel });
