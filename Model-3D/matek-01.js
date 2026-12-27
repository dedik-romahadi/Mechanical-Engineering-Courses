/**
 * Peraga 3D Matematika Teknik Modul 1: massa yang tergantung pada pegas, m·x″ + k·x = 0.
 * Gerak x = A·cos(ωt) dengan ω = √(k/m) dimasukkan kembali ke persamaannya: kedua suku selalu berjumlah nol.
 */
import { koma, silinder, bajaPutar, bajaHitam, mesh, ganti, logam, kuning, peraga, pilihan, tepi, rapi, grafik, gabung, geser, balok, baut, nirkarat, pegas, tabung } from './sistem-alat.js';

const A = 0.1, SK = 400, Z0 = 170, TM = 6;                       // simpangan awal (m), mm gambar per meter, letak muka massa saat x = 0

function gantung(host, opsi) {
  const w = (p) => Math.sqrt(p.k / p.m), x = (p, t = p.t) => A * Math.cos(w(p) * t), a = (p, t = p.t) => -(w(p) ** 2) * x(p, t), zM = (p) => Z0 - x(p) * SK, H = (p) => 44 + 8 * p.m;
  const rangka = mesh(gabung([balok(-110, -60, 0, 220, 120, 10, 8), balok(-104, -14, 10, 20, 28, 296, 3), balok(84, -14, 10, 20, 28, 296, 3), balok(-110, -18, 306, 220, 36, 18, 4)]), logam(0x74777c, { mm: true }));
  const baut4 = mesh(gabung([[-94, -44], [94, -44], [-94, 44], [94, 44]].map(([u, v]) => baut(u, v, 10, 9))), bajaHitam()), kait = mesh(gabung([geser(silinder(18, 0, 8, 1), 0, 0, 298), geser(silinder(7, 0, 6), 0, 0, 292)]), nirkarat());
  const pg = mesh(null, bajaPutar({ color: 0xb4b7bb })), massa = mesh(null, kuning({ mm: true })), piring = mesh(gabung([silinder(20, 0, 5, 1), tabung(2, 6, 5, 4)]), nirkarat()), jarum = mesh(balok(40, -2, -1.4, 26, 4, 2.8, 0), kuning());
  const skala = mesh(gabung([balok(68, -4, 60, 14, 6, 216, 1)]), logam(0xd4d6d9)), garisS = mesh(gabung(Array.from({ length: 11 }, (_, i) => balok(68.5, -5, Z0 - 80 + i * 16 - 0.6, i % 5 === 0 ? 11 : 6, 1.2, 1.2, 0, 0))), bajaHitam({ color: 0x18191b }));
  const gr = grafik('Grafik suku m·x″ dan k·x terhadap waktu', (p) => ({ x: [0, TM], y: [-1.15 * p.k * A, 1.15 * p.k * A], sumbu: 't (s)', kiri: '0', kanan: '6', kurva: [{ f: (t) => p.m * a(p, t), w: 'm', nama: 'm·x″' }, { f: (t) => p.k * x(p, t), w: 'u', nama: 'k·x' }], datar: [{ y: 0, w: 'p', nama: 'jumlahnya' }], kini: p.t, titik: [[p.t, p.m * a(p), 'm'], [p.t, p.k * x(p), 'u'], [p.t, 0, 'p']] }));
  return peraga(host, opsi, {
    aria: 'Peraga 3D massa kuning yang tergantung pada pegas di rangka baja dan bergerak naik turun', p: { m: 2, k: 50, t: 0.14 }, lantai: 0,
    geseran: [{ n: 'm', label: 'Massa m', min: 1, max: 5, langkah: 0.5, teks: (v) => `${rapi(v)} kg` }, { n: 'k', label: 'Kekakuan k', min: 10, max: 100, langkah: 5, teks: (v) => `${Math.round(v)} N/m` }, { n: 't', label: 'Waktu t', min: 0, max: TM, langkah: 0.01, teks: (v) => `${koma(v, 2)} s` }],
    benda: [{ id: 'rangka', nama: 'Rangka', info: 'diam', mesh: [rangka, baut4, kait] }, { id: 'skala', nama: 'Mistar', info: 'jarak garis 0,04 m', mesh: [skala, garisS] },
      { id: 'pegas', nama: 'Pegas', info: (p) => `k·x = ${koma(p.k * x(p), 2)} N`, mesh: [pg], pose: (p, pos) => pos.set(0, 0, zM(p) + 5) },
      { id: 'massa', nama: 'Massa', info: (p) => `m = ${rapi(p.m)} kg, x = ${koma(x(p), 3)} m`, mesh: [massa, piring, jarum], pose: (p, pos) => pos.set(0, 0, zM(p)) }],
    susun(p) { ganti(pg, Math.round(zM(p) * 10), () => pegas(14, 3.4, 9, 292 - zM(p) - 5)); ganti(massa, p.m, () => gabung([balok(-40, -32, -H(p), 80, 64, H(p), 5, 1.2)])); },
    arah: { iso: [0.36, -1, 0.26] }, batas: () => ({ min: [-112, -62, 0], max: [150 + tepi(host, 20), 62, 326] }), batasTetap: true,
    garis(p, G) {
      G.putus([-60, -34, Z0], [66, -34, Z0], 'p');
      const g = p.k * x(p), u = Math.sign(g) || 1, c = [-62, -34, zM(p) - H(p) / 2], L = Math.min(76, Math.abs(g) * 9); if (L > 6) G.panah([c[0], c[1], c[2]], [c[0], c[1], c[2] + u * L], [1, 0, 0], 'p', 7);
    },
    label: (p) => [{ t: `m = ${rapi(p.m)} kg`, k: 'u', p: [0, -34, zM(p) - H(p) / 2], dy: 0, tetap: true }, { t: 'Gaya Pegas −k·x', p: [-62, -34, zM(p) - H(p) / 2], dx: -10, dy: 26 }, { t: 'x = 0', p: [82, -4, Z0], dx: 26 }, { t: 'Pegas k', p: [-14, 0, (292 + zM(p)) / 2], dx: -40 }],
    nilai: (p) => [['x', `${koma(x(p), 3)} m`], ['m·x″', `${koma(p.m * a(p), 2)} N`], ['k·x', `${koma(p.k * x(p), 2)} N`], ['m·x″ + k·x', '0 N']],
    jalan: { nama: 'Lepaskan Massa', detik(p, dt) { p.t += dt; if (p.t >= TM) p.t = 0; } }, bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Simpangan x diukur ke bawah dari titik setimbang. Massa dilepas dari x = 0,1 m tanpa kecepatan awal. Gerak x = 0,1·cos(ωt) dengan ω = √(k/m) adalah solusi m·x″ + k·x = 0: setiap saat garis merah dan garis kuning saling meniadakan sehingga jumlahnya nol.',
  });
}
export const pasang = pilihan({ gantung });
