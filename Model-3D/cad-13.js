/**
 * Peraga 3D Pemodelan CAD Modul 13: balok berkekakuan sama, pelat berlubang, braket dari billet, rakitan berbaut dan
 * berlem, rakitan dudukan (jejak CO₂), tabung, dan housing cangkang. Ukuran mengikuti Gambar 2–7 (mm).
 * opsi.simbol = gambar acuan tugas (hanya huruf).
 */
import {
  T, PUTAR, ABU, koma, ribuan, logam, perunggu, ekstrusi, persegi, poligon, putaran, kuning, baja, bajaPutar, kaca, mesh, ganti, gabung, revolusi, buangTutup, peraga, pilihan,
} from './benda.js';

const mm = (v) => `${Math.round(v)} mm`, mm3 = (v, d = 0) => `${ribuan(v, d)} mm³`, kg = (v, d = 3) => `${koma(v, d)} kg`, gram = (v, d = 0) => `${ribuan(v, d)} g`;
const RHO = { baja: 7.85e-3, al: 2.7e-3 };                                       // g/mm³
const alum = (o) => logam(0xb9bbbf, { mm: true, roughness: 0.46, ...o });
/** Profil bidang XZ diekstrusi searah +Y dari y0 sejauh d. */
const profilY = (bentuk, y0, d) => { const g = ekstrusi(bentuk, d); g.rotateX(Math.PI / 2); g.translate(0, y0 + d, 0); return g; };
const balokDi = (x, y, z, a, b, h, tumpul = 0) => { const g = ekstrusi(persegi(0, 0, a, b), h, tumpul); g.translate(x, y, z); return g; };
const tombol = (nama, data, isi) => `<div class="baris"><span class="grup" role="group" aria-label="${nama}" data-${data}>${isi.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`;
/** Kelompok tombol yang mengisi satu parameter bilangan bulat. */
const kelompok = (data, n) => ({
  perbarui(p, $) { for (const b of $(`[data-${data}]`)?.children || []) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === p[n])); },
  siap(api) { api.$(`[data-${data}]`)?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur({ [n]: Number(t.dataset.i) }); }); },
});

/* Gambar 2: lima balok dengan E·I sama. */
const MAT = [['Baja', 210000, 7.85e-3, 2, 'Baja S235'], ['Aluminium', 70000, 2.7e-3, 12, 'Aluminium 6061'], ['Titanium', 110000, 4.5e-3, 35, 'Titanium Ti-6Al-4V'], ['Magnesium', 45000, 1.8e-3, 20, 'Magnesium AZ31'], ['CFRP', 70000, 1.6e-3, 25, 'CFRP Searah']];
const RUPA = [() => baja(), () => alum(), () => logam(0x8b8378, { mm: true, roughness: 0.48 }), () => logam(0xb4b8b4, { mm: true, roughness: 0.6 }), () => new T.MeshPhysicalMaterial({ color: 0x1c1d20, metalness: 0, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 })];
function balok(host, opsi, simbol) {
  const L = 700, B = 60, JARAK = 118 / 1.5, tinggi = (p, i) => p.h * (MAT[0][1] / MAT[i][1]) ** (1 / 3), massa = (p, i) => MAT[i][2] * L * B * tinggi(p, i);
  const m = MAT.map((_, i) => mesh(null, RUPA[i]())), muka = mesh(null, kuning(), false), kel = kelompok('bahan', 'i');
  return peraga(host, opsi, {
    aria: 'Peraga 3D lima balok berbeda material dengan kekakuan lentur sama', p: { h: 28, i: 1 }, lantai: 0,
    geseran: [{ n: 'h', label: 'Tinggi Balok Baja h', min: 15, max: 40, langkah: 1, teks: mm }, { n: 'i', min: 0, max: 4, langkah: 1, tampil: () => false }],
    benda: [...MAT.map((d, i) => ({ id: `b${i}`, nama: d[4], info: (p) => `h = ${koma(tinggi(p, i), 1)} mm, ${gram(massa(p, i))}`, mesh: [m[i]], pose: (p, pos) => pos.set(i * JARAK, 0, 0) })),
      { id: 'muka', nama: 'Penampang yang Dibaca', mesh: [muka], pose: (p, pos) => pos.set(p.i * JARAK, 0, 0) }],
    susun(p) {
      MAT.forEach((_, i) => ganti(m[i], tinggi(p, i), () => balokDi(0, 0, 0, B, L, tinggi(p, i), 0.6)));
      ganti(muka, [p.h, p.i], () => balokDi(2, -0.6, 2, B - 4, 0.5, tinggi(p, p.i) - 4));
    },
    arah: { iso: [-0.62, -1, 0.62] }, batas: () => ({ min: [-20, -20, 0], max: [4 * JARAK + B + 10, L, 76] }), batasTetap: true,
    ukuran: (p) => { const x = p.i * JARAK, t = tinggi(p, p.i); return [[[x, 0, t], [x + B, 0, t], [0, 0, 14], `b = ${B}`, { dy: -14 }]]; },
    label: (p) => MAT.map((d, i) => ({ t: i === p.i ? `${d[0]} · h = ${koma(tinggi(p, i), 1)}` : d[0], k: i === p.i ? 'u' : '', p: i === p.i ? [i * JARAK + B / 2, 0, 0] : [i * JARAK + B / 2, 90 + i * 105, tinggi(p, i)], dy: i === p.i ? 26 : 0 })).sort((a, b) => (b.k === 'u') - (a.k === 'u')),
    nilai: (p) => { const M = massa(p, p.i); return [['Tinggi hᵢ', `${koma(tinggi(p, p.i), 1)} mm`], ['Massa', gram(M)], ['Terhadap Baja', `${koma(100 * M / massa(p, 0), 1)} %`], ['Jejak f·m', `${koma(MAT[p.i][3] * M / 1000, 2)} kg CO₂`]]; },
    atas: tombol('Material', 'bahan', MAT.map((d) => d[0])), ...kel,
    ket: 'Kelima balok sama panjang, sama lebar, dan sama kaku (E·I tetap). Pilih material lalu bandingkan tinggi, massa, dan jejaknya: balok teringan belum tentu berjejak terkecil.',
  });
}

