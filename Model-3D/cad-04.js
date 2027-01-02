/**
 * Peraga 3D Pemodelan CAD Modul 4: poros bertingkat, pelat berpinggul, dimensi berantai dan baseline, sektor, dan slot.
 * Ukuran mengikuti Gambar 1–4, 7 dan Persamaan (1)–(4) (mm). opsi.simbol = gambar acuan tugas (hanya huruf).
 */
import { T, RAD, PUTAR, koma, ribuan, ekstrusi, persegi, poligon, cakram, kuning, baja, bajaPutar, kaca, mesh, ganti, obround, revolusi, peraga, pilihan } from './benda.js';

const mm = (v) => `${Math.round(v)} mm`, mm2 = (v, d = 2) => `${ribuan(v, d)} mm²`, der = (v) => `${Math.round(v)}°`;
/** Angka berdesimal tetap, tetapi tanpa desimal nol untuk nilai bulat. */
const des = (v, d = 3) => koma(v, d).replace(/,0+$/, '');
const lingkar = (G, x, y, r, z, w, m = 32) => { for (let i = 0; i < m; i++) { const c = (k) => [x + r * Math.cos(k * PUTAR / m), y + r * Math.sin(k * PUTAR / m), z]; G.ruas(c(i), c(i + 0.6), w); } };

/* Gambar 2, Persamaan (1), Tugas 1: setengah profil diputar terhadap sumbu poros menjadi benda pejal. */
function poros(host, opsi, simbol) {
  const t = 1, profil = mesh(null, opsi.polos ? baja() : kuning({ mm: true })), badan = mesh(null, bajaPutar()), arah = new T.Quaternion(-0.5, -0.5, 0.5, 0.5);
  const l = (p) => [p.l1, p.l2, p.l3], h = (p) => [p.h1, p.h2, p.h3], xs = (p) => l(p).reduce((a, v) => [...a, a[a.length - 1] + v], [0]), hm = (p) => Math.max(...h(p));
  const jumlah = (p, f) => l(p).reduce((a, v, i) => a + v * f(h(p)[i]), 0);
  /* sudut-sudut anak tangga dari kiri ke kanan: [x, tinggi] */
  const tangga = (p) => { const x = xs(p); return h(p).flatMap((v, i) => [[x[i], v], [x[i + 1], v]]); };
  return peraga(host, opsi, {
    aria: 'Peraga 3D setengah profil poros bertingkat dan poros hasil putarannya', p: simbol ? { l1: 28, l2: 36, l3: 24, h1: 12, h2: 18.6, h3: 14.4, s: 180 } : { l1: 25, l2: 35, l3: 30, h1: 12, h2: 18, h3: 14, s: 180 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 's', label: 'Sudut Putar', min: 0, max: 270, langkah: 1, teks: der }, { n: 'l2', label: 'Panjang l₂', min: 15, max: 50, langkah: 1, teks: mm }, { n: 'h2', label: 'Tinggi h₂', min: 8, max: 26, langkah: 1, teks: mm }],
    benda: [
      { id: 'profil', nama: 'Setengah Profil', info: (p) => mm2(jumlah(p, (v) => v), 0), mesh: [profil], pose: (p, pos) => pos.set(0, 0, hm(p)) },
      { id: 'badan', nama: 'Poros Hasil Putaran', info: (p) => `putaran ${Math.round(p.s)}°`, mesh: [badan], tampil: (p) => p.s >= 1, pose: (p, pos, q) => { pos.set(0, 0, hm(p)); q.copy(arah); } },
    ],
    susun(p) {
      const k = [...l(p), ...h(p)], L = xs(p)[3];
      ganti(profil, k, () => ekstrusi(poligon([[0, 0], [L, 0], ...tangga(p).reverse()]), t));
      if (p.s >= 1) ganti(badan, [...k, p.s], () => revolusi([[0, -L], ...tangga(p).reverse().map(([x, r]) => [r, -x]), [0, 0]], p.s * RAD, 96));
    },
    batas: (p) => ({ min: [-8, p.s > 40 ? -hm(p) - 12 : -14, 0], max: [Math.max(98, xs(p)[3] + 10), hm(p) + (p.s > 180 ? 12 : 4), hm(p) + (p.s > 180 ? hm(p) + 8 : 30)] }),
    garis(p, G) { const z = hm(p) + t + 0.3; G.putus([-8, 0, z], [xs(p)[3] + 10, 0, z], 'p', 8); },
    ukuran(p) {
      const x = xs(p), z = hm(p) + t; return [...l(p).map((v, i) => [[x[i], p.s > 180 ? hm(p) : 0, z], [x[i + 1], p.s > 180 ? hm(p) : 0, z], [0, p.s > 180 ? 8 : -5, 0], simbol ? `l${'₁₂₃'[i]}` : `${Math.round(v)}`, { dy: p.s > 180 ? -10 : 13 }]), ...h(p).map((v, i) => { const xm = (x[i] + x[i + 1]) / 2; return [[xm, 0, z], [xm, v, z], [0, 0, 0], simbol ? `h${'₁₂₃'[i]}` : `${Math.round(v)}`, { dx: 13 }]; })];
    },
    label: (p) => (simbol ? [{ t: 'sumbu poros', p: [xs(p)[3] + 10, 0, hm(p) + t], dx: 22, dy: 12 }] : []),
    nilai: (p) => [['Luas Σ lᵢ·hᵢ', mm2(jumlah(p, (v) => v), 0)], ['Panjang Total', mm(xs(p)[3])], ['⌀ Terbesar', mm(2 * hm(p))]],
    ket: simbol ? 'Pelat kuning adalah profil yang digambar; poros abu-abu hanya menunjukkan benda yang diwakilinya. Huruf pada gambar sama dengan simbol di teks tugas.'
      : 'Pelat kuning adalah setengah profil. Putar 180° sampai 270° untuk melihat poros yang diwakilinya. Tinggi tingkat h adalah jari-jari, jadi diameternya 2h.',
  });
}

