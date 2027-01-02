/**
 * Peraga 3D Pemodelan CAD Modul 12 (audit desain): suaian lubang-poros, interferensi dua balok, rumah berdinding tipis,
 * jarak tepi slot, jarak bebas lengan berputar, dan urutan praktik (mm; deviasi dalam µm). Semua nilai dari rumus di halaman.
 */
import { T, RAD, koma, ribuan, ekstrusi, poligon, persegi, cakram, putaran, silinder, obround, kuning, kaca, baja, bajaPutar, mesh, ganti, peraga, pilihan } from './benda.js';
import { bajaGelap, pilihTombol } from './cad-08.js';

const mm = (v) => `${Math.round(v)} mm`, mm1 = (v) => `${koma(v, 1).replace(',0', '')} mm`, um = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v))}`, sen = (v, d = 1) => koma(v, d).replace(/,0+$/, '');
const merah = (o = {}) => new T.MeshStandardMaterial({ color: 0xd4352b, metalness: 0.25, roughness: 0.45, ...o });
const berlubang = (s, ...jalur) => { s.holes.push(...jalur); return s; };   // lubang berbentuk Path
const kotakPadat = (x0, y0, a, b, h, f = 0.5) => ekstrusi(persegi(x0, y0, a, b), h, f);

/* Gambar 2 dan Tugas 2: cincin dipotong seperempat dan poros; selisih radial digambar jauh lebih besar. */
const FIT = [['H7/g6', 18, -17, -6], ['H7/k6', 18, 1, 12], ['H7/p6', 18, 18, 29]];
/** Cincin 3/4 putaran (seperempat di sisi depan kanan dibuang) dengan penampang tertutup. */
function cincin(rd, rl, h) {
  const a0 = 0, a1 = 1.5 * Math.PI, s = new T.Shape(); s.absarc(0, 0, rl, a0, a1, false); s.absarc(0, 0, rd, a1, a0, true); return ekstrusi(s, h, 0.25, 72);
}
function fit(host, opsi, simbol) {
  const R = 24, H = 40, HP = 68, ring = mesh(null, baja()), poros = mesh(null, kuning()), sesak = mesh(null, merah()), kelas = pilihTombol('k', FIT.map((f) => f[0]), 'Kelas suaian'), batas = pilihTombol('m', ['Celah Terbesar', 'Celah Terkecil'], 'Keadaan batas');
  const c = (p) => (p.m ? 0 - p.es : p.ES - p.ei) / 1000, Z = 125, g = (p) => (simbol ? 5 : c(p) / 2 * Z), sifat = (p) => (-p.es > 0 ? 'Longgar' : p.ES - p.ei <= 0 ? 'Sesak' : 'Transisi');   // celah radial di gambar = c/2 × Z
  const siap = (api) => { kelas.siap(api); batas.siap(api); };
  return peraga(host, opsi, {
    aria: 'Peraga 3D suaian poros dan lubang cincin pada ukuran batas', p: { k: 0, m: 0, ES: 18, ei: -17, es: -6 }, lantai: -0.2, simbolDiam: true,
    geseran: [{ n: 'k', min: 0, max: 2, langkah: 1 }, { n: 'm', min: 0, max: 1, langkah: 1 }],
    rem(p) { const f = FIT[p.k] || FIT[0]; p.ES = f[1]; p.ei = f[2]; p.es = f[3]; },
    benda: [{ id: 'cincin', nama: 'Cincin', info: (p) => (p.m ? 'lubang ⌀12,000 (minimum)' : `lubang ⌀${koma(12 + p.ES / 1000, 3)} (maksimum)`), mesh: [ring] },
      { id: 'poros', nama: 'Poros', info: (p) => (p.m ? `⌀${koma(12 + p.es / 1000, 3)} (maksimum)` : `⌀${koma(12 + p.ei / 1000, 3)} (minimum)`), mesh: [poros] }, { id: 'sesak', nama: 'Bahan Berebut Tempat', info: 'poros lebih besar daripada lubang', mesh: [sesak], tampil: (p) => g(p) < -0.01 }],
    susun(p) {
      const q = g(p), rl = R + Math.max(0, q), rp = R + Math.max(0, -q), k = Math.round(q * 1000);
      ganti(ring, k, () => cincin(q < 0 ? rp + 0.05 : rl, 48, H));
      ganti(poros, k, () => (q < -0.01 ? putaran([[0, 0], [R, 0], [R, H], [rp, H + 0.05], [rp, HP - 1], [rp - 1, HP], [0, HP]]) : silinder(R, 0, HP, 1)));
      ganti(sesak, k, () => (q < -0.01 ? cincin(R + 0.02, rp, H) : new T.BufferGeometry()));
    },
    arah: { iso: [0.62, -1, 0.72] }, batas: () => ({ min: [-48, -48, 0], max: [48, 48, 118] }), batasTetap: true,
    garis(p, G) { G.putus([0, 0, HP + 0.5], [0, 0, HP + 16], 'p', 8); },
    label: (p) => (simbol ? [{ t: 'Cincin', p: [-40, -18, H], dx: -20, dy: -10 }, { t: 'Poros', k: 'u', p: [0, 0, HP], dx: 34, dy: -6 }, { t: 'Celah Radial', k: 'u', p: [R + 2.5, 0, H], dx: 62, dy: 6 }]
      : [{ t: 'Cincin H7', p: [-40, -18, H], dx: -20, dy: -10 }, { t: `Poros ${FIT[p.k][0].slice(3)}`, k: 'u', p: [0, 0, HP], dx: 36, dy: -6 }, { t: Math.abs(c(p)) < 1e-9 ? 'Celah 0' : c(p) > 0 ? `Celah Radial ${koma(c(p) / 2, 4)}` : `Sesak Radial ${koma(-c(p) / 2, 4)}`, k: 'u', p: [R + 1, 0, H], dx: 74, dy: 8 }]),
    nilai: (p) => [['ES / EI (µm)', `${um(p.ES)} / 0`], ['es / ei (µm)', `${um(p.es)} / ${um(p.ei)}`], ['c<sub>maks</sub>', `${koma((p.ES - p.ei) / 1000, 3)} mm`], ['c<sub>min</sub>', `${koma(-p.es / 1000, 3)} mm`, p.es > 0 ? 'awas' : ''], ['Sifat', sifat(p)]],
    atas: simbol ? '' : kelas.atas + batas.atas, siap: simbol ? undefined : siap, perbarui: simbol ? undefined : (p, $) => { kelas.perbarui(p, $); batas.perbarui(p, $); },
    ket: simbol ? 'Lubang dibuat pada ukuran maksimum dan poros pada ukuran minimum, keduanya sesumbu. Celahnya digambar jauh lebih besar daripada aslinya. Nilainya mengikuti soal Anda.'
      : (p) => ['Longgar: celah tetap ada pada kedua keadaan batas, jadi poros selalu bisa berputar.', 'Transisi: pada satu keadaan batas ada celah, pada keadaan lain poros lebih besar daripada lubang.', 'Sesak: poros tidak pernah lebih kecil daripada lubang. Bagian merah adalah bahan yang berebut tempat.'][p.k] + ' Cincin dipotong seperempat dan selisih radialnya digambar sekitar 30 kali lebih besar.',
  });
}

/* Gambar 3 dan Tugas 1: dua balok saling masuk sejauh δ. */
function tabrak(host, opsi, simbol) {
  const a1 = opsi.a1 ?? 60, a2 = opsi.a2 ?? 50, A = mesh(null, baja()), B = mesh(null, kuning()), I = mesh(null, merah()), pilih = pilihTombol('w', ['Rakitan', 'Hasil Common'], 'Tampilan');
  return peraga(host, opsi, {
    aria: 'Peraga 3D dua balok yang saling masuk dan volume irisannya', p: { d: simbol ? 9 : opsi.d ?? 2.5, b: opsi.b ?? 45, h: opsi.h ?? 28, w: 0 }, lantai: -0.2, simbolDiam: true,
    geseran: [{ n: 'd', label: 'Tumpang Tindih δ', min: -5, max: 12, langkah: 0.5, teks: mm1 }, { n: 'b', label: 'Lebar b', min: 20, max: 60, langkah: 1, teks: mm }, { n: 'h', label: 'Tinggi h', min: 10, max: 40, langkah: 1, teks: mm }],
    benda: [{ id: 'a', nama: 'Komponen A', info: (p) => `${a1} × ${Math.round(p.b)} × ${Math.round(p.h)} mm`, mesh: [A] }, { id: 'b', nama: 'Komponen B', info: (p) => `${a2} × ${Math.round(p.b)} × ${Math.round(p.h)} mm; geser sepanjang X`, mesh: [B], dof: ['d'] },
      { id: 'i', nama: 'Irisan A ∩ B', info: (p) => `${ribuan(p.d * p.b * p.h, 2)} mm³`, mesh: [I], tampil: (p) => p.d > 0.01, pose: (p, q) => q.set(0, 0, p.w ? p.h + 16 : 0) }],
    skala: { d: -1 },
    susun(p) {
      const d = Math.max(0, p.d), k = `${p.d}|${p.b}|${p.h}|${p.w}`;   // rakitan: irisan digambar satu kali; hasil Common: irisan diangkat, takiknya terlihat
      ganti(A, k, () => kotakPadat(0, 0, a1 - d, p.b, p.h, 0.3)); ganti(B, k, () => kotakPadat(a1 - p.d + d, 0, a2 - d, p.b, p.h, 0.3));
      ganti(I, k, () => (d ? kotakPadat(a1 - d + 0.02, 0, Math.max(0.1, d - 0.04), p.b, p.h, 0) : new T.BufferGeometry()));
    },
    arah: { iso: [0.55, -1, 0.75] }, batas: () => ({ min: [0, -34, 0], max: [118, 62, 72] }), batasTetap: true,
    garis(p, G) { if (p.w && p.d > 0) for (const x of [a1 - p.d, a1]) G.putus([x, 0, p.h], [x, 0, p.h + 16], 'a', 6); },
    ukuran: (p) => { const x = a1 - p.d, t = simbol || p.w; return [[[0, 0, 0], [a1, 0, 0], [0, -9, 0], simbol ? 'a₁' : `${a1}`, { dy: 13 }], [[x, 0, 0], [x + a2, 0, 0], [0, -24, 0], simbol ? 'a₂' : `${a2}`, { dy: 13 }],
      ...(t ? [[[x + a2, 0, 0], [x + a2, p.b, 0], [9, 0, 0], simbol ? 'b' : `b = ${Math.round(p.b)}`, { dx: simbol ? 12 : 26, dy: 8 }], [[0, 0, 0], [0, 0, p.h], [-9, 0, 0], simbol ? 'h' : `h = ${Math.round(p.h)}`, { dx: simbol ? -12 : -26 }]] : [])]; },
    label: (p) => [{ t: 'A', p: [a1 / 2 - 6, p.b / 2, p.h] }, { t: 'B', p: [a1 - p.d + a2 / 2 + 6, p.b / 2, p.h] }, ...(simbol ? [{ t: 'δ', k: 'u', p: [a1 - p.d / 2, p.b, p.h], dy: -16 }] : p.d > 0.01 ? [{ t: `δ = ${sen(p.d)}`, k: 'u', p: [a1 - p.d / 2, p.b, p.h + (p.w ? 16 + p.h : 0)], dy: -16 }] : p.d < 0 ? [{ t: `Celah ${sen(-p.d)}`, k: 'u', p: [a1 - p.d / 2, p.b, p.h], dy: -16 }] : [])],
    nilai: (p) => [['V int = δ·b·h', `${ribuan(Math.max(0, p.d) * p.b * p.h, 2)} mm³`, p.d > 0 ? 'awas' : ''], ['distToShape', `${koma(Math.max(0, -p.d), 3)} mm`], ['Status', p.d > 0 ? 'Tabrakan' : p.d < 0 ? 'Ada Celah' : 'Bersentuhan', p.d > 0 ? 'awas' : '']],
    atas: simbol ? '' : pilih.atas, siap: simbol ? undefined : pilih.siap, perbarui: simbol ? undefined : pilih.perbarui,
    ket: simbol ? 'Bagian merah ditempati A dan B sekaligus; itulah hasil Part Common. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : (p) => (p.w ? 'Part Common hanya menyisakan bahan milik kedua komponen. Di sini irisannya diangkat supaya bentuknya terlihat.' : 'Geser δ ke nol: volume irisan hilang dan distToShape nol karena keduanya bersentuhan. Pada δ negatif baru ada celah.'),
  });
}

/* Animasi 3, persamaan (4), dan Tugas 3: rumah Pad lalu Pocket. */
function badanRumah(a, b, h, w, p, belah) {
  const y0 = belah ? b / 2 : 0;
  if (!belah) { const g = ekstrusi(berlubang(persegi(0, 0, a, b), poligon([[w, w], [a - w, w], [a - w, b - w], [w, b - w]])), p, 0); g.translate(0, 0, h - p); return [g, kotakPadat(0, 0, a, b, h - p, 0)]; }
  const g = ekstrusi(poligon([[0, y0], [w, y0], [w, b - w], [a - w, b - w], [a - w, y0], [a, y0], [a, b], [0, b]]), p, 0); g.translate(0, 0, h - p);
  return [g, kotakPadat(0, y0, a, b - y0, h - p, 0)];
}
function rumah(host, opsi, simbol) {
  const [a, b, h] = opsi.dim || [80, 60, 40], W = 3, bahan = baja(), tipis = merah({ metalness: 0.35 }), M = [mesh(null, bahan), mesh(null, bahan)], sisa = mesh(null, kaca(0xd4352b, 0.22), false), pilih = pilihTombol('v', ['Utuh', 'Dipotong'], 'Tampilan rumah');
  return peraga(host, opsi, {
    aria: 'Peraga 3D rumah berdinding tipis dari Pad dan Pocket', p: { w: opsi.w ?? (simbol ? 8 : 4), p: opsi.dalam ?? (simbol ? 28 : 30), v: opsi.v ?? (simbol ? 1 : 0) }, lantai: -0.2, simbolDiam: true,
    geseran: [{ n: 'w', label: 'Tebal Dinding w', min: 1, max: 12, langkah: 0.5, teks: mm1 }, { n: 'p', label: 'Kedalaman Pocket p', min: 5, max: 38, langkah: 1, teks: mm }],
    benda: [{ id: 'rumah', nama: 'Rumah', info: (p) => `${a} × ${b} × ${h} mm, dinding ${mm1(p.w)}`, mesh: M }, { id: 'sisa', nama: 'Bahan yang Dibuang', info: (p) => `Pocket ${sen(a - 2 * p.w)} × ${sen(b - 2 * p.w)} × ${Math.round(p.p)} mm`, mesh: [sisa], tampil: () => opsi.sisa === true }],
    susun(p) {
      const k = `${p.w}|${p.p}|${p.v}`; let G; const ambil = (i) => () => (G ||= badanRumah(a, b, h, p.w, p.p, p.v))[i];
      ganti(M[0], k, ambil(0)); ganti(M[1], k, ambil(1)); M[0].material = p.w < W && !simbol ? tipis : bahan; M[1].material = h - p.p < W && !simbol ? tipis : bahan;
    },
    arah: { iso: [0.6, -1, 0.95] }, batas: () => ({ min: [-10, -10, 0], max: [96, 66, simbol ? 58 : 92] }), batasTetap: true,
    ukuran(p) {
      const y = p.v ? b / 2 : 0, S = simbol;
      return [[[0, y, 0], [a, y, 0], [0, -10, 0], S ? 'a' : `${a}`, { dy: 13 }], [[a, y, 0], [a, b, 0], [10, 0, 0], S ? (p.v ? 'b/2' : 'b') : p.v ? `${b}/2` : `${b}`, { dx: 13, dy: 7 }], [[0, y, 0], [0, y, h], [-10, 0, 0], S ? 'h' : `${h}`, { dx: -13 }],
        ...(p.v ? [[[a / 2, y, h - p.p], [a / 2, y, h], [0, 0, 0], S ? 'p' : `p = ${Math.round(p.p)}`, { dx: S ? 12 : 30 }]] : [])];
    },
    label: (p) => [{ t: simbol ? 'w' : `w = ${sen(p.w)}`, k: 'u', p: [a - p.w / 2, p.v ? b / 2 : b * 0.4, h], dx: 30, dy: -18 }],
    nilai(p) { const V = a * b * h - (a - 2 * p.w) * (b - 2 * p.w) * p.p, d = h - p.p; return [['V Solid', `${ribuan(V, 2)} mm³`], ['Dinding w', mm1(p.w), p.w < W ? 'awas' : ''], ['Dasar h − p', mm(d), d < W ? 'awas' : ''], ['Status (Batas 3 mm)', p.w < W || d < W ? 'Terlalu Tipis' : 'Memenuhi', p.w < W || d < W ? 'awas' : '']]; },
    atas: simbol ? '' : pilih.atas, siap: simbol ? undefined : pilih.siap, perbarui: simbol ? undefined : pilih.perbarui,
    ket: simbol ? 'Rumah dipotong di tengah supaya dinding dan dasarnya terlihat. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Tipiskan w: volume turun, tetapi di bawah 3 mm dinding berubah merah karena melewati batas proses contoh. Perdalam Pocket untuk menguji tebal dasarnya.',
  });
}

/* Persamaan (5), Gambar 5, dan Tugas 4: pelat dengan slot obround. */
function slot(host, opsi, simbol) {
  const [a, b] = opsi.dim || [120, 50], pelat = mesh(null, baja()), pita = mesh(null, merah()), ex = (p) => (a - p.L - p.s) / 2, ey = (p) => (b - p.s) / 2;
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat berslot obround dengan jarak tepi', p: { L: opsi.L ?? (simbol ? 58 : 64), s: opsi.s ?? 18, t: 6 }, lantai: -0.2, simbolDiam: true,
    geseran: [{ n: 'L', label: 'Jarak Pusat L<sub>s</sub>', min: 20, max: 90, langkah: 1, teks: mm }, { n: 's', label: 'Lebar Slot w<sub>s</sub>', min: 8, max: 34, langkah: 1, teks: mm }, { n: 't', label: 'Tebal Pelat t', min: 3, max: 12, langkah: 1, teks: mm }],
    rem(p) { p.s = Math.min(p.s, a - p.L - 4); },
    benda: [{ id: 'pelat', nama: 'Pelat Berslot', info: (p) => `${a} × ${b} × ${Math.round(p.t)} mm`, mesh: [pelat] }, { id: 'pita', nama: 'Bahan Tepi Terlalu Tipis', info: (p) => `e = ${sen(ex(p))} mm, batas ${sen(1.5 * p.t)} mm`, mesh: [pita], tampil: (p) => !simbol && Math.min(ex(p), ey(p)) < 1.5 * p.t }],
    susun(p) {
      const k = `${p.L}|${p.s}|${p.t}`; ganti(pelat, k, () => ekstrusi(berlubang(persegi(-a / 2, -b / 2, a, b), obround(0, 0, p.L, p.s)), p.t, 0.4));
      ganti(pita, k, () => { const x = ex(p), y = ey(p), B = 1.5 * p.t, S = []; if (x < B) for (const q of [-a / 2, a / 2 - x * 0.94]) S.push(persegi(q, -p.s / 4, x * 0.94, p.s / 2)); if (y < B) for (const q of [-b / 2, b / 2 - y * 0.94]) S.push(persegi(-p.L / 2, q, p.L, y * 0.94)); const g = S.length ? ekstrusi(S, 0.6, 0) : new T.BufferGeometry(); g.translate(0, 0, p.t + 0.05); return g; });
    },
    arah: { iso: [0.45, -1, 1.35] }, batas: () => ({ min: [-60, -44, 0], max: [74, 40, simbol ? 20 : 62] }), batasTetap: true,
    garis(p, G) { G.putus([-p.L / 2 - p.s / 2 - 5, 0, p.t + 0.7], [p.L / 2 + p.s / 2 + 5, 0, p.t + 0.7], 'a', 30); },
    ukuran: (p) => { const z = p.t; return [[[-a / 2, b / 2, z], [a / 2, b / 2, z], [0, 12, 0], simbol ? 'a' : `${a}`, { dy: -13 }], [[a / 2, -b / 2, z], [a / 2, b / 2, z], [12, 0, 0], simbol ? 'b' : `${b}`, { dx: 14 }],
      [[-p.L / 2, 0, z + 0.7], [p.L / 2, 0, z + 0.7], [0, 0, 0], simbol ? 'L<sub>s</sub>' : `L<sub>s</sub> = ${Math.round(p.L)}`], [[-a / 2, -b / 2, z], [-p.L / 2 - p.s / 2, -b / 2, z], [0, -12, 0], simbol ? 'e' : `e = ${sen(ex(p))}`, { dy: 14 }], ...(simbol ? [[[p.L / 2, -p.s / 2, z + 0.7], [p.L / 2, p.s / 2, z + 0.7], [0, 0, 0], 'w<sub>s</sub>', { dx: 16 }]] : [])]; },
    nilai: (p) => { const B = 1.5 * p.t; return [['e Arah X', `${koma(ex(p), 1)} mm`, ex(p) < B ? 'awas' : ''], ['e Arah Y', `${koma(ey(p), 1)} mm`, ey(p) < B ? 'awas' : ''], ['Batas 1,5·t', `${koma(B, 1)} mm`], ['Status', Math.min(ex(p), ey(p)) < B ? 'Tepi Mudah Sobek' : 'Memenuhi', Math.min(ex(p), ey(p)) < B ? 'awas' : '']]; },
    ket: simbol ? 'Jarak tepi e diukur dari ujung busur slot ke tepi pendek pelat, bukan dari pusat busur. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Panjangkan slot atau tebalkan pelat: batas 1,5·t bisa terlampaui walaupun slotnya masih di dalam pelat. Bagian merah menandai sisi yang terlalu tipis.',
  });
}

/* Gambar 6, persamaan (6), dan Tugas 5: lengan berputar di dekat dinding. */
function lengan(host, opsi, simbol) {
  const t = 8, bilah = mesh(null, opsi.abu ? baja() : kuning()), dinding = mesh(null, bajaGelap()), pena = mesh(silinder(3, -6, t + 10, 0.4), bajaPutar()), alas = mesh(ekstrusi(cakram(16), 5.7, 0.5), bajaGelap()); alas.geometry.translate(0, 0, -6);
  const rs = (p) => Math.hypot(p.R, p.w / 2), bebas = (p) => p.W - rs(p), jauh = (p, q) => Math.max(...[[0, 1], [0, -1], [p.R, 1], [p.R, -1]].map(([x, s]) => x * Math.cos(q * RAD) - s * p.w / 2 * Math.sin(q * RAD))), kini = (p) => p.W - jauh(p, p.q), kritis = (p) => Math.atan2(p.w / 2, p.R) / RAD;
  const tertahan = (p, q) => jauh(p, q) > p.W;
  return peraga(host, opsi, {
    aria: 'Peraga 3D lengan berputar di dekat dinding dan jarak bebas minimumnya', p: { q: simbol ? 28 : opsi.q ?? 40, R: opsi.R ?? 70, w: opsi.w ?? 24, W: opsi.W ?? 100 }, lantai: -6.2, simbolDiam: true,
    geseran: [{ n: 'q', label: 'Sudut Putar θ', min: -180, max: 180, langkah: 1, teks: (v) => `${koma(v, 0)}°` }, { n: 'R', label: 'Panjang Lengan R', min: 40, max: 100, langkah: 1, teks: mm }, { n: 'w', label: 'Lebar Lengan w', min: 8, max: 40, langkah: 1, teks: mm }, { n: 'W', label: 'Jarak Dinding W', min: 60, max: 140, langkah: 1, teks: mm }],
    rem(p) { if (tertahan(p, p.q)) { const s = p.q < 0 ? -1 : 1; let q = Math.abs(p.q); while (q < 180 && tertahan(p, s * q)) q += 0.25; p.q = s * q; } },   // lengan berhenti di dinding, tidak menembusnya
    benda: [{ id: 'lengan', nama: 'Lengan', info: (p) => `${Math.round(p.R)} × ${Math.round(p.w)} × ${t} mm; seret untuk memutar`, mesh: [bilah], dof: ['q'] }, { id: 'pena', nama: 'Sumbu Putar', info: 'sumbu Z di titik asal', mesh: [pena, alas] },
      { id: 'dinding', nama: 'Dinding', info: (p) => `muka dalam di x = ${Math.round(p.W)} mm`, mesh: [dinding], pose: (p, q) => q.set(p.W, 0, 0) }],
    skala: { q: 0.6 },
    susun(p) { ganti(bilah, `${p.R}|${p.w}`, () => kotakPadat(0, -p.w / 2, p.R, p.w, t, 0.4)); ganti(dinding, 1, () => { const g = kotakPadat(0, -(opsi.td ?? 50), opsi.lw ?? 10, 2 * (opsi.td ?? 50), 20, 0.4); g.translate(0, 0, -6); return g; }); bilah.rotation.z = p.q * RAD; },
    arah: { iso: [-0.35, -1, 1.5] }, batas: () => ({ min: [-76, -76, -6], max: [122, 76, simbol ? 20 : 116] }), batasTetap: true,
    garis(p, G) { const r = rs(p), L = Array.from({ length: 97 }, (_, i) => [r * Math.cos(i / 48 * Math.PI), r * Math.sin(i / 48 * Math.PI), t + 0.3]).filter((q) => q[0] <= p.W); for (let i = 0; i < L.length - 1; i += 2) if (Math.hypot(L[i][0] - L[i + 1][0], L[i][1] - L[i + 1][1]) < r / 10) G.ruas(L[i], L[i + 1], 'p'); G.putus([0, 0, t + 0.3], [p.W, 0, t + 0.3], 'a', 24); },
    ukuran: (p) => { const c = bebas(p), z = t + 0.3; return [...(c > 0.5 ? [[[rs(p), 0, z], [p.W, 0, z], [0, 0, 0], simbol ? 'c' : `${koma(c, 2)}`, { dy: -15 }]] : []), [[0, 0, z], [p.W, 0, z], [0, -86, 0], simbol ? 'W' : `W = ${Math.round(p.W)}`, { dy: 13 }]]; },
    label(p) { const c = Math.cos(p.q * RAD), s = Math.sin(p.q * RAD), T2 = (x, y) => [x * c - y * s, x * s + y * c, t]; return simbol ? [{ t: 'R', k: 'u', p: T2(p.R / 2, 0) }, { t: 'w', k: 'u', p: T2(p.R, 0), dx: 14, dy: -8 }, { t: 'Dinding', p: [p.W + 5, 50, 14], dy: -14 }] : [{ t: 'Dinding', p: [p.W + 5, 50, 14], dy: -14 }, { t: 'Sumbu Putar', p: [0, 0, t], dx: -46, dy: 16 }]; },
    nilai: (p) => [['√(R² + (w/2)²)', `${koma(rs(p), 3)} mm`], ['c<sub>min</sub> = W − √(…)', `${koma(bebas(p), 3)} mm`, bebas(p) <= 0 ? 'awas' : ''], ['θ*', `${koma(kritis(p), 2)}°`], ['Jarak Saat Ini', `${koma(Math.max(0, kini(p)), 3)} mm`], ['Putaran Penuh', bebas(p) > 0 ? 'Bebas' : 'Tertahan', bebas(p) <= 0 ? 'awas' : '']],
    jalan: simbol ? undefined : { nama: 'Putar Lengan', detik(p, dt) { let q = p.q + (p.arah || 1) * dt * 50; if (q > 180) q -= 360; if (q < -180) q += 360; if (tertahan(p, q)) p.arah = -(p.arah || 1); else p.q = q; } },
    ket: simbol ? 'Titik terjauh dari sumbu adalah sudut ujung lengan, bukan tengah ujungnya. Lingkaran putus-putus adalah lintasan sudut itu. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : (p) => (bebas(p) > 0 ? 'Yang paling dekat ke dinding adalah sudut ujung lengan, saat θ = ±θ*. Menghitung W − R saja memberi jarak bebas yang terlalu besar.' : 'Sudut lengan mencapai dinding sebelum satu putaran selesai, jadi lengan berhenti di sana. Perpendek R atau jauhkan dinding.'),
  });
}

/* Gambar 7: tahap praktik. */
function praktik(host, opsi) {
  const TAHAP = ['Tabrakan', 'Perbaikan', 'Fit Ekstrem', 'Rumah', 'Slot', 'Lengan'], pilih = pilihTombol('i', TAHAP, 'Langkah praktik'), R0 = badanRumah(80, 60, 40, 4, 30, 0), th = 9.7275 * RAD;
  const at = (g, x, y, z = 0) => { g.translate(x, y, z); return g; }, L = kotakPadat(0, -12, 70, 24, 8, 0.4); L.rotateZ(th);
  const grup = [[mesh(kotakPadat(0, 0, 57.5, 45, 28, 0.3), baja()), mesh(kotakPadat(60, 0, 47.5, 45, 28, 0.3), kuning()), mesh(kotakPadat(57.52, 0, 2.46, 45, 28, 0), merah())], [mesh(kotakPadat(0, 0, 59.98, 45, 28, 0.3), baja()), mesh(kotakPadat(60.02, 0, 49.98, 45, 28, 0.3), kuning())],
    [mesh(cincin(6.35, 12, 10), baja()), mesh(silinder(6, 0, 30, 0.4), kuning())], R0.map((g) => mesh(at(g, -40, -30), baja())), [mesh(ekstrusi(berlubang(persegi(-60, -25, 120, 50), obround(0, 0, 64, 18)), 6, 0.4), baja())], [mesh(L, kuning()), mesh(at(kotakPadat(0, -50, 10, 100, 20, 0.4), 100, 0), bajaGelap()), mesh(silinder(1.2, 0, 9.5, 0.2), bajaPutar())]];
  const NAMA = [['Komponen A, B, dan Irisan', '60 × 45 × 28 dan 50 × 45 × 28 mm'], ['Komponen A dan B', 'B di x = 60'], ['Cincin dan Poros', '⌀12 H7/g6, celah diperbesar'], ['Rumah', '80 × 60 × 40 mm'], ['Pelat Berslot', '120 × 50 × 6 mm'], ['Lengan dan Dinding', '70 × 24 × 8 mm; dinding 10 × 100 × 20 mm']];
  const NILAI = [[['Common', '3.150,00 mm³', 'awas'], ['δ·b·h', '2,5 × 45 × 28']], [['Common', '0 mm³'], ['distToShape', '0 (Bersentuhan)']], [['Lubang Maksimum', '⌀12,018'], ['Poros Minimum', '⌀11,983'], ['Celah Radial', '0,0175 mm'], ['c<sub>maks</sub>', '0,035 mm']], [['V Solid', '79.680,00 mm³'], ['Dinding', '4 mm'], ['Dasar', '10 mm']], [['Jarak Tepi e', '19 mm'], ['Batas 1,5·t', '9 mm']], [['θ*', '9,7275°'], ['Jarak Bebas', '28,979 mm'], ['Check Geometry', '0 invalid']]];
  const B = [{ min: [0, -12, 0], max: [112, 45, 44] }, { min: [0, -12, 0], max: [112, 45, 44] }, { min: [-14, -14, 0], max: [14, 14, 34] }, { min: [-50, -42, 0], max: [52, 30, 50] }, { min: [-60, -42, 0], max: [74, 34, 12] }, { min: [-10, -60, 0], max: [112, 52, 26] }];
  return peraga(host, opsi, {
    aria: 'Peraga 3D tahap praktik audit satu dokumen', p: { i: 0 }, geseran: [{ n: 'i', min: 0, max: 5, langkah: 1 }], lantai: -0.2,
    benda: grup.map((m, i) => ({ id: `g${i}`, nama: NAMA[i][0], info: NAMA[i][1], mesh: m, tampil: (p) => p.i === i })),
    arah: { iso: [0.5, -1, 0.95] }, batas: (p) => B[p.i],
    ukuran: (p) => [[[[0, 0, 0], [57.5, 0, 0], [0, -10, 0], 'x = 57,5', { dy: 13 }], [[57.5, 0, 28], [60, 0, 28], [0, 0, 8], '2,5', { dy: -13 }]], [[[0, 0, 0], [60, 0, 0], [0, -10, 0], 'x = 60', { dy: 13 }]], [[[-12, 0, 0], [-12, 0, 10], [-3, 0, 0], '10', { dx: -13 }], [[6, 0, 0], [6, 0, 30], [9, 0, 0], '30', { dx: 13 }]],
      [[[-40, -30, 0], [40, -30, 0], [0, -10, 0], '80', { dy: 13 }], [[40, -30, 0], [40, 30, 0], [10, 0, 0], '60', { dx: 13, dy: 7 }], [[-40, -30, 0], [-40, -30, 40], [-8, 0, 0], '40', { dx: -13 }]], [[[-60, -25, 6], [-41, -25, 6], [0, -12, 0], 'e = 19', { dy: 13 }], [[60, -25, 6], [60, 25, 6], [11, 0, 0], '50', { dx: 13 }]], [[[71.02, 0, 8], [100, 0, 8], [0, 0, 0], '28,979', { dy: -15 }], [[0, 0, 8], [100, 0, 8], [0, -58, 0], 'x = 100', { dy: 13 }]]][p.i],
    nilai: (p) => NILAI[p.i], atas: pilih.atas, siap: pilih.siap, perbarui: pilih.perbarui,
    ket: (p) => ['Langkah 1 dan 2: B diletakkan di x = 57,5 sehingga menumpang A. Catat volume Common sebagai nilai sebelum perbaikan.', 'Langkah 3: B digeser ke x = 60. Common kosong dan distToShape nol karena kedua muka bersentuhan.', 'Langkah 4: lubang pada ukuran maksimum dan poros pada ukuran minimum. Celahnya digambar 20 kali lebih besar.', 'Langkah 5: Pad 80 × 60 × 40 lalu Pocket 72 × 52 sedalam 30, berpusat sama supaya dinding rata.', 'Langkah 6: Slot berjarak pusat 64 dan lebar 18, lalu Pocket Through all.', 'Langkah 7: lengan diputar θ* sehingga sudut ujungnya tepat di sumbu X, posisi terdekat ke dinding.'][p.i],
  });
}

/* Bentuk kecil untuk foto Gambar 4, 5, dan 7; ukurannya sama dengan piksel gambar. */
const PROFIL = {
  tajam: [[0, 0], [72, 0], [72, 20], [22, 20], [22, 76], [0, 76]],
  tipis: [[0, 0], [68, 0], [68, 76], [60, 76], [60, 8], [8, 8], [8, 76], [0, 76]],
  tebal: [[0, 0], [68, 0], [68, 76], [52, 76], [52, 8], [40, 8], [16, 40], [16, 76], [0, 76]],
  dinding: [[0, 0], [94, 0], [94, 70], [84, 70], [84, 10], [10, 10], [10, 70], [0, 70]],
  tirus: [[0, 0], [106, 0], [90, 70], [16, 70]],
  undercut: [[0, 0], [114, 0], [114, 70], [84, 70], [84, 42], [30, 42], [30, 70], [0, 70]],
};
function profil(host, opsi) {
  const n = opsi.nama; let g;
  if (n === 'fillet') { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(72, 0); s.lineTo(72, 20); s.lineTo(36, 20); s.absarc(36, 34, 14, -Math.PI / 2, -Math.PI, true); s.lineTo(22, 76); s.lineTo(0, 76); g = ekstrusi(s, 30, 0.8); }
  else if (n === 'tepi') g = ekstrusi(persegi(0, 0, 180, 64, [[20, 32, 13], [120, 32, 13]]), 12, 0.8);
  else if (n === 'lubang') g = ekstrusi(persegi(0, 0, 144, 52, [[48, 26, 14]]), 12, 0.8);
  else if (n === 'irisan') g = kotakPadat(0, 0, opsi.d, opsi.b, opsi.h, 0.4);
  else if (n === 'poros') { g = silinder(17, 0, 96, 1.2); g.rotateX(-Math.PI / 2); }
  else if (n === 'fit') g = ekstrusi(cakram(58, [[0, 0, 36]]), 22, 0.5, 72);
  else g = ekstrusi(poligon(PROFIL[n]), 30, 0.8);
  const m = mesh(g, n === 'irisan' ? merah() : n === 'poros' ? kuning() : baja());
  return peraga(host, opsi, { aria: 'Profil', p: { x: 0 }, geseran: [], benda: [{ id: 'profil', nama: 'Profil', info: '', mesh: n === 'fit' ? [m, mesh(silinder(29, 0, 52), kuning())] : [m] }], batas: () => ({ min: [0, 0, 0], max: [180, 100, 30] }), nilai: () => [], ket: '' });
}

export const pasang = pilihan({ fit, tabrak, rumah, slot, lengan, praktik, profil });
