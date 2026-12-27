/**
 * Peraga 3D Pemodelan CAD Modul 8 (FEM Workbench): mesh kantilever, elemen tet4/tet10, tumpuan dan beban, defleksi dan
 * tegangan, hantaran kalor, mode getar, dan urutan praktik. Contoh: balok baja 180 × 30 × 15 mm, F = 500 N (mm, N, MPa).
 * Lendutan dihitung dari rumus di halaman lalu digambar diperbesar; faktornya selalu ditulis. Dipakai juga cad-09.js.
 */
import {
  T, ABU, koma, ribuan, ekstrusi, persegi, kuning, baja, bajaPutar, logam, kaca, mesh, ganti, putaran, gabung, jalur, peraga, pilihan,
} from './benda.js';

/* ── Pembentuk gambar hasil FEM ───────────────────────────────────── */
/** Peta warna kontur FEM, sama dengan _warna() di scripts/cad-modul/modul_9.py: biru, sian, hijau, jingga, merah. */
const HENTIAN = [[59, 130, 246], [34, 211, 238], [34, 197, 94], [245, 158, 11], [239, 68, 68]];
const linier = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function warnaFem(v) {
  const q = Math.min(1, Math.max(0, v)) * 4, k = Math.min(3, Math.floor(q)), f = q - k;
  return HENTIAN[k].map((a, i) => linier(a + (HENTIAN[k + 1][i] - a) * f));
}
export const bahanFem = (o) => new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.42, vertexColors: true, ...o });
const bahanGaris = (warna = 0x12171f) => new T.MeshStandardMaterial({ color: warna, metalness: 0, roughness: 0.8 });
const tambah = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), kurang = (a, b) => tambah(a, b, -1);
const silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const satuan = (a) => { const p = Math.hypot(...a) || 1; return a.map((v) => v / p); };
const susunGeo = (pos, nor, uv, col) => {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv || new Array(pos.length / 3 * 2).fill(0), 2)); if (col) g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g;
};
/** Titik dan normal kisi satu muka; muka = {f(u, v) → titik bahan, nu, nv}, ∂u × ∂v mengarah ke luar. */
function kisi({ f, nu, nv }, peta) {
  const M = [], P = [], N = [], w = nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const m = f(i / nu, j / nv); M.push(m); P.push(peta(m)); }
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const a = kurang(P[Math.min(nu, i + 1) * w + j], P[Math.max(0, i - 1) * w + j]), b = kurang(P[i * w + Math.min(nv, j + 1)], P[i * w + Math.max(0, j - 1)]); N.push(satuan(silang(a, b)));
  }
  return { M, P, N, w };
}
/** Permukaan benda dari beberapa muka; peta = bahan → bentuk berubah, nilai(titik bahan) 0…1 → warna kontur (null: tanpa warna). */
export function permukaan(muka, peta = (q) => q, nilai = null) {
  const pos = [], nor = [], uv = [], col = nilai ? [] : null;
  for (const m of muka) {
    const { M, P, N, w } = kisi(m, peta), C = nilai && M.map((q) => warnaFem(nilai(q)));
    const v = (k) => { pos.push(...P[k]); nor.push(...N[k]); uv.push(M[k][0], M[k][1] + M[k][2]); if (C) col.push(...C[k]); };
    for (let i = 0; i < m.nu; i++) for (let j = 0; j < m.nv; j++) { const a = i * w + j, b = a + w; for (const k of [a, b, b + 1, a, b + 1, a + 1]) v(k); }
  }
  return susunGeo(pos, nor, uv, col);
}
/** Rusuk elemen di permukaan sebagai pita tipis; `acak` menggeser simpul dalam supaya tampak seperti mesh tet bebas. */
export function rusukMesh(muka, peta = (q) => q, lebar = 0.32, acak = 0.24, segitiga = true) {
  const pos = [], nor = []; let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * acak;
  for (const { f, nu, nv } of muka) {
    const J = Array.from({ length: (nu + 1) * (nv + 1) }, () => [r(), r()]);
    const g = (u, v) => { const i = Math.round(u * nu), j = Math.round(v * nv), [a, b] = J[i * (nv + 1) + j]; return f(i > 0 && i < nu ? (i + a) / nu : u, j > 0 && j < nv ? (j + b) / nv : v); };
    const { P, N, w } = kisi({ f: g, nu, nv }, peta);
    const pita = (a, b) => {
      const n = satuan(tambah(N[a], N[b])), d = satuan(kurang(P[b], P[a])), t = silang(n, d).map((x) => x * lebar / 2), k = 0.06;
      const q = [tambah(tambah(P[a], t, -1), n, k), tambah(tambah(P[b], t, -1), n, k), tambah(tambah(P[b], t), n, k), tambah(tambah(P[a], t), n, k)];
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i]); nor.push(...n); }
    };
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const a = i * w + j; if (i < nu) pita(a, a + w); if (j < nv) pita(a, a + 1);
      if (segitiga && i < nu && j < nv) { if ((i + j) % 2) pita(a, a + w + 1); else pita(a + 1, a + w); }
    }
  }
  return susunGeo(pos, nor);
}
/** Enam muka balok 0…L × 0…b × 0…h dengan nx × ny × nz elemen. */
export const mukaBalok = (L, b, h, nx, ny, nz) => [
  { f: (u, v) => [u * L, v * b, h], nu: nx, nv: ny }, { f: (u, v) => [v * L, u * b, 0], nu: ny, nv: nx }, { f: (u, v) => [u * L, 0, v * h], nu: nx, nv: nz },
  { f: (u, v) => [v * L, b, u * h], nu: nz, nv: nx }, { f: (u, v) => [L, u * b, v * h], nu: ny, nv: nz }, { f: (u, v) => [0, v * b, u * h], nu: nz, nv: ny },
];
/** Bentuk lentur: garis sumbu turun/naik w(x), penampang tetap tegak lurus garis sumbu di z = zc. */
export const lentur = (w, zc) => ([x, y, z]) => { const t = Math.atan((w(x + 0.01) - w(x - 0.01)) / 0.02), s = z - zc; return [x - Math.sin(t) * s, y, zc + w(x) + Math.cos(t) * s]; };
/** Panah gaya pejal sepanjang p; ujungnya di titik asal, mengarah ke −Z (atau +X bila `x`). */
export function panahPadat(p, k = 4.2, x = false) {
  const r = k * 0.38, g = putaran([[0, 0], [k, 2.3 * k], [r, 2.3 * k], [r, p], [0, p]], false, 28); if (x) g.rotateY(-Math.PI / 2); return g;
}
/** Batang berpenampang lingkaran sepanjang titik-titik (rusuk elemen, garis sumbu). */
export function batangan(titik, r, sisi = 14) {
  const pos = [], nor = []; let u = null;
  const c = titik.map((q, i) => {
    const t = satuan(kurang(titik[Math.min(i + 1, titik.length - 1)], titik[Math.max(i - 1, 0)])); if (!u) u = silang(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]);
    u = satuan(tambah(u, t, -u.reduce((s, v, k) => s + v * t[k], 0))); const v = silang(t, u);
    return Array.from({ length: sisi + 1 }, (_, k) => { const a = k / sisi * Math.PI * 2, d = u.map((x, m) => x * Math.cos(a) + v[m] * Math.sin(a)); return [tambah(q, d, r), d]; });
  });
  for (let i = 0; i + 1 < c.length; i++) for (let k = 0; k < sisi; k++) for (const [a, b] of [[i, k], [i, k + 1], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i + 1, k]]) { pos.push(...c[a][b][0]); nor.push(...c[a][b][1]); }
  return susunGeo(pos, nor);
}
/** Bola penanda simpul, beruas sedang supaya ringan. */
export const simpul = (r) => putaran(Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * Math.PI; return [Math.max(0, r * Math.cos(a)), r * Math.sin(a)]; }), true, 24);
/** Blok penjepit (Fixed) di kiri bidang x = 0. */
export const jepitan = (b, z0, z1, t = 18, y = 15) => { const g = ekstrusi(persegi(-t, -y, t, b + 2 * y), z1 - z0, 0.5); g.translate(0, 0, z0); return g; };
export const bajaGelap = () => logam(ABU.dasar, { mm: true });
/** Skala warna di bawah gambar; isi angkanya lewat setelLegenda(). */
export const LEGENDA = `<div class="baris" data-legenda style="gap:4px 12px"><span data-lj style="font-size:13px;color:#d6d6da"></span><span style="display:flex;flex:1 1 230px;align-items:center;gap:10px;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap"><span data-l0></span><i style="flex:1;height:12px;border-radius:6px;background:linear-gradient(90deg,${HENTIAN.map((c) => `rgb(${c})`).join(',')})"></i><span data-l1></span></span></div>`;
export function setelLegenda($, judul, a, b, tampil = true) {
  const e = $('[data-legenda]'); if (!e) return; e.hidden = !tampil;
  for (const [s, t] of [['[data-lj]', judul], ['[data-l0]', a], ['[data-l1]', b]]) { const k = $(s); if (k.innerHTML !== t) k.innerHTML = t; }
}
/** Deretan tombol pilihan yang mengatur p[nama]. */
export const pilihTombol = (nama, label, aria) => ({
  atas: `<div class="baris"><span class="grup" role="group" aria-label="${aria}" data-pilih="${nama}">${label.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`,
  perbarui(p, $) { for (const t of $(`[data-pilih=${nama}]`)?.children || []) t.setAttribute('aria-pressed', String(Number(t.dataset.i) === p[nama])); },
  siap(api) { api.$(`[data-pilih=${nama}]`)?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur({ [nama]: Number(t.dataset.i) }); }); },
});
/** Balok FEM: badan logam atau kontur, dan rusuk elemen. */
export function balokFem() {
  const kontur = mesh(null, bahanFem()), polos = mesh(null, baja()), rusuk = mesh(null, bahanGaris(), false);
  return {
    mesh: [kontur, polos, rusuk],
    atur({ muka, peta, nilai, jaring = true, kunci, lebar, acak }) {
      kontur.visible = !!nilai; polos.visible = !nilai; rusuk.visible = !!jaring;
      ganti(nilai ? kontur : polos, kunci, () => permukaan(muka, peta, nilai)); if (jaring) ganti(rusuk, [kunci, jaring], () => rusukMesh(jaring === true ? muka : jaring, peta, lebar, acak));
    },
  };
}
/** Faktor pembesaran lendutan yang bulat: terbesar yang masih menjaga lendutan tampilan ≤ batas. */
export const faktorTampil = (d, batas) => [1000, 500, 200, 100, 80, 40, 20, 10, 5, 2, 1].find((k) => d * k <= batas) || 1;

