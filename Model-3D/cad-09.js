/**
 * Peraga 3D Pemodelan CAD Modul 9 (evaluasi hasil FEM): kontur tegangan dan faktor keamanan kantilever, balok tumpuan
 * sederhana, konsentrasi tegangan pelat berlubang, konvergensi mesh, tekuk Euler, dan urutan praktik (mm, N, MPa).
 * Semua nilai dihitung dari rumus di halaman; pembentuk kontur dan mesh memakai cad-08.js.
 */
import { koma, ribuan, ekstrusi, persegi, poligon, silinder, kuning, bajaPutar, mesh, ganti, peraga, pilihan } from './benda.js';
import { E, LEGENDA, balokFem, bajaGelap, faktorTampil, inersia, jepitan, lentur, mukaBalok, panahPadat, pilihTombol, setelLegenda } from './cad-08.js';

const SY = 250, mm = (v) => `${Math.round(v)} mm`, newton = (v) => `${ribuan(v)} N`, mpa = (v, d = 1) => `${koma(v, d)} MPa`;
const sf = (v) => (Number.isFinite(v) ? koma(v, 2) : '∞'), SKALA = ['0 sampai σ Maks', '0 sampai σy (250 MPa)'];

/* Gambar 2 dan 4, Tugas 1 dan 2: kontur lentur kantilever, defleksi, dan faktor keamanan S235. */
function kantilever(host, opsi, simbol) {
  const b = 20, balok = balokFem(), dinding = mesh(jepitan(b, ...(opsi.jepit || [-60, 48])), bajaGelap()), panah = mesh(panahPadat(36), kuning());
  const FM = 1200, X = (p) => (opsi.lurus ? 0 : faktorTampil(FM * p.L ** 3 / (3 * E * inersia(b, p.h)), 44)), y = (p) => (x) => p.F * x * x * (3 * p.L - x) / (6 * E * inersia(b, p.h)), sig = (p) => 6 * p.F * p.L / (b * p.h ** 2);
  const pilih = pilihTombol('w', SKALA, 'Skala warna kontur');
  return peraga(host, opsi, {
    aria: 'Peraga 3D kontur tegangan lentur kantilever dan faktor keamanannya', p: { F: simbol ? 700 : 500, L: 200, h: opsi.h ?? 20, w: 0 }, lantai: -60, simbolDiam: true,
    geseran: [{ n: 'F', label: 'Gaya F', min: 0, max: FM, langkah: 20, teks: newton }, { n: 'L', label: 'Panjang L', min: 120, max: 240, langkah: 5, teks: mm }, { n: 'h', label: 'Tebal h', min: 12, max: 30, langkah: 1, teks: mm }],
    benda: [{ id: 'balok', nama: 'Kantilever S235', info: (p) => `${Math.round(p.L)} × ${b} × ${Math.round(p.h)} mm`, mesh: balok.mesh }, { id: 'dinding', nama: 'Fixed', info: 'muka x = 0', mesh: [dinding] },
      { id: 'panah', nama: 'Force', info: (p) => `${newton(p.F)}; tarik ke bawah untuk menambah gaya`, mesh: [panah], tampil: (p) => p.F > 0, dof: ['F'], pose: (p, q) => q.set(p.L - 5, b / 2, p.h + 0.4 - y(p)(p.L - 5) * X(p)) }],
    skala: { F: 0.033 },
    susun(p) {
      const w = y(p), k = X(p), s = p.w ? sig(p) / SY : p.F ? 1 : 0;
      balok.atur({ muka: mukaBalok(p.L, b, p.h, 48, 4, 8), peta: lentur((x) => -w(x) * k, p.h / 2), nilai: ([x, , z]) => s * (1 - x / p.L) * Math.abs(2 * z / p.h - 1), jaring: mukaBalok(p.L, b, p.h, Math.round(p.L / 5), 4, 4), acak: 0, lebar: 0.2, kunci: [p.F, p.L, p.h, p.w] });
    },
    arah: { iso: [0.55, -1, 0.45] }, batas: () => ({ min: [-18, -14, -56], max: [264, 38, 66] }), batasTetap: true,
    garis(p, G) { const w = y(p), k = X(p); for (let i = 0; i < 40; i += 2) G.ruas([i / 40 * p.L, -0.6, p.h / 2 - w(i / 40 * p.L) * k], [(i + 1) / 40 * p.L, -0.6, p.h / 2 - w((i + 1) / 40 * p.L) * k], 'p'); },
    ukuran(p) { const d = y(p)(p.L) * X(p), L = p.L; return [[[0, -0.5, 0], [L, -0.5, 0], [0, 0, -d - 14], simbol ? 'L' : `L = ${Math.round(L)}`, { dy: 13 }], ...(simbol ? [[[L, b, -d], [L, b, p.h - d], [14, 0, 0], 'h', { dx: 14 }]] : p.F ? [[[L, 0, 0], [L, 0, -d], [14, 0, 0], 'δ', { dx: 14 }]] : [])]; },
    label: (p) => [...(p.F ? [{ t: 'σ Maks', p: [0, 0, p.h], dx: -32 }, { t: simbol ? 'F' : `F = ${newton(p.F)}`, k: 'u', p: [p.L - 5, b / 2, p.h + 36 - y(p)(p.L) * X(p)], dy: -14 }] : []), { t: 'Fixed', p: [-9, b / 2, 48], dy: -12 }],
    nilai: (p) => [['σ Maks = 6FL/(bh²)', mpa(sig(p))], ['SF = 250/σ Maks', sf(SY / sig(p)) + (sig(p) >= SY ? ' Luluh' : ''), sig(p) >= SY ? 'awas' : ''], ['δ = FL³/(3EI)', `${koma(y(p)(p.L), 4)} mm`], ['Lendutan Digambar', `×${X(p)}`]],
    atas: simbol ? LEGENDA : pilih.atas + LEGENDA, siap: pilih.siap, perbarui(p, $) { pilih.perbarui(p, $); setelLegenda($, 'von Mises', '0', simbol ? 'σ Maks' : p.w ? '250 MPa' : mpa(sig(p))); },
    jalan: simbol ? undefined : { nama: 'Naikkan Beban', detik(p, dt) { p.F += dt * 300; if (p.F > FM) p.F = 0; } },
    ket: simbol ? 'Lendutan digambar diperbesar. Warna merah menandai tegangan terbesar di serat terluar jepitan. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : (p) => (p.w ? 'Skala tetap 0 sampai σ<sub>y</sub>: warna langsung menunjukkan seberapa dekat bahan ke titik luluh. Naikkan F sampai bagian di jepitan menjadi merah, lalu baca SF-nya.' : 'Skala otomatis: bagian merah selalu ada walaupun tegangannya kecil. Baca angka maksimumnya, jangan hanya warnanya, lalu bandingkan dengan skala tetap.'),
  });
}

