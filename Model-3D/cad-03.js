/**
 * Peraga 3D Pemodelan CAD Modul 3: dua DrawMode poligon, Move, titik berat segitiga, Rotate, kotak pembatas, dan Scale.
 * Ukuran mengikuti Gambar 2, 3, 5, 6, 7 dan Persamaan (1)–(5) (mm). opsi.simbol = gambar acuan tugas (hanya huruf).
 */
import { T, RAD, PUTAR, koma, ribuan, ekstrusi, persegi, poligon, cakram, bola, kuning, baja, bajaPutar, kaca, mesh, ganti, peraga, pilihan } from './benda.js';

const mm = (v) => `${Math.round(v)} mm`, mm2 = (v, d = 2) => `${ribuan(v, d)} mm²`, bul = (v) => String(Math.round(v)).replace('-', '−'), der = (v) => `${Math.round(v)}°`;
/** Angka berdesimal tetap, tetapi tanpa desimal nol untuk nilai bulat. */
const des = (v, d = 3) => koma(v, d).replace(/,0+$/, '');
const segi = (n, r, a0) => Array.from({ length: n }, (_, k) => [r * Math.cos(a0 + k * PUTAR / n), r * Math.sin(a0 + k * PUTAR / n)]);
const lingkar = (G, r, z, w, m = 72) => { for (let i = 0; i < m; i++) { const c = (k) => [r * Math.cos(k * PUTAR / m), r * Math.sin(k * PUTAR / m), z]; G.ruas(c(i), c(i + 0.6), w); } };
/** Batang berujung bulat selebar w dari titik asal sampai (L, 0), dengan lubang pena di kedua ujungnya. */
function tuas(L, w, h) {
  const r = w / 2, s = new T.Shape(); s.absarc(L, 0, r, -Math.PI / 2, Math.PI / 2, false); s.absarc(0, 0, r, Math.PI / 2, Math.PI * 1.5, false); s.closePath();
  for (const x of [0, L]) { const q = new T.Path(); q.absarc(x, 0, r * 0.42, 0, PUTAR, true); s.holes.push(q); }
  return ekstrusi(s, h, 0.3);
}

/* Gambar 2 dan Persamaan (1): segi-n inscribed (baja) di atas segi-n circumscribed (kuning). */
function mode(host, opsi) {
  const h = 3, dalam = mesh(null, baja()), luar = mesh(null, kuning({ mm: true }));
  const Ai = (p) => p.n * p.R * p.R * Math.sin(PUTAR / p.n) / 2, Ac = (p) => p.n * p.R * p.R * Math.tan(Math.PI / p.n);
  return peraga(host, opsi, {
    aria: 'Peraga 3D poligon inscribed di atas poligon circumscribed pada lingkaran yang sama', p: { n: 6, R: 40 }, lantai: 0,
    geseran: [{ n: 'n', label: 'Jumlah Sisi n', min: 3, max: 16, langkah: 1, teks: (v) => `${Math.round(v)}` }, { n: 'R', label: 'Radius R', min: 25, max: 60, langkah: 1, teks: mm }],
    rem(p) { p.n = Math.round(p.n); },
    benda: [{ id: 'dalam', nama: 'Inscribed', info: (p) => mm2(Ai(p)), mesh: [dalam], pose: (p, pos) => pos.set(0, 0, h) }, { id: 'luar', nama: 'Circumscribed', info: (p) => mm2(Ac(p)), mesh: [luar] }],
    susun(p) {
      ganti(dalam, [p.n, p.R], () => ekstrusi(poligon(segi(p.n, p.R, 0)), h, 0.3));
      ganti(luar, [p.n, p.R], () => ekstrusi(poligon(segi(p.n, p.R / Math.cos(Math.PI / p.n), Math.PI / p.n)), h, 0.3));
    },
    batas: (p) => { const q = Math.max(48, (p.n < 5 ? 1.45 : 1.1) * p.R + 4); return { min: [-q, -q, 0], max: [q, q, 20] }; },
    garis(p, G) { lingkar(G, p.R, 2 * h + 0.2, 'p'); G.panah([0, 0, 2 * h + 0.2], [p.R, 0, 2 * h + 0.2], [0, 1, 0], 'u', 4); },
    label: (p) => [{ t: `R = ${Math.round(p.R)}`, k: 'u', p: [p.R / 2, 0, 2 * h], dy: 16 }],
    nilai: (p) => [['A Inscribed', mm2(Ai(p))], ['A Circumscribed', mm2(Ac(p))], ['Rasio 1/cos²(π/n)', koma(Ac(p) / Ai(p), 4)]],
    ket: 'Lingkaran putus-putus beradius R dipakai kedua poligon. Titik sudut pelat baja menyentuhnya dari dalam, sisi pelat kuning menyinggungnya dari luar. Tambah n dan selisih luasnya mengecil. Tebal pelat hanya untuk tampilan.',
  });
}

