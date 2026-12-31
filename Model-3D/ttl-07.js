/**
 * Peraga 3D Teknik Tenaga Listrik Modul 7 (hubung singkat): sistem dua generator pada Gambar 5, dasar 100 MVA.
 * Reaktansi Thevenin tiap rel dari Persamaan (8), daya dan arus hubung singkat dari Persamaan (9).
 */
import { koma, mesh, ganti, peraga, pilihan, tepi, ringkas, tombol, kelompok, BAHAN, gabung, kawat, pipa, dus, poligon, ekstrusi, rakit, portal, menara, bentangan, gantung, rel, turunan, trafo, kutub, pembangkit, terminal, halaman, FASA, ZR, ZI, HP } from './gardu.js';

const X1 = 0.18, X2 = 0.25, KV = [13.8, 150, 150], NAMA = ['A', 'B', 'C'];
/** Reaktansi Thevenin ketiga rel (pu), daya hubung singkat (MVA), dan arusnya (kA); g2 = generator kedua terhubung. */
export function hubungSingkat({ g2, Z, X }) {
  const a = g2 ? X1 * X2 / (X1 + X2) : X1, b = a + Z / 100 * 100 / 80, th = [a, b, b + X / 225];
  return { th, S: th.map((x) => 100 / x), I: th.map((x, i) => 100 / x / (Math.sqrt(3) * KV[i])), bagi: g2 ? [a / X1, a / X2] : [1, 0] };
}