/* Gambar 3 dan Tugas 3: balok sendi–rol berbeban tengah, batas L/250. */
function tumpuan(host, opsi, simbol) {
  const b = 30, balok = balokFem(), R = 9;
  const sendi = ekstrusi(poligon([[-14, -22], [14, -22], [0, 0]]), b + 8, 0); sendi.rotateX(Math.PI / 2); sendi.translate(0, b + 4, 0);
  const rol = silinder(R, 0, b + 8); rol.rotateX(Math.PI / 2); rol.translate(0, b + 4, -R);
  const alas = () => { const g = ekstrusi(persegi(-22, -8, 44, b + 16), 6, 0.4); return g; };
  const a1 = alas(), a2 = alas(); a1.translate(0, 0, -28.2); a2.translate(0, 0, -2 * R - 6.2);
  const mS = mesh(sendi, bajaPutar()), mR = mesh(rol, bajaPutar()), panah = mesh(panahPadat(44, 6), kuning()), FM = 5000;
  const y = (p) => (x) => { const u = Math.min(Math.max(0, x), p.L - x); return p.F * u * (3 * p.L * p.L - 4 * u * u) / (48 * E * inersia(b, p.h)); }, dM = (p) => y(p)(p.L / 2), X = (p) => faktorTampil(FM * p.L ** 3 / (48 * E * inersia(b, p.h)), 60);
  return peraga(host, opsi, {
    aria: 'Peraga 3D balok tumpuan sederhana yang melendut di tengah bentang', p: { F: simbol ? 3000 : 2000, L: 500, h: 20 }, lantai: -28.2, simbolDiam: true,
    geseran: [{ n: 'F', label: 'Gaya F', min: 0, max: FM, langkah: 100, teks: newton }, { n: 'L', label: 'Bentang L', min: 300, max: 600, langkah: 10, teks: mm }, { n: 'h', label: 'Tebal h', min: 15, max: 35, langkah: 1, teks: mm }],
    benda: [{ id: 'balok', nama: 'Balok Baja', info: (p) => `${Math.round(p.L)} × ${b} × ${Math.round(p.h)} mm`, mesh: balok.mesh },
      { id: 'sendi', nama: 'Sendi', info: 'x dan z ditahan', mesh: [mS, mesh(a1, bajaGelap())] }, { id: 'rol', nama: 'Rol', info: 'z ditahan, x bebas', mesh: [mR, mesh(a2, bajaGelap())], pose: (p, q) => q.set(p.L, 0, 0) },
      { id: 'panah', nama: 'Force', info: (p) => `${newton(p.F)} di tengah bentang`, mesh: [panah], tampil: (p) => p.F > 0, dof: ['F'], pose: (p, q) => q.set(p.L / 2, b / 2, p.h + 0.4 - dM(p) * X(p)) }],
    skala: { F: 0.012 },
    susun(p) { const w = y(p), k = X(p); balok.atur({ muka: mukaBalok(p.L, b, p.h, 72, 3, 6), peta: lentur((x) => -w(x) * k, p.h / 2), nilai: ([x, , z]) => (p.F ? 2 * Math.min(x, p.L - x) / p.L * Math.abs(2 * z / p.h - 1) : 0), jaring: mukaBalok(p.L, b, p.h, 2 * Math.round(p.L / 20), 3, 2), acak: 0, lebar: 0.45, kunci: [p.F, p.L, p.h] }); },
    arah: { iso: [0.4, -1, 0.42] }, batas: (p) => ({ min: [-24, -10, -78], max: [p.L + 26, 40, 72] }),
    garis(p, G) { G.putus([0, -0.6, 0], [p.L, -0.6, 0], 'a', 40); },
    ukuran: (p) => [[[0, -8, -28], [p.L, -8, -28], [0, 0, -26], simbol ? 'L' : `L = ${Math.round(p.L)}`, { dy: 13 }], ...(p.F ? [[[p.L / 2 + 40, -0.6, 0], [p.L / 2 + 40, -0.6, -y(p)(p.L / 2 + 40) * X(p)], [0, 0, 0], 'δ', { dx: 13 }]] : [])],
    label: (p) => [...(p.F ? [{ t: simbol ? 'F' : `F = ${newton(p.F)}`, k: 'u', p: [p.L / 2, b / 2, p.h + 44 - dM(p) * X(p)], dy: -14 }] : []), { t: 'Sendi', p: [0, b, p.h], dy: -20 }, { t: 'Rol', p: [p.L, b, p.h], dy: -20 }],
    nilai(p) { const d = dM(p), L = p.L / 250; return [['I = bh³/12', `${ribuan(inersia(b, p.h))} mm⁴`], ['δ = FL³/(48EI)', `${koma(d, 4)} mm`, d > L ? 'awas' : ''], ['Batas L/250', `${koma(L, 2)} mm`], ['Status', d > L ? 'Terlalu Lentur' : 'Memenuhi', d > L ? 'awas' : ''], ['Lendutan Digambar', `×${X(p)}`]]; },
    atas: LEGENDA, perbarui: (p, $) => setelLegenda($, 'von Mises', '0', 'σ Maks'),
    ket: simbol ? 'Lendutan digambar diperbesar. Sendi menahan x dan z, sedangkan rol hanya menahan z. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Lendutan dan tegangan terbesar berada di tengah bentang. Tambah L sedikit demi sedikit: δ naik dengan L³, sedangkan batas L/250 hanya naik sebanding L.',
  });
}