/* Gambar 3, Persamaan (2), Tugas 1: salinan digeser sejauh (dx, dy). */
function pindah(host, opsi, simbol) {
  const h = 8, asal = mesh(null, baja()), salin = mesh(null, kuning({ mm: true })), d = (p) => Math.hypot(p.dx, p.dy);
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat asal dan salinannya yang digeser dengan vektor (dx, dy)', p: { a: simbol ? 90 : 100, b: 40, dx: simbol ? 65 : 80, dy: simbol ? 52 : 45 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'dx', label: 'Geser Δx', min: 0, max: 140, langkah: 1, teks: mm }, { n: 'dy', label: 'Geser Δy', min: 0, max: 100, langkah: 1, teks: mm }],
    rem(p) { if (p.dx < p.a + 2) p.dy = Math.max(p.dy, p.b + 2); },
    benda: [{ id: 'asal', nama: 'Rectangle Asal', info: () => 'Base (0, 0, 0)', mesh: [asal] }, { id: 'salin', nama: 'Salinan', info: (p) => `Base (${bul(p.dx)}, ${bul(p.dy)}, 0); tarik untuk menggeser`, mesh: [salin], dof: simbol ? [] : ['dx', 'dy'], pose: (p, pos) => pos.set(p.dx, p.dy, 0) }],
    susun(p) { for (const m of [asal, salin]) ganti(m, [p.a, p.b], () => ekstrusi(persegi(0, 0, p.a, p.b), h, 0.4)); },
    batas: (p) => (simbol ? { min: [-8, -16, 0], max: [164, 96, 34] } : { min: [-8, -16, 0], max: [Math.max(196, p.dx + p.a + 8), Math.max(100, p.dy + p.b + 4), 46] }),
    garis(p, G) { const u = h + 0.3; G.panah([0, 0, u], [p.dx, p.dy, u], [0.6, -0.6, 0], 'p', 5); },
    ukuran: (p) => [...(p.dx > 6 ? [[[0, 0, 0], [p.dx, 0, 0], [0, -11, 0], simbol ? 'dx' : `Δx = ${Math.round(p.dx)}`, { dy: 13 }]] : []), ...(p.dy > 6 ? [[[p.dx + p.a, 0, 0], [p.dx + p.a, p.dy, 0], [9, 0, 0], simbol ? 'dy' : `Δy = ${Math.round(p.dy)}`, { dx: simbol ? 16 : 32, dy: 6 }]] : [])],
    label: (p) => [{ t: simbol ? 'jarak' : `|v| = ${des(d(p))}`, p: [p.dx / 2, p.dy / 2, h], dy: -18 }, { t: '(0, 0)', p: [0, 0, h], dx: -26, dy: -4 }],
    nilai: (p) => [['Base Asal', '(0, 0, 0)'], ['Base Salinan', `(${bul(p.dx)}, ${bul(p.dy)}, 0)`], ['|v| = √(Δx² + Δy²)', `${des(d(p))} mm`]],
    ket: simbol ? 'Setiap titik salinan berjarak sama dari titik asalnya; yang diukur adalah jarak kedua sudut kiri-bawah. Huruf pada gambar sama dengan simbol di teks tugas. Tebal pelat hanya untuk tampilan.'
      : 'Tarik pelat kuning atau geser Δx dan Δy. Bentuk dan arahnya tetap; yang berubah hanya Placement.Base. Kedua pelat dijaga agar tidak bertumpuk. Tebal pelat hanya untuk tampilan.',
  });
}

