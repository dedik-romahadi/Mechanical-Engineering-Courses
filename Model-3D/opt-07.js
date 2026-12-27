/**
 * Peraga 3D Optimalisasi dan Automasi Modul 7 (domain frekuensi): bearing 6205 dengan cacat pada empat tempat dan pasangan roda gigi.
 * Rumus mengikuti Persamaan (4) (BPFO, BPFI, BSF, FTF) dan kartu Gear Mesh Frequency; geometri bearing dari contoh kode modul.
 */
import { T, PUTAR, koma, ribuan, kuning, perunggu, mesh, ganti, silinder, poligon, cakram, peraga, pilihan } from './benda.js';
import { angka, tepi, ringkas, tombol, kelompok, baja, bajaKilap, bajaGelap, merah, gabung, tegak, keY, balok, pindah, B6205, ORDE, gerak, cincinLuar, cincinDalam, sangkar, bolaBaja, letakBola, putarY, juring, bautKaki, cat } from './opt-alat.js';

const hz = (v) => `${angka(v, v < 100 ? 2 : 1)} Hz`, frac = (x) => x - Math.floor(x);
const CACAT = [
  { k: 'BPFO', nama: 'Cincin Luar', arti: 'bola melewati cacat cincin luar' }, { k: 'BPFI', nama: 'Cincin Dalam', arti: 'bola melewati cacat cincin dalam' },
  { k: 'BSF', nama: 'Bola', arti: 'cacat bola menyentuh cincin luar' }, { k: 'FTF', nama: 'Sangkar', arti: 'cacat sangkar melewati titik terbawah' },
];
const PUTARAN = 4 * 360;                                                              // rentang penggeser: empat putaran poros

