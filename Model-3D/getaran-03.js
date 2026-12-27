/** Peraga 3D Getaran Mekanik Modul 3: gaya peredam viskos (Persamaan 1), empat regim redaman (Persamaan 3), dan logarithmic decrement (Persamaan 4). */
import {
  koma, angka, sin, sqrt, PI, exp, max, baja, bajaPutar, kuning, cat, bajaTerang, bajaHitam, karet, logam, mesh, gabung, balok, geser, baut, batang, pelatDasar, silinder, kawat,
  pegas, peredam, panah, bebas, rigTegak, layarTegak, jejak, getar, pilihan,
} from './getaran-alat.js';

/* Persamaan (1), suku cẋ: torak bergerak dengan laju tetap; gaya redaman melawan arah gerak dan sebanding dengan kecepatan. */
function viskos(host, opsi) {
  const dp = peredam({ R: 40, H: 190, batang: 170, lubang: 8 }), Z0 = 22, [a, b] = [dp.dalam[0] + 14, dp.dalam[1] - 26], P = b - a;
  const dasar = mesh(gabung([pelatDasar(170, 130, 16), geser(silinder(48, 16, 6), 0, 0, 0)]), cat()), mata = mesh(geser(silinder(13, 0, 16), 0, 0, 0), kuning()), F = panah(karet({ color: 0xe8e8ea }), 4), V = panah(kuning(), 4);
  for (const q of [dp.tabung, dp.isi]) q.position.z = Z0;
  const T = (p) => P / 1000 / p.v, arah = (p) => ((p.t / T(p)) % 2 < 1 ? 1 : -1), s = (p) => { const u = (p.t / T(p)) % 2; return a + P * (u < 1 ? u : 2 - u); }, puncak = (p) => Z0 + s(p) + dp.panjang + 16;
  return getar(host, opsi, {
    aria: 'Peraga 3D peredam viskos terbuka: torak berlubang bergerak di dalam minyak', p: { t: 0.18, c: 40, v: 0.3 }, lambat: 3, tombol: 'Gerakkan Torak', lantai: 0,
    geseran: [{ n: 'c', label: 'Koefisien Redaman c', min: 5, max: 80, langkah: 5, teks: (v) => `${Math.round(v)} N·s/m` }, { n: 'v', label: 'Kecepatan Torak ẋ', min: 0.1, max: 0.5, langkah: 0.05, teks: (v) => `${koma(v, 2)} m/s` }],
    benda: [{ id: 'tabung', nama: 'Tabung Berisi Minyak', info: 'diam; digambar terbuka', mesh: [dasar, dp.tabung, dp.isi] }, { id: 'torak', nama: 'Torak dan Batang', info: 'minyak mengalir lewat delapan lubang', mesh: [dp.torak, mata] }, { id: 'gaya', nama: 'Gaya Redaman', mesh: [F, V] }],
    susun(p) { dp.torak.naik(Z0 + s(p)); mata.position.z = puncak(p) - 16; const q = arah(p), z = puncak(p) - 40; V.arahkan([-46, 0, z - q * 20], [0, 0, q * (20 + 90 * p.v)]); const f = p.c * p.v * 2.4; F.arahkan([46, 0, z + q * 20], [0, 0, -q * max(6, f)]); },
    arah: { iso: [0.2, -1, 0.42] }, batas: () => ({ min: [-150, -70, 0], max: [150, 70, 420] }), garis() {},
    label: (p) => { const q = arah(p), z = puncak(p) - 40; return [{ t: 'ẋ', k: 'u', p: [-46, 0, z], dx: -22 }, { t: 'F = cẋ', p: [46, 0, z], dx: 42 }]; },
    nilai: (p) => [['F = c·ẋ', `${koma(p.c * p.v, 1)} N`], ['Daya Terbuang cẋ²', `${koma(p.c * p.v * p.v, 2)} W`]],
    ket: 'Torak kuning mendorong minyak lewat lubang kecil (gerak 3 kali lebih lambat). Panah putih, gaya redaman, selalu berlawanan arah dengan kecepatan dan menjadi dua kali lipat bila c atau ẋ digandakan. Energi yang hilang berubah menjadi panas pada minyak.',
  });
}