/* Gambar 5, Persamaan (3), Tugas 4: titik berat, jarak titik ke sisi, dan sudut. */
function segitiga(host, opsi, simbol) {
  const h = 8, badan = mesh(null, baja()), bulat = mesh(ekstrusi(cakram(11), 3, 0.3), kuning());
  const G0 = (p) => [(p.a + p.c) / 3, p.h / 3], kaki = (p) => { const x = p.c - p.a, y = p.h, t = -p.a * x / (x * x + y * y); return [p.a + t * x, t * y]; };
  const cg = (p) => { const [x, y] = G0(p); return Math.hypot(p.c - x, p.h - y); }, dA = (p) => p.a * p.h / Math.hypot(p.c - p.a, p.h), sB = (p) => Math.atan2(p.h, p.a - p.c);
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat segitiga dengan titik berat dan garis ukurnya', p: { a: 120, c: simbol ? 45 : 40, h: simbol ? 65 : 70 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'a', label: 'Alas a', min: 80, max: 150, langkah: 1, teks: mm }, { n: 'c', label: 'Letak Puncak c', min: 0, max: 70, langkah: 1, teks: mm }, { n: 'h', label: 'Tinggi h', min: 40, max: 100, langkah: 1, teks: mm }],
    benda: [{ id: 'badan', nama: 'Pelat Segitiga', info: (p) => `luas ${mm2(p.a * p.h / 2, 0)}`, mesh: [badan] },
      { id: 'g', nama: simbol ? 'Circle di G' : 'Titik Berat G', info: (p) => G0(p).map((v) => koma(v, 3)).join('; '), mesh: [simbol ? bulat : mesh(bola(2.8), kuning())], pose: (p, pos) => { const [x, y] = G0(p); pos.set(x, y, simbol ? h : h + 2.8); } }],
    susun(p) { ganti(badan, [p.a, p.c, p.h], () => ekstrusi(poligon([[0, 0], [p.a, 0], [p.c, p.h]]), h, 0.4)); },
    batas: (p) => ({ min: [-8, -12, 0], max: [Math.max(128, p.a + 8), Math.max(76, p.h + 4), 40] }),
    garis(p, G) {
      const u = h + 0.2, [x, y] = G0(p), z = simbol ? h + 3.2 : u; if (simbol) { G.putus([p.c, p.h, u], [x, y, z], 'p', 6); return; }
      for (const [m, q] of [[[0, 0], [(p.a + p.c) / 2, p.h / 2]], [[p.a, 0], [p.c / 2, p.h / 2]], [[p.c, p.h], [p.a / 2, 0]]]) G.putus([...m, u], [...q, u], 'a', 4);
      G.ruas([p.c, p.h, u], [x, y, u], 'p'); G.ruas([0, 0, u], [...kaki(p), u], 'u'); G.busur([p.a, 0, u], [-1, 0, 0], [0, 1, 0], 24, 0, sB(p), 'u');
    },
    ukuran: (p) => (simbol ? [] : [[[0, 0, 0], [p.a, 0, 0], [0, -9, 0], `a = ${Math.round(p.a)}`, { dy: 13 }]]),
    label(p) {
      const [x, y] = G0(p), k = kaki(p); return [{ t: simbol ? 'A' : 'A (0, 0)', p: [0, 0, h], dx: simbol ? -14 : 2, dy: simbol ? -4 : -18 }, { t: simbol ? 'B (a, 0)' : `B (${Math.round(p.a)}, 0)`, p: [p.a, 0, h], dx: 34, dy: simbol ? 4 : 10 }, { t: simbol ? 'C (c, h)' : `C (${Math.round(p.c)}, ${Math.round(p.h)})`, p: [p.c, p.h, h], dy: -14 },
        { t: 'G', k: 'u', p: [x, y, h], dx: simbol ? 26 : 16, dy: simbol ? -14 : 8 }, ...(simbol ? [] : [{ t: 'd', k: 'u', p: [k[0] * 0.5, k[1] * 0.5, h], dx: -12, dy: -10 }])];
    },
    nilai: (p) => [['CG', `${des(cg(p))} mm`], ['d(A, BC)', `${des(dA(p))} mm`], ['∠B', `${koma(sB(p) / RAD, 3)}°`]],
    ket: simbol ? 'Lingkaran kuning berpusat tepat di titik berat G; garis putus-putus adalah jarak yang dibaca. Huruf pada gambar sama dengan simbol di teks tugas. Tebal pelat hanya untuk tampilan.'
      : 'Geser puncak C ke samping: G ikut bergeser sepertiganya, sedangkan luas pelat tetap. Garis kuning d selalu tegak lurus sisi BC. Tebal pelat hanya untuk tampilan.',
  });
}

