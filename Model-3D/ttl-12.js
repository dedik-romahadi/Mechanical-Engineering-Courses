/**
 * Peraga 3D Teknik Tenaga Listrik Modul 12 (proteksi distribusi): urutan kerja PMT, LBS, recloser, sectionalizer, FCO, dan arester
 * pada penyulang (Gambar 3), pemilihan link fuse cut-out (Persamaan 3), dan ruang hampa pemutus tenaga (Bagian 03).
 */
import { T, PUTAR, koma, ribuan, mesh, revolusi, ganti, peraga, pilihan, tepi, ringkas, tombol, kelompok, BAHAN, alum, gabung, pipa, batang, kawat, dus, balok, tabung, sirip, keX, geser, rakit, tiang, trafoDistribusi, arester } from './listrik.js';

const SQ3 = Math.sqrt(3), KUNING = 0xf2a900, PADAM = 0x7d8085, MERAH = 0xff5a3c;
const idmt = (i, is, tms) => tms * 0.14 / ((i / is) ** 0.02 - 1), CEPAT = idmt(2000, 300, 0.05), LAMBAT = idmt(2000, 300, 0.1);   // tabel Bagian 04 pada 2.000 A
const api = (o = {}) => new T.MeshStandardMaterial({ color: MERAH, emissive: 0xff3a10, emissiveIntensity: 1.1, roughness: 0.6, ...o });

/* ── Alat pada tiang (cm), menghadap −Y; terminal kiri/kanan ke arah ∓X ── */
const Y3 = [-36, 0, 36];
const bushing = (x, y, z, arah, h = 34) => { const g = sirip(0, 0, 0, 4, 9, h, 5), t = tabung(0, 0, h, 2.6, 9, 12); for (const q of [g, t]) { q.rotateY(arah * 0.7); q.translate(x, y, z); } return [['polimer', g], ['alum', t]]; };
const ujungB = (x, z, arah, h = 34) => [x + arah * Math.sin(0.7) * (h + 7), z + Math.cos(0.7) * (h + 7)];
const recloser = () => [['cat', balok(0, 0, 0, 74, 104, 62, 8)], ['cat', balok(0, 0, 62, 82, 112, 5, 4)], ['catTua', dus(-18, -53.4, 8, 18, -52, 20)], ...Y3.flatMap((y) => [...bushing(-26, y, 64, -1), ...bushing(26, y, 64, 1)]), ['galv', dus(-10, 52, 16, 10, 78, 24)], ['galv', dus(-10, 52, 44, 10, 78, 52)]];
const seksi = () => [['cat', (() => { const g = keX(tabung(0, 0, -40, 27, 80, 36)); g.scale(1, 1.95, 1); g.translate(0, 0, 27); return g; })()], ['galv', dus(-30, -10, -2, 30, 10, 4)], ...Y3.flatMap((y) => [...bushing(-22, y, 42, -1, 28), ...bushing(22, y, 42, 1, 28)]), ['galv', dus(-8, 44, 20, 8, 78, 28)]];
const lbs = () => [['galv', dus(-52, -46, 0, 52, -40, 8)], ['galv', dus(-52, 40, 0, 52, 46, 8)], ...[-40, 40].map((x) => ['galv', dus(x - 4, -50, 8, x + 4, 50, 14)]), ['galv', dus(-6, 40, 0, 6, 78, 8)], ...Y3.flatMap((y) => [-40, 40].flatMap((x) => [['polimer', sirip(x, y, 14, 4, 9, 40, 6)], ['alum', tabung(x, y, 54, 5, 5, 18)]])), ...Y3.map((y) => ['alum', dus(-44, y - 2, 59, 44, y + 2, 65)]), ...Y3.map((y) => ['catTua', balok(24, y, 58, 26, 9, 20, 2)])];
const kubikel = () => [0, 1, 2].flatMap((i) => geser([['putih', balok(0, 0, 0, 76, 120, 210, 3)], ['catTua', dus(-30, -61, 118, 30, -60, 190)], ['cat', dus(-32, -61, 12, 32, -60, 108)], ['baja', dus(20, -64, 60, 24, -61, 84)]], (i - 1) * 78));