/* Tugas 1 dan Persamaan 1: pelat aluminium berlubang. */
function pelat(host, opsi, simbol) {
  const [A, B, t0, d0] = simbol ? [150, 95, 18, 36] : [90, 50, 6, 20], badan = mesh(null, alum()), V = (p) => A * B * p.t - Math.PI * p.d ** 2 * p.t / 4;
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat aluminium dengan lubang tembus di tengah', p: { t: t0, d: d0 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 't', label: 'Tebal t', min: 2, max: 20, langkah: 1, teks: mm }, { n: 'd', label: 'Lubang ⌀d', min: 0, max: simbol ? 60 : 40, langkah: 1, teks: (v) => (v ? mm(v) : 'tanpa') }],
    benda: [{ id: 'badan', nama: 'Pelat Aluminium', info: (p) => `${A} × ${B} × ${Math.round(p.t)} mm`, mesh: [badan] }],
    susun(p) { ganti(badan, [p.t, p.d], () => ekstrusi(persegi(0, 0, A, B, p.d ? [[A / 2, B / 2, p.d / 2]] : []), p.t, 0.4)); },
    batas: () => ({ min: [-6, -18, 0], max: [A + 20, B, t0 + 14] }), batasTetap: true,
    ukuran: (p) => [[[0, 0, 0], [A, 0, 0], [0, -13, 0], simbol ? 'a' : `${A}`, { dy: 12 }], [[A, 0, 0], [A, B, 0], [13, 0, 0], simbol ? 'b' : `${B}`, { dx: 14, dy: 6 }], [[A, B, 0], [A, B, p.t], [9, 0, 0], simbol ? 't' : `${Math.round(p.t)}`, { dx: 14 }]],
    label: (p) => (p.d ? [{ t: simbol ? '⌀d' : `⌀${Math.round(p.d)}`, k: 'u', p: [A / 2, B / 2, p.t], dy: -24 }] : []),
    nilai: (p) => [['V = a·b·t − πd²t/4', mm3(V(p), 2)], ['Massa Aluminium', gram(RHO.al * V(p), 2)]],
    ket: simbol ? 'Pelat aluminium dengan lubang tembus tepat di pusat. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.' : 'Massa selalu mengikuti volume akhir sesudah lubang dibuat, bukan volume pelat utuh.',
  });
}