/* ── Contoh modul dan rumusnya ────────────────────────────────────── */
export const E = 210000;
const RHO = 7850, B = 30, L0 = 180, H0 = 15, F0 = 500, BETA = [1.875104, 4.694091, 7.854757];
export const inersia = (b, h) => b * h ** 3 / 12, defleksi = (F, L, b, h) => F * L ** 3 / (3 * E * inersia(b, h)), tegangan = (F, L, b, h) => 6 * F * L / (b * h * h);
/** y(x) = F·x²(3L − x)/(6EI), positif ke bawah. */
const garisLentur = (F, L, b, h) => (x) => F * x * x * (3 * L - x) / (6 * E * inersia(b, h));
const mm = (v) => `${Math.round(v)} mm`, newton = (v) => `${ribuan(v)} N`;
/** Tegangan lentur |σ| pada titik balok, relatif terhadap nilai maksimum di jepitan. */
const lenturRelatif = (L, h) => ([x, , z]) => (1 - x / L) * Math.abs(z - h / 2) / (h / 2);

/* Gambar 3: mesh pada kantilever dengan hasil CalculiX dari praktik Bagian 09; p.u = ukuran elemen untuk foto gambar. */
const MESH = [{ n: 2, d: 0.2958, orde: 1 }, { n: 2, d: 0.5452, orde: 2, el: 1166 }, { n: 3, d: 0.546, orde: 2, el: 3885 }, { n: 6, d: 0.5464, orde: 2, el: 27152 }];
function meshBalok(host, opsi) {
  const X = 50, dR = defleksi(F0, L0, B, H0), balok = balokFem(), dinding = mesh(jepitan(B, ...(opsi.jepit || [-46, 40])), bajaGelap()), panah = mesh(panahPadat(34), kuning());
  const pilih = pilihTombol('m', ['Tet4 · 7,5 mm', 'Tet10 · 7,5 mm', 'Tet10 · 5 mm', 'Tet10 · 2,5 mm'], 'Orde dan ukuran elemen');
  return peraga(host, opsi, {
    aria: 'Peraga 3D kantilever dengan mesh kasar dan halus serta lendutannya', p: { m: 1, s: 1, u: 0 }, lantai: -46,
    geseran: [{ n: 's', label: 'Beban yang Diberikan', min: 0, max: 1, langkah: 0.05, teks: (v) => newton(v * F0) }],
    benda: [
      { id: 'balok', nama: 'FEMMeshGmsh', info: (p) => `ukuran ${koma(H0 / MESH[p.m].n, 1).replace(',0', '')} mm, ${MESH[p.m].orde === 1 ? 'tet4' : 'tet10'}`, mesh: balok.mesh },
      { id: 'dinding', nama: 'Fixed', info: 'semua u = 0 di muka x = 0', mesh: [dinding] },
      { id: 'panah', nama: 'Force', info: (p) => `${newton(p.s * F0)} arah −Z`, mesh: [panah], dof: ['s'], tampil: (p) => p.s > 0.01, pose: (p, q) => q.set(L0 - 5, B / 2, H0 + 0.4 - MESH[p.m].d * X * p.s * 0.96) },
    ],
    skala: { s: 27 },
    susun(p) { const { n, d } = MESH[p.m], w = garisLentur(F0 * d / dR * p.s, L0, B, H0); const u = p.u, k = u ? [L0, B, H0].map((v) => Math.max(1, Math.round(v / u))) : [12 * n, 2 * n, n]; balok.atur({ muka: mukaBalok(L0, B, H0, ...k), peta: lentur((x) => -w(x) * X, H0 / 2), jaring: true, kunci: [p.m, p.s, u], lebar: u ? (u > 5 ? 0.7 : 0.42) : n > 4 ? 0.26 : 0.4 }); },
    arah: { iso: [0.62, -1, 0.55] }, batas: () => ({ min: [-18, -14, -42], max: [200, 46, 74] }), batasTetap: true,
    garis(p, G) { const w = garisLentur(F0 * p.s, L0, B, H0), t = Array.from({ length: 46 }, (_, i) => [i * 4, -0.6, -w(i * 4) * X]); for (let i = 0; i < 45; i += 2) G.ruas(t[i], t[i + 1], 'u'); },
    label: (p) => (p.s > 0.3 ? [{ t: 'Lendutan Menurut Rumus', k: 'u', p: [118, 0, -garisLentur(F0 * p.s, L0, B, H0)(118) * X], dx: -34, dy: 34 }] : []),
    nilai(p) {
      const m = MESH[p.m], a = [['δ CalculiX', `${koma(m.d * p.s, 4)} mm`], ['δ Rumus', `${koma(dR * p.s, 4)} mm`], ['Selisih', `${koma((1 - m.d / dR) * 100, 1)} %`, m.orde === 1 ? 'awas' : '']];
      return [...(m.el ? [['Jumlah Elemen', ribuan(m.el)]] : []), ...a, ['Lendutan Digambar', `×${X}`]];
    },
    ...pilih,
    ket: 'Garis kuning putus-putus adalah tepi bawah balok menurut rumus. Balok tet4 berhenti jauh di atasnya karena terlalu kaku, sedangkan tet10 hampir berimpit walaupun mesh-nya kasar. Angka CalculiX diambil dari praktik Bagian 09.',
  });
}