/* Persamaan (4), Tugas 2: tuas diputar pada pena di titik asal. */
function putar(host, opsi, simbol) {
  const w = 14, h = 5, dasar = mesh(null, baja()), atas = mesh(null, kuning({ mm: true })), sumbu = new T.Vector3(0, 0, 1);
  const d = (p) => 2 * p.L * Math.sin(p.th * RAD / 2), ujung = (p) => [p.L * Math.cos(p.th * RAD), p.L * Math.sin(p.th * RAD)];
  return peraga(host, opsi, {
    aria: 'Peraga 3D tuas yang diputar terhadap titik asal dan jarak kedua ujungnya', p: { L: 100, th: simbol ? 50 : 40 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'L', label: 'Panjang L', min: 50, max: 120, langkah: 1, teks: mm }, { n: 'th', label: 'Sudut θ', min: 0, max: 180, langkah: 1, teks: der }],
    benda: [
      { id: 'dasar', nama: 'Garis Asal', info: (p) => `L = ${Math.round(p.L)} mm`, mesh: [dasar] },
      { id: 'atas', nama: 'Salinan Diputar', info: (p) => `θ = ${Math.round(p.th)}°`, mesh: [atas], pose: (p, pos, q) => { pos.set(0, 0, h + 0.2); q.setFromAxisAngle(sumbu, p.th * RAD); } },
      { id: 'pena', nama: 'Pena di Titik Asal', mesh: [mesh(ekstrusi(cakram(w * 0.2), 2 * h + 3, 0.4), bajaPutar({ color: 0x8a8f97 }))] },
    ],
    susun(p) { for (const m of [dasar, atas]) ganti(m, [p.L], () => tuas(p.L, w, h)); },
    batas: (p) => ({ min: [p.th > 90 ? Math.min(-14, ujung(p)[0] - 10) : -14, -20, 0], max: [Math.max(112, p.L + 12), Math.max(84, p.th > 40 ? p.L + 8 : 0), 40] }),
    garis(p, G) { const u = 2 * h + 0.6, [x, y] = ujung(p); G.busur([0, 0, u], [1, 0, 0], [0, 1, 0], 30, 0, p.th * RAD, 'u'); if (p.th > 2) G.putus([p.L, 0, h + 0.3], [x, y, u], 'p', 6); },
    ukuran: (p) => [[[0, 0, 0], [p.L, 0, 0], [0, -16, 0], simbol ? 'L' : `L = ${Math.round(p.L)}`, { dy: 13 }]],
    label(p) { const [x, y] = ujung(p), a = p.th * RAD / 2; return [{ t: simbol ? 'θ' : der(p.th), k: 'u', p: [42 * Math.cos(a), 42 * Math.sin(a), 2 * h] }, ...(p.th > 12 ? [{ t: simbol ? 'jarak ujung' : `d = ${des(d(p))}`, p: p.th > 135 ? [x + (p.L - x) * 0.2, y * 0.8, h] : [(x + p.L) / 2, y / 2, h], dx: p.th > 135 ? -20 : 38, dy: p.th > 135 ? 26 : 4 }] : []), { t: '(0, 0)', p: [0, 0, 2 * h + 3], dx: -30, dy: -4 }]; },
    nilai: (p) => [['Ujung Diputar', ujung(p).map((v) => des(Math.abs(v) < 0.005 ? 0 : v, 2).replace('-', '−')).join('; ')], ['d = 2L·sin(θ/2)', `${des(d(p))} mm`], ['Lintasan L·θ', `${koma(p.L * p.th * RAD, 3)} mm`]],
    ...(simbol ? {} : { jalan: { nama: 'Putar Tuas', detik(p, dt) { p.th += dt * 40; if (p.th > 180) p.th = 0; } } }),
    ket: simbol ? 'Tuas abu-abu mewakili garis asal dan tuas kuning salinannya; tugas cukup dengan Draft Line. Garis putus-putus adalah jarak yang dibaca. Huruf pada gambar sama dengan simbol di teks tugas.'
      : 'Kedua tuas sama panjang karena Rotate tidak mengubah ukuran. Jarak lurus d selalu lebih pendek daripada lintasan busurnya, dan pada 180° sama dengan 2L.',
  });
}

