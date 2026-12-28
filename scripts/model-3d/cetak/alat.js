/** Alat bantu adegan cetak: bahan, bentuk dasar, dan rakitan pegas-massa-peredam. Satuan mm, sumbu Z ke atas, pembaca di sisi −Y. */
import { T, PUTAR, ekstrusi, poligon, cakram, silinder, putaran, kotakBulat, gabung, mesh, kuning, karet, bajaHitam, bajaPutar, baja, bajaTerang, cat, beton, revolusi, siku, logam, perunggu,
  geser, keX, keY, pegas, peredam, panah, pipa, batang, motor, cakramX, porosX, lubangLingkar, pelatDasar, baut, gedung } from '/Model-3D/getaran-alat.js';
export * from '/Model-3D/getaran-alat.js';
export { T };

/* ── Bahan ── */
export const W = { biru: 0x2b5c9b, jingga: 0xe8893a, hijau: 0x2c9c69, merah: 0xb93746, putih: 0xeef0f2, hitam: 0x1b1c1f, abu: 0x8a9097, kayu: 0x9a6236, kayuTua: 0x5e3820, krem: 0xe9d9b8, tua: 0x3a4048 };
export const plastik = (warna, o = {}) => new T.MeshPhysicalMaterial({ color: warna, metalness: 0, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.25, ...o });
export const doff = (warna, o = {}) => new T.MeshStandardMaterial({ color: warna, metalness: 0, roughness: 0.85, ...o });
export const bening = (warna = 0xcfe3ee, opasitas = 0.28, o = {}) => new T.MeshPhysicalMaterial({ color: warna, metalness: 0, roughness: 0.06, transparent: true, opacity: opasitas, depthWrite: false, side: 2, ...o });
export const nyala = (warna, kuat = 1) => new T.MeshStandardMaterial({ color: 0x080808, emissive: warna, emissiveIntensity: kuat, metalness: 0, roughness: 0.6 });
export const tembaga = (o) => logam(0xb8683a, { roughness: 0.3, ...o });
export const krom = (o) => logam(0xd6d9dd, { roughness: 0.14, ...o });

/* ── Bentuk ── */
/** Balok a × b × h berpusat di (x, y) mulai z0, sudut bulat f. */
export const kotak = (x, y, z0, a, b, h, f = 2, t = 0.8) => geser(ekstrusi(kotakBulat(-a / 2, -b / 2, a, b, Math.min(f, a / 2.01, b / 2.01)), h, Math.min(t, h / 3)), x, y, z0);
/** Bentuk di bidang XZ (menghadap pembaca) setebal t ke belakang dari y0. */
export const tegak = (bentuk, t, y0 = 0, b = 0.8) => geser(ekstrusi(bentuk, t, Math.min(b, t / 3)).rotateX(Math.PI / 2), 0, y0 + t, 0);
export const kotakTegak = (x, z, a, h, t, y0, f = 3, b = 0.8) => tegak(kotakBulat(x - a / 2, z - h / 2, a, h, f), t, y0, b);
/** Cakram menghadap pembaca berpusat (x, z), dari y0 setebal t ke belakang. */
export const cakramY = (x, z, r, t, y0, lubang = []) => geser(ekstrusi(cakram(r, lubang), t, Math.min(0.8, t / 3)).rotateX(Math.PI / 2), x, y0 + t, z);
export const m = (g, bahan, x = 0, y = 0, z = 0) => { const q = mesh(Array.isArray(g) ? gabung(g) : g, bahan); q.position.set(x, y, z); return q; };
/** Kumpulan mesh yang digeser, diputar terhadap sumbu X/Y/Z, dan diskalakan. */
export function grup(isi, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 } = {}) { const g = new T.Group(); g.add(...isi.flat(9)); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(s); return g; }
/** Peredam terbuka dari a (alas tabung) ke b (ujung batang). */
export function peredamAB(a, b, { R = 15, H, buka = 230, warna } = {}) {
  const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), L = d.length(), h = H || L * 0.56, dp = peredam({ R, H: h, batang: L - h * 0.42 - 9, buka }); dp.torak.naik(L - dp.panjang);
  if (warna) dp.torak.material = warna;
  const g = new T.Group(); g.add(...dp.mesh); g.position.copy(A); d.normalize(); if (d.z < -0.999) g.rotation.y = Math.PI; else g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d); return g;
}
export function pegasAB(a, b, { r = 18, d = 4.5, n = 7, bahan = logam(0x55616e, { roughness: 0.38 }) } = {}) { const p = pegas({ r, d, n, bahan }); p.pasang(a, b); return p; }
export function panahAB(a, v, warna = W.merah, r = 3) { const q = panah(plastik(warna), r); q.arahkan(a, v); q.castShadow = null; return q; }
export const arsirDinding = (x, z0, h, b = 110) => m([kotak(x, 0, z0, 16, b, h, 2)], beton());

