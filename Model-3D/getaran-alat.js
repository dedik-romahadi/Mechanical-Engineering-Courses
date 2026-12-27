/**
 * Pustaka alat uji getaran untuk peraga 3D Getaran Mekanik (Model-3D/getaran-NN.js): pegas heliks, peredam, massa,
 * pondasi, kolom lentur, rotor, bantalan, motor, sensor, dan rekaman x(t). Satuan mm, sumbu Z ke atas.
 * Bentuk yang berubah tiap gambar (pegas, kolom, karet) memperbarui titiknya di tempat, tanpa geometri baru.
 */
import { T, PUTAR, RAD, koma, logam, kuning, karet, bajaHitam, ABU, ekstrusi, poligon, cakram, putaran, silinder, baja, bajaPutar, mesh, ganti, gabung, kotakBulat, revolusi, peraga } from './benda.js';

export * from './benda.js';

/* ── Angka ── */
/** Angka dengan paling banyak d desimal, tanpa nol di belakang koma. */
export const angka = (v, d = 2) => { const s = koma(v, d); return d ? s.replace(/,?0+$/, '') : s; };
export const { sin, cos, sqrt, PI, exp, abs, atan2, hypot, max, min, floor } = Math;
/** Pembesaran dinamis, transmisibilitas, dan beda fase (rad) sistem satu derajat kebebasan. */
export const dmf = (r, z) => 1 / hypot(1 - r * r, 2 * z * r);
export const trans = (r, z) => hypot(1, 2 * z * r) * dmf(r, z);
export const fase = (r, z) => atan2(2 * z * r, 1 - r * r);
/** Getaran bebas dari simpangan awal 1 dan kecepatan awal 0: [x, v / ωn, a / ωn²] pada waktu t. */
export function bebas(t, w, z) {
  if (t <= 0) return [1, 0, -1];
  let x, v;
  if (z < 1 - 1e-6) { const s = sqrt(1 - z * z), d = w * s * t, e = exp(-z * w * t); x = e * (cos(d) + z / s * sin(d)); v = -e * sin(d) / s; }
  else if (z < 1 + 1e-6) { const e = exp(-w * t); x = e * (1 + w * t); v = -w * t * e; }
  else { const s = sqrt(z * z - 1), a = -z + s, b = -z - s, p = exp(a * w * t), q = exp(b * w * t); x = (a * q - b * p) / (a - b); v = a * b * (q - p) / (a - b); }
  return [x, v, -2 * z * v - x];
}

/* ── Bahan ── */
export const cat = (warna = 0x4b5157, o) => new T.MeshPhysicalMaterial({ color: warna, metalness: 0.1, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35, ...o });
export const beton = (o) => new T.MeshStandardMaterial({ color: 0x8d8c86, metalness: 0, roughness: 0.96, ...o });
export const bajaTerang = (o) => logam(ABU.terang, { roughness: 0.24, ...o });

/* ── Bentuk diam ── */
/** Balok a × b × h bersudut bulat; pusat alas di titik asal. */
export const balok = (a, b, h, f = 3, tumpul = 1) => ekstrusi(kotakBulat(-a / 2, -b / 2, a, b, f), h, min(tumpul, h / 3));
export const geser = (g, x = 0, y = 0, z = 0) => (g.translate(x, y, z), g);
/** Kepala baut segi enam di (x, y) mulai z. */
export function baut(x, y, z, r = 5, h = 5) { const g = new T.CylinderGeometry(r, r, h, 6); g.rotateX(PI / 2); return geser(g.toNonIndexed(), x, y, z + h / 2); }
/** Pelat dasar dengan empat baut. */
export const pelatDasar = (a, b, h, tepi = 14, r = 5) => gabung([balok(a, b, h, 6), ...[-1, 1].flatMap((i) => [-1, 1].map((j) => baut(i * (a / 2 - tepi), j * (b / 2 - tepi), h, r, r)))]);
export const batang = (r, a, b) => { const v = new T.Vector3(...b).sub(new T.Vector3(...a)), g = silinder(r, 0, v.length()); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), v.normalize())); return geser(g, ...a); };
/** Benda putar atau ekstrusi bersumbu Z dijadikan bersumbu X atau Y. */
export const keX = (g) => (g.rotateY(PI / 2), g);
export const keY = (g) => (g.rotateX(-PI / 2), g);
/** Mengubah sisi massa baja (kg) menjadi panjang rusuk kubus (mm). */
export const rusukBaja = (m) => Math.cbrt(m / 7.85e-6);
/** Diameter kawat baja (mm) pegas berkekakuan k (N/m): k = G·d⁴/(8·D³·n). */
export const kawat = (k, D, n) => (k / 1000 * 8 * D ** 3 * n / 79000) ** 0.25;

