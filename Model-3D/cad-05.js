/**
 * Peraga 3D Pemodelan CAD Modul 5: Pad dan Pocket, Revolution, Additive Pipe, Fillet dan Chamfer, poros bertingkat,
 * dan braket L. Ukuran mengikuti Gambar 2–7 (mm). opsi.simbol = gambar acuan tugas (hanya huruf).
 */
import {
  T, RAD, PUTAR, koma, ribuan, ekstrusi, persegi, poligon, kuning, baja, bajaPutar, kaca, mesh, ganti, kotakBulat, revolusi, siku, gabung, potongX, buangTutup, jalur, peraga, pilihan,
} from './benda.js';

const mm = (v) => `${Math.round(v)} mm`, mm3 = (v, d = 1) => `${ribuan(v, d)} mm³`, massa = (v) => `${koma(v * 7.85e-3, 1)} g`;
const SUMBU = (G, z0, z1) => G.putus([0, 0, z0], [0, 0, z1], 'p', 18);

/* Gambar 2 dan Tugas 1: sketsa a × b di-Pad setinggi h, lalu Pocket ⌀d. */
function pad(host, opsi, simbol) {
  const A = 80, B = 50, polos = opsi.varian === 'polos';
  const badan = mesh(null, baja()), sketsa = mesh(ekstrusi(persegi(0, 0, A, B), 0.4), kuning()); sketsa.position.z = -0.4;
  const V = (p) => (A * B - Math.PI * p.d * p.d / 4) * p.h;
  return peraga(host, opsi, {
    aria: 'Peraga 3D Pad dari sketsa persegi panjang dan Pocket lubang tembus', p: { h: simbol ? 36 : 25, d: polos ? 0 : 16 }, lantai: -0.4, simbolDiam: true,
    geseran: [{ n: 'h', label: 'Pad h', min: 2, max: 45, langkah: 1, teks: mm }, ...(polos ? [] : [{ n: 'd', label: 'Pocket ⌀d', min: 0, max: 40, langkah: 1, teks: (v) => (v ? mm(v) : 'tanpa') }])],
    benda: [
      { id: 'badan', nama: 'Body', info: (p) => `${A} × ${B} × ${Math.round(p.h)} mm; tarik untuk mengubah tinggi Pad`, mesh: [badan], dof: ['h'], pose: (p, pos) => pos.set(0, 0, p.h - badan.userData.h) },
      { id: 'sketsa', nama: 'Sketch (Bidang XY)', info: `${A} × ${B} mm`, mesh: [sketsa] },
    ],
    susun(p) { badan.userData.h = p.h; ganti(badan, [p.h, p.d], () => ekstrusi(persegi(0, 0, A, B, p.d ? [[A / 2, B / 2, p.d / 2]] : []), p.h, 0.5)); },
    batas: () => ({ min: [-6, -16, 0], max: [98, 54, 44] }), batasTetap: true,
    ukuran: (p) => [[[0, 0, 0], [A, 0, 0], [0, -11, 0], simbol ? 'a' : `${A}`, { dy: 12 }], [[A, 0, 0], [A, B, 0], [11, 0, 0], simbol ? 'b' : `${B}`, { dx: 14, dy: 6 }], [[A, B, 0], [A, B, p.h], [9, 0, 0], simbol ? 'h' : `h = ${Math.round(p.h)}`, { dx: simbol ? 14 : 30 }]],
    label: (p) => (p.d && !simbol ? [{ t: `⌀${Math.round(p.d)} Through All`, p: [A / 2, B / 2, p.h], dy: -26 }] : []),
    nilai: (p) => [['V = (a·b − πd²/4)·h', mm3(V(p))], ['Massa Baja', massa(V(p))]],
    ket: simbol ? 'Sketsa kuning di bidang XY ditebalkan searah +Z. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Tarik muka atas benda atau geser Pad h: sketsa kuning tetap, hanya tebalnya yang berubah. Ubah ⌀d dan perhatikan lubang selalu menembus karena memakai Through All.',
  });
}

