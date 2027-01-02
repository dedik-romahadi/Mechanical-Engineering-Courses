/**
 * Peraga 3D Pemodelan CAD Modul 1: bidang kerja Draft, poligon beraturan, busur, titik berat profil L, dan pelat dua lubang.
 * Ukuran mengikuti Gambar 4, 5, 7 dan Persamaan (2)–(5) (mm). opsi.simbol = gambar acuan tugas (hanya huruf).
 */
import { T, RAD, PUTAR, koma, ribuan, ekstrusi, persegi, poligon, bola, kuning, baja, bajaPutar, kaca, mesh, ganti, siku, gabung, peraga, pilihan } from './benda.js';

const mm = (v) => `${Math.round(v)} mm`, mm2 = (v, d = 2) => `${ribuan(v, d)} mm²`, titik = (a) => `(${a.map((v) => Math.round(v)).join(', ')})`;
const cakramDi = (x, y, r) => { const s = new T.Shape(); s.absarc(x, y, r, 0, PUTAR, false); return s; };
const tombol = (nama, label, isi) => `<div class="baris"><span class="grup" role="group" aria-label="${label}" data-${nama}>${isi.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`;
/** Deret tombol pilihan untuk satu keadaan bilangan bulat. */
const pilihTombol = (nama) => ({
  perbarui(p, $) { for (const b of $(`[data-${nama}]`)?.children || []) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === p[nama])); },
  siap(api) { api.$(`[data-${nama}]`)?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur({ [nama]: Number(t.dataset.i) }); }); },
});

/* Gambar 4: satu pelat yang sama pada tiga bidang kerja. */
const BIDANG = ['Top (XY)', 'Front (XZ)', 'Side (YZ)'];
function bidang(host, opsi) {
  const L = 90, A = 60, B = 36, t = 4;
  const Q = [new T.Quaternion(), new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2), new T.Quaternion(0.5, 0.5, 0.5, 0.5)];
  const global = (i, u, v, w = 0) => [[u, v, w], [u, w, v], [w, u, v]][i];
  const lembar = (m) => { const g = ekstrusi(persegi(0, 0, L, L), 0.2); g.translate(0, 0, -0.5); return mesh(g, m, false); };
  const taruh = (i, pos, q, w = 0) => { pos.set(...global(i, 0, 0, w)); q.copy(Q[i]); };
  return peraga(host, opsi, {
    aria: 'Peraga 3D tiga bidang kerja Draft dengan satu pelat yang sama', p: { bidang: 0, u: 12, v: 12 }, lantai: -0.8,
    geseran: [{ n: 'u', label: 'Koordinat u', min: 0, max: L - A, langkah: 1, teks: mm }, { n: 'v', label: 'Koordinat v', min: 0, max: L - B, langkah: 1, teks: mm }, { n: 'bidang', min: 0, max: 2, langkah: 1 }],
    benda: [
      { id: 'pelat', nama: 'Rectangle', info: (p) => `${A} × ${B} mm pada bidang ${BIDANG[p.bidang]}; tarik untuk menggeser`, mesh: [mesh(ekstrusi(persegi(0, 0, A, B), t, 0.4), baja())], dof: ['u', 'v'], pose: (p, pos, q) => { q.copy(Q[p.bidang]); pos.set(...global(p.bidang, p.u, p.v, p.bidang === 1 ? t : 0)); } },
      { id: 'aktif', nama: 'Bidang Kerja Aktif', info: (p) => BIDANG[p.bidang], mesh: [lembar(kaca(0xffc400, 0.3))], pose: (p, pos, q) => taruh(p.bidang, pos, q) },
      ...BIDANG.map((nama, i) => ({ id: `diam${i}`, nama, mesh: [lembar(kaca(0xdfe3ea, 0.13))], pose: (p, pos, q) => taruh(i, pos, q), tampil: (p) => p.bidang !== i })),
    ],
    arah: { iso: [1, 1, 0.8] }, batas: () => ({ min: [-2, -2, -1], max: [112, 112, 124] }), batasTetap: true,
    garis(p, G) {
      G.panah([0, 0, 0], [110, 0, 0], [0, 1, 0], 'u'); G.panah([0, 0, 0], [0, 110, 0], [1, 0, 0], 'p'); G.panah([0, 0, 0], [0, 0, 104], [0.7, -0.7, 0], 'a');
      const q = (u, v) => global(p.bidang, u, v, t + 0.2), { u, v } = p;
      if (v > 0.5) G.putus(q(u, 0), q(u, v), 'u', 5); if (u > 0.5) G.putus(q(0, v), q(u, v), 'u', 5);
    },
    label: (p) => [{ t: 'X', p: [110, 0, 0], dx: -12, dy: 4 }, { t: 'Y', p: [0, 110, 0], dx: 12, dy: 4 }, { t: 'Z', p: [0, 0, 104], dy: -13 }, { t: `(u, v) = ${titik([p.u, p.v])}`, k: 'u', p: global(p.bidang, p.u, p.v, t), dy: p.bidang ? 16 : -16 }, ...BIDANG.map((n, i) => ({ t: n, p: global(i, L * 0.8, L * 0.93) }))],
    nilai: (p) => [['Diketik (u, v)', titik([p.u, p.v])], ['Global (x, y, z)', titik(global(p.bidang, p.u, p.v))], ['Area', mm2(A * B, 0)]],
    atas: tombol('bidang', 'Bidang kerja', BIDANG), ...pilihTombol('bidang'),
    ket: 'Ganti bidang kerja tanpa mengubah u dan v: angka yang diketik tetap sama, tetapi koordinat globalnya pindah ke pasangan sumbu lain. Luas pelat tidak berubah di bidang mana pun. Tebal pelat hanya untuk tampilan.',
  });
}