function gangguan(host, opsi) {
  const GX = -285, GY = [44, -44], RX = [-195, -62, 190], TX = -128, PB = RX[1] + 46, PC = RX[2] - 46, MX = [30, 102], z0 = 30;
  const gen = GY.map((y) => rakit(pembangkit(GX, y, 0.85))), relA = rakit(rel(RX[0], 0, 62, z0)), relB = rakit(rel(RX[1])), relC = rakit(rel(RX[2])), tr = rakit(trafo(TX, 0, true));
  /* Generator ke rel A: tiap fasa naik dari kotak terminal lalu turun ke batang relnya. */
  const kabelG = GY.map((y) => mesh(gabung(terminal(GX, y, 0.85).map(([a, b, c], f) => kawat([a, b, c - 1], [RX[0] + FASA[f], b, z0 + 1], 3, 0.8))), BAHAN.kuning()));
  const kabelT = mesh(gabung([...kutub(TX, 0, true, 'rendah').map((p, f) => pipa([p, [p[0] - 2, p[1], 54], [p[0] - 10, p[1], 58], [p[0] - 24, p[1], 57], [RX[0] + FASA[2 - f], p[1], z0 + 1]], 0.7, 8)), ...kutub(TX, 0, true, 'tinggi').map((p, f) => kawat(p, [RX[1] + FASA[f], p[1], ZR], 1, 0.7))]), BAHAN.kuning());
  const saluran = mesh(gabung([bentangan(PB, PC, MX), turunan(PB, RX[1]), turunan(PC, RX[2])]), BAHAN.kuning());
  /* Busur api antarfasa di rel yang terganggu. */
  const kilat = (x, z, s) => { const g = []; for (let k = 0; k < 5; k++) for (const q of [0, 1]) { const y = -20 + k * 10, n = 7, t = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, r = i && i < n ? 1 : 0; return [x + FASA[q] + 14 * u, y + r * 4 * Math.sin(12.9 * (i + 3 * k + q * 7)), z + r * (5 * Math.sin(Math.PI * u) + 4 * Math.sin(78.2 * (i + 5 * k + q)))]; }); g.push(pipa(t, s, 6, false)); } return gabung(g); };
  const busur = mesh(null, BAHAN.nyala()), pijar = mesh(null, BAHAN.nyala()); for (const m of [busur, pijar]) m.material.userData.tetap = true; busur.material.emissiveIntensity = 1.6; pijar.material.transparent = true; pijar.material.opacity = 0.34; pijar.material.depthWrite = false; pijar.material.emissiveIntensity = 1;
  /* Batang daya hubung singkat di belakang tiap rel; tinggi sebanding MVA. */
  const Y = 104, tinggiS = (s) => Math.max(2, s * 0.085), sel = RX.map(() => mesh(null, BAHAN.kuning({ roughness: 0.5 })));
  /* Panah arus gangguan di tanah, dari sumber ke rel yang terganggu; lebarnya sebanding arus dalam pu. */
  const ruas = [[[GX + 40, GY[0]], [RX[0] - 22, GY[0]]], [[GX + 40, GY[1]], [RX[0] - 22, GY[1]]], [[RX[0] + 22, -44], [RX[1] - 22, -44]], [[RX[1] + 24, -44], [RX[2] - 24, -44]]], panah = ruas.map(() => mesh(null, BAHAN.kuning({ roughness: 0.55 })));
  const bentuk = ([a, b], I) => { const L = b[0] - a[0], w = 1.2 + I * 0.75, k = w + 4.5, h = Math.min(L * 0.6, k * 1.3), g = ekstrusi(poligon([[0, -w], [L - h, -w], [L - h, -k], [L, 0], [L - h, k], [L - h, w], [0, w]]), 1.6); g.translate(a[0], a[1], 0.2); return g; };
  const hs = hubungSingkat, arus = (p) => { const h = hs(p), I = 1 / h.th[p.di]; return [I * h.bagi[0], I * h.bagi[1], p.di > 0 ? I : 0, p.di > 1 ? I : 0]; };
  const kelR = kelompok('rel', NAMA.map((_, di) => ({ di })), (p, i) => p.di === i), kelG = kelompok('g2', [{ g2: 1 }, { g2: 0 }], (p, i) => p.g2 === 1 - i);
  const b = (id, nama, info, m) => ({ id, nama, info, mesh: m }), info = (i) => (p) => { const h = hs(p); return `X<sub>th</sub> = ${koma(h.th[i], 4)} pu, S<sub>sc</sub> = ${koma(h.S[i], 0)} MVA`; };
  return peraga(host, opsi, {
    aria: 'Peraga 3D dua generator, rel 13,8 kV, transformator, dan saluran 150 kV dengan hubung singkat pada rel yang dipilih', p: { di: 0, g2: 1, Z: 12, X: 35 }, lantai: -3, simbolDiam: true,
    geseran: [{ n: 'Z', label: 'Impedansi Trafo 80 MVA', min: 6, max: 20, langkah: 1, teks: (v) => `${v} %` }, { n: 'X', label: 'Reaktansi Saluran', min: 5, max: 120, langkah: 5, teks: (v) => `${v} Ω` }, { n: 'di', min: 0, max: 2, langkah: 1, tampil: () => false }, { n: 'g2', min: 0, max: 1, langkah: 1, tampil: () => false }],
    benda: [b('g1', 'Generator G1', 'X″ = 0,18 pu', gen[0]), b('g2', 'Generator G2', (p) => (p.g2 ? 'X″ = 0,25 pu' : 'dilepas dari rel A'), gen[1]), b('k1', 'Penghantar G1', '13,8 kV', [kabelG[0]]), { ...b('k2', 'Penghantar G2', '13,8 kV', [kabelG[1]]), tampil: (p) => p.g2 === 1 },
      b('rA', 'Rel A, 13,8 kV', info(0), relA), b('rB', 'Rel B, 150 kV', info(1), relB), b('rC', 'Rel C, 150 kV', info(2), relC), b('t', 'Transformator 80 MVA', (p) => `X = ${koma(p.Z / 80, 4)} pu pada dasar 100 MVA`, [...tr, kabelT]),
      b('s', 'Saluran 150 kV', (p) => `${p.X} Ω = ${koma(p.X / 225, 4)} pu`, [...rakit([...portal(PB), ...portal(PC), ...MX.flatMap((x) => menara(x))]), saluran]), b('busur', 'Hubung Singkat Tiga Fasa', (p) => `${koma(hs(p).I[p.di], p.di ? 3 : 2)} kA`, [busur, pijar]),
      ...panah.map((m, i) => ({ ...b(`p${i}`, 'Arus Gangguan', (p) => `${koma(arus(p)[i], 2)} pu`, [m]), tampil: (p) => arus(p)[i] > 0 })), ...sel.map((m, i) => b(`S${i}`, `Daya Hubung Singkat Rel ${NAMA[i]}`, (p) => `${koma(hs(p).S[i], 0)} MVA`, [m])), b('tanah', 'Halaman', '', halaman([-330, -70, 0, 70], [128, -62, 222, 62]))],
    susun(p) {
      const h = hs(p), I = arus(p), x = RX[p.di], z = p.di ? ZR : z0;
      ganti(busur, p.di, () => kilat(x, z + 3, 0.9)); ganti(pijar, `p${p.di}`, () => kilat(x, z + 3, 2.6));
      sel.forEach((m, i) => { ganti(m, h.S[i].toFixed(1), () => dus(RX[i] - 14, Y - 9, 0, RX[i] + 14, Y + 9, tinggiS(h.S[i]))); m.material.color.setHex(i === p.di ? 0xf2a900 : 0x9a9ca0); });
      panah.forEach((m, i) => { if (I[i] > 0) ganti(m, I[i].toFixed(3), () => bentuk(ruas[i], I[i])); });
      kabelG[1].material.color.setHex(0xf2a900);
    },
    arah: { iso: tepi(host, 1) ? [-0.4, -1, 0.95] : [-0.14, -1, 0.5] }, batas: () => ({ min: [-325, -72, 0], max: [225, 114, 84 + tepi(host, 110)] }), batasTetap: true, garis() {},
    label: (p) => { const h = hs(p); return [...NAMA.map((n, i) => ({ t: `${koma(h.S[i], 0)} MVA`, k: i === p.di ? 'u' : '', p: [RX[i], Y, tinggiS(h.S[i])], dy: -14 })), ...NAMA.map((n, i) => ({ t: `Rel ${n}`, k: i === p.di ? 'u' : '', p: [RX[i], i ? -50 : -62, 0], dy: 18 })), { t: 'G1', p: [GX, GY[0], 48], dy: -14 }, { t: p.g2 ? 'G2' : 'G2 Lepas', p: [GX, GY[1], 0], dy: 22 }, { t: 'Trafo', p: [TX, 0, HP], dy: -14 }, { t: 'Saluran', p: [(MX[0] + MX[1]) / 2, 0, HP], dy: 10 }]; },
    nilai: (p) => { const h = hs(p), i = p.di; return ringkas(host, [['Gangguan di', `Rel ${NAMA[i]}, ${koma(KV[i], i ? 0 : 1)} kV`], ['X<sub>th</sub>', `${koma(h.th[i], 4)} pu`], ['S<sub>sc</sub>', `${koma(h.S[i], 0)} MVA`], ['I<sub>sc</sub>', `${koma(h.I[i], i ? 3 : 2)} kA`], ...(i === 0 ? [['G1 + G2', `${koma(h.I[0] * h.bagi[0], 1)} + ${koma(h.I[0] * h.bagi[1], 1)} kA`]] : [])], [1]); },
    atas: tombol('Letak gangguan', 'rel', ['Gangguan di Rel A', 'Rel B', 'Rel C']) + tombol('Generator kedua', 'g2', ['G2 Terhubung', 'G2 Dilepas']),
    perbarui(p, $) { kelR.perbarui(p, $); kelG.perbarui(p, $); }, siap(api) { kelR.siap(api); kelG.siap(api); },
    ket: 'Batang di belakang tiap rel sebanding dengan daya hubung singkatnya, dan lebar panah sebanding dengan arus gangguan dalam pu. Nilai awalnya sama dengan Gambar 5 dan Tabel 5: 956, 393, dan 244 MVA. Resistansi dan arus beban diabaikan. Bentuk peralatan khas, tidak berskala.',
  });
}

export const pasang = pilihan({ gangguan });