/* ── Bentuk yang bergerak ── */
function lentur(nTitik, indeks, bahan) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(nTitik * 3), 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(nTitik * 3), 3)); g.setIndex(indeks);
  const m = mesh(g, bahan);
  m.selesai = () => { g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.boundingSphere = null; g.boundingBox = null; };
  return m;
}
const _z = new T.Vector3(0, 0, 1), _v = new T.Vector3();
/** Pegas ulir tekan berujung rata: r = jari-jari kumparan, d = kawat, n = lilitan aktif. pasang(a, b) menempelkan kedua ujungnya. */
export function pegas({ r = 20, d = 4, n = 7, bahan } = {}) {
  const S = 10, RUAS = 24, mati = 1, N = Math.ceil((n + 2 * mati) * RUAS), idx = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S, c = a + S, e = b + S; idx.push(a, b, e, a, e, c); }
  const u0 = (N + 1) * S; for (let k = 0; k < 2; k++) for (let j = 0; j < S; j++) idx.push(u0 + k, ...(k ? [u0 - S + j, u0 - S + (j + 1) % S] : [(j + 1) % S, j]));
  const m = lentur(u0 + 2, idx, bahan || bajaTerang({ roughness: 0.3 })), P = m.geometry.attributes.position.array, Q = m.geometry.attributes.normal.array;
  let lama = '';
  m.pasang = (a, b, kawatBaru) => {
    _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _v.length(), w = kawatBaru || d, kunci = `${L.toFixed(3)}|${w.toFixed(3)}`;
    m.position.set(...a); m.quaternion.setFromUnitVectors(_z, _v.normalize()); if (kunci === lama) return; lama = kunci;
    const aktif = L - w - 2 * mati * w, z = (q) => (q < mati ? q * w : q > n + mati ? mati * w + aktif + (q - n - mati) * w : mati * w + aktif * (q - mati) / n);
    for (let i = 0; i <= N; i++) {
      const q = i / N * (n + 2 * mati), t = q * PUTAR, c = cos(t), s = sin(t), naik = (z(min(q + 0.01, n + 2 * mati)) - z(max(q - 0.01, 0))) / 0.02 / (PUTAR * r), h = 1 / hypot(1, naik), zc = w / 2 + z(q);
      const bx = s * naik * h, by = -c * naik * h, bz = h;                       // binormal: tegak lurus kawat dan arah radial
      for (let j = 0; j < S; j++) {
        const f = PUTAR * j / S, cf = cos(f), sf = sin(f), k = (i * S + j) * 3, nx = c * cf + bx * sf, ny = s * cf + by * sf, nz = bz * sf;
        P[k] = r * c + nx * w / 2; P[k + 1] = r * s + ny * w / 2; P[k + 2] = zc + nz * w / 2; Q[k] = nx; Q[k + 1] = ny; Q[k + 2] = nz;
      }
    }
    for (const [k, i, a2] of [[0, 0, -1], [1, N, 1]]) { const t = i / N * (n + 2 * mati) * PUTAR, o = (u0 + k) * 3; P[o] = r * cos(t); P[o + 1] = r * sin(t); P[o + 2] = w / 2 + z(i / N * (n + 2 * mati)); Q[o] = -sin(t) * a2; Q[o + 1] = cos(t) * a2; Q[o + 2] = 0; }
    m.selesai();
  };
  return m;
}
/**
 * Peredam viskos (dashpot) terbuka sebagian: tabung berisi minyak, torak berlubang, dan batang.
 * tabung dipasang dengan alasnya di titik asal; torak.naik(z) = tinggi muka bawah torak; batangnya sepanjang `batang` di atas torak.
 */