/* ── Skema baku ── */
/** Dinding kiri, lantai, pegas (atas), peredam (bawah), dan balok massa di atas empat roda. `simpang` = geser massa. */
export function massaDinding({ simpang = 0, L = 130, lebar = 96, tinggi = 96, redaman = true, warna } = {}) {
  const x0 = 0, x1 = L + simpang, z0 = 26, isi = [
    m([kotak(x0 - 10, 0, 0, 20, 118, 150, 2)], cat(W.tua)), m([kotak((L + lebar) / 2 + 18, 0, -12, L + lebar + 96, 118, 12, 3)], cat(0x6b737c)),
    m([kotak(x1 + lebar / 2, 0, z0, lebar, 82, tinggi, 5, 1.6)], warna || kuning({ mm: true })),
    m([-1, 1].flatMap((i) => [-1, 1].map((j) => geser(keY(silinder(13, -5, 10)), x1 + lebar / 2 + i * lebar * 0.3, j * 30, 13))), karet()),
    m([-1, 1].map((i) => geser(keY(silinder(4, -40, 80)), x1 + lebar / 2 + i * lebar * 0.3, 0, 13)), bajaPutar()),
  ];
  const zp = redaman ? z0 + tinggi * 0.76 : z0 + tinggi / 2, zc = z0 + tinggi * 0.24;
  isi.push(pegasAB([x0, 0, zp], [x1, 0, zp], { r: 15, d: 4.4, n: 8 })); if (redaman) isi.push(peredamAB([x0, 0, zc], [x1, 0, zc], { R: 13 }));
  return { isi, titik: { k: [L / 2, 0, zp + 18], c: [L / 2, -14, zc - 14], m: [x1 + lebar / 2, -41, z0 + tinggi / 2], kanan: [x1 + lebar, 0, z0 + tinggi / 2], atas: [x1 + lebar / 2, 0, z0 + tinggi], kiriAtas: [x1, -41, zp], kiriBawah: [x1, -41, zc], seimbang0: [L + lebar, -41, 0], seimbang1: [L + lebar, -41, z0 + tinggi + 34] } };
}
/** Massa menggantung di bawah penumpu lewat pegas (kiri) dan peredam (kanan). */
export function massaGantung({ redaman = true, H = 168, a = 118, hm = 60 } = {}) {
  const z1 = hm + H, xs = redaman ? 30 : 0, isi = [m([kotak(0, 0, z1, a + 26, 92, 16, 3)], cat(W.tua)), m([kotak(0, 0, 0, a, 80, hm, 5, 1.6)], kuning({ mm: true })), pegasAB([-xs, 0, hm], [-xs, 0, z1], { r: 19, d: 5, n: 7 })];
  if (redaman) isi.push(peredamAB([xs, 0, hm], [xs, 0, z1], { R: 15 }));
  return { isi, titik: { k: [-xs - 20, 0, hm + H / 2], c: [xs + 16, 0, hm + H * 0.36], m: [0, -40, hm / 2], bawah: [0, 0, 0], kanan: [a / 2, 0, hm / 2], x0: [a / 2 + 24, 0, hm * 1.0], x1: [a / 2 + 24, 0, -6] } };
}
/** Dua massa beroda di antara dua dinding: tiga pegas dan (bila diminta) tiga peredam di bawahnya. */
export function duaMassa({ x1 = 0, x2 = 0, redaman = false, dinding = true, regang } = {}) {
  const XD = 236, X0 = 88, S = 40, z0 = 24, h = 76, zp = redaman ? z0 + h * 0.77 : z0 + h / 2, zc = z0 + h * 0.27, a = -X0 + x1, b = X0 + x2, isi = [];
  if (dinding) isi.push(m([-1, 1].map((i) => kotak(i * (XD + 9), 0, 0, 18, 100, 122, 2)), cat(W.tua)), m([kotak(0, 0, -10, 2 * XD + 60, 104, 10, 3)], cat(0x6b737c)));
  [[a, baja()], [b, kuning({ mm: true })]].forEach(([x, bh]) => isi.push(m([kotak(x, 0, z0, 2 * S, 70, h, 5, 1.6)], bh), m([-1, 1].flatMap((i) => [-1, 1].map((j) => geser(keY(silinder(12, -5, 10)), x + i * 24, j * 26, 12))), karet()), m([-1, 1].map((i) => geser(keY(silinder(4, -34, 68)), x + i * 24, 0, 12)), bajaPutar())));
  const ruas = [[-XD, a - S], [a + S, b - S], [b + S, XD]];
  ruas.forEach(([p, q], i) => { isi.push(pegasAB([p, 0, zp], [q, 0, zp], { r: 14, d: 4, n: 8, bahan: regang && i === 1 ? plastik(W.merah) : undefined })); if (redaman) isi.push(peredamAB([p, 0, zc], [q, 0, zc], { R: 11 })); });
  const T0 = { m1: [a, -35, z0 + h / 2], m2: [b, -35, z0 + h / 2], a1: [a, 0, z0 + h], a2: [b, 0, z0 + h], bawah1: [a, -40, 0], bawah2: [b, -40, 0] }; ruas.forEach(([p, q], i) => { T0['k' + (i + 1)] = [(p + q) / 2, 0, zp + 17]; T0['c' + (i + 1)] = [(p + q) / 2, -12, zc - 12]; });
  return { isi, titik: T0 };
}
/** Komponen listrik di atas papan. */
export const kumparan = (x, y, z, L = 70, r = 17) => [m([geser(keX(silinder(r - 5, 0, L + 16)), x - L / 2 - 8, y, z)], doff(0x3a3d42)), pegasAB([x - L / 2, y, z], [x + L / 2, y, z], { r, d: 4.2, n: 13, bahan: tembaga() })];
export const resistor = (x, y, z, L = 62, r = 13) => [m([geser(keX(putaran([[0, 0], [r * 0.9, 0], [r, 3], [r, L * 0.2], [r * 0.82, L * 0.27], [r * 0.82, L * 0.73], [r, L * 0.8], [r, L - 3], [r * 0.9, L], [0, L]])), x - L / 2, y, z)], plastik(0xd9bd8c)),
  ...[[0.13, 0x8a4b1f], [0.38, 0x111111], [0.55, 0xc8262b], [0.87, 0xc9a227]].map(([q, w]) => m([geser(keX(silinder((q < 0.2 || q > 0.8 ? r : r * 0.82) + 0.35, 0, 5, 0.2)), x - L / 2 + q * L - 2.5, y, z)], plastik(w)))];
