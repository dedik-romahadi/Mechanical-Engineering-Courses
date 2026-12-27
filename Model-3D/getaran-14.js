/** Peraga 3D Getaran Mekanik Modul 14: rig diagnosis takseimbang, ketidaklurusan, dan longgar (Persamaan 6) serta pemasangan accelerometer (Persamaan 2). */
import { ribuan, angka, sin, PI, max, min, baja, bajaPutar, bajaHitam, kuning, cat, karet, mesh, gabung, balok, geser, silinder, putaran, porosX, sensor, layarTegak, jejak, spektrum, rigPutar, tombolPilih, dmf, getar, peraga, pilihan } from './getaran-alat.js';

/* Amplitudo relatif tiap orde sama dengan Animasi "Tipe Gangguan" di halaman: [orde, amplitudo]. */
const POLA = [[[1, 1], [2, 0.12]], [[1, 0.32], [2, 1], [3, 0.14]], [[0.5, 0.5], [1, 0.85], [1.5, 0.6], [2, 0.7], [2.5, 0.45], [3, 0.5]]];
function rig(host, opsi) {
  const R = rigPutar(), pil = tombolPilih('j', ['Takseimbang', 'Ketidaklurusan', 'Longgar'], 'Gangguan'), beban = mesh(geser(porosX(4.6, 50, 20), 0, 0, 31), kuning()), papanT = layarTegak(-205, 66, 262, 205, 110), papanF = layarTegak(12, 66, 262, 205, 110), fr = (p) => p.n / 60;
  const x = (p, t) => p.g * POLA[p.j].reduce((s, [k, a]) => s + a * sin(2 * PI * k * fr(p) * t), 0), E = (p) => (p.j === 1 ? 3.4 * p.g : 0);
  const ganjal = mesh(gabung([-1, 1].map((i) => geser(balok(62, 18, 1, 2, 0), -145, i * 30, 0))), kuning()), q2 = (p) => max(0, 1.1 * x(p, p.t) + 0.6 * p.g);
  return getar(host, opsi, {
    aria: 'Peraga 3D rig motor, kopling, dan poros dengan pilihan gangguan serta spektrumnya', p: { t: 0.006, n: 1800, j: 0, g: 0.6 }, lambat: 40, lantai: 0, tombol: 'Putar', ruang: 0.22, atas: pil.html, siap: (a) => pil.pasang(a), perbarui: pil.tandai,
    geseran: [{ n: 'n', label: 'Putaran', min: 600, max: 3600, langkah: 60, teks: (v) => `${ribuan(v)} rpm` }, { n: 'g', label: 'Tingkat Gangguan', min: 0.1, max: 1, langkah: 0.05, teks: (v) => `${Math.round(v * 100)}%` }, { n: 'j', min: 0, max: 2, langkah: 1 }],
    benda: [...R.benda((p) => { const q = x(p, p.t); return p.j === 2 ? { z: q2(p), a: -q2(p) / 190, n: 2 * PI * fr(p) * p.t, lepas: true } : { z: 1.5 * q, n: 2 * PI * fr(p) * p.t, e: E(p) }; }, { dasar: 'pada gangguan longgar, sisi kanan terangkat dari kakinya', motor: (p) => (p.j === 1 ? 'sumbunya lebih tinggi daripada sumbu poros' : 'sesumbu dengan poros') }),
      { id: 'beban', nama: 'Massa Takseimbang', info: 'gaya sentrifugalnya berputar bersama poros', mesh: [beban], tampil: (p) => p.j === 0, pose: (p, pos, q) => { pos.set(0, 0, R.ZP + 1.5 * x(p, p.t)); q.setFromAxisAngle({ x: 1, y: 0, z: 0 }, -2 * PI * fr(p) * p.t); } }, { id: 'ganjal', nama: 'Ganjal', info: 'mengangkat motor dari garis sumbu poros', mesh: [ganjal], tampil: (p) => p.j === 1, pose: (p, pos) => { pos.set(0, 0, R.ZP - 50 + 1.5 * x(p, p.t)); ganjal.scale.z = max(0.01, E(p)); } }, { id: 'papanT', nama: 'Layar Sinyal', info: 'enam putaran terakhir', mesh: [papanT] }, { id: 'papanF', nama: 'Layar Spektrum', info: 'sumbu datar dalam kelipatan putaran', mesh: [papanF] }],
    arah: { iso: [0.16, -1, 0.3] }, batas: () => ({ min: [-222, -80, 0], max: [222, 80, 330] }),
    garis(p, G) {
      jejak(G, { asal: [-199, 63, 262], u: [1, 0, 0], v: [0, 0, 1], L: 192, lama: 6 / fr(p), n: 300, warna: 'p', f: (s) => 14 * x(p, p.t - s) }); spektrum(G, [18, 63, 224], 193, POLA[p.j].map(([k, a]) => [k * 54, 66 * a * p.g]));
      if (p.j === 1) { const e = R.ZP + 1.5 * x(p, p.t); G.putus([-215, -58, e + E(p)], [-60, -58, e + E(p)], 'u'); G.putus([-80, -58, e], [190, -58, e], 'p'); }
    },
    label: (p) => POLA[p.j].filter(([k]) => k % 1 === 0).map(([k, a]) => ({ t: `${k}×`, k: 'u', p: [18 + k * 54, 63, 224 + 66 * a * p.g], dy: -9 })),
    nilai: (p) => { const A = POLA[p.j], d = A.reduce((a, b) => (b[1] > a[1] ? b : a)); return [['fr = rpm/60', `${angka(fr(p), 1)} Hz`], ['Puncak Terbesar', `${angka(d[0], 1)}× = ${angka(d[0] * fr(p), 1)} Hz`]]; },
    ket: 'Takseimbang memberi satu puncak besar di 1×. Ketidaklurusan kopling (garis putus kuning dan putih tidak segaris) memberi puncak terbesar di 2×. Alas yang longgar membentur kakinya sehingga muncul banyak kelipatan, termasuk 0,5×. Pola garis tetap walau putaran berubah. Gerak diperbesar dan 40 kali lebih lambat.',
  });
}

