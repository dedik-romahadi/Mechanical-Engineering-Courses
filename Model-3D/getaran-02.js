/** Peraga 3D Getaran Mekanik Modul 2: peran massa, pegas, dan peredam terhadap energi (Persamaan 1–2) dan jumlah derajat kebebasan (Persamaan 4). */
import {
  koma, ribuan, angka, sin, cos, sqrt, PI, baja, kuning, cat, bajaTerang, karet, mesh, ganti, gabung, balok, geser, baut, pelatDasar, silinder, revolusi, kaca, bajaPutar,
  bebas, rigTegak, kolom, getar, tombolPilih, pilihan,
} from './getaran-alat.js';

/* Persamaan (1): energi berpindah antara massa dan pegas, lalu habis di peredam. */
function energi(host, opsi) {
  const rig = rigTegak(), wn = (p) => sqrt(p.k / p.m), z = (p) => p.c / 2 / sqrt(p.k * p.m), x = (p) => bebas(p.t, wn(p), z(p)).map((q) => q * p.A), HB = 170, XB = [185, 255, 325], R = 22;
  const kakiTabung = mesh(gabung([geser(balok(230, 74, 12, 6), 255, 0, 0), ...XB.map((a) => geser(silinder(R + 6, 12, 6), a, 0, 0)), ...XB.map((a) => geser(silinder(R + 4, 18 + HB, 6), a, 0, 0))]), cat());
  const kacaTabung = mesh(gabung(XB.map((a) => geser(revolusi([[R, 18], [R + 2, 18], [R + 2, 18 + HB], [R, 18 + HB]]), a, 0, 0))), kaca(0xdfe6ea, 0.16, { roughness: 0.08 }), false);
  const isi = [kuning(), bajaTerang(), karet({ color: 0xc0392b, roughness: 0.6 })].map((b) => mesh(null, b));
  const E = (p) => { const [q, v] = x(p), e0 = p.k * p.A ** 2 / 2e6, ek = p.k * v * v / 2e6, ep = p.k * q * q / 2e6; return [ek, ep, Math.max(0, e0 - ek - ep), e0]; };
  return getar(host, opsi, {
    aria: 'Peraga 3D perpindahan energi antara massa, pegas, dan peredam', p: { t: 0.19, m: 5, k: 2000, c: 12, A: 30 }, lepas: 'A', lambat: 8, tombol: 'Lepaskan', lantai: 0,
    geseran: [{ n: 'm', label: 'Massa m', min: 2, max: 20, langkah: 0.5, teks: (v) => `${angka(v, 1)} kg` }, { n: 'k', label: 'Kekakuan k', min: 500, max: 5000, langkah: 100, teks: (v) => `${ribuan(v)} N/m` }, { n: 'c', label: 'Koefisien Redaman c', min: 0, max: 60, langkah: 1, teks: (v) => `${Math.round(v)} N·s/m` }, { n: 'A', min: -30, max: 30, langkah: 1 }],
    benda: [...rig.benda((p) => x(p)[0]), { id: 'tabung', nama: 'Penakar Energi', info: 'tinggi isi sebanding dengan energi', mesh: [kakiTabung, kacaTabung, ...isi] }],
    susun(p) { rig.pasang(x(p)[0], p.k); const e = E(p); isi.forEach((m, i) => { const h = (HB - 4) * (e[3] ? e[i] / e[3] : 0); m.visible = h > 0.4; if (m.visible) ganti(m, Math.round(h * 4), () => geser(silinder(R - 1, 18.5, h), XB[i], 0, 0)); }); },
    arah: { iso: [0.3, -1, 0.4] }, batas: () => ({ min: [-200, -66, 0], max: [366, 66, 246] }),
    label: (p) => ['½mẋ²', '½kx²', 'Terbuang'].map((t, i) => ({ t, p: [XB[i], 0, 24 + HB], dy: [-16, -16, -40][i] })),
    garis() {},
    nilai: (p) => { const e = E(p), J = (v) => `${koma(v, 3)} J`; return [['Kinetik', J(e[0])], ['Potensial', J(e[1])], ['Terbuang', J(e[2])], ['Jumlah', J(e[3])]]; },
    ket: 'Tarik massa lalu tekan Lepaskan (8 kali lebih lambat). Energi bolak-balik antara massa dan pegas; setiap ayunan sebagian hilang di peredam. Buat c = 0: tabung merah kosong dan ayunan tidak pernah berhenti.',
  });
}

