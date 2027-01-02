/** Peraga 3D Getaran Mekanik Modul 10: absorber gedung tala Den Hartog (Persamaan 2–3) dan rancangan isolator (Persamaan 6). */
import { koma, ribuan, angka, sin, cos, sqrt, PI, abs, atan2, hypot, max, min, baja, bajaPutar, bajaHitam, kuning, cat, mesh, gabung, balok, geser, silinder, porosX, keY, keX, cakramX, lubangLingkar, gedung, pegas, peredam, kawat, panah, motor, mesinPegas, layarTegak, jejak, tombolPilih, getar, pilihan } from './getaran-alat.js';

/* Struktur utama tanpa redaman; ζ absorber memakai acuan 2·mₐ·ωₙ seperti rumus Den Hartog. */
function tmd(host, opsi) {
  const WN = 4, H = 176, G3 = gedung({ n: 1, a: 280, b: 130, h: H, tebal: 26, atas: baja }), ZA = G3.puncak(1), pil = tombolPilih('a', ['Tanpa Absorber', 'Tanpa Redaman', 'Redaman Optimal'], 'Absorber'), layar = layarTegak(190, 30, 130, 250, 170), F = panah(baja({ color: 0xf4f4f4 }), 4);
  const rel = mesh(gabung([...[-22, 22].map((y) => geser(balok(256, 8, 5, 1), 0, y, 0)), ...[-1, 1].map((i) => geser(balok(12, 76, 46, 3), i * 134, 0, 0))]), cat()), kereta = mesh(gabung([geser(balok(56, 62, 34, 4, 1.4), 0, 0, 20), geser(porosX(12, -32, 4), 0, 0, 30), geser(porosX(6, 28, 4), 0, 0, 30)]), kuning()), roda = mesh(gabung([-1, 1].flatMap((i) => [-22, 22].map((y) => geser(keY(silinder(7, -3.5, 7)), i * 17, y, 12.2)))), bajaPutar()), ulir = pegas({ r: 11, n: 6 }), dp = peredam({ R: 9, H: 66, batang: 58, lubang: 3 });
  const f = (p) => 1 / (1 + p.mu), zo = (p) => sqrt(3 * p.mu / (8 * (1 + p.mu) ** 3)), z = (p) => (p.a === 2 ? zo(p) : 0);
  /* Amplitudo kompleks relatif terhadap simpangan statis: [1 + μf² − g² + iγ, −(μf² + iγ); −(μf² + iγ), μ(f² − g²) + iγ], γ = 2ζμg. */
  const hasil = (p) => {
    const g = p.g; if (!p.a) { const d = 1 - g * g; return { X: 1 / max(1e-4, abs(d)), fx: d < 0 ? PI : 0, Y: 0, fy: 0 }; }
    const m = p.mu, k = m * f(p) ** 2, c = 2 * z(p) * m * g, a = [1 + k - g * g, c], b = [k, c], d = [k - m * g * g, c], D = [a[0] * d[0] - a[1] * d[1] - b[0] * b[0] + b[1] * b[1], a[0] * d[1] + a[1] * d[0] - 2 * b[0] * b[1]], n = max(1e-5, hypot(...D)), q = atan2(D[1], D[0]);
    return { X: hypot(...d) / n, fx: q - atan2(d[1], d[0]), Y: hypot(...b) / n, fy: q - atan2(b[1], b[0]) };
  };
  const SK = 3.2, x = (p, t = p.t) => { const h = hasil(p); return min(22, SK * h.X) * sin(p.g * WN * t - h.fx); }, y = (p, t = p.t) => { const h = hasil(p), s = SK * min(1, 22 / (SK * h.X)), u = s * h.X * sin(p.g * WN * t - h.fx), v = s * h.Y * sin(p.g * WN * t - h.fy), r = v - u, A = s * hypot(h.Y * cos(h.fy) - h.X * cos(h.fx), h.Y * sin(h.fy) - h.X * sin(h.fx)); return u + r * min(1, 23 / max(1e-6, A)); }, teks = (v) => (v > 99 ? '> 99' : koma(v, 2));
  return getar(host, opsi, {
    aria: 'Peraga 3D struktur satu lantai dengan absorber massa tertala di atapnya', p: { t: 0.5, a: 2, mu: 0.1, g: 0.95 }, lambat: 1, lantai: 0, atas: pil.html, siap: (a) => pil.pasang(a), perbarui: pil.tandai, ruang: 0.2,
    geseran: [{ n: 'g', label: 'Rasio ω/ωₙ', min: 0.6, max: 1.4, langkah: 0.01, teks: (v) => koma(v, 2) }, { n: 'mu', label: 'Rasio Massa μ', min: 0.02, max: 0.3, langkah: 0.01, teks: (v) => koma(v, 2) }, { n: 'a', min: 0, max: 2, langkah: 1 }],
    benda: [{ id: 'pondasi', nama: 'Pondasi', mesh: [G3.pondasi] }, { id: 'atap', nama: 'Struktur Utama', info: 'massa m, frekuensi pribadi ωₙ', mesh: G3.pelat, pose: (p, pos) => pos.set(x(p), 0, G3.z(0)) }, { id: 'kolom', nama: 'Kolom', mesh: G3.tiang.flat() }, { id: 'layar', nama: 'Papan Rekam', info: 'struktur putih, absorber kuning', mesh: [layar] }, { id: 'F', nama: 'Gaya Angin', mesh: [F] },
      { id: 'rel', nama: 'Rel Absorber', mesh: [rel], tampil: (p) => p.a > 0, pose: (p, pos) => pos.set(x(p), 0, ZA + 4) }, { id: 'massa', nama: 'Massa Absorber', info: (p) => `mₐ = ${koma(p.mu, 2)}·m`, mesh: [kereta, roda], tampil: (p) => p.a > 0, pose: (p, pos) => pos.set(y(p), 0, ZA + 4) }, { id: 'ulir', nama: 'Pegas Absorber', info: (p) => `ωₐ = ${koma(f(p), 3)}·ωₙ`, mesh: [ulir], tampil: (p) => p.a > 0 },
      { id: 'dp', nama: 'Peredam Absorber', info: (p) => `ζ = ${koma(zo(p), 3)}`, mesh: dp.mesh, tampil: (p) => p.a === 2, pose: (p, pos, q) => { pos.set(x(p) + 128, 0, ZA + 34); q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, -PI / 2); dp.torak.naik(96 + x(p) - y(p) - dp.panjang); } }],
    susun(p) { G3.pasang([x(p)]); if (p.a) ulir.pasang([x(p) - 128, 0, ZA + 34], [y(p) - 32, 0, ZA + 34], min(4, 2 + 8 * p.mu)); F.arahkan([-206, 0, G3.z(0) + 13], [40 * sin(p.g * WN * p.t), 0, 0]); },
    arah: { iso: [0.26, -1, 0.3] }, batas: () => ({ min: [-250, -95, 0], max: [448, 95, 262] }),
    garis(p, G) { const o = { asal: [197, 26, 130], u: [1, 0, 0], v: [0, 0, 1], L: 236, lama: 6, n: 180 }; jejak(G, { ...o, warna: 'p', f: (s) => x(p, p.t - s) }); if (p.a) jejak(G, { ...o, tengah: false, f: (s) => y(p, p.t - s) }); },
    label: (p) => [...(p.a ? [{ t: 'mₐ', k: 'u', p: [y(p), -34, ZA + 40] }] : []), { t: 'm', p: [x(p), -66, G3.z(0) + 13] }],
    nilai: (p) => { const h = hasil(p); return [...(p.a ? [['f = ωₐ/ωₙ', koma(f(p), 3)]] : []), ...(p.a === 2 ? [['ζ Optimal', koma(zo(p), 3)]] : []), ['X/X Statis', teks(h.X)], ...(p.a === 2 ? [['Puncak √((2 + μ)/μ)', koma(sqrt((2 + p.mu) / p.mu), 2)]] : [])]; },
    ket: 'Geser ω/ωₙ melewati 1. Tanpa absorber, simpangan naik tanpa batas. Absorber tanpa redaman menghentikan struktur di ω = ωₐ tetapi membuat dua puncak baru. Dengan redaman optimal kedua puncaknya sama tinggi. Simpangan besar dibatasi pada gambar.',
  });
}

