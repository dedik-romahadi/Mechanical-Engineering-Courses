/**
 * Peraga 3D Pemodelan CAD Modul 2: offset kontur, Trimex, PolarArray, OrthoArray, dan dimensi angular.
 * Ukuran mengikuti Gambar 2, 3, 4, 7 dan Persamaan (1)–(5) (mm). opsi.simbol = gambar acuan tugas (hanya huruf).
 */
import { RAD, PUTAR, koma, ribuan, ekstrusi, persegi, poligon, cakram, kuning, baja, kaca, mesh, ganti, kotakBulat, peraga, pilihan } from './benda.js';

const mm = (v) => `${Math.round(v)} mm`, mm2 = (v, d = 2) => `${ribuan(v, d)} mm²`, r1 = (v) => koma(v, 1).replace(',0', '');
/** Angka berdesimal tetap, tetapi tanpa desimal nol untuk nilai bulat. */
const des = (v, d = 3) => koma(v, d).replace(/,0+$/, '');
const merah = () => kaca(0xff4530, 0.5);
const tombol = (nama, label, isi) => `<div class="baris"><span class="grup" role="group" aria-label="${label}" data-${nama}>${isi.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`;
/** Deret tombol pilihan untuk satu keadaan bilangan bulat. */
const pilihTombol = (nama) => ({
  perbarui(p, $) { for (const b of $(`[data-${nama}]`)?.children || []) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === p[nama])); },
  siap(api) { api.$(`[data-${nama}]`)?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur({ [nama]: Number(t.dataset.i) }); }); },
});

/* Gambar 3, Persamaan (2), Tugas 1: pelat asal di atas pelat hasil offset. */
const SUDUT = ['Luar, Lancip', 'Luar, Membulat', 'Dalam'];
function offset(host, opsi, simbol) {
  const h = 8, k = 5, asal = mesh(null, baja()), baru = mesh(null, kuning({ mm: true }));
  const luas = (p) => [(p.a + 2 * p.t) * (p.b + 2 * p.t), p.a * p.b + 2 * p.t * (p.a + p.b) + Math.PI * p.t * p.t, (p.a - 2 * p.t) * (p.b - 2 * p.t)][p.jenis];
  const zA = (p) => (p.jenis === 2 ? 0 : k);
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat asal dan pelat hasil offset sejauh t', p: { a: simbol ? 120 : 100, b: 60, t: simbol ? 14 : 10, jenis: 0 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'a', label: 'Panjang a', min: 60, max: 140, langkah: 1, teks: mm }, { n: 'b', label: 'Lebar b', min: 45, max: 90, langkah: 1, teks: mm }, { n: 't', label: 'Jarak t', min: 2, max: 20, langkah: 1, teks: mm }, { n: 'jenis', min: 0, max: 2, langkah: 1 }],
    benda: [
      { id: 'asal', nama: 'Kontur Asal', info: (p) => `${Math.round(p.a)} × ${Math.round(p.b)} mm`, mesh: [asal], pose: (p, pos) => pos.set(0, 0, zA(p)) },
      { id: 'baru', nama: 'Kontur Hasil Offset', info: (p) => `${SUDUT[p.jenis]}, t = ${Math.round(p.t)} mm`, mesh: [baru], pose: (p, pos) => pos.set(0, 0, p.jenis === 2 ? h : 0) },
    ],
    susun(p) {
      const { a, b, t, jenis } = p;
      ganti(asal, [a, b], () => ekstrusi(persegi(0, 0, a, b), h, 0.4));
      ganti(baru, [a, b, t, jenis], () => ekstrusi(jenis === 2 ? persegi(t, t, a - 2 * t, b - 2 * t) : kotakBulat(-t, -t, a + 2 * t, b + 2 * t, jenis ? t : 0), k, 0.4));
    },
    batas: (p) => ({ min: [-p.t - 12, -p.t - 14, 0], max: [Math.max(124, p.a + p.t + 22), Math.max(78, p.b + p.t + 6), 56] }),
    ukuran(p) {
      const { a, b, t } = p, d = p.jenis === 2, e = d ? 0 : t, z = d ? h + k : k;
      return [[[0, -e, 0], [a, -e, 0], [0, -11, 0], simbol ? 'a' : `a = ${Math.round(a)}`, { dy: 13 }], [[a + e, 0, 0], [a + e, b, 0], [12, 0, 0], simbol ? 'b' : `b = ${Math.round(b)}`, { dx: simbol ? 14 : 28, dy: 6 }],
        d ? [[a - t, b, h], [a, b, h], [0, 9, 0], `t = ${Math.round(t)}`, { dx: 8, dy: -18 }] : [[-t, b + t, z], [0, b + t, z], [0, 9, 0], simbol ? 't' : `t = ${Math.round(t)}`, { dx: -6, dy: -18 }]];
    },
    label: (p) => (simbol ? [{ t: '(0, 0)', p: [0, 0, zA(p) + h], dx: 26, dy: 2 }] : []),
    nilai: (p) => [['Luas Asal', mm2(p.a * p.b, 0)], ['Luas Offset', mm2(luas(p), p.jenis === 1 ? 2 : 0)], ['Selisih', mm2(luas(p) - p.a * p.b, p.jenis === 1 ? 2 : 0).replace('-', '−')]],
    ...(simbol ? {} : { atas: tombol('jenis', 'Jenis offset', SUDUT), ...pilihTombol('jenis') }),
    ket: simbol ? 'Pelat kuning adalah kontur baru: setiap sisinya berjarak t dari pelat asal. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda. Tebal pelat hanya untuk tampilan.'
      : 'Jarak tegak lurus kedua kontur selalu t di setiap sisi, tetapi luasnya tidak bertambah sebanding dengan t. Bandingkan sudut lancip dan membulat pada t yang sama. Tebal pelat hanya untuk tampilan.',
  });
}