/* Gambar 3 dan Tugas 3: braket L dipesin dari billet. */
function billet(host, opsi, simbol) {
  const A = 120, B = 60, C = 80, RP = 8, badan = mesh(null, baja()), sisa = mesh(null, kaca(0xff5a4d, 0.42), false);
  const alat = [mesh(null, kuning()), mesh(null, bajaPutar())];
  alat[0].geometry = (() => { const s = [], n = 48; for (let i = 0; i < n; i++) { const u = i / n * PUTAR, r = RP - 1.7 * Math.max(0, Math.cos(4 * u)) ** 3; s.push([r * Math.cos(u), r * Math.sin(u)]); } return ekstrusi(poligon(s), 22); })();
  alat[1].geometry = (() => { const g = putaran([[0, 0], [6, 0], [6, 20], [0, 20]]); g.translate(0, 0, 22); return g; })();
  const Vp = (p) => B * (A * p.t + (C - p.t) * p.t), Vb = A * B * C, atas = (p) => p.t + (C - p.t) * (1 - p.p / 100);
  const gigi = (v) => { const q = v % 2; return q < 1 ? q : 2 - q; };
  return peraga(host, opsi, {
    aria: 'Peraga 3D braket L yang dipesin dari billet pejal', p: { t: 25, p: simbol ? 0 : 45 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 't', label: 'Tebal Kaki t', min: 8, max: 40, langkah: 1, teks: mm }, { n: 'p', label: 'Pemesinan', min: 0, max: 100, langkah: 1, teks: (v) => (v >= 99.5 ? 'selesai' : `${Math.round(v)} %`) }],
    benda: [{ id: 'badan', nama: 'Braket L', info: (p) => `${mm3(Vp(p))} dari billet ${mm3(Vb)}`, mesh: [badan] },
      { id: 'sisa', nama: 'Bahan yang Menjadi Serpihan', info: (p) => `${mm3(Vb - Vp(p))} seluruhnya`, mesh: [sisa], tampil: (p) => p.p < 99.5 },
      { id: 'alat', nama: 'Pisau Frais', info: 'memakan billet lapis demi lapis', mesh: alat, tampil: (p) => !simbol && p.p > 0.5 && p.p < 99.5, pose: (p, pos) => pos.set(p.t + RP + 0.3 + (A - p.t - 2 * RP - 0.3) * gigi(p.p / 10), B / 2, atas(p) + 0.2) }],
    susun(p) {
      ganti(badan, p.t, () => profilY(poligon([[0, 0], [A, 0], [A, p.t], [p.t, p.t], [p.t, C], [0, C]]), 0, B));
      ganti(sisa, [p.t, p.p], () => balokDi(p.t + 0.15, 0.15, p.t + 0.15, A - p.t - 0.3, B - 0.3, Math.max(0.05, atas(p) - p.t - 0.15)));
    },
    arah: { iso: [0.75, -1, 0.62] }, batas: () => ({ min: [-14, -16, 0], max: [A + 14, B, simbol ? C + 6 : C + 46] }), batasTetap: true,
    ukuran: (p) => [[[0, 0, 0], [A, 0, 0], [0, -13, 0], simbol ? 'a' : `${A}`, { dy: 12 }], [[0, 0, 0], [0, 0, C], [-11, 0, 0], simbol ? 'c' : `${C}`, { dx: -14 }], [[A, 0, 0], [A, B, 0], [12, 0, 0], simbol ? 'b' : `${B}`, { dx: 14, dy: 6 }], [[A, 0, 0], [A, 0, p.t], [6, -6, 0], simbol ? 't' : `t = ${Math.round(p.t)}`, { dx: simbol ? 12 : 30 }], ...(simbol ? [[[0, 0, C], [p.t, 0, C], [0, 0, 7], 't', { dy: -13 }]] : [])],
    nilai: (p) => { const U = 100 * Vp(p) / Vb; return [['V<sub>part</sub>', mm3(Vp(p))], ['V<sub>billet</sub>', mm3(Vb)], ['U', `${koma(U, 3)} %`], ['Serpihan', `${koma(100 - U, 3)} %`, 'm']]; },
    jalan: simbol ? undefined : { nama: 'Pesin Billet', detik(p, dt) { p.p += dt * 14; if (p.p >= 100) p.p = 0; } },
    ket: simbol ? 'Bahan merah dibuang saat braket L dipesin dari billet. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Tekan Pesin Billet: bahan merah terbuang lapis demi lapis. Tipiskan kaki t dan lihat massa produk turun, tetapi pemanfaatan material U ikut turun karena serpihan bertambah.',
  });
}