/* ── Pelat berlubang ──────────────────────────────────────────────── */
export const kt = (r) => 3.00 - 3.13 * r + 3.66 * r * r - 1.53 * r ** 3;
/** von Mises di sekitar lubang (solusi Kirsch, tarikan searah x), dibagi nilai di tepi lubang (3S). */
function kirsch(x, y, r) {
  const q = Math.max(r * r, x * x + y * y), k = r * r / q, c = (x * x - y * y) / (x * x + y * y || 1), s = 2 * x * y / (x * x + y * y || 1);
  const a = 0.5 * (1 - k) + 0.5 * (1 - 4 * k + 3 * k * k) * c, t = 0.5 * (1 + k) - 0.5 * (1 + 3 * k * k) * c, u = -0.5 * (1 + 2 * k - 3 * k * k) * s; return Math.sqrt(a * a - a * t + t * t + 3 * u * u) / 3;
}
/** Muka pelat L × W × t dengan lubang jari-jari r di pusat; n ruas per seperempat lubang, nr ruas ke arah luar, nx ruas tiap sisi, nt ruas tebal. */
function mukaPelat(L, W, r, t, n, nr, nx, nt = 1) {
  const cx = L / 2, H = W / 2, th = (u) => -Math.PI / 4 + u * 2 * Math.PI, tan = (u) => H * Math.tan(-Math.PI / 4 + u * Math.PI / 2);
  const o = (a, v) => { const c = Math.cos(a), s = Math.sin(a), m = H / Math.max(Math.abs(c), Math.abs(s)), g = v ** 1.35, q = r + (m - r) * g; return [cx + c * q, H + s * q]; };
  const M = [{ f: (u, v) => [...o(th(1 - u), v), t], nu: 4 * n, nv: nr }, { f: (u, v) => [...o(th(u), v), 0], nu: 4 * n, nv: nr }, { f: (u, v) => [...o(th(1 - u), 0), v * t], nu: 4 * n, nv: nt },
    { f: (u, v) => [cx + tan(u), 0, v * t], nu: n, nv: nt }, { f: (u, v) => [cx + tan(v), W, u * t], nu: nt, nv: n }, { f: (u, v) => [0, H + tan(v), u * t], nu: nt, nv: n }, { f: (u, v) => [L, H + tan(u), v * t], nu: n, nv: nt }];
  if (L > W) for (const x0 of [0, cx + H]) { const d = cx - H;
    M.push({ f: (u, v) => [x0 + u * d, H + tan(v), t], nu: nx, nv: n }, { f: (u, v) => [x0 + v * d, H + tan(u), 0], nu: n, nv: nx }, { f: (u, v) => [x0 + u * d, 0, v * t], nu: nx, nv: nt }, { f: (u, v) => [x0 + v * d, W, u * t], nu: nt, nv: nx }); }
  return M;
}
const muluk = (L, W, r, t) => mukaPelat(L, W, r, t, 24, 22, 14);
/** Mesh berukuran h: kompromi antara ruas di lubang dan ruas di tepi luar. */
const kasar = (L, W, r, t, h) => mukaPelat(L, W, r, t, Math.max(2, Math.round(Math.sqrt(W / h * r * Math.PI / 2 / h))), Math.max(2, Math.round((W / 2 - r) / h)), Math.max(1, Math.round((L - W) / 2 / h)), Math.max(1, Math.round(t / h)));

