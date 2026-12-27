/**
 * Peraga 3D Teknik Tenaga Listrik Modul 9 (pemodelan saluran transmisi): susunan konduktor dan GMD (Gambar 1,
 * Persamaan 1 dan 3) serta konduktor berkas dan jari-jari efektifnya (Gambar 2, Persamaan 4).
 */
import { PUTAR, koma, mesh, revolusi, ganti, peraga, pilihan, tepi, ringkas, tombol, kelompok, BAHAN, alum, gabung, pipa, batang, lapis, kawat, dus, tabung, kerucut, keY, sirip, rangka, rantai } from './listrik.js';

const W = 100 * Math.PI, saluran = (GMD, GMR, r) => { const L = 0.2 * Math.log(GMD / GMR), C = 55.63 / Math.log(GMD / r), x = W * L / 1000, b = W * C / 1000, Z = Math.sqrt(x / b * 1e6); return { L, C, x, b, Z, SIL: 22500 / Z }; };   // mH/km, nF/km, Ω/km, µS/km, Ω, MW pada 150 kV
const pas = (v, d) => { const t = koma(v, d); return /,0+$/.test(t) ? t.replace(/,0+$/, '') : t; };                                    // angka bulat tanpa desimal nol
const RK = 1.09, GMR = 0.7788 * RK;                                                                      // cm

