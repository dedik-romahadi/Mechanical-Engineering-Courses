/**
 * Peraga 3D Teknik Tenaga Listrik Modul 4 (sumber paralel): dua baterai pada satu rel memasok satu beban, seperti Gambar 6.
 * Tegangan rel V = Σ(E/r) / Σ(1/r), termasuk 1/RL bila beban terhubung (Persamaan 9); arus sumber I = (E − V)/r, negatif bila diisi.
 */
import { koma, mesh, ganti, peraga, pilihan, tepi, ringkas, tombol, kelompok, BAHAN, gabung, pipa, dus, balok, tabung, ekstrusi, poligon, rakit, geser, sirip, baterai, kutubAki, motorDC } from './dc.js';

const E1 = 12.8, R1 = 0.05;
export function paralel({ E2, r2, RL, beban }) {
  const G = 1 / R1 + 1 / r2 + (beban ? 1 / RL : 0), V = (E1 / R1 + E2 / r2) / G;
  return { V, I: [(E1 - V) / R1, (E2 - V) / r2], IL: beban ? V / RL : 0 };
}

function dua(host, opsi) {
  const XA = [-146, -40], YA = 62, KA = 1.35, XM = 88, YM = 60, YP = -30, YN = -54, ZP = 13, ZN = 9;
  const aki = XA.map((x) => rakit([['beton', balok(x, YA, 0, 58, 44, 4)], ...baterai(x, YA, 4, KA)]));
  /* Rel tembaga positif dan negatif pada isolator. */
  const rp = rakit([['tembaga', dus(-176, YP - 3.5, ZP, 138, YP + 3.5, ZP + 3)], ['porselen', gabung([-160, -92, 18, 126].map((x) => sirip(x, YP, 2, 2, 3.8, ZP - 2, 5, 18)))]]);
  const rn = rakit([['alum', dus(-176, YN - 3.5, ZN, 138, YN + 3.5, ZN + 3)], ['porselen', gabung([-160, -92, 18, 126].map((x) => sirip(x, YN, 2, 2, 3.8, ZN - 2, 4, 18)))]]);
  const papan = rakit([['tanah', dus(-186, YN - 12, -3, 148, YP + 12, 0)]]), motor = rakit(geser(motorDC(0, 0, 0.95), XM, YM));
  const kP = XA.map((x) => { const [a, b, c] = kutubAki(x, YA, KA)[0]; return mesh(pipa([[a, b, c + 4], [a, b - 14, c + 7], [a, b - 38, c - 4], [a, YP + 8, ZP + 6], [a, YP, ZP + 3]], 1.7, 12), BAHAN.kuning()); });
  const kN = XA.map((x) => { const [a, b, c] = kutubAki(x, YA, KA)[1]; return mesh(pipa([[a, b, c + 4], [a, b - 14, c + 7], [a, b - 40, c], [a, YP - 6, ZP + 14], [a, YN + 8, ZN + 6], [a, YN, ZN + 3]], 1.7, 12), BAHAN.karet()); });
  /* Sakelar pisau di antara rel positif dan motor. */
  const SX = 72, SY = 2, kotak = rakit([['porselen', dus(SX - 7, SY - 16, 2, SX + 7, SY + 14, 6)], ['tembaga', gabung([dus(SX - 3, SY - 13, 6, SX + 3, SY - 10, 15), dus(SX - 3, SY + 8, 6, SX + 3, SY + 11, 15)])]]), pisau = mesh(null, BAHAN.tembaga()), gagang = mesh(null, BAHAN.kuning());
  const kM = [mesh(gabung([pipa([[SX, SY - 11.5, 11], [SX, SY - 18, 14], [SX, YP + 6, ZP + 5], [SX, YP, ZP + 3]], 1.7, 12), pipa([[SX, SY + 10, 11], [SX + 1, SY + 18, 16], [SX + 6, YM - 14, 38], [XM - 9, YM - 3, 43]], 1.7, 12)]), BAHAN.kuning()), mesh(pipa([[XM - 2, YM - 3, 43], [XM + 8, YM - 22, 40], [XM + 16, SY, 24], [XM + 16, YP - 4, ZP + 12], [XM + 16, YN + 8, ZN + 6], [XM + 16, YN, ZN + 3]], 1.7, 12), BAHAN.karet())];
  /* Batang arus di sebelah kanan tiap sumber dan beban; panah arus di tanah antara sumber dan rel. */
  const TX = [...XA, XM], XS = [XA[0] + 50, XA[1] + 50, XM + 58], tinggi = (I) => Math.max(1.5, Math.abs(I) * 2.7), sel = TX.map(() => mesh(null, BAHAN.kuning({ roughness: 0.5 }))), panah = TX.map(() => mesh(null, BAHAN.kuning({ roughness: 0.55 })));
  const bentuk = (x, y0, y1, I) => { const s = Math.sign(y1 - y0), L = Math.abs(y1 - y0), w = 1.6 + Math.abs(I) * 0.22, k = w + 4.5, h = Math.min(L * 0.55, k * 1.3), g = ekstrusi(poligon([[0, -w], [L - h, -w], [L - h, -k], [L, 0], [L - h, k], [L - h, w], [0, w]]), 1.6); g.rotateZ(s * Math.PI / 2); g.translate(x, y0, 0.3); return g; };
  const arus = (p) => { const h = paralel(p); return [...h.I, h.IL]; }, sirk = (p) => (E1 - p.E2) / (R1 + p.r2);
  const DAFTAR = [{ E2: 12.2, r2: 0.08, RL: 0.6, beban: 1 }, { E2: 12.2, r2: 0.08, RL: 0.6, beban: 0 }, { E2: 12.8, r2: 0.08, RL: 0.6, beban: 1 }, { E2: 11.6, r2: 0.2, RL: 0.6, beban: 1 }], kel = kelompok('keadaan', DAFTAR, (p, i) => Object.entries(DAFTAR[i]).every(([k, v]) => Math.abs(p[k] - v) < 1e-6));
  const b = (id, nama, info, m) => ({ id, nama, info, mesh: m }), A = (I) => `${koma(Math.abs(I), 2)} A`, isi = (I) => (I < -0.005 ? 'diisi' : 'memasok');
  return peraga(host, opsi, {
    aria: 'Peraga 3D dua baterai yang diparalel pada satu rel untuk memasok motor DC, dengan panah dan batang yang menunjukkan arus tiap sumber', p: { E2: 12.2, r2: 0.08, RL: 0.6, beban: 1 }, lantai: -3, simbolDiam: true,
    geseran: [{ n: 'E2', label: 'GGL Baterai 2, E₂', min: 11, max: 13.4, langkah: 0.1, teks: (v) => `${koma(v, 1)} V` }, { n: 'r2', label: 'Hambatan Dalam, r₂', min: 0.02, max: 0.3, langkah: 0.01, teks: (v) => `${koma(v, 2)} Ω` }, { n: 'RL', label: 'Beban, R<sub>L</sub>', min: 0.3, max: 3, langkah: 0.1, teks: (v) => `${koma(v, 1)} Ω` }, { n: 'beban', min: 0, max: 1, langkah: 1, tampil: () => false }],
    benda: [b('b1', 'Baterai 1', (p) => `12,8 V; 0,05 Ω; ${isi(arus(p)[0])} ${A(arus(p)[0])}`, aki[0]), b('b2', 'Baterai 2', (p) => `${koma(p.E2, 1)} V; ${koma(p.r2, 2)} Ω; ${isi(arus(p)[1])} ${A(arus(p)[1])}`, aki[1]), b('kp', 'Kabel Positif', '', kP), b('kn', 'Kabel Negatif', '', kN), b('rp', 'Rel Positif', (p) => `${koma(paralel(p).V, 2)} V`, rp), b('rn', 'Rel Negatif', '0 V, acuan', rn), b('papan', 'Dudukan Rel', '', papan),
      b('motor', 'Beban: Motor DC', (p) => (p.beban ? `${koma(p.RL, 1)} Ω menarik ${A(arus(p)[2])}` : 'terlepas dari rel'), [...motor, ...kM]), b('sakelar', 'Sakelar Beban', (p) => (p.beban ? 'tertutup' : 'terbuka'), [...kotak, pisau, gagang]),
      ...panah.map((m, i) => ({ ...b(`p${i}`, i === 2 ? 'Arus Beban' : `Arus Baterai ${i + 1}`, (p) => A(arus(p)[i]), [m]), tampil: (p) => Math.abs(arus(p)[i]) > 0.005 })), ...sel.map((m, i) => b(`I${i}`, i === 2 ? 'Arus Beban' : `Arus Baterai ${i + 1}`, (p) => `${A(arus(p)[i])}${i < 2 && arus(p)[i] < -0.005 ? ', masuk ke baterai' : ''}`, [m]))],
    susun(p) {
      const I = arus(p), a = p.beban ? 0 : 1.05, e = [SX, SY + 9.5 - 24 * Math.cos(a), 14 + 24 * Math.sin(a)];
      ganti(pisau, a, () => pipa([[SX, SY + 9.5, 14], e], 1.5, 8)); ganti(gagang, a, () => pipa([[e[0] - 5, e[1], e[2] + 1], [e[0] + 5, e[1], e[2] + 1]], 1.8, 12));
      I.forEach((v, i) => {
        const x = TX[i], merah = i < 2 && v < -0.005, warna = merah ? 0xd0402c : 0xf2a900;
        ganti(sel[i], v.toFixed(3), () => dus(XS[i] - 9, YA - 9, 0, XS[i] + 9, YA + 9, tinggi(v))); sel[i].material.color.setHex(warna); panah[i].material.color.setHex(warna);
        if (Math.abs(v) > 0.005) ganti(panah[i], v.toFixed(3), () => (i === 2 ? bentuk(x + 36, YP + 8, 36, v) : v > 0 ? bentuk(x + 1, 36, YP + 8, v) : bentuk(x + 1, YP + 8, 36, v)));
      });
    },
    arah: { iso: tepi(host, 1) ? [-0.35, -1, 1] : [-0.12, -1, 0.72] }, batas: () => ({ min: [-188, -68, 0], max: [160, 84, 62 + tepi(host, 90)] }), batasTetap: true, garis() {},
    label: (p) => { const h = paralel(p), I = arus(p); return [...I.map((v, i) => ({ t: i < 2 && v < -0.005 ? `Diisi ${A(v)}` : A(v), k: 'u', p: [XS[i], YA, tinggi(v)], dy: -14 })), { t: 'Baterai 1', p: [XA[0] - 28, YA - 22, 0], dx: -14, dy: 16 }, { t: 'Baterai 2', p: [XA[1] - 28, YA - 22, 0], dx: -14, dy: 16 }, { t: p.beban ? 'Beban' : 'Beban Lepas', p: [XM, YM, 42], dy: -16 }, { t: `Rel: ${koma(h.V, 2)} V`, k: 'u', p: [18, YN, 0], dy: 22 }]; },
    nilai: (p) => { const h = paralel(p), I = h.I, awas = (v) => (v < -0.005 ? 'awas' : ''); return ringkas(host, [['V Rel', `${koma(h.V, 2)} V`], ['I₁', `${koma(I[0], 2)} A`, awas(I[0])], ['I₂', `${koma(I[1], 2)} A`, awas(I[1])], ['I Beban', `${koma(h.IL, 2)} A`], ['Sirkulasi Tanpa Beban', `${koma(Math.abs(sirk(p)), 2)} A`]], [3]); },
    atas: tombol('Keadaan sumber', 'keadaan', ['Beban Terhubung', 'Beban Dilepas', 'GGL Sama', 'Baterai 2 Lemah']), ...kel,
    ket: 'Lebar panah dan tinggi batang sebanding dengan arus. Panah dan batang merah berarti baterai itu diisi oleh pasangannya. Baterai 1 tetap 12,8 V dan 0,05 Ω. Nilai awalnya sama dengan Gambar 6 dan Tabel 6: 16,88 A dan 3,05 A pada rel 11,96 V. Bentuk peralatan khas, tidak berskala.',
  });
}

export const pasang = pilihan({ dua });