/* Gambar 3 kanan: satu elemen tet4 atau tet10 yang dilenturkan. */
function elemen(host, opsi) {
  const S = [[0, 0, 0], [80, 0, 0], [40, 66, 0], [40, 24, 62]], RUSUK = [[0, 1], [1, 2], [2, 0], [0, 3], [1, 3], [2, 3]], MUKA = [[0, 1, 3], [1, 2, 3], [2, 0, 3], [0, 2, 1]];
  const muka = mesh(null, kaca(0xffc400, 0.2, { side: 2 }), false), rusuk = mesh(null, bajaPutar()), sudut = mesh(null, kuning()), tengah = mesh(null, bajaPutar({ color: ABU.terang }));
  const u = (p) => ([x, y, z]) => [x, y, z - p.s * 34 * (x / 80) ** 2];                                      // medan lentur
  const antara = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  /** Titik pada rusuk menurut fungsi bentuk: linear (tet4) atau kuadratik lewat simpul tengah (tet10). */
  const pada = (p, i, j, t) => { const a = u(p)(S[i]), b = u(p)(S[j]); if (!p.o) return a.map((v, k) => v + (b[k] - v) * t); const m = u(p)(antara(S[i], S[j])); return a.map((v, k) => (1 - t) * (1 - 2 * t) * v + 4 * t * (1 - t) * m[k] + t * (2 * t - 1) * b[k]); };
  const bidang = (p, [a, b, c]) => (s, v) => { const l = [1 - s, s * (1 - v), s * v], U = u(p), A = [a, b, c].map((k) => U(S[k])); if (!p.o) return [0, 1, 2].map((k) => l[0] * A[0][k] + l[1] * A[1][k] + l[2] * A[2][k]); const M = [[a, b], [b, c], [c, a]].map(([i, j]) => U(antara(S[i], S[j]))); return [0, 1, 2].map((k) => l.reduce((q, w, i) => q + w * (2 * w - 1) * A[i][k], 0) + 4 * (l[0] * l[1] * M[0][k] + l[1] * l[2] * M[1][k] + l[2] * l[0] * M[2][k])); };
  const pilih = pilihTombol('o', ['Tet4 (Orde 1)', 'Tet10 (Orde 2)'], 'Orde elemen');
  const buat = (p) => {
    ganti(rusuk, [p.o, p.s], () => gabung(RUSUK.map(([i, j]) => batangan(Array.from({ length: p.o ? 17 : 2 }, (_, k) => pada(p, i, j, k / (p.o ? 16 : 1))), 1.1))));
    ganti(muka, [p.o, p.s], () => permukaan(MUKA.map((m) => ({ f: bidang(p, m), nu: 12, nv: 12 }))));
    ganti(sudut, p.s, () => gabung(S.map((q) => simpul(4).translate(...u(p)(q))))); ganti(tengah, p.s, () => gabung(RUSUK.map(([i, j]) => simpul(3.2).translate(...u(p)(antara(S[i], S[j]))))));
  };
  return peraga(host, opsi, {
    aria: 'Peraga 3D elemen tetrahedron 4 simpul dan 10 simpul yang dilenturkan', p: { o: 1, s: 0.7 }, lantai: -44,
    geseran: [{ n: 's', label: 'Lentur', min: 0, max: 1, langkah: 0.05, teks: (v) => `${Math.round(v * 100)} %` }],
    benda: [{ id: 'muka', nama: 'Muka Elemen', info: (p) => (p.o ? 'ikut melengkung' : 'selalu datar'), mesh: [muka] }, { id: 'rusuk', nama: 'Rusuk', info: (p) => (p.o ? 'boleh melengkung' : 'selalu lurus'), mesh: [rusuk] },
      { id: 'sudut', nama: 'Simpul Sudut', info: '4 simpul', mesh: [sudut] }, { id: 'tengah', nama: 'Simpul Tengah Rusuk', info: '6 simpul tambahan', mesh: [tengah], tampil: (p) => p.o === 1 }],
    susun: buat, arah: { iso: [0.35, -1, 0.42] }, batas: () => ({ min: [-8, -6, -40], max: [90, 70, 66] }), batasTetap: true,
    garis(p, G) { if (p.o) return; const f = u(p); for (let i = 0; i < 24; i += 2) G.ruas(f([i / 24 * 80, 0, 0]), f([(i + 1) / 24 * 80, 0, 0]), 'u'); },
    label: (p) => (!p.o && p.s > 0.15 ? [{ t: 'Lentur Sebenarnya', k: 'u', p: u(p)([40, 0, 0]), dx: 6, dy: -24 }] : []),
    nilai: (p) => [['Simpul', p.o ? '4 + 6 = 10' : '4'], ['Perpindahan', p.o ? 'Kuadratik' : 'Linear'], ['Rusuk Saat Lentur', p.o ? 'Melengkung' : 'Tetap Lurus', p.o ? '' : 'awas']],
    ...pilih,
    ket: (p) => (p.o ? 'Enam simpul tengah membuat rusuk dan muka tet10 dapat mengikuti lentur. Karena itu tet10 cepat mendekati rumus defleksi.' : 'Rusuk tet4 selalu lurus, padahal bahan sebenarnya melengkung (garis kuning). Selisih itulah yang membuat mesh tet4 terlalu kaku saat lentur.'),
  });
}