/* Gambar 1: tiga susunan fasa pada jarak D. Skala 1 m = 20 satuan; tebal konduktor dibesarkan. */
function susunan(host, opsi) {
  const M = 20, H = opsi.H ?? 11, PJ = 7, NAMA = ['Mendatar', 'Segitiga', 'Tegak'], fasa = ['a', 'b', 'c'], RT = 1.5;             // RT = panjang rentengan (m)
  const titik = (p) => (p.k === 0 ? [[-p.D, H], [0, H], [p.D, H]] : p.k === 1 ? [[-p.D / 2, H], [0, H + p.D * Math.sqrt(3) / 2], [p.D / 2, H]] : [[2.6, H + 2 * p.D], [2.6, H + p.D], [2.6, H]]);
  const jarak = (p) => { const t = titik(p), d = (i, j) => Math.hypot(t[i][0] - t[j][0], t[i][1] - t[j][1]); return [d(0, 1), d(1, 2), d(2, 0)]; }, gmd = (p) => Math.cbrt(jarak(p).reduce((a, b) => a * b, 1));
  const baja = mesh(null, BAHAN.galv()), iso = mesh(null, BAHAN.porselen()), kabel = fasa.map((_, i) => mesh(null, i === 0 ? BAHAN.kuning() : BAHAN.alum())), beton = mesh(null, BAHAN.beton());
  const kisiX = (x0, x1, z, h = 14, d = 7) => { const g = [], n = Math.max(2, Math.round((x1 - x0) / 18)); for (const y of [-d, d]) for (const q of [z, z + h]) g.push(batang([x0, y, q], [x1, y, q], 2.4)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; for (const y of [-d, d]) g.push(batang([a, y, i % 2 ? z : z + h], [b, y, i % 2 ? z + h : z], 1.4)); g.push(batang([a, -d, z], [b, d, z], 1.4)); } return gabung(g); };
  const lengan = (x, z) => gabung([batang([0, -4, z], [x, 0, z], 2.6), batang([0, 4, z], [x, 0, z], 2.6), batang([0, 0, z + 0.28 * Math.abs(x) + 8], [x, 0, z], 2)]);
  const garisX = (p) => { const t = titik(p).map(([x, z]) => [x * M, z * M]); return p.k === 0 ? [[t[0], t[1], [0, 0, -16], 'D<sub>ab</sub>'], [t[1], t[2], [0, 0, -16], 'D<sub>bc</sub>'], [t[0], t[2], [0, 0, -56], 'D<sub>ca</sub>']] : p.k === 1 ? [[t[0], t[2], [0, 0, -22], 'D<sub>ca</sub>'], [t[0], t[1], [-14, 0, 8], 'D<sub>ab</sub>'], [t[1], t[2], [14, 0, 8], 'D<sub>bc</sub>']] : [[t[1], t[0], [22, 0, 0], 'D<sub>ab</sub>'], [t[2], t[1], [22, 0, 0], 'D<sub>bc</sub>'], [t[2], t[0], [66, 0, 0], 'D<sub>ca</sub>']]; };
  const kel = kelompok('susunan', [0, 1, 2].map((k) => ({ k })), (p, i) => p.k === i);
  return peraga(host, opsi, {
    aria: 'Peraga 3D susunan tiga fasa mendatar, segitiga sama sisi, dan tegak pada tiang transmisi', p: { D: 6, k: opsi.k ?? 0 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'D', label: 'Jarak Fasa Berdekatan D', min: 3, max: 10, langkah: 0.5, teks: (v) => `${pas(v, 1)} m` }, { n: 'k', min: 0, max: 2, langkah: 1, tampil: () => false }],
    benda: [{ id: 'tiang', nama: (p) => ['Menara Portal', 'Tiang Tunggal', 'Tiang Tunggal'][p.k], info: 'menahan konduktor pada jarak antarfasa yang tetap', mesh: [baja, beton] }, { id: 'iso', nama: 'Isolator', info: 'memisahkan konduktor bertegangan dari menara', mesh: [iso] }, ...fasa.map((f, i) => ({ id: `k${f}`, nama: `Konduktor Fasa ${f}`, info: `ACSR 240 mm², r = ${koma(RK, 2)} cm (digambar lebih tebal)`, mesh: [kabel[i]] }))],
    susun(p) {
      const t = titik(p), K = [p.k, p.D], zt = (H + RT) * M;
      ganti(baja, K, () => {
        if (p.k === 0) { const u = p.D / 2 * M, g = [kisiX(-p.D * M - 14, p.D * M + 14, zt)]; for (const x of [-u, u]) { const q = gabung(rangka(zt, 15, 2.6).filter(([a]) => a === 'galv').map(([, w]) => w)); q.translate(x, 0, 0); g.push(q); } return gabung(g); }
        const atas = p.k === 1 ? (H + p.D * Math.sqrt(3) / 2) * M - 22 : (H + 2 * p.D + RT + 1.2) * M, g = [kerucut(0, 0, 0, 8.5, 4.6, atas, 28)];
        for (const [x, z] of p.k === 1 ? [t[0], t[2]] : t) g.push(lengan(x * M, (z + RT) * M)); return gabung(g);
      });
      ganti(beton, K, () => gabung((p.k ? [0] : [-p.D / 2 * M, p.D / 2 * M]).map((x) => dus(x - 15, -15, -4, x + 15, 15, 5))));
      ganti(iso, K, () => gabung(t.map(([x, z], i) => { if (p.k === 1 && i === 1) return sirip(0, 0, z * M - 22, 2.4, 5, 20, 6); const g = rantai(8, RT * M - 3, 4.4); g.translate(x * M, 0, (z + RT) * M); return g; })));
      kabel.forEach((m, i) => ganti(m, K, () => { const [x, z] = t[i].map((v) => v * M), L = PJ * M; return gabung([...[-1, 1].map((s) => kawat([x, 0, z], [x, s * L, z - 5], 3, 1.7, 12)), pipa([[x, -5, z], [x, 5, z]], 2.6, 14)]); }));
    },
    arah: { iso: [0.32, -1, 0.14] }, batas(p) { const u = p.k === 0 ? p.D * M + 46 : p.k === 1 ? Math.max(70, p.D / 2 * M + 30) : 130, z = p.k === 0 ? 440 : p.k === 1 ? (H + p.D * 0.87) * M + 12 : (H + 2 * p.D + 3) * M; return { min: [p.k === 2 ? -60 : -u, -60, 0], max: [u, 60, z + tepi(host, z * (p.k ? 0.42 : 0.1))] }; },
    garis() {}, ukuran: (p) => garisX(p).map(([a, b, g, n]) => [[a[0], 0, a[1]], [b[0], 0, b[1]], g, `${n} = ${pas(Math.hypot(a[0] - b[0], a[1] - b[1]) / M, 1)} m`]),
    label: (p) => titik(p).map(([x, z], i) => ({ t: `Fasa ${fasa[i]}`, k: i ? '' : 'u', ...(p.k ? { p: [x * M, -PJ * M, z * M - 5], dy: 16 } : { p: [x * M, 0, (H + RT) * M + 14], dy: -16 }) })),
    nilai: (p) => { const G = gmd(p), q = saluran(G * 100, GMR, RK); return ringkas(host, [['GMD', `${pas(G, 3)} m`], ['L', `${koma(q.L, 4)} mH/km`], ['x = 2πfL', `${koma(q.x, 4)} Ω/km`], ['C', `${koma(q.C, 3)} nF/km`], ['Z<sub>c</sub>', `${koma(q.Z, 0)} Ω`], ['SIL 150 kV', `${koma(q.SIL, 1)} MW`]], [2, 3, 4]); },
    atas: tombol('Susunan fasa', 'susunan', NAMA), ...kel,
    ket: 'GMD adalah rata-rata geometris ketiga jarak antarfasa, GMD = ∛(D<sub>ab</sub>·D<sub>bc</sub>·D<sub>ca</sub>). Susunan mendatar dan tegak memberi D·∛2, sedangkan segitiga sama sisi memberi GMD = D sehingga L-nya paling kecil pada D yang sama. Lipatkan D dua kali: L hanya naik sekitar 10 % karena logaritma. GMR = 0,849 cm seperti Gambar 1; rumusnya menganggap saluran tertransposisi.',
  });
}

