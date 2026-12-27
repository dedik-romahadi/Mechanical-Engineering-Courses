/** Peraga 3D Getaran Mekanik Modul 13: kinematika bantalan bola 6205 dengan cacat (Persamaan 5) dan pasangan roda gigi (Persamaan 6). */
import { T, koma, ribuan, angka, sin, cos, PI, PUTAR, exp, abs, max, min, floor, baja, bajaPutar, bajaHitam, kuning, cat, karet, mesh, gabung, balok, geser, silinder, ekstrusi, poligon, putaran, baut, pelatDasar, sensor, layarTegak, jejak, spektrum, tombolPilih, getar, pilihan } from './getaran-alat.js';

const mod = (a, b) => ((a % b) + b) % b;
/* 6205: n = 9, d = 7,94 mm, D = 39,04 mm, α = 0; digambar 4 kali ukuran sebenarnya, sumbu poros sejajar Y. */
const NB = 9, DB = 7.94, DP = 39.04, K = 4, RP = DP / 2 * K, RB = DB / 2 * K, Q = DB / DP;
function bantalan(host, opsi) {
  const ZC = 158, LB = 44, h = LB / 2, ra = RB * 1.05, ac = Math.asin(2 / RB / 1.05);            // bagian depan (y < −2) dipotong supaya bola dan lintasannya terlihat; zona beban di dasar
  const busur = (R0, s, a, b, n = 18) => [...Array(n + 1)].map((_, i) => { const t = a + (b - a) * i / n; return [R0 + s * ra * cos(t), ra * sin(t)]; }), al = Math.asin(min(1, 12.5 / ra));
  const keDepan = (g) => { g.rotateX(PI / 2); return g; };
  const luar = [...busur(RP, 1, -al, ac), [RP + 34, 2], [RP + 34, -h], [RP + ra * cos(al), -h]], dalam = [...busur(RP, -1, ac, -al), [RP - ra * cos(al), -h], [RP - 36, -h], [RP - 36, 2]];
  const tutup = (P) => [...P, P[0]], gl = keDepan(putaran(tutup(luar), false, 96)), gd = keDepan(putaran(tutup(dalam), false, 96));
  const rumah = mesh((() => { const R = RP + 34.4, P = [[-120, -ZC], [120, -ZC], [120, -ZC + 18], [R * 0.82, -ZC + 18]]; for (let i = 0; i <= 40; i++) { const a = -0.62 + (PI + 1.24) * i / 40; P.push([(R + 15) * cos(a), (R + 15) * sin(a)]); } P.push([-R * 0.82, -ZC + 18], [-120, -ZC + 18]); const s = poligon(P), l = new T.Path(); l.absarc(0, 0, R, 0, PUTAR, true); s.holes.push(l); return gabung([geser(keDepan(ekstrusi(s, h + 4, 1.4)), 0, h + 2, 0), ...[-1, 1].map((i) => baut(i * 108, 0, -ZC + 18, 7, 6))]); })(), cat());
  const cl = mesh(gl, bajaPutar()), cd = mesh(gd, bajaPutar()), poros = mesh(gabung([(() => { const g = silinder(RP - 36.3, -80, 84, 2); g.rotateX(PI / 2); return g; })()]), baja()), pasak = mesh(geser(balok(9, 3, 12, 1), 0, -4, RP - 36 - 14), bajaHitam());
  const sangkar = mesh((() => { const bagian = []; for (let i = 0; i < NB; i++) { const a0 = PI / 2 + (i + 0.5) / NB * PUTAR, w = PUTAR / NB / 2 - (RB + 1.6) / RP; const q = new T.Shape(); q.absarc(0, 0, RP + 5, a0 - w, a0 + w, false); q.absarc(0, 0, RP - 5, a0 + w, a0 - w, true); q.closePath(); bagian.push(geser(keDepan(ekstrusi(q, 20, 0.6)), 0, 10, 0)); } return gabung(bagian); })(), bajaHitam());
  const bola = [...Array(NB)].map((_, i) => mesh(putaran([...Array(25)].map((_, j) => [RB * sin(j / 24 * PI), -RB * cos(j / 24 * PI)]), true, 40), i ? bajaPutar() : kuning()));
  const merah = () => new T.MeshStandardMaterial({ color: 0xe0321f, roughness: 0.6 }), cacatL = mesh(geser(balok(13, 12, 7, 1), 0, 3.4, -RP - ra - 6.6), merah()), cacatD = mesh(geser(balok(13, 12, 7, 1), 0, 3.4, RP - ra - 6.6), merah());
  const cacatB = mesh((() => { const g = putaran([...Array(9)].map((_, j) => [(RB + 0.16) * sin((8 - j) / 8 * 0.42), (RB + 0.16) * cos((8 - j) / 8 * 0.42)]), true, 32); g.rotateX(0.34); return g; })(), merah());
  const s = sensor({ s: 1.1, kabel: [[0, 0, 44], [30, 0, 62], [100, 30, 40], [150, 60, -40]] }), ZS = ZC + RP + 34.4 + 14.4, sensorM = [mesh(geser(s.badan, 0, 0, ZS), kuning()), mesh(geser(s.konektor, 0, 0, ZS), bajaHitam()), mesh(geser(s.kabel, 0, 0, ZS), karet())], layar = layarTegak(150, 40, 214, 250, 130);
  const pil = tombolPilih('j', ['Cincin Luar', 'Cincin Dalam', 'Bola'], 'Letak Cacat');
  const fr = (p) => p.n / 60, FTF = (p) => fr(p) / 2 * (1 - Q), BPFO = (p) => NB * FTF(p), BPFI = (p) => NB / 2 * fr(p) * (1 + Q), BSF = (p) => fr(p) / (2 * Q) * (1 - Q * Q), fc = (p) => [BPFO, BPFI, (q) => 2 * BSF(q)][p.j](p);
  const thD = (p, t = p.t) => 2 * PI * fr(p) * t, thS = (p, t = p.t) => 2 * PI * FTF(p) * t, thB = (p, t = p.t) => 2 * PI * BSF(p) * t;                           // sudut cincin dalam, sangkar, dan putar diri bola (terhadap sangkar)
  /* Setiap lintasan cacat memicu denyut meluruh; cacat yang ikut berputar dimodulasi oleh letaknya terhadap zona beban di dasar (sudut 0 = dasar). */
  const x = (p, t) => { const f = fc(p), k = floor(t * f), q = t - k / f, w = (a) => 0.25 + 0.75 * max(0, cos(a)) ** 1.5, m = p.j === 0 ? 1 : w(p.j === 1 ? thD(p, k / f) : thS(p, k / f)); return m * exp(-q * 6 * f) * cos(2 * PI * 7 * f * q); };
  const Y = new T.Vector3(0, 1, 0), putar = (f) => (p, pos, q) => { pos.set(0, 0, ZC); q.setFromAxisAngle(Y, PI + f(p)); };
  return getar(host, opsi, {
    aria: 'Peraga 3D bantalan bola 6205 dengan cacat pada cincin luar, cincin dalam, atau bola', p: { t: 0.0042, j: 0, n: 1800 }, lambat: 100, lantai: 0, tombol: 'Putar', ruang: 0.38, atas: pil.html, siap: (a) => pil.pasang(a), perbarui: pil.tandai,
    geseran: [{ n: 'n', label: 'Putaran Poros', min: 600, max: 3600, langkah: 50, teks: (v) => `${ribuan(v)} rpm` }, { n: 'j', min: 0, max: 2, langkah: 1 }],
    benda: [{ id: 'rumah', nama: 'Rumah Bantalan', mesh: [rumah], pose: (p, pos) => pos.set(0, 0, ZC) }, { id: 'luar', nama: 'Cincin Luar', info: 'diam di dalam rumah', mesh: [cl], pose: (p, pos) => pos.set(0, 0, ZC) }, { id: 'dalam', nama: 'Cincin Dalam dan Poros', info: (p) => `berputar fr = ${angka(fr(p), 2)} Hz`, mesh: [cd, poros, pasak], pose: putar(thD) }, { id: 'sangkar', nama: 'Sangkar', info: (p) => `FTF = ${koma(FTF(p), 2)} Hz`, mesh: [sangkar], pose: putar(thS) },
      ...bola.map((m, i) => ({ id: `b${i}`, nama: 'Bola', info: (p) => `BSF = ${koma(BSF(p), 1)} Hz`, mesh: [m], pose: (p, pos, q) => { const a = PI + thS(p) + i / NB * PUTAR; pos.set(RP * sin(a), 0, ZC + RP * cos(a)); q.setFromAxisAngle(Y, a - thB(p)); } })),
      { id: 'cL', nama: 'Cacat Cincin Luar', mesh: [cacatL], tampil: (p) => p.j === 0, pose: (p, pos) => pos.set(0, 0, ZC) }, { id: 'cD', nama: 'Cacat Cincin Dalam', mesh: [cacatD], tampil: (p) => p.j === 1, pose: putar(thD) }, { id: 'cB', nama: 'Cacat Bola', mesh: [cacatB], tampil: (p) => p.j === 2, pose: (p, pos, q) => { const a = PI + thS(p); pos.set(RP * sin(a), 0, ZC + RP * cos(a)); q.setFromAxisAngle(Y, a - thB(p)); } },
      { id: 'sensor', nama: 'Accelerometer', info: 'di rumah bantalan, arah radial', mesh: sensorM }, { id: 'layar', nama: 'Layar Sinyal', info: 'satu denyut setiap kali cacat dilewati', mesh: [layar] }],
    arah: { iso: [0.2, -1, 0.14] }, batas: () => ({ min: [-125, -45, 0], max: [405, 45, 350] }),
    garis(p, G) { jejak(G, { asal: [157, 37, 214], u: [1, 0, 0], v: [0, 0, 1], L: 236, lama: 2 / fr(p), n: 700, f: (s2) => 52 * x(p, p.t - s2) }); },
    label: (p) => [{ t: 'Sinyal Selama 2 Putaran', p: [275, 37, 296] }, { t: 'Zona Beban', p: [0, -6, ZC - RP - 52] }],
    nilai: (p) => [['fr', `${angka(fr(p), 2)} Hz`], ['FTF', `${angka(FTF(p), 2)} Hz`], [['BPFO', 'BPFI', 'BSF'][p.j], `${angka([BPFO, BPFI, BSF][p.j](p), 1)} Hz`], ['Denyut per Putaran', koma(fc(p) / fr(p), 2)]],
    ket: 'Cacat berwarna merah pada bantalan 6205 (9 bola, d = 7,94 mm, D = 39,04 mm). Cacat cincin luar diam di zona beban sehingga denyutnya sama kuat. Cacat cincin dalam dan bola ikut berputar sehingga denyutnya membesar dan mengecil. Cacat bola menyentuh kedua cincin, jadi denyutnya 2 × BSF. Gerak 100 kali lebih lambat.',
  });
}