/* Gambar 1 dan 7, Tugas 5: pelat berpinggul dengan satu lubang tembus. */
function pelat(host, opsi, simbol) {
  const h = 8, badan = mesh(null, baja()), luas = (p) => p.a * p.b - p.c * p.c / 2 - Math.PI * p.d * p.d / 4;
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat berpinggul dengan lubang tembus dan ukurannya', p: simbol ? { a: 116, b: 68, c: 20, d: 20 } : { a: 120, b: 70, c: 15, d: 20 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'c', label: 'Chamfer C', min: 5, max: 30, langkah: 1, teks: mm }, { n: 'd', label: 'Lubang ⌀', min: 10, max: 30, langkah: 1, teks: mm }],
    benda: [{ id: 'badan', nama: 'Pelat Berpinggul', info: (p) => mm2(luas(p)), mesh: [badan] }],
    susun(p) { ganti(badan, [p.a, p.b, p.c, p.d], () => ekstrusi(poligon([[0, 0], [p.a, 0], [p.a, p.b - p.c], [p.a - p.c, p.b], [0, p.b]], p.d ? [[p.a / 2, p.b / 2, p.d / 2]] : []), h, 0.4)); },
    batas: (p) => ({ min: [-20, -16, 0], max: [p.a + 14, p.b + 12, 42] }),
    garis(p, G) {
      const u = h + 0.3, r = p.d / 2, x = p.a / 2, y = p.b / 2; for (const [a, b] of [[r + 8, 0], [0, r + 8]]) G.putus([x - a, y - b, u], [x + a, y + b, u], 'p', 5);
      if (!simbol) G.busur([p.a - p.c, p.b, u], [-1, 0, 0], [0, -1, 0], 12, 0, 135 * RAD, 'u');
    },
    ukuran: (p) => [[[0, 0, 0], [p.a, 0, 0], [0, -12, 0], simbol ? 'a' : `${p.a}`, { dy: 13 }], [[0, 0, 0], [0, p.b, 0], [-14, 0, 0], simbol ? 'b' : `${p.b}`, { dx: -12 }], [[p.a, p.b - p.c, h], [p.a - p.c, p.b, h], [7, 7, 0], simbol ? 'c' : `C${Math.round(p.c)}`, { dx: simbol ? 12 : 20, dy: -6 }]],
    label: (p) => [{ t: simbol ? '⌀d' : `⌀${Math.round(p.d)}`, k: 'u', p: [p.a / 2 + p.d / 2 * 0.71, p.b / 2 - p.d / 2 * 0.71, h], dx: 20, dy: 14 }, ...(simbol ? [] : [{ t: '135°', k: 'u', p: [p.a - p.c - 14, p.b - 14, h], dx: -8, dy: 6 }])],
    nilai: (p) => [['Luas Bersih', mm2(luas(p))], ['Sisi Miring C·√2', `${des(p.c * Math.SQRT2)} mm`], ['Sudut Dalam', '135°']],
    ket: simbol ? 'Pinggul memotong satu sudut pelat sama panjang ke dua arah. Huruf pada gambar sama dengan simbol di teks tugas. Tebal pelat hanya untuk tampilan.'
      : 'Panjang dan lebar 120 × 70 mm serta tebal 8 mm tetap. Ubah chamfer dan lubang: luas bersih berkurang C²/2 dan π⌀²/4. Chamfer 45° selalu bersudut dalam 135° terhadap sisi atas.',
  });
}

