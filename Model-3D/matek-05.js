/**
 * Peraga 3D Matematika Teknik Modul 5: suspensi seperempat mobil, m·y″ + c·y′ + k·y = 0 dengan y(0) = 0,05 m dan y′(0) = 0.
 * Tiga karakter mengemudi pada Analogi 2 = tiga kasus akar persamaan karakteristik.
 */
import { PUTAR, koma, silinder, bajaPutar, bajaHitam, karet, mesh, ganti, logam, kuning, putaran, peraga, pilihan, tombol, kelompok, rangkai, ribuan, grafik, gabung, geser, keY, balok, cat, nirkarat, pegas, peredam } from './sistem-alat.js';

const M = 300, K = 2700, Y0 = 0.05, SK = 600, ZB = 196, TM = 4, CK = 2 * Math.sqrt(M * K);   // c kritis = 1.800 N·s/m
/** Gerak bebas dari simpangan Y0 tanpa kecepatan awal untuk ketiga kasus akar. */
function gerak(c, t) {
  const s = c / (2 * M), D = c * c - 4 * M * K;
  if (Math.abs(D) < 1) return Y0 * (1 + s * t) * Math.exp(-s * t);
  if (D < 0) { const b = Math.sqrt(-D) / (2 * M); return Y0 * Math.exp(-s * t) * (Math.cos(b * t) + s / b * Math.sin(b * t)); }
  const q = Math.sqrt(D) / (2 * M), a = -s + q, b = -s - q; return Y0 * (b * Math.exp(a * t) - a * Math.exp(b * t)) / (b - a);
}
const SIFAT = [['Sedan (c = 540)', 540], ['Sport (c = 1.800)', 1800], ['Truk (c = 3.600)', 3600]];