/* Gambar 4 dan Tugas 3: Force −Z, Force +X, dan Pressure pada balok yang sama; skala warna sama untuk ketiganya. */
const SKALA_BEBAN = 100;                                     // MPa
function beban(host, opsi, simbol) {
  const L = L0, h = opsi.h ?? H0, b = opsi.b ?? B, polos = opsi.polos, A = b * h, X = 40, XT = 200, balok = balokFem(), dinding = mesh(jepitan(b, ...(opsi.jepit || [-40, 34])), bajaGelap());
  const tekan = mesh(panahPadat(32), kuning()), tarik = mesh(panahPadat(38, 4.2, true), kuning()), rata = mesh(null, kuning());
  const wRata = (p) => { const q = p.q * b; return (x) => q * x * x * (6 * L * L - 4 * L * x + x * x) / (24 * E * inersia(b, h)); };
  const w = (p) => (p.kasus === 0 ? garisLentur(p.F, L, b, h) : p.kasus === 2 ? wRata(p) : () => 0), dL = (p) => (polos ? 0 : p.N * L / (E * A));
  const sig = (p) => (p.kasus === 0 ? tegangan(p.F, L, b, h) : p.kasus === 1 ? p.N / A : 3 * p.q * L * L / (h * h));
  const nilai = (p) => { const s = sig(p) / SKALA_BEBAN; return p.kasus === 1 ? () => s : p.kasus === 0 ? ([x, , z]) => s * (1 - x / L) * Math.abs(2 * z / h - 1) : ([x, , z]) => s * (1 - x / L) ** 2 * Math.abs(2 * z / h - 1); };
  const pilih = pilihTombol('kasus', ['Force −Z', 'Force +X', 'Pressure'], 'Jenis beban');
  return peraga(host, opsi, {
    aria: 'Peraga 3D tumpuan Fixed dengan gaya tekan, gaya tarik, dan tekanan merata', p: { kasus: opsi.kasus ?? 0, F: F0, N: 13500, q: 0.1 }, lantai: -40, simbolDiam: true,
    geseran: [{ n: 'F', label: 'Force F', min: 0, max: 600, langkah: 20, teks: newton, tampil: (p) => p.kasus === 0 }, { n: 'N', label: 'Force F', min: 0, max: 45000, langkah: 500, teks: newton, tampil: (p) => p.kasus === 1 }, { n: 'q', label: 'Pressure p', min: 0, max: 0.2, langkah: 0.01, teks: (v) => `${koma(v, 2)} MPa`, tampil: (p) => p.kasus === 2 }],
    benda: [{ id: 'balok', nama: 'Balok Baja', info: `${L} × ${b} × ${h} mm`, mesh: balok.mesh }, { id: 'dinding', nama: 'Fixed', info: 'semua u = 0 di muka x = 0', mesh: [dinding] },
      { id: 'tekan', nama: 'Force', info: (p) => `${newton(p.F)} arah −Z`, mesh: [tekan], tampil: (p) => p.kasus === 0 && p.F > 0, dof: ['F'], pose: (p, q) => q.set(L - 5, b / 2, h + 0.4 - (polos ? 0 : w(p)(L - 5) * X)) },
      { id: 'tarik', nama: 'Force', info: (p) => `${newton(p.N)} arah +X`, mesh: [tarik], tampil: (p) => p.kasus === 1 && p.N > 0, dof: ['N'], pose: (p, q) => q.set(L + 38.4 + dL(p) * XT, b / 2, h / 2) },
      { id: 'rata', nama: 'Pressure', info: (p) => `${koma(p.q, 2)} MPa pada muka atas`, mesh: [rata], tampil: (p) => p.kasus === 2 && p.q > 0 }],
    skala: { F: 0.0415, N: 0.0004 },
    susun(p) {
      const y = polos ? () => 0 : w(p), d = dL(p) * XT;
      balok.atur({ muka: mukaBalok(L, b, h, 36, 6, 4), peta: p.kasus === 1 ? ([x, a, z]) => [x + d * x / L, a, z] : lentur((x) => -y(x) * X, h / 2), nilai: polos ? null : nilai(p), jaring: !polos, acak: 0, lebar: 0.2, kunci: [p.kasus, p.F, p.N, p.q] });
      if (p.kasus === 2) ganti(rata, p.q, () => gabung([0, 1, 2, 3, 4, 5, 6].flatMap((i) => [8, 22].map((v) => panahPadat(10 + 80 * p.q, 2.6).translate(12 + i * 26, v, h + 0.4 - y(12 + i * 26) * X)))));
    },
    arah: { iso: [0.62, -1, 0.55] }, batas: () => ({ min: [-18, -20, -36], max: [232, 46, 52] }), batasTetap: true,
    ukuran: (p) => [[[0, 0, 0], [L, 0, -w(p)(L) * X], [0, -14, 0], simbol ? 'L' : `${L}`, { dy: 13 }], ...(simbol ? [[[L + dL(p) * XT, 0, h], [L + dL(p) * XT, b, h], [0, 0, 10], 'b', { dy: -13 }], [[0, 0, 0], [0, 0, h], [0, -20, 0], 'h', { dx: -13 }]] : [])],
    label: (p) => [{ t: 'Fixed', p: [-9, b / 2, 34], dy: -12 }, ...(p.kasus === 0 && p.F ? [{ t: `F = ${newton(p.F)}`, k: 'u', p: [L - 5, b / 2, h + 34 - w(p)(L) * X], dx: 4, dy: -14 }] : p.kasus === 1 && p.N ? [{ t: simbol ? 'F' : `F = ${newton(p.N)}`, k: 'u', p: [L + 40 + dL(p) * XT, b / 2, h / 2], dy: 20 }] : p.kasus === 2 && p.q ? [{ t: `p = ${koma(p.q, 2)} MPa`, k: 'u', p: [90, b / 2, h + 26], dy: -20 }] : [])],
    nilai(p) {
      if (p.kasus === 0) return [['σ Maks = 6FL/(bh²)', `${koma(sig(p), 1)} MPa`], ['δ = FL³/(3EI)', `${koma(defleksi(p.F, L, b, h), 4)} mm`], ['Lendutan Digambar', `×${X}`]];
      if (p.kasus === 1) return [['σ = F/A', `${koma(sig(p), 1)} MPa`], ['ΔL = FL/(EA)', `${koma(dL(p), 4)} mm`], ['Pertambahan Digambar', `×${XT}`]];
      return [['Luas Muka Atas', `${ribuan(L * b)} mm²`], ['Gaya = p × Luas', newton(p.q * L * b)], ['Lendutan Digambar', `×${X}`]];
    },
    atas: simbol ? '' : pilih.atas + LEGENDA, siap: pilih.siap, perbarui(p, $) { pilih.perbarui(p, $); setelLegenda($, 'Tegangan', '0', `${SKALA_BEBAN} MPa`); },
    ket: simbol ? 'Muka x = 0 dijepit dan gaya F menarik muka ujung searah +X. Tegangannya seragam sehingga warnanya rata. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : (p) => ['Gaya melintang melenturkan balok: tegangan terbesar di jepitan dan nol di ujung bebas.', 'Gaya searah sumbu menarik balok: warnanya rata karena σ = F/A sama di seluruh penampang.', 'Pressure bekerja tegak lurus pada seluruh muka atas. Gaya totalnya bergantung pada luas muka.'][p.kasus],
  });
}

