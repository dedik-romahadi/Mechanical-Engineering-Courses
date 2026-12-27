/** Peraga 3D Getaran Mekanik Modul 8: syarat awal dan kopling dua massa (Persamaan 6), model seperempat kendaraan (Persamaan 5). */
import { koma, ribuan, angka, sin, cos, sqrt, PI, abs, atan2, max, min, baja, bajaPutar, bajaHitam, bajaTerang, cat, karet, beton, kuning, mesh, gabung, balok, geser, silinder, putaran, keY, cakram, ekstrusi, lubangLingkar, duaKereta, pegas, peredam, kawat, layarTegak, jejak, tombolPilih, getar, pilihan } from './getaran-alat.js';

/* Sistem acuan m = 1 kg, k = 100 N/m: η₁ = (x₁ + x₂)/√2, η₂ = (x₁ − x₂)/√2. */
function awal(host, opsi) {
  const K = duaKereta(), W1 = 10, W2 = sqrt(300), A = 32;
  const eta = (p, t = p.t) => [(p.a + p.b) / sqrt(2) * cos(W1 * t), (p.a - p.b) / sqrt(2) * cos(W2 * t)], x = (p, t = p.t) => { const [u, v] = eta(p, t); return [A * (u + v) / sqrt(2), A * (u - v) / sqrt(2)]; };
  return getar(host, opsi, {
    aria: 'Peraga 3D dua kereta berpegas dengan simpangan awal yang dapat diatur', p: { t: 0, a: 1, b: 0 }, lambat: 5, lantai: 0, tombol: 'Lepaskan', ruang: 0.16,
    geseran: [{ n: 'a', label: 'Simpangan Awal x₁(0)', min: -1, max: 1, langkah: 0.1, teks: (v) => angka(v, 1) }, { n: 'b', label: 'Simpangan Awal x₂(0)', min: -1, max: 1, langkah: 0.1, teks: (v) => angka(v, 1) }],
    rem(p) { if (p.a !== p._a || p.b !== p._b) { if (p._a !== undefined) p.t = 0; p._a = p.a; p._b = p.b; } },
    benda: K.benda(x, { massa: '1 kg', pegas: () => '100 N/m' }), susun(p) { K.pasang(...x(p), 100, 100); },
    arah: { iso: [0.22, -1, 0.42] }, batas: () => ({ min: [-268, -66, 0], max: [268, 66, 258] }),
    garis(p, G) { K.rekam(G, (s) => (p.t - s < 0 ? x(p, 0) : x(p, p.t - s)), 3, 0.85); },
    label: (p) => K.label(x(p)),
    nilai: (p) => { const [u, v] = eta(p), [a, b] = x(p); return [['x₁ dan x₂', `${koma(a / A, 2)} dan ${koma(b / A, 2)}`], ['η₁ pada 10 rad/s', koma(u, 2)], ['η₂ pada 17,32 rad/s', koma(v, 2)], ['Pola', abs(p.a - p.b) < 0.01 ? 'Mode 1 Murni' : abs(p.a + p.b) < 0.01 ? 'Mode 2 Murni' : 'Campuran']]; },
    ket: 'Atur simpangan awal lalu tekan Lepaskan (5 kali lebih lambat). Dengan x₁(0) = x₂(0) hanya mode 1 yang muncul; dengan tanda berlawanan hanya mode 2. Selain itu, gerak tiap massa campuran, tetapi η₁ dan η₂ masing-masing tetap satu frekuensi.',
  });
}

