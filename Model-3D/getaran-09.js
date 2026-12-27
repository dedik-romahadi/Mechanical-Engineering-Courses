/** Peraga 3D Getaran Mekanik Modul 9: pola gerak gedung geser (Persamaan 2) dan superposisi modal (Persamaan 6). */
import { koma, ribuan, angka, sin, cos, sqrt, PI, abs, max, baja, kuning, gedung, geserOmega, geserPola, getar, pilihan } from './getaran-alat.js';

const M = 1000, K = 1.6e6, WK = sqrt(K / M);
function mode(host, opsi) {
  const NM = 6, G3 = gedung({ n: NM, h: 54 }), A = 26, pola = (p) => { const f = geserPola(p.N, p.j), s = max(...f.map(abs)) * (f[p.N - 1] < 0 ? -1 : 1); return f.map((v) => v / s); }, w = (p) => geserOmega(p.N, p.j) * WK;
  const x = (p) => { const f = pola(p), c = A * cos(w(p) * p.t); return f.map((v) => v * c); }, simpul = (p) => { const f = pola(p); return f.slice(1).filter((v, i) => v * f[i] < -1e-9 || abs(v) < 1e-9).length; };
  return getar(host, opsi, {
    aria: 'Peraga 3D gedung geser yang bergetar menurut satu pola gerak', p: { t: 0, N: 5, j: 1 }, lambat: 6, lantai: 0, ruang: 0.32,
    geseran: [{ n: 'j', label: 'Mode ke-', min: 1, max: 6, langkah: 1, teks: (v) => `${Math.round(v)}` }, { n: 'N', label: 'Jumlah Lantai N', min: 2, max: NM, langkah: 1, teks: (v) => `${Math.round(v)}` }], rem(p) { if (p.j > p.N) p.j = p.N; },
    benda: [{ id: 'pondasi', nama: 'Pondasi', mesh: [G3.pondasi] }, ...G3.pelat.flatMap((m, i) => [{ id: `l${i}`, nama: `Lantai ${i + 1}`, info: (p) => `m = ${ribuan(M)} kg, φ = ${koma(pola(p)[i] ?? 0, 2)}`, mesh: [m], tampil: (p) => i < p.N, pose: (p, pos) => pos.set(x(p)[i] ?? 0, 0, G3.z(i)) }, { id: `t${i}`, nama: `Kolom Tingkat ${i + 1}`, info: `k = ${ribuan(K / 1000)} kN/m`, mesh: G3.tiang[i], tampil: (p) => i < p.N }])],
    susun(p) { G3.pasang(x(p)); }, arah: { iso: [0.42, -1, 0.26] }, batas: () => ({ min: [-115, -80, 0], max: [200, 80, 18 + NM * 54 + 8] }),
    garis(p, G) { const f = pola(p), X = 160, z = (i) => (i < 0 ? 18 : G3.z(i) + 6), c = cos(w(p) * p.t); G.ruas([X, 0, 18], [X, 0, z(p.N - 1)], 'a'); for (let i = 0; i < p.N; i++) { G.ruas([X + (i ? f[i - 1] : 0) * c * 32, 0, z(i - 1)], [X + f[i] * c * 32, 0, z(i)], 'u'); G.ruas([X - 3, 0, z(i)], [X + 3, 0, z(i)], 'a'); } },
    label: (p) => pola(p).map((v, i) => ({ t: koma(v, 2), k: i === p.N - 1 ? 'u' : undefined, p: [204, 0, G3.z(i) + 6] })),
    nilai: (p) => [['ω', `${koma(w(p), 2)} rad/s`], ['f', `${koma(w(p) / 2 / PI, 2)} Hz`], ['ω/√(k/m)', koma(geserOmega(p.N, p.j), 3)], ['Titik Simpul', `${simpul(p)}`]],
    ket: 'Setiap mode punya frekuensi dan pola geraknya sendiri; angka di kanan adalah φ tiap lantai dengan nilai terbesar 1. Naikkan nomor mode: frekuensinya naik dan titik simpulnya bertambah satu. Tambah lantai: f₁ turun. Gerak 6 kali lebih lambat.',
  });
}