/* Gambar 3: penyulang SUTM dengan deretan alat proteksi dan urutan kerjanya. Alat digambar lebih besar daripada tiangnya. */
function penyulang(host, opsi) {
  const H = 150, S = 0.4, X = { lbs: -215, rec: -85, sec: 45, fco: 165, la: 285 }, XG = -345, YK = [-17, 0, 17], ZK = H + 10, YA = -31, tiangX = Object.values(X);
  const pasang3 = (b, x, z) => geser(b, x, YA, z, 0, S), LETAK = { lbs: 96, rec: 88, sec: 96 };
  const palang = (x, putus) => [...geser(tiang(H, 6.4, 4), x), ['galv', dus(x - 2.4, -22, H - 4, x + 2.4, 22, H)], ...YK.flatMap((y) => (putus ? [-1, 1].map((s) => { const g = keX(sirip(0, 0, 0, 1.2, 2.8, 11, 4)); if (s < 0) g.rotateZ(Math.PI); g.translate(x + s * 2.4, y, H - 2 + (y ? 0 : 7)); return ['porselen', g]; }) : [['porselen', sirip(x, y, H + (y ? 0 : 1), 1.4, 3, 9, 3)]]))];
  const zP = (y) => H - 2 + (y ? 0 : 7), rentang = (xa, xb) => YK.map((y) => kawat([xa, y, zP(y)], [xb, y, zP(y)], 5, 0.9, 8));
  const turun = (x, s, u, w) => YK.map((y, i) => pipa([[x + s * 13, y, zP(y)], [x + s * (Math.abs(u) * S + 5), y * 0.96 - 6, zP(y) - 14], [x + u * S, YA + Y3[i] * S, w + 6], [x + u * S, YA + Y3[i] * S, w]], 0.8, 8));
  const [ur, wr] = ujungB(26, 64, 1), [us, ws] = ujungB(22, 42, 1, 28), sisi = { lbs: [40, 60], rec: [ur, wr], sec: [us, ws] }, T3 = (n, s) => turun(X[n], s, s * sisi[n][0], LETAK[n] + sisi[n][1] * S);
  const ruas = { a: [...YK.map((y) => pipa([[XG + 20, y * 0.7, 78], [XG + 20, y * 0.7, 92], [X.lbs - 60, y, zP(y) - 22], [X.lbs - 13, y, zP(y)]], 0.9, 8)), ...T3('lbs', -1), ...T3('lbs', 1), ...rentang(X.lbs + 13, X.rec - 13), ...T3('rec', -1)], b: [...T3('rec', 1), ...rentang(X.rec + 13, X.sec - 13), ...T3('sec', -1)], c: [...T3('sec', 1), ...rentang(X.sec + 13, X.fco), ...rentang(X.fco, X.la)] };
  const ZF = 112, tdS = 0.42, ZT = 46, fx = [-14, 0, 14].map((x) => X.fco + x);
  const cabangAtas = fx.map((x, i) => pipa([[x, YK[i], zP(YK[i]) + (YK[i] ? 0 : -1)], [x, YK[i] - 4, zP(YK[i]) - 8], [x, -20, ZF + 25], [x, -20, ZF + 17]], 0.8, 8)), cabangBawah = fx.map((x, i) => pipa([[x, -20, ZF - 3], [x, -22, ZF - 9], [X.fco + (i - 1) * 30 * tdS, YA - 14 * tdS, ZT + 138 * tdS + 5], [X.fco + (i - 1) * 30 * tdS, YA - 14 * tdS, ZT + 137 * tdS]], 0.8, 8));
  const isoF = fx.flatMap((x) => [['polimer', sirip(x, -8, ZF - 3, 1.4, 3.4, 20, 6)], ['galv', batang([x, -8, ZF + 15], [x, -19, ZF + 16], 1.4)], ['galv', batang([x, -8, ZF - 1], [x, -19, ZF - 2], 1.4)]]);
  const tabungF = rakit(fx.flatMap((x) => [['serat', tabung(x, 0, 1, 1.1, 14, 14)], ['tembaga', tabung(x, 0, 0, 1.5, 2, 14)], ['tembaga', tabung(x, 0, 14.4, 1.6, 2, 14)]]).map(([k, g]) => { g.translate(-X.fco, 0, 0); return [k, g]; }));
  const M = { a: mesh(gabung(ruas.a), BAHAN.kuning()), b: mesh(gabung(ruas.b), BAHAN.kuning()), c: mesh(gabung([...ruas.c, ...cabangAtas]), BAHAN.kuning()), d: mesh(gabung(cabangBawah), BAHAN.kuning()) };
  const lampu = {}; for (const [k, q] of Object.entries({ pmt: [XG, -25.4, 40], rec: [X.rec, YA - 21.8, LETAK.rec + 13], sec: [X.sec, YA - 21.6, LETAK.sec + 11] })) lampu[k] = mesh(dus(q[0] - 5, q[1], q[2] - 2.6, q[0] + 5, q[1] + 0.8, q[2] + 2.6), BAHAN.nyala());
  const kilat = (x, y, z, t) => gabung([[0, 1], [1.6, 0.7]].map(([d, k]) => pipa([[x + d, y, z], [x - 5 + d, y - 2, z - t * 0.24], [x + 4 + d, y - 1, z - t * 0.36], [x - 3 + d, y - 3, z - t * 0.66], [x + 3 + d, y - 2, z - t * 0.76], [x + d, y - 3, z - t]], 1.1 * k, 8)));
  const busurU = mesh(kilat((X.fco + X.la) / 2, YK[0], H - 7, H - 7), api()), busurC = mesh(kilat(X.fco - 13, YA - 6, ZF - 9, 40), api());
  const LA = arester(24, 2.6, 6, 6).map(([k, g]) => [k, g]), la = YK.flatMap((y) => geser(LA, X.la, y - 0, H - 34, 0, 0.62));
  const langkah = (p) => Math.min(5, Math.round(p.s)), CERITA = [
    [['Normal', 0, 0, 0, 0], ['Gangguan Temporer', 1, 0, 0, 0], ['Recloser Buka Cepat', 0, 1, 0, 0], ['Interval Mati 2–15 s', 0, 1, 0, 0], ['Recloser Menutup', 0, 0, 0, 0], ['Pulih, Semua Menyala', 0, 0, 0, 0]],
    [['Normal', 0, 0, 0, 0], ['Gangguan Permanen', 1, 0, 0, 0], ['Recloser Buka Cepat', 0, 1, 0, 0], ['Menutup, Gangguan Masih Ada', 1, 0, 0, 0], ['Buka Lambat, SEC Membuka', 0, 1, 1, 0], ['Recloser Menutup, Hulu Pulih', 0, 0, 1, 0]],
    [['Normal', 0, 0, 0, 0], ['Gangguan di Cabang', 2, 0, 0, 0], ['Fuse Lebur 75 ms', 0, 0, 0, 1], ['Tabung FCO Jatuh', 0, 0, 0, 1], ['Penyulang Tetap Menyala', 0, 0, 0, 1], ['Cabang Menunggu Link Baru', 0, 0, 0, 1]]];
  const kini = (p) => { const [nama, g, rec, sec, fco] = CERITA[p.k][langkah(p)]; return { nama, g, rec, sec, fco, a: 1, b: !rec, c: !rec && !sec, d: !rec && !sec && !fco }; };
  const hitung = (p) => (p.k === 1 ? [0, 0, 1, 1, 2, 2][langkah(p)] : p.k === 0 && langkah(p) > 1 && langkah(p) < 5 ? 1 : 0), kel = kelompok('kasus', [0, 1, 2].map((k) => ({ k, s: 0 })), (p, i) => p.k === i);
  const warnai = (m, ya) => { m.material.color.setHex(ya ? KUNING : PADAM); }, lamp = (m, tutup) => { m.material.color.setHex(tutup ? 0xffd60a : MERAH); m.material.emissive.setHex(tutup ? 0xffb000 : 0xd02000); };
  return peraga(host, opsi, {
    aria: 'Peraga 3D penyulang 20 kV dengan PMT, LBS, recloser, sectionalizer, fuse cut-out, dan arester beserta urutan kerjanya', p: { k: opsi.k ?? 1, s: 0 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 's', label: 'Urutan Kejadian', min: 0, max: 5, langkah: 1, teks: (v) => `${Math.round(v)} dari 5` }, { n: 'k', min: 0, max: 2, langkah: 1, tampil: () => false }],
    benda: [
      { id: 'pmt', nama: 'PMT Penyulang di Gardu Induk', info: 'diperintah OCR dan GFR; cadangan seluruh penyulang (0,1–1,5 s)', mesh: [...rakit(geser(kubikel(), XG, 0, 0, 0, 0.37)), lampu.pmt] },
      { id: 'tiang', nama: 'Tiang SUTM 20 kV', info: 'jarak antartiang dipendekkan', mesh: rakit([...tiangX.flatMap((x) => palang(x, x !== X.fco && x !== X.la)), ['galv', dus(X.fco - 22, -9.4, ZF + 5, X.fco + 22, -6.6, ZF + 8)], ['galv', dus(X.fco - 2, -7, ZF + 5, X.fco + 2, -3, ZF + 8)], ['galv', dus(X.fco - 24, YA - 10, ZT - 3, X.fco + 24, YA + 10, ZT)], ['galv', batang([X.fco, YA + 8, ZT - 2], [X.fco, -4, ZT - 20], 3)], ['galv', dus(X.fco - 3, YA + 10, ZT - 3, X.fco + 3, -4, ZT)]]) },
      { id: 'lbs', nama: 'LBS', info: 'hanya memutus arus beban (±630 A), untuk manuver seksi', mesh: rakit(pasang3(lbs(), X.lbs, LETAK.lbs)) },
      { id: 'rec', nama: 'Recloser', info: (p) => `${kini(p).rec ? 'terbuka' : 'tertutup'}; pada 2.000 A buka cepat ${koma(CEPAT, 3)} s, buka lambat ${koma(LAMBAT, 3)} s`, mesh: [...rakit([...pasang3(recloser(), X.rec, LETAK.rec), ['cat', balok(X.rec, -9, 34, 16, 9, 24, 1.5)], ['karet', pipa([[X.rec + 4, -8, 58], [X.rec + 5, -9, 72], [X.rec + 5, -14, LETAK.rec + 2]], 0.8, 8)]]), lampu.rec] },
      { id: 'sec', nama: 'Sectionalizer', info: (p) => `${kini(p).sec ? 'terbuka' : 'tertutup'}; menghitung operasi recloser, tidak memutus arus gangguan`, mesh: [...rakit(pasang3(seksi(), X.sec, LETAK.sec)), lampu.sec] },
      { id: 'fco', nama: 'Fuse Cut-Out', info: 'link 100 A lebur dalam 75 ms pada 2.000 A', mesh: rakit(isoF) }, { id: 'tabung', nama: 'Tabung Lebur', info: (p) => (kini(p).fco ? 'link lebur, tabung jatuh dan terlihat dari bawah tiang' : 'tertutup'), mesh: tabungF, pose(p, pos, q) { pos.set(X.fco, -20, ZF - 1); q.setFromAxisAngle(new T.Vector3(1, 0, 0), kini(p).fco && langkah(p) > 2 ? 2.3 : 0); } },
      { id: 'td', nama: 'Trafo Distribusi', info: 'beban cabang', mesh: rakit(geser(trafoDistribusi(), X.fco, YA, ZT, 0, tdS)) },
      { id: 'la', nama: 'Arester', info: 'membatasi surja petir dan menyalurkannya ke tanah', mesh: rakit([...la, ['galv', dus(X.la - 2, -22, H - 37, X.la + 2, 22, H - 34)], ['tembaga', pipa([[X.la + 3.4, -17, H - 35], [X.la + 3.4, 17, H - 35]], 0.6, 6)], ['tembaga', gabung(YK.map((y) => pipa([[X.la, y, H - 34 + 24], [X.la + 5, y, H - 6], [X.la + 5, y, zP(y) - 0.8]], 0.5, 6)))]]) },
      { id: 'bumi', nama: 'Penghantar Pembumian', info: 'menyalurkan arus surja ke elektrode tanah', mesh: rakit([['tembaga', pipa([[X.la + 3.4, 0, H - 35], [X.la + 7.4, 0, H - 60], [X.la + 7.4, 0, 0]], 0.6, 6)]]) },
      ...Object.entries(M).map(([k, m], i) => ({ id: `r${k}`, nama: ['Ruas GI–Recloser', 'Ruas Recloser–Sectionalizer', 'Ruas Ujung', 'Penghantar Cabang'][i], info: (p) => (kini(p)[k] ? 'bertegangan' : 'padam'), mesh: [m] })),
      { id: 'gu', nama: 'Titik Gangguan', info: 'arus hubung singkat ke tanah', mesh: [busurU], tampil: (p) => kini(p).g === 1 }, { id: 'gc', nama: 'Titik Gangguan', info: 'gangguan di sisi hilir fuse', mesh: [busurC], tampil: (p) => kini(p).g === 2 }],
    susun(p) { const q = kini(p); for (const k of ['a', 'b', 'c', 'd']) warnai(M[k], q[k]); lamp(lampu.pmt, true); lamp(lampu.rec, !q.rec); lamp(lampu.sec, !q.sec); },
    arah: { iso: tepi(host, 1) ? [-0.75, -1, 0.5] : [-0.16, -1, 0.3] }, batas: () => ({ min: [-392, -50, 0], max: [300, 30, 190 + tepi(host, 60)] }), batasTetap: true, garis() {},
    label(p) { const q = kini(p), z = (n) => LETAK[n] + 10; return [...(q.g ? [{ t: 'Gangguan', k: 'u', p: q.g === 1 ? [(X.fco + X.la) / 2, YK[0], 40] : [X.fco - 13, YA - 6, 78], dx: q.g === 1 ? 0 : -50 }] : []), { t: q.rec ? 'Recloser Buka' : 'Recloser', k: q.rec ? 'u' : '', p: [X.rec, YA - 20, z('rec')], dy: 24 }, { t: q.sec ? 'SEC Buka' : 'SEC', k: q.sec ? 'u' : '', p: [X.sec, YA - 20, z('sec')], dy: 24 }, { t: q.fco ? 'FCO Lebur' : 'FCO', k: q.fco ? 'u' : '', p: [X.fco + 14, -20, ZF], dx: 34 }, { t: 'PMT', p: [XG, -20, 80], dy: -14 }, { t: 'LBS', p: [X.lbs, YA - 20, z('lbs')], dy: 22 }, { t: 'Arester', p: [X.la, -20, H - 30], dy: 18 }]; },
    nilai(p) { const q = kini(p), padam = !q.b ? 'Hilir Recloser' : !q.c ? 'Seksi Ujung' : !q.d ? 'Satu Cabang' : 'Tidak Ada'; return ringkas(host, [['Keadaan', q.nama], ['Recloser', q.rec ? 'Buka' : 'Tutup', q.rec ? 'awas' : ''], ['Hitungan SEC', `${hitung(p)}`], ['Padam', padam, padam === 'Tidak Ada' ? '' : 'awas']], [1, 2]); },
    atas: tombol('Jenis gangguan', 'kasus', ['Gangguan Temporer', 'Permanen di Ujung', 'Gangguan di Cabang']), ...kel,
    jalan: { nama: 'Jalankan Urutan', detik(p, dt) { p.s += dt * 0.6; if (p.s > 5.9) p.s = 0; } },
    ket: `Kuning = bertegangan, abu-abu = padam. Gangguan temporer hilang selama interval mati, sehingga penutupan ulang memulihkan semua pelanggan. Pada gangguan permanen, sectionalizer menghitung dua kali buka lalu membuka saat arus sudah nol. Pada gangguan cabang 2.000 A, fuse 100 A lebur dalam 75 ms, lebih cepat daripada kurva cepat recloser (${koma(CEPAT, 3)} s). Alat diperbesar terhadap tiangnya.`,
  });
}