/* Persamaan (2) dan Tugas 3: poligon beraturan dari n segitiga kongruen. */
function segi(host, opsi, simbol) {
  const t = 10, a0 = simbol ? Math.PI / 2 : 0, S = (p) => 0.5 * p.R * p.R * Math.sin(PUTAR / p.n);
  const sudut = (p, k) => [p.R * Math.cos(a0 + k * PUTAR / p.n), p.R * Math.sin(a0 + k * PUTAR / p.n)];
  const badan = mesh(null, baja()), satu = mesh(null, kuning({ mm: true }));
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat poligon beraturan yang tersusun dari segitiga kongruen', p: { n: simbol ? 7 : 6, R: 40 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'n', label: 'Jumlah Sisi n', min: 3, max: 16, langkah: 1, teks: (v) => `${Math.round(v)} sisi` }, { n: 'R', label: 'Radius R', min: 20, max: 60, langkah: 1, teks: mm }],
    rem(p) { p.n = Math.round(p.n); },
    benda: [{ id: 'badan', nama: 'Polygon', info: (p) => `${p.n} sisi, R = ${Math.round(p.R)} mm`, mesh: [badan] }, { id: 'satu', nama: 'Satu Segitiga', info: (p) => mm2(S(p)), mesh: [satu], tampil: () => !simbol }],
    susun(p) {
      const q = Array.from({ length: p.n }, (_, k) => sudut(p, k));
      ganti(badan, [p.n, p.R], () => ekstrusi(poligon(simbol ? q : [[0, 0], ...q.slice(1), q[0]]), t, 0.4));
      if (!simbol) ganti(satu, [p.n, p.R], () => ekstrusi(poligon([[0, 0], q[0], q[1]]), t, 0.4));
    },
    batas: (p) => { const q = Math.max(46, p.R + 6); return { min: [-q, -q, 0], max: [q, q, 14] }; },
    garis(p, G) {
      const n = 60; for (let i = 0; i < n; i++) { const c = (k) => [p.R * Math.cos(k * PUTAR / n), p.R * Math.sin(k * PUTAR / n), t]; G.ruas(c(i), c(i + 0.6), 'a'); }
      G.panah([0, 0, t], [...sudut(p, 0), t], simbol ? [1, 0, 0] : [0, 1, 0], 'u', 4);
    },
    label: (p) => { const [x, y] = sudut(p, 0); return [{ t: simbol ? 'R' : `R = ${Math.round(p.R)}`, k: 'u', p: [x / 2, y / 2, t], dx: simbol ? 14 : 0, dy: simbol ? 0 : 16 }, { t: '(0, 0)', p: [0, 0, t], dx: -24, dy: simbol ? 14 : -10 }]; },
    nilai: (p) => [['Satu Segitiga', mm2(S(p))], ['A = n × Segitiga', mm2(p.n * S(p))], ['Terhadap πR²', `${koma(p.n * S(p) / (Math.PI * p.R * p.R) * 100, 1)}%`]],
    ket: simbol ? 'Setiap titik sudut poligon berada tepat pada lingkaran putus-putus beradius R (DrawMode Inscribed). Jumlah sisi pada gambar hanya contoh; pakai n dan R dari soal Anda. Tebal pelat hanya untuk tampilan.'
      : 'Persamaan (2) adalah n kali luas segitiga kuning, ½R² sin(2π/n). Tambah jumlah sisi dan lihat luas poligon mendekati luas lingkaran. Tebal pelat hanya untuk tampilan.',
  });
}