export const kapasitor = (x, y, z, r = 19, h = 58) => [m([geser(silinder(r, 0, h, 2), x, y, z)], plastik(0x22406e)), m([geser(silinder(r - 2, h - 1, 1.6, 0.3), x, y, z)], krom()), m([geser(revolusi([[r - 0.2, 2], [r + 0.5, 2], [r + 0.5, h - 2], [r - 0.2, h - 2]], 0.8, 60).rotateZ(-Math.PI / 2 - 0.9), x, y, z)], plastik(0xd9dde2))];
export const kawat = (titik, r = 2.4, bahan) => m(gabung(titik.slice(1).map((q, i) => batang(r, titik[i], q)).concat(titik.slice(1, -1).map((q) => geser(putaran([[0, -r], [r * 0.7, -r * 0.7], [r, 0], [r * 0.7, r * 0.7], [0, r]], true, 16), ...q)))), bahan || tembaga());
/** Mobil kecil menghadap +X sepanjang ±150. */
export function mobil(warna = W.biru) {
  const badan = [[-74, 12], [-76, 24], [-73, 36], [-60, 40], [-34, 42], [36, 42], [64, 36], [75, 30], [77, 18], [75, 12]], kabin = [[-58, 39], [-44, 62], [-34, 65], [10, 65], [18, 62], [42, 40]], lebar = 64;
  const roda = [-46, 46].flatMap((x) => [-1, 1].map((s) => [x, s * (lebar / 2 - 4)]));
  return [
    m([tegak(poligon(badan), lebar, -lebar / 2, 5)], plastik(warna)), m([tegak(poligon(kabin), lebar - 12, -lebar / 2 + 6, 4)], plastik(0x1d2733, { roughness: 0.12 })),
    m([kotak(-13, 0, 63, 50, lebar - 18, 4, 5), ...[-1, 1].map((s) => kotak(-11, s * (lebar / 2 - 6.6), 41, 4.5, 2.4, 23, 0.8))], plastik(warna)),
    m(roda.map(([x, y]) => geser(keY(silinder(15, -6, 12, 2.4)), x, y, 15)), karet()), m(roda.map(([x, y]) => geser(keY(silinder(9.4, -6.6, 13.2, 1)), x, y, 15)), krom()),
    m([-1, 1].map((s) => kotak(74, s * 21, 25, 6, 13, 7, 2)), nyala(0xfff3c4, 0.9)), m([-1, 1].map((s) => kotak(-74.5, s * 22, 27, 5, 12, 6, 2)), plastik(0xc8262b)), m([kotak(76, 0, 13, 5, 50, 6, 2), kotak(-75, 0, 13, 5, 50, 6, 2)], doff(0x2a2d31)),
  ];
}
/** Mesin fluida: motor, kopling, dan rumah keong; poros setinggi z = 0. */
export function mesinKeong({ warna = W.biru, blower = false } = {}) {
  const mt = motor({ R: 34, L: 98, H: 48, r: 8 }), R = blower ? 58 : 46, t = blower ? 48 : 34, xk = blower ? 62 : 56, s = new T.Shape(); for (let i = 0; i <= 60; i++) { const a = -Math.PI * 0.5 + PUTAR * i / 60, q = R * (0.8 + 0.34 * i / 60); const y = q * Math.cos(a), z = q * Math.sin(a); if (i) s.lineTo(y, z); else s.moveTo(y, z); } s.closePath();
  const keong = geser(ekstrusi(s, t, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), xk - t / 2, 0, 0);
  return [
    m([geser(mt.badan, 0, 0, 0)], cat(0x4d5a66)), m([mt.poros(xk - t / 2 + 6)], bajaPutar()), m([porosX(17, 8, 9), porosX(17, 22, 9)], bajaPutar()), m([porosX(15.6, 17, 5, 0.3)], kuning()),
    m([keong], plastik(warna)), m([porosX(blower ? 36 : 25, xk + t / 2 - 3, 26, 1.5), porosX(blower ? 41 : 31, xk + t / 2 + 20, 7, 1)], plastik(warna)), m([porosX(blower ? 31 : 19, xk + t / 2 + 20.5, 7.4, 0.3)], doff(0x15171a)),
    m([blower ? kotak(xk, -R * 0.84, 6, t - 6, R * 0.66, R + 42, 3) : geser(silinder(15, 0, R + 32), xk, -R * 0.76, 0), blower ? kotak(xk, -R * 0.84, R + 46, t + 12, R * 0.66 + 16, 7, 3) : geser(silinder(24, R + 26, 8), xk, -R * 0.76, 0)], plastik(warna)),
    m([kotak(xk, 0, -48, t * 0.8, R * 1.3, 8, 2), kotak(xk, 0, -44, t * 0.5, R * 0.8, 26, 2)], plastik(warna)), m(lubangLingkar(8, blower ? 38 : 28, 2).map(([y, z]) => geser(keX(baut(0, 0, 0, 2.6, 3)), xk + t / 2 + 27, y, z)), krom()),
  ];
}
export { gedung, cakramX, pelatDasar, panah, pipa, batang, siku, perunggu, bajaHitam };