export function peredam({ R = 16, H = 70, batang: B = 90, buka = 250, minyak = true, lubang = 6 } = {}) {
  const t = 3, r = R - t, awal = -(360 - (360 - buka) / 2) * RAD;
  const putarBuka = (g) => { g.rotateZ(-PI / 2 + (360 - buka) / 2 * RAD); return g; };
  const tabung = mesh(gabung([putarBuka(revolusi([[0, 0], [R, 0], [R, H], [5.5, H], [5.5, H - 5], [r, H - 5], [r, 5], [0, 5]], buka * RAD, 72))]), bajaPutar());
  const isi = mesh(minyak ? putarBuka(revolusi([[0, 5.2], [r - 0.2, 5.2], [r - 0.2, H - 14], [0, H - 14]], buka * RAD, 64)) : null, new T.MeshPhysicalMaterial({ color: 0xc98a12, metalness: 0, roughness: 0.15, transparent: true, opacity: 0.34, depthWrite: false }), false);
  const L = [...Array(lubang)].map((_, i) => [cos(i / lubang * PUTAR) * r * 0.62, sin(i / lubang * PUTAR) * r * 0.62, r * 0.13]);
  const torak = mesh(gabung([ekstrusi(cakram(r - 0.6, L), 9, 0.6), silinder(4, 9, B)]), kuning({ mm: true }));
  void awal; torak.naik = (z) => { torak.position.z = z; };
  return { tabung, isi, torak, dalam: [5, H - 5 - 9], panjang: B + 9, mesh: [tabung, isi, torak] };
}
/** Kolom atau bilah lentur berpenampang b × t dari (x0, z0) ke (x1, z1); kedua ujung dijepit (bentuk S) atau ujung atas bebas. */
export function kolom({ b = 8, t = 4, bebas: ujungBebas = false, bahan } = {}) {
  const N = 16, idx = [], m = (() => { for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = i * 8 + k * 2, c = a + 8; idx.push(a, a + 1, c + 1, a, c + 1, c); } return lentur((N + 1) * 8, idx, bahan || bajaTerang()); })();
  const P = m.geometry.attributes.position.array, Q = m.geometry.attributes.normal.array;
  m.pasang = (x0, y, z0, x1, z1) => {
    const D = x1 - x0, H = z1 - z0;
    for (let i = 0; i <= N; i++) {
      const s = i / N, q = ujungBebas ? s * s * (3 - s) / 2 : s * s * (3 - 2 * s), dq = (ujungBebas ? (6 * s - 3 * s * s) / 2 : 6 * s - 6 * s * s) * D / H, l = hypot(1, dq), c = 1 / l, n = dq / l, X = x0 + D * q, Z = z0 + H * s;
      const sudut = [[-t / 2, -b / 2], [t / 2, -b / 2], [t / 2, b / 2], [-t / 2, b / 2]], arah = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      for (let k = 0; k < 4; k++) for (let e = 0; e < 2; e++) { const [u, w] = sudut[(k + e) % 4], [nu, nw] = arah[k], o = (i * 8 + k * 2 + e) * 3; P[o] = X + u * c; P[o + 1] = y + w; P[o + 2] = Z - u * n; Q[o] = nu * c; Q[o + 1] = nw; Q[o + 2] = -nu * n; }
    }
    m.selesai();
  };
  return m;
}
/** Panah padat; arahkan(a, v) memasang pangkal di a dan ujung di a + v (disembunyikan bila sangat pendek). */
export function panah(bahan, r = 2.6) {
  const m = mesh(null, bahan, false);
  m.arahkan = (a, v) => {
    const L = hypot(...v); m.visible = L > 1.5; if (!m.visible) return; const k = min(12, L * 0.6);
    ganti(m, Math.round(L * 2), () => putaran([[0, 0], [r, 0], [r, L - k], [r * 2.4, L - k], [0, L]], false, 20)); m.position.set(...a); m.quaternion.setFromUnitVectors(_z, _v.set(v[0] / L, v[1] / L, v[2] / L));
  };
  return m;
}

/* ── Rekaman x(t) ── */
/** Papan rekam gelap a × b setebal 3 mm (alas di titik asal, muka di +Z). */
export const papan = (a, b) => mesh(balok(a, b, 3, 4, 0.6), new T.MeshStandardMaterial({ color: 0x232326, metalness: 0, roughness: 0.9 }));
/** Jejak pena: f(τ detik yang lalu) mm digambar dari `asal` ke arah u sepanjang L selama `lama` detik; v = arah simpangan. f mengembalikan null bila belum ada data. */
export function jejak(G, { asal, u, v, L, lama, f, warna = 'u', n = 150, tengah = true }) {
  const di = (s, q) => asal.map((o, i) => o + u[i] * s * L + v[i] * q);
  if (tengah) G.putus(di(0, 0), di(1, 0), 'a', 26);
  let a = null; for (let i = 0; i <= n; i++) { const q = f(i / n * lama); if (q === null) break; const b = di(i / n, q); if (a) G.ruas(a, b, warna); a = b; }
}

/**
 * Peraga yang bergetar: keadaan p.t (detik sebenarnya) bertambah dt / lambat. Penggeser tidak menghentikan gerak.
 *   lambat   kali perlambatan, angka atau fungsi p      tombol  nama tombol jalan
 *   lepas    nama keadaan simpangan awal: bila diubah saat diam, waktu kembali ke 0 (massa ditarik lalu dilepas)
 */