/* Gambar 3 dan Tugas 2; Gambar 6 dan Tugas 5: Revolution setengah profil. */
function putar(host, opsi, simbol, o) {
  const badan = mesh(null, bajaPutar()), muka = mesh(null, kuning(), false);
  return peraga(host, opsi, {
    aria: o.aria, p: { s: simbol ? 270 : 360, ...o.p }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 's', label: 'Sudut Revolution', min: 10, max: 360, langkah: 5, teks: (v) => `${Math.round(v)}°` }, ...(o.geseran || [])],
    benda: [{ id: 'badan', nama: 'Body', info: o.info, mesh: [badan] }, { id: 'muka', nama: 'Sketch (Bidang XZ)', info: 'setengah profil tertutup', mesh: [muka], tampil: (p) => p.s < 359 }],
    susun(p) {
      const f = o.profil(p); ganti(badan, [p.s, f], () => revolusi(f, p.s * RAD, 96));
      ganti(muka, f, () => { const g = ekstrusi(poligon(f), 0.5); g.rotateX(Math.PI / 2); return g; });
    },
    arah: { iso: [0.95, -1, 0.72] }, batas: () => o.batas, batasTetap: true,
    garis(p, G) { SUMBU(G, -4, o.H + 12); const f = o.profil(p); if (p.s < 359) { G.busur([0, 0, o.H + 5], [1, 0, 0], [0, 1, 0], 9, 0, Math.min(p.s, 350) * RAD); jalur(G, f.map(([r, z]) => [r, -0.6, z]), 'u', true); } },
    ukuran: o.ukuran, label: (p) => [{ t: 'Sumbu Z', p: [0, 0, o.H + 12], dy: -14 }, ...(o.label?.(p) || [])],
    nilai: (p) => { const v = o.V(p) * p.s / 360; return [[p.s > 359 ? o.rumus : 'V (Bagian)', mm3(v)], ['Massa Baja', massa(v)]]; },
    jalan: simbol ? undefined : { nama: 'Putar Profil', detik(p, dt) { p.s += dt * 90; if (p.s > 360) p.s = 10; } },
    ket: o.ket,
  });
}
const bus = (host, opsi, simbol) => {
  const H = 36;
  return putar(host, opsi, simbol, {
    aria: 'Peraga 3D Revolution profil persegi panjang menjadi bus berongga', H, p: { ri: 12, ro: 24 }, info: (p) => `r ${Math.round(p.ri)}…${Math.round(p.ro)}, tinggi ${H} mm`,
    geseran: [{ n: 'ri', label: 'Jari-Jari Dalam rᵢ', min: 0, max: 20, langkah: 1, teks: (v) => (v ? mm(v) : 'pejal') }],
    profil: (p) => [[p.ri, 0], [p.ro, 0], [p.ro, H], [p.ri, H]], batas: { min: [-26, -30, 0], max: [34, 26, 50] },
    V: (p) => Math.PI * (p.ro ** 2 - p.ri ** 2) * H, rumus: 'V = π(rₒ² − rᵢ²)·h',
    ukuran: (p) => [[[0, 0, 0], [p.ro, 0, 0], [0, -28, 0], simbol ? 'rₒ' : `rₒ = ${p.ro}`, { dy: 12 }], [[p.ro, 0, 0], [p.ro, 0, H], [8, 0, 0], simbol ? 'h' : `${H}`, { dx: 14 }], ...(p.ri ? [[[0, 0, H], [p.ri, 0, H], [0, -0.7, 7], simbol ? 'rᵢ' : `rᵢ = ${Math.round(p.ri)}`, { dx: simbol ? 12 : 30, dy: -12 }]] : [])],
    ket: simbol ? 'Bagian yang dibuka memperlihatkan profil kuning di bidang XZ; pada tugas, putarannya penuh 360°. Huruf pada gambar sama dengan simbol di teks tugas.'
      : 'Geser sudut Revolution dan lihat profil kuning menyapu ruang mengelilingi sumbu Z. Buat rᵢ = 0: profil menempel sumbu sehingga benda menjadi pejal.',
  });
};
const poros = (host, opsi, simbol) => {
  const R1 = 12, R2 = 18, L1 = 30, L2 = 45, H = L1 + L2;
  return putar(host, opsi, simbol, {
    aria: 'Peraga 3D poros bertingkat dari satu Revolution dengan chamfer ujung', H, p: { c: simbol ? 4 : 2.5 }, info: '⌀24 × 30 dan ⌀36 × 45 mm',
    geseran: [{ n: 'c', label: 'Chamfer c', min: 0, max: 6, langkah: 0.5, teks: (v) => (v ? `${koma(v, 1)} mm` : 'tanpa') }],
    profil: (p) => (p.c ? [[0, 0], [R1, 0], [R1, L1], [R2, L1], [R2, H - p.c], [R2 - p.c, H], [0, H]] : [[0, 0], [R1, 0], [R1, L1], [R2, L1], [R2, H], [0, H]]),
    batas: { min: [-20, -22, 0], max: [32, 20, 88] }, V: (p) => Math.PI * (R1 * R1 * L1 + R2 * R2 * L2 - p.c ** 2 * (R2 - p.c / 3)), rumus: 'V setelah Chamfer',
    ukuran: (p) => [[[R2, 0, 0], [R2, 0, L1], [9, 0, 0], simbol ? 'L₁' : `${L1}`, { dx: 14 }], [[R2, 0, L1], [R2, 0, H], [9, 0, 0], simbol ? 'L₂' : `${L2}`, { dx: 14 }]],
    label: (p) => [{ t: simbol ? 'ød₁' : `⌀${2 * R1}`, k: 'u', p: [R1 * 0.7, -R1 * 0.75, L1 / 2], dx: -6 }, { t: simbol ? 'ød₂' : `⌀${2 * R2}`, k: 'u', p: [R2 * 0.6, -R2 * 0.85, L1 + L2 / 2] }, ...(p.c ? [{ t: simbol ? 'c × 45°' : `C${koma(p.c, 1).replace(',0', '')} × 45°`, p: [R2 - p.c / 2, 0, H - p.c / 2], dx: 46, dy: -12 }] : [])],
    ket: simbol ? 'Setengah profil kuning menempel pada sumbu Z sehingga hasilnya pejal. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Satu sketsa menghasilkan dua diameter sekaligus. Ubah chamfer c dan perhatikan volume yang hilang hanya cincin tipis di rusuk atas.',
  });
};

