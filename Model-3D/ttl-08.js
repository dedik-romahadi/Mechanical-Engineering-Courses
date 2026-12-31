/**
 * Peraga 3D Teknik Tenaga Listrik Modul 8 (saluran transmisi): menara kisi, kabel XLPE, konduktor ACSR, rentengan isolator,
 * andongan, dan konduktor berkas. Rumus dan angkanya mengikuti Persamaan (1)–(6), Gambar 1–6, dan tabel modul.
 * Opsi untuk foto render: irisan (konduktor dipotong rata), polos (piring tanpa warna beban), satu (hanya menara kiri).
 */
import { T, PUTAR, koma, ribuan, logam, bajaHitam, perunggu, karet, silinder, kuning, kaca, mesh, ganti, revolusi, peraga, pilihan } from './benda.js';

const SQ3 = Math.sqrt(3), ALFA = 0.00403;
const tepi = (host, x) => (host.clientWidth < 520 ? x : 0);                          // ruang label tambahan di layar ponsel
/** Di layar ponsel hanya baris nilai pilihan yang ditampilkan supaya panelnya tidak menutupi benda. */
const ringkas = (host, baris, buang) => (host.clientWidth < 520 ? baris.filter((_, i) => !buang.includes(i)) : baris);
const galvanis = (o) => logam(0xa9adb2, { roughness: 0.52, ...o }), alum = (o) => logam(0xc4c6ca, { roughness: 0.36, ...o });
const semen = (warna = 0xb9bbbd, o = {}) => new T.MeshPhysicalMaterial({ color: warna, metalness: 0, roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.12, ...o });
const tombol = (nama, data, isi) => `<div class="baris"><span class="grup" role="group" aria-label="${nama}" data-${data}>${isi.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`;
/** Baris tombol: tombol ke-i memasang keadaan daftar[i]; cocok(p, i) menandai yang sedang berlaku. */
const kelompok = (data, daftar, cocok) => ({
  perbarui(p, $) { for (const b of $(`[data-${data}]`)?.children || []) b.setAttribute('aria-pressed', String(cocok(p, Number(b.dataset.i)))); },
  siap(api) { api.$(`[data-${data}]`)?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur(daftar[Number(t.dataset.i)]); }); },
});

/* ── Pembentuk ── */
const kurang = (a, b) => a.map((v, i) => v - b[i]), silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const satuan = (a) => { const p = Math.hypot(...a) || 1; return a.map((v) => v / p); }, titik = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const jadi = (pos, nor) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g; };
/** Menyatukan geometri besar (posisi dan normal) tanpa menyebar larik ke tumpukan panggilan. */
function gabung(daftar) {
  const d = daftar.map((g) => (g.index ? g.toNonIndexed() : g)), n = d.reduce((a, g) => a + g.attributes.position.array.length, 0), pos = new Float32Array(n), nor = new Float32Array(n);
  let i = 0; for (const g of d) { pos.set(g.attributes.position.array, i); nor.set(g.attributes.normal.array, i); i += g.attributes.position.array.length; }
  return jadi(pos, nor);
}
/** Batang bersisi `sisi` sepanjang titik-titik; sisi = 4 dengan `rata` untuk batang siku, atau pipa halus. */
function pipa(ttk, r, sisi = 14, rata = false) {
  const pos = [], nor = [], n = ttk.length; let u = null;
  const cincin = ttk.map((c, i) => {
    const t = satuan(kurang(ttk[Math.min(i + 1, n - 1)], ttk[Math.max(i - 1, 0)]));
    if (!u) u = satuan(silang(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    u = satuan(u.map((v, k) => v - titik(u, t) * t[k])); const w = silang(t, u);
    return { c, t, d: Array.from({ length: sisi }, (_, j) => { const a = (j + 0.5) / sisi * PUTAR; return u.map((v, k) => v * Math.cos(a) + w[k] * Math.sin(a)); }) };
  });
  const di = (q, j) => q.c.map((v, k) => v + r * q.d[j][k]);
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < sisi; j++) {
    const a = cincin[i], b = cincin[i + 1], l = (j + 1) % sisi, m = rata ? satuan(a.d[j].map((v, k) => v + a.d[l][k])) : null;
    for (const [q, k] of [[a, j], [a, l], [b, l], [a, j], [b, l], [b, j]]) { pos.push(...di(q, k)); nor.push(...(m || q.d[k])); }
  }
  for (const [q, s] of [[cincin[0], -1], [cincin[n - 1], 1]]) for (let j = 0; j < sisi; j++) {
    const l = (j + 1) % sisi; for (const v of [q.c, di(q, s > 0 ? j : l), di(q, s > 0 ? l : j)]) { pos.push(...v); nor.push(...q.t.map((x) => x * s)); }
  }
  return jadi(pos, nor);
}
const siku = (a, b, w) => pipa([a, b], w * 0.707, 4, true);
/** Garis pusat kawat terpilin: jari-jari R, langkah pilin `lay` (tanda = arah), dari x0 ke x1. */
const heliks = (R, fase, lay, x0, x1, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n, a = fase + x / lay * PUTAR; return [x, R * Math.cos(a), R * Math.sin(a)]; });
const lapis = (jumlah, R, r, lay, x0, x1, sisi = 14, ruas = 26) => gabung(Array.from({ length: jumlah }, (_, i) => pipa(heliks(R, i / jumlah * PUTAR, lay, x0, x1, ruas), r, sisi)));
const keX = (g) => { g.rotateY(Math.PI / 2); return g; };                     // benda putar sumbu Z → sumbu X
/** Isolator piring baku 146 × 255 mm: [tudung logam, cangkang keramik, pasak], sumbu Z, titik gantung atas z = 0, skala s satuan/mm. */
const PIRING = {
  tudung: [[0, -78], [44, -78], [50, -70], [50, -48], [40, -30], [28, -22], [22, -4], [0, -4]],
  cangkang: [[0, -112], [16, -112], [30, -100], [44, -100], [48, -118], [56, -118], [60, -100], [78, -100], [82, -114], [90, -114], [94, -98], [112, -98], [120, -108], [127.5, -106], [126, -96], [104, -80], [70, -69], [51, -66], [51, -72], [0, -72]],
  pasak: [[0, -150], [13, -150], [13, -146], [9, -140], [9, -111], [0, -111]],
};
const bagianPiring = (nama, s, ruas) => revolusi(PIRING[nama].map(([r, z]) => [r * s, z * s]), PUTAR, ruas);