/* Gambar 5, Tugas 1 (tanpa kontur), dan Tugas 2: defleksi dan tegangan kantilever. */
function statik(host, opsi, simbol) {
  const polos = opsi.varian === 'polos', b = opsi.b ?? B, FM = 1000, balok = balokFem(), dasar = polos ? -14 : -74, dinding = mesh(jepitan(b, ...(opsi.jepit || [dasar, polos ? 30 : 42])), bajaGelap()), panah = mesh(panahPadat(polos ? 30 : 34), kuning());
  const X = (p) => (polos ? 0 : faktorTampil(defleksi(FM, p.L, b, p.h), 48)), turun = (p) => garisLentur(p.F, p.L, b, p.h);
  return peraga(host, opsi, {
    aria: 'Peraga 3D kantilever yang melendut dengan kontur tegangan lentur', p: { F: simbol ? 700 : F0, L: L0, h: opsi.h ?? (simbol ? 18 : H0) }, lantai: dasar, simbolDiam: true,
    geseran: [{ n: 'F', label: 'Gaya F', min: 0, max: FM, langkah: 20, teks: newton }, { n: 'L', label: 'Panjang L', min: 120, max: 220, langkah: 5, teks: mm }, { n: 'h', label: 'Tebal h', min: 10, max: 25, langkah: 1, teks: mm }],
    benda: [{ id: 'balok', nama: 'Kantilever', info: (p) => `${Math.round(p.L)} × ${b} × ${Math.round(p.h)} mm, baja`, mesh: balok.mesh }, { id: 'dinding', nama: 'Fixed', info: 'semua u = 0 di muka x = 0', mesh: [dinding] },
      { id: 'panah', nama: 'Force', info: (p) => `${newton(p.F)}; tarik ke bawah untuk menambah gaya`, mesh: [panah], tampil: (p) => p.F > 0, dof: ['F'], pose: (p, q) => q.set(p.L - 5, b / 2, p.h + 0.4 - turun(p)(p.L - 5) * X(p)) }],
    skala: { F: 0.04 },
    susun(p) { const y = turun(p), k = X(p); balok.atur({ muka: mukaBalok(p.L, b, p.h, 44, 6, 6), peta: lentur((x) => -y(x) * k, p.h / 2), nilai: polos ? null : p.F ? lenturRelatif(p.L, p.h) : () => 0, jaring: polos ? false : mukaBalok(p.L, b, p.h, Math.round(p.L / 5), 6, 3), acak: 0, lebar: 0.2, kunci: [p.F, p.L, p.h] }); },
    arah: { iso: polos ? [0.7, -1, 0.62] : [0.55, -1, 0.45] }, batas: () => (polos ? { min: [-18, -20, -10], max: [204, 40, 52] } : { min: [-18, -14, -66], max: [246, 46, 60] }), batasTetap: true,
    garis(p, G) { if (polos) return; for (const z of [0, p.h]) G.putus([0, -0.5, z], [p.L, -0.5, z], 'a', 26); },
    ukuran(p) {
      const d = turun(p)(p.L) * X(p), L = p.L;
      if (polos) return [[[0, 0, 0], [L, 0, 0], [0, -14, 0], 'L', { dy: 13 }], [[L, 0, 0], [L, b, 0], [10, 0, 0], 'b', { dx: 12, dy: 6 }], [[L, b, 0], [L, b, p.h], [8, 0, 0], 'h', { dx: 12 }]];
      return [[[0, -0.5, 0], [L, -0.5, 0], [0, 0, -d - 14], simbol ? 'L' : `L = ${Math.round(L)}`, { dy: 13 }], ...(p.F ? [[[L, 0, 0], [L, 0, -d], [14, 0, 0], 'δ', { dx: 14 }]] : [])];
    },
    label: (p) => (polos ? [{ t: 'Fixed', p: [-9, b / 2, 30], dy: -12 }, { t: 'F', k: 'u', p: [p.L - 5, b / 2, p.h + 30], dy: -12 }] : [...(p.F ? [{ t: 'σ Maks', p: [0, 0, p.h], dx: -32, dy: 0 }, { t: simbol ? 'F' : `F = ${newton(p.F)}`, k: 'u', p: [p.L - 5, b / 2, p.h + 34 - turun(p)(p.L) * X(p)], dy: -14 }] : []), { t: 'Fixed', p: [-9, b / 2, 42], dy: -12 }]),
    nilai: (p) => [['I = bh³/12', `${ribuan(inersia(b, p.h), 1)} mm⁴`], ['δ = FL³/(3EI)', `${koma(defleksi(p.F, p.L, b, p.h), 4)} mm`], ['σ Maks = 6FL/(bh²)', `${koma(tegangan(p.F, p.L, b, p.h), 1)} MPa`], ['Lendutan Digambar', `×${X(p)}`]],
    atas: polos ? '' : LEGENDA, perbarui: (p, $) => setelLegenda($, 'Tegangan Lentur', '0', simbol ? 'σ Maks' : `${koma(tegangan(p.F, p.L, b, p.h), 1)} MPa`),
    jalan: simbol ? undefined : { nama: 'Naikkan Beban', detik(p, dt) { p.F += dt * 350; if (p.F > FM) p.F = 0; } },
    ket: polos ? 'Muka x = 0 dijepit (Fixed) dan gaya F bekerja ke bawah di muka ujung. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : simbol ? 'Lendutan digambar diperbesar. Warna biru berarti tegangan rendah dan merah berarti tinggi. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
        : 'Tarik panah gaya ke bawah atau geser F. Tambah tebal h sedikit saja: δ turun dengan h³, sedangkan σ turun dengan h². Skala warna selalu dari 0 sampai σ maks saat itu.',
  });
}

