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
export const { sin, cos, sqrt, PI, exp, abs, atan2, hypot, max, min } = Math;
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
  dasar.position.x = X; for (const q of dp.mesh) q.position.x = X + jarak; for (const q of [dp.tabung, dp.isi]) q.position.z = 19;
  return {
    dasar, massa, ulir, dp, D, n, ZS, atas: ZS + hm, tengah: ZS + hm / 2,
    pasang(x, k) { ulir.pasang([X - jarak, 0, 19], [X - jarak, 0, ZS + x - 4], kawat(k, D, n)); dp.torak.naik(ZS + x - 4 - dp.panjang); },
    benda: (x, o = {}) => [
      { id: 'dasar', nama: 'Dasar', info: 'penumpu tetap', mesh: [dasar] }, { id: 'pegas', nama: 'Pegas', info: o.pegas || ((p) => `k = ${angka(p.k, 0)} N/m`), mesh: [ulir] },
      { id: 'peredam', nama: 'Peredam', info: o.peredam || ((p) => `c = ${angka(p.c, 1)} N·s/m`), mesh: dp.mesh },
      { id: 'massa', nama: o.nama || 'Massa', info: o.massa || ((p) => `${angka(p.m, 1)} kg; tarik ke atas atau ke bawah lalu lepaskan`), mesh: [massa, ...(o.ikut || [])], dof: o.dof || ['A'], pose: (p, pos) => pos.set(X, 0, ZS + x(p)) },
    ],
  };
}
/** Papan rekam tegak a × b yang tepi kirinya di x dan tengahnya setinggi z. */
export function layarTegak(x, y, z, a, b) { const m = papan(a, b); m.rotation.x = PI / 2; m.position.set(x + a / 2, y + 3, z); return m; }