/**
 * Menara kisi baja siku (satuan meter × s): badan mengecil sampai pinggang, lalu lurus sampai lengan teratas dan puncak kawat tanah.
 * lengan: [[z, sisi (+1/−1), jarak ujung dari sumbu], …] ke arah sumbu X.
 */
function menaraKisi({ dasar, atas, pinggang, lengan, tebal, puncak, tinggi, w }, s) {
  const g = [], B = (a, b, k = 1) => g.push(siku(a.map((v) => v * s), b.map((v) => v * s), w * k * s));
  const lebar = (z) => (z < pinggang ? dasar + (atas - dasar) * z / pinggang : atas), sudut = (z) => { const q = lebar(z); return [[-q, -q, z], [q, -q, z], [q, q, z], [-q, q, z]]; };
  const lantai = [0]; while (lantai[lantai.length - 1] < pinggang - 0.6 * lebar(lantai[lantai.length - 1])) lantai.push(Math.min(pinggang, lantai[lantai.length - 1] + Math.max(1.5, 1.9 * lebar(lantai[lantai.length - 1]))));
  lantai[lantai.length - 1] = pinggang; const ruasAtas = Math.max(2, Math.round((puncak - pinggang) / (2 * atas))); for (let i = 1; i <= ruasAtas; i++) lantai.push(pinggang + (puncak - pinggang) * i / ruasAtas);
  for (let i = 0; i + 1 < lantai.length; i++) {
    const a = sudut(lantai[i]), b = sudut(lantai[i + 1]);
    for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; B(a[k], b[k], 1.7); B(a[k], b[l]); B(a[l], b[k]); if (i) B(a[k], a[l]); }
  }
  const p = sudut(puncak); for (let k = 0; k < 4; k++) { B(p[k], p[(k + 1) % 4]); B(p[k], [0, 0, tinggi], 1.3); }
  for (const [z, sisi, x] of lengan) {
    const u = [sisi * x, 0, z], a = [[sisi * atas, -atas, z], [sisi * atas, atas, z]], c = a.map(([q, y]) => [q, y, z + tebal]), di = (v, t) => v.map((q, i) => q + (u[i] - q) * t);
    for (const v of a) B(v, u, 1.4); for (const v of c) B(v, u, 1.2); B(a[0], a[1]); B(c[0], c[1]);
    for (const t of [0.33, 0.66]) { B(di(a[0], t), di(a[1], t)); for (const k of [0, 1]) B(di(a[k], t), di(c[k], t)); }
    for (const [t0, t1] of [[0, 0.33], [0.33, 0.66]]) { B(di(a[0], t0), di(a[1], t1)); for (const k of [0, 1]) B(di(c[k], t0), di(a[k], t1)); }
  }
  return gabung(g);
}
const tapak = (q, s) => gabung([[-q, -q], [q, -q], [q, q], [-q, q]].map(([x, y]) => { const g = silinder(0.55 * s, -0.2, 0.5 * s, 0.4); g.translate(x * s, y * s, 0); return g; }));
/** Rentengan sederhana untuk pandangan jauh: n piring sepanjang p (satuan gambar), puncak di z = 0. */
const rantai = (n, p, r) => { const d = p / n, q = []; for (let i = 0; i < n; i++) q.push([r * 0.3, -d * i - d * 0.1], [r, -d * i - d * 0.55], [r * 0.95, -d * i - d * 0.7], [r * 0.25, -d * i - d * 0.72]); return revolusi([[0, -p], ...[...q].reverse(), [0, 0]], PUTAR, 20); };