/* Gambar 6 dan Tugas 5: pelat diputar pada sudutnya dan kotak pembatas (BoundBox). */
function kotak(host, opsi, simbol) {
  const t = 3, h = 9, badan = mesh(null, baja()), semula = mesh(null, kaca(0xdfe3ea, 0.22), false), sumbu = new T.Vector3(0, 0, 1);
  const B = (p) => { const c = Math.cos(p.th * RAD), s = Math.sin(p.th * RAD); return { x0: -p.b * s, x1: p.a * c, y1: p.a * s + p.b * c }; };
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat persegi panjang yang diputar beserta kotak pembatasnya', p: { a: 120, b: simbol ? 42 : 40, th: 30 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'th', label: 'Sudut θ', min: 0, max: 90, langkah: 1, teks: der }, { n: 'a', label: 'Panjang a', min: 80, max: 140, langkah: 1, teks: mm }, { n: 'b', label: 'Lebar b', min: 20, max: 60, langkah: 1, teks: mm }],
    benda: [{ id: 'badan', nama: 'Pelat Diputar', info: (p) => `θ = ${Math.round(p.th)}°`, mesh: [badan], pose: (p, pos, q) => { pos.set(0, 0, t + 0.2); q.setFromAxisAngle(sumbu, p.th * RAD); } }, { id: 'semula', nama: 'Posisi Semula', info: (p) => `${Math.round(p.a)} × ${Math.round(p.b)} mm`, mesh: [semula] }],
    susun(p) { ganti(badan, [p.a, p.b], () => ekstrusi(persegi(0, 0, p.a, p.b), h, 0.4)); ganti(semula, [p.a, p.b], () => ekstrusi(persegi(0, 0, p.a, p.b), t)); },
    batas: (p) => ({ min: [Math.min(-26, -p.b - 6), -14, 0], max: [Math.max(128, p.a + 14), Math.max(112, p.a + 4), 34] }),
    garis(p, G) {
      const u = t + h + 0.4, { x0, x1, y1 } = B(p), c = [[x0, 0, u], [x1, 0, u], [x1, y1, u], [x0, y1, u]];
      if (simbol) G.putus([x0 - 12, y1, u], [x1 + 12, y1, u], 'u', 9); else c.forEach((q, i) => G.putus(q, c[(i + 1) % 4], 'u', 9));
      G.busur([0, 0, u], [1, 0, 0], [0, 1, 0], 34, 0, p.th * RAD, 'p');
    },
    ukuran: (p) => { const { x1, y1 } = B(p); return [[[0, 0, 0], [p.a, 0, 0], [0, -10, 0], simbol ? 'a' : `a = ${Math.round(p.a)}`, { dy: 13 }], ...(simbol ? [] : [[[x1, 0, t + h], [x1, y1, t + h], [10, 0, 0], 'YMax', { dx: 26, dy: 4 }]])]; },
    label: (p) => { const { x0, y1 } = B(p), a = p.th * RAD, z = t + h; return [{ t: simbol ? 'θ' : der(p.th), p: [46 * Math.cos(a / 2), 46 * Math.sin(a / 2), z] }, ...(simbol ? [{ t: 'YMax', k: 'u', p: [x0 - 12, y1, z], dx: -24 }, { t: 'b', k: 'u', p: [-p.b * Math.sin(a) / 2, p.b * Math.cos(a) / 2, z], dx: -12, dy: -2 }] : [])]; },
    nilai: (p) => { const { x0, x1, y1 } = B(p); return [['YMax', `${des(y1)} mm`], ['Lebar Kotak', `${des(x1 - x0)} mm`], ['Luas Pelat', mm2(p.a * p.b, 0)]]; },
    ket: simbol ? 'Sudut kiri-bawah pelat tetap di (0, 0) saat diputar. Garis kuning putus-putus adalah batas atas kotak pembatasnya. Huruf pada gambar sama dengan simbol di teks tugas. Tebal pelat hanya untuk tampilan.'
      : 'Ukuran dan luas pelat tidak berubah, tetapi kotak pembatasnya berubah mengikuti θ. Periksa kotak ini supaya benda yang diputar tidak keluar dari panel. Tebal pelat hanya untuk tampilan.',
  });
}