export function getar(host, opsi, spek) {
  let api = null, lama = spek.p[spek.lepas];
  const L = (p) => (typeof spek.lambat === 'function' ? spek.lambat(p) : spek.lambat || 1);
  return peraga(host, opsi, {
    simbolDiam: true, batasTetap: true, ...spek, batas: (p) => { const b = spek.batas(p); return { min: b.min, max: [b.max[0], b.max[1], b.max[2] + (b.max[0] - b.min[0]) * (spek.ruang ?? 0.1)] }; },   // ruang untuk panel nilai di atas benda
    p: { t: 0, ...spek.p },
    jalan: { nama: spek.tombol || 'Getarkan', detik(p, dt) { const d = min(dt, 0.1) / L(p); if (spek.detik) spek.detik(p, d); else p.t += d; } },
    rem(p) { spek.rem?.(p); if (spek.lepas && p[spek.lepas] !== lama) { lama = p[spek.lepas]; if (api && !api.st.jalan) p.t = 0; } },
    siap(a) {
      api = a; const w = a.$('[data-geseran]'); let jalan = false;
      w.addEventListener('input', () => { jalan = a.st.jalan; }, true); w.addEventListener('input', () => { if (jalan && !a.st.jalan) a.$('[data-a=jalan]').click(); });
      spek.siap?.(a);
    },
  });
}
/** Deretan tombol pilihan yang mengisi keadaan `n`: atas = html, lalu panggil pasang(api) di siap dan tandai(p, $) di perbarui. */
export function tombolPilih(n, isi, label) {
  return {
    html: `<div class="baris"><span class="grup" role="group" aria-label="${label}" data-pilih="${n}">${isi.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`,
    pasang(api, ubah) { api.$(`[data-pilih=${n}]`).addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) { const jalan = api.st.jalan; api.atur({ [n]: Number(t.dataset.i), ...(ubah ? ubah(Number(t.dataset.i)) : {}) }); if (jalan !== api.st.jalan) api.$('[data-a=jalan]').click(); } }); },
    tandai(p, $) { for (const b of $(`[data-pilih=${n}]`)?.children || []) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === p[n])); },
  };
}

/* ── Alat uji satu derajat kebebasan ── */
/** Dasar, pegas, peredam, dan massa tegak. pasang(x, k) menaruh massa x mm dari titik setimbang; atas = tinggi muka atas massa saat x = 0. */
export function rigTegak({ X = 0, ZS = 140, hm = 62, lebar = 150, tebal = 84, D = 42, n = 6, massa: bahanMassa, tambahan = [], jarak = 44 } = {}) {
  const dasar = mesh(gabung([pelatDasar(lebar + 80, tebal + 46, 14), geser(silinder(26, 14, 5), -jarak, 0, 0), geser(silinder(20, 14, 5), jarak, 0, 0)]), cat());
  const massa = mesh(gabung([balok(lebar, tebal, hm, 5, 1.6), geser(silinder(16, -4, 4.5), jarak, 0, 0), geser(silinder(26, -4, 4.5), -jarak, 0, 0), ...tambahan]), bahanMassa || baja());
  const ulir = pegas({ r: D / 2, n }), dp = peredam({ R: 17, H: ZS - 54, batang: ZS - 70 });
  dasar.position.x = X; for (const q of dp.mesh) q.position.x = X + jarak; 
  return {
    dasar, massa, ulir, dp, D, n, ZS, atas: ZS + hm, tengah: ZS + hm / 2,
    pasang(x, k, y = 0) { dasar.position.z = y; dp.tabung.position.z = dp.isi.position.z = 19 + y; ulir.pasang([X - jarak, 0, 19 + y], [X - jarak, 0, ZS + x - 4], kawat(k, D, n)); dp.torak.naik(ZS + x - 4 - dp.panjang); },   // y = gerak dasar
    benda: (x, o = {}) => [
      { id: 'dasar', nama: 'Dasar', info: 'penumpu tetap', mesh: [dasar] }, { id: 'pegas', nama: 'Pegas', info: o.pegas || ((p) => `k = ${angka(p.k, 0)} N/m`), mesh: [ulir] },
      { id: 'peredam', nama: 'Peredam', info: o.peredam || ((p) => `c = ${angka(p.c, 1)} N·s/m`), mesh: dp.mesh },
      { id: 'massa', nama: o.nama || 'Massa', info: o.massa || ((p) => `${angka(p.m, 1)} kg; tarik ke atas atau ke bawah lalu lepaskan`), mesh: [massa, ...(o.ikut || [])], dof: o.dof || ['A'], pose: (p, pos) => pos.set(X, 0, ZS + x(p)) },
    ],
  };
}
/** Papan rekam tegak a × b yang tepi kirinya di x dan tengahnya setinggi z. */
export function layarTegak(x, y, z, a, b) { const m = papan(a, b); m.rotation.x = PI / 2; m.position.set(x + a / 2, y + 3, z); return m; }