/* Gambar 1: menara SUTT dan SUTET. Jarak dan jumlah dari tabel isolator dan tabel kelas saluran. */
const KELAS = [
  { v: 70, kelas: 'SUTT', kond: 1, piring: '5–6', n: 6, rentang: 0.9, jarak: 1.0, tinggi: '22–28 m', H: 25, langkah: 2.8 },
  { v: 150, kelas: 'SUTT', kond: 1, piring: '10–12', n: 11, rentang: 1.7, jarak: 1.6, tinggi: '30–40 m', H: 35, langkah: 4.4 },
  { v: 275, kelas: 'SUTET', kond: 2, piring: '16–18', n: 17, rentang: 2.7, jarak: 2.5, tinggi: '40–50 m', H: 45, langkah: 6.6 },
  { v: 500, kelas: 'SUTET', kond: 4, piring: '24–26', n: 25, rentang: 3.9, jarak: 3.8, tinggi: '50–70 m', H: 60, langkah: 9.6 },
];
function menara(host, opsi, simbol) {
  const S = 5, badan = mesh(null, galvanis()), pondasi = mesh(null, new T.MeshStandardMaterial({ color: 0x6d6e70, roughness: 0.9, metalness: 0 })), iso = mesh(null, semen(0xd6d3cc)), kabel = mesh(null, kuning({ roughness: 0.4 })), tanah = mesh(null, bajaHitam());
  const bentuk = (p) => { const k = KELAS[p.k], a = 0.55 + k.H * 0.012, x = a + k.jarak + 0.5, z0 = k.H - p.t - 2 * k.langkah; return { ...k, a, x, lengan: [0, 1, 2].map((i) => z0 + i * k.langkah), dasar: k.H * 0.075 }; };
  const sudut = (p) => { const b = bentuk(p); return Math.atan2(b.x, p.t + b.rentang) * 180 / Math.PI; }, rugi = (v) => { const I = 300e6 / (SQ3 * v * 1e3 * 0.9); return 3 * I * I * 9.6 / 1e6; };
  const kel = kelompok('kelas', KELAS.map((_, k) => ({ k, t: [4, 5, 5.5, 7][k] })), (p, i) => p.k === i);
  return peraga(host, opsi, {
    aria: 'Peraga 3D menara transmisi kisi dua sirkit dengan rentengan isolator, konduktor, dan kawat tanah', p: { k: opsi.k ?? 1, t: 5 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 't', label: 'Puncak di Atas Lengan', min: 2, max: 10, langkah: 0.5, teks: (v) => `${koma(v, 1)} m` }, { n: 'k', min: 0, max: 3, langkah: 1, tampil: () => false }],
    benda: [{ id: 'menara', nama: 'Menara Kisi', info: (p) => `baja siku galvanis, tinggi khas ${KELAS[p.k].tinggi}`, mesh: [badan] }, { id: 'tapak', nama: 'Pondasi', info: 'empat tapak beton', mesh: [pondasi] },
      { id: 'isolator', nama: 'Rentengan Isolator', info: (p) => `${KELAS[p.k].piring} piring, panjang ${koma(KELAS[p.k].rentang, 1)} m`, mesh: [iso] },
      { id: 'konduktor', nama: 'Konduktor Fasa', info: (p) => (KELAS[p.k].kond > 1 ? `berkas ${KELAS[p.k].kond} sub-konduktor per fasa` : 'satu konduktor per fasa'), mesh: [kabel] },
      { id: 'tanah', nama: 'Kawat Tanah', info: 'memayungi konduktor dari petir', mesh: [tanah] }],
    susun(p) {
      const b = bentuk(p), k = [p.k, p.t], y = 1.3 * b.langkah * S, r = 0.16 + 0.05 * p.k;
      ganti(badan, k, () => menaraKisi({ dasar: b.dasar, atas: b.a, pinggang: b.lengan[0] - 0.4 * b.langkah, tebal: b.langkah * 0.32, puncak: b.lengan[2] + b.langkah * 0.32, tinggi: b.H, w: 0.11 + b.H * 0.0013, lengan: b.lengan.flatMap((z) => [[z, 1, b.x], [z, -1, b.x]]) }, S));
      ganti(pondasi, p.k, () => tapak(b.dasar, S));
      const semua = (f) => gabung(b.lengan.flatMap((z) => [1, -1].flatMap((s) => f(s * b.x * S, (z - 0.12) * S))));
      ganti(iso, k, () => semua((x, z) => { const g = rantai(b.n, b.rentang * S, 0.62 + 0.05 * p.k); g.translate(x, 0, z); return [g]; }));
      const d = 0.225 * S, letak = b.kond === 4 ? [[-d, -d], [d, -d], [d, d], [-d, d]] : b.kond === 2 ? [[-d, 0], [d, 0]] : [[0, 0]];
      ganti(kabel, k, () => semua((x, z) => letak.map(([dx, dz]) => pipa([[x + dx, -y, z - b.rentang * S - (b.kond === 4 ? d : 0) + dz - r], [x + dx, y, z - b.rentang * S - (b.kond === 4 ? d : 0) + dz - r]], r, 10))));
      ganti(tanah, k, () => pipa([[0, -y, b.H * S + 0.2], [0, y, b.H * S + 0.2]], 0.16, 10));
    },
    arah: { iso: [0.5, -1, 0.2] }, batas: (p) => { const b = bentuk(p), x = (b.x + 3) * S; return { min: [-x - b.H * 1.6 + tepi(host, b.H), -b.dasar * S, 0], max: [x + 30 + tepi(host, b.H * 0.6), b.dasar * S, (b.H + 2) * S + tepi(host, b.H * 3.6)] }; },
    garis(p, G) { const b = bentuk(p), z = (b.lengan[2] - 0.12 - b.rentang) * S; for (const s of [1, -1]) G.putus([0, 0, b.H * S], [s * b.x * S, 0, z], sudut(p) <= 30 ? 'p' : 'm', 16); },
    ukuran: (p) => { const b = bentuk(p); return [[[b.dasar * S, 0, 0], [b.dasar * S, 0, b.H * S], [(b.x - b.dasar + 2.4) * S, 0, 0], `H = ${b.H} m`, { dx: 34 }]]; },
    label: (p) => { const b = bentuk(p), z = (b.lengan[0] - b.rentang) * S; return [{ t: 'Kawat Tanah', p: [0, 0, b.H * S], dy: -16 }, { t: 'Konduktor', k: 'u', p: [-b.x * S, 0, z], dy: 20, dx: -10 }]; },
    nilai: (p) => { const k = KELAS[p.k], P = rugi(k.v), a = sudut(p); return ringkas(host, [['Kelas', `${k.kelas} ${k.v} kV`], ['Konduktor/Fasa', String(k.kond)], ['Piring/Rentengan', k.piring], ['Tinggi Khas', k.tinggi], ['Sudut Perisai', `${koma(a, 1)}° ${a <= 30 ? '✓' : '✗'}`, a <= 30 ? '' : 'awas'], ['Rugi*', `${koma(P, 1)} MW`]], [0, 3]); },
    atas: tombol('Tegangan saluran', 'kelas', KELAS.map((k) => `${k.v} kV`)), ...kel,
    ket: '* Rugi 300 MW sejauh 120 km pada R = 9,6 Ω (Persamaan 1). Pilih tegangan: menara, rentengan, dan berkas membesar, sedangkan rugi turun. Turunkan puncak sampai sudut perisai kawat tanah melewati 30°. Bentuk menara khas; tebal konduktor diperbesar.',
  });
}