/* Persamaan (3): empat sistem identik, hanya ζ yang berbeda. Nilai mengikuti Animasi 2: ωn = 4 rad/s, x₀ = 0,05 m. */
function regim(host, opsi) {
  const W = 4, M = 5, K = M * W * W, X = [-225, -75, 75, 225], ZA = 374, ZM = 150, HM = 56, D = 34, N = 9, JK = 27;
  const gantung = mesh(gabung([geser(balok(610, 60, 18, 4), 0, 0, ZA), ...[-1, 1].flatMap((i) => [geser(balok(18, 60, ZA, 4), i * 310, 0, 0), geser(balok(60, 130, 12, 4), i * 310, 0, 0), baut(i * 310 - 18, -50, 12), baut(i * 310 + 18, 50, 12)])]), cat());
  const bahan = [kuning({ mm: true }), logam(0xe9ebee, { mm: true }), baja(), logam(0x5d6066, { mm: true })];
  const massa = bahan.map((b) => mesh(gabung([balok(96, 70, HM, 4, 1.4), geser(silinder(19, HM - 0.5, 4), -JK, 0, 0), geser(silinder(10, HM - 0.5, 4), JK, 0, 0)]), b));
  const ulir = X.map(() => pegas({ r: D / 2, n: N })), dp = X.map(() => peredam({ R: 13, H: 116, batang: 103, lubang: 5 }));
  /* Peredam menggantung: tabung terbalik pada balok atas, batang ke bawah menuju massa. */
  dp.forEach((d, i) => { d.mesh.forEach((m) => { m.geometry.rotateY(PI); m.position.set(X[i] + JK, 0, ZA); }); });
  const z = (p, i) => [0, p.z, 1, 2][i], x = (p, i) => p.A * bebas(p.t, W, z(p, i))[0];
  return getar(host, opsi, {
    aria: 'Peraga 3D empat sistem massa-pegas-peredam identik dengan rasio redaman berbeda', p: { t: 0, z: 0.2, A: 50 }, lepas: 'A', tombol: 'Lepaskan Bersama', lantai: 0,
    geseran: [{ n: 'z', label: 'ζ Sistem Kedua', min: 0.05, max: 0.9, langkah: 0.05, teks: (v) => koma(v, 2) }, { n: 'A', label: 'Simpangan Awal x₀', min: 10, max: 50, langkah: 5, teks: (v) => `${koma(v / 1000, 3)} m` }],
    benda: [{ id: 'rangka', nama: 'Rangka', info: 'penumpu tetap', mesh: [gantung] }, ...X.map((a, i) => ({ id: `p${i}`, nama: 'Pegas dan Peredam', info: (p) => `k = ${K} N/m, c = ${angka(2 * z(p, i) * M * W, 1)} N·s/m`, mesh: i ? [ulir[i], ...dp[i].mesh] : [ulir[i]] })),
      ...massa.map((m, i) => ({ id: `m${i}`, nama: ['Tak Teredam', 'Underdamped', 'Critically Damped', 'Overdamped'][i], info: (p) => `m = ${M} kg, ζ = ${angka(z(p, i), 2)}; tarik ke bawah lalu lepaskan`, mesh: [m], dof: ['A'], pose: (p, pos) => pos.set(X[i], 0, ZM - x(p, i)) }))],
    susun(p) { X.forEach((a, i) => { const q = ZM - x(p, i) + HM + 3.5; ulir[i].pasang([a - JK, 0, q], [a - JK, 0, ZA], kawat(K, D, N)); if (i) dp[i].torak.naik(q + dp[i].panjang); }); },
    ruang: 0.2, arah: { iso: [0.12, -1, 0.42] }, batas: () => ({ min: [-345, -66, 0], max: [345, 66, 430] }),
    garis(p, G) { for (const a of X) G.putus([a - 64, -38, ZM + HM / 2], [a + 64, -38, ZM + HM / 2], 'a', 14); },
    label: (p) => [...X.map((a, i) => ({ t: `ζ = ${angka(z(p, i), 2)}`, k: 'u', p: [a, 0, ZA + 18], dy: -16 })), ...X.map((a, i) => ({ t: koma(-x(p, i), 0), p: [a, -36, 62] }))],
    nilai: (p) => [['ωₙ', `${W} rad/s`], ['t', `${koma(p.t, 2)} s`], ['Angka di Bawah Massa', 'x (mm)']],
    ket: 'Keempat massa ditarik 50 mm lalu dilepas bersama (kecepatan sebenarnya). Bandingkan urutan berhentinya: ζ = 1 paling cepat tanpa melewati garis setimbang, ζ = 2 lebih lambat, dan ζ = 0 tidak pernah berhenti.',
  });
}