/* Gambar 2: konduktor tunggal dan berkas dua. Skala 1 cm = 5 satuan. */
function berkas(host, opsi) {
  const S = 5, P = 260, D = 6, dA = 0.344, dB = 0.267, rk = RK * S, abu = 0xc4c6ca;
  const acsr = (x) => { const l = 2 * RK * S * 11, pas = (g) => { g.rotateZ(-Math.PI / 2); g.translate(x, P / 2, 0); return g; }; return [pas(gabung([lapis(10, (1.5 * dB + 0.5 * dA) * S, dA / 2 * S, -l * 0.8, 0, P - 26, 10, 16), lapis(16, (1.5 * dB + 1.5 * dA) * S, dA / 2 * S, l, 0, P - 50, 10, 18)])), pas(gabung([pipa([[0, 0, 0], [P, 0, 0]], dB / 2 * S, 12), lapis(6, dB * S, dB / 2 * S, l * 0.7, 0, P, 10, 14)]))]; };
  const al = mesh(null, alum()), fe = mesh(null, BAHAN.baja()), jepit = mesh(null, BAHAN.galv()), karet = mesh(null, BAHAN.karet()), setara = mesh(null, BAHAN.kuning({ roughness: 0.5 }));
  setara.material.transparent = true; setara.material.opacity = 0.34; setara.material.depthWrite = false;
  const pusat = (p) => (p.n === 1 ? [0] : [-p.s / 2 * S, p.s / 2 * S]), rb = (p) => (p.n === 1 ? RK : Math.sqrt(RK * p.s)), gmrb = (p) => (p.n === 1 ? GMR : Math.sqrt(GMR * p.s));
  const kel = kelompok('berkas', [{ n: 1 }, { n: 2 }], (p, i) => p.n === i + 1), q = (p) => saluran(D * Math.cbrt(2) * 100, gmrb(p), rb(p)), q1 = saluran(D * Math.cbrt(2) * 100, GMR, RK);
  return peraga(host, opsi, {
    aria: 'Peraga 3D konduktor tunggal dan berkas dua dengan perentang serta silinder jari-jari efektif', p: { n: opsi.n ?? 2, s: 40 }, lantai: -70, simbolDiam: true,
    geseran: [{ n: 's', label: 'Jarak Sub-Konduktor s', min: 20, max: 60, langkah: 5, teks: (v) => `${Math.round(v)} cm`, tampil: (p) => p.n === 2 }, { n: 'n', min: 1, max: 2, langkah: 1, tampil: () => false }],
    benda: [{ id: 'kond', nama: (p) => (p.n === 1 ? 'Konduktor Tunggal' : 'Sub-Konduktor'), info: 'ACSR 240 mm²: 26 kawat aluminium + 7 kawat baja, r = 1,09 cm', mesh: [al, fe] }, { id: 'jepit', nama: 'Perentang (Spacer)', info: 'menjaga jarak s dan mencegah sub-konduktor berbenturan', mesh: [jepit, karet], tampil: (p) => p.n > 1 },
      { id: 'setara', nama: 'Silinder Setara', info: (p) => `satu konduktor berjari-jari r<sub>b</sub> = ${koma(rb(p), 2)} cm mempunyai kapasitansi yang sama`, mesh: [setara], tampil: (p) => p.n > 1 && !opsi.polos }],
    susun(p) {
      const x = pusat(p), K = [p.n, p.s], b = x.map(acsr); ganti(al, K, () => gabung(b.map((g) => g[0]))); ganti(fe, K, () => gabung(b.map((g) => g[1])));
      if (p.n > 1) {
        const u = p.s / 2 * S, cincin = (r0, r1, y, w) => gabung(x.map((c) => { const t = keY(revolusi([[r0, -w / 2], [r1, -w / 2], [r1, w / 2], [r0, w / 2], [r0, -w / 2]], PUTAR, 40)); t.translate(c, y, 0); return t; }));
        ganti(jepit, K, () => gabung([cincin(rk + 1.2, rk + 5, 20, 15), dus(-u + rk + 3.5, 16, -2.6, u - rk - 3.5, 24, 2.6), ...x.map((c) => { const g = keY(tabung(0, 0, 0, 1.9, 13, 6)); g.translate(c, 13.5, rk + 5); return g; })])); ganti(karet, K, () => cincin(rk - 0.1, rk + 1.7, 20, 17));
        ganti(setara, K, () => { const g = keY(tabung(0, 0, -P / 2 + 46, rb(p) * S, 78, 56)); return g; });
      }
    },
    arah: { iso: [0.42, -1, 0.36] }, batas: (p) => ({ min: [p.n > 1 ? -p.s / 2 * S - 24 : -60, -P / 2, -36 - tepi(host, 40)], max: [p.n > 1 ? p.s / 2 * S + 24 : 60, P / 2, 36 + tepi(host, 130)] }),
    garis() {}, ukuran(p) { const x = pusat(p), y = -P / 2; return p.n === 1 ? [[[-rk, y + 50, 0], [rk, y + 50, 0], [0, 0, -20], `2r = ${koma(2 * RK, 2)} cm`]] : [[[x[0], y, 0], [x[1], y, 0], [0, 0, -34], `s = ${Math.round(p.s)} cm`]]; },
    label: (p) => (p.n === 1 ? [{ t: 'r<sub>b</sub> = r', k: 'u', p: [0, 0, rk], dy: -18 }] : [{ t: `r<sub>b</sub> = ${koma(rb(p), 2)} cm`, k: 'u', p: [0, -P / 2 + 85, rb(p) * S], dy: -16 }, { t: 'Perentang', p: [p.s * 0.3 * S, 20, 4], dy: -18 }]),
    nilai: (p) => { const v = q(p); return ringkas(host, [[p.n > 1 ? 'GMR<sub>b</sub>' : 'GMR', `${koma(gmrb(p), p.n > 1 ? 2 : 3)} cm`], ['L', `${koma(v.L, 4)} mH/km`], ['C', `${koma(v.C, 3)} nF/km`], ['Z<sub>c</sub>', `${koma(v.Z, 0)} Ω`], ['SIL 150 kV', `${koma(v.SIL, 1)} MW${p.n > 1 ? ` (+${koma((v.SIL / q1.SIL - 1) * 100, 0)} %)` : ''}`]], [2, 3]); },
    atas: tombol('Jumlah sub-konduktor', 'berkas', ['Konduktor Tunggal', 'Berkas Dua']), ...kel,
    ket: 'Berkas dua berperilaku seperti satu konduktor berjari-jari r<sub>b</sub> = √(r·s), digambar sebagai silinder kuning. Pada s = 40 cm jari-jarinya 6,60 cm, enam kali jari-jari aslinya, padahal bahannya hanya dua kali. L turun, C naik, sehingga Z<sub>c</sub> turun dan SIL naik, sama dengan Gambar 2. Jarak fasa D = 6 m mendatar.',
  });
}

export const pasang = pilihan({ susunan, berkas });