/* Gambar 1 kolom ketiga: kabel tanah XLPE satu inti, dikupas bertingkat. */
function kabel(host, opsi) {
  const S = 1.5, RHO = 17.2, X = [0, 70, 112, 138, 172, 194, 244].map((v) => v * S);
  const dK = (p) => Math.sqrt(4 * p.A / (Math.PI * 0.9)), lapisan = (p) => { const k = dK(p) / 2; return [k, k + 1.5, k + 19.5, k + 21, k + 23, k + 28].map((v) => v * S); };
  const tabung = (r0, r1, a, b) => keX(revolusi([[r0, a], [r1 - 0.6, a], [r1, a + 0.6], [r1, b - 0.6], [r1 - 0.6, b], [r0, b]], PUTAR, 88));
  const M = { jaket: mesh(null, karet({ color: 0x232325, roughness: 0.6 })), layar: mesh(null, perunggu({ color: 0xb87345 })), semi2: mesh(null, karet({ color: 0x101011, roughness: 0.45 })), isolasi: mesh(null, new T.MeshPhysicalMaterial({ color: 0xe6e2d6, metalness: 0, roughness: 0.35, clearcoat: 0.4 })), semi1: mesh(null, karet({ color: 0x101011, roughness: 0.45 })), inti: mesh(null, perunggu({ color: 0xc47a48, roughness: 0.3 })) };
  const R = (p) => RHO / p.A;
  return peraga(host, opsi, {
    aria: 'Peraga 3D kabel tanah XLPE 150 kV satu inti yang dikupas bertingkat', p: { A: 1000, I: 600 }, lantai: -70, simbolDiam: true,
    geseran: [{ n: 'A', label: 'Penampang Tembaga A', min: 630, max: 2000, langkah: 10, teks: (v) => `${ribuan(v)} mm²` }, { n: 'I', label: 'Arus I', min: 200, max: 1000, langkah: 50, teks: (v) => `${ribuan(v)} A` }],
    benda: [{ id: 'jaket', nama: 'Selubung Luar PE', info: 'melindungi dari air tanah dan gesekan', mesh: [M.jaket] }, { id: 'layar', nama: 'Layar Tembaga', info: 'ditanahkan; membatasi medan listrik di dalam kabel', mesh: [M.layar] }, { id: 'semi2', nama: 'Lapisan Semikonduktor Luar', info: 'meratakan medan di permukaan isolasi', mesh: [M.semi2] },
      { id: 'isolasi', nama: 'Isolasi XLPE', info: 'isolasi padat pengganti udara dan rentengan', mesh: [M.isolasi] }, { id: 'semi1', nama: 'Lapisan Semikonduktor Dalam', info: 'meratakan medan di permukaan konduktor', mesh: [M.semi1] }, { id: 'inti', nama: 'Konduktor Tembaga', info: (p) => `${ribuan(p.A)} mm², ⌀${koma(dK(p), 1)} mm`, mesh: [M.inti] }],
    susun(p) {
      const [k, a, b, c, d, e] = lapisan(p);
      ganti(M.jaket, p.A, () => tabung(d, e, X[0], X[1])); ganti(M.semi2, p.A, () => tabung(b, c, X[0] + 1, X[3])); ganti(M.isolasi, p.A, () => tabung(a, b, X[0] + 1, X[4])); ganti(M.semi1, p.A, () => tabung(k, a, X[0] + 1, X[5]));
      ganti(M.layar, p.A, () => { const n = 40, r = (d - c) / 2; return gabung([lapis(n, c + r, r * 0.98, 900, X[0] + 1, X[2], 8, 9)]); });
      ganti(M.inti, p.A, () => { const n = 24, r = k * Math.sin(Math.PI / n) / (1 + Math.sin(Math.PI / n)); return gabung([keX(silinder(k - r, X[0] + 1, X[6] - X[0] - 2)), lapis(n, k - r, r * 0.99, 620, X[0] + 1, X[6], 10, 18)]); });
    },
    arah: { iso: [0.75, -1, 0.5] }, batas: () => ({ min: [-6, -82, -70], max: [X[6] + 34, 82, 150 + tepi(host, 60)] }), batasTetap: true,
    ukuran: (p) => { const k = lapisan(p)[0]; return [[[X[6], 0, -k], [X[6], 0, k], [18, 0, 0], `⌀${koma(dK(p), 1)}`, { dx: 34 }]]; },
    label: (p) => { const r = lapisan(p); return [{ t: 'Isolasi XLPE', p: [(X[3] + X[4]) / 2, 0, r[2]], dy: -18 }, { t: 'Tembaga', k: 'u', p: [(X[5] + X[6]) / 2, 0, r[0]], dy: -18 }, { t: 'Selubung', p: [(X[0] + X[1]) / 2, 0, r[5]], dy: -14 }]; },
    nilai: (p) => [['R₂₀ = 1.000ρ/A', `${koma(R(p), 4)} Ω/km`], ['R₂₀ ACSR 240', '0,1175 Ω/km'], ['Rugi I²R Kabel', `${koma(p.I ** 2 * R(p) / 1000, 2)} kW/km`], ['Rugi I²R ACSR', `${koma(p.I ** 2 * 0.1175 / 1000, 2)} kW/km`]],
    ket: 'Kabel tanah menggantikan jarak udara dan rentengan dengan isolasi padat. Ubah A: rugi per fasa pada suhu 20 °C turun sebanding 1/A. Tebal lapisan khas kabel 150 kV, hanya ilustrasi; geser kursor ke tiap lapisan untuk membaca namanya.',
  });
}