/* Gambar 6 kiri dan Tugas 4: hantaran kalor tunak. */
function termal(host, opsi, simbol) {
  const h = H0, balok = balokFem(), dinding = mesh(jepitan(B, ...(opsi.jepit || [-14, 32])), bajaGelap()), ukur = mesh(null, bajaPutar({ color: ABU.terang })), arus = mesh(gabung([0, 1, 2].map(() => panahPadat(20, 3, true))), kuning());
  ganti(ukur, 1, () => putaran([[0, 0], [1.1, 3], [1.1, 26], [2.6, 27], [2.6, 36], [0, 36]], false, 28));
  const q = (p) => p.k * B * h * 1e-6 * p.dT / (p.L / 1000), suhu = (p, x) => 300 + p.dT * (1 - x / p.L), panah = [0, 1, 2].map(() => mesh(panahPadat(20, 3, true), kuning()));
  return peraga(host, opsi, {
    aria: 'Peraga 3D batang dengan suhu turun linear dari muka panas ke muka dingin', p: { dT: 80, L: L0, k: 50, x: 90, t: 0.4 }, lantai: -14, simbolDiam: true,
    geseran: [{ n: 'dT', label: 'Beda Suhu ΔT', min: 10, max: 300, langkah: 5, teks: (v) => `${Math.round(v)} K` }, { n: 'L', label: 'Panjang L', min: 100, max: 220, langkah: 5, teks: mm }, { n: 'k', label: 'Konduktivitas k', min: 10, max: 400, langkah: 5, teks: (v) => `${Math.round(v)} W/(m·K)` }, { n: 'x', label: 'Posisi Titik Ukur x', min: 0, max: 220, langkah: 5, teks: mm }],
    rem(p) { p.x = Math.min(p.x, p.L); },
    benda: [{ id: 'balok', nama: 'Batang Baja', info: (p) => `${Math.round(p.L)} × ${B} × ${h} mm`, mesh: balok.mesh }, { id: 'dinding', nama: 'Fixed', info: 'jepitan tetap ada pada analisis termal', mesh: [dinding] },
      { id: 'ukur', nama: 'Titik Ukur', info: (p) => `x = ${Math.round(p.x)} mm`, mesh: [ukur], dof: ['x'], tampil: () => !simbol, pose: (p, s) => s.set(Math.min(p.L - 3, Math.max(4, p.x)), B / 2, h) },
      ...panah.map((m, i) => ({ id: `arus${i}`, nama: 'Aliran Kalor', info: (p) => `q = ${koma(q(p), 2)} W`, mesh: [m], pose: (p, s) => s.set(26 + ((p.t + i / 3) % 1) * (p.L - 32), -12, h / 2) }))],
    susun(p) { balok.atur({ muka: mukaBalok(p.L, B, h, 36, 6, 3), nilai: ([x]) => 1 - x / p.L, jaring: true, acak: 0, lebar: 0.2, kunci: p.L }); },
    arah: { iso: [0.5, -1, 0.6] }, batas: () => ({ min: [-18, -34, -10], max: [246, 44, 52] }), batasTetap: true,
    ukuran: (p) => [[[0, 0, 0], [p.L, 0, 0], [0, -26, 0], simbol ? 'L' : `L = ${Math.round(p.L)}`, { dy: 13 }], ...(simbol ? [[[p.L, 0, 0], [p.L, B, 0], [10, 0, 0], 'b', { dx: 12, dy: 6 }], [[p.L, B, 0], [p.L, B, h], [8, 0, 0], 'h', { dx: 12 }]] : [])],
    label: (p) => [{ t: simbol ? 'T₀ + ΔT' : `T₁ = ${300 + Math.round(p.dT)} K`, p: simbol ? [0, B / 2, h] : [0, B, h], dx: simbol ? 30 : 16, dy: simbol ? -26 : -20 }, { t: simbol ? 'T₀' : 'T₂ = 300 K', p: simbol ? [p.L, B / 2, h] : [p.L, B, h], dx: 4, dy: simbol ? -26 : -18 }, ...(simbol ? [] : [{ t: `T(${Math.round(p.x)}) = ${koma(suhu(p, p.x), 1)} K`, k: 'u', p: [Math.min(p.L - 3, Math.max(4, p.x)), B / 2, h + 36], dy: -14 }]), ...(simbol ? [{ t: 'q', k: 'u', p: [p.L / 2, -12, h / 2], dy: 18 }] : [])],
    nilai: (p) => [['A = b·h', `${B * h} mm²`], ['Gradien ΔT/L', `${ribuan(p.dT / p.L * 1000)} K/m`], ['q = k·A·ΔT/L', `${koma(q(p), 2)} W`], ['Suhu di Titik Ukur', `${koma(suhu(p, p.x), 1)} K`]],
    atas: LEGENDA, perbarui: (p, $) => setelLegenda($, 'Suhu', simbol ? 'T₀' : '300 K', simbol ? 'T₀ + ΔT' : `${300 + Math.round(p.dT)} K`),
    jalan: { nama: 'Alirkan Kalor', detik(p, dt) { p.t = (p.t + dt * Math.min(0.9, 0.06 + q(p) / 90)) % 1; } },
    ket: simbol ? 'Kalor mengalir dari muka panas (merah) ke muka dingin (biru). Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Geser titik ukur sepanjang batang: suhu turun dengan laju tetap. Ubah k menjadi 235 W/(m·K), mendekati aluminium: warna tidak berubah, tetapi q berlipat dan panah bergerak lebih cepat.',
  });
}

