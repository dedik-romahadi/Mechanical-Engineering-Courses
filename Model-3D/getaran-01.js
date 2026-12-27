/** Peraga 3D Getaran Mekanik Modul 1: getaran harmonik massa-pegas (Persamaan 1–2) dan sistem massa-pegas-peredam (Persamaan 4–5). */
import {
  koma, ribuan, angka, sin, cos, sqrt, PI, exp, max, bajaPutar, kuning, karet, cat, bajaHitam, mesh, ganti, gabung, balok, geser, baut, batang, keX, silinder, rusukBaja, kawat,
  pegas, panah, papan, jejak, bebas, rigTegak, layarTegak, getar, pilihan,
} from './getaran-alat.js';

/* Persamaan (1): m dan k di atas rel tanpa gesekan; pena di massa menggambar x(t) di kertas yang ditarik ke depan. */
function shm(host, opsi) {
  const D = 40, N = 9, X0 = -270, Y = 0, Z = 58, Lk = 200, wn = (p) => sqrt(p.k / p.m), sisi = (p) => rusukBaja(p.m);
  const dinding = mesh(gabung([balok(22, 150, 150, 4), geser(balok(70, 150, 14, 4), 24, 0, 0), ...[-52, 52].map((y) => baut(40, y, 14))]), cat());
  dinding.position.x = X0 - 11;
  const rel = mesh(gabung([-24, 24].map((y) => batang(6, [X0, y, 24], [250, y, 24]))), bajaPutar()), ujung = mesh(geser(balok(18, 96, 46, 4), 259, 0, 0), cat());
  const kereta = mesh(gabung([geser(balok(64, 84, 10, 3), 0, 0, 32), ...[-24, 24].map((y) => geser(keX(silinder(9.5, -26, 52)), 0, y, 24)), geser(balok(10, 34, 5, 1), 0, -52, 32), geser(silinder(2.2, 0, 30), 0, -62, 6)]), bajaHitam());
  const massa = mesh(null, kuning({ mm: true })), ulir = pegas({ r: D / 2, d: 4, n: N }), kertas = papan(330, Lk + 24); kertas.position.set(0, -62 - Lk / 2 + 2, 0);
  const x = (p, t) => p.A * cos(wn(p) * t);
  return getar(host, opsi, {
    aria: 'Peraga 3D massa di atas rel yang bergetar harmonik oleh pegas dan menggambar simpangannya', p: { t: 1, m: 5, k: 2000, A: 100 }, lepas: 'A', lambat: 6, tombol: 'Lepaskan', lantai: 0,
    geseran: [{ n: 'm', label: 'Massa m', min: 1, max: 20, langkah: 0.5, teks: (v) => `${angka(v, 1)} kg` }, { n: 'k', label: 'Kekakuan k', min: 200, max: 5000, langkah: 100, teks: (v) => `${ribuan(v)} N/m` }, { n: 'A', label: 'Amplitudo A', min: 20, max: 100, langkah: 5, teks: (v) => `${koma(v / 1000, 3).replace(/0$/, '')} m` }],
    benda: [
      { id: 'dinding', nama: 'Dinding', info: 'penumpu tetap', mesh: [dinding, rel, ujung] }, { id: 'pegas', nama: 'Pegas', info: (p) => `k = ${ribuan(p.k)} N/m, kawat ⌀${koma(kawat(p.k, D, N), 1)} mm`, mesh: [ulir] },
      { id: 'massa', nama: 'Massa', info: (p) => `${angka(p.m, 1)} kg; tarik lalu lepaskan`, mesh: [massa, kereta], dof: ['A'], pose: (p, pos) => pos.set(x(p, p.t), 0, 0) }, { id: 'kertas', nama: 'Kertas Rekam', info: 'ditarik ke depan dengan laju tetap', mesh: [kertas] },
    ],
    susun(p) { const s = sisi(p); ganti(massa, p.m, () => geser(balok(s, s, s, 3, 1.5), 0, 0, 42)); ulir.pasang([X0, Y, Z], [x(p, p.t) - s / 2, Y, Z], kawat(p.k, D, N)); },
    ruang: 0.16, arah: { iso: [0.55, -1, 0.72] }, batas: () => ({ min: [-292, -272, 0], max: [268, 70, 150] }),
    garis(p, G) {
      jejak(G, { asal: [0, -62, 4], u: [0, -1, 0], v: [1, 0, 0], L: Lk, lama: 1, f: (s) => (p.t - s < 0 ? null : x(p, p.t - s)) });
      for (const s of [-1, 1]) G.putus([s * p.A, -62, 4], [s * p.A, -62 - Lk, 4], 'a', 20);
    },
    ukuran: (p) => [[[0, -62 - Lk, 4], [p.A, -62 - Lk, 4], [0, -8, 0], 'A', { dy: 14 }]],
    label: () => [{ t: 'x = 0', p: [0, -62 - Lk, 4], dx: -34, dy: 14 }, { t: 'Waktu 1 s', p: [-150, -62 - Lk / 2, 4] }],
    nilai: (p) => { const w = wn(p), a = x(p, p.t) / 1000; return [['ωₙ = √(k/m)', `${koma(w, 2)} rad/s`], ['T = 2π/ωₙ', `${koma(2 * PI / w, 3)} s`], ['x', `${koma(a, 3)} m`], ['v', `${koma(-p.A / 1000 * w * sin(w * p.t), 2)} m/s`]]; },
    ket: 'Tarik massa kuning lalu tekan Lepaskan; gerak ditampilkan 6 kali lebih lambat. Ubah A: periode T tidak berubah. Ubah m atau k: jarak antarpuncak pada kertas ikut berubah.',
  });
}