/* ── Mesin putar (sumbu poros = sumbu X) ── */
/** Bentuk datar (y, z) diekstrusi sepanjang X mulai x0. */
export const keYZ = (g, x0 = 0) => (g.rotateX(PI / 2), g.rotateZ(PI / 2), geser(g, x0, 0, 0));
export const porosX = (r, x0, L, tumpul = 1) => geser(keX(silinder(r, 0, L, tumpul)), x0, 0, 0);
export const cakramX = (R, x0, t, lubang = [], tumpul = 1) => geser(keX(ekstrusi(cakram(R, lubang), t, tumpul)), x0, 0, 0);
export const lubangLingkar = (n, R, r, awal = 0) => [...Array(n)].map((_, i) => [cos(awal + i / n * PUTAR) * R, sin(awal + i / n * PUTAR) * R, r]);
/** Motor listrik bersirip; sumbu poros di z = 0, kaki di z = −H, badan dari x = 0 ke x = −L. Kembalian: {badan, poros(panjang)}. */
export function motor({ R = 36, L = 104, H = 50, r = 8 } = {}) {
  const n = 28, P = []; for (let i = 0; i < n; i++) for (const [q, a] of [[R * 0.88, -0.27], [R, -0.2], [R, 0.2], [R * 0.88, 0.27]]) { const t = (i + a) / n * PUTAR; P.push([q * cos(t), q * sin(t)]); }
  const badan = gabung([
    geser(keX(ekstrusi(poligon(P), L - 34, 0)), -L + 22, 0, 0), geser(keX(silinder(R + 1, 0, 12, 2)), -12, 0, 0), geser(keX(silinder(R * 0.42, 0, 5, 1)), -0.5, 0, 0), geser(keX(silinder(R + 1, 0, 22, 4)), -L, 0, 0),
    ...lubangLingkar(4, R * 0.78, 1, PI / 4).map(([y, z]) => geser(keX(baut(0, 0, 0, 3.4, 3)), 0, y, z)),
    ...[-1, 1].map((s) => geser(balok(L * 0.62, 16, 9, 2), -L * 0.5, s * (R * 0.86), -H)), ...[-1, 1].map((s) => geser(balok(L * 0.5, 7, H - R * 0.42, 1.5), -L * 0.5, s * (R * 0.8), -H + 5)),
    ...[-1, 1].flatMap((s) => [-0.74, -0.26].map((a) => baut(a * L, s * (R * 0.86 + 3), -H + 9, 3.6, 3.4))), geser(balok(38, 34, 15, 3), -L * 0.52, 0, R * 0.9),
  ]);
  return { badan, poros: (A) => silinderX(r, -6, A + 6) };
}
const silinderX = (r, x0, L) => porosX(r, x0, L);
/** Rumah bantalan duduk (pillow block); sumbu lubang di z = 0, alas di z = −H, tebal t berpusat di x = 0. */
export function rumahBantalan({ r = 9, R = 22, H = 40, t = 22, lebar = 84 } = {}) {
  const P = [[-lebar / 2, -H], [lebar / 2, -H], [lebar / 2, -H + 10], [R + 6, -H + 10]]; for (let i = 0; i <= 24; i++) { const a = -0.25 + (PI + 0.5) * i / 24; P.push([R * cos(a), R * sin(a)]); } P.push([-R - 6, -H + 10], [-lebar / 2, -H + 10]);
  const s = poligon(P), l = new T.Path(); l.absarc(0, 0, r + 6, 0, PUTAR, true); s.holes.push(l);
  return gabung([keYZ(ekstrusi(s, t, 1.2), -t / 2), ...[-1, 1].map((k) => baut(0, k * (lebar / 2 - 9), -H + 10, 4.6, 4.4)), cincinX(r + 0.2, r + 5.4, -t / 2 + 2, t - 4)]);
}
export const cincinX = (a, b, x0, t) => geser(keX(putaran([[a, 0], [b, 0], [b, t], [a, t]], true, 48)), x0, 0, 0);
/** Kopling cakar dua belah (flens baja dan elemen karet) dari x0 sepanjang L. */
export const kopling = (R, x0, L) => ({ baja: gabung([porosX(R, x0, L * 0.36), porosX(R, x0 + L * 0.64, L * 0.36)]), karet: porosX(R * 0.94, x0 + L * 0.36, L * 0.28, 0.4) });
/** Accelerometer industri di titik asal, sumbu +Z: alas segi enam, badan, konektor, dan kabel ke arah [x, y, z] relatif. */
export function sensor({ s = 1, kabel = [[0, 0, 44], [16, 0, 58], [50, 0, 50]] } = {}) {
  const hex = new T.CylinderGeometry(9 * s, 9 * s, 6 * s, 6); hex.rotateX(PI / 2);
  return { badan: gabung([geser(hex.toNonIndexed(), 0, 0, 3 * s), silinder(8 * s, 6 * s, 20 * s, 1.2)]), konektor: gabung([silinder(4.4 * s, 26 * s, 9 * s), silinder(3 * s, 35 * s, 9 * s)]), kabel: pipa(kabel.map((p) => p.map((q) => q * s)), 1.8 * s) };
}
/** Pipa halus beruas banyak lewat titik-titik (Catmull–Rom). */
export function pipa(titik, r, ruas = 10, S = 10) {
  const P = []; const G = (i) => titik[max(0, min(titik.length - 1, i))];
  for (let i = 0; i < titik.length - 1; i++) for (let j = 0; j < ruas + (i === titik.length - 2 ? 1 : 0); j++) { const t = j / ruas, [a, b, c, d] = [G(i - 1), G(i), G(i + 1), G(i + 2)]; P.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); }
  const V = [], N = [], C = P.map((p, i) => { const q = new T.Vector3(...P[min(i + 1, P.length - 1)]).sub(new T.Vector3(...P[max(0, i - 1)])).normalize(); return { p, q }; }); let u = new T.Vector3(0, 1, 0.01);
  const cin = C.map(({ p, q }) => { u = u.clone().addScaledVector(q, -u.dot(q)).normalize(); const w = new T.Vector3().crossVectors(q, u); return [...Array(S)].map((_, j) => { const a = j / S * PUTAR, n = u.clone().multiplyScalar(cos(a)).addScaledVector(w, sin(a)); return [n, [p[0] + r * n.x, p[1] + r * n.y, p[2] + r * n.z]]; }); });
  for (let i = 0; i + 1 < cin.length; i++) for (let j = 0; j < S; j++) { const l = (j + 1) % S; for (const [n, v] of [cin[i][j], cin[i][l], cin[i + 1][l], cin[i][j], cin[i + 1][l], cin[i + 1][j]]) { V.push(...v); N.push(n.x, n.y, n.z); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(V.length / 3 * 2), 2)); return g;
}
/**
 * Mesin di atas empat pegas isolator di atas pondasi beton. Alas mesin di z = ZB saat x = 0.
 * pasang(x, kSatu, dasar) menaruh mesin; kSatu = kekakuan satu pegas (N/m), 0 = dibaut langsung.
 */