/* Gambar 4 dan Tugas 3: Additive Pipe. */
function pipa(host, opsi, simbol) {
  const badan = mesh(null, bajaPutar()), profil = mesh(null, kuning());
  const V = (p) => Math.PI * p.r * p.r * p.R * p.s * RAD;
  return peraga(host, opsi, {
    aria: 'Peraga 3D siku pipa dari Additive Pipe', p: { s: 90, r: simbol ? 7 : 6, R: 40 }, lantai: -0.6,
    geseran: [{ n: 's', label: 'Sapuan', min: 5, max: 90, langkah: 1, teks: (v) => `${Math.round(v)}°` }, { n: 'r', label: 'Jari-Jari Profil r', min: 3, max: 14, langkah: 1, teks: mm }, { n: 'R', label: 'Jari-Jari Lintasan R', min: 30, max: 50, langkah: 1, teks: mm }],
    benda: [{ id: 'badan', nama: 'Body', info: (p) => `profil ⌀${2 * Math.round(p.r)} mm sepanjang busur R${Math.round(p.R)}`, mesh: [badan] },
      { id: 'profil', nama: 'Sketch Profil (Bidang XY)', info: (p) => `lingkaran r = ${Math.round(p.r)} mm di (R, 0)`, mesh: [profil], pose: (p, pos) => pos.set(p.R, 0, -0.5) }],
    susun(p) { ganti(badan, [p.R, p.r, p.s], () => siku(p.R, p.r, p.s * RAD)); ganti(profil, p.r, () => { const s = new T.Shape(); s.absarc(0, 0, p.r + 0.01, 0, PUTAR, false); return ekstrusi(s, 0.5); }); },
    arah: { iso: [0.45, -1, 0.5] }, batas: () => ({ min: [-14, -14, 0], max: [68, 14, 66] }), batasTetap: true,
    garis(p, G) {
      const q = (d) => [p.R * Math.cos(d * RAD), 0, p.R * Math.sin(d * RAD)];
      for (let i = 0; i < 18; i++) G.ruas(q(i * 5), q(i * 5 + 3), 'u');
      G.panah([0, 0, 0], q(45), [0.7, 0, -0.7], 'u', 4); G.ruas([-3, 0, 0], [3, 0, 0], 'p'); G.ruas([0, 0, -0.4], [0, 0, 3], 'p');
    },
    ukuran: (p) => [[[p.R - p.r, 0, 0], [p.R + p.r, 0, 0], [0, -p.r - 6, 0], simbol ? 'ø2r' : `⌀${2 * Math.round(p.r)}`, { dy: 13 }]],
    label: (p) => [{ t: simbol ? 'R' : `R${Math.round(p.R)}`, k: 'u', p: [p.R * 0.35, 0, p.R * 0.35], dx: -14, dy: -10 }, { t: '(0, 0)', p: [0, 0, 0], dx: -24, dy: 8 }, { t: 'Lintasan Busur (XZ)', p: [0, 0, p.R + p.r], dx: -6, dy: -18 }],
    nilai: (p) => [['Panjang Busur', `${koma(p.R * p.s * RAD, 2)} mm`], ['V = πr² × Panjang Busur', mm3(V(p))]],
    jalan: simbol ? undefined : { nama: 'Sapukan Profil', detik(p, dt) { p.s += dt * 40; if (p.s > 90) p.s = 5; } },
    ket: simbol ? 'Lingkaran profil kuning berada di (R, 0) pada bidang XY dan disapu sepanjang busur seperempat lingkaran di bidang XZ. Nilai r dan R mengikuti soal Anda.'
      : 'Geser Sapuan: profil kuning berjalan di sepanjang garis putus-putus dan selalu tegak lurus padanya. Volumenya sama dengan luas profil dikali panjang busur.',
  });
}