/* Persamaan (3): memilih link fuse cut-out untuk trafo. Satu FCO, skala 1 cm = 4 satuan; tabung dipotong agar link terlihat. */
function fco(host, opsi) {
  const S = 4, LINK = [{ A: 50, i2t: 1e4 }, { A: 100, i2t: 3e5 }], In = (p) => p.S / (SQ3 * 20), rasio = (p) => LINK[p.k].A / In(p), cocok = (p) => rasio(p) >= 2 && rasio(p) <= 3.05, tl = (p) => LINK[p.k].i2t / p.I ** 2, sk = (g) => { g.scale(S, S, S); return g; };
  const kunci = (t) => (t < 1 ? `${ribuan(Math.round(t * 1000))} ms` : `${koma(t, 1)} s`), kel = kelompok('link', [{ k: 0 }, { k: 1 }], (p, i) => p.k === i), LT = 30;
  const tetap = rakit([['polimer', sirip(0, 9, -6, 2.6, 6.4, 46, 8)], ['galv', balok(0, 12.5, 15, 7, 7, 4, 1)], ['galv', dus(-3, 14, 15.6, 3, 27, 18.4)], ['galv', dus(-1.6, -3, 35.6, 1.6, 9, 37.4)], ['tembaga', dus(-2.4, -4, 33.4, 2.4, 3, 35.6)], ['galv', dus(-1.6, -3.6, -5.4, 1.6, 9, -3.6)], ['tembaga', dus(-4, -3, -4.4, -2.4, 3, 1.8)], ['tembaga', dus(2.4, -3, -4.4, 4, 3, 1.8)], ['tembaga', tabung(0, 6, 37.4, 0.7, 5, 12)], ['tembaga', dus(-0.8, 4, -9, 0.8, 8, -5.4)]].map(([k, g]) => [k, sk(g)]));
  const belah = (r0, r1, z0, z1, phi) => { const g = revolusi([[r0, z0], [r1, z0], [r1, z1], [r0, z1], [r0, z0]], phi, 48); g.rotateZ(-Math.PI / 2 + (PUTAR - phi) / 2); return g; };
  const selubung = mesh(sk(belah(1.15, 1.9, 2, LT, PUTAR * 0.72)), BAHAN.serat()), sekat = mesh(sk(gabung([[-1], [1]].map(([s]) => { const a = -Math.PI / 2 + s * PUTAR * 0.14; const g = dus(1.15, -0.01, 2, 1.9, 0.01, LT); g.rotateZ(a); return g; }))), BAHAN.serat());
  const tutup = rakit([['tembaga', sk(tabung(0, 0, LT, 2.5, 3.2, 32))], ['tembaga', sk(tabung(0, 0, -0.4, 2.5, 2.6, 32))], ['tembaga', sk((() => { const g = keX(tabung(0, 0, -2.4, 1.1, 4.8, 20)); g.translate(0, 0, 0); return g; })())], ['galv', sk(pipa([[0, -2.2, LT + 1.6], ...Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PUTAR - Math.PI / 2; return [0, -5 + 2.4 * Math.cos(a + Math.PI / 2 + Math.PI / 2), LT + 1.6 + 2.4 * Math.sin(a + Math.PI / 2 + Math.PI / 2)]; })], 0.45, 10))]]);
  const link = mesh(null, BAHAN.nyala()), pilin = mesh(null, BAHAN.tembaga()), putus = (p) => p.b > 0.02;
  return peraga(host, opsi, {
    aria: 'Peraga 3D fuse cut-out 20 kV dengan tabung lebur terpotong dan link fuse di dalamnya', p: { S: 630, I: 2000, k: opsi.k ?? 0, b: 0 }, lantai: -90, simbolDiam: true,
    geseran: [{ n: 'S', label: 'Daya Trafo S', min: 100, max: 1600, langkah: 10, teks: (v) => `${ribuan(Math.round(v))} kVA` }, { n: 'I', label: 'Arus I<sub>f</sub>', min: 400, max: 8000, langkah: 100, teks: (v) => `${ribuan(Math.round(v))} A` }, { n: 'b', min: 0, max: 1, langkah: 0.01, tampil: () => false }, { n: 'k', min: 0, max: 1, langkah: 1, tampil: () => false }],
    benda: [{ id: 'iso', nama: 'Isolator dan Penjepit', info: 'penjepit atas dan engsel bawah terhubung ke penghantar', mesh: tetap },
      { id: 'tabung', nama: 'Tabung Lebur', info: 'dipotong agar link terlihat; busur menguraikan dinding tabung menjadi gas yang memadamkannya', mesh: [selubung, sekat, ...tutup], pose: (p, pos, q) => { pos.set(0, 0, 0); q.setFromAxisAngle(new T.Vector3(1, 0, 0), Math.max(0, p.b - 0.2) / 0.8 * 2.5); } },
      { id: 'link', nama: 'Elemen Lebur', info: (p) => `link ${LINK[p.k].A} A, I²t lebur ±${LINK[p.k].A === 50 ? '10⁴' : '3×10⁵'} A²s`, mesh: [link, pilin], pose: (p, pos, q) => { pos.set(0, 0, 0); q.setFromAxisAngle(new T.Vector3(1, 0, 0), Math.max(0, p.b - 0.2) / 0.8 * 2.5); } }],
    susun(p) { const r = p.k ? 0.42 : 0.3, x = putus(p); ganti(link, [p.k, x], () => sk(x ? gabung([pipa([[0, 0, 21], [0.1, 0, 19.6]], r, 12), pipa([[0, 0, 13], [-0.1, 0, 14.2]], r, 12)]) : pipa([[0, 0, 13], [0, 0, 21]], r, 14))); ganti(pilin, p.k, () => sk(gabung([pipa([[0, 0, 21], [0, 0, LT]], r * 1.7, 14), pipa([[0, 0, 1], [0, 0, 13]], r * 1.5, 14), tabung(0, 0, 20.6, r * 2.1, 1.4, 16), tabung(0, 0, 12, r * 2.1, 1.4, 16)]))); },
    arah: { iso: [0.75, -1, 0.22] }, batas: () => ({ min: [-60, -100 - tepi(host, 20), -84], max: [60, 90, 172 + tepi(host, 120)] }), batasTetap: true, garis() {},
    label: (p) => [{ t: `Link ${LINK[p.k].A} A${putus(p) ? ' Putus' : ''}`, k: 'u', p: p.b > 0.6 ? [0, -46, -46] : [0, -4, 17 * S], dx: -74 }, { t: 'Penjepit Atas', p: [9, 0, 35 * S], dx: 84 }, { t: 'Isolator', p: [10, 40, 24 * S], dx: 66 }, { t: 'Engsel', p: [0, -10, 0], dx: -56 }],
    nilai: (p) => { const inr = (10 * In(p)) ** 2 * 0.1, ok = cocok(p); return ringkas(host, [['I<sub>n</sub> trafo', `${koma(In(p), 1)} A`], ['2–3 × I<sub>n</sub>', `${koma(2 * In(p), 0)}–${koma(3 * In(p), 0)} A`], ['Link / I<sub>n</sub>', `${koma(rasio(p), 1)} ${ok ? '✓' : '✗'}`, ok ? '' : 'awas'], ['I²t inrush', `${ribuan(Math.round(inr))} A²s ${inr < LINK[p.k].i2t ? '✓' : '✗'}`, inr < LINK[p.k].i2t ? '' : 'awas'], ['t<sub>lebur</sub> = I²t/I<sub>f</sub>²', kunci(tl(p))]], [0, 3]); },
    atas: tombol('Ukuran link fuse', 'link', ['Link 50 A', 'Link 100 A']) + tombol('Keadaan FCO', 'keadaan', ['Tertutup', 'Lebur dan Jatuh']),
    perbarui(p, $) { kel.perbarui(p, $); [...($('[data-keadaan]')?.children || [])].forEach((b, i) => b.setAttribute('aria-pressed', String(i === (p.b > 0.02 ? 1 : 0)))); },
    siap(a) { kel.siap(a); a.$('[data-keadaan]')?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) a.menuju({ b: Number(b.dataset.i) }, 900); }); },
    ket: 'Trafo 630 kVA mempunyai I<sub>n</sub> 18,2 A, sehingga link 50 A berada dalam 2–3 × I<sub>n</sub> dan tahan arus inrush, sama dengan contoh Persamaan (3). Naikkan daya trafo sampai link 100 A yang cocok. Link yang lebur melepas tegangan tarik di ujung bawah: tabung berayun jatuh, membuka celah, dan mudah dilihat dari bawah tiang.',
  });
}