/* Persamaan (4)–(5): tiga gaya pada massa saling meniadakan setiap saat. */
function sdof(host, opsi) {
  const rig = rigTegak(), Z = rig.tengah, wn = (p) => sqrt(p.k / p.m), z = (p) => p.c / 2 / sqrt(p.k * p.m), layar = layarTegak(150, 30, Z, 230, 130), KIRI = 160;
  const F = [panah(kuning()), panah(bajaPutar({ color: 0xf4f4f4 })), panah(karet({ color: 0x85858c }))];
  const keadaan = (p) => bebas(p.t, wn(p), z(p)).map((q) => q * p.A);              // [x, v/ωn, a/ωn²] mm
  const gaya = (p) => { const [x, v, a] = keadaan(p), w = wn(p); return [p.k * x / 1000, p.c * v * w / 1000, p.m * a * w * w / 1000]; };
  const sk = (p) => 78 / max(1, p.k * 0.03), N0 = (v) => `${koma(v, 1)} N`;
  return getar(host, opsi, {
    aria: 'Peraga 3D sistem massa-pegas-peredam satu derajat kebebasan dengan tiga gaya yang seimbang', p: { t: 0.36, m: 5, k: 2000, c: 20, A: 30 }, lepas: 'A', lambat: 6, tombol: 'Lepaskan', lantai: 0,
    geseran: [{ n: 'm', label: 'Massa m', min: 2, max: 20, langkah: 0.5, teks: (v) => `${angka(v, 1)} kg` }, { n: 'k', label: 'Kekakuan k', min: 500, max: 5000, langkah: 100, teks: (v) => `${ribuan(v)} N/m` }, { n: 'c', label: 'Koefisien Redaman c', min: 0, max: 60, langkah: 1, teks: (v) => `${Math.round(v)} N·s/m` }, { n: 'A', min: -30, max: 30, langkah: 1 }],
    benda: [...rig.benda((p) => keadaan(p)[0]), { id: 'layar', nama: 'Layar Rekam', info: 'simpangan 1,5 s terakhir', mesh: [layar] }, { id: 'gaya', nama: 'Gaya pada Massa', mesh: F }],
    susun(p) { const x = keadaan(p)[0], f = gaya(p); rig.pasang(x, p.k); F.forEach((m, i) => m.arahkan([-46 + i * 46, -52, Z + x], [0, 0, -f[i] * sk(p)])); },
    arah: { iso: [0.3, -1, 0.36] }, batas: () => ({ min: [-215, -66, 0], max: [384, 66, 262] }),
    garis(p, G) {
      const w = wn(p), q = z(p), o = { asal: [KIRI, 26, Z], u: [1, 0, 0], v: [0, 0, 1], L: 210, lama: 1.5 }; jejak(G, { ...o, f: (s) => (p.t - s < 0 ? null : p.A * bebas(p.t - s, w, q)[0]) });
      if (q > 0) for (const s of [-1, 1]) jejak(G, { ...o, warna: 'a', tengah: false, n: 40, f: (d) => (p.t - d < 0 ? null : s * p.A / sqrt(1 - q * q) * exp(-q * w * (p.t - d))) });
      G.ruas([75, -42, Z + keadaan(p)[0]], [KIRI, 26, Z + keadaan(p)[0]], 'a');
    },
    label: (p) => { const x = keadaan(p)[0], f = gaya(p); return ['kx', 'cẋ', 'mẍ'].map((t, i) => ({ t: `${t} = ${N0(f[i])}`, k: 'u', p: [-46 + i * 46, -52, Z + x - f[i] * sk(p)], dx: [-22, 0, 24][i], dy: f[i] > 0 ? 15 : -15 })).filter((_, i) => Math.abs(f[i] * sk(p)) > 10); },
    nilai: (p) => { const w = wn(p), q = z(p), f = gaya(p); return [['ωₙ', `${koma(w, 2)} rad/s`], ['ζ', koma(q, 3)], ['ω<sub>d</sub>', `${koma(w * sqrt(1 - q * q), 2)} rad/s`], ['mẍ + cẋ + kx', N0(f[0] + f[1] + f[2])]]; },
    ket: 'Tarik massa lalu tekan Lepaskan (6 kali lebih lambat). Panah kuning, putih, dan abu-abu mewakili gaya pegas, gaya redaman, dan gaya inersia pada massa; jumlahnya selalu nol seperti Persamaan (4). Selubung abu-abu pada layar meluruh menurut Persamaan (5).',
  });
}

export const pasang = pilihan({ shm, sdof });
