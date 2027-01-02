/**
 * Peraga 3D Teknik Tenaga Listrik Modul 14 (aliran daya): sistem tiga bus contoh pada Gambar 1 dan 6.
 * Tegangan dan aliran diselesaikan dengan Newton–Raphson dari Persamaan (3) dan (6); beban contoh 0,8 + j0,4 dan 0,6 + j0,3 pu.
 */
import { T, koma, mesh, ganti, peraga, pilihan, poligon, ekstrusi, bidangBanyak, tepi, ringkas, tombol, kelompok, BAHAN, gabung, batang, kawat, pipa, dus, balok, tabung, kerucut, sirip, keX, geser, rakit, trafoDaya, TRAFO_G, menaraKisi, rantai as rentengan } from './listrik.js';

const X = [0.1, 0.25, 0.2], UJUNG = [[0, 1], [0, 2], [1, 2]], KUNING = 0xf2a900, MATI = 0x8d9095, DER = 180 / Math.PI;

/** Penyelesaian Newton–Raphson; lepas = nomor saluran yang dilepas (−1 = tidak ada). Mengembalikan null bila tidak ada penyelesaian. */
export function aliranDaya({ P2, P3, C, lepas }) {
  const b = X.map((x, i) => (i === lepas ? 0 : 1 / x)), B = [[0, b[0], b[1]], [b[0], 0, b[2]], [b[1], b[2], 0]], jumlah = B.map((r) => r[0] + r[1] + r[2]);
  const Pj = [0, -P2, -P3], Qj = [0, -P2 / 2, -P3 / 2 + C], v = [1, 1, 1], d = [0, 0, 0];
  const hitung = () => { const P = [0, 0, 0], Q = [0, 0, 0]; for (let i = 0; i < 3; i++) { Q[i] = jumlah[i] * v[i] * v[i]; for (let k = 0; k < 3; k++) if (k !== i) { const a = d[i] - d[k]; P[i] += v[i] * v[k] * B[i][k] * Math.sin(a); Q[i] -= v[i] * v[k] * B[i][k] * Math.cos(a); } } return { P, Q }; };
  for (let ulang = 0; ulang < 30; ulang++) {
    const { P, Q } = hitung(), f = [Pj[1] - P[1], Pj[2] - P[2], Qj[1] - Q[1], Qj[2] - Q[2]];
    if (f.some((x) => !Number.isFinite(x)) || v[1] < 0.2 || v[2] < 0.2) return null;
    if (Math.max(...f.map(Math.abs)) < 1e-10) {
      const S = UJUNG.map(([i, k], n) => { const a = d[i] - d[k]; return { P: v[i] * v[k] * b[n] * Math.sin(a), Q: b[n] * (v[i] * v[i] - v[i] * v[k] * Math.cos(a)) }; });
      return { v, d, S, P1: P[0], Q1: Q[0] };
    }
    const J = f.map((x) => [0, 0, 0, 0, x]);
    for (const i of [1, 2]) for (const k of [1, 2]) {
      const r = i - 1, c = k - 1, a = d[i] - d[k], s = Math.sin(a), q = Math.cos(a), g = B[i][k];
      if (i === k) { J[r][c] = -Q[i] + jumlah[i] * v[i] * v[i]; J[r][c + 2] = P[i] / v[i]; J[r + 2][c] = P[i]; J[r + 2][c + 2] = Q[i] / v[i] + jumlah[i] * v[i]; }
      else { J[r][c] = -v[i] * v[k] * g * q; J[r][c + 2] = v[i] * g * s; J[r + 2][c] = -v[i] * v[k] * g * s; J[r + 2][c + 2] = -v[i] * g * q; }
    }
    for (let i = 0; i < 4; i++) {
      let m = i; for (let r = i + 1; r < 4; r++) if (Math.abs(J[r][i]) > Math.abs(J[m][i])) m = r;
      if (Math.abs(J[m][i]) < 1e-9) return null;
      [J[i], J[m]] = [J[m], J[i]];
      for (let r = 0; r < 4; r++) if (r !== i) { const t = J[r][i] / J[i][i]; for (let c = i; c < 5; c++) J[r][c] -= t * J[i][c]; }
    }
    const h = J.map((r, i) => r[4] / r[i]); d[1] += h[0]; d[2] += h[1]; v[1] += h[2]; v[2] += h[3];
  }
  return null;
}