/* Gambar 7, Persamaan (5), Tugas 3: Scale (Copy) heksagon dengan pusat tetap. */
function skala(host, opsi, simbol) {
  const h = 7, a0 = (opsi.arah ?? (simbol ? 90 : 0)) * RAD, asal = mesh(null, baja()), baru = mesh(null, kuning({ mm: true })), R = 40, A = 1.5 * Math.sqrt(3) * R * R;
  return peraga(host, opsi, {
    aria: 'Peraga 3D heksagon induk dan salinannya hasil Scale seragam', p: { k: simbol ? 1.6 : 1.5 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'k', label: 'Faktor k', min: 0.4, max: 2.2, langkah: 0.05, teks: (v) => koma(v, 2) }],
    benda: [{ id: 'asal', nama: 'Heksagon Induk', info: () => `R = ${R} mm`, mesh: [asal], pose: (p, pos) => pos.set(0, 0, p.k < 1 ? 0 : h) }, { id: 'baru', nama: 'Hasil Scale', info: (p) => `k = ${koma(p.k, 2)}, R = ${koma(p.k * R, 1).replace(',0', '')} mm`, mesh: [baru], pose: (p, pos) => pos.set(0, 0, p.k < 1 ? h : 0) }],
    susun(p) { ganti(asal, 1, () => ekstrusi(poligon(segi(6, R, a0)), h, 0.3)); ganti(baru, p.k, () => ekstrusi(poligon(segi(6, R * p.k, a0)), h, 0.3)); },
    batas: (p) => { const q = Math.max(56, R * p.k + 4); return { min: [-q, -q, 0], max: [q, q, 20] }; },
    garis(p, G) {
      const c = Math.cos(a0), s = Math.sin(a0), z = 2 * h + 0.2, zk = p.k < 1 ? z : h + 0.2, za = p.k < 1 ? h + 0.2 : z, w = 60 * RAD, c2 = Math.cos(a0 + w), s2 = Math.sin(a0 + w);
      G.panah([0, 0, z], [R * c, R * s, za], [-s, c, 0], 'p', 4); G.panah([0, 0, z], [R * p.k * c2, R * p.k * s2, zk], [-s2, c2, 0], 'u', 4);
    },
    label(p) { const v = a0 + 60 * RAD, m = p.k < 1 ? 0.55 : 0.75; return [{ t: simbol ? 'R' : `R = ${R}`, p: [R * 0.55 * Math.cos(a0), R * 0.55 * Math.sin(a0), 2 * h], dy: 16 }, { t: simbol ? 'k·R' : `k·R = ${koma(p.k * R, 1).replace(',0', '')}`, k: 'u', p: [R * p.k * m * Math.cos(v), R * p.k * m * Math.sin(v), 2 * h], dy: -14 }]; },
    nilai: (p) => [['Panjang Sisi', `${R} → ${koma(p.k * R, 1).replace(',0', '')} mm`], ['Luas k²·A', mm2(p.k * p.k * A)], ['Luas Menjadi', `${koma(p.k * p.k, 2)} kali`]],
    ket: simbol ? 'Kedua heksagon berpusat sama di (0, 0); jarak pusat ke setiap titik sudut dikalikan k. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Panjang berubah k kali, tetapi luas berubah k² kali: pada k = 2 luasnya empat kali. Pusat skala tetap di tengah heksagon. Tebal pelat hanya untuk tampilan.',
  });
}

export const pasang = pilihan({ mode, pindah, segitiga, putar, kotak, skala });