/* Gambar 4: rakitan berbaut (dapat dibongkar) dan rakitan berlem. */
const segi6 = (af, r = 0) => { const s = poligon(Array.from({ length: 6 }, (_, i) => [af / Math.sqrt(3) * Math.cos(i * Math.PI / 3), af / Math.sqrt(3) * Math.sin(i * Math.PI / 3)]), r ? [[0, 0, r]] : []); return s; };
function rakit(host, opsi, simbol) {
  const A = 120, B = 60, TB = 12, X = [24, 96], Y = B / 2, R = 4.5, varian = opsi.varian === 'lem' ? 1 : 0, kel = kelompok('cara', 'cara');
  const z = { mur: 3, ring1: 9.5, bawah: 11.1, atas: 23.1, ring2: 35.1, kepala: 36.7 };
  const pelatB = () => ekstrusi(persegi(0, 0, A, B, X.map((x) => [x, Y, R])), TB, 0.5), diX = (buat) => gabung(X.map((x) => { const g = buat(); g.translate(x, Y, 0); return g; }));
  const ring = () => revolusi([[R, 0], [8, 0], [8, 1.6], [R, 1.6]]);
  const ulir = [[0, 0]]; for (let q = 0; q < 14; q++) ulir.push([3.35, q * 1.4], [3.95, q * 1.4 + 0.7]); ulir.push([3.35, 19.6], [3.95, 20.2], [3.95, 36.7], [0, 36.7]);
  const baut = () => { const k = ekstrusi(segi6(13), 5.3, 0.5); k.translate(0, 0, z.kepala); return gabung([putaran(ulir), k]); };
  const b0 = mesh(pelatB(), baja()), b1 = mesh(pelatB(), baja()), hitam = bajaPutar({ color: 0x6d7076 });
  const mur = mesh(diX(() => ekstrusi(segi6(13, 4.1), 6.5, 0.4)), hitam), r1 = mesh(diX(ring), bajaPutar()), r2 = mesh(diX(ring), bajaPutar()), bt = mesh(diX(baut), kuning());
  const RI = 7, TP = 20, plastik = mesh(profilY(poligon([[0, 0], [A, 0], [A, TP], [0, TP]], [[A / 2, TP / 2, RI]]), 0, B), new T.MeshStandardMaterial({ color: 0x3a3c42, metalness: 0, roughness: 0.62 }));
  const sisip = mesh((() => { const g = revolusi([[3, 0], [RI - 0.05, 0], [RI - 0.05, B + 0.6], [3, B + 0.6]]); g.rotateX(Math.PI / 2); g.translate(A / 2, B + 0.3, TP / 2); return g; })(), perunggu());
  const lem = [0, 1].map((i) => mesh(balokDi(0.4, 0.4, TP + i, A - 0.8, B - 0.8, 1), kuning({ roughness: 0.35 }))), polos = mesh(ekstrusi(persegi(0, 0, A, B), TB, 0.5), baja());
  const ba = (p) => p.cara === 0, le = (p) => p.cara === 1, naik = (f) => (p, pos) => pos.set(0, 0, f * p.e / 100);
  const mPelat = RHO.baja * TB * (A * B - 2 * Math.PI * R * R);
  return peraga(host, opsi, {
    aria: 'Peraga 3D rakitan pelat baja berbaut dibandingkan rakitan yang dilem', p: { cara: varian, e: opsi.e ?? 60 }, lantai: 0,
    geseran: [{ n: 'e', label: 'Bongkar', min: 0, max: 100, langkah: 1, teks: (v) => (v < 0.5 ? 'terpasang' : `${Math.round(v)} %`) }, { n: 'cara', min: 0, max: 1, langkah: 1, tampil: () => false }],
    skala: { e: 0.8 },
    benda: [
      { id: 'mur', nama: '2 × Mur M8', info: 'dapat dipakai lagi', mesh: [mur], tampil: ba, pose: (p, pos) => pos.set(0, 0, z.mur) },
      { id: 'ring1', nama: 'Ring Bawah', info: 'baja', mesh: [r1], tampil: ba, pose: (p, pos) => pos.set(0, 0, z.ring1) },
      { id: 'bawah', nama: 'Pelat Bawah', info: 'baja S235, utuh', mesh: [b0], tampil: ba, pose: (p, pos) => pos.set(0, 0, z.bawah + 0.14 * p.e) },
      { id: 'atas', nama: 'Pelat Atas', info: 'baja S235, utuh', mesh: [b1], tampil: ba, pose: (p, pos) => pos.set(0, 0, z.atas + 0.4 * p.e) },
      { id: 'ring2', nama: 'Ring Atas', info: 'baja', mesh: [r2], tampil: ba, pose: (p, pos) => pos.set(0, 0, z.ring2 + 0.5 * p.e) },
      { id: 'baut', nama: '2 × Baut M8', info: 'tarik untuk membongkar', mesh: [bt], tampil: ba, dof: ['e'], pose: naik(80) },
      { id: 'plastik', nama: 'Balok Plastik', info: 'bercampur insert dan sisa lem', mesh: [plastik], tampil: le },
      { id: 'sisip', nama: 'Insert Logam', info: 'tertanam, tidak dapat dilepas', mesh: [sisip], tampil: le },
      { id: 'lem0', nama: 'Sisa Lem', info: 'tertinggal di plastik', mesh: [lem[0]], tampil: le },
      { id: 'lem1', nama: 'Sisa Lem', info: 'terbawa pelat baja', mesh: [lem[1]], tampil: le, pose: naik(44) },
      { id: 'polos', nama: 'Pelat Baja', info: 'permukaannya tercemar lem', mesh: [polos], tampil: le, dof: ['e'], pose: (p, pos) => pos.set(0, 0, TP + 2 + 0.44 * p.e) },
    ],
    arah: { iso: [0.6, -1, 0.5] }, batas: (p) => ({ min: [p.cara ? -4 : -30, -4, 0], max: [A + (p.cara ? 4 : 30), B + 4, p.cara ? 98 : 150] }), batasTetap: true,
    label: (p) => (ba(p) ? [{ t: '2 × Baut M8', k: 'u', p: [X[1], Y, z.kepala + 5 + 0.8 * p.e], dy: -18 }, { t: 'Baja S235', p: [A, 0, z.atas + 6 + 0.4 * p.e], dx: 44 }, { t: 'Baja S235', p: [A, 0, z.bawah + 6 + 0.14 * p.e], dx: 44, dy: 6 }]
      : [{ t: 'Insert Logam', k: 'u', p: [A / 2, 0, TP / 2], dy: 40 }, { t: 'Baja', p: [A, 0, TP + 8 + 0.44 * p.e], dx: 34 }, { t: 'Lem', k: 'u', p: [A, 0, TP + 1], dx: 32, dy: -6 }, { t: 'Plastik', p: [A, 0, TP / 2], dx: 34, dy: 10 }]),
    nilai: (p) => (ba(p) ? [['Jenis Material', '1 (Baja)'], ['Sambungan', 'Lepas Kembali'], ['Baja per Pelat', gram(mPelat, 1)], ['Akhir Hayat', 'Langsung Dipilah']] : [['Jenis Material', '3 Tercampur', 'm'], ['Sambungan', 'Permanen', 'm'], ['Akhir Hayat', 'Pisah Manual', 'm']]),
    atas: tombol('Cara menyambung', 'cara', ['Berbaut (DfD)', 'Dilem']), ...kel,
    jalan: { nama: 'Bongkar', detik(p, dt) { p.e += dt * 40; if (p.e >= 100) p.e = 0; } },
    ket: (p) => (ba(p) ? 'Tarik baut atau geser Bongkar: kedua pelat terpisah utuh, berbahan sama, dan langsung masuk aliran daur ulang baja.' : 'Pelat yang ditarik paksa tetap membawa sisa lem, dan insert logam tetap tertanam di plastik. Tiga material tercampur menurunkan nilai daur ulangnya.'),
  });
}

