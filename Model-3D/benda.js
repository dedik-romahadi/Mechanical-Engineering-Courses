/**
 * Pustaka bentuk padat untuk peraga 3D tiap modul (Model-3D/cad-NN.js, dst.), di atas mesin.js.
 * Satuan mm, sumbu Z ke atas. Bentuk dibuat ulang saat parameternya berubah lewat ganti().
 */
import { T, PUTAR, ABU, logam, kuning, ekstrusi, poligon, pasangPeraga } from './mesin.js';

export * from './mesin.js';

/** Baja abu-abu untuk hasil ekstrusi (bergaris gerinda) dan untuk benda putar (halus). */
export const baja = (o) => logam(ABU.sedang, { mm: true, ...o });
export const bajaPutar = (o) => logam(ABU.sedang, { roughness: 0.34, ...o });
/** Kuning tembus pandang: sketsa, bahan yang dibuang, atau bidang bantu. */
export const kaca = (warna = 0xffc400, opasitas = 0.4, o = {}) => new T.MeshStandardMaterial({ color: warna, metalness: 0, roughness: 0.55, transparent: true, opacity: opasitas, depthWrite: false, ...o });
export const mesh = (g, m, bayangan = true) => { const x = new T.Mesh(g || new T.BufferGeometry(), m); if (!bayangan) x.castShadow = null; return x; };
/** Mengganti geometri mesh hanya bila kunci parameternya berubah. */
export function ganti(m, kunci, buat) {
  const k = JSON.stringify(kunci); if (m.userData.kunci === k) return;
  m.userData.kunci = k; m.geometry?.dispose(); m.geometry = buat();
}

/** Menyatukan beberapa geometri (posisi, normal, uv). */
export function gabung(daftar) {
  const pos = [], nor = [], uv = [];
  for (let g of daftar) {
    if (g.index) g = g.toNonIndexed();
    const a = g.attributes, n = a.position.count;
    pos.push(...a.position.array); nor.push(...a.normal.array);
    if (a.uv) uv.push(...a.uv.array); else for (let i = 0; i < n; i++) uv.push(0, 0);
  }
  const h = new T.BufferGeometry();
  h.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); h.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); h.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return h;
}

/** Segi empat a×b dengan keempat sudut dibulatkan (`miring` = dipotong 45°); lubang [cx, cy, r]. */
export function kotakBulat(x0, y0, a, b, f, lubang = [], miring = false, n = 10) {
  const t = [];
  if (f < 1e-6) t.push([x0, y0], [x0 + a, y0], [x0 + a, y0 + b], [x0, y0 + b]);
  else for (const [cx, cy, s] of [[x0 + a - f, y0 + f, -1], [x0 + a - f, y0 + b - f, 0], [x0 + f, y0 + b - f, 1], [x0 + f, y0 + f, 2]]) {
    for (let i = 0; i <= (miring ? 1 : n); i++) { const u = (s + i / (miring ? 1 : n)) * Math.PI / 2; t.push([cx + f * Math.cos(u), cy + f * Math.sin(u)]); }
  }
  return poligon(t, lubang);
}
/** Alur obround (slot) berpusat di (cx, cy): L = jarak antarpusat, d = lebar; sebagai Path lubang atau Shape. */
export function obround(cx, cy, L, d, Jenis = T.Path) {
  const s = new Jenis(), r = d / 2;
  s.absarc(cx + L / 2, cy, r, -Math.PI / 2, Math.PI / 2, false); s.absarc(cx - L / 2, cy, r, Math.PI / 2, Math.PI * 1.5, false); s.closePath();
  return s;
}