/* Gambar 2, Persamaan (1), Tugas 2: batang = garis; lingkaran = objek batas. */
const POTONG = ['Garis Penuh', 'Trim Kiri', 'Trim Kanan'];
function trim(host, opsi, simbol) {
  const X = 80, g = 8, f = 1.8, z = g + f, badan = mesh(null, baja()), sisa = mesh(null, kuning()), kiri = mesh(null, merah(), false), kanan = mesh(null, merah(), false);
  const s = (p) => Math.sqrt(p.r * p.r - p.h * p.h);
  const batang = (x0, x1) => { const q = ekstrusi(cakram(f), x1 - x0, 0.2, 24); q.rotateY(Math.PI / 2); q.translate(x0, 0, 0); return q; };
  const diam = (p, pos) => pos.set(0, p.h, z);
  return peraga(host, opsi, {
    aria: 'Peraga 3D garis yang dipotong Trimex pada perpotongannya dengan lingkaran', p: { r: simbol ? 42 : 35, h: simbol ? 16 : 12, tahap: 2 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'r', label: 'Radius r', min: 20, max: 60, langkah: 1, teks: mm }, { n: 'h', label: 'Jarak h', min: 0, max: 56, langkah: 1, teks: mm }, { n: 'tahap', min: 0, max: 2, langkah: 1 }],
    rem(p) { p.h = Math.min(p.h, p.r - 4); },
    benda: [
      { id: 'badan', nama: 'Lingkaran Batas', info: (p) => `r = ${Math.round(p.r)} mm`, mesh: [badan] },
      { id: 'sisa', nama: 'Garis', info: (p) => (p.tahap === 2 ? `tali busur ${des(2 * s(p))} mm` : 'belum selesai dipotong'), mesh: [sisa], pose: diam, dof: simbol ? [] : [null, 'h'] },
      { id: 'kiri', nama: 'Ujung Kiri yang Dibuang', mesh: [kiri], pose: diam, tampil: (p) => p.tahap > 0 }, { id: 'kanan', nama: 'Ujung Kanan yang Dibuang', mesh: [kanan], pose: diam, tampil: (p) => p.tahap > 1 },
    ],
    susun(p) {
      const c = s(p), k = [p.r, p.h, p.tahap];
      ganti(badan, [p.r], () => ekstrusi(cakram(p.r), g, 0.5, 80));
      ganti(sisa, k, () => batang(p.tahap > 0 ? -c : -X, p.tahap > 1 ? c : X)); ganti(kiri, k, () => batang(-X, -c - 0.3)); ganti(kanan, k, () => batang(c + 0.3, X));
    },
    batas: (p) => ({ min: [-X - 6, -Math.max(40, p.r) - 4, 0], max: [X + 6, Math.max(40, p.r) + 4, 24] }),
    garis(p, G) {
      const c = s(p), u = g + 0.2; G.panah([0, 0, u], [-p.r * 0.7071, -p.r * 0.7071, u], [0.7, -0.7, 0], 'u', 4);
      if (p.h > 0.5) G.putus([0, 0, u], [0, p.h, u], 'p', 5); for (const x of [-c, c]) G.ruas([x, p.h - 5, z], [x, p.h + 5, z], 'p');
    },
    label: (p) => [{ t: simbol ? 'r' : `r = ${Math.round(p.r)}`, k: 'u', p: [-p.r * 0.36, -p.r * 0.36, g], dx: 0, dy: 16 }, ...(p.h > 5 ? [{ t: simbol ? 'h' : `h = ${Math.round(p.h)}`, p: [0, p.h / 2, g], dx: simbol ? 14 : 30, dy: 4 }] : []),
      ...(p.tahap === 2 ? [{ t: simbol ? 'ruas tersisa' : `c = ${des(2 * s(p))}`, k: 'u', p: [0, p.h, z], dy: -20 }] : [])],
    nilai: (p) => [['Garis Semula', `${2 * X} mm`], ['c = 2√(r² − h²)', `${des(2 * s(p))} mm`], ['Ujung Dibuang', `2 × ${koma(X - s(p), 2)} mm`]],
    ...(simbol ? {} : { atas: tombol('tahap', 'Tahap Trimex', POTONG), ...pilihTombol('tahap') }),
    ket: simbol ? 'Bagian merah dibuang Trimex, bagian kuning tersisa. Ujungnya tepat pada perpotongan garis dengan lingkaran. Huruf pada gambar sama dengan simbol di teks tugas.'
      : 'Geser garis menjauhi pusat: ruas yang tersisa makin pendek walaupun lingkarannya tetap. Pada h = 0 panjangnya sama dengan diameter lingkaran.',
  });
}