/* Gambar 5 dan Tugas 5: pelat baja dan blok aluminium. */
function jejak(host, opsi, simbol) {
  const [A, B, t0, C, H0] = simbol ? [165, 110, 16, 62, 52] : [400, 250, 20, 100, 60], pl = mesh(null, baja()), bl = mesh(null, alum()), kel = kelompok('al', 'al');
  const mS = (p) => 1e-3 * RHO.baja * A * B * p.t, mA = (p) => 1e-3 * RHO.al * C * C * p.h, f = (p) => (p.al ? 1.2 : 12);
  return peraga(host, opsi, {
    aria: 'Peraga 3D rakitan pelat baja dan blok aluminium dengan jejak karbonnya', p: { t: t0, h: H0, al: 0 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 't', label: 'Tebal Pelat Baja', min: 8, max: 30, langkah: 1, teks: mm }, { n: 'h', label: 'Tinggi Blok Aluminium', min: 20, max: 100, langkah: 5, teks: mm }, { n: 'al', min: 0, max: 1, langkah: 1, tampil: () => false }],
    benda: [{ id: 'pelat', nama: 'Pelat Baja', info: (p) => `${A} × ${B} × ${Math.round(p.t)} mm, ${kg(mS(p))}`, mesh: [pl] },
      { id: 'blok', nama: 'Blok Aluminium', info: (p) => `${C} × ${C} × ${Math.round(p.h)} mm, ${kg(mA(p))}`, mesh: [bl], dof: ['h'], pose: (p, pos) => pos.set((A - C) / 2, (B - C) / 2, p.t + p.h - bl.userData.h) }],
    susun(p) { bl.userData.h = p.h; ganti(pl, p.t, () => ekstrusi(persegi(0, 0, A, B), p.t, simbol ? 0.4 : 0.9)); ganti(bl, p.h, () => ekstrusi(persegi(0, 0, C, C), p.h, simbol ? 0.4 : 0.8)); },
    batas: () => (simbol ? { min: [-6, -18, 0], max: [A + 22, B, t0 + H0 + 8] } : { min: [-10, -40, 0], max: [A + 44, B, 112] }), batasTetap: true,
    ukuran: (p) => { const k = simbol ? 1 : 2.2, x = (A + C) / 2, y = (B - C) / 2; return [[[0, 0, 0], [A, 0, 0], [0, -13 * k, 0], simbol ? 'a' : `${A}`, { dy: 12 }], [[A, 0, 0], [A, B, 0], [13 * k, 0, 0], simbol ? 'b' : `${B}`, { dx: 14, dy: 6 }], [[A, B, 0], [A, B, p.t], [8 * k, 0, 0], simbol ? 't' : `${Math.round(p.t)}`, { dx: 14 }], [[x, y, p.t], [x, y, p.t + p.h], [8 * k, 0, 0], simbol ? 'h<sub>c</sub>' : `${Math.round(p.h)}`, { dx: 16 }], [[x - C, y, p.t + p.h], [x, y, p.t + p.h], [0, 0, 7 * k], simbol ? 'c' : `${C}`, { dy: -13 }]]; },
    nilai: (p) => [['Massa Total', kg(mS(p) + mA(p))], ['CO₂ Baja (f = 2,0)', kg(2 * mS(p))], [`CO₂ Aluminium (f = ${koma(f(p), 1)})`, kg(f(p) * mA(p))], ['CO₂ Total', kg(2 * mS(p) + f(p) * mA(p))]],
    atas: simbol ? '' : tombol('Jenis aluminium', 'al', ['Aluminium Primer', 'Aluminium Daur Ulang']), ...(simbol ? {} : kel),
    ket: simbol ? 'Blok aluminium berada tepat di pusat muka atas pelat baja. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Blok aluminium jauh lebih ringan daripada pelat, tetapi jejak per kilogramnya enam kali baja. Ganti ke aluminium daur ulang atau tipiskan pelat menjadi 14 mm, lalu cocokkan dengan tabel iterasi Bagian 07.',
  });
}