/* Gambar 3 dan Persamaan (2): dua pelat sama; penyimpangan lubangnya diperbesar 10 kali. */
function toleransi(host, opsi) {
  const h = 6, L = 30, b = 20, y0 = 46, K = 10, r = 4, rantai = mesh(null, baja()), acuan = mesh(null, baja());
  const f = (p) => Math.sin(p.w), x = (p, i, berantai) => i * L + f(p) * p.t * K * (berantai ? i : 1), pt = (v) => `±${koma(v, 2)}`;
  const buat = (p, be) => ekstrusi(persegi(0, 0, x(p, p.n, be), b, Array.from({ length: p.n - 1 }, (_, i) => [x(p, i + 1, be), b / 2, r])), h, 0.3);
  return peraga(host, opsi, {
    aria: 'Peraga 3D dua pelat berlubang yang didimensi berantai dan dari satu acuan', p: { n: 4, t: 0.2, w: Math.PI / 2 }, lantai: 0,
    geseran: [{ n: 'n', label: 'Jumlah Ruas n', min: 2, max: 6, langkah: 1, teks: (v) => `${Math.round(v)}` }, { n: 't', label: 'Toleransi t', min: 0.05, max: 0.3, langkah: 0.05, teks: (v) => `±${koma(v, 2)} mm` }],
    rem(p) { p.n = Math.round(p.n); },
    benda: [{ id: 'chain', nama: 'Dimensi Berantai', info: (p) => `ukuran total ${pt(p.n * p.t)} mm`, mesh: [rantai] }, { id: 'base', nama: 'Dimensi Baseline', info: (p) => `tiap fitur ${pt(p.t)} mm`, mesh: [acuan], pose: (p, pos) => pos.set(0, y0, 0) }],
    susun(p) { const k = [p.n, p.t, f(p)]; ganti(rantai, k, () => buat(p, true)); ganti(acuan, k, () => buat(p, false)); },
    batas: (p) => ({ min: [-8, -14, 0], max: [Math.max(130, p.n * L * (1 + p.t * K / L) + 6), y0 + b + 14, 44] }),
    garis(p, G) {
      const u = h + 0.4, N = p.n * L; for (const y of [0, y0]) { for (let i = 1; i < p.n; i++) lingkar(G, i * L, y + b / 2, r, u, 'u', 20); G.putus([0, y, u], [N, y, u], 'u', 5); G.putus([N, y, u], [N, y + b, u], 'u', 5); G.putus([N, y + b, u], [0, y + b, u], 'u', 5); }
    },
    ukuran: (p) => [[[0, 0, 0], [L, 0, 0], [0, -10, 0], `30 ${pt(p.t)}`, { dx: -6, dy: 14 }], [[0, y0 + b, 0], [p.n * L, y0 + b, 0], [0, 10, 0], `${p.n * L} ${pt(p.t)}`, { dx: 16, dy: -16 }]],
    label: (p) => [{ t: 'Berantai', p: [p.n * L, 0, h], dx: -4, dy: 34 }, { t: 'Baseline', p: [0, y0 + b / 2, h], dx: 4, dy: -20 }],
    nilai: (p) => [['Berantai, n·t', `${pt(p.n * p.t)} mm`], ['Baseline, t', `${pt(p.t)} mm`], ['Perbandingan', `${p.n} kali`]],
    jalan: { nama: 'Geser ±t', detik(p, dt) { p.w += dt * 1.4; } },
    ket: 'Garis kuning adalah letak nominal. Penyimpangan digambar 10 kali lebih besar agar terlihat. Pada dimensi berantai lubang makin jauh dari acuan makin meleset; pada baseline semua lubang meleset paling banyak t.',
  });
}

