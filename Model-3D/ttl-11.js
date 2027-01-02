/**
 * Peraga 3D Teknik Tenaga Listrik Modul 11 (jaringan distribusi): gardu distribusi portal 20 kV/400 V.
 * Angka mengikuti Persamaan (1) dan (4) serta Gambar 4: beban 180 kW pada faktor daya 0,9 dengan trafo 250 kVA.
 */
import { T, koma, mesh, ganti, peraga, pilihan, tepi, ringkas, tombol, kelompok, BAHAN, gabung, pipa, batang, kawat, lentur, dus, balok, tabung, sirip, geser, rakit, tiang, trafoDistribusi, TRAFO_D, cutOut, arester, phb } from './listrik.js';

const SQ3 = Math.sqrt(3);

/* Gambar 4: dua tiang beton 12 m (tertanam 2 m), SUTM di puncak, FCO, trafo berarester di panggung, dan PHB-TR. Satuan cm × 0,35. */
function gardu(host, opsi) {
  const S = 0.35, XP = 130, ZS = 1000, ZF = 790, ZT = 446, FX = [-62, 0, 62], RATING = [100, 160, 250], fasa = ['R', 'S', 'T'], sk = (g) => { g.scale(S, S, S); return g; }, dari = (b, x = 0, y = 0, z = 0, az = 0, s = 1) => geser(geser(b, 0, 0, 0, az, s), x * S, y * S, z * S, 0, 1).map(([k, g]) => [k, g]);
  const taruh = (b, x, y, z, s = 1) => geser(b, x, y, z, 0, s).map(([k, g]) => [k, sk(g)]), skT = (p) => [0.86, 0.93, 1][p.k];
  const YL = [-72, 0, 72], zL = (y) => (y ? ZS - 12 + 32 : ZS + 32);
  const tiangP = [-XP, XP].flatMap((x) => [...taruh(tiang(ZS), x, 0, 0), ...taruh([['beton', balok(0, 0, 0, 62, 62, 12)]], x, 0, 0)]);
  const lengan = [-XP, XP].flatMap((x) => [...taruh([['galv', dus(x > 0 ? 10 : -16, -92, ZS - 20, x > 0 ? 16 : -10, 92, ZS - 12)], ['galv', batang([x > 0 ? 13 : -13, -60, ZS - 18], [x > 0 ? 13 : -13, -6, ZS - 62], 4)], ['galv', batang([x > 0 ? 13 : -13, 60, ZS - 18], [x > 0 ? 13 : -13, 6, ZS - 62], 4)]], x, 0, 0), ...YL.flatMap((y) => taruh([['porselen', sirip(0, 0, 0, 4.5, 9, 28, 4)], ['alum', tabung(0, 0, 28, 3, 3, 14)]], x + (y ? (x > 0 ? 13 : -13) : 0), y, y ? ZS - 12 : ZS))]);
  const palang = [['galv', sk(gabung([-19, 19].flatMap((y) => [dus(-XP - 26, y - 3, ZF - 8, XP + 26, y + 3, ZF), dus(-XP - 26, y - 3, ZT - 14, XP + 26, y + 3, ZT - 4)]).concat([-46, 46].map((x) => dus(x - 5, -30, ZT - 4, x + 5, 30, ZT)), [-1, 1].flatMap((s) => [-17, 17].map((y) => batang([s * 84, y, ZT - 14], [s * (XP - 14), y, ZT - 74], 4))))))]];
  const fco = cutOut(), fx = FX.map((x) => [x, -38, ZF - 22]), tetap = fx.flatMap(([x, y, z]) => taruh(fco[0], x, y, z));
  const tabungF = fasa.map(() => rakit(fco[1].map(([k, g]) => { const c = g.clone(); return [k, sk(c)]; })));
  const badan = mesh(null, BAHAN.cat()), lain = ['baja', 'catTua', 'porselen', 'tembaga'].map((k) => ({ k, m: mesh(null, BAHAN[k]()) })), TD = trafoDistribusi(), bagian = (k) => TD.filter(([a]) => a === k).map(([, g]) => g);
  const zb = (p) => ZT + 138 * skT(p), la = mesh(null, BAHAN.polimer()), laLogam = mesh(null, BAHAN.alum()), braket = mesh(null, BAHAN.galv()), bumi = mesh(null, BAHAN.tembaga());
  const LX = FX.map((x) => x * 0.62), YA = -58, zA = (p) => ZT + 84 * skT(p);
  const kotakTR = rakit([...taruh(phb(90, 42, 105), 0, 0, 128), ['galv', sk(gabung([dus(-XP + 12, -4, 114, XP - 12, 4, 121), dus(-46, -20, 121, 46, 20, 128)]))]]);
  const jtr = rakit([['karet', sk(gabung([-1, 1].flatMap((s) => [[0, 21], [1, -21]].flatMap(([i, y]) => [pipa([[s * (18 + 12 * i), y * 0.4, 122], [s * (18 + 12 * i), y * 0.4, 104 - 12 * i], [s * 70, y * 0.7, 98 - 12 * i], [s * (XP - 4), y, 98 - 12 * i], [s * (XP - 2), y, 116 - 12 * i], [s * (XP - 2), y, 690 - 34 * i]], 2.6, 10), kawat([s * (XP - 2), y, 690 - 34 * i], [s * 290, y, 686 - 34 * i], 14, 2.6, 10)]))))], ['galv', sk(gabung([-1, 1].flatMap((s) => [[0, 21], [1, -21]].map(([i, y]) => tabung(s * (XP - 2), y, 150, 4.4, 480 - 34 * i, 16)))))]]);
  const sutm = mesh(sk(gabung(YL.flatMap((y) => [kawat([-270, y, zL(y) - 4], [-XP, y, zL(y)], 1.5, 1.6), kawat([-XP, y, zL(y)], [XP, y, zL(y)], 5, 1.6), kawat([XP, y, zL(y)], [270, y, zL(y) - 4], 1.5, 1.6)]))), BAHAN.kuning());
  const tap = mesh(sk(gabung(FX.map((x, i) => { const y = YL[i], z = zL(y) - 4.4; return pipa([[x, y, z], [x, y - 6, z - 16], [x, Math.min(y, -64) - 14, z - 70], [x, -62, ZF + 40], [x, -55, ZF + 19]].map((q) => q), 1.5, 8); }))), BAHAN.kuning());
  const turun = [0, 1, 2].map(() => mesh(null, BAHAN.kuning())), nyy = mesh(null, BAHAN.karet()), hidup = (p, i) => !(p.g && i === 2);
  const Sb = (p) => p.P / 0.9, beban = (p) => Sb(p) / RATING[p.k] * 100, In = (p) => RATING[p.k] / (SQ3 * 20);
  const kelT = kelompok('trafo', RATING.map((_, k) => ({ k })), (p, i) => p.k === i), kelG = kelompok('fco', [{ g: 0 }, { g: 1 }], (p, i) => p.g === i);
  return peraga(host, opsi, {
    aria: 'Peraga 3D gardu distribusi portal: SUTM 20 kV, fuse cut-out, arester, trafo di panggung, dan PHB-TR', p: { P: 180, k: 2, g: 0, buka: 0 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'P', label: 'Beban Puncak P', min: 20, max: 260, langkah: 5, teks: (v) => `${Math.round(v)} kW` }, { n: 'k', min: 0, max: 2, langkah: 1, tampil: () => false }, { n: 'g', min: 0, max: 1, langkah: 1, tampil: () => false }],
    benda: [{ id: 'tiang', nama: 'Tiang Beton', info: 'dua tiang membentuk portal; 12 m, tertanam 2 m', mesh: rakit([...tiangP, ...lengan, ...palang]) }, { id: 'sutm', nama: 'SUTM 20 kV', info: 'tiga fasa dari gardu induk', mesh: [sutm, tap] },
      { id: 'fco', nama: 'Fuse Cut-Out (FCO)', info: (p) => `fuse ${koma(2 * In(p), 0)}–${koma(3 * In(p), 0)} A (2–3 × arus nominal trafo)`, mesh: rakit(tetap) },
      ...fasa.map((f, i) => ({ id: `t${f}`, nama: `Tabung Lebur Fasa ${f}`, info: (p) => (hidup(p, i) ? 'tertutup; elemen lebur di dalam tabung' : 'elemen lebur putus, tabung jatuh terbuka dan terlihat dari bawah'), mesh: tabungF[i], pose: (p, pos, q) => { const [x, y, z] = fx[i]; pos.set(x * S, (y - 13) * S, z * S); q.setFromAxisAngle(new T.Vector3(1, 0, 0), i === 2 ? p.buka * 2.35 : 0); } })),
      { id: 'la', nama: 'Arester', info: 'dipasang sedekat mungkin dengan trafo; membuang surja petir ke tanah', mesh: [la, laLogam, braket, bumi] },
      { id: 'trafo', nama: 'Trafo Distribusi', info: (p) => `${RATING[p.k]} kVA, 20 kV/400 V, Dyn5, tap ±2 × 2,5 %`, mesh: [badan, ...lain.map((x) => x.m)] }, ...turun.map((m, i) => ({ id: `d${i}`, nama: `Penghantar Fasa ${fasa[i]} ke Trafo`, info: (p) => (hidup(p, i) ? 'bertegangan 20 kV' : 'tidak terhubung ke JTM'), mesh: [m] })),
      { id: 'nyy', nama: 'Kabel Utama NYY', info: 'dari terminal 400 V trafo ke PHB-TR', mesh: [nyy] }, { id: 'phb', nama: 'PHB-TR', info: 'saklar utama dan NH-fuse untuk tiap jurusan', mesh: kotakTR }, { id: 'jtr', nama: 'Empat Jurusan JTR', info: 'kabel pilin 380/220 V, paling panjang 500 m', mesh: jtr }],
    rem(p) { if (!p.g && p.buka) p.buka = 0; },
    susun(p) {
      const s = skT(p), q = (g) => { const c = gabung([g]); c.scale(s, s, s); c.translate(0, 0, ZT); return sk(c); };
      ganti(badan, p.k, () => q(gabung(bagian('cat')))); for (const { k, m } of lain) ganti(m, p.k, () => q(gabung(bagian(k))));
      const A = arester(34, 3.4, 7, 7), at = (k) => gabung(LX.flatMap((x) => A.filter(([a]) => a === k).map(([, g]) => { const c = g.clone(); c.translate(x, YA, zA(p)); return c; })));
      ganti(la, p.k, () => sk(at('polimer'))); ganti(laLogam, p.k, () => sk(gabung([at('alum'), at('tembaga')])));
      ganti(braket, p.k, () => sk(gabung([dus(-52, YA - 4, zA(p) - 6, 52, YA + 4, zA(p)), ...[-46, 46].map((x) => dus(x - 2, YA + 4, zA(p) - 6, x + 2, -22 * s, zA(p) - 1))])));
      ganti(bumi, p.k, () => sk(gabung([pipa([[LX[0], YA + 5.4, zA(p) - 8], [LX[2], YA + 5.4, zA(p) - 8]], 1.2, 8), pipa([[-44, YA + 5.4, zA(p) - 8], [-104, YA + 5.4, zA(p) - 8], [-112, -19, zA(p) - 40], [-112, -19, 0]], 1.4, 8)])));
      turun.forEach((m, i) => { ganti(m, p.k, () => { const x = FX[i], [bx, by] = [TRAFO_D.tm[i][0] * s, TRAFO_D.tm[i][1] * s], z = zb(p), top = zA(p) + 45; return sk(gabung([pipa([[x, -54, ZF - 25], [x, -58, ZF - 60], [bx + (x - bx) * 0.45, -44, (ZF + z) / 2], [bx, by - 6, z + 30], [bx, by, z - 1]], 1.5, 8), kawat([bx, by, z + 1], [LX[i], YA, top], 3, 1.2)])); }); m.material.color.setHex(hidup(p, i) ? 0xf2a900 : 0x9b9ea3); });
      ganti(nyy, p.k, () => sk(gabung(TRAFO_D.tr.map(([x, y], i) => { const u = x * s, v = y * s, z = ZT + 117 * s, w = (i - 1.5) * 13; return pipa([[u, v, z], [u, v + 5, z + 5], [u, 46, z - 4], [u, 50, ZT + 40], [w * 1.2, 50, ZT - 40], [w, 44, 300], [w, 10, 262], [w, 6, 236]], 2.8, 10); }))));
    },
    arah: { iso: [0.62, -1, 0.16] }, batas: () => ({ min: [-190 * S + tepi(host, 10), -100 * S, 0], max: [190 * S - tepi(host, 10), 100 * S, 1050 * S + tepi(host, 150)] }), batasTetap: true, garis() {},
    label: (p) => { const k = (x) => x * S; return [{ t: 'SUTM 20 kV', k: 'u', p: [k(-200), k(-72), k(ZS + 18)], dy: -16 }, { t: p.g ? (tepi(host, 1) ? 'FCO Putus' : 'FCO Fasa T Putus') : 'FCO', k: 'u', p: [k(FX[2] + 20), k(-50), k(ZF)], dx: p.g ? 78 - tepi(host, 24) : 40 }, { t: 'Arester', p: [k(LX[0] - 12), k(YA), k(zA(p) + 22)], dx: -46 }, { t: `Trafo ${RATING[p.k]} kVA`, p: [k(60), k(-30), k(ZT + 40)], dx: 72 }, { t: 'PHB-TR', p: [k(-46), k(-21), k(180)], dx: -44 }, { t: 'JTR 380/220 V', p: [k(230), k(-21), k(650)], dy: 18 }]; },
    nilai: (p) => { const b = beban(p); return ringkas(host, [['S = P/cos φ', `${koma(Sb(p), 0)} kVA`], ['Pembebanan', `${koma(b, 0)} %${b > 80.5 ? ' ✗' : ' ✓'}`, b > 80.5 ? 'awas' : ''], ['I<sub>TM</sub> pada 20 kV', `${koma(Sb(p) / (SQ3 * 20), 1)} A`], ['I<sub>TR</sub> pada 400 V', `${koma(Sb(p) / (SQ3 * 0.4), 0)} A`], ['Fuse TM (2–3 × I<sub>n</sub>)', `${koma(2 * In(p), 0)}–${koma(3 * In(p), 0)} A`]], [0, 4]); },
    atas: tombol('Daya trafo', 'trafo', RATING.map((x) => `${x} kVA`)) + tombol('Keadaan FCO', 'fco', ['Normal', 'FCO Fasa T Lebur']),
    perbarui(p, $) { kelT.perbarui(p, $); kelG.perbarui(p, $); },
    siap(api) { kelT.siap(api); api.$('[data-fco]')?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i === '1') { if (!api.p.g) { api.atur({ g: 1 }); api.menuju({ buka: 1 }, 700); } } else api.atur({ g: 0, buka: 0 }); }); },
    ket: 'Ikuti alirannya dari atas: SUTM, FCO, arester dan trafo, kabel utama, PHB-TR, lalu empat jurusan JTR. Beban 180 kW pada cos φ 0,9 membebani trafo 250 kVA sebesar 80 %, sama dengan Gambar 4; pilih trafo lebih kecil dan pembebanannya melewati batas. Arus sisi 400 V selalu 50 kali arus sisi 20 kV. Di sebagian gardu, arester dipasang di depan FCO.',
  });
}

