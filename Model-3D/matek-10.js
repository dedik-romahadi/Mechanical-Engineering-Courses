/**
 * Peraga 3D Matematika Teknik Modul 10: beban mendadak F₀·H(t) pada pelat berpegas dan berperedam,
 * X(s) = F₀/[s·(ms² + cs + k)] dari keadaan diam. Respons diperoleh dari invers Laplace-nya.
 */
import { koma, silinder, bajaPutar, bajaHitam, mesh, ganti, logam, kuning, karet, peraga, pilihan, tepi, rapi, ribuan, grafik, gabung, geser, balok, baut, cat, nirkarat, pegas, peredam } from './sistem-alat.js';
import { langkah } from './sisken-05.js';

const M = 20, SK = 200, Z0 = 124, TA = -0.3, TM = 2, XS = [-72, 72], YS = [-38, 38];   // kg, mm gambar per meter, muka bawah pelat, rentang waktu (s)

function bebanMendadak(host, opsi) {
  const x = (p, t = p.t) => (t <= 0 ? 0 : langkah(M, p.c, p.k, p.F, t)), z = (p) => Z0 - x(p) * SK, sisi = (p) => p.c / (2 * M), wd = (p) => Math.sqrt(Math.max(0, p.k / M - sisi(p) ** 2));
  const alas = mesh(balok(-140, -76, 0, 280, 152, 12, 8), logam(0x5b5e63, { mm: true })), tiang = mesh(gabung([...[-122, 104].map((u) => balok(u, -16, 12, 18, 32, 262, 3)), balok(-128, -20, 274, 256, 40, 18, 4)]), logam(0x74777c, { mm: true })), dudukan = mesh(gabung([...XS.flatMap((u) => YS.map((v) => geser(silinder(17, 0, 3, 0.8), u, v, 12))), ...[[-113, -50], [113, -50], [-113, 50], [113, 50]].map(([u, v]) => baut(u, v, 12, 9))]), bajaHitam());
  const silinderA = mesh(gabung([silinder(24, 196, 74, 1), geser(silinder(28, 0, 8, 1), 0, 0, 190), geser(silinder(28, 0, 8, 1), 0, 0, 266)]), nirkarat()), slang = mesh(gabung([geser(silinder(4, 0, 12), 0, -26, 246)].map((g) => { g.translate(0, 26, -246); g.rotateX(Math.PI / 2); g.translate(0, -23, 250); return g; })), kuning());
  const pelat = mesh(balok(-94, -58, 0, 188, 116, 12, 6), kuning({ mm: true })), alur = mesh(gabung([geser(silinder(26, 0, 6, 1), 0, 0, 12)]), karet()), batang = mesh(gabung([silinder(9, 18, 128, 0.6), geser(silinder(20, 0, 8, 1), 0, 0, 18)]), nirkarat());
  const D = peredam(11, 58, 58), pg = XS.flatMap((u) => YS.map((v) => ({ u, v, m: mesh(null, bajaPutar({ color: 0xb4b7bb })) })));
  const gr = grafik('Grafik simpangan pelat terhadap waktu', (p) => ({ x: [TA, TM], y: [0, 1.75 * p.F / p.k], sumbu: 't (s)', kiri: '−0,3', kanan: '2', kurva: [{ titik: [[0, 0], [0, 1.75 * p.F / p.k]], w: 'a', putus: true, nama: 'beban dipasang, t = 0' }, { f: (t) => x(p, t), w: 'u', nama: 'x(t)' }], datar: [{ y: p.F / p.k, w: 'p', nama: 'x(∞) = F₀/k' }], kini: p.t, titik: [[p.t, x(p), 'u']] }));
  return peraga(host, opsi, {
    aria: 'Peraga 3D silinder pneumatik yang menekan pelat kuning di atas empat pegas dan satu peredam', p: { F: 200, c: 80, k: 2000, t: 0.3 }, lantai: 0,
    geseran: [{ n: 'F', label: 'Gaya F₀', min: 50, max: 200, langkah: 10, teks: (v) => `${Math.round(v)} N` }, { n: 'c', label: 'Redaman c', min: 40, max: 480, langkah: 10, teks: (v) => `${Math.round(v)} N·s/m` }, { n: 'k', label: 'Kekakuan k', min: 1500, max: 4000, langkah: 100, teks: (v) => `${ribuan(v)} N/m` }, { n: 't', label: 'Waktu t', min: TA, max: TM, langkah: 0.01, teks: (v) => `${koma(v, 2)} s` }],
    benda: [{ id: 'alas', nama: 'Alas dan Rangka', info: 'diam', mesh: [alas, tiang, dudukan] }, { id: 'silinder', nama: 'Silinder Pneumatik', info: (p) => (p.t < 0 ? 'belum bertekanan' : `menekan dengan F₀ = ${Math.round(p.F)} N`), mesh: [silinderA, slang] }, { id: 'pelat', nama: 'Pelat', info: (p) => `massa 20 kg, x = ${koma(x(p), 3)} m`, mesh: [pelat, alur], pose: (p, pos) => pos.set(0, 0, z(p)) },
      { id: 'batang', nama: 'Batang Silinder', info: 'selalu menempel pada pelat', mesh: [batang], pose: (p, pos) => pos.set(0, 0, z(p)) }, ...pg.map(({ u, v, m }, i) => ({ id: `p${i}`, nama: 'Pegas', info: (p) => `kekakuan total k = ${ribuan(p.k)} N/m`, mesh: [m], pose: (p, pos) => pos.set(u, v, 15) })),
      { id: 'badan', nama: 'Peredam', info: (p) => `c = ${Math.round(p.c)} N·s/m`, mesh: [mesh(D.badan, cat(0x2d3034))], pose: (p, pos) => pos.set(0, 0, 12) }, { id: 'tusuk', nama: 'Batang Peredam', info: '', mesh: [mesh(D.batang, nirkarat())], pose: (p, pos) => pos.set(0, 0, z(p)) }],
    susun(p) { const l = Math.round((z(p) - 15) * 10) / 10; for (const { m } of pg) ganti(m, l, () => pegas(12, 3.6, 7, l)); },
    arah: { iso: [0.36, -1, 0.3] }, batas: () => ({ min: [-150 - tepi(host, 10), -78, 0], max: [170, 78, 336] }), batasTetap: true,
    garis(p, G) { G.putus([-92, -59, Z0], [140, -59, Z0], 'p'); if (p.t >= 0) G.panah([-46, -30, z(p) + 12 + 20 + p.F * 0.2], [-46, -30, z(p) + 13], [1, 0, 0], 'p', 8); },
    ukuran: (p) => (x(p) * SK > 5 ? [[[94, -58, Z0], [94, -58, z(p)], [32, 0, 0], `x = ${koma(x(p), 3)} m`, { w: 'u', dx: 16 }]] : []),
    label: (p) => [{ t: p.t < 0 ? 'Belum Ada Beban' : `F₀ = ${Math.round(p.F)} N`, p: [-46, -30, z(p) + 36 + p.F * 0.2], dx: -30, dy: -6 }, { t: 'Silinder', p: [24, 0, 232], dx: 44 }, { t: 'Pegas k', p: [-84, -38, 60], dx: -36 }, { t: 'Peredam c', p: [10, 0, 56], dx: 8, dy: 34 }],
    nilai: (p) => [['Input', p.t < 0 ? 'F(t) = 0' : 'F(t) = F₀'], ['x(t)', `${koma(x(p), 3)} m`], ['Pole', wd(p) > 0 ? `−${rapi(sisi(p), 2)} ± j${koma(wd(p), 2)}` : 'Dua Pole Nyata']],
    jalan: { nama: 'Pasang Beban Mendadak', detik(p, dt) { p.t += dt * 0.35; if (p.t >= TM) p.t = TA; } }, bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Massa pelat 20 kg. Beban step F₀·H(t) menjadi F₀/s, sehingga X(s) = F₀/[s·(ms² + cs + k)]. Pole s = 0 memberi simpangan akhir F₀/k, sedangkan sepasang pole lain memberi osilasi yang meluruh. Besarkan c: bagian nyata pole menjauh dari nol dan osilasi cepat hilang. Gerak diperlambat; simpangan digambar dengan skala lebih besar daripada alatnya.',
  });
}
export const pasang = pilihan({ bebanMendadak });