/* Gambar 4: letak cacat menentukan frekuensi khasnya. */
function bearing(host, opsi) {
  const th = (p) => p.th * Math.PI / 180, lintas = (p) => ORDE[CACAT[p.c].k] * p.th / 360 + (p.c === 3 ? 0.5 - 4 / 9 : 0), kena = (p) => Math.abs(frac(lintas(p)) - 0.5) < 0.09, kali = (p) => Math.floor(lintas(p) + 0.5);
  const e = PUTAR / B6205.n, bawah = -Math.PI / 2, mula = bawah + e / 2, sudutDalam = bawah + 5 * e;               // bola pertama setengah jarak bola dari titik terbawah
  const bolaDi = (i, p) => { const [x, y, z] = letakBola(i, gerak(th(p)).sangkar - mula); return [x, y, z]; };
  const biasa = mesh(null, bajaKilap()), M = {
    rumah: mesh(dudukan(), cat()), baut: mesh(pindah(bautKaki(42, 38.5, 8), 0, 0, 0), baja()), luar: mesh(cincinLuar(true), baja({ roughness: 0.26 })), dalam: mesh(cincinDalam(true), baja({ roughness: 0.26 })),
    poros: mesh(gabung([keY(silinder(12.45, -5, 40, 0.8)), keY(silinder(15.5, 7.6, 6, 0.4))]), kuning({ roughness: 0.4 })), pasak: mesh(balok(0, -2.4, 10.2, 4, 4.4, 3.4, 0.3, 0.2), bajaGelap()),
    sangkar: mesh(sangkar(), perunggu({ color: 0xe0b060, metalness: 0.55, roughness: 0.42 })), bola1: mesh(bolaBaja(), kuning({ roughness: 0.28 })),
    cLuar: mesh(juring(RL, RL + 1.5, bawah, 0.17, -0.08, 2.6), merah()), cDalam: mesh(juring(RD - 1.5, RD, sudutDalam, 0.24, -0.08, 2.6), merah()), cSangkar: mesh(juring(17.6, 21.45, bawah + 4 * e, 0.09, -2.5, 4.3), merah()),
    cBola: mesh(tutupBola(B6205.d / 2 + 0.05, 0.5), merah()),
  };
  const kelBola = []; for (let i = 1; i < B6205.n; i++) kelBola.push({ id: `b${i}`, nama: 'Bola', info: '⌀7,94 mm, sembilan buah', mesh: [mesh(biasaGeom(), biasa.material)], pose: (p, a, q) => { a.set(...bolaDi(i, p)); putarY(q, gerak(th(p)).bola); } });
  const kel = kelompok('cacat', CACAT.map((_, c) => ({ c })), (p, i) => p.c === i);
  const letakCacat = (p) => { const g = gerak(th(p)); if (p.c === 0) return [0, 0, -RL]; if (p.c === 1) { const f = sudutDalam - th(p); return [RD * Math.cos(f), 0, RD * Math.sin(f)]; } if (p.c === 2) { const [x, , z] = bolaDi(0, p), f = sudutBola(p); return [x + 4 * Math.cos(f), 0, z + 4 * Math.sin(f)]; } const f = bawah + 4 * e - g.sangkar; return [RPc * Math.cos(f), 0, RPc * Math.sin(f)]; };
  const RPc = B6205.D / 2;
  /* Titik cacat bola pada sudut layar; pada lintasan bernilai setengah, cacat menghadap cincin luar. */
  const sudutBola = (p) => { const g = gerak(th(p)), f = mula - g.sangkar; return f + PUTAR * (lintasBola(p) - 0.5); }, lintasBola = (p) => ORDE.BSF * p.th / 360;
  return peraga(host, opsi, {
    aria: 'Peraga 3D bearing 6205 di dalam rumahnya, cincin dibelah agar bola, sangkar, dan cacat berwarna merah terlihat', p: { c: opsi.c ?? 0, rpm: 1800, th: 40 }, lantai: -42, simbolDiam: true,
    geseran: [{ n: 'rpm', label: 'Putaran Poros', min: 600, max: 3600, langkah: 100, teks: (v) => `${ribuan(v)} rpm` }, { n: 'th', label: 'Sudut Poros', min: 0, max: PUTARAN, langkah: 5, teks: (v) => `${ribuan(v)}°` }, { n: 'c', min: 0, max: 3, langkah: 1, tampil: () => false }],
    benda: [
      { id: 'rumah', nama: 'Rumah Bearing Bawah', info: 'tutup atasnya dilepas; meneruskan benturan ke sensor', mesh: [M.rumah] }, { id: 'baut', nama: 'Baut Kaki', mesh: [M.baut] },
      { id: 'luar', nama: 'Cincin Luar', info: 'diam di dalam rumah', mesh: [M.luar] }, { id: 'cluar', nama: 'Cacat Cincin Luar', info: 'letaknya tetap di daerah beban', mesh: [M.cLuar], tampil: (p) => p.c === 0 },
      { id: 'dalam', nama: 'Cincin Dalam', info: 'berputar bersama poros', mesh: [M.dalam], pose: (p, a, q) => putarY(q, th(p)), dof: ['th'] }, { id: 'cdalam', nama: 'Cacat Cincin Dalam', info: 'ikut berputar bersama poros', mesh: [M.cDalam], tampil: (p) => p.c === 1, pose: (p, a, q) => putarY(q, th(p)) },
      { id: 'poros', nama: 'Poros', info: (p) => `f<sub>r</sub> = ${hz(p.rpm / 60)}`, mesh: [M.poros, M.pasak], pose: (p, a, q) => putarY(q, th(p)), dof: ['th'] },
      { id: 'sangkar', nama: 'Sangkar', info: 'berputar 0,398 kali putaran poros', mesh: [M.sangkar], pose: (p, a, q) => putarY(q, gerak(th(p)).sangkar - mula) }, { id: 'csangkar', nama: 'Cacat Sangkar', info: 'ikut mengorbit bersama sangkar', mesh: [M.cSangkar], tampil: (p) => p.c === 3, pose: (p, a, q) => putarY(q, gerak(th(p)).sangkar) },
      { id: 'bola1', nama: 'Bola Penanda', info: 'mengorbit bersama sangkar sambil berputar pada porosnya', mesh: [M.bola1], pose: (p, a, q) => { a.set(...bolaDi(0, p)); putarY(q, gerak(th(p)).bola); } },
      { id: 'cbola', nama: 'Cacat Bola', info: 'menyentuh kedua cincin bergantian', mesh: [M.cBola], tampil: (p) => p.c === 2, pose: (p, a, q) => { a.set(...bolaDi(0, p)); putarY(q, Math.PI / 2 - sudutBola(p)); } }, ...kelBola],
    arah: { iso: [0.3, -1, 0.2] }, batas: () => ({ min: [host.clientWidth < 520 ? -48 : -78, -4, -40], max: [50, 14, 30 + tepi(host, 34)] }), batasTetap: true,
    garis(p, G) {
      const [x, , z] = letakCacat(p), y = -1; if (kena(p)) for (let k = 0; k < 8; k++) { const a = PUTAR * k / 8; G.ruas([x + 3 * Math.cos(a), y - 3, z + 3 * Math.sin(a)], [x + 6.4 * Math.cos(a), y - 3, z + 6.4 * Math.sin(a)], 'm'); }
      G.busur([0, -5.4, 0], [1, 0, 0], [0, 0, 1], 7, 2.6, 0.5, 'p');
    },
    label: (p) => [{ t: `Cacat ${CACAT[p.c].nama}`, k: 'u', p: [0, 0, 27], dy: -14 }],
    jalan: { nama: 'Putar Poros', detik(p, dt) { p.th += dt * 100; if (p.th > PUTARAN) p.th -= PUTARAN; } },
    nilai: (p) => { const f = p.rpm / 60, a = CACAT[p.c]; return ringkas(host, [['f<sub>r</sub>', hz(f)], ...CACAT.map((c, i) => [c.k, hz(ORDE[c.k] * f), i === p.c ? 'awas' : '']), ['Jarak Denyut 1/f', `${koma(1000 / (ORDE[a.k] * f), 1)} ms`], ['Benturan', `${kali(p)} kali`]], [1, 2, 3, 4].filter((i) => i !== p.c + 1)); },
    atas: tombol('Letak cacat', 'cacat', CACAT.map((c) => c.nama)), ...kel,
    ket: (p) => `Satu benturan terjadi setiap ${CACAT[p.c].arti}: ${koma(ORDE[CACAT[p.c].k], 3)} kali per putaran poros. Pada 1.800 rpm, f<sub>r</sub> = 30 Hz seperti contoh kode modul. Gerak diperlambat; separuh depan kedua cincin dibelah agar lintasannya terlihat.`,
  });
}
const RL = B6205.D / 2 + B6205.d / 2 + 0.12, RD = B6205.D / 2 - B6205.d / 2 - 0.12;
/** Rumah belah bagian bawah: setengah lubang ⌀52 dengan muka belah di z = 0, muka depan di y = 0. */
function dudukan() {
  const s = new T.Shape(), a = 48, h = 42; s.moveTo(-a, -h); s.lineTo(a, -h); s.lineTo(a, -28); s.lineTo(30, -28); s.lineTo(30, -0.6); s.lineTo(26.04, -0.6); s.absarc(0, 0, 26.05, -0.023, -Math.PI + 0.023, true); s.lineTo(-30, -0.6); s.lineTo(-30, -28); s.lineTo(-a, -28); s.closePath();
  return tegak(s, 16, 8.05, 0.5);
}
const biasaGeom = () => bolaBaja();
/** Tudung bola setengah sudut a di kutub +Z. */
function tutupBola(r, a) { const pos = [], nor = [], n = 28, m = 8; for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const v = (j, l) => { const t = a * j / m, f = l / n * PUTAR, q = [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)]; pos.push(...q.map((x) => x * r)); nor.push(...q); }; v(i, k); v(i + 1, k); v(i + 1, k + 1); v(i, k); v(i + 1, k + 1); v(i, k + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g; }

