/** Peraga 3D Getaran Mekanik Modul 5: resonansi (Persamaan 1), mesin dengan dan tanpa isolator (Persamaan 3), dan lima jenis isolator (Animasi 5). */
import {
  T, koma, ribuan, angka, sin, cos, sqrt, PI, atan2, baja, bajaPutar, bajaTerang, bajaHitam, kuning, cat, karet, beton, logam, mesh, ganti, gabung, balok, geser, baut, silinder, putaran, cakramX, lubangLingkar, porosX, pelatDasar,
  pegas, kolom, panah, motor, mesinPegas, dmf, trans, fase, tombolPilih, getar, pilihan,
} from './getaran-alat.js';

/* Persamaan (1): satu penggetar, lima bilah; hanya bilah yang fₙ-nya sama dengan frekuensi penggetar yang beresonansi. */
function sisir(host, opsi) {
  const FN = [10, 14, 18, 22, 26], PJ = FN.map((f) => 172 * (10 / f) ** (2 / 3)), X = [-128, -64, 0, 64, 128], Z0 = 84, MM = 1.6;      // fₙ ∝ L^(−3/2)
  const alasG = mesh(gabung([pelatDasar(400, 150, 16, 16, 6), geser(balok(330, 96, 30, 8, 3), 0, 0, 16)]), cat()), meja = mesh(gabung([geser(balok(310, 70, 18, 4), 0, 0, 56), ...X.map((x) => geser(balok(30, 34, 14, 2), x, 0, 72)), ...[-120, 0, 120].map((x) => geser(silinder(9, 45, 12), x, 0, 0)), ...X.flatMap((x) => [-12, 12].map((y) => { const b = baut(0, 0, 0, 3.4, 3); return geser(b, x, y, 86); }))]), baja());
  const bilah = X.map(() => kolom({ b: 16, t: 2, bebas: true })), ujung = X.map(() => mesh(gabung([geser(balok(22, 30, 22, 3), 0, 0, -11)]), kuning({ mm: true })));
  const w = (p) => 2 * PI * p.f, r = (p, i) => p.f / FN[i], X1 = (p, i) => MM * dmf(r(p, i), p.z), dasar = (p) => 1.6 * sin(w(p) * p.t), x = (p, i) => X1(p, i) * sin(w(p) * p.t - fase(r(p, i), p.z));
  const dekat = (p) => FN.map((f, i) => [Math.abs(p.f / f - 1), i]).sort((a, b) => a[0] - b[0])[0];
  return getar(host, opsi, {
    aria: 'Peraga 3D lima bilah berujung massa di atas satu meja penggetar', p: { t: 0.0, f: 18, z: 0.05 }, lambat: 12, tombol: 'Nyalakan Penggetar', lantai: 0,
    geseran: [{ n: 'f', label: 'Frekuensi Penggetar f', min: 5, max: 32, langkah: 0.5, teks: (v) => `${angka(v, 1)} Hz` }, { n: 'z', label: 'Rasio Redaman ζ', min: 0.05, max: 0.3, langkah: 0.01, teks: (v) => koma(v, 2) }],
    benda: [{ id: 'dasar', nama: 'Penggetar', info: 'menggerakkan meja maju-mundur', mesh: [alasG] }, { id: 'meja', nama: 'Meja Getar', info: 'semua bilah menerima getaran yang sama', mesh: [meja], pose: (p, pos) => pos.set(dasar(p), 0, 0) },
      ...X.map((a, i) => ({ id: `b${i}`, nama: `Bilah ${i + 1}`, info: (p) => `fₙ = ${FN[i]} Hz, r = ${koma(r(p, i), 2)}, DMF = ${koma(dmf(r(p, i), p.z), 2)}`, mesh: [bilah[i]] })),
      ...X.map((a, i) => ({ id: `u${i}`, nama: `Massa Ujung ${i + 1}`, info: `fₙ = ${FN[i]} Hz`, mesh: [ujung[i]], pose: (p, pos, q) => { const d = x(p, i); pos.set(a + dasar(p) + d, 0, Z0 + PJ[i]); q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, atan2(1.5 * d, PJ[i])); } }))],
    susun(p) { X.forEach((a, i) => bilah[i].pasang(a + dasar(p), 0, Z0, a + dasar(p) + x(p, i), Z0 + PJ[i])); },
    ruang: 0.24, arah: { iso: [0.3, -1, 0.38] }, batas: () => ({ min: [-200, -76, 0], max: [200, 76, 290] }),
    garis(p, G) { X.forEach((a, i) => { const z = Z0 + PJ[i] + 24, A = X1(p, i); G.ruas([a - A, 0, z], [a + A, 0, z], i === dekat(p)[1] && dekat(p)[0] < 0.06 ? 'u' : 'p'); for (const s of [-A, A]) G.ruas([a + s, 0, z - 5], [a + s, 0, z + 5], 'p'); }); },
    label: (p) => X.map((a, i) => ({ t: `${FN[i]} Hz`, k: i === dekat(p)[1] && dekat(p)[0] < 0.06 ? 'u' : undefined, p: [a, 0, Z0 + PJ[i] + 24], dy: -16 })),
    nilai: (p) => { const [d, i] = dekat(p); return [['Bilah', `${FN[i]} Hz`], ['r = f/fₙ', koma(r(p, i), 2)], ['DMF', koma(dmf(r(p, i), p.z), 2)], ['Keadaan', d < 0.06 ? 'Resonansi' : 'Aman']]; },
    ket: 'Geser frekuensi dari 5 ke 32 Hz: bilah beresonansi satu per satu saat f sama dengan fₙ-nya (12 kali lebih lambat). Garis di atas bilah adalah lebar ayunannya. Pada r = 1, DMF = 1/(2ζ) sesuai Persamaan (1), jadi hanya redaman yang membatasi amplitudo.',
  });
}