/* Persamaan (4): rangka bertingkat dengan n massa = n koordinat = n frekuensi pribadi. */
function dof(host, opsi) {
  const H = 84, TB = 20, LB = 190, DB = 110, warna = [kuning({ mm: true }), baja(), baja()], lantai = [0, 1, 2].map((i) => mesh(geser(balok(LB, DB, TB, 5, 1.4), 0, 0, 0), warna[i])), tiang = [0, 1, 2].map(() => [0, 1, 2, 3].map(() => kolom({ b: 14, t: 3 })));
  const dasar = mesh(pelatDasar(270, 170, 16), cat()), Z = (i) => 16 + (i + 1) * H + i * TB;
  const wr = (n, j) => 2 * sin((2 * j - 1) * PI / (2 * (2 * n + 1)));                  // ω/√(k/m) rangka geser seragam
  const phi = (n, j) => { const v = [...Array(n)].map((_, i) => sin((i + 1) * (2 * j - 1) * PI / (2 * n + 1))), m = Math.max(...v.map(Math.abs)); return v.map((q) => q / m); };
  const x = (p, i) => (i < 0 ? 0 : 26 * phi(p.n + 1, p.j)[i] * cos(wr(p.n + 1, p.j) * p.t)), pil = tombolPilih('n', ['1-DoF', '2-DoF', '3-DoF'], 'Jumlah derajat kebebasan');
  return getar(host, opsi, {
    aria: 'Peraga 3D rangka bertingkat dengan satu, dua, atau tiga derajat kebebasan', p: { t: 0, n: 2, j: 1 }, lantai: 0, detik(p, d) { p.t += d * 2.6; }, atas: pil.html,
    geseran: [{ n: 'j', label: 'Mode', min: 1, max: 3, langkah: 1, tampil: (p) => p.n > 0, teks: (v) => `ke-${Math.round(v)}` }, { n: 'n', min: 0, max: 2, langkah: 1 }],
    rem(p) { p.j = Math.min(p.j, p.n + 1); }, siap(a) { pil.pasang(a, () => ({ j: 1 })); }, perbarui: pil.tandai,
    benda: [{ id: 'dasar', nama: 'Dasar', info: 'diam', mesh: [dasar] }, ...lantai.map((m, i) => ({ id: `m${i}`, nama: `Massa m${'₁₂₃'[i]}`, info: `koordinat x${'₁₂₃'[i]}`, mesh: [m], tampil: (p) => i <= p.n, pose: (p, pos) => pos.set(x(p, i), 0, Z(i)) })),
      ...tiang.map((t, i) => ({ id: `k${i}`, nama: `Kolom Lentur k${'₁₂₃'[i]}`, info: 'bekerja sebagai pegas mendatar', mesh: t, tampil: (p) => i <= p.n }))],
    susun(p) { tiang.forEach((t, i) => { if (i <= p.n) t.forEach((m, q) => { const a = q < 2 ? -LB / 2 + 12 : LB / 2 - 12, b = (q % 2 ? 1 : -1) * (DB / 2 - 16); m.pasang(a + x(p, i - 1), b, i ? Z(i - 1) + TB : 16, a + x(p, i), Z(i)); }); }); },
    arah: { iso: [0.5, -1, 0.42] }, batas: () => ({ min: [-240, -90, 0], max: [190, 90, 370] }),
    garis(p, G) { for (let i = 0; i <= p.n; i++) { const z = Z(i) + TB / 2, y = -DB / 2 - 4; G.putus([LB / 2, y, z - 26], [LB / 2, y, z + 26], 'a', 8); if (Math.abs(x(p, i)) > 2) G.panah([LB / 2, y, z], [LB / 2 + x(p, i), y, z], [0, 0, 1], 'u', 5); } },
    label: (p) => [...Array(p.n + 1)].map((_, i) => ({ t: `x${'₁₂₃'[i]}`, k: 'u', p: [LB / 2 + Math.max(0, x(p, i)), -DB / 2 - 4, Z(i) + TB / 2], dx: 22 })),
    nilai: (p) => [['Jumlah Koordinat', String(p.n + 1)], ['Jumlah Frekuensi', String(p.n + 1)], ['ω Mode Ini', `${koma(wr(p.n + 1, p.j), 3)} √(k/m)`]],
    ket: 'Pilih jumlah derajat kebebasan, lalu tekan Getarkan. Setiap massa yang ditambahkan memerlukan satu koordinat baru dan menghasilkan satu frekuensi pribadi baru. Semua massa sama besar dan semua kolom sama kaku.',
  });
}

export const pasang = pilihan({ energi, dof });