/* Gambar 6 kanan dan Tugas 5: mode getar kantilever. */
const bentukMode = (n) => { const b = BETA[n], s = (Math.cosh(b) + Math.cos(b)) / (Math.sinh(b) + Math.sin(b)), f = (u) => Math.cosh(b * u) - Math.cos(b * u) - s * (Math.sinh(b * u) - Math.sin(b * u)), m = Math.abs(f(1)); return (u) => f(u) / m; };
const MODE = [0, 1, 2].map(bentukMode), frekuensi = (n, L, h) => BETA[n] ** 2 / (2 * Math.PI) * (h / 1000) * Math.sqrt(E * 1e6 / (12 * RHO)) / (L / 1000) ** 2;
function getar(host, opsi, simbol) {
  const b = opsi.b ?? B, balok = balokFem(), dinding = mesh(jepitan(b, ...(opsi.jepit || [-46, 60])), bajaGelap()), AM = opsi.am ?? 26, pilih = pilihTombol('n', ['Mode 1', 'Mode 2', 'Mode 3'], 'Mode getar');
  return peraga(host, opsi, {
    aria: 'Peraga 3D kantilever yang bergetar pada mode lentur', p: { n: 0, L: L0, h: simbol ? 12 : H0, t: Math.PI / 2 }, lantai: -46, simbolDiam: true,
    geseran: [{ n: 'L', label: 'Panjang L', min: 120, max: 220, langkah: 5, teks: mm }, { n: 'h', label: 'Tebal h', min: 5, max: 25, langkah: 1, teks: mm }],
    benda: [{ id: 'balok', nama: 'Kantilever', info: (p) => `${Math.round(p.L)} × ${b} × ${Math.round(p.h)} mm, baja`, mesh: balok.mesh }, { id: 'dinding', nama: 'Fixed', info: 'tanpa beban', mesh: [dinding] }],
    susun(p) { const f = MODE[p.n], a = Math.sin(p.t) * AM; balok.atur({ muka: mukaBalok(p.L, b, p.h, 48, 4, 3), peta: lentur((x) => a * f(Math.max(0, x) / p.L), p.h / 2), nilai: ([x]) => Math.abs(f(x / p.L)), jaring: mukaBalok(p.L, b, p.h, 36, 6, 3), acak: 0, lebar: 0.2, kunci: [p.n, p.L, p.h, a] }); },
    arah: { iso: [0.55, -1, 0.42] }, batas: () => ({ min: [-18, -14, -40], max: [226, 46, 60] }), batasTetap: true,
    garis(p, G) { const f = MODE[p.n], z = p.h / 2; G.putus([0, -0.6, z], [p.L + 6, -0.6, z], 'a', 28); for (const s of [1, -1]) { const t = Array.from({ length: 49 }, (_, i) => [i / 48 * p.L, -0.6, z + s * AM * f(i / 48)]); for (let i = 0; i < 48; i += 2) G.ruas(t[i], t[i + 1], 'u'); } if (simbol) { G.ukur([0, 0, 0], [p.L, 0, 0], [0, 0, -34], 'u'); G.ukur([0, 0, 0], [0, 0, p.h], [0, -20, 0], 'u'); } },
    label: (p) => (simbol ? [{ t: 'L', k: 'u', p: [p.L / 2, 0, -34], dy: 13 }, { t: 'h', k: 'u', p: [0, -20, p.h / 2], dx: -13 }] : []).concat({ t: 'Fixed', p: [-9, b / 2, 60], dy: -12 }),
    nilai: (p) => [0, 1, 2].map((n) => [`${n === p.n ? '▸ ' : ''}f${'₁₂₃'[n]}`, `${ribuan(frekuensi(n, p.L, p.h), 1)} Hz`]),
    atas: simbol ? LEGENDA : pilih.atas + LEGENDA, siap: pilih.siap, perbarui(p, $) { pilih.perbarui(p, $); setelLegenda($, 'Simpangan', '0', 'Terbesar'); },
    jalan: { nama: 'Getarkan', detik(p, dt) { p.t = (p.t + dt * (4 + 2 * p.n)) % (Math.PI * 2); } },
    ket: simbol ? 'Garis kuning adalah batas simpangan mode 1. Getaran digambar jauh lebih lambat dan lebih besar daripada aslinya. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Gerak digambar jauh lebih lambat dan simpangannya diperbesar; frekuensi yang ditulis adalah nilai Persamaan (6). Tebalkan balok lalu panjangkan: f naik sebanding h, tetapi turun dengan L².',
  });
}