/* Gambar 3: konduktor ACSR 240/40 (Hawk): 26 kawat aluminium 3,44 mm pada inti baja 7 × 2,67 mm = 242/39 mm², ⌀21,8 mm. */
function konduktor(host, opsi) {
  const S = 4, dA = 3.44, dB = 2.67, R1 = 1.5 * dB + dA / 2, R2 = R1 + dA, X = opsi.irisan ? [0, 0.4, 0.4, 0.4] : [0, 40, 56, 72], pj = (R, x1, n, r, lay, sisi) => lapis(n, R * S, r * S, lay * S, 0, x1 * S, sisi);
  const luar = mesh(pj(R2, X[1], 16, dA / 2, 240, 16), alum()), dalam = mesh(pj(R1, X[2], 10, dA / 2, -185, 16), alum()), inti = mesh(gabung([pipa([[0, 0, 0], [X[3] * S, 0, 0]], dB / 2 * S, 16), pj(dB, X[3], 6, dB / 2 * 0.995, 200, 16)]), logam(0x74777c, { roughness: 0.44 }));
  const R20 = 28.2 / 240, RT = (p) => R20 * (1 + ALFA * (p.T - 20)), rac = (p) => 1.02 * RT(p);
  return peraga(host, opsi, {
    aria: 'Peraga 3D konduktor ACSR 240/40 yang lapisannya dikupas sampai inti baja', p: { T: 75, I: 600 }, lantai: -46, simbolDiam: true,
    geseran: [{ n: 'T', label: 'Suhu Konduktor T', min: 20, max: 90, langkah: 1, teks: (v) => `${Math.round(v)} °C` }, { n: 'I', label: 'Arus I', min: 100, max: 900, langkah: 25, teks: (v) => `${Math.round(v)} A` }],
    benda: [{ id: 'luar', nama: 'Lapisan Aluminium Luar', info: '16 kawat; arus bolak-balik memusat di sini (efek kulit)', mesh: [luar] }, { id: 'dalam', nama: 'Lapisan Aluminium Dalam', info: '10 kawat, dipilin berlawanan arah', mesh: [dalam] }, { id: 'inti', nama: 'Inti Baja', info: '7 kawat; memikul gaya tarik', mesh: [inti] }],
    arah: { iso: [0.8, -1, 0.5] }, batas: () => ({ min: [-8, -50, -46], max: [X[3] * S + 26, 50, 118 + tepi(host, 60)] }), batasTetap: true,
    ukuran: () => [[[0, 0, -10.9 * S], [0, 0, 10.9 * S], [-14, 0, 0], '⌀21,8', { dx: -26 }]],
    label: () => [{ t: 'Inti Baja', k: 'u', p: [(X[2] + X[3]) / 2 * S, 0, 1.5 * dB * S], dy: -18 }, { t: 'Aluminium', p: [X[1] / 2 * S, 0, 10.9 * S], dy: -14 }],
    nilai: (p) => { const a = p.I <= 600; return ringkas(host, [['R₂₀', `${koma(R20, 4)} Ω/km`], [`R pada ${Math.round(p.T)} °C`, `${koma(RT(p), 4)} Ω/km`], ['R<sub>ac</sub> = 1,02 R', `${koma(rac(p), 4)} Ω/km`], ['Rugi I²R<sub>ac</sub>', `${koma(p.I ** 2 * rac(p) / 1000, 1)} kW/km`], ['Batas 600 A', a ? '✓' : '✗ Terlampaui', a ? '' : 'awas'], ['Daya 150 kV', `${koma(SQ3 * 150 * p.I * 0.95 / 1000, 0)} MW`]], [0, 1]); },
    jalan: { nama: 'Panaskan', detik(p, dt) { p.T += dt * 12; if (p.T >= 90) p.T = 20; } },
    ket: 'Naikkan suhu dari 20 ke 75 °C: resistansi bertambah 22 %, sama dengan contoh Persamaan (2). Rugi dihitung per fasa; daya tiga fasa memakai faktor daya 0,95. Dua lapisan aluminium dipilin berlawanan arah supaya konduktor tidak memuntir saat ditarik.',
  });
}