/* Gambar 4, Gambar 7, Persamaan (3), Tugas 3: pola lubang flens. */
function polar(host, opsi, simbol) {
  const h = 12, pola = opsi.varian === 'pola', badan = mesh(null, baja()), induk = mesh(null, kuning({ mm: true })), R0 = pola ? 66.129 : 0;
  const jarak = (p) => 2 * p.R * Math.sin(Math.PI / p.n), pusat = (p, k) => [p.R * Math.cos(k * PUTAR / p.n), p.R * Math.sin(k * PUTAR / p.n)], luar = (p) => R0 || p.R + 20;
  return peraga(host, opsi, {
    aria: 'Peraga 3D flens dengan lubang baut hasil PolarArray', p: { n: 8, R: 50, d: pola ? 11.29 : simbol ? 13 : 10 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'n', label: 'Lubang n', min: 3, max: 16, langkah: 1, teks: (v) => `${Math.round(v)}` }, { n: 'R', label: 'Radius R', min: 40, max: 70, langkah: 1, teks: mm }, { n: 'd', label: 'Diameter ⌀d', min: 5, max: 22, langkah: 1, teks: mm }],
    rem(p) { p.n = Math.round(p.n); p.d = Math.min(p.d, Math.floor(jarak(p) - 3)); },
    benda: [{ id: 'badan', nama: 'Flens', info: (p) => `${p.n} lubang ⌀${r1(p.d)} pada PCD ${Math.round(2 * p.R)}`, mesh: [badan] }, { id: 'induk', nama: 'Circle Induk', info: (p) => `pusat (${Math.round(p.R)}, 0)`, mesh: [induk], tampil: () => !pola }],
    susun(p) {
      const k = [p.n, p.R, p.d], r = p.d / 2;
      ganti(badan, k, () => ekstrusi(cakram(luar(p), [...(pola || simbol ? [] : [[0, 0, p.R - 25]]), ...Array.from({ length: p.n }, (_, i) => [...pusat(p, i), r])]), h, 0.5, 72));
      ganti(induk, k, () => { const q = ekstrusi(cakram(r + 0.9, [[0, 0, r - 0.05]]), h + 0.9, 0.2, 48); q.translate(p.R, 0, 0); return q; });
    },
    batas: (p) => { const q = Math.max(72, luar(p)); return { min: [-q, -q, 0], max: [q, q, 26] }; },
    garis(p, G) {
      const u = h + 0.2, [x1, y1] = pusat(p, 1), m = 72; for (let i = 0; i < m; i++) { const c = (k) => [p.R * Math.cos(k * PUTAR / m), p.R * Math.sin(k * PUTAR / m), u]; G.ruas(c(i), c(i + 0.6), 'p'); }
      G.ruas([p.R, 0, u + 0.8], [x1, y1, u], 'u'); if (simbol) G.panah([0, 0, u], [p.R, 0, u + 0.8], [0, 1, 0], 'u', 4);
    },
    label(p) {
      const a = Math.PI / p.n, q = p.R * Math.cos(a), k = Math.min(1.24, (luar(p) - 2) / q), e = PUTAR * Math.round(p.n * 0.62) / p.n;
      return [{ t: simbol ? 'jarak tetangga' : `${des(jarak(p))}`, k: 'u', p: [q * Math.cos(a) * k, q * Math.sin(a) * k, h], dx: simbol ? 30 : 14, dy: simbol ? -14 : -4 },
        ...(simbol ? [{ t: 'R', k: 'u', p: [p.R / 2, 0, h], dy: 15 }, { t: '⌀d', p: [p.R, 0, h], dy: 24 }, { t: '(0, 0)', p: [0, 0, h], dx: -26 }] : [{ t: `${p.n} × ⌀${Math.round(p.d)}`, p: [p.R * Math.cos(e), p.R * Math.sin(e), h], dy: 22 }])];
    },
    nilai: (p) => [['Sudut 360°/n', `${koma(360 / p.n, 2).replace(',00', '')}°`], ['2R·sin(π/n)', `${des(jarak(p))} mm`], ['Sisa Dinding', `${koma(jarak(p) - p.d, 2)} mm`]],
    ket: simbol ? 'Lubang bertepi kuning adalah lingkaran induk di (R, 0); lubang lain adalah salinannya. Flens hanya membantu melihat letak lubang, tugas cukup sampai lingkaran hasil PolarArray. Jumlah lubang pada gambar hanya contoh.'
      : 'Lubang bertepi kuning adalah induk di (R, 0). Tambah n dan jarak antarlubang mengecil walaupun R tetap, sehingga dinding di antaranya menipis. Tebal flens hanya untuk tampilan.',
  });
}