/* Gambar 6 dan Tugas 4: konsentrasi tegangan. */
function pelat(host, opsi, simbol) {
  const L = 180, t = 5, balok = balokFem(), dinding = mesh(null, bajaGelap()), panah = mesh(panahPadat(44, 6, true), kuning());
  const nom = (p) => p.F / ((p.W - p.d) * t), maks = (p) => kt(p.d / p.W) * nom(p), pilih = pilihTombol('w', SKALA, 'Skala warna kontur');
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat berlubang yang ditarik dengan kontur konsentrasi tegangan', p: { d: simbol ? 18 : 15, W: 60, F: 5000, w: 0 }, lantai: opsi.jepit ? opsi.jepit[0] : -16, simbolDiam: true,
    geseran: [{ n: 'd', label: 'Diameter Lubang d', min: 5, max: 36, langkah: 1, teks: mm }, { n: 'W', label: 'Lebar Pelat W', min: 40, max: 80, langkah: 1, teks: mm }, { n: 'F', label: 'Gaya Tarik F', min: 1000, max: 30000, langkah: 500, teks: newton }],
    rem(p) { p.d = Math.min(p.d, Math.floor(0.6 * p.W)); },
    benda: [{ id: 'balok', nama: 'Pelat S235', info: (p) => `${L} × ${Math.round(p.W)} × ${t} mm, ⌀${Math.round(p.d)}`, mesh: balok.mesh }, { id: 'dinding', nama: 'Fixed', info: 'muka x = 0', mesh: [dinding] },
      { id: 'panah', nama: 'Force', info: (p) => `${newton(p.F)} arah +X`, mesh: [panah], pose: (p, q) => q.set(L + 44.4, p.W / 2, t / 2) }],
    susun(p) {
      const r = p.d / 2, k = p.w ? maks(p) / SY : 1, M = muluk(L, p.W, r, t);
      ganti(dinding, p.W, () => jepitan(p.W, ...(opsi.jepit || [-16, 22]), 16, 10));
      balok.atur({ muka: M, nilai: opsi.polos ? null : ([x, y]) => k * kirsch(x - L / 2, y - p.W / 2, r), jaring: false, kunci: [p.d, p.W, p.F, p.w] });
    },
    arah: { iso: [0.5, -1, 1.05] }, batas: () => ({ min: [-16, -26, -10], max: [236, 90, 48] }), batasTetap: true,
    garis(p, G) {
      if (simbol) return; const r = p.d / 2, c = p.W / 2, z = (q) => t + 36 * (1 + (r / q) ** 2 / 2 + 1.5 * (r / q) ** 4) / 3;   // sebaran σ pada penampang bersih
      for (const s of [1, -1]) { let a = null; for (let i = 0; i <= 14; i++) { const q = r + (c - r) * i / 14, y = c + s * q, k = [L / 2, y, z(q)]; if (i % 7 === 0) G.ruas([L / 2, y, t], k, 'u'); if (a) G.ruas(a, k, 'u'); a = k; } }
    },
    ukuran: (p) => [[[28, 0, t + 0.5], [28, p.W, t + 0.5], [0, 0, 0], 'W'], ...(simbol ? [[[L, 0, 0], [L, 0, t], [10, -8, 0], 't', { dx: 13 }]] : [[[0, 0, 0], [L, 0, 0], [0, -16, 0], `${L}`, { dy: 13 }]])].slice(simbol ? 0 : 1),
    label: (p) => [...(simbol ? [{ t: '⌀d', k: 'u', p: [L / 2, p.W / 2 + p.d / 2, t], dx: 14, dy: -20 }] : [{ t: `σ Maks = ${mpa(maks(p))}`, k: 'u', p: [L / 2, p.W / 2 + p.d / 2, t + 36], dy: -14 }]), { t: simbol ? 'F' : `F = ${newton(p.F)}`, k: 'u', p: [L + 26, p.W / 2, t], dy: 22 }],
    nilai: (p) => [['d/W', koma(p.d / p.W, 3)], ['K<sub>t</sub>', koma(kt(p.d / p.W), 3)], ['σ<sub>nom</sub> = F/((W − d)t)', mpa(nom(p), 2)], ['σ Maks = K<sub>t</sub>·σ<sub>nom</sub>', mpa(maks(p), 2), maks(p) >= SY ? 'awas' : ''], ['SF = 250/σ Maks', sf(SY / maks(p)), maks(p) >= SY ? 'awas' : '']],
    atas: simbol ? LEGENDA : pilih.atas + LEGENDA, siap: pilih.siap, perbarui(p, $) { pilih.perbarui(p, $); setelLegenda($, 'von Mises', '0', simbol ? 'σ Maks' : p.w ? '250 MPa' : mpa(maks(p))); },
    ket: simbol ? 'Tegangan memuncak di tepi lubang yang tegak lurus arah tarik. Pola warnanya dari solusi Kirsch untuk pelat lebar. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Perbesar lubang: K<sub>t</sub> turun, tetapi σ<sub>nom</sub> naik lebih cepat sehingga σ maks tetap membesar. Pagar kuning adalah sebaran σ pada penampang bersih. Pola warna memakai solusi Kirsch yang puncaknya disamakan dengan K<sub>t</sub>·σ<sub>nom</sub>.',
  });
}