/* Persamaan 6 dan Tugas 2: tabung aluminium. */
function tabung(host, opsi, simbol) {
  const D = simbol ? 62 : 60, L = simbol ? 120 : 400, badan = mesh(null, logam(ABU.terang, { roughness: 0.36 })), muka = mesh(null, kuning(), false);
  const V = (p, d = p.d) => Math.PI / 4 * (D * D - d * d) * L, rebah = (g) => { if (!simbol) { g.rotateY(Math.PI / 2); g.translate(0, 0, D / 2); } return g; };
  const cincin = (p, z0, z1) => (p.d ? [[p.d / 2, z0], [D / 2, z0], [D / 2, z1], [p.d / 2, z1]] : [[0, z0], [D / 2, z0], [D / 2, z1], [0, z1]]);
  return peraga(host, opsi, {
    aria: 'Peraga 3D tabung aluminium berongga', p: { d: simbol ? 44 : 45 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'd', label: 'Diameter Dalam ⌀d', min: 0, max: 56, langkah: 1, teks: (v) => (v ? mm(v) : 'pejal') }],
    benda: [{ id: 'badan', nama: 'Tabung Aluminium', info: (p) => `⌀${D}/⌀${Math.round(p.d)} × ${L} mm`, mesh: [badan] }, { id: 'muka', nama: 'Sketch Profil Cincin', info: 'dua lingkaran sepusat', mesh: [muka] }],
    susun(p) { ganti(badan, p.d, () => rebah(revolusi(cincin(p, 0, L), PUTAR, 96))); ganti(muka, p.d, () => rebah(revolusi(cincin(p, simbol ? L : -0.5, simbol ? L + 0.4 : 0), PUTAR, 96))); },
    arah: { iso: simbol ? [0.5, -1, 0.72] : [-1, -0.95, 0.55] }, batas: () => (simbol ? { min: [-46, -34, 0], max: [40, 34, L + 30] } : { min: [-20, -58, 0], max: [L, 34, 130] }), batasTetap: true,
    ukuran: (p) => (simbol ? [[[-D / 2, 0, 0], [-D / 2, 0, L], [-10, 0, 0], 'L', { dx: -12 }], [[-D / 2, 0, L], [D / 2, 0, L], [0, 0, 26], '⌀D', { dy: -13 }]] : [[[0, -D / 2, 0], [L, -D / 2, 0], [0, -18, 0], `L = ${L}`, { dy: 14 }], [[0, -D / 2, D / 2], [0, D / 2, D / 2], [0, 0, D / 2 + 9], `⌀D = ${D}`, { dy: -14 }]]),
    label: (p) => (p.d ? [{ t: simbol ? '⌀d' : `⌀d = ${Math.round(p.d)}`, k: 'u', p: simbol ? [0, 0, L] : [-1, 0, D / 2] }] : []),
    nilai: (p) => { const m = RHO.al * V(p) / 1000; return [['V', mm3(V(p), 2)], ['Massa', kg(m, 4)], ['Energi (200 MJ/kg)', `${koma(200 * m, 3)} MJ`], ['Massa terhadap Pejal', `${koma(100 * (1 - (p.d / D) ** 2), 1)} %`], ['I terhadap Pejal', `${koma(100 * (1 - (p.d / D) ** 4), 1)} %`]]; },
    ket: simbol ? 'Profil cincin kuning terdiri atas dua lingkaran sepusat dalam satu sketsa. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Perbesar ⌀d perlahan: massa dan energi turun jauh lebih cepat daripada momen inersia I, karena bahan yang dibuang berada di dekat sumbu netral.',
  });
}