/* Batas pakai menurut halaman. Tanggapan sensor pada dudukannya dimodelkan sebagai sistem satu derajat kebebasan, ζ = 0,05; batas pakai = galat 10% (r = 0,3015). */
const CARA = [['Dipegang', 1], ['Magnet', 2], ['Lem', 5], ['Baut Tanam', 10]];
function pemasangan(host, opsi) {
  const X = [-150, -50, 50, 150], ZA = 74, Z = 0.05, LB = 392, balokU = mesh(geser(balok(430, 90, ZA, 5, 2), 0, 0, 0), baja()), pil = tombolPilih('c', CARA.map((c) => c[0]), 'Cara Pemasangan'), layar = layarTegak(-205, 60, 250, 410, 150);
  const alat = [[gabung([putaran([[0, 0], [4, 9], [4, 34], [0, 34]]), silinder(8, 26, 8, 1)]), 34, bajaPutar()], [silinder(17, 0, 15, 1.5), 15, bajaHitam()], [silinder(10.4, 0, 1.6, 0.3), 1.6, cat(0xd9d2b8)], [silinder(4, 0, 2.4, 0.2), 2.4, bajaPutar()]], dudukan = alat.map(([g, , b], i) => mesh(geser(g, X[i], 0, ZA), b));
  const S = X.map((q, i) => { const t = alat[i][1], s = sensor({ kabel: [[0, 0, 44], [6, 14, 58], [14, 34, 44], [17, 50, 0], [17, 50, -(t + ZA)]] }), z = ZA + t; return [mesh(geser(s.badan, q, 0, z), kuning()), mesh(geser(s.konektor, q, 0, z), bajaHitam()), mesh(geser(s.kabel, q, 0, z), karet())]; }), redup = S.map(([b]) => [b.material, bajaPutar()]);
  const batas = (p) => CARA[p.c][1], M = (p, f) => dmf(f * 0.3015 / batas(p), Z), xf = (f) => -196 + LB * Math.log10(f / 0.1) / Math.log10(300);
  return peraga(host, opsi, {
    aria: 'Peraga 3D empat cara memasang accelerometer dan tanggapan frekuensinya', p: { c: 1, f: 4 }, lantai: 0, batasTetap: true, atas: pil.html, siap: (a) => pil.pasang(a), perbarui: pil.tandai,
    geseran: [{ n: 'f', label: 'Frekuensi Getaran', min: 0.5, max: 12, langkah: 0.1, teks: (v) => `${angka(v, 1)} kHz` }, { n: 'c', min: 0, max: 3, langkah: 1 }],
    benda: [{ id: 'balok', nama: 'Rumah Mesin', info: 'permukaan yang diukur', mesh: [balokU] }, ...dudukan.map((m, i) => ({ id: `d${i}`, nama: ['Batang Penduga', 'Dudukan Magnet', 'Lapisan Lem', 'Baut Tanam'][i], mesh: [m] })), ...S.map((m, i) => ({ id: `s${i}`, nama: 'Accelerometer', info: `${CARA[i][0]}: sampai ${CARA[i][1]} kHz`, mesh: m })), { id: 'layar', nama: 'Layar Tanggapan', info: 'nilai terbaca dibagi nilai sebenarnya terhadap frekuensi', mesh: [layar] }],
    susun(p) { S.forEach(([b], i) => { b.material = redup[i][i === p.c ? 0 : 1]; }); },
    arah: { iso: [0.16, -1, 0.34] }, batas: () => ({ min: [-222, -50, 0], max: [222, 64, 440] }),
    garis(p, G) { let a = null; const y = 57, z0 = 188; for (let i = 0; i <= 300; i++) { const f = 0.1 * 300 ** (i / 300), b = [xf(f), y, z0 + min(122, 26 * M(p, f))]; if (a) G.ruas(a, b, 'u'); a = b; } G.ruas([-196, y, z0], [196, y, z0], 'a'); G.putus([-196, y, z0 + 26], [196, y, z0 + 26], 'a'); G.putus([xf(batas(p)), y, z0], [xf(batas(p)), y, 310], 'u'); G.putus([xf(p.f), y, z0], [xf(p.f), y, 310], 'p'); },
    label: (p) => [{ t: `Batas ${batas(p)} kHz`, p: [xf(batas(p)), 57, 318], dy: 10 }, ...CARA.map(([t], i) => ({ t, k: i === p.c ? 'u' : undefined, p: [X[i], -45, 40] })).sort((a, b) => (b.k ? 1 : 0) - (a.k ? 1 : 0))],
    nilai: (p) => [['Batas Pakai', `${batas(p)} kHz`], ['Terbaca/Sebenarnya', angka(M(p, p.f), 2)], ['Hasil Ukur', p.f <= batas(p) ? 'Dapat Dipakai' : 'Menyimpang']],
    ket: 'Garis kuning: nilai terbaca dibagi nilai sebenarnya. Dudukan yang kurang kaku beresonansi pada frekuensi lebih rendah sehingga batas pakainya (garis putus kuning) lebih rendah. Untuk getaran 8 kHz, hanya baut tanam yang memadai. Bentuk kurvanya model sederhana dengan galat 10% di batas pakai.',
  });
}

export const pasang = pilihan({ rig, pemasangan });
