/**
 * Peraga 3D Teknik Tenaga Listrik Modul 6 (saluran transmisi): profil tegangan sepanjang saluran contoh 132 kV.
 * r = 0,1 Ω/km, x = 0,4 Ω/km, b = 3 µS/km; 30 segmen π dan beban berimpedansi tetap, sama dengan Animasi 2 dan Tabel 4.
 */
import { koma, mesh, ganti, peraga, pilihan, tepi, ringkas, tombol, kelompok, BAHAN, gabung, kawat, pipa, dus, sirip, rakit, portal, menara, bentangan, rel, turunan, trafo, kutub, rumah, jendela, halaman, FASA, ZR, HP } from './gardu.js';

const VS = 132, N = 30, SIL = VS * VS / Math.sqrt(0.4 / 3e-6), K = 13;
const kali = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], tambah = ([a, b], [c, d]) => [a + c, b + d];

/** Tegangan (kV antar-saluran) di N + 1 titik, dari ujung kirim ke ujung terima. */
export function profil({ L, P, pf, QC }) {
  const h = L / N, z = [0.1 * h, 0.4 * h], y = 3e-6 * h / 2, Q = P * Math.tan(Math.acos(pf)) - QC;
  let v = [1, 0], i = [P / (VS * VS), -Q / (VS * VS)]; const t = [1];
  for (let k = 0; k < N; k++) { const s = tambah(i, kali([0, y], v)); v = tambah(v, kali(s, z)); i = tambah(s, kali([0, y], v)); t.push(Math.hypot(...v)); }
  return t.map((x) => x * VS / t[N]).reverse();
}

