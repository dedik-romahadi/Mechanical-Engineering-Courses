/** Peraga 3D Getaran Mekanik Modul 6: gerak dasar (Persamaan 2), rotor takseimbang (Persamaan 4–5), dan penyeimbangan satu atau dua bidang (Animasi 5). */
import {
  koma, ribuan, angka, sin, cos, sqrt, PI, RAD, hypot, baja, bajaPutar, bajaTerang, bajaHitam, kuning, cat, karet, mesh, gabung, balok, geser, baut, silinder, cakramX, lubangLingkar, porosX, pelatDasar, keX,
  panah, jejak, rigTegak, layarTegak, rumahBantalan, mesinPegas, dmf, trans, tombolPilih, getar, pilihan,
} from './getaran-alat.js';

/* Persamaan (2): dasar bergerak y(t), massa menjawab x(t). */
function basis(host, opsi) {
  const M = 5, K = 2000, WN = 20, Y = 6, rig = rigTegak(), Z = rig.tengah, layar = layarTegak(150, 30, Z, 270, 150), KIRI = 160;
  const penggetar = mesh(gabung([geser(pelatDasar(200, 130, 12), 0, 0, -84), geser(silinder(46, 0, 44, 3), 0, 0, -72)]), cat()), batangG = mesh(silinder(16, -32, 32), bajaPutar());
  const w = (p) => p.r * WN, y = (p, t = p.t) => Y * sin(w(p) * t), ph = (p) => { const a = 2 * p.z * p.r; return Math.atan2(a * p.r * p.r, 1 - p.r * p.r + a * a); }, x = (p, t = p.t) => Y * trans(p.r, p.z) * sin(w(p) * t - ph(p));
  const zonk = (p) => (p.r < sqrt(2) - 0.03 ? 'Diperbesar' : p.r > sqrt(2) + 0.03 ? 'Terisolasi' : 'Batas √2');
  return getar(host, opsi, {
    aria: 'Peraga 3D massa di atas pegas dan peredam yang dasarnya digetarkan penggetar', p: { t: 1.04, r: 1, z: 0.1 }, lambat: 6, lantai: -84,
    geseran: [{ n: 'r', label: 'Rasio r = ω/ωₙ', min: 0.1, max: 4, langkah: 0.05, teks: (v) => koma(v, 2) }, { n: 'z', label: 'Rasio Redaman ζ', min: 0.1, max: 0.8, langkah: 0.05, teks: (v) => koma(v, 2) }],
    benda: [{ id: 'penggetar', nama: 'Penggetar', info: 'meniru jalan bergelombang atau lantai yang bergetar', mesh: [penggetar] }, { id: 'batang', nama: 'Batang Penggetar', mesh: [batangG], pose: (p, pos) => pos.set(0, 0, y(p)) },
      ...rig.benda((p) => x(p), { pegas: `k = ${ribuan(K)} N/m`, peredam: (p) => `c = ${angka(2 * p.z * M * WN, 1)} N·s/m`, massa: `m = ${M} kg`, dof: [] }).map((b) => (b.id === 'dasar' ? { ...b, nama: 'Pondasi', info: `bergerak y = Y sin ωt, Y = ${Y} mm` } : b)), { id: 'layar', nama: 'Layar Rekam', info: 'y (putih) dan x (kuning) 1 s terakhir', mesh: [layar] }],
    susun(p) { rig.pasang(x(p), K, y(p)); }, arah: { iso: [0.28, -1, 0.34] }, batas: () => ({ min: [-190, -66, -84], max: [424, 66, 275] }),
    garis(p, G) {
      const o = { asal: [KIRI, 26, Z], u: [1, 0, 0], v: [0, 0, 1], L: 250, lama: 1, n: 180 }; jejak(G, { ...o, warna: 'p', f: (s) => y(p, p.t - s) }); jejak(G, { ...o, tengah: false, f: (s) => x(p, p.t - s) }); G.ruas([75, -42, Z + x(p)], [KIRI, 26, Z + x(p)], 'a');
    },
    label: (p) => [{ t: 'x(t)', k: 'u', p: [0, -44, rig.atas + x(p)], dy: -6 }, { t: 'y(t)', p: [-115, -65, 8 + y(p)], dx: -22 }],
    nilai: (p) => { const q = trans(p.r, p.z); return [['T<sub>d</sub> = X/Y', koma(q, 3)], ['Y → X', `${Y} → ${koma(Y * q, 1)} mm`], ['Keadaan', zonk(p)]]; },
    ket: 'Tekan Getarkan (6 kali lebih lambat). Pada r = 0,1 massa ikut naik-turun bersama pondasi; di r = 1 ayunannya diperbesar; di atas r = √2 massa nyaris diam walaupun pondasinya terus bergerak.',
  });
}