function suspensi(host, opsi) {
  const y = (p, t = p.t) => gerak(p.c, t), zB = (p) => ZB + y(p) * SK, D = (p) => p.c * p.c - 4 * M * K;
  const kasus = (p) => (Math.abs(D(p)) < 1 ? 'Akar Kembar' : D(p) < 0 ? 'Kompleks' : 'Dua Akar Real');
  const alas = mesh(balok(-130, -96, 0, 260, 150, 8, 6), logam(0x5b5e63, { mm: true }));
  const ban = mesh(keY(putaran([[36, -19], [54, -19], [58, -14], [58.6, 0], [58, 14], [54, 19], [36, 19], [36, -19]], false, 80)), karet()), velg = mesh(gabung([keY(putaran([[30, -17], [36, -17], [36, 17], [30, 17], [30, -17]], false, 64)), keY(silinder(9, -12, 24, 1)), ...[0, 1, 2, 3, 4].map((i) => { const g = balok(6, -5, -4, 26, 10, 8, 0, 1); g.rotateY(i * PUTAR / 5); return g; })]), nirkarat());
  const S = peredam(9, 84, 92), lengan = mesh(gabung([balok(-24, -78, 46, 48, 44, 9, 8), balok(-13, -38, 55, 26, 10, 22, 2), keY(silinder(6, -30, 18))].map((g, i) => (i === 2 ? geser(g, 0, 0, 66) : g))), bajaHitam()), dudukan = mesh(gabung([geser(silinder(23, 0, 4, 1), 0, -56, 78)]), bajaHitam());
  const pg = mesh(null, bajaPutar({ color: 0xb4b7bb })), badan = mesh(gabung([balok(-112, -86, 0, 224, 142, 34, 12, 2), balok(-26, -82, -5, 52, 52, 5, 6)]), kuning({ mm: true }));
  const k3 = kelompok('sifat', SIFAT.map(([, c]) => ({ c, t: 0 })), (p, i) => p.c === SIFAT[i][1]);
  const gr = grafik('Grafik simpangan badan mobil terhadap waktu', (p) => ({ x: [0, TM], y: [-0.045, 0.055], sumbu: 't (s)', kiri: '0', kanan: '4', kurva: [...SIFAT.filter(([, c]) => c !== p.c).map(([, c]) => ({ f: (t) => gerak(c, t), w: 'a', pudar: 0.55 })), { f: (t) => y(p, t), w: 'u', nama: 'y(t) dengan c ini' }], datar: [{ y: 0, w: 'p', nama: 'posisi setimbang' }], kini: p.t, titik: [[p.t, y(p), 'u']] }));
  return peraga(host, opsi, {
    aria: 'Peraga 3D suspensi seperempat mobil: badan mobil kuning di atas pegas dan peredam yang bertumpu pada lengan roda', p: { c: 540, t: 0.25 }, lantai: 0,
    atas: tombol('Karakter suspensi', 'sifat', SIFAT.map(([n]) => n)),
    geseran: [{ n: 'c', label: 'Redaman c', min: 200, max: 4000, langkah: 20, teks: (v) => `${ribuan(v)} N·s/m` }, { n: 't', label: 'Waktu t', min: 0, max: TM, langkah: 0.01, teks: (v) => `${koma(v, 2)} s` }],
    benda: [{ id: 'alas', nama: 'Jalan', info: '', mesh: [alas] }, { id: 'ban', nama: 'Roda', info: 'dianggap diam', mesh: [ban, velg], pose: (p, pos) => pos.set(0, 0, 66.6) }, { id: 'lengan', nama: 'Lengan Roda', info: '', mesh: [lengan, dudukan] },
      { id: 'peredam', nama: 'Peredam', info: (p) => `c = ${ribuan(p.c)} N·s/m`, mesh: [mesh(S.badan, cat(0x2d3034))], pose: (p, pos) => pos.set(0, -56, 55) }, { id: 'batang', nama: 'Batang Peredam', info: 'bergerak bersama badan mobil', mesh: [mesh(S.batang, nirkarat())], pose: (p, pos) => pos.set(0, -56, zB(p) - 5) },
      { id: 'pegas', nama: 'Pegas', info: `k = ${ribuan(K)} N/m`, mesh: [pg], pose: (p, pos) => pos.set(0, -56, 82) }, { id: 'badan', nama: 'Badan Mobil', info: (p) => `m = ${M} kg, y = ${koma(y(p), 3)} m`, mesh: [badan], pose: (p, pos) => pos.set(0, 0, zB(p)) }],
    susun(p) { const L = Math.round((zB(p) - 5 - 82) * 10) / 10; ganti(pg, L, () => pegas(17, 4, 5, L)); },
    arah: { iso: [0.34, -1, 0.3] }, batas: () => ({ min: [-150, -98, 0], max: [184, 58, 300] }), batasTetap: true,
    garis(p, G) { G.putus([114, -86, ZB], [150, -86, ZB], 'p'); }, ukuran: (p) => (Math.abs(y(p)) > 0.006 ? [[[112, -86, ZB], [112, -86, zB(p)], [30, 0, 0], `y = ${koma(y(p), 3)} m`, { w: 'u', dx: 14 }]] : []),
    label: (p) => [{ t: `m = ${M} kg`, k: 'u', p: [0, -86, zB(p) + 18], tetap: true }, { t: 'Pegas k', p: [18, -56, 130], dx: 44 }, { t: 'Peredam c', p: [-9, -56, 118], dx: -58 }],
    nilai: (p) => [['D = c² − 4mk', D(p) === 0 ? '0' : ribuan(D(p)).replace('-', '−')], ['Jenis Akar', kasus(p)], ['y(t)', `${koma(y(p), 3)} m`]],
    jalan: { nama: 'Lepaskan Badan Mobil', detik(p, dt) { p.t += dt * 0.6; if (p.t >= TM) p.t = 0; } }, bawah: gr.html, ...rangkai(gr, k3),
    ket: `Contoh memakai m = 300 kg dan k = 2.700 N/m, sehingga c kritis = 2√(mk) = ${ribuan(CK)} N·s/m. Badan mobil dilepas dari y = 0,05 m tanpa kecepatan awal. Sedan berayun melewati posisi setimbang, sport kembali paling cepat tanpa berayun, dan truk kembali pelan. Ban dianggap diam dan simpangan digambar diperbesar.`,
  });
}
export const pasang = pilihan({ suspensi });