/* Gambar 5 dan Tugas 4: Fillet atau Chamfer pada rusuk vertikal. */
function rusuk(host, opsi, simbol) {
  const A = 100, B = 60, H = 30, D = simbol ? 22 : 0;
  const badan = mesh(null, baja()), buang = mesh(null, kaca(0xff5a4d, 0.5), false);
  const hilang = (p) => (p.miring ? 2 : 4 - Math.PI) * p.f * p.f;
  return peraga(host, opsi, {
    aria: 'Peraga 3D fillet dan chamfer pada rusuk vertikal balok', p: { f: simbol ? 14 : 18, miring: 0 }, lantai: 0,
    geseran: [{ n: 'f', label: 'Ukuran f', min: 0, max: 28, langkah: 1, teks: (v) => (v ? mm(v) : 'tanpa') }],
    benda: [{ id: 'badan', nama: 'Body', info: (p) => (p.miring ? 'Chamfer 45°' : `Fillet R${Math.round(p.f)}`), mesh: [badan] }, { id: 'buang', nama: 'Bahan yang Dibuang', info: (p) => mm3(hilang(p) * H), mesh: [buang], tampil: (p) => p.f > 0 && !simbol }],
    susun(p) {
      ganti(badan, [p.f, p.miring], () => ekstrusi(kotakBulat(0, 0, A, B, p.f, D ? [[A / 2, B / 2, D / 2]] : [], !!p.miring, 14), H, 0.4));
      if (p.f) ganti(buang, [p.f, p.miring], () => {
        const g = [];
        for (const [x, y, sx, sy] of [[0, 0, 1, 1], [A, 0, -1, 1], [A, B, -1, -1], [0, B, 1, -1]]) {
          const f = p.f, t = [[x, y]]; for (let i = 0; i <= (p.miring ? 1 : 14); i++) { const u = i / (p.miring ? 1 : 14) * Math.PI / 2; t.push([x + sx * (f - f * Math.sin(u)), y + sy * (f - f * Math.cos(u))]); }
          if (sx * sy < 0) t.reverse(); g.push(ekstrusi(poligon(t), H - 0.1));
        }
        return gabung(g);
      });
    },
    batas: () => ({ min: [-4, -18, 0], max: [116, 62, 40] }), batasTetap: true,
    ukuran: (p) => [[[0, 0, 0], [A, 0, 0], [0, -12, 0], simbol ? 'a' : `${A}`, { dy: 12 }], [[A, 0, 0], [A, B, 0], [12, 0, 0], simbol ? 'b' : `${B}`, { dx: 14, dy: 6 }], ...(simbol ? [[[A, B, 0], [A, B, H], [10, 0, 0], 'h', { dx: 12 }]] : []), ...(p.f ? [[[A - p.f, 0, H], [A, 0, H], [0, 0, 8], simbol ? 'f' : `f = ${Math.round(p.f)}`, { dy: -14 }]] : [])],
    label: () => (D ? [{ t: 'ød', k: 'u', p: [A / 2, B / 2, H], dy: -18 }] : []),
    nilai: (p) => [['Hilang per Penampang', `${koma(hilang(p), 1)} mm²`], ['Volume Hilang', mm3(hilang(p) * H)], ['Volume Balok', mm3((A * B - hilang(p)) * H)]],
    atas: simbol ? '' : '<div class="baris"><span class="grup" role="group" aria-label="Jenis dressing" data-dres><button type="button" data-m="0">Fillet (Bulat)</button><button type="button" data-m="1">Chamfer (Miring)</button></span></div>',
    perbarui(p, $) { for (const b of $('[data-dres]')?.children || []) b.setAttribute('aria-pressed', String(Number(b.dataset.m) === p.miring)); },
    siap(api) { api.$('[data-dres]')?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur({ miring: Number(t.dataset.m) }); }); },
    ket: simbol ? 'Fillet radius f hanya pada empat rusuk vertikal; rusuk muka atas dan bawah tetap tajam. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Bagian merah adalah bahan yang dibuang dari keempat rusuk vertikal. Pada f yang sama, chamfer membuang 2f² per penampang, lebih banyak daripada fillet yang hanya (4 − π)f².',
  });
}