/* Persamaan (4)–(5): M = 50 kg, m₀ = 2 kg, k = 120000 N/m; gaya berputar m₀eω². */
function rotor(host, opsi) {
  const M = 50, M0 = 2, K = 120000, WN = sqrt(K / M), RR = 52, H = 66, rig = mesinPegas({ a: 230, b: 150, pondasi: [310, 210], Lp: 90 }), ZP = rig.ZB + 12 + H, BX = 62;
  const pelat = mesh(rig.pelat, baja()), rumah = mesh(gabung([-BX, BX].map((x) => geser(rumahBantalan({ r: 9, R: 22, H, t: 24, lebar: 92 }), x, 0, 12 + H))), cat(0x59636b));
  const poros = mesh(gabung([porosX(9, -96, 192), porosX(18, -20, 40), cakramX(RR, -11, 22, lubangLingkar(8, 34, 5.5))]), bajaPutar()), m0 = mesh(gabung([geser(keX(silinder(7, -16, 32, 1.4)), 0, 0, 0)]), kuning()), F = panah(kuning(), 4), AMP = 4.2;
  const R = (p) => p.r ** 2 * dmf(p.r, p.z), w = (p) => p.r * WN, f = (p) => Math.atan2(2 * p.z * p.r, 1 - p.r * p.r), x = (p) => AMP * R(p) * p.e / 20 * sin(w(p) * p.t - f(p)), ru = (p) => 20 + (p.e - 5) / 15 * 20;
  return getar(host, opsi, {
    aria: 'Peraga 3D rotor dengan massa takseimbang di atas dua bantalan dan empat pegas', p: { t: 0.024, r: 1, z: 0.1, e: 20 }, lambat: (p) => 14 * Math.max(0.35, p.r), lantai: 0, ruang: 0.2, tombol: 'Putar',
    geseran: [{ n: 'r', label: 'Rasio r = ω/ωₙ', min: 0.1, max: 3.5, langkah: 0.05, teks: (v) => koma(v, 2) }, { n: 'z', label: 'Rasio Redaman ζ', min: 0.1, max: 0.6, langkah: 0.05, teks: (v) => koma(v, 2) }, { n: 'e', label: 'Eksentrisitas e', min: 5, max: 20, langkah: 1, teks: (v) => `${Math.round(v)} mm` }],
    benda: [{ id: 'pondasi', nama: 'Pondasi', mesh: [rig.slab, rig.cawan] }, { id: 'pegas', nama: 'Pegas', info: `k = ${ribuan(K)} N/m`, mesh: rig.ulir }, { id: 'peredam', nama: 'Peredam', info: (p) => `c = ${ribuan(2 * p.z * sqrt(K * M))} N·s/m`, mesh: rig.dp.mesh },
      { id: 'rangka', nama: 'Rangka Mesin', info: `M = ${M} kg; simpangan diperbesar`, mesh: [pelat, rumah], pose: (p, pos) => pos.set(0, 0, rig.ZB + x(p)) },
      { id: 'rotor', nama: 'Rotor', info: 'berputar pada ω', mesh: [poros], pose: (p, pos, q) => { pos.set(0, 0, ZP + x(p)); q.setFromAxisAngle({ x: 1, y: 0, z: 0 }, PI / 2 - w(p) * p.t); } },
      { id: 'm0', nama: 'Massa Takseimbang', info: (p) => `m₀ = ${M0} kg pada e = ${Math.round(p.e)} mm (letak tidak berskala)`, mesh: [m0], pose: (p, pos) => { const a = w(p) * p.t; pos.set(0, ru(p) * cos(a), ZP + x(p) + ru(p) * sin(a)); } }, { id: 'gaya', nama: 'Gaya Sentrifugal', info: 'F = m₀eω²', mesh: [F] }],
    susun(p) { rig.pasang(x(p), K / 4); const a = w(p) * p.t, L = 14 + 50 * Math.min(1, p.r ** 2 * p.e / 20 / 4); F.arahkan([-24, (RR + 4) * cos(a), ZP + x(p) + (RR + 4) * sin(a)], [0, L * cos(a), L * sin(a)]); },
    arah: { iso: [1, -0.9, 0.62] }, batas: () => ({ min: [-155, -120, 0], max: [155, 120, 320] }), garis() {},
    label: (p) => { const a = w(p) * p.t; return [{ t: 'm₀', k: 'u', p: [17, ru(p) * cos(a), ZP + x(p) + ru(p) * sin(a)], dx: 20, dy: 12 }]; },
    nilai: (p) => { const u = M0 * p.e / M; return [['Putaran', `${ribuan(w(p) * 30 / PI)} rpm`], ['F = m₀eω²', `${ribuan(M0 * p.e / 1000 * w(p) ** 2)} N`], ['XM/(m₀e)', koma(R(p), 2)], ['X', `${koma(R(p) * u, 2)} mm`]]; },
    ket: 'Naikkan putaran melewati r = 1. Gaya sentrifugal terus membesar menurut ω², tetapi amplitudo memuncak di sekitar resonansi lalu mendekati nilai tetap m₀e/M. Gerak diperlambat 5 sampai 49 kali mengikuti putaran.',
  });
}