/* Gambar 4: rentengan isolator piring. Piring 1 terjauh dari konduktor (dekat lengan menara), sesuai Persamaan (3). */
function isolator(host, opsi) {
  const S = 0.2, LANGKAH = 146 * S, N = 12, X0 = 40, dist = (n, k) => { const V = [1]; for (let m = 1; m < n; m++) V.push((1 + k) * V[m - 1] + k * V.slice(0, m - 1).reduce((a, b) => a + b, 0)); return V; };
  const tegangan = (p) => { const V = dist(p.n, p.k), s = V.reduce((a, b) => a + b, 0), f = p.V / SQ3; return V.map((v) => v / s * f); };
  const g = Object.fromEntries(Object.keys(PIRING).map((n) => [n, bagianPiring(n, S, 64)])), abu = new T.Color(0x8f959c), panas = new T.Color(0xffb000), galv = bajaHitam({ color: 0x777a7f });
  const piring = Array.from({ length: N }, (_, i) => ({ cangkang: mesh(g.cangkang, semen(0x8f959c)), i }));
  const arm = mesh(gabung([...[-9, 9].map((y) => siku([-36, y, 9], [70, y, 9], 5)), ...[-32, 0, 32, 64].map((x, i, a) => siku([x, -9, 9], [a[i + 1] ?? x, 9, 9], 2.6)), siku([0, -9, 9], [0, 9, 9], 5), pipa([[0, 0, 8], [0, 0, -1]], 2.2, 14)]), galvanis());
  const jepit = mesh(gabung([pipa([[0, 0, 0], [0, 0, -14]], 2.2, 14), pipa([[0, -15, -15.5], [0, -8, -18.6], [0, 8, -18.6], [0, 15, -15.5]], 4.6, 18)]), bajaHitam()), kond = mesh(pipa([[0, -78, -18.2], [0, 78, -18.2]], 3, 18), kuning({ roughness: 0.4 }));
  const bawah = (p) => -p.n * LANGKAH, U = (p) => 170 / Math.max(...tegangan(p)), bar = (p, i) => { const v = tegangan(p)[i], z = -(i + 0.62) * LANGKAH; return [[X0, 0, z], [X0 + v * U(p) * 0.55, 0, z]]; };
  return peraga(host, opsi, {
    aria: 'Peraga 3D rentengan isolator piring dengan pembagian tegangan tiap piring', p: { n: opsi.n ?? 5, k: 0.11, V: 150 }, lantai: -480, simbolDiam: true,
    geseran: [{ n: 'n', label: 'Jumlah Piring n', min: 3, max: N, langkah: 1, teks: (v) => String(Math.round(v)) }, { n: 'k', label: 'Rasio Kapasitansi k', min: 0.02, max: 0.3, langkah: 0.01, teks: (v) => koma(v, 2) }, { n: 'V', label: 'Tegangan Saluran', min: 70, max: 500, langkah: 5, teks: (v) => `${Math.round(v)} kV` }],
    benda: [{ id: 'lengan', nama: 'Lengan Menara', info: 'ditanahkan, 0 V', mesh: [arm] },
      ...piring.map(({ cangkang, i }) => ({ id: `p${i + 1}`, nama: `Piring ${i + 1}`, info: (p) => { const v = tegangan(p); return i < v.length ? `${koma(v[i], 2)} kV, ${koma(v[i] / (p.V / SQ3) * 100, 1)} % tegangan fasa` : ''; }, mesh: [cangkang, mesh(g.tudung, galv), mesh(g.pasak, galv)], tampil: (p) => i < p.n, pose: (p, pos) => pos.set(0, 0, -i * LANGKAH) })),
      { id: 'klem', nama: 'Klem Gantung', info: 'memegang konduktor', mesh: [jepit], pose: (p, pos) => pos.set(0, 0, bawah(p)) }, { id: 'konduktor', nama: 'Konduktor Fasa', info: (p) => `${koma(p.V / SQ3, 1)} kV terhadap tanah`, mesh: [kond], pose: (p, pos) => pos.set(0, 0, bawah(p)) }],
    susun(p) { const v = tegangan(p), r = p.V / SQ3 / p.n; for (const { cangkang, i } of piring) if (opsi.polos) cangkang.material.color.set(0xb9b6ae); else if (i < p.n) cangkang.material.color.copy(abu).lerp(panas, Math.min(1, Math.max(0, (v[i] / r - 0.6) / 0.95))); },
    arah: { iso: [0.32, -1, 0.16] }, batas: (p) => ({ min: [-112 + tepi(host, 60), -40, bawah(p) - 30], max: [204 + tepi(host, 40), 40, 52 + tepi(host, 0.5 * -bawah(p))] }),
    garis(p, G) { const v = tegangan(p); v.forEach((_, i) => { const [a, b] = bar(p, i); G.ruas(a, b, i === p.n - 1 ? 'u' : 'p'); G.ruas([X0, 0, a[2] - 5], [X0, 0, a[2] + 5], 'a'); }); const x = X0 + p.V / SQ3 / p.n * U(p) * 0.55; G.putus([x, 0, 0], [x, 0, bawah(p)], 'a', 5 * p.n); },
    label: (p) => { const v = tegangan(p), L = (i) => ({ t: `${i + 1}: ${koma(v[i], 2)} kV`, k: i === p.n - 1 ? 'u' : '', p: [X0 + 100, 0, bar(p, i)[0][2]], dx: 44 }); return [L(p.n - 1), L(0), ...v.map((_, i) => i).slice(1, -1).map(L), { t: 'Lengan Menara', p: [44, 0, 14], dy: -14 }, { t: 'Konduktor', k: 'u', p: [0, -78, bawah(p) - 18], dx: -52 }]; },
    nilai: (p) => { const v = tegangan(p), f = p.V / SQ3, m = Math.max(...v); return ringkas(host, [['Tegangan Fasa', `${koma(f, 1)} kV`], ['Rata-Rata', `${koma(f / p.n, 2)} kV`], ['V<sub>maks</sub>', `${koma(m, 2)} kV`], ['Bagiannya', `${koma(m / f * 100, 1)} %`], ['Efisiensi η', `${koma(f / (p.n * m) * 100, 1)} %`]], [0, 2]); },
    ket: 'Piring diberi nomor dari lengan menara; piring terakhir memegang konduktor. Panjang garis menunjukkan tegangan tiap piring dan garis putus-putus rata-ratanya. Kecilkan k (pengaruh cincin perata): pembagian menjadi rata. Tambah n: tegangan tiap piring turun, tetapi efisiensinya ikut turun.',
  });
}