/* Tugas 3: pelat tiga lubang dengan dimensi dari sudut kiri-bawah. */
function baseline(host, opsi) {
  const h = 12, a = 230, b = 120, q = [[35, 35], [120, 95], [205, 95]], u = h + 0.3, badan = mesh(ekstrusi(persegi(0, 0, a, b, q.map(([x, y]) => [x, y, 9])), h, 0.5), baja());
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat tiga lubang dengan dimensi baseline', p: { a }, lantai: 0, simbolDiam: true, geseran: [],
    benda: [{ id: 'badan', nama: 'Pelat Tiga Lubang', mesh: [badan] }], batasTetap: true,
    batas: () => ({ min: [-50, -70, 0], max: [a + 6, b + 6, 50] }),
    garis(p, G) { G.putus([...q[0], u], [...q[2], u], 'p', 8); q.forEach(([x, y], i) => G.ruas([x, 0, u], [x, y - 9, u], 'a')); },
    ukuran: () => [...q.map(([x], i) => [[0, 0, 0], [x, 0, 0], [0, -18 - 20 * i, 0], `x${'₁₂₃'[i]}`, { dy: 0 }]), [[0, 0, 0], [0, q[0][1], 0], [-18, 0, 0], 'y₁', { dy: 0 }], [[0, 0, 0], [0, q[2][1], 0], [-38, 0, 0], 'y₃', { dy: 0 }]],
    label: () => [...q.map(([x, y], i) => ({ t: `L${i + 1}`, p: [x, y, h], dx: i ? 0 : 18, dy: i ? -20 : 14 })), { t: 'jarak L1–L3', p: [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2, h], dx: 4, dy: 18 }],
    ket: 'Semua ukuran berangkat dari sudut kiri-bawah pelat, sehingga kesalahan satu lubang tidak menular ke lubang lain. Huruf pada gambar sama dengan simbol di teks tugas. Tebal pelat hanya untuk tampilan.',
  });
}

/* Gambar 4, Persamaan (3), Tugas 2: sektor sebagai bagian dari cakram penuh. */
function sektor(host, opsi, simbol) {
  const h = 7, badan = mesh(null, baja()), penuh = mesh(null, kaca(0xdfe3ea, 0.2), false), A = (p) => p.r * p.r * p.th * RAD / 2;
  const bentuk = (p) => { const n = Math.max(6, Math.ceil(p.th / 3)); return poligon([[0, 0], ...Array.from({ length: n + 1 }, (_, i) => [p.r * Math.cos(p.th * RAD * i / n), p.r * Math.sin(p.th * RAD * i / n)])]); };
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat sektor lingkaran di atas cakram penuh', p: { r: simbol ? 44 : 40, th: simbol ? 55 : 60 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'r', label: 'Radius R', min: 20, max: 60, langkah: 1, teks: mm }, { n: 'th', label: 'Sudut θ', min: 15, max: 270, langkah: 1, teks: der }],
    benda: [{ id: 'badan', nama: 'Pelat Sektor', info: (p) => mm2(A(p)), mesh: [badan], pose: (p, pos) => pos.set(0, 0, 2.2) }, { id: 'penuh', nama: 'Cakram Penuh', info: (p) => `⌀${Math.round(2 * p.r)} mm`, mesh: [penuh] }],
    susun(p) { ganti(badan, [p.r, p.th], () => ekstrusi(bentuk(p), h, 0.3)); ganti(penuh, p.r, () => ekstrusi(cakram(p.r), 2)); },
    batas: (p) => { const q = Math.max(44, p.r + 6); return { min: [-q, -q, 0], max: [q, q, 26] }; },
    garis(p, G) { const z = h + 2.5, a = p.th * RAD / 2; G.panah([0, 0, z], [p.r * Math.cos(a), p.r * Math.sin(a), z], [-Math.sin(a), Math.cos(a), 0], 'u', 4); G.busur([0, 0, z], [1, 0, 0], [0, 1, 0], p.r * 0.38, 0, p.th * RAD, 'p'); },
    label: (p) => { const a = p.th * RAD / 2, z = h + 2.2; return [{ t: simbol ? 'R' : `R${Math.round(p.r)}`, k: 'u', p: [p.r * Math.cos(a), p.r * Math.sin(a), z], dx: 20 * Math.cos(a) + 8, dy: -12 }, { t: simbol ? 'θ' : der(p.th), p: [p.r * 0.38, 0, z], dx: 2, dy: 18 }]; },
    nilai: (p) => [['Luas ½·R²·θ', mm2(A(p))], ['Panjang Busur R·θ', `${des(p.r * p.th * RAD)} mm`], ['Bagian Cakram', `${des(p.th / 3.6, 1)} %`]],
    ket: simbol ? 'Busur tidak penuh didimensi dengan R dan sudutnya dengan θ. Huruf pada gambar sama dengan simbol di teks tugas. Tebal pelat hanya untuk tampilan.'
      : 'Busur tidak penuh diberi ukuran R, bukan ⌀. Gandakan R dan luasnya menjadi empat kali; gandakan θ dan luasnya menjadi dua kali. Tebal pelat hanya untuk tampilan.',
  });
}