/* Bagian 03: ruang hampa pada PMT dan recloser 20 kV, dipotong. Skala 1 cm = 10 satuan. */
function hampa(host, opsi) {
  const S = 10, CELAH = 1, sk = (g) => { g.scale(S, S, S); return g; }, PHI = PUTAR * 0.62, belah = (q, ruas = 56) => { const g = revolusi([...q, q[0]], PHI, ruas); g.rotateZ(-Math.PI / 2 + (PUTAR - PHI) / 2); return g; };
  const sisiP = (q) => [-1, 1].map((s) => { const a = -Math.PI / 2 + s * (PUTAR - PHI) / 2, [r0, z0] = q[0], [r1, z1] = q[1], g = dus(r0, -0.004, z0, r1, 0.004, z1); g.rotateZ(a); return g; });
  const cincin = (r0, r1, z0, z1) => gabung([belah([[r0, z0], [r1, z0], [r1, z1], [r0, z1]]), ...sisiP([[r0, z0], [r1, z1]])]);
  const keramik = mesh(sk(gabung([cincin(4.3, 4.9, -7, -0.6), cincin(4.3, 4.9, 0.6, 7)])), BAHAN.putih()), logamT = mesh(sk(gabung([cincin(4.1, 5.1, -0.6, 0.6), cincin(1, 5, 7, 7.5), cincin(1.5, 5, -7.5, -7), cincin(3.3, 3.55, -3, 3.4), cincin(3.55, 4.15, -0.2, 0.2)])), BAHAN.galv());
  const kontak = (z, arah) => [tabung(0, 0, arah > 0 ? z : z - 0.9, 2.3, 0.9, 48), tabung(0, 0, arah > 0 ? z + 0.9 : z - 8.4, 0.95, 7.5, 32)];
  const atas = mesh(sk(gabung(kontak(0, 1))), BAHAN.tembaga()), bawah = mesh(sk(gabung(kontak(0, -1))), BAHAN.tembaga({ color: 0xc47a48 })), bellow = mesh(null, alum()), busur = mesh(null, api({ transparent: true, opacity: 0.82 }));
  const celah = (p) => Math.min(CELAH, Math.max(0, p.t - 6) / 10 * CELAH), TP = 20, arus = (t) => Math.sin(t / 10 * Math.PI), ada = (p) => p.t > 6 && p.t < TP;
  return peraga(host, opsi, {
    aria: 'Peraga 3D ruang hampa pemutus tenaga 20 kV yang dipotong, dengan kontak tetap, kontak bergerak, bellow, dan perisai busur', p: { t: opsi.t ?? 14 }, lantai: -112, simbolDiam: true,
    geseran: [{ n: 't', label: 'Waktu sejak Perintah Buka t', min: 0, max: 30, langkah: 0.5, teks: (v) => `${koma(v, v % 1 ? 1 : 0)} ms` }],
    benda: [{ id: 'kapsul', nama: 'Tabung Keramik', info: 'mengisolasi kedua terminal; di dalamnya hampa udara', mesh: [keramik] }, { id: 'perisai', nama: 'Perisai Busur dan Tutup', info: 'menangkap uap logam supaya keramik tetap bersih', mesh: [logamT] }, { id: 'atas', nama: 'Kontak Tetap', info: 'tersambung ke terminal sisi rel', mesh: [atas] },
      { id: 'bawah', nama: 'Kontak Bergerak', info: (p) => `celah ${koma(celah(p) * 10, celah(p) * 10 % 1 ? 1 : 0)} mm dari 10 mm`, mesh: [bawah], pose: (p, pos) => pos.set(0, 0, -celah(p) * S) }, { id: 'bellow', nama: 'Bellow Logam', info: 'mengikuti gerak kontak tanpa membocorkan hampa', mesh: [bellow] }, { id: 'busur', nama: 'Busur Uap Logam', info: 'padam saat arus melewati nol', mesh: [busur], tampil: (p) => ada(p) && celah(p) > 0.02 }],
    susun(p) {
      const c = celah(p), k = Math.round(c * 50); ganti(bellow, k, () => { const z0 = -7, z1 = -3.4 - c, n = 7, d = (z1 - z0) / n, q = []; for (let i = 0; i <= n; i++) { q.push([1.25, z0 + d * i]); if (i < n) q.push([1.95, z0 + d * (i + 0.5)]); } const b = [...q].reverse().map(([r, z]) => [r - 0.1, z]); return sk(gabung([revolusi([...q, ...b, q[0]], PUTAR, 40), tabung(0, 0, z1 - 0.15, 1.35, 0.3, 32)])); });
      const w = Math.max(0.15, Math.abs(arus(p.t))); ganti(busur, [k, Math.round(w * 20)], () => sk(gabung([[0, 0], [1.2, 0.5], [-1.1, 0.7], [0.4, -1.2], [-0.7, -1], [1.3, -0.7]].map(([x, y]) => tabung(x, y, -Math.max(0.03, c), 0.12 + 0.3 * w, Math.max(0.03, c), 14)))));
    },
    arah: { iso: [0.12, -1, 0.3] }, batas: () => ({ min: [-62 - tepi(host, 26), -50, -104], max: [62 + tepi(host, 26), 50, 90 + tepi(host, 84)] }), batasTetap: true, garis() {},
    ukuran: (p) => (celah(p) > 0.25 ? [[[23, -4, -celah(p) * S], [23, -4, 0], [48, 0, 0], `${koma(celah(p) * 10, celah(p) * 10 % 1 > 0.04 ? 1 : 0)} mm`]] : []),
    label: () => [{ t: 'Kontak Tetap', p: [-9, -9, 40], dx: -92 }, { t: 'Kontak Bergerak', k: 'u', p: [-9, -9, -28], dx: -104 }, { t: 'Bellow', p: [18, -8, -56], dx: 74 }, { t: 'Perisai Busur', p: [34, 0, 24], dx: 78 }, { t: 'Keramik', p: [-46, 0, 60], dx: -44 }],
    nilai: (p) => [['Kontak', p.t <= 6 ? 'Tertutup' : celah(p) < CELAH ? 'Membuka' : 'Terbuka'], ['Arus', ada(p) || p.t <= 6 ? `${koma(Math.abs(arus(p.t)) * 100, 0)} % puncak` : '0'], ['Busur', p.t <= 6 ? 'Belum Ada' : ada(p) ? 'Menyala' : 'Padam ✓', ada(p) ? 'awas' : '']],
    jalan: { nama: 'Buka Kontak', detik(p, dt) { p.t += dt * 7; if (p.t > 30) p.t = 0; } },
    ket: 'Saat kontak berpisah, arus gangguan masih mengalir lewat busur uap logam. Arus 50 Hz melewati nol tiap 10 ms: pada nol pertama (10 ms) celahnya baru 4 mm sehingga busur menyala lagi, sedangkan pada nol berikutnya (20 ms) celah 10 mm sudah menahan tegangan dan busur padam. Celah dan kecepatan kontak memakai nilai khas pemutus hampa 20 kV; ruang seperti ini dipakai pada PMT dan recloser.',
  });
}

export const pasang = pilihan({ penyulang, fco, hampa });
