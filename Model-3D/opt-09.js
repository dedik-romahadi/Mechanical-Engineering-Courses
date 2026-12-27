/**
 * Peraga 3D Optimalisasi dan Automasi Modul 9 (program tak linier): tangki silinder bervolume tetap dan pegas suspensi.
 * Tangki: min 2πR² + 2πRH dengan πR²H = 1 m³. Pegas: m = ρ·π(d²/4)·πD·N dengan kendala τ, δ, dan L dari contoh kode modul.
 */
import { PUTAR, koma, kuning, mesh, ganti, silinder, revolusi, peraga, pilihan } from './benda.js';
import { angka, tepi, ringkas, tombol, kelompok, baja, bajaGelap, bajaKilap, cat, gabung, pindah, segiEnam, pipa } from './opt-alat.js';

const SK = 100, V0 = 1, R0 = Math.cbrt(V0 / PUTAR), tinggi = (R) => V0 / (Math.PI * R * R), luas = (R) => 2 * Math.PI * R * R + 2 * V0 / R;   // 100 satuan gambar = 1 m

/* Contoh konkret Bagian 04: tangki silinder dengan volume tetap. */
function tangki(host, opsi) {
  const X1 = 74, X2 = -98, KAKI = 14, M = { selimut: mesh(null, baja({ roughness: 0.42 })), tutup: mesh(null, kuning()), las: mesh(null, bajaKilap()), kaki: mesh(null, bajaGelap()), pipa: mesh(null, bajaGelap()) };
  const bagian = (R, H) => { const r = R * SK, h = H * SK;
    return { selimut: revolusi([[r - 1.4, KAKI + 1.5], [r, KAKI + 1.5], [r, KAKI + h - 1.5], [r - 1.4, KAKI + h - 1.5]], PUTAR, 96), tutup: gabung([silinder(r, KAKI, 1.4, 0.3), silinder(r, KAKI + h - 1.4, 1.4, 0.3)]),
      las: gabung([0.02, 0.5, 0.98].map((k) => { const z = KAKI + 2 + (h - 4) * k; return revolusi([[r + 0.05, z - 0.7], [r + 0.7, z], [r + 0.05, z + 0.7]], PUTAR, 96); })),
      kaki: gabung(Array.from({ length: 4 }, (_, i) => { const a = (i + 0.5) * Math.PI / 2; return pindah(gabung([silinder(3.2, 1, KAKI - 1.05, 0.3), silinder(6, 0, 1.2, 0.2)]), (r - 7) * Math.cos(a), (r - 7) * Math.sin(a), 0); })),
      pipa: gabung([pindah(gabung([silinder(9, 0.05, 5, 0.3), silinder(13, 5, 2.2, 0.3), ...Array.from({ length: 8 }, (_, i) => pindah(segiEnam(2.6, 1.6, 0.2), 11 * Math.cos(i * Math.PI / 4), 11 * Math.sin(i * Math.PI / 4), 7.2))]), 0, 0, KAKI + h)]) }; };
  const pasangBagian = (N, R) => { const b = bagian(R, tinggi(R)); for (const n of ['selimut', 'tutup', 'las', 'kaki', 'pipa']) { N[n].geometry?.dispose(); N[n].geometry = b[n]; } };
  const O = { selimut: mesh(null, cat(0x6c6f74)), tutup: mesh(null, cat(0x8c8f94)), las: mesh(null, bajaGelap()), kaki: mesh(null, bajaGelap()), pipa: mesh(null, bajaGelap()) }; pasangBagian(O, R0);
  const kel = kelompok('bentuk', [{ R: 0.4 }, { R: 0.542 }, { R: 0.8 }], (p, i) => Math.abs(p.R - [0.4, 0.542, 0.8][i]) < 1e-6), geser = (x) => (p, a) => a.set(x, 0, 0);
  return peraga(host, opsi, {
    aria: 'Peraga 3D tangki silinder bervolume 1 meter kubik yang jari-jarinya dapat diubah, di samping tangki optimum', p: { R: 0.4 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'R', label: 'Jari-Jari R', min: 0.35, max: 0.9, langkah: 0.002, teks: (v) => `${angka(v, 3)} m` }],
    benda: [{ id: 'selimut', nama: 'Selimut', info: (p) => `2πRH = ${koma(2 * V0 / p.R, 2)} m²`, mesh: [M.selimut, M.las], pose: geser(X1) }, { id: 'tutup', nama: 'Alas dan Tutup', info: (p) => `2πR² = ${koma(2 * Math.PI * p.R ** 2, 2)} m²`, mesh: [M.tutup], pose: geser(X1) }, { id: 'kaki', nama: 'Kaki dan Lubang Pemeriksaan', info: 'tidak ikut dihitung', mesh: [M.kaki, M.pipa], pose: geser(X1) },
      { id: 'optimum', nama: 'Tangki Optimum', info: 'H = 2R, luas pelat paling kecil', mesh: [O.selimut, O.tutup, O.las, O.kaki, O.pipa], pose: geser(X2) }],
    susun(p) { const k = String(p.R); if (M.selimut.userData.k !== k) { M.selimut.userData.k = k; pasangBagian(M, p.R); } },
    arah: { iso: [0.22, -1, 0.3] }, batas: (p) => ({ min: [X2 - 58, -60, 0], max: [X1 + 120 + tepi(host, 60), 60, Math.max(170, tinggi(p.R) * SK + 40) + tepi(host, 70)] }),
    ukuran: (p) => { const r = p.R * SK, h = tinggi(p.R) * SK, y = -r * 0.2; return [[[X1 + r, y, KAKI], [X1 + r, y, KAKI + h], [12, 0, 0], `H = ${koma(tinggi(p.R), 2)} m`, { dx: 38 }], [[X1, 0, KAKI + h + 8], [X1 + r, 0, KAKI + h + 8], [0, 0, 10], `R = ${angka(p.R, 3)} m`, { dy: -14 }]]; },
    garis() {}, label: () => [{ t: 'Optimum H = 2R', p: [X2, 0, KAKI + 2 * R0 * SK + 8], dy: -18 }],
    nilai: (p) => { const lebih = (luas(p.R) / luas(R0) - 1) * 100; return ringkas(host, [['Volume πR²H', '1 m³'], ['Selimut 2πRH', `${koma(2 * V0 / p.R, 2)} m²`], ['Alas + Tutup 2πR²', `${koma(2 * Math.PI * p.R ** 2, 2)} m²`], ['Luas Pelat f', `${koma(luas(p.R), 2)} m²`], ['Lebih Boros', `${lebih < 0.05 ? '0' : koma(lebih, 1)}%`, lebih > 1 ? 'awas' : ''], ['H/R', koma(tinggi(p.R) / p.R, 2)]], [0, 5]); },
    atas: tombol('Bentuk tangki', 'bentuk', ['Ramping', 'Optimum', 'Gemuk']), ...kel,
    ket: 'Kendala πR²H = 1 m³ membuat H mengikuti R. Tangki ramping boros pada selimut, tangki gemuk boros pada alas dan tutup; luas terkecil dicapai saat H = 2R. Kaki dan lubang pemeriksaan tidak ikut dihitung.',
  });
}