/* Gambar 7: braket L praktik terbimbing, mengikuti urutan fitur. Profil di bidang XY, Pad searah +Z; ditampilkan tegak. */
const TAHAP = ['Sketch', 'Pad 40', 'Pocket 2 × ⌀9', 'Fillet dan Chamfer'];
function braket(host, opsi, simbol) {
  const A = 80, B = 60, L = 40, HX = 49, HZ = [10, 30], R = 4.5;
  const profil = (t, jadi) => {
    const f = [], r = jadi ? 6 : 0, c = jadi ? 2 : 0;
    f.push([0, 0], ...(c ? [[A - c, 0], [A, c]] : [[A, 0]]), [A, t]);
    if (r) for (let i = 0; i <= 10; i++) { const u = (270 - 9 * i) * RAD; f.push([12 + r + r * Math.cos(u), t + r + r * Math.sin(u)]); } else f.push([12, t]);
    f.push([12, B], ...(c ? [[c, B], [0, B - c]] : [[0, B]])); return f;
  };
  /* Kaki mendatar berlubang vertikal: badan dibagi menjadi pelat berlubang (sejajar Y) dan sisa profil supaya lubang benar-benar tembus. */
  const tegak = (g) => { g.rotateX(Math.PI / 2); return g; };                 // (x, y, z) sketsa → (x, −z, y) dunia
  const badan = mesh(null, baja()), sketsa = mesh(null, kuning()), pin = mesh(null, kaca(0xff5a4d, 0.55), false);
  function bentuk(p) {
    if (p.tahap < 2) return tegak(ekstrusi(poligon(profil(p.t, false)), L, 0));
    const jadi = p.tahap > 2, f = profil(p.t, jadi), xa = 34, xb = 64;        // potongan berlubang di x = 34…64
    const kiri = tegak(ekstrusi(poligon(potongX(f, xa, true)), L, 0)), kanan = tegak(ekstrusi(poligon(potongX(f, xb, false)), L, 0));
    const pelat = ekstrusi(persegi(xa, -L, xb - xa, L, HZ.map((z) => [HX, -z, R])), p.t);
    return gabung([buangTutup(kiri, 0, xa), buangTutup(kanan, 0, xb), buangTutup(buangTutup(pelat, 0, xa), 0, xb)]);
  }
  const V = (p) => { const l = A * p.t + 12 * (B - p.t); return (p.tahap === 0 ? 0 : p.tahap === 1 ? l * L : l * L - 2 * Math.PI * R * R * p.t + (p.tahap > 2 ? ((1 - Math.PI / 4) * 36 - 4) * L : 0)); };
  return peraga(host, opsi, {
    aria: 'Peraga 3D braket L: sketsa, Pad, Pocket, Fillet dan Chamfer', p: { tahap: 3, t: 12 }, lantai: -0.1,
    geseran: [{ n: 't', label: 'Tebal Kaki Mendatar', min: 8, max: 20, langkah: 1, teks: mm }, { n: 'tahap', min: 0, max: 3, langkah: 1 }],
    benda: [{ id: 'badan', nama: 'Body', info: '80 × 60 × 40 mm', mesh: [badan], tampil: (p) => p.tahap > 0 }, { id: 'sketsa', nama: 'Sketch (Bidang XY)', info: 'profil L 6 titik', mesh: [sketsa], tampil: (p) => p.tahap === 0 }, { id: 'pin', nama: 'Bahan yang Dibuang Pocket', mesh: [pin], tampil: (p) => p.tahap === 1 }],
    susun(p) {
      if (p.tahap) ganti(badan, [p.tahap, p.t], () => bentuk(p)); else ganti(sketsa, p.t, () => tegak(ekstrusi(poligon(profil(p.t, false)), 0.6)));
      ganti(pin, p.t, () => { const g = HZ.map((z) => { const s = new T.Shape(); s.absarc(HX, -z, R, 0, PUTAR, false); return ekstrusi(s, p.t + 0.2); }); return gabung(g); });
    },
    arah: { iso: [1, -1.15, 0.85] }, batas: () => ({ min: [-14, -56, 0], max: [94, 2, 68] }), batasTetap: true,
    ukuran: (p) => [[[0, -L, 0], [A, -L, 0], [0, -11, 0], `${A}`, { dy: 12 }], [[0, -L, 0], [0, -L, B], [-10, 0, 0], `${B}`, { dx: -14 }], ...(p.tahap ? [[[A, -L, 0], [A, 0, 0], [11, 0, 0], `${L}`, { dx: 14, dy: 6 }]] : []), [[A, 0, 0], [A, 0, p.t], [10, 0, 0], `${Math.round(p.t)}`, { dx: 14 }]],
    label: (p) => (p.tahap >= 2 ? [{ t: '2 × ⌀9', p: [HX, -HZ[1], p.t], dx: 10, dy: -34 }] : []),
    nilai: (p) => (p.tahap ? [['Shape.Volume', mm3(V(p), 2)], ['Massa Baja', massa(V(p))]] : [['Luas Profil', `${ribuan(A * p.t + 12 * (B - p.t))} mm²`]]),
    atas: `<div class="baris"><span class="grup" role="group" aria-label="Tahap pemodelan" data-tahap>${TAHAP.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`,
    perbarui(p, $) { for (const b of $('[data-tahap]').children) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === p.tahap)); },
    siap(api) { api.$('[data-tahap]').addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur({ tahap: Number(t.dataset.i) }); }); },
    ket: 'Klik tahap dari kiri ke kanan untuk mengikuti pohon fitur braket. Ubah tebal kaki mendatar pada tahap mana pun: fitur sesudahnya ikut dihitung ulang, seperti langkah 6 praktik.',
  });
}

export const pasang = pilihan({ pad, bus, pipa, rusuk, poros, braket });