/* Persamaan (3): dua mesin yang sama; kiri dibaut langsung, kanan memakai isolator. */
function isolator(host, opsi) {
  const M = 50, W = 157.08, X = [-185, 185], S = 30, AMP = 2, rig = mesinPegas({ X: X[1], pondasi: [280, 180] }), mt = [0, 1].map(() => motor({ R: 40, L: 112, H: 54 })), slab = mesh(geser(balok(280, 180, 40, 4, 2), X[0], 0, 0), beton());
  const unit = (i) => ({ pelat: mesh(i ? rig.pelat : balok(190, 120, 12, 5, 1.4), baja()), baut: i ? null : mesh(gabung(rig.tapak.map(([x, y]) => baut(x - X[1], y, 12, 7, 7))), bajaHitam()), bodi: mesh(geser(mt[i].badan, 18, 0, 66), cat(0x59636b)), rotor: mesh(gabung([geser(mt[i].poros(56), 18, 0, 0), cakramX(34, 46, 14, lubangLingkar(6, 21, 4.4))]), bajaPutar()), beban: mesh(geser(porosX(6, 44, 20), 0, 0, 24), kuning()) }), U = [unit(0), unit(1)];
  const F = [panah(kuning(), 4), panah(kuning(), 4)], R = [0, 1].map(() => panah(bajaTerang({ color: 0xf4f4f4 }), 4));
  const x = (p) => AMP * dmf(p.r, p.z) * sin(W * p.t - fase(p.r, p.z)), k = (p) => M * (W / p.r) ** 2, ft = (p) => { const D = dmf(p.r, p.z), u = W * p.t - fase(p.r, p.z); return D * (sin(u) + 2 * p.z * p.r * cos(u)); }, Z = [40, rig.ZB], dz = (p, i) => (i ? x(p) : 0);
  return getar(host, opsi, {
    aria: 'Peraga 3D dua motor yang sama, satu dibaut ke pondasi dan satu di atas pegas isolator', p: { t: 0.008, r: 2.5, z: 0.08 }, lambat: 45, lantai: 0,
    geseran: [{ n: 'r', label: 'Rasio r = ω/ωₙ', min: 0.8, max: 5, langkah: 0.05, teks: (v) => koma(v, 2) }, { n: 'z', label: 'Rasio Redaman ζ', min: 0.05, max: 0.5, langkah: 0.01, teks: (v) => koma(v, 2) }],
    benda: [{ id: 's0', nama: 'Pondasi Kiri', info: 'menerima 100% gaya', mesh: [slab] }, { id: 's1', nama: 'Pondasi Kanan', info: (p) => `menerima ${koma(100 * trans(p.r, p.z), 0)}% gaya`, mesh: [rig.slab, rig.cawan] }, { id: 'pegas', nama: 'Isolator', info: (p) => `k total = ${ribuan(k(p) / 1000)} N/mm, ζ = ${koma(p.z, 2)}`, mesh: [...rig.ulir, ...rig.dp.mesh] },
      ...U.map((u, i) => ({ id: `m${i}`, nama: i ? 'Mesin di atas Isolator' : 'Mesin Dibaut Langsung', info: '50 kg, 1.500 rpm', mesh: [u.pelat, u.baut, u.bodi].filter(Boolean), pose: (p, pos) => pos.set(X[i], 0, Z[i] + dz(p, i)) })),
      ...U.map((u, i) => ({ id: `r${i}`, nama: 'Rotor Takseimbang', info: 'gaya sama besar pada kedua mesin', mesh: [u.rotor, u.beban], pose: (p, pos, q) => { pos.set(X[i], 0, Z[i] + 66 + dz(p, i)); q.setFromAxisAngle({ x: 1, y: 0, z: 0 }, PI / 2 - W * p.t); } })), { id: 'gaya', nama: 'Gaya', mesh: [...F, ...R] }],
    susun(p) { rig.pasang(x(p), k(p) / 4); for (const i of [0, 1]) { F[i].arahkan([X[i] + 106, 0, Z[i] + 66], [0, 0, S * sin(W * p.t)]); R[i].arahkan([X[i] + 40, -112, 24], [0, 0, S * Math.max(-3, Math.min(3, i ? ft(p) : sin(W * p.t)))]); } },
    arah: { iso: [0.3, -1, 0.46] }, batas: () => ({ min: [-330, -116, -40], max: [330, 92, 250] }), garis() {},
    label: (p) => [0, 1].flatMap((i) => [{ t: i ? 'Dengan Isolator' : 'Tanpa Isolator', p: [X[i], 0, Z[i] + 126], dy: -8 }, { t: `${koma(i ? 100 * trans(p.r, p.z) : 100, 0)}%`, k: 'u', p: [X[i] + 40, -112, 24], dx: 34 }]),
    nilai: (p) => { const q = trans(p.r, p.z); return [['Tr', koma(q, 3)], ['k = Mω²/r²', `${ribuan(k(p) / 1000)} N/mm`], ['Isolasi 1 − Tr', `${koma(100 * (1 - q), 0)}%`]]; },
    ket: 'Panah kuning: gaya takseimbang yang sama pada kedua mesin. Panah putih: gaya yang sampai ke pondasi (dibatasi 3F₀ pada gambar). Turunkan r sampai di bawah √2 dan lihat isolator justru memperbesar gaya. Simpangan diperbesar, gerak 45 kali lebih lambat.',
  });
}