/* Gambar 4, Persamaan (4), Tugas 4: deret lubang OrthoArray. */
function orto(host, opsi, simbol) {
  const h = 8, ny = opsi.baris || 1, badan = mesh(null, baja()), induk = mesh(null, kuning({ mm: true }));
  const e = (p) => p.a / (p.n + 1), lub = (p) => p.n * ny * Math.PI * p.d * p.d / 4;
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat dengan deret lubang hasil OrthoArray', p: { a: 160, b: ny > 1 ? 60 : simbol ? 61 : 90, d: ny > 1 ? 10.667 : simbol ? 14 : 10, n: 4 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'n', label: 'Lubang n', min: 1, max: 8, langkah: 1, teks: (v) => `${Math.round(v)}` }, { n: 'd', label: 'Diameter ⌀d', min: 4, max: 30, langkah: 1, teks: mm }, { n: 'a', label: 'Panjang a', min: 100, max: 200, langkah: 1, teks: mm }, { n: 'b', label: 'Lebar b', min: 45, max: 110, langkah: 1, teks: mm }],
    rem(p) { p.n = Math.round(p.n); p.d = Math.min(p.d, Math.floor(e(p) - 3)); },
    benda: [{ id: 'badan', nama: 'Pelat', info: (p) => `${Math.round(p.a)} × ${Math.round(p.b)} mm, ${p.n * ny} lubang`, mesh: [badan] }, { id: 'induk', nama: 'Circle Induk', info: (p) => `pusat (${r1(e(p))}; ${r1(p.b / (ny + 1))})`, mesh: [induk], tampil: () => ny === 1 }],
    susun(p) {
      const k = [p.a, p.b, p.d, p.n], r = p.d / 2, L = []; for (let j = 1; j <= ny; j++) for (let i = 1; i <= p.n; i++) L.push([e(p) * i, p.b * j / (ny + 1), r]);
      ganti(badan, k, () => ekstrusi(persegi(0, 0, p.a, p.b, L), h, 0.4));
      ganti(induk, k, () => { const q = ekstrusi(cakram(r + 0.9, [[0, 0, r - 0.05]]), h + 0.9, 0.2, 48); q.translate(e(p), p.b / 2, 0); return q; });
    },
    batas: (p) => ({ min: [-6, -16, 0], max: [Math.max(166, p.a + 18), Math.max(90, p.b + 14), 40] }),
    garis(p, G) { G.putus([0, p.b / 2, h + 0.2], [p.a, p.b / 2, h + 0.2], 'p', 5); },
    ukuran: (p) => [[[0, 0, 0], [p.a, 0, 0], [0, -11, 0], simbol ? 'a' : `a = ${Math.round(p.a)}`, { dy: 13 }], [[p.a, 0, 0], [p.a, p.b, 0], [11, 0, 0], simbol ? 'b' : `b = ${Math.round(p.b)}`, { dx: simbol ? 14 : 28, dy: 6 }],
      [[0, p.b, h], [e(p), p.b, h], [0, 9, 0], simbol ? 'a/(n+1)' : r1(e(p)), { dx: 0, dy: -18 }], ...(p.n > 1 ? [[[e(p), p.b, h], [2 * e(p), p.b, h], [0, 9, 0], simbol || p.n > 5 ? null : r1(e(p)), { dx: 0, dy: -18 }]] : [])].filter((x) => x[3] !== null),
    label: (p) => [{ t: simbol ? '⌀d' : `${p.n} × ⌀${Math.round(p.d)}`, k: 'u', p: [e(p), p.b / 2 - p.d / 2, h], dx: 0, dy: 16 }, ...(simbol ? [{ t: '(0, 0)', p: [0, 0, 0], dx: -30, dy: -4 }] : [])],
    nilai: (p) => [['Luas Pelat a·b', mm2(p.a * p.b, 0)], ['Luas Lubang', mm2(lub(p))], ['A Bersih', mm2(p.a * p.b - lub(p))]],
    ket: simbol ? 'Lubang bertepi kuning adalah lingkaran induk di (a/(n+1), b/2). Jumlah lubang pada gambar hanya contoh; huruf pada gambar sama dengan simbol di teks tugas.'
      : 'Interval a/(n+1) membuat jarak ke tepi pelat sama dengan jarak antarlubang. Tambah n: intervalnya menyesuaikan dan luas bersih turun sebesar satu lubang setiap kali.',
  });
}