/* Gambar 4, Persamaan (4), Tugas 4: alur obround dan pasak yang mengisinya. */
function slot(host, opsi, simbol) {
  const h = 8, tepi = 14, A = (p) => p.L * p.d + Math.PI * p.d * p.d / 4, bentuk = (p) => obround(p.L / 2, 0, p.L, p.d, T.Shape), pasak = mesh(null, simbol ? baja() : kuning({ mm: true })), badan = simbol ? null : mesh(null, baja()), S = simbol;
  const z = (p) => (S ? 0 : p.u);
  return peraga(host, opsi, {
    aria: S ? 'Peraga 3D benda obround hasil gabungan persegi panjang dan dua lingkaran' : 'Peraga 3D pelat beralur obround dan pasaknya', p: S ? { L: 68, d: 22, u: 0 } : { L: 60, d: 16, u: 26 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'L', label: 'Jarak L', min: 20, max: 80, langkah: 1, teks: mm }, { n: 'd', label: 'Lebar d', min: 8, max: 24, langkah: 1, teks: mm }, { n: 'u', label: 'Angkat Pasak', min: 0, max: 40, langkah: 1, teks: mm }],
    benda: [{ id: 'pasak', nama: S ? 'Slot (Obround)' : 'Pasak Obround', info: (p) => mm2(A(p)), mesh: [pasak], dof: S ? [] : ['u'], pose: (p, pos) => pos.set(0, 0, z(p)) }, ...(S ? [] : [{ id: 'badan', nama: 'Pelat Beralur', info: () => 'alur tembus', mesh: [badan] }])],
    susun(p) {
      ganti(pasak, [p.L, p.d], () => ekstrusi(bentuk(p), h, 0.4));
      if (badan) ganti(badan, [p.L, p.d], () => { const r = p.d / 2, s = persegi(-r - tepi, -r - tepi, p.L + p.d + 2 * tepi, p.d + 2 * tepi); s.holes.push(obround(p.L / 2, 0, p.L, p.d)); return ekstrusi(s, h, 0.3); });
    },
    batas: (p) => { const r = p.d / 2, e = S ? 14 : tepi + 4; return { min: [Math.min(-r - e, -24), -r - e - (S ? 0 : 10), 0], max: [Math.max(p.L + r + e, 86), r + e, S ? 30 : 58] }; },
    garis(p, G) {
      const r = p.d / 2, u = z(p) + h + 0.3; if (S) { for (const x of [0, p.L]) { lingkar(G, x, 0, r - 0.4, u, 'a'); G.ruas([x, -r, u], [x, r, u], 'a'); } } else G.putus([-r - 4, 0, u], [p.L + r + 4, 0, u], 'p', 6);
      G.panah([p.L, 0, u], [p.L + r * 0.8, r * 0.6, u], [-0.6, 0.8, 0], 'u', 3);
    },
    ukuran: (p) => { const r = p.d / 2, u = z(p) + h; return [[[0, r, u], [p.L, r, u], [0, 7, 0], S ? 'L' : `L = ${Math.round(p.L)}`, { dy: -10 }], S ? [[-r, -r, 0], [p.L + r, -r, 0], [0, -9, 0], 'L + d', { dy: 13 }] : [[-r, -r - tepi, 0], [p.L + r, -r - tepi, 0], [0, -8, 0], `L + d = ${Math.round(p.L + p.d)}`, { dy: 13 }]]; },
    label: (p) => [{ t: S ? 'R = d/2' : `R${des(p.d / 2, 1)}`, k: 'u', p: [p.L + p.d * 0.4, p.d * 0.3, z(p) + h], dx: S ? 34 : 26, dy: 2 }, ...(S ? [{ t: '(0, 0)', p: [0, 0, h], dx: -24, dy: -20 }] : [])],
    nilai: (p) => [['Luas 2·r·L + π·r²', mm2(A(p))], ['Panjang Total', mm(p.L + p.d)], ['Radius Ujung', `${des(p.d / 2, 1)} mm`]],
    ket: S ? 'Garis abu-abu menandai persegi panjang dan dua lingkaran yang digabung dengan Union. Huruf pada gambar sama dengan simbol di teks tugas. Tebal pelat hanya untuk tampilan.'
      : 'Tarik pasak kuning ke atas atau turunkan sampai mengisi alur. L diukur antarpusat busur; panjang totalnya bertambah d. Tebal pelat hanya untuk tampilan.',
  });
}

export const pasang = pilihan({ poros, pelat, toleransi, baseline, sektor, slot });
