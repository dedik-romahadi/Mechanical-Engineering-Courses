/** Peraga 3D Getaran Mekanik Modul 11: spektrum sinyal rig putar (Persamaan 1 dan 4) dan aliasing pada cakram yang disampel (Persamaan 6). */
import { koma, ribuan, angka, sin, cos, sqrt, PI, abs, min, max, floor, bajaPutar, kuning, cat, mesh, gabung, balok, geser, porosX, cakramX, lubangLingkar, rumahBantalan, pelatDasar, silinder, keX, layarTegak, jejak, spektrum as garisSpektrum, rigPutar, getar, pilihan } from './getaran-alat.js';

/* Sinyal = jumlah tiga sinus: 1× (takseimbang), 2× (ketidaklurusan), dan 5× (kerusakan bantalan sebagai contoh komponen cepat). */
function spektrum(host, opsi) {
  const rig = rigPutar(), FS = 1000, N = 500, beban = mesh(geser(porosX(4.6, 50, 20), 0, 0, 31), kuning()), papanT = layarTegak(-205, 66, 262, 205, 110), papanF = layarTegak(12, 66, 262, 205, 110), HZ = 186 / 260;
  const fr = (p) => p.n / 60, K = (p) => [[1, p.a], [2, p.b], [5, p.c]], s = (p, t) => K(p).reduce((q, [k, a]) => q + a * sin(2 * PI * k * fr(p) * t), 0);
  return getar(host, opsi, {
    aria: 'Peraga 3D rig motor dan poros dengan accelerometer, sinyal waktu, dan spektrumnya', p: { t: 0.004, n: 1800, a: 3, b: 1.5, c: 1 }, lambat: 40, lantai: 0, tombol: 'Putar', ruang: 0.22,
    geseran: [{ n: 'n', label: 'Putaran', min: 600, max: 3000, langkah: 60, teks: (v) => `${ribuan(v)} rpm` }, { n: 'a', label: 'Komponen 1×', min: 0, max: 5, langkah: 0.5, teks: (v) => `${angka(v, 1)} mm/s` }, { n: 'b', label: 'Komponen 2×', min: 0, max: 5, langkah: 0.5, teks: (v) => `${angka(v, 1)} mm/s` }, { n: 'c', label: 'Komponen 5×', min: 0, max: 5, langkah: 0.5, teks: (v) => `${angka(v, 1)} mm/s` }],
    benda: [...rig.benda((p) => ({ z: 0.28 * s(p, p.t), n: 2 * PI * fr(p) * p.t }), { ikutPoros: [beban] }), { id: 'papanT', nama: 'Layar Domain Waktu', info: 'sinyal 0,2 s terakhir', mesh: [papanT] }, { id: 'papanF', nama: 'Layar Domain Frekuensi', info: '0 sampai 250 Hz; fₛ = 1.000 Hz, N = 500', mesh: [papanF] }],
    arah: { iso: [0.16, -1, 0.34] }, batas: () => ({ min: [-222, -80, 0], max: [222, 80, 330] }),
    garis(p, G) {
      jejak(G, { asal: [-199, 63, 262], u: [1, 0, 0], v: [0, 0, 1], L: 192, lama: 0.2, n: 300, warna: 'p', f: (q) => s(p, p.t - q) * min(3.1, 48 / max(1, p.a + p.b + p.c)) });
      garisSpektrum(G, [18, 63, 224], 193, K(p).map(([k, a]) => [k * fr(p) * HZ, a * 14]));
    },
    label: (p) => [{ t: 'x(t)', p: [-190, 63, 306], dx: 10 }, ...K(p).filter(([k, a]) => a > 0.3).map(([k, a]) => ({ t: `${k}×`, k: 'u', p: [18 + k * fr(p) * HZ, 63, 224 + a * 14], dy: -9 }))],
    nilai: (p) => [['f = rpm/60', `${angka(fr(p), 1)} Hz`], ['Resolusi Δf = fₛ/N', `${angka(FS / N, 1)} Hz`], ['RMS √(ΣA²/2)', `${koma(sqrt(K(p).reduce((q, [, a]) => q + a * a / 2, 0)), 2)} mm/s`]],
    ket: 'Accelerometer kuning hanya merasakan jumlah semua getaran. Di layar kiri bentuknya sulit dibaca; di layar kanan setiap komponen berdiri sendiri di frekuensinya, yaitu 1×, 2×, dan 5× putaran. Nolkan satu komponen dan lihat garis mana yang hilang. Gerak 40 kali lebih lambat.',
  });
}