/* Atap ditarik gaya statis lalu dilepas: x₀ sebanding nomor lantai; ηᵢ(0) = φᵢᵀx₀ karena M = mI. */
function superposisi(host, opsi) {
  const N = 5, X = [-125, 125], A = 32, g = [gedung({ X: X[0], h: 54, a: 130, atas: baja }), gedung({ X: X[1], h: 54, a: 130, bahan: kuning })], x0 = [1, 2, 3, 4, 5].map((v) => v / 5), F = [1, 2, 3, 4, 5].map((j) => geserPola(N, j)), W = [1, 2, 3, 4, 5].map((j) => geserOmega(N, j) * WK), eta = F.map((f) => f.reduce((s, v, i) => s + v * x0[i], 0));
  const x = (n, t) => x0.map((_, i) => { let s = 0; for (let j = 0; j < n; j++) s += F[j][i] * eta[j] * cos(W[j] * t); return A * s; }), sumbang = (j) => 100 * F[j][N - 1] * eta[j];
  const galat = (n) => { let e = 0, a = 0; for (let q = 0; q < 400; q++) { const t = q * 0.005, u = x(N, t), v = x(n, t); e += u.reduce((s, y, i) => s + (y - v[i]) ** 2, 0); a += u.reduce((s, y) => s + y * y, 0); } return 100 * sqrt(e / a); }, E = [1, 2, 3, 4, 5].map((n) => (n === 5 ? 0 : galat(n)));
  return getar(host, opsi, {
    aria: 'Peraga 3D dua gedung lima lantai: respons lengkap dan respons dengan sebagian mode', p: { t: 0, n: 1 }, lambat: 5, lantai: 0, tombol: 'Lepaskan', ruang: 0.24,
    geseran: [{ n: 'n', label: 'Jumlah Mode yang Dipakai', min: 1, max: 5, langkah: 1, teks: (v) => `${Math.round(v)}` }],
    benda: g.flatMap((G3, q) => [{ id: `p${q}`, nama: 'Pondasi', mesh: [G3.pondasi] }, ...G3.pelat.map((m, i) => ({ id: `l${q}${i}`, nama: `Lantai ${i + 1}`, info: q ? 'dihitung dari sebagian mode' : 'dihitung dari kelima mode', mesh: [m], pose: (p, pos) => pos.set(X[q] + x(q ? p.n : N, p.t)[i], 0, G3.z(i)) })), { id: `t${q}`, nama: 'Kolom', mesh: G3.tiang.flat() }]),
    susun(p) { g[0].pasang(x(N, p.t)); g[1].pasang(x(p.n, p.t)); }, arah: { iso: [0.3, -1, 0.26] }, batas: () => ({ min: [-230, -80, 0], max: [230, 80, 300] }), garis() {},
    label: (p) => [{ t: 'Lengkap', p: [X[0], -80, 9], dy: 3 }, { t: p.n === 1 ? '1 Mode' : `${p.n} Mode`, k: 'u', p: [X[1], -80, 9], dy: 3 }],
    nilai: (p) => [[`Sumbangan Mode ${p.n} di Atap`, `${koma(sumbang(p.n - 1), 1)}%`], [`Jumlah Mode 1–${p.n}`, `${koma(F.slice(0, p.n).reduce((s, _, j) => s + sumbang(j), 0), 1)}%`], ['Selisih Rata-Rata', `${koma(E[p.n - 1], 1)}%`]].map((q) => (p.n === 1 && /^Jumlah/.test(q[0]) ? ['Jumlah', q[1]] : q)),
    ket: 'Atap kedua gedung ditarik sama jauh lalu dilepas. Gedung kiri memuat kelima mode, gedung kanan hanya sebanyak pilihan Anda. Dengan satu mode geraknya sudah hampir sama; mode berikutnya hanya memperbaiki rinciannya. Gerak 5 kali lebih lambat.',
  });
}

export const pasang = pilihan({ mode, superposisi });