/* Gambar 6–7 dan Tugas 4: housing cangkang. */
const HA = 160, HB = 120;
const vCangkang = (h, t) => HA * HB * h - (HA - 2 * t) * (HB - 2 * t) * (h - t);
/** Housing terbuka di atas; `belah` = hanya paruh belakang (y ≥ b/2). */
function geoHousing(h, t, belah) {
  const y0 = belah ? HB / 2 : 0, dinding = belah ? poligon([[0, y0], [t, y0], [t, HB - t], [HA - t, HB - t], [HA - t, y0], [HA, y0], [HA, HB], [0, HB]]) : persegi(0, 0, HA, HB);
  if (!belah) { const l = new T.Path(); [[t, t], [t, HB - t], [HA - t, HB - t], [HA - t, t]].forEach(([x, y], i) => (i ? l.lineTo(x, y) : l.moveTo(x, y))); l.closePath(); dinding.holes.push(l); }
  const w = ekstrusi(dinding, h - t); w.translate(0, 0, t);
  const alas = gabung([ekstrusi(persegi(0, y0, HA, HB - y0), t)]);
  return gabung([buangTutup(w, 2, t), alas]);
}
const profilU = (h, t) => poligon([[0, 0], [HA, 0], [HA, h], [HA - t, h], [HA - t, t], [t, t], [t, h], [0, h]]);
function cangkang(host, opsi, simbol) {
  const H = 80, badan = mesh(null, baja()), potong = mesh(null, kuning(), false), kel = kelompok('bentuk', 'bentuk'), pejal = HA * HB * H;
  const V = (p) => (p.bentuk ? vCangkang(H, p.t) : pejal);
  return peraga(host, opsi, {
    aria: 'Peraga 3D housing baja pejal yang dijadikan cangkang dengan Thickness', p: { bentuk: opsi.bentuk ?? (simbol ? 2 : 1), t: simbol ? 12 : 5 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 't', label: 'Tebal Dinding t', min: 2, max: 20, langkah: 0.5, teks: (v) => `${koma(v, 1).replace(',0', '')} mm`, tampil: (p) => p.bentuk > 0 }, { n: 'bentuk', min: 0, max: 2, langkah: 1, tampil: () => false }],
    benda: [{ id: 'badan', nama: 'Body', info: (p) => (p.bentuk ? `Thickness ${koma(p.t, 1).replace(',0', '')} mm, muka atas dibuang` : 'balok pejal hasil Pad'), mesh: [badan] }, { id: 'potong', nama: 'Bidang Potong', info: 'sejajar bidang XZ', mesh: [potong], tampil: (p) => p.bentuk === 2 }],
    susun(p) {
      ganti(badan, p.bentuk ? [p.bentuk, p.t] : 0, () => (p.bentuk ? geoHousing(H, p.t, p.bentuk === 2) : ekstrusi(persegi(0, 0, HA, HB), H, 0.5)));
      if (p.bentuk === 2) ganti(potong, p.t, () => profilY(profilU(H, p.t), HB / 2 - 0.4, 0.4));
    },
    arah: { iso: simbol ? [0.55, -1, 0.62] : [0.8, -1, 0.95] }, batas: () => ({ min: [-16, simbol ? HB / 2 - 14 : -18, 0], max: [HA + 18, HB, H + (simbol ? 12 : 44)] }), batasTetap: true,
    ukuran: (p) => { const y = p.bentuk === 2 ? HB / 2 - 0.5 : 0, t = koma(p.t, 1).replace(',0', ''); return [[[0, y, 0], [HA, y, 0], [0, -14, 0], simbol ? 'a' : `${HA}`, { dy: 12 }], [[HA, y, 0], [HA, HB, 0], [14, 0, 0], simbol ? 'b / 2' : (p.bentuk === 2 ? `${HB / 2}` : `${HB}`), { dx: 16, dy: 6 }], [[0, y, 0], [0, y, H], [-12, 0, 0], simbol ? 'h' : `${H}`, { dx: -14 }], ...(p.bentuk ? [[[HA - p.t, y, H], [HA, y, H], [0, 0, 8], simbol ? 't' : `t = ${t}`, { dy: -13 }]] : [])]; },
    label: (p) => (p.bentuk ? [{ t: 'Muka Atas Dibuang', p: [HA / 2, HB, H], dy: -16 }] : []),
    nilai: (p) => [['Volume', mm3(V(p), 0)], ['Massa Baja', gram(RHO.baja * V(p), p.bentuk ? 2 : 0)], ['Hemat Massa', `${koma(100 * (1 - V(p) / pejal), 1)} %`]],
    atas: simbol ? '' : tombol('Bentuk', 'bentuk', ['Pejal', 'Cangkang', 'Penampang Tengah']), ...(simbol ? {} : kel),
    ket: simbol ? 'Housing dibelah di tengah supaya tebal dinding dan tebal dasar terlihat; pada tugas bendanya utuh. Huruf pada gambar sama dengan simbol di teks tugas.'
      : 'Ganti Pejal menjadi Cangkang: ukuran luar tetap, tetapi sebagian besar bahan hilang. Pada Penampang Tengah terlihat dinding ada di dua sisi (a − 2t), sedangkan dasar hanya satu (h − t).',
  });
}