/* Gambar 1 dan 6: bus 1 pembangkit (slack), bus 2 pabrik, bus 3 permukiman. Bentuk khas, tidak berskala. */
function jaringan(host, opsi) {
  const BUS = [[-175, 0], [105, 130], [105, -130]], XR = [-14, 0, 14], ZR = 39, HP = 66, sT = 0.13, tiga = [0, 1, 2];
  const portal = (w, h) => [['galv', gabung([-1, 1].flatMap((s) => [batang([-3, s * w, 0], [-3, s * w, h], 1.6), batang([3, s * w, 0], [3, s * w, h], 1.6), ...Array.from({ length: 6 }, (_, i) => batang([i % 2 ? 3 : -3, s * w, h * i / 6], [i % 2 ? -3 : 3, s * w, h * (i + 1) / 6], 0.9))]).concat([batang([-3, -w, h], [-3, w, h], 1.8), batang([3, -w, h], [3, w, h], 1.8)], Array.from({ length: 8 }, (_, i) => batang([i % 2 ? 3 : -3, -w + w * i / 4, h], [i % 2 ? -3 : 3, -w + w * (i + 1) / 4, h], 0.9))))]];
  /** Ujung saluran di tiap gardu: [pusat portal, sudut arah keluar, jarak antarfasa]. */
  const G = [[[[-128, 33], 0], [[60, 130], Math.PI]], [[[-128, -33], 0], [[60, -130], Math.PI]], [[[105, 77], -Math.PI / 2], [[105, -77], Math.PI / 2]]], ZI = HP - 17, JF = 13;
  const gantung = ([[x, y], a], lat) => tiga.map((i) => { const d = (i - 1) * JF; return [x + lat[0] * d, y + lat[1] * d, ZI]; });
  const lateral = G.map(([a, b]) => { const u = [b[0][0] - a[0][0], b[0][1] - a[0][1]], p = Math.hypot(...u); return Math.abs(u[0]) < 1 ? [1, 0] : [0, 1]; });
  const titikG = G.map((e, n) => e.map((q) => gantung(q, lateral[n])));
  const portalSemua = G.map((e) => e.flatMap(([[x, y], a]) => geser(portal(20, HP), x, y, 0, a)));
  const isoPortal = titikG.map((e) => e.flat().map(([x, y]) => { const r = rentengan(5, 16, 1.6); r.translate(x, y, HP - 1); return ['porselen', r]; }));
  const M = { dasar: 2.2, atas: 0.85, pinggang: 17, tebal: 1.3, puncak: 26.6, tinggi: 30, w: 0.2, lengan: [[21.4, -1, 3.6], [17.5, 1, 3.6], [25.3, 1, 3.6]] }, Sm = 3.1;
  const jalurMenara = G.map(([a, b], n) => { const A = a[0], B = b[0], t = n === 2 ? [0.5] : [0.3, 0.7], arah = Math.atan2(B[1] - A[1], B[0] - A[0]); return t.map((q) => [A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, arah]); });
  const titikM = ([x, y, a]) => M.lengan.map(([z, s, u]) => [x - s * u * Sm * Math.sin(a), y + s * u * Sm * Math.cos(a), z * Sm - 7]);
  const menara = jalurMenara.map((j) => j.flatMap((m) => { const g = menaraKisi(M, Sm); g.rotateZ(m[2] + Math.PI / 2); g.translate(m[0], m[1], 0); return [['galv', g], ...titikM(m).map(([x, y, z]) => { const r = rentengan(6, 6.4, 1.6); r.translate(x, y, z + 6.6); return ['porselen', r]; })]; }));
  /* Saluran 2–3 searah −Y: sisi kiri menara menghadap +X, sama dengan urutan fasa portalnya. */
  const bentang = titikG.map(([a, b], n) => { const t = [a, ...jalurMenara[n].map(titikM), b], g = []; for (let i = 0; i + 1 < t.length; i++) for (const f of tiga) g.push(kawat(t[i][f], t[i + 1][f], n === 2 ? 4 : 5, 0.75)); return mesh(gabung(g), BAHAN.kuning()); });
  const turun = titikG.map((e, n) => mesh(gabung(e.flatMap((t, u) => { const [cx, cy] = BUS[UJUNG[n][u]]; return t.map(([x, y, z], f) => (n === 2 ? kawat([x, y, z], [cx + XR[f], cy + (u ? 36 : -36), ZR], 1, 0.75) : kawat([x, y, z], [cx + XR[u ? f : 2 - f], y, ZR + 1], 0.4, 0.75))); })), BAHAN.kuning()));
  const rel = BUS.map(([x, y], n) => { const L = n ? 38 : 50; return rakit([['alum', gabung(XR.map((d) => { const g = keX(tabung(-ZR, 0, -L, 1.5, 2 * L, 14)); g.rotateZ(Math.PI / 2); g.translate(x + d, y, 0); return g; }))], ...XR.flatMap((d) => [-1, 1].flatMap((s) => [['porselen', sirip(x + d, y + s * (L - 14), ZR - 15, 1.4, 2.8, 13.5, 6, 16)], ['galv', tabung(x + d, y + s * (L - 14), 0, 1.5, ZR - 15, 12)]]))]); });
  const lantaiG = [[-335, -62, -112, 62], [44, 65, 212, 175], [44, -178, 212, -65]].map(([a, b, c, d]) => mesh(dus(a, b, -3, c, d, 0), BAHAN.tanah()));
  const trafo = BUS.map(([x, y], n) => geser(trafoDaya(), x + (n ? 58 : -62), y, 0, n ? 0 : Math.PI, sT)), kutub = (n, k) => TRAFO_G[k].map(([a, b, c]) => { const s = n ? sT : -sT; return [BUS[n][0] + (n ? 58 : -62) + a * s, BUS[n][1] + b * s, c * sT]; });
  const kabelT = BUS.map(([x], n) => mesh(gabung(kutub(n, 'tinggi').map((p, f) => kawat(p, [x + XR[n ? 2 - f : f], p[1], ZR], 1, 0.7))), BAHAN.kuning()));
  /** Penghantar sisi 20 kV: naik dari bushing, melewati atas konservator, lalu ke tujuan. */
  const lewat = ([x, y, z], tuju, arah) => pipa([[x, y, z], [x + arah * 2.5, y, 55], [x + arah * 8, y, 58], [x + arah * 18, y, 58.5], [x + arah * 25, y, 57], tuju], 0.7, 8);
  const gx = -290, gen = [['beton', balok(gx, 0, 0, 78, 40, 10)], ['cat', keX(tabung(-29, 0, gx - 18, 18, 46, 36))], ['catTua', keX(tabung(-29, 0, gx - 22, 20, 4, 36))], ['catTua', keX(tabung(-29, 0, gx + 28, 20, 4, 36))], ['alum', keX(kerucut(-29, 0, gx - 36, 17, 11, 14, 36))], ['cat', balok(gx + 6, 0, 45, 26, 22, 9, 2)], ...[-1, 0, 1].map((i) => ['porselen', sirip(gx + 12, i * 55 * sT, 54, 0.8, 1.7, 6, 4, 14)]), ...Array.from({ length: 6 }, (_, i) => ['catTua', keX(tabung(-29, 0, gx - 12 + i * 7, 18.8, 1.4, 36))])];
  const kabelG = mesh(gabung(kutub(0, 'rendah').map((p, f) => lewat(p, [gx + 12, p[1], 60], -1))), BAHAN.kuning());
  const rumah = (x, y, w, d, h) => { const q = w / 2, e = d / 2, a = h + w * 0.32; return [['putih', dus(x - q, y - e, 0, x + q, y + e, h)], ['atap', bidangBanyak([[[x - q - 2, y - e - 2, h - 1], [x + q + 2, y - e - 2, h - 1], [x, y - e - 2, a]], [[x + q + 2, y + e + 2, h - 1], [x - q - 2, y + e + 2, h - 1], [x, y + e + 2, a]], [[x + q + 2, y - e - 2, h - 1], [x + q + 2, y + e + 2, h - 1], [x, y + e + 2, a], [x, y - e - 2, a]], [[x - q - 2, y + e + 2, h - 1], [x - q - 2, y - e - 2, h - 1], [x, y - e - 2, a], [x, y + e + 2, a]], [[x - q - 2, y - e - 2, h - 1], [x - q - 2, y + e + 2, h - 1], [x + q + 2, y + e + 2, h - 1], [x + q + 2, y - e - 2, h - 1]]])], ['kayu', dus(x - 2.5, y - e - 0.5, 0, x + 2.5, y - e, 9)]]; };
  const jendela = (x, y, w, z, h) => dus(x - w / 2, y - 0.7, z, x + w / 2, y, z + h), RM = [[240, -153, 24, 26, 15], [272, -133, 26, 28, 17], [240, -107, 24, 26, 15], [272, -87, 26, 26, 16]];
  const pabrik = [['cat', dus(226, 103, 0, 296, 159, 26)], ['catTua', bidangBanyak([0, 1, 2].flatMap((i) => { const a = 226 + i * 70 / 3, b = a + 70 / 3; return [[[a, 103, 26], [b, 103, 26], [a, 103, 38]], [[b, 159, 26], [a, 159, 26], [a, 159, 38]], [[b, 103, 26], [b, 159, 26], [a, 159, 38], [a, 103, 38]], [[a, 159, 26], [a, 103, 26], [a, 103, 38], [a, 159, 38]], [[a, 159, 26], [b, 159, 26], [b, 103, 26], [a, 103, 26]]]; }))], ['beton', kerucut(284, 171, 0, 6, 4, 66, 28)], ['kayu', dus(231, 102.3, 0, 243, 103, 15)]];
  const lampu = [gabung([0, 1, 2, 3].map((i) => jendela(253 + i * 11, 103, 7, 11, 8))), gabung(RM.flatMap(([x, y, w, d, h]) => [-1, 1].map((s) => jendela(x + s * w * 0.29, y - d / 2, w * 0.22, h * 0.42, h * 0.32))))].map((g) => { const m = mesh(g, BAHAN.nyala()); m.material.userData.tetap = true; return m; });
  const kabelB = [mesh(gabung(kutub(1, 'rendah').map((p, f) => lewat(p, [226, p[1], 21], 1))), BAHAN.kuning()), mesh(gabung(kutub(2, 'rendah').map((p, f) => lewat(p, [228, -107 + (f - 1) * 3, 11], 1))), BAHAN.kuning())];
  const kapBank = rakit([['galv', gabung([dus(52, -173, 0, 55, -170, 16), dus(85, -173, 0, 88, -170, 16), dus(52, -163, 0, 55, -160, 16), dus(85, -163, 0, 88, -160, 16), dus(50, -174, 16, 90, -159, 18)])]]), kapSel = mesh(null, BAHAN.putih()), kapIso = mesh(null, BAHAN.porselen());
  /** Panah aliran daya aktif di tanah, sejajar saluran; lebarnya sebanding dengan |P|. */
  const LET = [[[-18, 50], 78], [[-48, -110], 78], [[138, 0], 78]], sudutP = G.map(([a, b]) => Math.atan2(b[0][1] - a[0][1], b[0][0] - a[0][0])), panah = tiga.map(() => mesh(null, BAHAN.kuning({ roughness: 0.55 })));
  const bentukPanah = (n, P) => { const L = LET[n][1] / 2, w = 1.6 + Math.min(1.6, Math.abs(P)) * 8, k = w + 5, h = Math.min(L, k * 1.3), g = ekstrusi(poligon([[-L, -w], [L - h, -w], [L - h, -k], [L, 0], [L - h, k], [L - h, w], [-L, w]]), 1.6); g.rotateZ(sudutP[n] + (P < 0 ? Math.PI : 0)); g.translate(LET[n][0][0], LET[n][0][1], 0.2); return g; };
  let kunci = '', hasil = null; const selesai = (p) => { const k = [p.P2, p.P3, p.C, p.lepas].join(); if (k !== kunci) { kunci = k; hasil = aliranDaya(p); } return hasil; };
  const DAFTAR = [-1, 0, 1, 2].map((lepas) => ({ lepas })), kel = kelompok('lepas', DAFTAR, (p, i) => p.lepas === i - 1), NAMA = ['1–2', '1–3', '2–3'], pu = (v) => koma(v, 2), warna = (m, ya) => { m.material.color.setHex(ya ? KUNING : MATI); m.material.metalness = ya ? 0 : 0.8; };
  const volt = (p, i) => { const h = selesai(p); return h ? `${koma(h.v[i], 3)} pu ∠${koma(h.d[i] * DER, 1)}°` : '—'; }, b = (id, nama, info, m) => ({ id, nama, info, mesh: m }), aman = (v) => v >= 0.95 && v <= 1.05;
  return peraga(host, opsi, {
    aria: 'Peraga 3D sistem tiga bus: pembangkit, pabrik, dan permukiman yang dihubungkan tiga saluran transmisi', p: { P2: 0.8, P3: 0.6, C: 0, lepas: -1 }, lantai: -3, simbolDiam: true,
    geseran: [{ n: 'P2', label: 'Beban Bus 2, P₂', min: 0.2, max: 1.6, langkah: 0.05, teks: (v) => `${pu(v)} pu` }, { n: 'P3', label: 'Beban Bus 3, P₃', min: 0.2, max: 1.2, langkah: 0.05, teks: (v) => `${pu(v)} pu` }, { n: 'C', label: 'Kapasitor Bus 3, Q<sub>C</sub>', min: 0, max: 0.6, langkah: 0.05, teks: (v) => `${pu(v)} pu` }, { n: 'lepas', min: -1, max: 2, langkah: 1, tampil: () => false }],
    benda: [b('gen', 'Bus 1: Pembangkit (Slack)', '|V| = 1 pu dan δ = 0° ditetapkan; P₁ dan Q₁ dihitung', [...rakit([...gen, ...trafo[0]]), ...rel[0], kabelT[0], kabelG]),
      b('b2', 'Bus 2: Pabrik (PQ)', (p) => `beban ${pu(p.P2)} + j${pu(p.P2 / 2)} pu ditetapkan; |V₂| dan δ₂ dicari`, [...rakit([...trafo[1], ...pabrik]), ...rel[1], kabelT[1], kabelB[0]]), b('b3', 'Bus 3: Permukiman (PQ)', (p) => `beban ${pu(p.P3)} + j${pu(p.P3 / 2)} pu ditetapkan; |V₃| dan δ₃ dicari`, [...rakit([...trafo[2], ...RM.flatMap((r) => rumah(...r))]), ...rel[2], kabelT[2], kabelB[1]]),
      ...tiga.map((n) => b(`s${n}`, `Saluran ${NAMA[n]}`, (p) => { const h = selesai(p); return p.lepas === n ? 'dilepas' : `X = ${pu(X[n])} pu${h ? `, membawa P = ${koma(Math.abs(h.S[n].P), 3)} pu` : ''}`; }, [...rakit([...menara[n], ...portalSemua[n], ...isoPortal[n]]), bentang[n]])), ...tiga.map((n) => ({ ...b(`d${n}`, `Sambungan Saluran ${NAMA[n]}`, 'dari portal ke rel gardu', [turun[n]]), tampil: (p) => p.lepas !== n })),
      ...tiga.map((n) => ({ ...b(`p${n}`, `Aliran ${NAMA[n]}`, 'arah dan lebar panah mengikuti P', [panah[n]]), tampil: (p) => !!selesai(p) && Math.abs(selesai(p).S[n].P) > 0.004 })), b('lampu2', 'Lampu Pabrik', (p) => (selesai(p) ? 'mendapat pasokan' : 'padam'), [lampu[0]]), b('lampu3', 'Lampu Rumah', (p) => (selesai(p) ? 'mendapat pasokan' : 'padam'), [lampu[1]]), { ...b('kap', 'Bank Kapasitor', (p) => `memasok Q<sub>C</sub> = ${pu(p.C)} pu di bus 3`, [...kapBank, kapSel, kapIso]), tampil: (p) => p.C > 0.001 }, b('tanah', 'Halaman Gardu', '', lantaiG)],
    susun(p) {
      const h = selesai(p);
      tiga.forEach((n) => { const ya = !!h && p.lepas !== n; warna(bentang[n], ya); warna(turun[n], ya); if (h) ganti(panah[n], h.S[n].P.toFixed(3), () => bentukPanah(n, h.S[n].P)); });
      for (const m of [...kabelT, kabelG, ...kabelB]) warna(m, !!h);
      lampu.forEach((m, i) => { const t = h ? Math.max(0.15, Math.min(1, (h.v[i + 1] - 0.55) / 0.4)) : 0; m.material.color.setHex(h ? 0xffd60a : 0x232326); m.material.emissive.setHex(0xffb000); m.material.emissiveIntensity = 0.8 * t; });
      const n = Math.max(1, Math.round(p.C / 0.05)), x = (i) => 53.5 + (i % 6) * 6.6, y = (i) => (i < 6 ? -170 : -163);
      ganti(kapSel, n, () => gabung(Array.from({ length: n }, (_, i) => dus(x(i) - 2, y(i) - 2.4, 18, x(i) + 2, y(i) + 2.4, 29)))); ganti(kapIso, n, () => gabung(Array.from({ length: n }, (_, i) => sirip(x(i), y(i), 29, 0.6, 1.3, 4.5, 3, 12))));
    },
    arah: { iso: tepi(host, 1) ? [-0.5, -1, 1.15] : [-0.16, -1, 0.72] }, batas: () => ({ min: [-338, -178, 0], max: [300, 175, 66 + tepi(host, 120)] }), batasTetap: true, garis() {},
    label: (p) => { const h = selesai(p), t = (i) => (h ? `Bus ${i + 1}: ${koma(h.v[i], 3)} pu` : `Bus ${i + 1}: Padam`); return [{ t: 'Bus 1: 1 pu', k: 'u', p: [-175, 0, HP + 12], dy: -16 }, { t: t(1), k: h ? 'u' : '', p: [105, 130, HP + 12], dy: -18 }, { t: t(2), k: h ? 'u' : '', p: [60, -130, HP + 6], dy: -16 }, ...(h ? tiga.filter((n) => p.lepas !== n).map((n) => ({ t: `${koma(Math.abs(h.S[n].P), 3)} pu`, p: [...LET[n][0], 0], ...(n === 2 ? { dx: 52 } : { dy: 24 }) })) : [{ t: 'Tidak Ada Penyelesaian', k: 'u', p: [-20, 0, 0] }]), { t: 'Pembangkit', p: [gx, 0, 0], dy: 34 }, { t: 'Pabrik', p: [262, 103, 0], dy: 16 }, { t: 'Permukiman', p: [256, -165, 0], dy: 16 }, ...(p.C > 0 ? [{ t: 'Kapasitor', p: [70, -175, 0], dy: 16 }] : [])]; },
    nilai: (p) => { const h = selesai(p), w = (i) => [`${volt(p, i)}${h ? (aman(h.v[i]) ? ' ✓' : ' ✗') : ''}`, h && aman(h.v[i]) ? '' : 'awas']; return ringkas(host, [['V₂', ...w(1)], ['V₃', ...w(2)], ['S₁ (slack)', h ? `${koma(h.P1, 3)} ${h.Q1 < 0 ? '−' : '+'} j${koma(Math.abs(h.Q1), 3)} pu` : '—'], ['Rugi Q Saluran', h ? `${koma(h.Q1 - (p.P2 + p.P3) / 2 + p.C, 3)} pu` : '—'], ['Keadaan', !h ? 'Tegangan Runtuh' : aman(h.v[1]) && aman(h.v[2]) ? 'Aman' : 'Tegangan Rendah', h && aman(h.v[1]) && aman(h.v[2]) ? '' : 'awas']], [3]); },
    atas: tombol('Kontingensi N−1', 'lepas', ['Semua Saluran', ...NAMA.map((n) => `Lepas ${n}`)]), ...kel,
    ket: 'Tiap perubahan menjalankan aliran daya lengkap (Newton–Raphson). Pada beban contoh hasilnya sama dengan Gambar 6: V₂ = 0,945 pu, V₃ = 0,930 pu, dan slack memasok 1,400 + j0,906 pu. Lepas saluran 1–2: seluruh daya harus lewat saluran 1–3 yang reaktansinya 0,25 pu, dan persamaannya tidak lagi mempunyai penyelesaian. Q beban selalu setengah dari P-nya; batas ✓ memakai 0,95–1,05 pu. Bentuk khas, tidak berskala.',
  });
}

export const pasang = pilihan({ jaringan });
