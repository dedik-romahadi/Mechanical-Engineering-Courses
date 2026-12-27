/**
 * Peraga 3D Matematika Teknik Modul 14: getaran pompa sebagai jumlah harmonik,
 * v(t) = A₁·sin(2πt) + A₂·sin(2π·2t) + A₃·sin(2π·5,7t) dengan t dalam putaran poros (amplitudo bawaan dari Animasi 5).
 */
import { T, PUTAR, koma, silinder, bajaHitam, karet, mesh, ganti, logam, kuning, peraga, pilihan, tombol, kelompok, rangkai, tepi, rapi, grafik, gabung, geser, keX, balok, tabung, baut, cat, nirkarat, pipa, lengkung, motor, ekstrusi } from './sistem-alat.js';

const ZR = 34, ZC = 74, SK = 2.6, NP = 3;                         // tinggi pelat rangka, sumbu poros di atas pelat, mm gambar per satuan v, putaran

function pompa(host, opsi) {
  const v = (p, t = p.t) => p.A * Math.sin(PUTAR * t) + p.B * Math.sin(PUTAR * 2 * t) + p.C * Math.sin(PUTAR * 5.7 * t), z = (p) => ZR + v(p) * SK;
  const alas = mesh(balok(-214, -74, 0, 330, 148, 12, 8), logam(0x5b5e63, { mm: true })), bantal = [-184, 86].flatMap((u) => [-48, 48].map((w) => ({ u, w, m: mesh(null, karet()) })));
  const rangka = mesh(balok(-204, -64, 0, 310, 128, 10, 6), logam(0x74777c, { mm: true })), mtr = mesh(geser(motor(110, 36), -194, 0, ZC), logam(0x8d9299, { mm: true })), kakiM = mesh(gabung([balok(-172, -34, 10, 72, 68, ZC - 44, 3), balok(-32, -22, 10, 58, 44, ZC - 30, 3), balok(40, -30, 10, 30, 60, ZC - 62, 3)]), bajaHitam());
  const bantalan = mesh(gabung([geser(keX(silinder(24, 0, 66, 1.6)), -36, 0, ZC), geser(keX(silinder(30, 0, 6, 1)), 24, 0, ZC), balok(-14, -13, ZC + 20, 26, 26, 8, 2)]), logam(0x9a9da2, { mm: true }));
  const rumah = mesh(gabung([geser(keX(tabung(45, 57, 0, 36, 80)), 38, 0, ZC), geser(keX(silinder(57, 0, 8, 1)), 30, 0, ZC), ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * PUTAR + 0.1, g = baut(0, 0, 0, 5); g.rotateY(Math.PI / 2); return geser(g, 74, 51 * Math.cos(a), ZC + 51 * Math.sin(a)); }), geser(silinder(15, 0, 40, 0.6), 56, 38, ZC + 45), geser(silinder(25, 0, 7, 1), 56, 38, ZC + 85)]), cat(0x35506a));
  const bilah = () => { const s = new T.Shape(), n = 14, q = (u, r) => { const f = u * 1.15; return [(9 + 31 * u) * Math.cos(f + r), (9 + 31 * u) * Math.sin(f + r)]; }; for (let i = 0; i <= n; i++) { const c = q(i / n, 0.05); if (i) s.lineTo(...c); else s.moveTo(...c); } for (let i = n; i >= 0; i--) s.lineTo(...q(i / n, -0.06)); s.closePath(); return s; };
  const putar = mesh(gabung([geser(keX(silinder(7, 0, 128, 0.6)), -86, 0, 0), geser(keX(silinder(20, 0, 14, 1)), -78, 0, 0), geser(keX(silinder(20, 0, 14, 1)), -60, 0, 0), geser(keX(silinder(41, 0, 4, 0.6)), 41, 0, 0), geser(keX(silinder(9, 0, 27, 2)), 41, 0, 0), ...Array.from({ length: 6 }, (_, i) => { const g = keX(ekstrusi(bilah(), 20, 0.4)); g.rotateX(i * PUTAR / 6); return geser(g, 45, 0, 0); })]), kuning());
  const sensor = mesh(gabung([geser(silinder(8, 0, 14, 1), -1, 0, ZC + 28), geser(silinder(3.4, 0, 6, 0.4), -1, 0, ZC + 42)]), cat(0xc23a2e)), kabel = mesh(pipa(lengkung([[-1, 0, ZC + 47], [-1, 4, ZC + 58], [-6, 28, ZC + 56], [-10, 46, ZC + 10], [-12, 52, 11]]), 1.7, 9), bajaHitam({ color: 0x1b1c1e }));
  const k2 = kelompok('kondisi', [{ C: 0 }, { C: 0.4 }], (p, i) => (i ? p.C > 0 : p.C === 0));
  const gr = grafik('Grafik getaran pompa terhadap putaran poros', (p) => ({ x: [0, NP], y: [-1.6, 1.6], sumbu: 't (putaran poros)', kiri: '0', kanan: '3', kurva: [{ f: (t) => p.A * Math.sin(PUTAR * t) + p.B * Math.sin(PUTAR * 2 * t), w: 'a', putus: true, nama: 'hanya 1× dan 2×' }, { f: (t) => v(p, t), w: 'u', nama: 'v(t) terukur' }], kini: p.t, titik: [[p.t, v(p), 'u']] }));
  const diRangka = { pose: (p, pos) => pos.set(0, 0, z(p)) };
  return peraga(host, opsi, {
    aria: 'Peraga 3D pompa sentrifugal dengan motor, kopling dan impeler kuning, serta sensor getaran merah di rumah bantalan', p: { A: 0.5, B: 0.3, C: 0.4, t: 0.2 }, lantai: 0,
    atas: tombol('Kondisi pompa', 'kondisi', ['Normal (1× dan 2×)', 'Bantalan Cacat (+5,7×)']),
    geseran: [{ n: 'A', label: 'Amplitudo 1×', min: 0, max: 0.7, langkah: 0.05, teks: (x) => rapi(x, 2) }, { n: 'B', label: 'Amplitudo 2×', min: 0, max: 0.5, langkah: 0.05, teks: (x) => rapi(x, 2) }, { n: 'C', label: 'Amplitudo 5,7×', min: 0, max: 0.5, langkah: 0.05, teks: (x) => rapi(x, 2) }, { n: 't', label: 'Waktu t', min: 0, max: NP, langkah: 0.005, teks: (x) => `${koma(x, 2)} putaran` }],
    benda: [{ id: 'alas', nama: 'Pondasi', info: 'diam', mesh: [alas] }, ...bantal.map(({ u, w, m }, i) => ({ id: `b${i}`, nama: 'Bantalan Karet', info: '', mesh: [m], pose: (p, pos) => pos.set(u, w, 12) })), { id: 'rangka', nama: 'Rangka', info: 'ikut bergetar', mesh: [rangka, kakiM], ...diRangka }, { id: 'motor', nama: 'Motor', info: '', mesh: [mtr], ...diRangka }, { id: 'bantalan', nama: 'Rumah Bantalan', info: 'tempat sensor dipasang', mesh: [bantalan], ...diRangka },
      { id: 'rumah', nama: 'Rumah Pompa', info: 'tutup depannya dilepas', mesh: [rumah], ...diRangka }, { id: 'putar', nama: 'Kopling, Poros, dan Impeler', info: 'satu putaran = satu periode komponen 1×', mesh: [putar], pose: (p, pos, q) => { pos.set(0, 0, z(p) + ZC); q.setFromAxisAngle(new T.Vector3(1, 0, 0), PUTAR * p.t); } }, { id: 'sensor', nama: 'Akselerometer', info: (p) => `v = ${koma(v(p), 2)}`, mesh: [sensor, kabel], ...diRangka }],
    susun(p) { const l = Math.round((z(p) - 12) * 10) / 10; for (const { m } of bantal) ganti(m, l, () => silinder(13 + (22 - l) * 0.25, 0, l, 1.4)); },
    arah: { iso: [0.85, -1, 0.42] }, batas: () => ({ min: [-216, -76, 0], max: [118, 76, 212 + tepi(host, 30)] }), batasTetap: true,
    label: (p) => [{ t: `Sensor v = ${koma(v(p), 2)}`, p: [-1, 0, ZR + ZC + 48], dy: -24 }, { t: 'Impeler', k: 'u', p: [66, 0, ZR + ZC - 28], dx: 78, dy: 6 }, { t: 'Motor', p: [-140, 0, ZR + ZC + 44], dy: -14 }, { t: 'Kopling', k: 'u', p: [-62, -20, ZR + ZC - 10], dy: 40, dx: -8 }],
    nilai: (p) => [['Komponen 1×', koma(p.A * Math.sin(PUTAR * p.t), 2)], ['Komponen 2×', koma(p.B * Math.sin(PUTAR * 2 * p.t), 2)], ['Komponen 5,7×', koma(p.C * Math.sin(PUTAR * 5.7 * p.t), 2), p.C > 0 ? 'awas' : ''], ['Jumlah v(t)', koma(v(p), 2)]],
    jalan: { nama: 'Putar Pompa', detik(p, dt) { p.t = (p.t + dt * 0.22) % NP; } }, bawah: gr.html, ...rangkai(gr, k2),
    ket: 'Amplitudo bawaan 0,5, 0,3, dan 0,4 sama dengan pilihan pompa di Animasi 5. Komponen 1× dan 2× berulang tepat setiap putaran poros. Komponen 5,7× bukan kelipatan bulat putaran, jadi bentuk getarannya berbeda dari satu putaran ke putaran berikutnya. Sensor hanya merekam jumlahnya; spektrum memisahkannya kembali. Getaran digambar sangat diperbesar dan diperlambat.',
  });
}
export const pasang = pilihan({ pompa });