/* Hanya untuk foto Gambar 1: tiga tiang JTR dengan kabel pilin dan sambungan rumah. */
function jtr(host, opsi) {
  const X = [-190, 0, 190], z = 232, y = 13;
  return peraga(host, opsi, { aria: 'Tiang JTR dengan kabel pilin', p: {}, lantai: 0, geseran: [], benda: [
    { id: 'tiang', nama: 'Tiang JTR', mesh: rakit(X.flatMap((x) => [...geser(tiang(250), x, 0, 0, 0, 1), ['galv', dus(x - 5, 0, z - 6, x + 5, y + 2, z + 4)]])) },
    { id: 'kabel', nama: 'Kabel Pilin', mesh: rakit([['karet', gabung([kawat([-300, y, z - 8], [X[0], y, z], 4, 4.5, 12), kawat([X[0], y, z], [0, y, z], 18, 4.5, 12), kawat([0, y, z], [X[2], y, z], 18, 4.5, 12), kawat([X[2], y, z], [300, y, z - 8], 4, 4.5, 12)])]]) }],
    susun() {}, batas: () => ({ min: [-300, -20, 0], max: [300, 20, 252] }), garis() {}, label: () => [], nilai: () => [], ket: '' });
}

export const pasang = pilihan({ gardu, jtr });
