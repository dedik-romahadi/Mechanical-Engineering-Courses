/**
 * Peraga 3D: pusat massa gabungan pelat dan boss (Pemodelan CAD, Modul 11, Gambar 6 kiri dan Tugas 3).
 * opsi.varian 'pin' = rakitan pelat dan pin untuk gambar acuan Tugas 1. Titik asal = sudut pelat, satuan mm.
 */
import { T, logam, kuning, ABU, koma, ribuan, ekstrusi, persegi, silinder, bola, pasangPeraga } from './mesin.js';

const A = 120, B = 70, t = 15, V1 = A * B * t;

export function pasang(host, opsi = {}) {
  const simbol = !!opsi.simbol, pin = opsi.varian === 'pin', dB = pin ? 14 : 30, V2 = (h) => Math.PI * dB * dB / 4 * h;
  const G = (p) => { const v = V2(p.h), s = V1 + v; return [(V1 * A / 2 + v * p.x) / s, (V1 * B / 2 + v * p.y) / s, (V1 * t / 2 + v * (t + p.h / 2)) / s]; };
  const tembus = pin ? {} : { transparent: true, opacity: 0.62 };
  const pelat = new T.Mesh(ekstrusi(persegi(0, 0, A, B), t, 1), logam(ABU.sedang, { mm: true, ...tembus }));
  const silinderBoss = new T.Mesh(silinder(dB / 2, 0, 1, 0), kuning(tembus)); silinderBoss.renderOrder = 1;
  const titik = (r, warna) => { const m = new T.Mesh(bola(r), new T.MeshStandardMaterial({ color: warna, metalness: 0, roughness: 0.35, depthTest: false, transparent: true })); m.renderOrder = 3; m.castShadow = null; m.material.userData.tetap = true; return m; };
  const benda = [
    { id: 'pelat', nama: 'Pelat', info: '120 × 70 × 15 mm, V₁ = 126.000 mm³, grounded', mesh: [pelat] },
    { id: 'boss', nama: pin ? 'Pin' : 'Boss', info: (p) => `⌀30 × ${Math.round(p.h)} mm, V₂ = ${ribuan(V2(p.h), 1)} mm³`, mesh: [silinderBoss], dof: ['x', 'y'], pose: (p, pos) => pos.set(p.x, p.y, t) },
  ];
  if (!pin) benda.push(
    { id: 'g1', nama: 'G₁, Pusat Massa Pelat', mesh: [titik(2.1, 0xf5f5f5)], pose: (p, pos) => pos.set(A / 2, B / 2, t / 2) },
    { id: 'g2', nama: 'G₂, Pusat Massa Boss', mesh: [titik(2.1, 0xf5f5f5)], pose: (p, pos) => pos.set(p.x, p.y, t + p.h / 2) },
    { id: 'g', nama: 'G, Pusat Massa Gabungan', info: (p) => { const g = G(p); return `(${g.map((v) => koma(v, 2)).join('; ')}) mm`; }, mesh: [titik(3.4, 0xff4a3d)], pose: (p, pos) => pos.set(...G(p)) });
  return pasangPeraga(host, opsi, {
    aria: pin ? 'Peraga 3D rakitan pelat dan pin dengan Fixed joint' : 'Peraga 3D pusat massa gabungan rakitan pelat dan boss',
    p: { x: A / 2, y: B / 2, h: pin ? 46 : 40 }, simbolDiam: true, benda,
    geseran: [{ n: 'x', label: 'Posisi Boss x<sub>B</sub>', min: 15, max: 105, langkah: 1, teks: (v) => `${Math.round(v)} mm` }, { n: 'y', label: 'Posisi Boss y<sub>B</sub>', min: 15, max: 55, langkah: 1, teks: (v) => `${Math.round(v)} mm` }, { n: 'h', label: 'Tinggi Boss h<sub>B</sub>', min: 10, max: 70, langkah: 1, teks: (v) => `${Math.round(v)} mm` }],
    susun(p) { silinderBoss.scale.z = p.h; },
    batas: (p) => ({ min: [-10, -26, 0], max: [150, 72, t + Math.max(34, p.h) + (pin ? 12 : 4)] }),
    garis(p, L) {
      const g = G(p);
      if (!pin) { L.putus([g[0], g[1], 0], g, 'p', 5); L.putus([A / 2, B / 2, t / 2], [p.x, p.y, t + p.h / 2], 'a', 12); }
      if (simbol) {
        L.ukur([0, 0, 0], [A, 0, 0], [0, -16, 0]);
        if (pin) L.ukur([A, 0, 0], [A, B, 0], [16, 0, 0]);
        L.ukur([A, pin ? B : 0, 0], [A, pin ? B : 0, t], [pin ? 12 : 14, 0, 0]);
        L.ukur([p.x + dB / 2, p.y, t], [p.x + dB / 2, p.y, t + p.h], [16, 0, 0]);
        if (!pin) L.ukur([g[0], g[1], 0], g, [-A / 2 - 12, 0, 0], 'p');
      } else { L.ukur([0, 0, 0], [g[0], 0, 0], [0, -14, 0]); L.putus([g[0], 0, 0], [g[0], g[1], 0], 'a', 8); L.ukur([A, 0, 0], [A, 0, g[2]], [16, 0, 0]); L.putus(g, [A, 0, g[2]], 'a', 16); }
    },
    label(p) {
      const g = G(p), d = [];
      if (!pin) d.push({ t: 'G', k: 'g', p: g, dx: -16, dy: -10 }, { t: 'G₂', p: [p.x, p.y, t + p.h / 2], dx: 18 }, { t: 'G₁', p: [A / 2, B / 2, t / 2], dx: 18, dy: 12 });
      if (simbol) {
        d.push({ t: 'a', k: 'u', p: [A / 2, -16, 0], dy: 12 }, { t: 't', k: 'u', p: [A + (pin ? 12 : 14), pin ? B : 0, t / 2], dx: 14 });
        d.push({ t: pin ? 'L<sub>pin</sub>' : 'h<sub>B</sub>', k: 'u', p: [p.x + dB / 2 + 16, p.y, t + p.h / 2], dx: 20 }, { t: pin ? 'ød<sub>pin</sub>' : 'ød<sub>B</sub>', k: 'u', p: [p.x, p.y, t + p.h], dy: -20 });
        if (pin) d.push({ t: 'b', k: 'u', p: [A + 16, B / 2, 0], dx: 14, dy: 6 }); else d.push({ t: 'z̄', p: [g[0] - A / 2 - 12, g[1], g[2] / 2], dx: -16 });
      } else d.push({ t: `x̄ = ${koma(g[0], 2)}`, k: 'u', p: [g[0] / 2, -14, 0], dy: 14 }, { t: `z̄ = ${koma(g[2], 2)}`, k: 'u', p: [A + 16, 0, g[2] / 2], dx: 44 });
      return d;
    },
    nilai: (p) => { const g = G(p); return [['x̄', `${koma(g[0], 2)} mm`], ['ȳ', `${koma(g[1], 2)} mm`], ['z̄', `${koma(g[2], 2)} mm`]]; },
    ket: pin ? 'Pin berdiri di pusat muka atas pelat dan diikat Fixed joint. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : simbol ? 'Boss sesumbu dengan pusat pelat, alasnya di muka atas pelat. Titik merah adalah pusat massa gabungan G. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
        : 'Tahan boss kuning lalu geser di atas pelat: pusat massa gabungan G (merah) ikut bergeser di garis antara G₁ dan G₂, tetapi selalu lebih dekat ke komponen yang lebih berat.',
  });
}