function alias(host, opsi) {
  const X = [-118, 118], ZP = 116, R = 74, alasG = mesh(gabung([pelatDasar(440, 130, 14), ...X.map((x) => { const g = rumahBantalan({ r: 9, R: 24, H: ZP - 14, t: 26, lebar: 100 }); g.rotateZ(PI / 2); return geser(g, x, 30, ZP); })]), cat());
  const cakramG = () => { const g = gabung([cakramX(R, -7, 14, lubangLingkar(8, 34, 7)), porosX(20, -13, 6), porosX(9, 7, 62)]); g.rotateZ(PI / 2); return g; }, tanda = () => { const g = geser(porosX(9, -11, 4), 0, 0, 58); g.rotateZ(PI / 2); return g; }, C = X.map(() => [mesh(cakramG(), bajaPutar()), mesh(tanda(), kuning())]), papanA = layarTegak(-215, 56, 262, 430, 100);
  const fa = (p) => p.f - Math.round(p.f / p.s) * p.s, tn = (p, t) => floor(t * p.s + 1e-9) / p.s, th = (p, i) => 2 * PI * p.f * (i ? tn(p, p.t) : p.t);
  return getar(host, opsi, {
    aria: 'Peraga 3D dua cakram: putaran sebenarnya dan putaran yang terlihat dari hasil sampling', p: { t: 0.02, f: 12, s: 10 }, lambat: 5, lantai: 0, tombol: 'Putar', ruang: 0.24,
    geseran: [{ n: 'f', label: 'Frekuensi Sinyal f', min: 1, max: 20, langkah: 1, teks: (v) => `${Math.round(v)} Hz` }, { n: 's', label: 'Laju Sampling fₛ', min: 5, max: 60, langkah: 1, teks: (v) => `${Math.round(v)} Hz` }],
    benda: [{ id: 'alas', nama: 'Dudukan', mesh: [alasG] }, { id: 'papan', nama: 'Layar Sinyal', info: 'putih: sinyal asli; kuning: titik sampel yang dihubungkan', mesh: [papanA] }, ...C.map((m, i) => ({ id: `c${i}`, nama: i ? 'Cakram Hasil Sampling' : 'Cakram Sebenarnya', info: i ? 'hanya bergerak pada saat sampel diambil' : 'berputar terus-menerus', mesh: m, pose: (p, pos, q) => { pos.set(X[i], 0, ZP); q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, th(p, i)); } }))],
    arah: { iso: [0.16, -1, 0.26] }, batas: () => ({ min: [-224, -66, 0], max: [224, 66, 318] }),
    garis(p, G) {
      const L = 416, T = 0.5, X0 = -208, y = 53, z = (t) => 262 + 34 * sin(2 * PI * p.f * t), t0 = p.t - T;
      jejak(G, { asal: [X0, y, 262], u: [1, 0, 0], v: [0, 0, 1], L, lama: T, n: 360, warna: 'p', f: (q) => 34 * sin(2 * PI * p.f * (p.t - q)) });
      let a = null; for (let k = Math.floor(p.t * p.s); k / p.s >= t0; k--) { const t = k / p.s, b = [X0 + (p.t - t) / T * L, y, z(t)]; if (a) G.ruas(a, b, 'u'); G.ruas([b[0] - 3, y, b[2]], [b[0] + 3, y, b[2]], 'u'); G.ruas([b[0], y, b[2] - 3], [b[0], y, b[2] + 3], 'u'); a = b; }
    },
    label: () => [{ t: 'Sebenarnya', p: [X[0], -66, 14], dy: 6 }, { t: 'Hasil Sampling', k: 'u', p: [X[1], -66, 14], dy: 6 }],
    nilai: (p) => [['Batas Nyquist fₛ/2', `${angka(p.s / 2, 1)} Hz`], ['f Terbaca |f − k·fₛ|', `${angka(abs(fa(p)), 1)} Hz`], ['Keadaan', p.f < p.s / 2 ? 'Terekam Benar' : p.f === p.s / 2 ? 'Tepat di Batas' : fa(p) < 0 ? 'Aliasing, Arah Terbalik' : 'Aliasing']],
    ket: 'Kedua cakram berputar sama cepat, tetapi cakram kanan hanya digambar pada saat sampel diambil. Dengan f = 12 Hz dan fₛ = 10 Hz, cakram itu tampak berputar 2 Hz. Naikkan fₛ di atas 24 Hz agar putarannya terbaca benar (5 kali lebih lambat).',
  });
}

export const pasang = pilihan({ spektrum, alias });