/* Persamaan (3) dan Tugas 2: batang ditekuk menjadi busur; batang lurus di depannya sama panjang. */
function busur(host, opsi, simbol) {
  const f = 3, badan = mesh(null, bajaPutar()), lurus = mesh(null, kuning());
  const s = (p) => p.r * p.s * RAD, yL = (p) => -(p.s > 200 ? p.r : 0) - 24;
  return peraga(host, opsi, {
    aria: 'Peraga 3D batang yang ditekuk menjadi busur lingkaran dan batang lurus yang sama panjang', p: { r: simbol ? 40 : 35, s: 120 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'r', label: 'Radius r', min: 20, max: 50, langkah: 1, teks: mm }, { n: 's', label: 'Sudut θ', min: 10, max: 330, langkah: 1, teks: (v) => `${Math.round(v)}°` }],
    benda: [{ id: 'badan', nama: 'Arc', info: (p) => `r = ${Math.round(p.r)} mm, 0° sampai ${Math.round(p.s)}°`, mesh: [badan] }, { id: 'lurus', nama: 'Batang Lurus', info: (p) => `${koma(s(p), 2)} mm`, mesh: [lurus], tampil: () => !simbol, pose: (p, pos) => pos.set(-p.r, yL(p), f) }],
    susun(p) {
      ganti(badan, [p.r, p.s], () => { const g = siku(p.r, f, p.s * RAD, 26, 28); g.rotateX(-Math.PI / 2); g.translate(0, 0, f); return g; });
      if (!simbol) ganti(lurus, [p.r, p.s], () => { const g = ekstrusi(cakramDi(0, 0, f), s(p), 0.3); g.rotateY(Math.PI / 2); return g; });
    },
    batas: (p) => (simbol ? { min: [-44, -10, 0], max: [52, 46, 8] } : { min: [-p.r - 6, yL(p) - 14, 0], max: [Math.max(p.r + 12, s(p) - p.r + 4), p.r + 6, 8] }),
    garis(p, G) {
      const a = p.s * RAD; G.ruas([0, 0, f], [p.r, 0, f], 'u'); G.putus([0, 0, f], [p.r * Math.cos(a), p.r * Math.sin(a), f], 'u', 9);
      G.busur([0, 0, f], [1, 0, 0], [0, 1, 0], p.r * 0.36, 0, a, 'p');
    },
    ukuran: (p) => (simbol ? [] : [[[-p.r, yL(p), 0], [s(p) - p.r, yL(p), 0], [0, -10, 0], `s = ${koma(s(p), 2)}`, { dy: 13 }]]),
    label: (p) => [{ t: simbol ? 'r' : `r = ${Math.round(p.r)}`, k: 'u', p: [p.r * 0.62, 0, f], dy: 15 }, { t: simbol ? 'θ' : `${Math.round(p.s)}°`, p: [p.r * 0.55 * Math.cos(p.s * RAD / 2), p.r * 0.55 * Math.sin(p.s * RAD / 2), f] }, { t: '(0, 0)', p: [0, 0, f], dx: -26, dy: 8 }],
    nilai: (p) => [['θ', `${koma(p.s * RAD, 4)} rad`], ['s = r·θ', `${koma(s(p), 2)} mm`], ['Bagian Keliling', `${koma(p.s / 3.6, 1)}%`]],
    jalan: simbol ? undefined : { nama: 'Tekuk Batang', detik(p, dt) { p.s += dt * 70; if (p.s > 330) p.s = 10; } },
    ket: simbol ? 'Busur diukur dari 0° (sumbu X) sampai θ berlawanan arah jarum jam. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Batang kuning adalah batang lengkung yang diluruskan: panjangnya selalu sama dengan s = r·θ. Lipat duakan θ atau r dan lihat panjangnya ikut dua kali.',
  });
}