/* Gambar 5: konvergensi mesh; angka sama dengan ilustrasi di gambar. */
const KONV = [[8, 900], [4, 3600], [2, 21000], [1, 150000]], S_ANA = kt(0.25) * 5000 / (45 * 5), sKonv = (h) => S_ANA * (1 - 0.15 * (h / 8) ** 1.3);
function konvergensi(host, opsi) {
  const L = opsi.L ?? 100, W = 60, r = 7.5, t = 5, balok = balokFem(), pilih = pilihTombol('i', KONV.map(([h]) => `h = ${h} mm`), 'Ukuran elemen');
  return peraga(host, opsi, {
    aria: 'Peraga 3D mesh pelat berlubang yang makin halus dan tegangan maksimumnya', p: { i: 1 }, geseran: [{ n: 'i', min: 0, max: 3, langkah: 1 }], lantai: -3,
    benda: [{ id: 'balok', nama: 'Mesh Pelat', info: (p) => `ukuran elemen ${KONV[p.i][0]} mm`, mesh: balok.mesh }],
    susun(p) { const h = KONV[p.i][0], M = kasar(L, W, r, t, h), k = sKonv(h) / S_ANA; balok.atur({ muka: M, nilai: ([x, y]) => k * kirsch(x - L / 2, y - W / 2, r), jaring: true, acak: opsi.L ? 0 : 0.1, lebar: [0.45, 0.32, 0.2, 0.11][p.i], kunci: p.i }); },
    arah: { iso: [0.35, -1, 1.5] }, batas: () => ({ min: [0, 0, 0], max: [L, W + 14, t + 24] }), batasTetap: true,
    label: () => [], nilai(p) { const [h, n] = KONV[p.i], s = sKonv(h), u = p.i ? (s / sKonv(KONV[p.i - 1][0]) - 1) * 100 : null; return [['Jumlah Elemen', `± ${ribuan(n)}`], ['σ Maks', mpa(s)], ['Perubahan', u === null ? '—' : `${koma(u, 1)} %`, u === null || u >= 5 ? 'awas' : ''], ['Analitis K<sub>t</sub>·σ<sub>nom</sub>', mpa(S_ANA, 2)]]; },
    atas: pilih.atas + LEGENDA, siap: pilih.siap, perbarui(p, $) { pilih.perbarui(p, $); setelLegenda($, 'von Mises', '0', mpa(S_ANA, 1)); },
    ket: (p) => ['Lubang hanya diwakili beberapa ruas lurus sehingga puncak tegangannya terpotong. Satu mesh saja belum membuktikan apa pun.', 'σ maks naik cukup jauh dari mesh 8 mm, jadi hasilnya masih bergantung pada mesh.', 'Perubahannya sudah di bawah 5 %: hasil mulai konvergen.', 'Elemen bertambah sekitar tujuh kali lipat, tetapi σ maks hampir tidak berubah. Mesh 2 mm sudah cukup.'][p.i],
  });
}