/* Animasi 5: jenis isolator dan frekuensi pribadinya; T dihitung dengan persamaan yang sama. */
function jenis(host, opsi) {
  const J = [['Karet', 8, 0.05], ['Pegas Heliks', 4.5, 0.02], ['Pneumatik', 1.5, 0.1], ['Tali Baja', 12, 0.15], ['Polimer', 20, 0.08]], H = 64, HP = 30, TP = [-1, 1].flatMap((i) => [-1, 1].map((j) => [i * 78, j * 44])), ZB = HP + H, pil = tombolPilih('j', J.map((q) => q[0]), 'Jenis isolator');
  const slab = mesh(balok(300, 200, HP, 4, 2), beton()), mt = motor({ R: 34, L: 100, H: 46 }), pelat = mesh(balok(210, 140, 12, 5, 1.4), baja()), bodi = mesh(geser(mt.badan, 24, 0, 58), cat(0x59636b)), rotor = mesh(gabung([geser(mt.poros(44), 24, 0, 58), geser(cakramX(28, 48, 12, lubangLingkar(6, 17, 3.6)), 0, 0, 58)]), bajaPutar());
  const kel = (daftar) => daftar.map(([buat, bahan]) => { const g = gabung(TP.map(([x, y]) => geser(buat(), x, y, 0))); return mesh(g, bahan); });
  const topi = () => gabung([silinder(24, 0, 5), silinder(24, H - 5, 5)]);
  const tong = (n, a, b) => () => { const P = [[0, 5]]; for (let i = 0; i <= 24; i++) { const s = i / 24; P.push([a + b * Math.abs(sin(n * PI * s)), 5 + (H - 10) * s]); } P.push([0, H - 5]); return putaran(P, false, 40); };
  const isi = [kel([[topi, bajaHitam()], [tong(1, 17, 5), karet()]]), kel([[topi, bajaHitam()]]), kel([[topi, bajaPutar()], [tong(2, 20, 9), karet({ color: 0x35373b })]]), kel([[() => gabung([geser(balok(20, 70, 9, 2), 0, 0, 0), geser(balok(20, 70, 9, 2), 0, 0, H - 9)]), logam(0xc9ccd1)]]), kel([[topi, bajaPutar()], [tong(1, 13, 3), karet({ color: 0xb9bcc2, roughness: 0.55 })]])];
  const heliks = TP.map(() => pegas({ r: 17, d: 5, n: 5 })), tali = TP.map(() => pegas({ r: H / 2 - 6, d: 5, n: 5, bahan: baja({ roughness: 0.5 }) }));
  TP.forEach(([x, y], i) => tali[i].pasang([x, y - 32, HP + H / 2], [x, y + 32, HP + H / 2]));
  const fn = (p) => J[p.j][1], z = (p) => J[p.j][2], r = (p) => p.f / fn(p), W = (p) => 2 * PI * p.f, x = (p) => 0.9 * Math.min(8, dmf(r(p), z(p))) * sin(W(p) * p.t - fase(r(p), z(p)));
  return getar(host, opsi, {
    aria: 'Peraga 3D satu mesin dengan lima jenis isolator yang dapat diganti', p: { t: 0, j: 0, f: 25 }, lambat: (p) => p.f / 0.7, lantai: 0, atas: pil.html, siap: (a) => pil.pasang(a), perbarui: pil.tandai,
    geseran: [{ n: 'f', label: 'Frekuensi Mesin f', min: 5, max: 100, langkah: 1, teks: (v) => `${Math.round(v)} Hz` }, { n: 'j', min: 0, max: 4, langkah: 1 }],
    benda: [{ id: 'slab', nama: 'Pondasi', mesh: [slab] }, { id: 'mesin', nama: 'Mesin', info: 'simpangan diperbesar', mesh: [pelat, bodi, rotor], pose: (p, pos) => pos.set(0, 0, ZB + x(p)) },
      ...isi.map((m, i) => ({ id: `i${i}`, nama: `Isolator ${J[i][0]}`, info: `fₙ = ${angka(J[i][1], 1)} Hz, ζ = ${koma(J[i][2], 2)}`, mesh: m, tampil: (p) => p.j === i, pose: (p, pos) => { pos.set(0, 0, HP); m.forEach((q) => { q.scale.z = (H + x(p)) / H; }); } })),
      { id: 'ulir', nama: 'Pegas Heliks', info: 'ditambah peredam pada pemakaian nyata', mesh: heliks, tampil: (p) => p.j === 1 }, { id: 'tali', nama: 'Tali Baja', info: 'gesekan antarkawat memberi redaman', mesh: tali, tampil: (p) => p.j === 3 }],
    susun(p) { TP.forEach(([a, b], i) => { if (p.j === 1) heliks[i].pasang([a, b, HP + 5], [a, b, ZB + x(p) - 5]); if (p.j === 3) { tali[i].scale.y = (H + x(p)) / H; tali[i].position.z = HP + (H + x(p)) / 2; } }); },
    ruang: 0.3, arah: { iso: [0.5, -1, 0.44] }, batas: () => ({ min: [-160, -100, 0], max: [160, 100, 215] }), garis() {},
    label: (p) => [{ t: J[p.j][0], k: 'u', p: [78, -68, HP + H / 2], dx: 62, dy: 4 }],
    nilai: (p) => { const q = trans(r(p), z(p)), w = 2 * PI * fn(p); return [['fₙ', `${angka(fn(p), 1)} Hz`], ['r = f/fₙ', koma(r(p), 2)], ['Tr', koma(q, 3)], ['Mulai Mengisolasi', `f > ${koma(sqrt(2) * fn(p), 1)} Hz`], ['Lendutan Statis g/ωₙ²', `${koma(9810 / w / w, 1)} mm`]]; },
    ket: 'Ganti jenis isolator pada frekuensi mesin yang sama. Isolator berfrekuensi pribadi rendah mengisolasi lebih dini, tetapi melendut lebih jauh menahan berat mesin. Nilai fₙ dan ζ sama dengan Animasi 5.',
  });
}

export const pasang = pilihan({ sisir, isolator, jenis });