/* Gambar 5: andongan. Arah mendatar 1 satuan/m, arah tegak 5 satuan/m. */
function andongan(host, opsi) {
  const V = 5, W = 9, ISO = 1.7, Y = 3.6, S = (p) => W * p.L * p.L / (8 * p.T * 1000), bebas = (p) => p.H - S(p);
  const kisi = mesh(null, galvanis()), kondA = mesh(null, kuning({ roughness: 0.4 })), kondB = mesh(null, alum()), tanah = mesh(null, bajaHitam()), iso = mesh(null, semen(0xd6d3cc));
  const lengkung = (p, y, z, s) => Array.from({ length: 41 }, (_, i) => { const u = i / 40; return [u * p.L, y, (z - 4 * s * u * (1 - u)) * V]; });
  const satu = (H) => { const z = H + ISO, g = menaraKisi({ dasar: 2.4, atas: 0.8, pinggang: z - 1.6, tebal: 1.4, puncak: z + 4.2 + 1.4, tinggi: z + 9, w: 0.17, lengan: [[z, 1, Y], [z, -1, Y], [z + 4.2, 1, Y]] }, V); g.rotateZ(Math.PI / 2); return g; };
  const kel = kelompok('suhu', [{ T: 25 }, { T: 21 }], (p, i) => p.T === [25, 21][i]);
  return peraga(host, opsi, {
    aria: 'Peraga 3D konduktor yang melendut di antara dua menara transmisi', p: { L: 350, T: 25, H: 30 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'L', label: 'Gawang L', min: 200, max: 500, langkah: 10, teks: (v) => `${Math.round(v)} m` }, { n: 'T', label: 'Gaya Tarik T', min: 15, max: 40, langkah: 0.5, teks: (v) => `${koma(v, 1)} kN` }, { n: 'H', label: 'Tinggi Titik Gantung H', min: 25, max: 45, langkah: 1, teks: (v) => `${Math.round(v)} m` }],
    benda: [{ id: 'menara', nama: 'Menara', info: 'menahan konduktor lewat rentengan isolator', mesh: [kisi, iso] }, { id: 'kini', nama: 'Konduktor Fasa Terbawah', info: (p) => `S = ${koma(S(p), 2)} m, panjang ${koma(p.L + 8 * S(p) ** 2 / (3 * p.L), 2)} m`, mesh: [kondA] }, { id: 'lain', nama: 'Konduktor Fasa Lain', info: 'andongannya sama', mesh: [kondB] }, { id: 'tanah', nama: 'Kawat Tanah', info: 'ditarik lebih kencang daripada konduktor', mesh: [tanah] }],
    susun(p) {
      ganti(kisi, [p.H, p.L], () => gabung((opsi.satu ? [0] : [0, p.L]).map((x) => { const g = satu(p.H); g.translate(x, 0, 0); return g; })));
      const pasang = [[-Y, 0], [Y, 0], [Y, 4.2]]; ganti(iso, [p.H, p.L], () => gabung((opsi.satu ? [0] : [0, p.L]).flatMap((x) => pasang.map(([y, z]) => { const g = rantai(11, ISO * V, 1); g.translate(x, y * V, (p.H + ISO + z) * V); return g; }))));
      const k = [p.L, p.T, p.H], s = S(p); ganti(kondA, k, () => pipa(lengkung(p, -Y * V, p.H, s), 1, 10)); ganti(kondB, k, () => gabung([pipa(lengkung(p, Y * V, p.H, s), 0.8, 10), pipa(lengkung(p, Y * V, p.H + 4.2, s), 0.8, 10)])); ganti(tanah, k, () => pipa(lengkung(p, 0, p.H + ISO + 9, s * 0.8), 0.5, 8));
    },
    arah: { iso: [0.28, -1, 0.2] }, batas: (p) => ({ min: [-72 - tepi(host, 40), -30, 0], max: [p.L + 24, 30, (p.H + 12) * V + 26 + tepi(host, 110)] }),
    garis(p, G) { const y = -Y * V; G.putus([0, y, p.H * V], [p.L, y, p.H * V], 'a', 40); G.putus([0, y, 8.5 * V], [p.L, y, 8.5 * V], bebas(p) < 8.5 ? 'm' : 'p', 40); },
    ukuran: (p) => { const y = -Y * V, x = p.L / 2; return [[[x, y, (p.H - S(p)) * V], [x, y, p.H * V], [0.01, 0, 0], `S = ${koma(S(p), 2)} m`, { dx: 52 }], [[x, y, 0], [x, y, (p.H - S(p)) * V], [0.01, 0, 0], `Bebas ${koma(bebas(p), 2)} m`, { dx: 62, dy: -10 }], [[0, y, 0], [0, y, p.H * V], [-24, 0, 0], `H = ${Math.round(p.H)} m`, { dx: -34 }], [[0, y, 0], [p.L, y, 0], [0, -26, 0], `L = ${Math.round(p.L)} m`, { dy: 0 }]]; },
    label: (p) => [{ t: 'Batas 8,5 m', p: [p.L * 0.8, -Y * V, 8.5 * V], dy: -12 }],
    nilai: (p) => { const s = S(p), b = bebas(p); return [['S = wL²/8T', `${koma(s, 3)} m`], ['Panjang Konduktor', `${koma(p.L + 8 * s * s / (3 * p.L), 2)} m`], ['Jarak Bebas', `${koma(b, 2)} m ${b >= 8.5 ? '✓' : '✗'}`, b >= 8.5 ? '' : 'awas']]; },
    atas: tombol('Suhu konduktor', 'suhu', ['30 °C · T = 25 kN', '75 °C · T = 21 kN']), ...kel,
    ket: 'Berat konduktor w = 9 N/m. Panjangkan gawang dari 350 ke 450 m: andongan bertambah 65 %, sama dengan tabel. Pada 75 °C tarikan turun menjadi 21 kN dan andongan menjadi 6,56 m. Arah tegak digambar 5 × lebih besar daripada arah mendatar.',
  });
}