export function mesinPegas({ X = 0, a = 190, b = 120, tp = 12, HP = 40, Lp = 90, D = 40, n = 3, pondasi = [270, 180] } = {}) {
  const ZB = HP + 6 + Lp, slab = mesh(geser(balok(...pondasi, HP, 4, 2), X, 0, 0), beton()), tapak = [-1, 1].flatMap((i) => [-1, 1].map((j) => [X + i * (a / 2 - 26), j * (b / 2 - 24)]));
  const cawan = mesh(gabung(tapak.map(([x, y]) => geser(silinder(D / 2 + 7, HP, 6), x, y, 0))), bajaHitam()), pelat = gabung([balok(a, b, tp, 5, 1.4), ...tapak.map(([x, y]) => geser(silinder(D / 2 + 7, -5, 5.5), x - X, y, 0))]), ulir = tapak.map(() => pegas({ r: D / 2, d: 6, n }));
  const dp = peredam({ R: 15, H: Lp - 24, batang: Lp - 27, lubang: 5 }); for (const q of dp.mesh) q.position.x = X; dp.tabung.position.z = dp.isi.position.z = HP;
  return { slab, cawan, pelat, ulir, dp, ZB: ZB + 5, tapak, tp, atas: ZB + 5 + tp, HP, pasang(x, k1) { const w = kawat(k1, D, n); dp.torak.naik(ZB + 5 + x - dp.panjang); ulir.forEach((u, i) => u.pasang([...tapak[i], HP + 6], [...tapak[i], ZB + x], w)); } };
}