/* Kode Cell 2: pegas coil suspensi dengan tiga kendala. */
function pegas(host, opsi) {
  const RHO = 7.85e-6, GS = 79300, TAU = 600, F = 500, D = 50, DEL = 25, tau = (p) => 8 * F * D / (Math.PI * p.d ** 3), del = (p, f = F) => 8 * f * D ** 3 * p.N / (GS * p.d ** 4), massa = (p) => RHO * Math.PI * p.d ** 2 / 4 * Math.PI * D * p.N * 1000;
  const rapat = (p) => (p.N + 1) * p.d, H = (p) => Math.max(rapat(p), p.L - del(p, p.F)), padat = (p) => p.L - del(p) < rapat(p), coil = mesh(null, kuning({ roughness: 0.38 })), TB = 6;
  return peraga(host, opsi, {
    aria: 'Peraga 3D pegas coil kuning di antara dua dudukan baja yang ditekan beban', p: { d: 8, N: 12, L: 150, F: 500 }, lantai: -14, simbolDiam: true,
    geseran: [{ n: 'd', label: 'Diameter Kawat d', min: 4, max: 10, langkah: 0.5, teks: (v) => `${angka(v, 1)} mm` }, { n: 'N', label: 'Jumlah Lilitan N', min: 5, max: 15, langkah: 1, teks: (v) => `${v}` }, { n: 'L', label: 'Panjang Bebas L', min: 60, max: 200, langkah: 5, teks: (v) => `${v} mm` }, { n: 'F', label: 'Beban Diterapkan', min: 0, max: F, langkah: 10, teks: (v) => `${v} N` }],
    rem(p) { p.L = Math.min(200, Math.max(p.L, Math.ceil(rapat(p) / 5) * 5)); },
    benda: [{ id: 'bawah', nama: 'Dudukan Bawah', mesh: [mesh(gabung([revolusi([[13, -14], [47, -14], [48, -13], [48, -1], [47, 0], [13, 0]], PUTAR, 88)]), baja()), mesh(gabung(Array.from({ length: 4 }, (_, i) => pindah(segiEnam(9, 5), 40 * Math.cos((i + 0.5) * Math.PI / 2), 40 * Math.sin((i + 0.5) * Math.PI / 2), 0.05))), bajaGelap())] },
      { id: 'batang', nama: 'Batang Pengarah', info: 'menjaga pegas tetap lurus', mesh: [mesh(silinder(12, -13.5, 240, 1), bajaKilap({ roughness: 0.22 }))] },
      { id: 'pegas', nama: 'Pegas Coil', info: (p) => `d = ${angka(p.d, 1)} mm, N = ${p.N}, D = 50 mm`, mesh: [coil] },
      { id: 'atas', nama: 'Dudukan Atas', info: (p) => `turun ${angka(p.L - H(p), 1)} mm dari panjang bebas`, mesh: [mesh(revolusi([[12.6, 0], [47, 0], [48, 1], [48, 9], [47, 10], [22, 10], [22, 18], [12.6, 18]], PUTAR, 88), baja())], pose: (p, a) => a.set(0, 0, H(p)), dof: ['F'] }],
    skala: { F: -0.2 },
    susun(p) { ganti(coil, [p.d, p.N, p.L, p.F], () => { const h = H(p) - p.d - 0.1, n = p.N * 40; return pipa(Array.from({ length: n + 1 }, (_, i) => { const a = i / 40 * PUTAR; return [D / 2 * Math.cos(a), D / 2 * Math.sin(a), p.d / 2 + 0.05 + h * i / n]; }), p.d / 2, 16); }); },
    arah: { iso: [0.55, -1, 0.42] }, batas: () => ({ min: [-190 + tepi(host, 128), -50, -14], max: [92 - tepi(host, 12), 50, 236 + tepi(host, 120)] }), batasTetap: true,
    garis(p, G) { const z = H(p) + 20; if (p.F > 0) for (const x of [-32, 32]) G.panah([x, -10, z + 12 + 28 * p.F / F], [x, -10, z - 8], [1, 0, 0], 'u', 6); for (let i = 0; i < 24; i++) { const a = i / 24 * PUTAR, b = (i + 0.6) / 24 * PUTAR; G.ruas([48 * Math.cos(a), 48 * Math.sin(a), p.L], [48 * Math.cos(b), 48 * Math.sin(b), p.L], 'a'); } },
    ukuran: (p) => [[[48, 0, 0], [48, 0, p.L], [22, 0, 0], `L = ${p.L}`, { dx: 32 }]],
    label: (p) => (p.F > 0 ? [{ t: `F = ${p.F} N`, k: 'u', p: [-32, -10, H(p) + 32 + 28 * p.F / F], dy: -14 }] : []),
    nilai: (p) => { const t = tau(p), d = del(p), c = (ok) => (ok ? ' ✓' : ' ✗'); return ringkas(host, [['Massa m', `${angka(massa(p), 1)} g`], ['τ ≤ 600 MPa', `${angka(t, 0)} MPa${c(t <= TAU)}`, t <= TAU ? '' : 'awas'], ['δ ≥ 25 mm', `${angka(d, 1)} mm${c(d >= DEL)}`, d >= DEL ? '' : 'awas'], ['L ≥ N·d', `${p.L} ≥ ${angka(p.N * p.d, 1)}${c(p.L >= p.N * p.d)}`, p.L >= p.N * p.d ? '' : 'awas'], ['Lilitan Saat 500 N', padat(p) ? 'Menempel ✗' : 'Renggang ✓', padat(p) ? 'awas' : '']], [3]); },
    ket: 'τ dan δ dihitung pada F = 500 N, D = 50 mm, G = 79.300 MPa. Kawat tipis menurunkan massa dan memperbesar δ, tetapi menaikkan τ menurut 1/d³. Cari massa terkecil yang memenuhi ketiga kendala. Lingkaran putus = panjang bebas; panjang bebas dijaga agar lilitannya tidak saling menembus.',
  });
}
export const pasang = pilihan({ tangki, pegas });