/* Gambar 6: konduktor tunggal dan berkas; tegangan kritis dan rugi korona menurut Peek (D = 500 cm, m = 0,87, δ = 1). */
function berkas(host, opsi) {
  const S = 3, D = 500, MM = 0.87, P = 150, kawat = mesh(null, alum()), jarak = mesh(null, bajaHitam()), sinar = mesh(null, kaca(0xa58bff, 0.34, { emissive: 0x6a48ff, emissiveIntensity: 0.5 }), false);
  const letak = (p) => (p.n === 1 ? [[0, 0]] : p.n === 2 ? [[-p.s / 2, 0], [p.s / 2, 0]] : p.n === 3 ? [[-p.s / 2, -p.s * 0.2887], [p.s / 2, -p.s * 0.2887], [0, p.s * 0.5774]] : [[-p.s / 2, -p.s / 2], [p.s / 2, -p.s / 2], [p.s / 2, p.s / 2], [-p.s / 2, p.s / 2]]);
  const lingkar = (p) => (p.n === 1 ? 1 : p.s / (2 * Math.sin(Math.PI / p.n))), req = (p) => (p.n === 1 ? p.r : (p.n * p.r * lingkar(p) ** (p.n - 1)) ** (1 / p.n)), Vc = (p) => 21.1 * MM * p.n * p.r * Math.log(D / req(p)) / (1 + (p.n - 1) * p.r / lingkar(p)), Vf = (p) => p.V / SQ3, rugi = (p) => (Vf(p) > Vc(p) ? 241 * 75 * Math.sqrt(req(p) / D) * (Vf(p) - Vc(p)) ** 2 * 1e-5 : 0);
  const TEG = [150, 275, 500], kel = kelompok('tegangan', TEG.map((V) => ({ V })), (p, i) => p.V === TEG[i]), zB = 74;
  return peraga(host, opsi, {
    aria: 'Peraga 3D konduktor berkas dengan pemisah dan lingkaran jari-jari efektifnya', p: { n: opsi.n ?? 2, s: 40, r: 1.05, V: opsi.V ?? 275 }, lantai: -zB - 40, simbolDiam: true,
    geseran: [{ n: 'n', label: 'Sub-Konduktor n', min: 1, max: 4, langkah: 1, teks: (v) => String(Math.round(v)) }, { n: 's', label: 'Jarak s', min: 30, max: 50, langkah: 1, teks: (v) => `${Math.round(v)} cm`, tampil: (p) => p.n > 1 }, { n: 'r', label: 'Jari-Jari r', min: 0.8, max: 1.5, langkah: 0.05, teks: (v) => `${koma(v, 2)} cm` }, { n: 'V', min: 150, max: 500, langkah: 5, tampil: () => false }],
    benda: [{ id: 'kawat', nama: 'Sub-Konduktor ACSR', info: (p) => `r = ${koma(p.r, 2)} cm`, mesh: [kawat] }, { id: 'jarak', nama: 'Pemisah (Spacer)', info: (p) => `menjaga jarak ${Math.round(p.s)} cm`, mesh: [jarak], tampil: (p) => p.n > 1 }, { id: 'korona', nama: 'Korona', info: 'udara di sekitar konduktor terionisasi', mesh: [sinar], tampil: (p) => Vf(p) > Vc(p) }],
    susun(p) {
      const k = [p.n, p.s, p.r], q = letak(p), r = p.r * S, garis = (R, sisi) => gabung(q.map(([x, z]) => pipa([[x * S, -P, z * S], [x * S, P, z * S]], R, sisi)));
      const un = (x, z) => { const m = 18, d = r * Math.sin(Math.PI / m) / (1 + Math.sin(Math.PI / m)); return gabung([pipa([[x, -P, z], [x, P, z]], r - d, 20), ...Array.from({ length: m }, (_, i) => pipa(Array.from({ length: 25 }, (_, j) => { const y = -P + 2 * P * j / 24, a = i / m * PUTAR + y / 170 * PUTAR; return [x + (r - d) * Math.cos(a), y, z + (r - d) * Math.sin(a)]; }), d, 7))]); };
      ganti(kawat, k, () => gabung(q.map(([x, z]) => un(x * S, z * S)))); ganti(sinar, k, () => garis(r + 5, 28));
      ganti(jarak, k, () => { if (p.n === 1) return new T.BufferGeometry(); const g = []; for (const y of [-40, 95]) { q.forEach(([x, z], i) => { const [a, b] = q[(i + 1) % p.n], d = Math.hypot(a - x, b - z) * S; const u = (t) => [(x + (a - x) * t) * S, y, (z + (b - z) * t) * S]; if (p.n > 2 || !i) g.push(siku(u((r + 1) / d), u(1 - (r + 1) / d), 5)); const c = revolusi([[r + 0.3, -7], [r + 4, -7], [r + 4, 7], [r + 0.3, 7]], PUTAR, 32); c.rotateX(Math.PI / 2); c.translate(x * S, y, z * S); g.push(c); }); } return gabung(g); });
    },
    arah: { iso: [0.55, -1, 0.42] }, batas: () => ({ min: [-84, -P, -zB - 62], max: [84 + tepi(host, 30), P * 0.75, zB + 50 + tepi(host, 120)] }), batasTetap: true,
    garis(p, G) { if (p.n > 1) { const R = req(p) * S, n = 36; for (let i = 0; i < n; i += 2) { const a = i / n * PUTAR, b = (i + 1) / n * PUTAR; G.ruas([R * Math.cos(a), -P - 1, R * Math.sin(a)], [R * Math.cos(b), -P - 1, R * Math.sin(b)], 'p'); } } },
    ukuran: (p) => { if (p.n === 1) return []; const q = letak(p), z = q[0][1] * S; return [[[q[0][0] * S, -P, z], [q[1][0] * S, -P, z], [0, 0, -34], `s = ${Math.round(p.s)} cm`, { dy: 15 }]]; },
    label: (p) => [{ t: `r<sub>eq</sub> = ${koma(req(p), 2)} cm`, k: 'u', p: [0, -P, p.n > 2 ? 0 : p.n > 1 ? req(p) * S : 6], dy: p.n > 2 ? 0 : -18 }],
    nilai: (p) => { const v = Vf(p), c = Vc(p), x = v > c; return ringkas(host, [['V<sub>fasa</sub>', `${koma(v, 1)} kV`], ['V<sub>c</sub> (Peek)', `${c < 1000 ? koma(c, 1) : ribuan(Math.round(c))} kV`], ['Keadaan', x ? 'Berkorona' : 'Aman', x ? 'awas' : ''], ['Rugi Korona', `${koma(rugi(p), 2)} kW/km`]], [2]); },
    atas: tombol('Tegangan saluran', 'tegangan', TEG.map((v) => `${v} kV`)), ...kel,
    ket: 'Mulai dari berkas dua pada 275 kV, lalu ubah n menjadi 1: tegangan kritis turun di bawah tegangan fasa dan korona muncul, dengan rugi yang sama seperti pada Gambar 6. Pada 500 kV berkas empat pun baru aman bila r ikut dibesarkan. Lingkaran putus-putus = jari-jari efektif. D = 500 cm, m = 0,87, δ = 1.',
  });
}

export const pasang = pilihan({ menara, kabel, konduktor, isolator, andongan, berkas });