/* Gambar 7: tahap praktik; angka FEM = hasil yang ditulis pada langkah praktik. */
function praktik(host, opsi) {
  const TAHAP = ['Cube', 'Fixed dan Force', 'Mesh', 'Statik', 'Termal', 'Frekuensi'], balok = balokFem(), dinding = mesh(jepitan(B, -46, 44), bajaGelap()), panah = mesh(panahPadat(34), kuning()), X = 40;
  const pilih = pilihTombol('i', TAHAP, 'Langkah praktik'), y = garisLentur(F0 * 0.5452 / defleksi(F0, L0, B, H0), L0, B, H0);
  const NILAI = [
    [['Shape.Volume', '81.000 mm³'], ['Massa', '635,85 g']], [['Fixed', 'muka x = 0'], ['Force', '500 N, arah −Z']], [['Maximum Size', '7,5 mm'], ['Simpul', '2.360'], ['Elemen Tet10', '1.166']],
    [['δ CalculiX', '0,5452 mm'], ['δ Rumus', '0,5486 mm'], ['Lendutan Digambar', `×${X}`]], [['Temperature', '300–380 K'], ['q Rumus', '10,00 W']], [['f₁ CalculiX', '387,8 Hz'], ['f₁ Rumus', '386,8 Hz']],
  ];
  return peraga(host, opsi, {
    aria: 'Peraga 3D tahap praktik kantilever dari geometri sampai frekuensi', p: { i: 3 }, geseran: [{ n: 'i', min: 0, max: 5, langkah: 1 }], lantai: -46,
    benda: [{ id: 'balok', nama: 'Cube', info: `${L0} × ${B} × ${H0} mm`, mesh: balok.mesh }, { id: 'dinding', nama: 'ConstraintFixed', info: 'muka x = 0', mesh: [dinding], tampil: (p) => p.i > 0 },
      { id: 'panah', nama: 'ConstraintForce', info: '500 N arah −Z', mesh: [panah], tampil: (p) => p.i >= 1 && p.i <= 3, pose: (p, q) => q.set(L0 - 5, B / 2, H0 + 0.4 - (p.i === 3 ? y(L0 - 5) * X : 0)) }],
    susun(p) {
      const i = p.i; balok.atur({ muka: mukaBalok(L0, B, H0, i === 2 ? 24 : 44, 4, i === 2 ? 2 : 6), peta: i === 3 ? lentur((x) => -y(x) * X, H0 / 2) : i === 5 ? lentur((x) => 24 * MODE[0](Math.max(0, x) / L0), H0 / 2) : undefined,
        nilai: i === 3 ? lenturRelatif(L0, H0) : i === 4 ? ([x]) => 1 - x / L0 : i === 5 ? ([x]) => MODE[0](x / L0) : null, jaring: i >= 2 && mukaBalok(L0, B, H0, 24, 4, 2), acak: i === 2 ? 0.24 : 0, lebar: i === 2 ? 0.4 : 0.22, kunci: i });
    },
    arah: { iso: [0.55, -1, 0.45] }, batas: () => ({ min: [-18, -20, -40], max: [208, 46, 58] }), batasTetap: true,
    ukuran: (p) => (p.i <= 1 ? [[[0, 0, 0], [L0, 0, 0], [0, -14, 0], '180', { dy: 13 }], [[L0, 0, 0], [L0, B, 0], [10, 0, 0], '30', { dx: 14, dy: 6 }], [[L0, B, 0], [L0, B, H0], [8, 0, 0], '15', { dx: 14 }]] : []),
    label: (p) => [...(p.i >= 1 && p.i <= 3 ? [{ t: 'F = 500 N', k: 'u', p: [L0 - 5, B / 2, H0 + 34 - (p.i === 3 ? 22 : 0)], dy: -14 }] : []), ...(p.i > 0 ? [{ t: 'Fixed', p: [-9, B / 2, 44], dy: -12 }] : []), ...(p.i === 4 ? [{ t: '380 K', p: [0, 0, H0], dx: 34, dy: -22 }, { t: '300 K', p: [L0, 0, H0], dy: -26 }] : [])],
    nilai: (p) => NILAI[p.i],
    atas: pilih.atas + LEGENDA, siap: pilih.siap, perbarui(p, $) { pilih.perbarui(p, $); setelLegenda($, ...[['Tegangan Lentur', '0', '80,0 MPa'], ['Suhu', '300 K', '380 K'], ['Simpangan Mode 1', '0', 'Terbesar']][Math.max(0, p.i - 3)], p.i >= 3); },
    ket: (p) => ['Langkah 1: Part Box 180 × 30 × 15 mm. Cocokkan volume dan massanya sebelum membuat Analysis.', 'Langkah 3: Fixed di muka x = 0 dan Force di muka x = 180 dengan arah −Z.', 'Langkah 4: mesh Gmsh Element Order 2nd. Pola rusuk di sini ilustrasi; jumlah simpul dan elemennya dari hasil praktik.', 'Langkah 5 dan 6: solver Static. Kontur tegangan digambar dari rumus lentur, lalu dibandingkan dengan hasil CalculiX.', 'Langkah 7: Force dihapus, kedua muka ujung diberi suhu, dan solver diganti menjadi Thermo Mechanical.', 'Langkah 7: solver Frequency hanya memerlukan Fixed dan massa jenis. Mode pertama adalah lentur arah tebal.'][p.i],
  });
}

/** Batang skala warna 100 × 8 mm untuk legenda pada gambar statis. */
const skala = (host, opsi) => { const g = balokFem(); return peraga(host, opsi, { aria: 'Skala warna kontur', p: {}, geseran: [], benda: [{ id: 'skala', nama: 'Skala Warna', info: '', mesh: g.mesh }], susun: () => g.atur({ muka: mukaBalok(100, 4, 8, 60, 1, 1), nilai: ([x]) => x / 100, jaring: false, kunci: 1 }), batas: () => ({ min: [0, 0, 0], max: [100, 4, 8] }), nilai: () => [], ket: '' }); };

export const pasang = pilihan({ mesh: meshBalok, elemen, beban, statik, termal, getar, praktik, skala });
