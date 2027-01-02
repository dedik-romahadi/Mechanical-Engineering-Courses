/**
 * Peraga 3D Optimalisasi dan Automasi Modul 1 (sampling dan Nyquist): piringan berputar yang posisinya dibaca sensor pada laju f_s.
 * Rumus mengikuti Persamaan (4) dan kartu Aliasing: f_N = f_s/2 dan f_alias = |f − k·f_s| dengan k bulat terdekat.
 */
import { PUTAR, ribuan, kuning, karet, mesh, ganti, silinder, cakram, poligon, peraga, pilihan } from './benda.js';
import { angka, ringkas, tombol, kelompok, baja, bajaGelap, cat, nyala, gabung, pindah, tegak, keY, balok, segiEnam, kabel, layar, bahanLayar, pita, bintik, putarY } from './opt-alat.js';

const JENDELA = 20;                                                                  // lebar layar (ms)
const alias = (p) => Math.abs(p.f - Math.round(p.f / p.fs) * p.fs), CONTOH = [['Contoh 600 Hz pada 1 kHz', 600, 1000], ['Aturan 5×', 600, 3000]];

function sampling(host, opsi) {
  const LX = 158, LZ = 12, LA = 144, LB = 84, L = layar(LX, LZ, LA, LB, -8, -60), asli = mesh(null, nyala(0x8a8c90, 0.6), false), palsu = mesh(null, nyala(0xffc400, 0.95), false), titik = mesh(null, nyala(0xffffff, 1), false), kursor = mesh(pita([[0, LZ - LB / 2 + 2], [0, LZ + LB / 2 - 2]], 0.6, -8.9), nyala(0xff4a3c, 1), false);
  const X = (t) => LX - LA / 2 + 3 + t / JENDELA * (LA - 6), Z = (v) => LZ + v * 32, sudut = (p, t) => PUTAR * p.f * t / 1000, terakhir = (p) => Math.floor(p.t * p.fs / 1000 + 1e-6) * 1000 / p.fs;
  const lubang = Array.from({ length: 8 }, (_, i) => [27 * Math.cos((i + 0.5) * PUTAR / 8), 27 * Math.sin((i + 0.5) * PUTAR / 8), 4.2]), kel = kelompok('contoh', CONTOH.map(([, f, fs]) => ({ f, fs })), (p, i) => p.f === CONTOH[i][1] && p.fs === CONTOH[i][2]);
  return peraga(host, opsi, {
    aria: 'Peraga 3D piringan dengan tanda kuning yang berputar di depan sensor, tersambung ke layar yang menampilkan sinyal asli, titik sampel, dan sinyal yang terbaca', p: { f: 600, fs: 1000, t: 3.4 }, lantai: -60, simbolDiam: true,
    geseran: [{ n: 'f', label: 'Frekuensi Sinyal f', min: 100, max: 1000, langkah: 50, teks: (v) => `${ribuan(v)} Hz` }, { n: 'fs', label: 'Laju Sampling f<sub>s</sub>', min: 200, max: 4000, langkah: 100, teks: (v) => `${ribuan(v)} Hz` }, { n: 't', label: 'Waktu', min: 0, max: JENDELA, langkah: 0.1, teks: (v) => `${angka(v, 1)} ms` }],
    benda: [
      { id: 'motor', nama: 'Motor Penggerak', mesh: [mesh(gabung([pindah(keY(silinder(24, 6, 46, 1.2)), 0, 0, 0), ...Array.from({ length: 7 }, (_, i) => pindah(keY(silinder(26.5, 12 + i * 5, 2, 0.4)), 0, 0, 0)), balok(0, 30, -56, 34, 34, 32, 3)]), cat())] }, { id: 'alas', nama: 'Pelat Dasar', mesh: [mesh(balok(0, 16, -60, 96, 82, 4, 4), bajaGelap())] },
      { id: 'piring', nama: 'Piringan', info: 'satu putaran mewakili satu periode sinyal', mesh: [mesh(gabung([tegak(cakram(42, lubang), 6, 0, 0.8), keY(silinder(9, -6, 3.2, 0.4))]), baja({ roughness: 0.3 })), mesh(pindah(keY(segiEnam(9, 3)), 0, -8.8, 0), bajaGelap()), mesh(tegak(poligon([[-3, 11], [3, 11], [5, 40], [-5, 40]]), 1.2, -3.55, 0.2), kuning())], pose: (p, a, q) => putarY(q, sudut(p, p.t)) },
      { id: 'sensor', nama: 'Sensor', info: (p) => `membaca posisi tanda ${ribuan(p.fs)} kali per detik`, mesh: [mesh(gabung([pindah(silinder(5, 0, 24, 0.5), 0, 0, 45), pindah(segiEnam(14, 4), 0, 0, 52), pindah(segiEnam(14, 4), 0, 0, 61)]), baja()), mesh(gabung([tegak(poligon([[-11, 56.2], [40, 56.2], [40, 60.8], [-11, 60.8]], []), 18, 3, 0.4), balok(35, 8, -56, 10, 8, 112.4, 1)]), bajaGelap())] },
      { id: 'kabel', nama: 'Kabel Data', mesh: [mesh(kabel([[0, 0, 68.6], [1, 0, 75], [14, 6, 81], [46, 20, 74], [84, 28, 46], [112, 20, 22], [128, 4.4, 14]], 1.4), karet())] },
      { id: 'layar', nama: 'Layar', info: 'abu-abu = sinyal asli, putih = sampel, kuning = sinyal yang terbaca', mesh: [mesh(L.badan, cat(0x2e3034)), mesh(L.kaca, bahanLayar()), asli, palsu, titik] }, { id: 'kursor', nama: 'Waktu Kini', mesh: [kursor], pose: (p, a) => a.set(X(p.t), 0, 0) }],
    susun(p) {
      const gel = (f, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * JENDELA; return [X(t), Z(Math.cos(PUTAR * f * t / 1000))]; });
      ganti(asli, p.f, () => pita(gel(p.f, 560), 0.55, -8.5)); ganti(palsu, [p.f, p.fs], () => pita(gel(alias(p), 420), 1.1, -8.6));
      ganti(titik, [p.f, p.fs], () => bintik(Array.from({ length: Math.floor(JENDELA * p.fs / 1000 + 1e-6) + 1 }, (_, i) => [X(i * 1000 / p.fs), Z(Math.cos(PUTAR * p.f * i / p.fs))]), p.fs > 2000 ? 1 : 1.6, -8.75));
    },
    arah: { iso: [0.14, -1, 0.2] }, batas: () => ({ min: [-52, -14, -60], max: [LX + LA / 2 + 8, 40, 116] }), batasTetap: true,
    garis(p, G) { const a = sudut(p, terakhir(p)), y = -10, u = [Math.sin(a), Math.cos(a)]; G.putus([0, y, 0], [48 * u[0], y, 48 * u[1]], 'p', 9); G.busur([0, y, 0], [1, 0, 0], [0, 0, 1], 15, 2.4, 0.7, 'u'); },
    label: (p) => { const a = sudut(p, terakhir(p)); return [{ t: `Terbaca ${angka(alias(p))} Hz`, k: 'u', p: [LX, -8, LZ + LB / 2 + 6], dy: -14 }, { t: 'Sampel Terakhir', p: [55 * Math.sin(a), -10, 55 * Math.cos(a)], dx: Math.cos(a) > 0.75 ? -64 : 0, dy: Math.cos(a) > 0.75 ? 6 : Math.cos(a) > 0 ? -12 : 12 }, { t: '20 ms', p: [LX + LA / 2 - 10, -8, LZ - LB / 2 - 6], dy: 12 }]; },
    jalan: { nama: 'Putar', detik(p, dt) { p.t += dt * 0.7; if (p.t > JENDELA) p.t -= JENDELA; } },
    nilai: (p) => { const cukup = p.fs > 2 * p.f; return ringkas(host, [['f<sub>N</sub> = f<sub>s</sub>/2', `${ribuan(p.fs / 2)} Hz`], ['Sampel per Putaran', angka(p.fs / p.f, 2)], ['Frekuensi Terbaca', `${ribuan(alias(p))} Hz`, cukup ? '' : 'awas'], ['f<sub>s</sub> &gt; 2f', cukup ? '✓ Cukup' : '✗ Aliasing', cukup ? '' : 'awas']], [1]); },
    atas: tombol('Contoh', 'contoh', CONTOH.map(([n]) => n)), ...kel,
    ket: 'Tanda kuning adalah posisi sebenarnya; garis putus putih adalah posisi saat sampel terakhir diambil. Bila f<sub>s</sub> tidak melebihi 2f, titik sampel yang sama juga dilalui gelombang kuning yang lebih lambat: itulah f<sub>alias</sub> = |f − k·f<sub>s</sub>|. Gerak sangat diperlambat.',
  });
}
export const pasang = pilihan({ sampling });