/* ── Sistem banyak massa ── */
/** Dua kereta beroda di antara dua dinding dengan tiga pegas (m₁, m₂; k₁, k₂, k₃). pasang(x1, x2, k, k2) dalam mm; papan rekam di belakang. */
export function duaKereta({ X0 = 95, XD = 235, S = 36 } = {}) {
  const alas = mesh(gabung([geser(balok(2 * XD + 60, 130, 14, 6), 0, 0, 0), ...[-24, 24].map((y) => geser(balok(2 * XD - 8, 10, 5, 1), 0, y, 14)), ...[-1, 1].flatMap((i) => [geser(balok(16, 100, 78, 3), i * (XD + 8), 0, 14), geser(keX(silinder(15, -3, 6)), i * (XD - 3), 0, 60)])]), cat());
  const kereta = [baja(), kuning()].map((b) => mesh(gabung([geser(balok(2 * S, 70, 54, 4, 1.6), 0, 0, 34), ...[-1, 1].map((i) => geser(keX(silinder(15, -3, 6)), i * (S + 3), 0, 60 - 0))]), b)), roda = kereta.map(() => mesh(gabung([-1, 1].flatMap((i) => [-24, 24].map((y) => geser(keY(silinder(7.4, -4, 8)), i * 20, y, 26.4)))), bajaPutar()));
  const ulir = [0, 1, 2].map(() => pegas({ r: 13, n: 8 })), papanRekam = layarTegak(-210, 62, 196, 420, 120);
  return {
    alas, kereta, roda, ulir, papanRekam, S,
    pasang(x1, x2, k, k2) { const a = -X0 + x1, b = X0 + x2, e = S + 6, w = [k, k2, k].map((q) => min(5, max(1.6, kawat(q * 60, 26, 8)))); ulir[0].pasang([-XD + 6, 0, 60], [a - e, 0, 60], w[0]); ulir[1].pasang([a + e, 0, 60], [b - e, 0, 60], w[1]); ulir[2].pasang([b + e, 0, 60], [XD - 6, 0, 60], w[2]); },
    benda: (x, o = {}) => [{ id: 'alas', nama: 'Rel dan Dinding', info: 'penumpu tetap', mesh: [alas] }, { id: 'layar', nama: 'Papan Rekam', info: o.rekam || 'x₁ abu-abu, x₂ kuning', mesh: [papanRekam] }, ...ulir.map((m, i) => ({ id: `k${i}`, nama: `Pegas k${'₁₂₃'[i]}`, info: o.pegas?.(i), mesh: [m] })), ...[0, 1].map((i) => ({ id: `m${i}`, nama: `Massa m${'₁₂'[i]}`, info: o.massa, mesh: [kereta[i], roda[i]], pose: (p, pos) => pos.set((i ? X0 : -X0) + x(p)[i], 0, 0) }))],
    label: (x) => [0, 1].map((i) => ({ t: i ? 'm₂' : 'm₁', k: i ? 'u' : undefined, p: [(i ? X0 : -X0) + x[i], -36, 60] })),
    rekam(G, f, lama, skala) { for (const [i, warna] of [[0, 'p'], [1, 'u']]) jejak(G, { asal: [-200, 60, 196], u: [1, 0, 0], v: [0, 0, 1], L: 400, lama, n: 220, warna, tengah: i === 0, f: (s) => f(s)[i] * skala }); },
  };
}
/** Gedung geser N lantai: pelat a × b, tinggi tingkat h; pasang(X[]) memasang simpangan lantai dalam mm. */
export function gedung({ X = 0, n = 5, a = 150, b = 100, h = 58, tebal = 12, bahan = baja, atas = kuning } = {}) {
  const pondasi = mesh(geser(balok(a + 70, b + 60, 18, 4, 2), X, 0, 0), beton()), pelat = [...Array(n)].map((_, i) => mesh(gabung([balok(a, b, tebal, 3), ...[-1, 1].flatMap((u) => [-1, 1].map((v) => geser(balok(14, 14, 4, 1), u * (a / 2 - 14), v * (b / 2 - 14), tebal)))]), (i === n - 1 ? atas : bahan)())), tiang = pelat.map(() => [...Array(4)].map(() => kolom({ b: 10, t: 4 })));
  const z = (i) => 18 + (i + 1) * h - tebal;                                       // dasar pelat ke-i (i mulai 0) untuk n lantai
  return { pondasi, pelat, tiang, z, tebal, puncak: (N) => z(N - 1) + tebal,
    pasang(x) { x.forEach((q, i) => tiang[i].forEach((m, j) => { const u = (j & 1 ? 1 : -1) * (a / 2 - 14), v = (j & 2 ? 1 : -1) * (b / 2 - 14); m.pasang(X + u + (i ? x[i - 1] : 0), v, i ? z(i - 1) + tebal + 4 : 18, X + u + q, z(i)); })); } };
}
/** Rangka geser seragam (massa m dan kekakuan tingkat k sama): ωⱼ/√(k/m) dan pola gerak φⱼ (panjang satu). Nomor mode dan lantai mulai 1. */
export const geserOmega = (N, j) => 2 * sin((2 * j - 1) * PI / (2 * (2 * N + 1)));
export function geserPola(N, j) { const f = [...Array(N)].map((_, i) => sin((2 * j - 1) * (i + 1) * PI / (2 * N + 1))), L = hypot(...f); return f.map((v) => v / L); }