/* Gambar 7, langkah 5–6: housing baja dan aluminium dengan kekakuan dinding sama. */
function alternatif(host, opsi, simbol) {
  const J = 60, X1 = HA + J, st = mesh(null, baja()), al = mesh(null, alum()), tAl = (p) => p.t * 3 ** (1 / 3);
  const mS = (p) => 1e-3 * RHO.baja * vCangkang(p.h, p.t), mA = (p) => 1e-3 * RHO.al * vCangkang(p.h, tAl(p));
  return peraga(host, opsi, {
    aria: 'Peraga 3D housing baja dan housing aluminium dengan kekakuan dinding sama', p: { t: 5, h: 80 }, lantai: 0,
    geseran: [{ n: 't', label: 'Tebal Dinding Baja', min: 3, max: 8, langkah: 1, teks: mm }, { n: 'h', label: 'Pad h', min: 60, max: 100, langkah: 5, teks: mm }],
    benda: [{ id: 'baja', nama: 'Housing Baja', info: (p) => `t = ${Math.round(p.t)} mm, ${kg(mS(p), 2)}`, mesh: [st] }, { id: 'al', nama: 'Housing Aluminium', info: (p) => `t = ${koma(tAl(p), 2)} mm, ${kg(mA(p), 2)}`, mesh: [al], pose: (p, pos) => pos.set(X1, 0, 0) }],
    susun(p) { ganti(st, [p.t, p.h], () => geoHousing(p.h, p.t)); ganti(al, [p.t, p.h], () => geoHousing(p.h, tAl(p))); },
    arah: { iso: [0.3, -1, 0.8] }, batas: () => ({ min: [-30, -34, 0], max: [X1 + HA + 14, HB, 150] }), batasTetap: true,
    ukuran: (p) => [[[HA - p.t, 0, p.h], [HA, 0, p.h], [0, 0, 9], `t = ${Math.round(p.t)}`, { dy: -13 }], [[X1 + HA - tAl(p), 0, p.h], [X1 + HA, 0, p.h], [0, 0, 9], `t = ${koma(tAl(p), 2)}`, { dy: -13 }], [[0, 0, 0], [0, 0, p.h], [-10, 0, 0], `${Math.round(p.h)}`, { dx: -14 }]],
    label: () => [{ t: 'Baja', p: [HA / 2, 0, 0], dy: 16 }, { t: 'Aluminium Primer', p: [X1 + HA / 2, 0, 0], dy: 16 }],
    nilai: (p) => [['V_body', mm3(vCangkang(p.h, p.t))], ['Baja', `${kg(mS(p), 2)} · ${koma(2 * mS(p), 2)} kg CO₂`], ['Aluminium', `${kg(mA(p), 2)} · ${koma(12 * mA(p), 2)} kg CO₂`], ['Jejak Aluminium', `${koma(12 * mA(p) / (2 * mS(p)), 2)} × Baja`]],
    ket: 'Dinding aluminium dibuat lebih tebal supaya sama kaku (Persamaan 2). Massanya turun sekitar separuh, tetapi jejaknya hampir tiga kali housing baja. Ubah Pad h menjadi 90 mm untuk mencocokkan langkah 5.',
  });
}

export const pasang = pilihan({ balok, pelat, billet, rakit, jejak, tabung, cangkang, alternatif });