/* Gambar 5 dan Tugas 5: titik berat profil L dari dua persegi panjang. */
function berat(host, opsi, simbol) {
  const h = 12, bawah = mesh(null, simbol ? baja() : kuning({ mm: true })), tegak = mesh(null, baja());
  const hit = (p) => { const a = p.W * p.t, b = (p.H - p.t) * p.t; return { a, b, x: (a * p.W / 2 + b * p.t / 2) / (a + b), y: (a * p.t / 2 + b * (p.H + p.t) / 2) / (a + b) }; };
  return peraga(host, opsi, {
    aria: 'Peraga 3D profil L dari dua persegi panjang dengan titik beratnya', p: { W: 100, H: 80, t: simbol ? 20 : 15 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'W', label: 'Lebar W', min: 40, max: 130, langkah: 1, teks: mm }, { n: 'H', label: 'Tinggi H', min: 40, max: 100, langkah: 1, teks: mm }, { n: 't', label: 'Tebal t', min: 5, max: 38, langkah: 1, teks: mm }],
    benda: [
      { id: 'bawah', nama: simbol ? 'Profil L' : 'Persegi Panjang A₁', info: (p) => `${Math.round(p.W)} × ${Math.round(p.t)} mm`, mesh: [bawah] },
      { id: 'tegak', nama: simbol ? 'Profil L' : 'Persegi Panjang A₂', info: (p) => `${Math.round(p.t)} × ${Math.round(p.H - p.t)} mm`, mesh: [tegak], tampil: () => !simbol },
      { id: 'g', nama: 'Titik Berat G', info: (p) => { const q = hit(p); return `(${koma(q.x, 2)}; ${koma(q.y, 2)})`; }, mesh: [mesh(bola(2.6), kuning())], pose: (p, pos) => { const q = hit(p); pos.set(q.x, q.y, h + 9); } },
    ],
    susun(p) {
      const k = [p.W, p.H, p.t], { W, H, t } = p;
      ganti(bawah, k, () => ekstrusi(simbol ? poligon([[0, 0], [W, 0], [W, t], [t, t], [t, H], [0, H]]) : persegi(0, 0, W, t), h, 0.4));
      if (!simbol) ganti(tegak, k, () => ekstrusi(persegi(0, t, t, H - t), h, 0.4));
    },
    batas: (p) => ({ min: [-14, -14, 0], max: [Math.max(116, p.W + 16), Math.max(84, p.H + 4), 44] }),
    garis(p, G) { const q = hit(p), z = h + 0.2; G.putus([q.x, q.y, h + 9], [q.x, q.y, 0], 'p', 6); if (!simbol) { G.putus([q.x, 0, z], [q.x, q.y, z], 'p', 8); G.putus([0, q.y, z], [q.x, q.y, z], 'p', 8); } },
    ukuran: (p) => [[[0, 0, 0], [p.W, 0, 0], [0, -11, 0], simbol ? 'W' : `W = ${Math.round(p.W)}`, { dy: 13 }], [[0, 0, h], [0, p.H, h], [-11, 0, 0], simbol ? 'H' : `H = ${Math.round(p.H)}`, { dx: -20, dy: -8 }], [[p.W, 0, 0], [p.W, p.t, 0], [9, 0, 0], simbol ? 't' : `t = ${Math.round(p.t)}`, { dx: 26, dy: 8 }]],
    label: (p) => { const q = hit(p); return [{ t: simbol ? 'G (x̄, ȳ)' : `G (${koma(q.x, 2)}; ${koma(q.y, 2)})`, k: 'u', p: [q.x, q.y, h + 9], dy: -20 }, ...(simbol ? [] : [{ t: `A₁ = ${ribuan(q.a)}`, p: [p.W * 0.7, p.t / 2, h] }, { t: `A₂ = ${ribuan(q.b)}`, p: [p.t, p.t + (p.H - p.t) * 0.85, h / 2], dx: 34, dy: 4 }])]; },
    nilai: (p) => { const q = hit(p); return [['x̄', `${koma(q.x, 3)} mm`], ['ȳ', `${koma(q.y, 3)} mm`], ['Letak G', q.x > p.t && q.y > p.t ? 'di luar bahan' : 'di dalam bahan']]; },
    ket: simbol ? 'Bola kuning melayang tepat di atas titik berat G. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda. Tebal pelat hanya untuk tampilan.'
      : 'Bola kuning melayang tepat di atas titik berat gabungan. Perbesar satu kaki dan G bergeser ke arahnya; pada kaki tipis, G jatuh di luar bahan. Tebal pelat hanya untuk tampilan.',
  });
}