/* ── Rig perawatan: motor, kopling, poros, dua bantalan, cakram, dan sensor di atas alas berkaki karet ── */
/** Garis-garis spektrum: puncak [[x mm, tinggi mm, warna]] di atas sumbu sepanjang L dari asal. */
export function spektrum(G, asal, L, puncak) {
  const [x, y, z] = asal; G.ruas([x, y, z], [x + L, y, z], 'a');
  for (const [q, h, w = 'u'] of puncak) if (h > 0.4 && q <= L) for (const k of [-1.2, 0, 1.2]) G.ruas([x + q + k, y, z], [x + q + k, y, z + h], w);
}
export function rigPutar() {
  const KK = 14, ZP = 112, XA = -14, XB = 134, XC = 60, HB = ZP - KK - 14, XS = XA;
  const kaki = [-1, 1].flatMap((i) => [-1, 1].map((j) => mesh(geser(silinder(15, 0, KK, 1.5), i * 170, j * 52, 0), karet())));
  const dasar = mesh(gabung([geser(pelatDasar(420, 150, 14), 0, 0, KK), geser(balok(118, 96, ZP - KK - 14 - 50, 4), -147, 0, KK + 14)]), cat()), mt = motor({ R: 34, L: 100, H: 50, r: 8 }), badan = mesh(geser(mt.badan, -95, 0, 0), cat(0x59636b));
  const porosM = mesh(gabung([geser(mt.poros(11), -95, 0, 0), porosX(20, -84, 13)]), bajaPutar()), sisip = mesh(porosX(18.6, -71, 10, 0.4), karet({ color: 0xc98a12 }));
  const poros = mesh(gabung([porosX(20, -61, 13), porosX(8, -48, 206), porosX(16, XC - 18, 36), cakramX(44, XC - 8, 16, lubangLingkar(8, 31, 4.6))]), bajaPutar()), rumah = mesh(gabung([XA, XB].map((x) => gabung([geser(rumahBantalan({ r: 8, R: 21, H: HB, t: 24, lebar: 88 }), x, 0, 0), geser(balok(18, 18, 5, 1.5), x, 0, 20.4)]))), cat());
  const s = sensor({ s: 0.9, kabel: [[0, 0, 44], [6, 20, 56], [10, 60, 30], [12, 62, -70], [12, 62, -121]] }), badanS = mesh(geser(s.badan, XS, 0, 25.4), kuning()), konektor = mesh(geser(s.konektor, XS, 0, 25.4), bajaHitam()), kabel = mesh(geser(s.kabel, XS, 0, 25.4), karet());
  return {
    KK, ZP, XA, XB, XC, kaki, dasar, badan, porosM, sisip, poros, rumah, sensor: [badanS, konektor, kabel],
    /** gerak(p) → {z, a, n, e}: angkat z mm, miring a rad (terhadap sumbu Y), sudut putar n rad, dan selisih sumbu motor e mm. */
    benda(gerak, o = {}) {
      const Y = { x: 0, y: 1, z: 0 }, Xs = { x: 1, y: 0, z: 0 }, taruh = (z0, ikutE, putar) => (p, pos, q) => { const g = gerak(p); pos.set(0, 0, z0 + g.z + (ikutE ? (g.e || 0) * ikutE : 0)); q.setFromAxisAngle(putar ? Xs : Y, putar ? -g.n : g.a || 0); if (putar && g.a) { const c = cos(g.a / 2), s2 = sin(g.a / 2), w = q.w, x = q.x; q.set(c * x, s2 * w, -s2 * x, c * w); } if (g.a) pos.set(sin(g.a) * z0, 0, z0 * cos(g.a) + g.z); };
      return [
        { id: 'kaki', nama: 'Kaki Karet', info: 'membuat seluruh rig dapat bergetar', mesh: kaki, pose: (p, pos) => { pos.set(0, 0, 0); const g = gerak(p); kaki.forEach((k, i) => { k.scale.z = max(0.2, 1 + min(0, g.z - (i < 2 ? -170 : 170) * sin(g.a || 0)) / KK + (g.lepas ? 0 : max(0, g.z - (i < 2 ? -170 : 170) * sin(g.a || 0)) / KK)); }); } },
        { id: 'dasar', nama: 'Alas', info: o.dasar, mesh: [dasar], pose: taruh(0) }, { id: 'motor', nama: 'Motor', info: o.motor, mesh: [badan], pose: taruh(ZP, 1) }, { id: 'porosM', nama: 'Poros Motor dan Kopling', mesh: [porosM], pose: taruh(ZP, 1, true) }, { id: 'sisip', nama: 'Elemen Karet Kopling', mesh: [sisip], pose: taruh(ZP, 0.5, true) },
        { id: 'rumah', nama: 'Rumah Bantalan', info: o.rumah, mesh: [rumah], pose: taruh(ZP) }, { id: 'poros', nama: 'Poros dan Cakram', info: o.poros, mesh: [poros, ...(o.ikutPoros || [])], pose: taruh(ZP, 0, true) }, { id: 'sensor', nama: 'Accelerometer', info: o.sensor || 'dipasang di rumah bantalan, arah radial', mesh: [badanS, konektor, kabel], pose: taruh(ZP) },
      ];
    },
  };
}