/* Persamaan (5), Tugas 5: trapesium dengan dimensi linear dan angular. */
function sudut(host, opsi, simbol) {
  const h = 10, badan = mesh(null, baja()), th = (p) => Math.atan2(p.H, p.s);
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat trapesium dengan sudut antara alas dan sisi miring', p: { W: 140, H: 70, s: simbol ? 45 : 40 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'W', label: 'Alas W', min: 100, max: 170, langkah: 1, teks: mm }, { n: 'H', label: 'Tinggi H', min: 30, max: 100, langkah: 1, teks: mm }, { n: 's', label: 'Geseran s', min: 5, max: 80, langkah: 1, teks: mm }],
    benda: [{ id: 'badan', nama: 'Pelat Trapesium', info: (p) => `W = ${Math.round(p.W)}, H = ${Math.round(p.H)}, s = ${Math.round(p.s)} mm`, mesh: [badan] }],
    susun(p) { ganti(badan, [p.W, p.H, p.s], () => ekstrusi(poligon([[0, 0], [p.W, 0], [p.W - p.s, p.H], [0, p.H]]), h, 0.4)); },
    batas: (p) => ({ min: [-14, -14, 0], max: [Math.max(150, p.W + 8), Math.max(88, p.H + 14), 36] }),
    garis(p, G) {
      const u = h + 0.2, r = Math.min(26, p.H * 0.6); G.busur([p.W, 0, u], [-1, 0, 0], [0, 1, 0], r, 0, th(p), 'u');
      G.putus([p.W - p.s, 0, u], [p.W - p.s, p.H, u], 'p', 7); G.ruas([p.W, 0, u], [p.W - p.s, p.H, u], 'u');
    },
    ukuran: (p) => [[[0, 0, 0], [p.W, 0, 0], [0, -11, 0], simbol ? 'W' : `W = ${Math.round(p.W)}`, { dy: 13 }], [[0, 0, h], [0, p.H, h], [-11, 0, 0], simbol ? 'H' : `H = ${Math.round(p.H)}`, { dx: -20, dy: -8 }], [[p.W - p.s, p.H, h], [p.W, p.H, h], [0, 8, 0], simbol ? 's' : `s = ${Math.round(p.s)}`, { dx: 0, dy: -18 }]],
    label: (p) => { const r = Math.min(26, p.H * 0.6) + 15, a = th(p) / 2; return [{ t: simbol ? 'θ' : `${koma(th(p) / RAD, 3)}°`, k: 'u', p: [p.W - r * Math.cos(a), r * Math.sin(a), h], dx: simbol ? 0 : -14 }, ...(simbol ? [] : [{ t: koma(Math.hypot(p.s, p.H), 2), p: [p.W - p.s / 2, p.H / 2, h], dx: 28, dy: 6 }])]; },
    nilai: (p) => [['θ = arctan(H/s)', `${koma(th(p) / RAD, 3)}°`], ['Sisi Miring', `${koma(Math.hypot(p.s, p.H), 2)} mm`], ['Sisi Atas W − s', mm(p.W - p.s)]],
    ket: simbol ? 'Sudut θ diukur di pojok kanan bawah, antara alas dan sisi miring. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Ubah H atau s dan sudutnya ikut berubah; ubah W dan sudutnya tetap. Begitu pula dimensi Draft: nilainya dibaca dari titik geometri, bukan diketik. Tebal pelat hanya untuk tampilan.',
  });
}

export const pasang = pilihan({ offset, trim, polar, orto, sudut });