/* Animasi 5: takseimbang statik dan kopel; reaksi bantalan dihitung dari keseimbangan gaya dan momen. */
function balancing(host, opsi) {
  const A = 70, B = 150, RR = 58, H = 84, MG = 20, RU = 46, pil = tombolPilih('b', ['Belum Dikoreksi', 'Satu Bidang', 'Dua Bidang'], 'Cara penyeimbangan');
  const alasB = mesh(gabung([pelatDasar(420, 150, 14), ...[-B, B].map((x) => geser(rumahBantalan({ r: 11, R: 25, H, t: 28, lebar: 104 }), x, 0, 14 + H))]), cat()), ZP = 14 + H;
  const rot = mesh(gabung([porosX(11, -186, 372), porosX(26, -A + 8, 2 * A - 16), ...[-A, A].map((x) => cakramX(RR, x - 8, 16, lubangLingkar(12, RU, 5.2)))]), bajaPutar()), beban = [mesh(geser(porosX(5, -13, 26), 0, 0, RU), kuning()), mesh(geser(porosX(5, -13, 26), 0, 0, RU), kuning())], lawan = [mesh(null, bajaTerang({ color: 0xffffff })), mesh(null, bajaTerang({ color: 0xffffff }))];
  lawan.forEach((m) => { m.geometry = geser(porosX(5, -13, 26), 0, 0, RU); }); const R = [panah(karet({ color: 0xd8432f, roughness: 0.5 }), 4), panah(karet({ color: 0xd8432f, roughness: 0.5 }), 4)];
  /* Vektor (y, z) dalam satuan satu beban MG·RU, dalam kerangka rotor. Sudut diukur dari +Z ke arah +Y. */
  const vek = (a, m = 1) => [m * sin(a), m * cos(a)], tambah = (a, b) => [a[0] + b[0], a[1] + b[1]], U = (p) => [vek(0), vek(p.s * RAD)], kor = (p) => { const [a, b] = U(p); return p.b === 0 ? [[0, 0], [0, 0]] : p.b === 1 ? [[-a[0] - b[0], -a[1] - b[1]], [0, 0]] : [[-a[0], -a[1]], [-b[0], -b[1]]]; };
  const sisa = (p) => { const u = U(p), c = kor(p); return [tambah(u[0], c[0]), tambah(u[1], c[1])]; }, reaksi = (p) => { const [a, b] = sisa(p), g = (B + A) / 2 / B, h = (B - A) / 2 / B; return [[a[0] * g + b[0] * h, a[1] * g + b[1] * h], [a[0] * h + b[0] * g, a[1] * h + b[1] * g]]; };
  const FU = (p) => MG / 1000 * RU / 1000 * (p.n * PI / 30) ** 2, th = (p) => p.n * PI / 30 * p.t, dunia = (p, v) => { const c = cos(th(p)), s = sin(th(p)); return [v[0] * c + v[1] * s, v[1] * c - v[0] * s]; }, putar = (q, a) => q.setFromAxisAngle({ x: 1, y: 0, z: 0 }, -a);
  return getar(host, opsi, {
    aria: 'Peraga 3D rotor dua cakram pada dua bantalan dengan beban takseimbang dan beban koreksi', p: { t: 0.0, b: 0, s: 180, n: 1500 }, lambat: 60, lantai: 0, ruang: 0.14, tombol: 'Putar', atas: pil.html, siap: (a) => pil.pasang(a), perbarui: pil.tandai,
    geseran: [{ n: 's', label: 'Beda Sudut Kedua Beban', min: 0, max: 180, langkah: 30, teks: (v) => `${Math.round(v)}°` }, { n: 'n', label: 'Putaran', min: 600, max: 3000, langkah: 100, teks: (v) => `${ribuan(v)} rpm` }, { n: 'b', min: 0, max: 2, langkah: 1 }],
    benda: [{ id: 'alas', nama: 'Dudukan dan Bantalan', info: 'menahan reaksi R', mesh: [alasB] }, { id: 'rot', nama: 'Rotor Dua Cakram', mesh: [rot], pose: (p, pos, q) => { pos.set(0, 0, ZP); putar(q, th(p)); } },
      ...beban.map((m, i) => ({ id: `u${i}`, nama: `Beban Takseimbang ${'AB'[i]}`, info: `${MG} g pada jari-jari ${RU} mm`, mesh: [m], pose: (p, pos, q) => { pos.set(i ? A : -A, 0, ZP); putar(q, -(i ? p.s * RAD : 0) + th(p) + (i ? 2 * p.s * RAD : 0)); } })),
      ...lawan.map((m, i) => ({ id: `c${i}`, nama: `Beban Koreksi ${'AB'[i]}`, info: (p) => `${koma(MG * hypot(...kor(p)[i]), 1)} g`, mesh: [m], tampil: (p) => hypot(...kor(p)[i]) > 0.02, pose: (p, pos, q) => { const c = kor(p)[i]; pos.set(i ? A : -A, 0, ZP); putar(q, th(p) + Math.atan2(c[0], c[1])); } })), { id: 'reaksi', nama: 'Reaksi Bantalan', mesh: R }],
    susun(p) { const r = reaksi(p); R.forEach((m, i) => { const v = dunia(p, r[i]), n = hypot(...v), L = Math.min(70, 14 + FU(p) * n * 1.6); m.arahkan([i ? B + 24 : -B - 24, 0, ZP], n < 0.01 ? [0, 0, 0] : [0, v[0] / n * L, v[1] / n * L]); }); },
    arah: { iso: [0.5, -1, 0.4] }, batas: () => ({ min: [-214, -86, 0], max: [214, 86, 196] }), garis() {},
    label: (p) => [{ t: 'Bidang A', p: [-A, 0, ZP + RR], dy: -14 }, { t: 'Bidang B', p: [A, 0, ZP + RR], dy: -14 }, ...reaksi(p).map((r, i) => ({ t: `${koma(FU(p) * hypot(...r), 1)} N`, k: 'u', p: [i ? B + 14 : -B - 14, 0, 40], dy: 60 }))],
    nilai: (p) => { const s = sisa(p), j = hypot(...tambah(...s)) * FU(p), m = hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) * FU(p) * A / 1000; return [['Gaya per Beban m₀eω²', `${koma(FU(p), 1)} N`], ['Resultan Gaya', `${koma(j, 1)} N`], ['Resultan Kopel', `${koma(m, 2)} N·m`], ['Keadaan', j < 0.05 && m < 0.005 ? 'Seimbang' : j < 0.05 ? 'Kopel Tersisa' : 'Takseimbang']]; },
    ket: 'Beban kuning adalah takseimbang, beban putih adalah koreksi, dan panah merah adalah gaya pada bantalan. Pada beda sudut 180°, gayanya sudah nol tetapi kopelnya tidak, jadi koreksi satu bidang tidak menolong. Koreksi dua bidang menghilangkan keduanya.',
  });
}

export const pasang = pilihan({ basis, rotor, balancing });