function saluran(host, opsi) {
  const A = -200, B = 200, PA = A + 46, PB = B - 46, MX = [-92, 0, 92], TA = A - 62, TB = B + 60, RM = [[300, -44, 25, 27, 15], [332, -20, 27, 29, 17], [300, 12, 25, 27, 15], [332, 38, 27, 27, 16]];
  const kirim = rakit([...trafo(TA, 0, true), ...rel(A)]), terima = rakit([...trafo(TB), ...rel(B)]);
  const kabel = [mesh(gabung(kutub(TA, 0, true, 'tinggi').map((p, f) => kawat(p, [A + FASA[f], p[1], ZR], 1, 0.7))), BAHAN.kuning()), mesh(gabung(kutub(TB, 0, false, 'tinggi').map((p, f) => kawat(p, [B + FASA[2 - f], p[1], ZR], 1, 0.7))), BAHAN.kuning())];
  const pasok = mesh(gabung(kutub(TB, 0, false, 'rendah').map((p, f) => pipa([p, [p[0] + 2.5, p[1], 55], [p[0] + 8, p[1], 58], [p[0] + 18, p[1], 58.5], [300, 12 + (f - 1) * 3, 21]], 0.7, 8))), BAHAN.kuning());
  const penghantar = mesh(gabung([bentangan(PA, PB, MX), turunan(PA, A), turunan(PB, B)]), BAHAN.kuning());
  const lampu = mesh(gabung(RM.flatMap(jendela)), BAHAN.nyala()); lampu.material.userData.tetap = true;
  /* Batang tegangan di depan saluran: tinggi = (V − 100 kV) × skala, warna menurut batas ±5 %. */
  const Y = -72, X = Array.from({ length: K }, (_, i) => A + (B - A) * i / (K - 1)), TINGGI = (v) => Math.max(3, (v - 95) * 1.35), sel = X.map(() => mesh(null, BAHAN.kuning({ roughness: 0.5 })));
  const batas = mesh(gabung([0.95, 1.05].flatMap((f) => [pipa([[A - 14, Y - 9, TINGGI(VS * f)], [B + 14, Y - 9, TINGGI(VS * f)]], 0.7, 8), dus(A - 15, Y - 10, 0, A - 13, Y - 8, TINGGI(VS * f)), dus(B + 13, Y - 10, 0, B + 15, Y - 8, TINGGI(VS * f))])), BAHAN.alum());
  const kapRak = rakit([['galv', gabung([dus(214, -64, 0, 217, -61, 16), dus(253, -64, 0, 256, -61, 16), dus(214, -52, 0, 217, -49, 16), dus(253, -52, 0, 256, -49, 16), dus(212, -66, 16, 258, -47, 18)])]]), kapSel = mesh(null, BAHAN.putih()), kapIso = mesh(null, BAHAN.porselen());
  let kunci = '', hasil = null; const V = (p) => { const k = [p.L, p.P, p.pf, p.QC].join(); if (k !== kunci) { kunci = k; hasil = profil(p); } return hasil; }, di = (p, i) => V(p)[Math.round(i * N / (K - 1))] ?? 0, ujung = (p) => V(p)[N];
  const titik = (p, i) => { const q = i * N / (K - 1), a = Math.floor(q), t = q - a, v = V(p); return a >= N ? v[N] : v[a] + (v[a + 1] - v[a]) * t; }, wajar = (v) => v >= VS * 0.95 && v <= VS * 1.05;
  const DAFTAR = [{ L: 300, P: 0, pf: 1, QC: 0 }, { L: 150, P: 48, pf: 1, QC: 0 }, { L: 150, P: 60, pf: 0.9, QC: 0 }, { L: 150, P: 60, pf: 0.9, QC: 17 }], kel = kelompok('keadaan', DAFTAR, (p, i) => Object.entries(DAFTAR[i]).every(([k, v]) => Math.abs(p[k] - v) < 1e-6));
  const b = (id, nama, info, m) => ({ id, nama, info, mesh: m });
  return peraga(host, opsi, {
    aria: 'Peraga 3D saluran transmisi 132 kV dari gardu kirim ke gardu terima, dengan batang yang tingginya mengikuti tegangan di sepanjang saluran', p: { L: 150, P: 60, pf: 0.9, QC: 0 }, lantai: -3, simbolDiam: true,
    geseran: [{ n: 'L', label: 'Panjang Saluran', min: 50, max: 400, langkah: 10, teks: (v) => `${v} km` }, { n: 'P', label: 'Beban, P', min: 0, max: 120, langkah: 1, teks: (v) => `${v} MW` }, { n: 'pf', label: 'Faktor Daya Beban', min: 0.7, max: 1, langkah: 0.01, teks: (v) => koma(v, 2) }, { n: 'QC', label: 'Kapasitor Shunt, Q<sub>C</sub>', min: 0, max: 60, langkah: 1, teks: (v) => `${v} MVAR` }],
    benda: [b('kirim', 'Gardu Kirim', 'tegangan dijaga 132 kV', [...kirim, kabel[0]]), b('terima', 'Gardu Terima', (p) => `V<sub>R</sub> = ${koma(ujung(p), 1)} kV`, [...terima, kabel[1], pasok]), b('saluran', 'Saluran 132 kV', (p) => `R = ${koma(0.1 * p.L, 0)} Ω, X = ${koma(0.4 * p.L, 0)} Ω, B = ${koma(3 * p.L, 0)} µS`, [...rakit([...portal(PA), ...portal(PB), ...MX.flatMap((x) => menara(x))]), penghantar]),
      ...X.map((_, i) => b(`v${i}`, 'Tegangan Setempat', (p) => `${koma(i / (K - 1) * p.L, 0)} km dari gardu kirim: ${koma(titik(p, i), 1)} kV`, [sel[i]])), b('batas', 'Batas ±5 %', '125,4 kV dan 138,6 kV', [batas]), { ...b('kap', 'Kapasitor Shunt', (p) => `memasok ${p.QC} MVAR di ujung terima`, [...kapRak, kapSel, kapIso]), tampil: (p) => p.QC > 0 },
      b('rumah', 'Beban', (p) => (p.P ? `${p.P} MW, faktor daya ${koma(p.pf, 2)}` : 'tidak ada beban'), rakit(RM.flatMap((r) => rumah(...r)))), b('lampu', 'Lampu Rumah', (p) => (p.P ? 'menyala' : 'padam'), [lampu]), b('tanah', 'Halaman Gardu', '', halaman([-305, -45, -140, 45], [140, -68, 352, 62]))],
    susun(p) {
      X.forEach((x, i) => { const v = titik(p, i); ganti(sel[i], v.toFixed(2), () => dus(x - 9, Y - 6, 0, x + 9, Y + 6, TINGGI(v))); sel[i].material.color.setHex(wajar(v) ? 0xf2a900 : 0xd0402c); });
      lampu.material.color.setHex(p.P ? 0xffd60a : 0x232326); lampu.material.emissive.setHex(0xffb000); lampu.material.emissiveIntensity = p.P ? 0.8 * Math.max(0.2, Math.min(1, (ujung(p) / VS - 0.6) / 0.4)) : 0;
      const n = Math.max(1, Math.round(p.QC / 5)), kx = (i) => 217 + (i % 6) * 7.2, ky = (i) => (i < 6 ? -62 : -52);
      ganti(kapSel, n, () => gabung(Array.from({ length: n }, (_, i) => dus(kx(i) - 2.2, ky(i) - 2.6, 18, kx(i) + 2.2, ky(i) + 2.6, 30)))); ganti(kapIso, n, () => gabung(Array.from({ length: n }, (_, i) => sirip(kx(i), ky(i), 30, 0.6, 1.3, 4.5, 3, 12))));
    },
    arah: { iso: tepi(host, 1) ? [-0.4, -1, 0.9] : [-0.1, -1, 0.42] }, batas: () => ({ min: [-300, -84, 0], max: [345, 55, 92 + tepi(host, 110)] }), batasTetap: true, garis() {},
    label: (p) => [{ t: 'Kirim: 132 kV', k: 'u', p: [A, Y, TINGGI(VS)], dx: 34, dy: -22 }, { t: `Terima: ${koma(ujung(p), 1)} kV`, k: 'u', p: [B, Y, TINGGI(Math.max(ujung(p), VS * 1.05))], dy: -22 }, { t: '+5 %', p: [A - 14, Y - 9, TINGGI(VS * 1.05)], dx: -26 }, { t: '−5 %', p: [A - 14, Y - 9, TINGGI(VS * 0.95)], dx: -26 }, { t: 'Gardu Kirim', p: [TA, 0, HP], dy: -18 }, { t: 'Gardu Terima', p: [TB, 0, HP], dy: -18 }, { t: `${p.L} km`, p: [0, Y, 0], dy: 18 }, ...(p.QC > 0 ? [{ t: 'Kapasitor', p: [236, -66, 0], dy: 16 }] : [])],
    nilai: (p) => { const v = ujung(p), d = (v / VS - 1) * 100; return ringkas(host, [['V<sub>R</sub>', `${koma(v, 1)} kV`, wajar(v) ? '' : 'awas'], ['Terhadap V<sub>S</sub>', `${d >= 0 ? '+' : '−'}${koma(Math.abs(d), 1)} %`], ['SIL', `${koma(SIL, 1)} MW`], ['Keadaan', v > VS * 1.002 ? 'Naik (Ferranti)' : wajar(v) ? 'Dalam Batas ±5 %' : 'Terlalu Rendah', wajar(v) ? '' : 'awas']], [2]); },
    atas: tombol('Keadaan saluran', 'keadaan', ['Tanpa Beban, 300 km', 'Beban = SIL', 'Beban Berat', 'Beban + Kapasitor']), ...kel,
    ket: 'Tinggi batang menunjukkan tegangan setempat; skalanya dimulai dari 95 kV supaya perbedaannya terlihat. Batang kuning masih di dalam batas ±5 %, batang merah di luarnya. Tegangan kirim dijaga 132 kV dan beban dianggap berimpedansi tetap, seperti Tabel 4 dan Animasi 2. Bentuk peralatan khas, tidak berskala.',
  });
}

export const pasang = pilihan({ saluran });