/* Pasangan roda gigi lurus involut, modul gambar 5 mm, sudut tekan 20°. */
const MG = 5, A0 = 20 * PI / 180, inv = (a) => Math.tan(a) - a;
function profilGigi(N, renggang = 0.06) {
  const rp = MG * N / 2, rb = rp * cos(A0), rt = rp + MG, rf = rp - 1.25 * MG, P = [], s2 = PI / 2 / N - renggang / rp;            // setengah tebal sudut di lingkaran jarak bagi
  const th = (r) => { const a = Math.acos(min(1, rb / max(rb, r))); return s2 + inv(A0) - inv(a); };
  for (let i = 0; i < N; i++) { const c = i / N * PUTAR, r0 = max(rb, rf), t0 = th(r0), n = 8, R = [...Array(n + 1)].map((_, k) => r0 + (rt - r0) * k / n), T1 = (a, r) => P.push([r * cos(a), r * sin(a)]); if (rf < rb) T1(c - t0, rf); for (const r of R) T1(c - th(r), r); for (const r of [...R].reverse()) T1(c + th(r), r); if (rf < rb) T1(c + t0, rf); T1(c + PI / N, rf); }
  return P;
}
function rodagigi(host, opsi) {
  const N1 = 20, T1 = 16, ZC = 150, r1 = MG * N1 / 2, keDepan = (g) => { g.rotateX(PI / 2); return geser(g, 0, T1 / 2, 0); };
  const roda = (N, lubang) => gabung([keDepan(ekstrusi(poligon(profilGigi(N), lubang), T1, 0)), (() => { const g = silinder(17, -T1 / 2 - 5, T1 + 10, 1.5); g.rotateX(PI / 2); return g; })(), (() => { const g = silinder(9, -T1 / 2 - 14, T1 + 58, 1); g.rotateX(PI / 2); return g; })()]);
  const g1 = mesh(roda(N1, []), bajaPutar()), g2 = mesh(null, bajaPutar()), rusak = mesh(null, new T.MeshStandardMaterial({ color: 0xe0321f, roughness: 0.6 })), dudukan = mesh(null, cat()), layar = layarTegak(-150, 74, 326, 360, 112);
  { const b = [], pr = profilGigi(N1), per = pr.length / N1; for (let i = 0; i < per - 1; i++) b.push(pr[i]); rusak.geometry = keDepan(ekstrusi(poligon(b.map(([x, y]) => [x * 1.002, y * 1.012])), T1 + 0.6, 0)); }
  const f1 = (p) => p.n / 60, gmf = (p) => N1 * f1(p), a1 = (p, t = p.t) => 2 * PI * f1(p) * t, C = (p) => MG * (N1 + p.N2) / 2, X1 = -92;
  const m = (p, t) => { const a = mod(a1(p, t), PUTAR), d = min(a, PUTAR - a); return 1 + p.c * exp(-((d / 0.6) ** 2)) * 2; }, x = (p, t) => m(p, t) * cos(2 * PI * gmf(p) * t);
  return getar(host, opsi, {
    aria: 'Peraga 3D pasangan roda gigi dengan satu gigi rusak, sinyal, dan spektrumnya', p: { t: 0.004, n: 1500, N2: 32, c: 0.6 }, lambat: 100, lantai: 0, tombol: 'Putar', ruang: 0.4,
    geseran: [{ n: 'n', label: 'Putaran Pinyon', min: 600, max: 3000, langkah: 50, teks: (v) => `${ribuan(v)} rpm` }, { n: 'N2', label: 'Gigi Roda Besar', min: 24, max: 40, langkah: 1, teks: (v) => `${Math.round(v)}` }, { n: 'c', label: 'Kerusakan Gigi', min: 0, max: 1, langkah: 0.05, teks: (v) => `${Math.round(v * 100)}%` }],
    benda: [{ id: 'dudukan', nama: 'Dudukan Poros', mesh: [dudukan] }, { id: 'g1', nama: 'Pinyon', info: `N = ${N1} gigi`, mesh: [g1], pose: (p, pos, q) => { pos.set(X1, 0, ZC); q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, a1(p)); } }, { id: 'rusak', nama: 'Gigi Rusak', info: 'bertemu roda besar sekali setiap putaran pinyon', mesh: [rusak], tampil: (p) => p.c > 0, pose: (p, pos, q) => { pos.set(X1, 0, ZC); q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, a1(p)); } },
      { id: 'g2', nama: 'Roda Besar', info: (p) => `N = ${p.N2} gigi`, mesh: [g2], pose: (p, pos, q) => { pos.set(X1 + C(p), 0, ZC); q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, PI - PI / p.N2 - a1(p) * N1 / p.N2); } }, { id: 'layar', nama: 'Layar Sinyal dan Spektrum', mesh: [layar] }],
    susun(p) { const k = p.N2; if (g2.userData.N !== k) { g2.userData.N = k; g2.geometry?.dispose(); const r = MG * k / 2, rr = (r - 1.25 * MG + 17) / 2; g2.geometry = roda(k, [...Array(6)].map((_, i) => [cos(i / 6 * PUTAR) * rr, sin(i / 6 * PUTAR) * rr, min(11, rr * 0.36)])); dudukan.geometry?.dispose(); dudukan.geometry = gabung([geser(pelatDasar(400, 130, 14), 30, 10, 0), ...[X1, X1 + C(p)].map((X) => geser(balok(40, 24, ZC - 14 + 22, 6, 1.4), X, 34, 14))]); } },
    arah: { iso: [0.22, -1, 0.2] }, batas: () => ({ min: [-172, -60, 0], max: [232, 80, 384] }),
    garis(p, G) {
      jejak(G, { asal: [-143, 71, 326], u: [1, 0, 0], v: [0, 0, 1], L: 150, lama: 2 / f1(p), n: 600, warna: 'p', f: (s) => 15 * x(p, p.t - s), tengah: false });
      /* Koefisien Fourier selubung m(t): pita sisi GMF ± k·fr. */
      const M = 180, ck = (k) => { let s = 0; for (let i = 0; i < M; i++) s += m(p, i / M / f1(p)) * cos(2 * PI * k * i / M); return abs(s / M); };
      spektrum(G, [24, 71, 290], 176, [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => [88 + k * 18, 44 * ck(k), k ? 'p' : 'u']));
    },
    label: () => [{ t: 'GMF', k: 'u', p: [136, 71, 290 + 52], dx: 6 }],
    nilai: (p) => [['fr Pinyon', `${angka(f1(p), 1)} Hz`], ['GMF = N·fr', `${angka(gmf(p), 1)} Hz`], ['Pita Sisi GMF ± fr', `${angka(gmf(p) - f1(p), 1)} / ${angka(gmf(p) + f1(p), 1)} Hz`], ['fr Roda Besar', `${koma(gmf(p) / p.N2, 1)} Hz`]],
    ket: 'Setiap pasang gigi yang bertemu memberi satu denyut, maka GMF = N·fr. Gigi merah pada pinyon memperkuat getaran sekali tiap putaran. Naikkan kerusakannya: garis di kiri dan kanan GMF meninggi dengan jarak fr. Jumlah gigi roda besar tidak mengubah GMF.',
  });
}

export const pasang = pilihan({ bantalan, rodagigi });