/* Persamaan (5) dan Tugas 5: tekuk Euler kolom sendi–sendi; panjang digambar 0,4 kali. */
function kolom(host, opsi, simbol) {
  const b = 20, Z = 0.4, balok = balokFem(), pena = (z) => { const g = silinder(5, 0, b + 16); g.rotateX(Math.PI / 2); g.translate(0, (b + 16) / 2, z); return g; }, pelatUjung = (z, s) => { const g = ekstrusi(persegi(-s, -s, 2 * s, 2 * s), 8, 0.5); g.translate(0, 0, z); return g; };
  const bawah = [mesh(pena(-5), bajaPutar()), mesh(pelatUjung(-18.1, 26), bajaGelap())], atas = [mesh(pena(5), bajaPutar()), mesh(pelatUjung(10.1, 20), bajaGelap())], panah = mesh(panahPadat(40, 6), kuning());
  const Pcr = (p) => Math.PI ** 2 * E * inersia(b, p.h) / p.L ** 2, tekuk = (p) => { const r = p.P / Pcr(p); return r < 1 ? 0 : 26 * Math.min(1, Math.sqrt(r - 1) * 0.8 + 0.15); };
  return peraga(host, opsi, {
    aria: 'Peraga 3D kolom sendi-sendi yang menekuk ketika beban melewati beban kritis', p: { P: simbol ? 20000 : 10000, L: 500, h: 10 }, lantai: -18.1, simbolDiam: true,
    geseran: [{ n: 'P', label: 'Beban P', min: 0, max: 25000, langkah: 200, teks: newton }, { n: 'L', label: 'Panjang L', min: 300, max: 600, langkah: 10, teks: mm }, { n: 'h', label: 'Tebal h', min: 6, max: 14, langkah: 0.5, teks: (v) => `${koma(v, 1).replace(',0', '')} mm` }],
    benda: [{ id: 'balok', nama: 'Kolom Baja', info: (p) => `${b} × ${koma(p.h, 1).replace(',0', '')} × ${Math.round(p.L)} mm`, mesh: balok.mesh }, { id: 'bawah', nama: 'Sendi Bawah', info: 'x = y = z = 0', mesh: bawah }, { id: 'atas', nama: 'Sendi Atas', info: 'x = y = 0, z bebas', mesh: atas, pose: (p, q) => q.set(0, 0, p.L * Z) },
      { id: 'panah', nama: 'Beban P', info: (p) => newton(p.P), mesh: [panah], tampil: (p) => p.P > 0, dof: ['P'], pose: (p, q) => q.set(0, 0, p.L * Z + 18.6) }],
    skala: { P: 0.002 },
    susun(p) { const a = tekuk(p), H = p.L * Z; balok.atur({ muka: mukaBalok(H, b, p.h, 60, 4, 2), peta: ([x, y, z]) => [p.h / 2 - z + a * Math.sin(Math.PI * x / H), y - b / 2, x], nilai: ([x]) => a / 26 * Math.sin(Math.PI * x / H), jaring: mukaBalok(H, b, p.h, 40, 4, 2), acak: 0, lebar: 0.25, kunci: [p.L, p.h, a] }); },
    arah: { iso: [0.55, -1, simbol ? 0.5 : 0.3] }, batas: () => ({ min: [-44, -26, -18], max: [52, 26, 376] }), batasTetap: true,
    garis(p, G) { if (tekuk(p)) G.putus([0, 0, 0], [0, 0, p.L * Z], 'p', 26); },
    ukuran: (p) => [[[0, -b / 2, 0], [0, -b / 2, p.L * Z], [-36, 0, 0], simbol ? 'L' : `L = ${Math.round(p.L)}`, { dx: simbol ? -12 : -38 }]],
    label: (p) => [...(p.P ? [{ t: simbol ? 'P' : `P = ${newton(p.P)}`, k: 'u', p: [0, 0, p.L * Z + 58], dy: -14 }] : []), ...(tekuk(p) ? [{ t: 'Sumbu Lemah', p: [tekuk(p) + p.h / 2, 0, p.L * Z / 2], dx: 56 }] : [])],
    nilai: (p) => [['P<sub>cr</sub> = π²EI/L²', `${ribuan(Pcr(p))} N`], ['SF Tekuk = P<sub>cr</sub>/P', sf(Pcr(p) / p.P), p.P >= Pcr(p) ? 'awas' : ''], ['σ = P/A', mpa(p.P / (b * p.h))]],
    atas: LEGENDA, perbarui: (p, $) => setelLegenda($, 'Simpangan', '0', 'Terbesar'),
    jalan: simbol ? undefined : { nama: 'Naikkan Beban', detik(p, dt) { p.P += dt * 5000; if (p.P > 25000) p.P = 0; } },
    ket: simbol ? 'Kolom menekuk ke arah tebal h, yaitu sumbu lemahnya. Panjangnya digambar 0,4 kali dan simpangannya hanya ilustrasi. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Naikkan P: kolom tetap lurus sampai P<sub>cr</sub>, lalu menekuk mendadak walaupun σ masih di bawah 250 MPa. Panjang digambar 0,4 kali; simpangan sesudah tekuk hanya ilustrasi karena rumus Euler hanya memberi P<sub>cr</sub>.',
  });
}