/** Bidang tipis dari sebuah bentuk, dipetakan (x, y) → (r, z) pada sudut putar tertentu di sekitar sumbu Z. */
function tutup(bentuk, sudut, balik) {
  const g = ekstrusi(bentuk, 0.01); g.rotateX(Math.PI / 2); if (balik) g.translate(0, 0.01, 0); g.rotateZ(sudut); return g;
}
/** Revolution profil tertutup [[r, z], …] (berlawanan arah jarum jam) sejauh `sudut` radian mulai bidang XZ. */
export function revolusi(profil, sudut = PUTAR, ruas = 64) {
  const n = Math.max(2, Math.ceil(ruas * sudut / PUTAR)), pos = [], nor = [], m = profil.length;
  for (let i = 0; i < m; i++) {
    const [r0, z0] = profil[i], [r1, z1] = profil[(i + 1) % m], p = Math.hypot(r1 - r0, z1 - z0);
    if (p < 1e-9 || (r0 < 1e-9 && r1 < 1e-9)) continue;
    const nr = (z1 - z0) / p, nz = -(r1 - r0) / p;
    for (let k = 0; k < n; k++) {
      const a = sudut * k / n, b = sudut * (k + 1) / n, v = (r, z, t) => { pos.push(r * Math.cos(t), r * Math.sin(t), z); nor.push(nr * Math.cos(t), nr * Math.sin(t), nz); };
      if (r0 > 1e-9) { v(r0, z0, a); v(r0, z0, b); v(r1, z1, b); }
      if (r1 > 1e-9) { v(r0, z0, a); v(r1, z1, b); v(r1, z1, a); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  if (sudut > PUTAR - 1e-6) return gabung([g]);
  const s = poligon(profil); return gabung([g, tutup(s, 0, false), tutup(s, sudut, true)]);
}
/** Pipa pejal jari-jari r sepanjang busur R di bidang XZ (pusat titik asal), dari sudut 0 sejauh `sudut`. */
export function siku(R, r, sudut, ruas = 48, sisi = 40) {
  const n = Math.max(2, Math.ceil(ruas * sudut / (Math.PI / 2))), pos = [], nor = [];
  const v = (t, f) => { const c = Math.cos(f), s = Math.sin(f), q = R + r * c; pos.push(q * Math.cos(t), r * s, q * Math.sin(t)); nor.push(c * Math.cos(t), s, c * Math.sin(t)); };
  for (let i = 0; i < n; i++) for (let k = 0; k < sisi; k++) {
    const a = sudut * i / n, b = sudut * (i + 1) / n, f = PUTAR * k / sisi, h = PUTAR * (k + 1) / sisi;
    v(a, f); v(b, h); v(b, f); v(a, f); v(a, h); v(b, h);
  }
  for (const [t, d] of [[0, -1], [sudut, 1]]) for (let k = 0; k < sisi; k++) {
    const f = PUTAR * k / sisi, h = PUTAR * (k + 1) / sisi, N = [-Math.sin(t) * d, 0, Math.cos(t) * d];
    const u = (g, q) => { const x = R + q * Math.cos(g); pos.push(x * Math.cos(t), q * Math.sin(g), x * Math.sin(t)); nor.push(...N); };
    u(0, 0); u(d > 0 ? f : h, r); u(d > 0 ? h : f, r);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  return gabung([g]);
}
/** Benda bermuka datar dari daftar muka [[x, y, z], …] (cembung, dilihat dari luar berlawanan arah jarum jam). */
export function bidangBanyak(muka) {
  const pos = [], nor = [], uv = [], a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3(), u = new T.Vector3();
  for (const f of muka) {
    a.set(...f[1]).sub(b.set(...f[0])); b.set(...f[2]).sub(n.set(...f[0])); n.crossVectors(a, b).normalize(); u.copy(a).normalize(); const w = new T.Vector3().crossVectors(n, u);
    for (let i = 1; i < f.length - 1; i++) for (const q of [f[0], f[i], f[i + 1]]) { pos.push(...q); nor.push(n.x, n.y, n.z); a.set(...q); uv.push(a.dot(u), a.dot(w)); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return g;
}
/** Loft bersisi datar antara dua poligon cembung bertitik sama banyak pada z0 dan z1. */
export function loft(bawah, atas, z0, z1) {
  const A = bawah.map(([x, y]) => [x, y, z0]), B = atas.map(([x, y]) => [x, y, z1]), n = A.length;
  return bidangBanyak([[...A].reverse(), B, ...A.map((q, i) => [q, A[(i + 1) % n], B[(i + 1) % n], B[i]])]);
}
/** Bagian poligon di kiri (atau kanan) garis x = c. */
export function potongX(f, c, kiri) {
  const di = ([x]) => (kiri ? x <= c + 1e-9 : x >= c - 1e-9), out = [];
  f.forEach((a, i) => { const b = f[(i + 1) % f.length]; if (di(a)) out.push(a); if (di(a) !== di(b) && Math.abs(b[0] - a[0]) > 1e-9) { const t = (c - a[0]) / (b[0] - a[0]); out.push([c, a[1] + t * (b[1] - a[1])]); } });
  return out;
}
/** Membuang segitiga pada bidang sambungan (koordinat sumbu = nilai) supaya potongan menyatu tanpa muka dalam. */
export function buangTutup(g, sumbu, nilai) {
  if (g.index) g = g.toNonIndexed();
  const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array, p = [], n = [], u = [];
  for (let i = 0; i < P.length; i += 9) { if ([0, 3, 6].every((k) => Math.abs(P[i + k + sumbu] - nilai) < 1e-4)) continue; for (let k = 0; k < 9; k++) { p.push(P[i + k]); n.push(N[i + k]); } const j = i / 3 * 2; for (let k = 0; k < 6; k++) u.push(U[j + k]); }
  const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(p, 3)); h.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); h.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); return h;
}
/** Garis tepi putus-putus atau penuh dari titik-titik berurutan, digambar lewat pengumpul Garis. */
export const jalur = (G, titik, w = 'u', tutup = false) => { for (let i = 0; i < titik.length - (tutup ? 0 : 1); i++) G.ruas(titik[i], titik[(i + 1) % titik.length], w); };

/**
 * pasangPeraga() dengan garis ukur ringkas. spek.ukuran(p, simbol) → [[a, b, geser, teks, {w, dx, dy}], …]:
 * satu entri = garis ukur a–b digeser sejauh `geser`, dengan labelnya di tengah. spek.garis dan spek.label tetap dipakai.
 */
export function peraga(host, opsi, spek) {
  const { ukuran, garis, label } = spek, simbol = !!opsi.simbol;
  if (!ukuran) return pasangPeraga(host, opsi, spek);
  const tengah = ([a, b, g]) => a.map((v, i) => (v + b[i]) / 2 + g[i]);
  return pasangPeraga(host, opsi, {
    ...spek,
    garis(p, G) { garis?.(p, G); for (const [a, b, g, , o = {}] of ukuran(p, simbol)) G.ukur(a, b, g, o.w || 'u'); },
    label: (p) => [...ukuran(p, simbol).filter((u) => u[3]).map((u) => ({ t: u[3], k: 'u', p: tengah(u), dx: u[4]?.dx, dy: u[4]?.dy })), ...(label?.(p) || [])],
  });
}
/** Memilih peraga menurut opsi.jenis; dipakai berkas modul: export const pasang = pilihan({…}). */
export const pilihan = (daftar) => (host, opsi = {}) => {
  const f = daftar[opsi.jenis]; if (!f) throw new Error(`jenis peraga tidak dikenal: ${opsi.jenis}`);
  return f(host, opsi, !!opsi.simbol);
};