/* Gambar 7, Persamaan (4), Tugas 1 dan 4: Rectangle, dua Circle, lalu Cut; lubang mengikuti a. */
const TAHAP = ['Rectangle', '+ Dua Circle', 'Cut'];
function pelat(host, opsi, simbol) {
  const polos = opsi.varian === 'polos', badan = mesh(null, baja()), isi = mesh(null, kuning({ mm: true }));
  const pusat = (p) => [[p.a / 4, p.b / 2], [p.a * 0.75, p.b / 2]], lub = (p) => Math.PI * p.d * p.d / 4;
  return peraga(host, opsi, {
    aria: polos ? 'Peraga 3D pelat persegi panjang a × b' : 'Peraga 3D pelat dengan dua lubang hasil Cut', p: { a: 120, b: 60, d: simbol ? 20 : 16, t: simbol ? 5 : 6, tahap: polos ? 0 : 2 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'a', label: 'Length a', min: 80, max: 180, langkah: 1, teks: mm }, { n: 'b', label: 'Height b', min: 40, max: 90, langkah: 1, teks: mm }, { n: 'd', label: 'Diameter ⌀d', min: 4, max: 36, langkah: 1, teks: mm }, { n: 't', label: 'Tebal Pelat', min: 0.2, max: 20, langkah: 0.2, teks: (v) => (v < 0.3 ? 'face' : `${koma(v, 1).replace(',0', '')} mm`) }, { n: 'tahap', min: 0, max: 2, langkah: 1 }],
    benda: [
      { id: 'badan', nama: 'Face Pelat', info: (p) => `${Math.round(p.a)} × ${Math.round(p.b)} mm`, mesh: [badan] },
      { id: 'isi', nama: 'Dua Circle', info: (p) => `⌀${Math.round(p.d)} mm di a/4 dan 3a/4`, mesh: [isi], tampil: (p) => p.tahap === 1 },
    ],
    susun(p) {
      const r = p.d / 2, b = Math.min(0.4, p.t * 0.2);
      ganti(badan, [p.a, p.b, p.d, p.t, p.tahap > 0], () => ekstrusi(persegi(0, 0, p.a, p.b, p.tahap ? pusat(p).map(([x, y]) => [x, y, r]) : []), p.t, b));
      if (p.tahap === 1) ganti(isi, [p.a, p.b, p.d, p.t], () => gabung(pusat(p).map(([x, y]) => ekstrusi(cakramDi(x, y, r - 0.05), p.t + 0.6))));
    },
    batas: (p) => ({ min: [-6, -16, 0], max: [Math.max(138, p.a + 18), Math.max(74, p.b + 14), 34] }),
    ukuran: (p) => [[[0, 0, 0], [p.a, 0, 0], [0, -11, 0], simbol ? 'a' : `a = ${Math.round(p.a)}`, { dy: 13 }], [[p.a, 0, 0], [p.a, p.b, 0], [11, 0, 0], simbol ? 'b' : `b = ${Math.round(p.b)}`, { dx: simbol ? 14 : 28, dy: 6 }],
      ...(p.tahap ? [[[0, p.b, p.t], [p.a / 4, p.b, p.t], [0, 9, 0], 'a/4', { dx: 0, dy: -18 }], [[p.a / 4, p.b, p.t], [p.a * 0.75, p.b, p.t], [0, 9, 0], 'a/2', { dx: 0, dy: -18 }]] : [])],
    label: (p) => [...(p.tahap ? [{ t: simbol ? '⌀d' : `2 × ⌀${Math.round(p.d)}`, k: 'u', p: [p.a * 0.75, p.b / 2, p.t], dx: 0, dy: 26 }] : []), { t: '(0, 0)', p: [0, 0, 0], dx: -30, dy: -4 }],
    nilai: (p) => (p.tahap === 2 ? [['Cut.Shape.Area', mm2(p.a * p.b - 2 * lub(p))], ['Dibuang 2 × πd²/4', mm2(2 * lub(p))], ['Pusat Lubang', `x = ${koma(p.a / 4, 1).replace(',0', '')} dan ${koma(p.a * 0.75, 1).replace(',0', '')} mm`]] : p.tahap ? [['Rectangle', mm2(p.a * p.b)], ['Dua Circle', mm2(2 * lub(p))]] : [['Rectangle.Shape.Area', mm2(p.a * p.b)]]),
    ...(simbol ? {} : { atas: tombol('tahap', 'Tahap menggambar', TAHAP), ...pilihTombol('tahap') }),
    ket: simbol ? (polos ? 'Persegi panjang a × b dengan sudut kiri-bawah di (0, 0). Tebal pelat hanya untuk tampilan; tugas ini cukup sampai face 2D.' : 'Kedua lubang berpusat di a/4 dan 3a/4 pada ketinggian b/2. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.')
      : 'Ikuti tahapnya, lalu ubah Length a: kedua lubang bergeser karena pusatnya diikat pada a/4 dan 3a/4. Kecilkan tebal sampai tertulis face untuk melihat hasil Draft yang sebenarnya; luasnya tidak bergantung pada tebal.',
  });
}

export const pasang = pilihan({ bidang, segi, busur, berat, pelat });