/* Seperempat kendaraan: m₁ = 250 kg, m₂ = 40 kg, k₁ = 16000 N/m, k₂ = 160000 N/m, tanpa redaman seperti contoh halaman. */
function seperempat(host, opsi) {
  const M2 = 40, K2 = 160000, R = 78, ZJ = 184, ZB = 306, pil = tombolPilih('j', ['Bodi Ditekan 50 mm', 'Ban Ditekan 8 mm'], 'Simpangan awal'), alas = mesh(geser(balok(280, 170, 16, 4, 2), 0, 0, -16), beton()), layar = layarTegak(150, 40, 200, 270, 210);
  const ban = mesh(keY(geser(putaran([[54, 0], [70, 0], [76, 5], [R, 12], [R, 38], [76, 45], [70, 50], [54, 50]], true, 72), 0, 0, -25)), karet()), velg = mesh(gabung([keY(geser(putaran([[42, 0], [48, 0], [48, 44], [42, 44]], true, 64), 0, 0, -22)), keY(geser(ekstrusi(cakram(42.2, lubangLingkar(5, 27, 9)), 10), 0, 0, -5)), keY(silinder(13, -48, 96))]), bajaPutar());
  const garpu = mesh(gabung([...[-1, 1].map((i) => geser(balok(26, 10, ZJ - R - 4, 3), 0, i * 38, 0)), geser(balok(110, 96, 12, 4), 0, 0, ZJ - R - 4), geser(silinder(32, 0, 4), 0, 0, ZJ - R + 8)]), cat()), bodi = mesh(gabung([geser(balok(210, 140, 58, 6, 1.6), 0, 0, 4), geser(silinder(32, 0, 5), 0, 0, 0)]), kuning()), ulir = pegas({ r: 26, n: 6 });
  /* Nilai eigen 2 × 2, lalu penguraian simpangan awal ke dua mode. */
  const ei = (p) => { const a = p.k / p.m, b = p.k / M2, d = (p.k + K2) / M2, s = (a + d) / 2, q = sqrt(((a - d) / 2) ** 2 + a * b); return [s - q, s + q].map((L) => ({ w: sqrt(L), r: (a - L) / a })); };      // x₂/x₁ = (k₁/m₁ − ω²)/(k₁/m₁)
  const x = (p, t = p.t) => { const [e, f] = ei(p), x0 = p.j ? [0, -8] : [-50, 0], B = (x0[1] - e.r * x0[0]) / (f.r - e.r), A = x0[0] - B, u = A * cos(e.w * t), v = B * cos(f.w * t); return [u + v, e.r * u + f.r * v]; };
  return getar(host, opsi, {
    aria: 'Peraga 3D model seperempat kendaraan dengan bodi, pegas suspensi, dan roda', p: { t: 0, j: 0, m: 250, k: 16000 }, lambat: (p) => (p.j ? 8 : 2), lantai: -16, atas: pil.html, siap: (a) => pil.pasang(a, () => ({ t: 0 })), perbarui: pil.tandai, tombol: 'Lepaskan', ruang: 0.2,
    geseran: [{ n: 'm', label: 'Massa Bodi m₁', min: 150, max: 400, langkah: 10, teks: (v) => `${Math.round(v)} kg` }, { n: 'k', label: 'Pegas Suspensi k₁', min: 8000, max: 30000, langkah: 1000, teks: (v) => `${ribuan(v)} N/m` }, { n: 'j', min: 0, max: 1, langkah: 1 }],
    benda: [{ id: 'jalan', nama: 'Jalan', mesh: [alas] }, { id: 'ban', nama: 'Ban', info: `k₂ = ${ribuan(K2)} N/m; ban yang tertekan berperan sebagai pegas`, mesh: [ban], pose: (p, pos) => { const s = (R + x(p)[1]) / R; ban.scale.z = s; pos.set(0, 0, R * s); } }, { id: 'roda', nama: 'Roda dan Poros', info: `m₂ = ${M2} kg`, mesh: [velg, garpu], pose: (p, pos) => pos.set(0, 0, R + x(p)[1]) },
      { id: 'pegas', nama: 'Pegas Suspensi', info: (p) => `k₁ = ${ribuan(p.k)} N/m`, mesh: [ulir] }, { id: 'bodi', nama: 'Bodi', info: (p) => `m₁ = ${Math.round(p.m)} kg`, mesh: [bodi], pose: (p, pos) => pos.set(0, 0, ZB + x(p)[0]) }, { id: 'layar', nama: 'Papan Rekam', info: 'bodi kuning, roda putih', mesh: [layar] }],
    susun(p) { const [a, b] = x(p); ulir.pasang([0, 0, ZJ + 12 + b], [0, 0, ZB + a], kawat(p.k, 52, 6)); },
    arah: { iso: [0.36, -1, 0.26] }, batas: () => ({ min: [-140, -85, -16], max: [424, 85, 424] }),
    garis(p, G) { const o = { u: [1, 0, 0], v: [0, 0, 1], L: 256, lama: p.j ? 0.5 : 2, n: 260 }, f = (i, k) => (s) => k * x(p, max(0, p.t - s))[i]; jejak(G, { ...o, asal: [157, 36, 248], f: f(0, p.j ? 10 : 0.8) }); jejak(G, { ...o, asal: [157, 36, 146], warna: 'p', f: f(1, p.j ? 4 : 5) }); },
    label: (p) => [{ t: 'm₁', k: 'u', p: [0, -70, ZB + 33 + x(p)[0]] }, { t: p.j ? 'Bodi (Diperbesar 10×)' : 'Bodi', k: 'u', p: [285, 36, 292] }, { t: `Roda (Diperbesar ${p.j ? 4 : 5}×)`, p: [285, 36, 95], dy: 16 }],
    nilai: (p) => { const [e, f] = ei(p), [a, b] = x(p); return [['f₁ (Bodi)', `${koma(e.w / 2 / PI, 2)} Hz`], ['f₂ (Roda)', `${koma(f.w / 2 / PI, 2)} Hz`], ['x₁ dan x₂', `${koma(a, 1)} dan ${koma(b, 1)} mm`]]; },
    ket: 'Bodi ditekan lalu dilepas: geraknya lambat pada f₁ dan roda hampir diam. Ban ditekan: getarannya cepat pada f₂ dan bodi hampir diam. Kedua frekuensi berjauhan, sehingga massa bodi dan massa roda dapat dibahas terpisah.',
  });
}

export const pasang = pilihan({ awal, seperempat });