/* Gambar 7: tahap praktik; angka mesh dan hasil = yang ditulis pada langkah praktik. */
function praktik(host, opsi) {
  const L = 180, W = 60, r = 7.5, t = 5, TAHAP = ['Pad', 'Pocket', 'Fixed dan Force', 'Mesh 4 mm', 'von Mises', 'Konvergensi'], pilih = pilihTombol('i', TAHAP, 'Langkah praktik'), balok = balokFem();
  const dinding = mesh(jepitan(W, -16, 22, 16, 10), bajaGelap()), panah = mesh(panahPadat(44, 6, true), kuning());
  const NILAI = [[['Shape.Volume', '54.000 mm³']], [['Shape.Volume', '53.116,43 mm³']], [['Fixed', 'muka x = 0'], ['Force', '5.000 N, arah +X']], [['Simpul', '11.972'], ['Elemen Orde 2', '5.843']],
    [['σ Maks CalculiX', '50,5 MPa'], ['K<sub>t</sub>·σ<sub>nom</sub>', '53,83 MPa'], ['Displacement Maks', '0,015 mm']], [['Maximum Size', '1,5 mm'], ['Elemen', '84.696'], ['σ Maks CalculiX', '54,35 MPa'], ['Kesalahan e', '0,97 %'], ['SF = 250/54,35', '4,60']]];
  return peraga(host, opsi, {
    aria: 'Peraga 3D tahap praktik pelat berlubang dari Pad sampai konvergensi', p: { i: 4 }, geseran: [{ n: 'i', min: 0, max: 5, langkah: 1 }], lantai: -16,
    benda: [{ id: 'balok', nama: 'Body', info: `${L} × ${W} × ${t} mm`, mesh: balok.mesh }, { id: 'dinding', nama: 'ConstraintFixed', info: 'muka x = 0', mesh: [dinding], tampil: (p) => p.i >= 2 }, { id: 'panah', nama: 'ConstraintForce', info: '5.000 N arah +X', mesh: [panah], tampil: (p) => p.i >= 2, pose: (p, q) => q.set(L + 44.4, W / 2, t / 2) }],
    susun(p) { const i = p.i, k = [0, 0, 0, 0, 50.5, 54.35][i] / 54.35, J = i === 3 || i === 4 ? 4 : 2; balok.atur({ muka: i ? muluk(L, W, r, t) : mukaBalok(L, W, t, 1, 1, 1), nilai: i >= 4 ? ([x, y]) => k * kirsch(x - L / 2, y - W / 2, r) : null, jaring: i >= 3 && kasar(L, W, r, t, J), acak: 0.1, lebar: i < 5 ? 0.32 : 0.2, kunci: i }); },
    arah: { iso: [0.5, -1, 1.05] }, batas: () => ({ min: [-16, -26, -10], max: [236, 76, 30] }), batasTetap: true,
    ukuran: (p) => (p.i <= 1 ? [[[0, 0, 0], [L, 0, 0], [0, -14, 0], '180', { dy: 13 }], [[L, 0, 0], [L, W, 0], [14, 0, 0], '60', { dx: 14, dy: 6 }], ...(p.i ? [[[0, 0, t], [L / 2, 0, t], [0, 0, 14], '90', { dy: -13 }]] : [[[0, 0, 0], [0, 0, t], [-12, 0, 0], '5', { dx: -10 }]])] : []),
    label: (p) => [...(p.i === 1 ? [{ t: '⌀15', k: 'u', p: [L / 2, W / 2 + 8, t], dx: 26, dy: -26 }] : []), ...(p.i >= 2 ? [{ t: 'F = 5.000 N', k: 'u', p: [L + 26, W / 2, t], dy: 22 }] : [])],
    nilai: (p) => NILAI[p.i],
    atas: pilih.atas + LEGENDA, siap: pilih.siap, perbarui(p, $) { pilih.perbarui(p, $); setelLegenda($, 'von Mises', '0', '54,35 MPa', p.i >= 4); },
    ket: (p) => ['Langkah 1: sketsa 180 × 60 lalu Pad 5 mm.', 'Langkah 1: lingkaran ⌀15 di (90, 30) lalu Pocket Through all. Cocokkan volumenya sebelum membuat Analysis.', 'Langkah 3: Fixed di muka x = 0 dan Force di muka x = 180. Tanpa Direction, gaya mengikuti normal muka.', 'Langkah 4: Element order 2nd, Maximum size 4 mm. Pola rusuk di sini ilustrasi; jumlah simpul dan elemennya dari hasil praktik.', 'Langkah 5: tegangan tertinggi berada di tepi lubang, sisi atas dan bawah. Pola warnanya dari solusi Kirsch.', 'Langkah 6 dan 7: Maximum size 2 mm lalu 1,5 mm. Perubahan terakhir 2,9 % sehingga hasilnya dianggap konvergen.'][p.i],
  });
}

export const pasang = pilihan({ kantilever, tumpuan, pelat, konvergensi, kolom, praktik });