/* Persamaan (4): dua puncak berurutan → δ → ζ. Sistem mengikuti Animasi 4: m = 5 kg, k = 2000 N/m, x₀ = 0,05 m. */
function dekremen(host, opsi) {
  const M = 5, K = 2000, W = sqrt(K / M), A0 = 30, rig = rigTegak(), Z = rig.tengah, layar = layarTegak(150, 30, Z + 4, 290, 150), KIRI = 160, L = 270, LAMA = 1.4, x = (p, t = p.t) => A0 * bebas(t, W, p.z)[0];
  const Td = (p) => 2 * PI / (W * sqrt(1 - p.z ** 2)), puncak = (p, n) => A0 * exp(-p.z * W * n * Td(p)), tt = (p) => Math.min(p.t, LAMA), di = (t, q) => [KIRI + t / LAMA * L, 26, Z + q];
  return getar(host, opsi, {
    aria: 'Peraga 3D pengukuran rasio redaman dari dua puncak getaran bebas', p: { t: 1.4, z: 0.1 }, lambat: 6, tombol: 'Rekam Ulang', lantai: 0, detik(p, d) { p.t = p.t >= LAMA + 0.12 ? 0 : p.t + d; },
    geseran: [{ n: 'z', label: 'Rasio Redaman ζ', min: 0.02, max: 0.35, langkah: 0.01, teks: (v) => koma(v, 2) }],
    benda: [...rig.benda((p) => x(p), { pegas: `k = ${K} N/m`.replace('2000', '2.000'), peredam: (p) => `c = ${angka(2 * p.z * M * W, 1)} N·s/m`, massa: `${M} kg`, dof: [] }), { id: 'layar', nama: 'Layar Rekam', info: 'simpangan sejak massa dilepas', mesh: [layar] }],
    susun(p) { rig.pasang(x(p), K); }, arah: { iso: [0.28, -1, 0.34] }, batas: () => ({ min: [-190, -66, 0], max: [446, 66, 250] }),
    garis(p, G) {
      G.putus(di(0, 0), di(LAMA, 0), 'a', 30); let a = null; const n = 180; for (let i = 0; i <= n; i++) { const t = i / n * tt(p), b = di(t, x(p, t)); if (a) G.ruas(a, b, 'u'); a = b; }
      let e = null; for (let i = 0; i <= 40; i++) { const t = i / 40 * tt(p), b = di(t, A0 * exp(-p.z * W * t)); if (e && i % 2) G.ruas(e, b, 'a'); e = b; }
      for (const k of [1, 2]) if (tt(p) >= k * Td(p)) G.panah(di(k * Td(p), 0), di(k * Td(p), puncak(p, k)), [1, 0, 0], 'p', 4);
      G.ruas([75, -42, Z + x(p)], di(0, x(p)), 'a');
    },
    label: (p) => [1, 2].filter((k) => tt(p) >= k * Td(p)).map((k) => ({ t: `x${'₁₂'[k - 1]} = ${koma(puncak(p, k), 1)} mm`, p: di(k * Td(p), puncak(p, k)), dy: k === 1 ? -18 : 46, dx: k === 1 ? 14 : 20 })),
    nilai: (p) => { const d = Math.log(puncak(p, 1) / puncak(p, 2)); return tt(p) < 2 * Td(p) ? [['Menunggu', 'dua puncak']] : [['δ = ln(x₁/x₂)', koma(d, 4)], ['ζ = δ/√(4π² + δ²)', koma(d / sqrt(4 * PI * PI + d * d), 3)], ['ζ ≈ δ/(2π)', koma(d / 2 / PI, 3)]]; },
    ket: 'Layar merekam simpangan massa sejak dilepas (6 kali lebih lambat). Baca dua puncak berurutan, hitung δ, lalu dapatkan ζ dari Persamaan (4). Naikkan ζ sampai 0,35 dan lihat pendekatan δ/(2π) mulai meleset.',
  });
}

export const pasang = pilihan({ viskos, regim, dekremen });