/* Contoh halaman: kompresor 200 kg, 1500 rpm, TR = 0,1 → r = √(1/TR + 1). */
function isolasi(host, opsi) {
  const LB = 112, rig = mesinPegas({ X: 0, a: 220, b: 140, Lp: LB, n: 4, D: 44, pondasi: [340, 210] }), mt = motor({ R: 42, L: 118, H: 56 }), pelat = mesh(rig.pelat, baja()), bodi = mesh(geser(mt.badan, 26, 0, 68), cat(0x59636b)), rotor = mesh(gabung([mt.poros(50), cakramX(34, 32, 14, lubangLingkar(6, 21, 4.4))]), bajaPutar()), beban = mesh(geser(porosX(6, 30, 18), 0, 0, 24), kuning());
  const R = (p) => sqrt(1 / p.tr + 1), w = (p) => p.n * PI / 30, wn = (p) => w(p) / R(p), d = (p) => 9810 / wn(p) ** 2, k = (p) => p.m * wn(p) ** 2, x = (p) => -d(p) - 1.6 * sin(w(p) * p.t);
  return getar(host, opsi, {
    aria: 'Peraga 3D kompresor di atas empat pegas isolator dengan lendutan statis', p: { t: 0, tr: 0.1, n: 1500, m: 200 }, lambat: 40, lantai: 0, ruang: 0.3, tombol: 'Jalankan Mesin',
    geseran: [{ n: 'tr', label: 'Sasaran TR', min: 0.03, max: 0.5, langkah: 0.01, teks: (v) => koma(v, 2) }, { n: 'n', label: 'Putaran Mesin', min: 900, max: 3000, langkah: 50, teks: (v) => `${ribuan(v)} rpm` }, { n: 'm', label: 'Massa Mesin', min: 100, max: 400, langkah: 10, teks: (v) => `${Math.round(v)} kg` }],
    benda: [{ id: 'slab', nama: 'Pondasi', mesh: [rig.slab, rig.cawan] }, { id: 'pegas', nama: 'Pegas Isolator', info: (p) => `k = ${ribuan(k(p) / 4000)} N/mm per pegas`, mesh: rig.ulir }, { id: 'mesin', nama: 'Kompresor', info: (p) => `m = ${Math.round(p.m)} kg`, mesh: [pelat, bodi], pose: (p, pos) => pos.set(0, 0, rig.ZB + x(p)) }, { id: 'rotor', nama: 'Rotor', mesh: [rotor, beban], pose: (p, pos, q) => { pos.set(26, 0, rig.ZB + 68 + x(p)); q.setFromAxisAngle({ x: 1, y: 0, z: 0 }, -w(p) * p.t); } }],
    susun(p) { rig.pasang(x(p), k(p) / 4); }, arah: { iso: [0.4, -1, 0.24] }, batas: () => ({ min: [-200, -115, 0], max: [190, 105, 300] }),
    garis(p, G) { const z0 = rig.ZB, z1 = z0 - d(p), X = -134; G.putus([X - 14, -70, z0], [X + 22, -70, z0], 'p'); G.putus([X - 14, -70, z1], [X + 22, -70, z1], 'p'); G.panah([X, -70, z0 + 24], [X, -70, z0], 'u'); G.panah([X, -70, z1 - 24], [X, -70, z1], 'u'); },
    label: (p) => [{ t: `δ = ${koma(d(p), 1)} mm`, k: 'u', p: [-134, -70, rig.ZB + 24], dy: -14 }],
    nilai: (p) => [['r = √(1/TR + 1)', koma(R(p), 2)], ['ωₙ = ω/r', `${koma(wn(p), 1)} rad/s`], ['δ = g/ωₙ²', `${koma(d(p), 1)} mm`], ['k = mωₙ²', `${ribuan(k(p) / 1000)} N/mm`]],
    ket: 'Garis putus atas adalah letak alas mesin sebelum pegas terbebani. Sasaran TR yang lebih ketat atau putaran yang lebih rendah menuntut pegas lebih lunak, sehingga δ membesar. Massa mesin mengubah k, tetapi tidak mengubah δ. Rumus ini berlaku untuk redaman kecil.',
  });
}

export const pasang = pilihan({ tmd, isolasi });