/* Bagian 06, Gear Mesh Frequency: GMF = N × fr, dan satu gigi cacat menimbulkan pita samping ±fr. */
function gigi(host, opsi) {
  const N2 = 40, th = (p) => p.th * Math.PI / 180, m = (p) => 2 * 66 / (p.N + N2), pusat = 66;   // jarak sumbu tetap 66 mm: modul gigi menyesuaikan jumlah gigi
  const pinion = mesh(null, kuning({ mm: true })), gGigi = mesh(null, merah()), besar = mesh(null, baja({ mm: true, roughness: 0.42 })), poros = mesh(null, bajaGelap()), dekat = (p) => { const f = frac(p.th / 360); return f < 0.02 || f > 0.98; };
  const x1 = -pusat / 2 - 8, x2 = pusat / 2 - 8;
  return peraga(host, opsi, {
    aria: 'Peraga 3D pasangan roda gigi lurus: pinion kuning dengan satu gigi cacat berwarna merah menggerakkan roda gigi abu-abu', p: { N: 20, rpm: 1800, th: 40 }, lantai: -52, simbolDiam: true,
    geseran: [{ n: 'N', label: 'Jumlah Gigi Pinion', min: 18, max: 32, langkah: 2, teks: (v) => `${v} gigi` }, { n: 'rpm', label: 'Putaran Pinion', min: 600, max: 3600, langkah: 100, teks: (v) => `${ribuan(v)} rpm` }, { n: 'th', label: 'Sudut Pinion', min: 0, max: 720, langkah: 2, teks: (v) => `${ribuan(v)}°` }],
    benda: [
      { id: 'pinion', nama: 'Pinion', info: (p) => `N = ${p.N} gigi, menggerakkan`, mesh: [pinion], pose: (p, a, q) => { a.set(x1, 0, 0); putarY(q, th(p)); }, dof: ['th'] }, { id: 'cacat', nama: 'Gigi Cacat', info: 'bertemu pasangannya sekali tiap putaran pinion', mesh: [gGigi], pose: (p, a, q) => { a.set(x1, 0, 0); putarY(q, th(p)); } },
      { id: 'besar', nama: 'Roda Gigi', info: `${N2} gigi, digerakkan`, mesh: [besar], pose: (p, a, q) => { a.set(x2, 0, 0); putarY(q, -th(p) * p.N / N2); } },
      { id: 'poros', nama: 'Poros dan Penopang', mesh: [poros] }],
    susun(p) {
      const M = m(p);
      ganti(pinion, p.N, () => gabung([tegak(roda(p.N, M, 0, true, 8), 14, 0, 0), tegak(cakram(11, [[0, 0, 8]]), 4, -9, 0.4)]));
      ganti(gGigi, p.N, () => tegak(satuGigi(p.N, M, 0), 14, 0, 0));
      ganti(besar, p.N, () => gabung([tegak(roda(N2, M, Math.PI + Math.PI / N2, false, 10, M * N2 / 2 * 0.62), 12, 0, 0), tegak(cakram(16, [[0, 0, 10]]), 4, -8, 0.4)]));
      ganti(poros, 1, () => gabung([pindah(keY(silinder(7.96, -16, 46, 0.6)), x1, 0, 0), pindah(keY(silinder(9.96, -16, 46, 0.6)), x2, 0, 0), lubangi(x1, 26, 62, 8), lubangi(x2, 32, 64, 10), balok(-8, 8, -52, 128, 46, 4, 4)]));
    },
    arah: { iso: [0.28, -1, 0.3] }, batas: () => ({ min: [host.clientWidth < 520 ? -68 : -118, -16, -52], max: [80, 24, 50 + tepi(host, 40)] }), batasTetap: true,
    garis(p, G) {
      if (dekat(p)) { const x = x1 + m(p) * p.N / 2; for (let k = 0; k < 8; k++) { const a = PUTAR * k / 8; G.ruas([x + 4 * Math.cos(a), -9, 4 * Math.sin(a)], [x + 9 * Math.cos(a), -9, 9 * Math.sin(a)], 'm'); } }
      G.busur([x1, -16.5, 0], [1, 0, 0], [0, 0, 1], 5, 2.6, 0.5, 'p'); G.busur([x2, -16.5, 0], [1, 0, 0], [0, 0, 1], 6, 0.5, 2.6, 'p');
    },
    label: (p) => [{ t: `N = ${p.N}`, k: 'u', p: [x1, 0, m(p) * p.N / 2 + m(p)], dy: -16 }, { t: `${N2} Gigi`, p: [x2, 0, m(p) * N2 / 2 + m(p)], dy: -16 }],
    jalan: { nama: 'Putar Poros', detik(p, dt) { p.th += dt * 60; if (p.th > 720) p.th -= 720; } },
    nilai: (p) => { const f = p.rpm / 60, g = p.N * f; return ringkas(host, [['f<sub>r</sub>', `${angka(f, 1)} Hz`], ['GMF = N·f<sub>r</sub>', `${ribuan(g)} Hz`], ['GMF − f<sub>r</sub>', `${ribuan(g - f)} Hz`, 'awas'], ['GMF + f<sub>r</sub>', `${ribuan(g + f)} Hz`, 'awas'], ['Gigi Bertemu', `${Math.floor(p.N * p.th / 360 + 1e-6)} kali`], ['Gigi Cacat Bertemu', `${Math.floor(p.th / 360 + 1e-6)} kali`]], [4]); },
    ket: 'Setiap pertemuan gigi memberi satu denyut, sehingga puncak spektrum muncul di GMF = N × f<sub>r</sub>. Gigi merah bertemu pasangannya hanya sekali tiap putaran, sehingga timbul pita samping sejauh ±f<sub>r</sub>. Gerak diperlambat.',
  });
}
/** Tiang penopang selebar a setinggi h dengan lubang poros di z = 0. */
const lubangi = (x, a, h, r) => pindah(tegak(poligon([[-a / 2, -48], [a / 2, -48], [a / 2, h - 48], [-a / 2, h - 48]], [[0, 0, r + 0.05]]), 8, 19, 0.4), x, 0, 0);
/** Sisi gigi involut (sudut tekan 20°): [jari-jari, setengah sudut gigi] dari kaki sampai puncak; kelonggaran samping 0,03 m. */
function sisiGigi(N, m) {
  const r = m * N / 2, rb = r * Math.cos(20 * Math.PI / 180), ra = r + m, rf = r - 1.25 * m, inv = (q) => { const c = Math.min(1, rb / q), a = Math.acos(c); return Math.tan(a) - a; }, di = (q) => Math.PI / (2 * N) - 0.03 * m / r + inv(r) - inv(Math.max(q, rb));
  const t = [[rf, di(rf)]]; for (let i = 0; i <= 10; i++) { const q = Math.max(rb, rf) + (ra - Math.max(rb, rf)) * i / 10; t.push([q, di(q)]); } return t;
}
const kutub = ([r, a]) => [r * Math.cos(a), r * Math.sin(a)];
/** Penampang roda gigi; gigi pertama di sudut `awal`; `tanpa` = gigi pertama dihilangkan (digambar terpisah). */
function roda(N, m, awal, tanpa, lubang, ringan = 0) {
  const s = sisiGigi(N, m), t = [], rf = s[0][0];
  for (let i = 0; i < N; i++) { const c = awal + PUTAR * i / N; if (i === 0 && tanpa) { for (let k = 0; k <= 4; k++) t.push(kutub([rf, c - s[0][1] + 2 * s[0][1] * k / 4])); continue; } for (const [r, a] of s) t.push(kutub([r, c - a])); for (const [r, a] of [...s].reverse()) t.push(kutub([r, c + a])); }
  const l = [[0, 0, lubang + 0.02]]; if (ringan) for (let k = 0; k < 6; k++) l.push([ringan * Math.cos(k * Math.PI / 3), ringan * Math.sin(k * Math.PI / 3), 6]);
  return poligon(t, l);
}
function satuGigi(N, m, awal) { const s = sisiGigi(N, m), t = []; for (const [r, a] of s) t.push(kutub([r, awal - a])); for (const [r, a] of [...s].reverse()) t.push(kutub([r, awal + a])); return poligon(t); }

export const pasang = pilihan({ bearing, gigi });
