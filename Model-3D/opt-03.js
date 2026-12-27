/**
 * Peraga 3D Optimalisasi dan Automasi Modul 3 (akuisisi data): akselerometer IEPE dibelah, penguat, dan ADC ±10 V.
 * V_amp = G·V_sensor + V_offset (offset 0), LSB = V_range/2^N, SNR = 6,02N + 1,76 dB, kepekaan sensor 100 mV/g.
 */
import { T, PUTAR, koma, ribuan, logam, kuning, perunggu, karet, mesh, ganti, silinder, revolusi, peraga, pilihan } from './benda.js';
import { angka, ringkas, tombol, kelompok, baja, bajaGelap, bajaKilap, cat, nyala, gabung, pindah, balok, tegak, keY, kabel, layar, bahanLayar, pita, putarY } from './opt-alat.js';

const VR = 10, BIT = [4, 8, 12, 24], S = 0.1;                                          // ADC ±10 V, sensor 0,1 V/g
const hitung = (p) => { const N = BIT[p.b], vs = S * p.a, va = p.G * vs, lsb = 2 * VR / 2 ** N; return { N, vs, va, lsb, isi: va / VR, potong: va > VR, mg: lsb / (p.G * S) * 1000, snr: 6.02 * N + 1.76 }; };
const langkahG = (g) => { if (g >= 0.001) return `${angka(g, g >= 0.1 ? 2 : 4)} g`; const e = Math.floor(Math.log10(g)); return `${angka(g / 10 ** e, 1)}·10<sup>−${-e}</sup> g`; };
/** Keluaran ADC: dipotong pada ±10 V lalu dibulatkan ke tangga LSB. */
const adc = (v, lsb) => Math.max(-VR, Math.min(VR - lsb, Math.round(v / lsb) * lsb));

function rantai(host, opsi) {
  const LX = 226, LZ = 22, LA = 144, LB = 92, L = layar(LX, LZ, LA, LB, -10, -56), masuk = mesh(null, nyala(0x9a9ca0, 0.65), false), keluar = mesh(null, nyala(0xffc400, 0.95), false), potong = mesh(null, nyala(0xff4a3c, 1), false);
  const batas = mesh(gabung([VR, -VR].flatMap((v) => Array.from({ length: 22 }, (_, i) => { const a = LX - LA / 2 + (i + 0.2) * LA / 22, z = LZ + v * 3.6; return pita([[a, z], [a + LA / 22 * 0.6, z]], 0.8, -10.6); }))), nyala(0xe8e8e8, 0.8), false);
  const X = (u) => LX - LA / 2 + 3 + u * (LA - 6), Z = (v) => LZ + Math.max(-12.6, Math.min(12.6, v)) * 3.6, goyang = (p, a) => a.set(0, 0, 2.4 * Math.sin(PUTAR * p.t));
  const belah = (profil) => { const g = revolusi(profil, Math.PI, 96); return g; };     // separuh belakang (y > 0): bagian depan dibuang
  const kel = kelompok('bit', BIT.map((_, b) => ({ b })), (p, i) => p.b === i), B = 0;
  const kabelAtas = mesh(null, karet()), inti = {
    tapak: gabung([belah([[0, B], [24, B], [25, B + 1], [25, B + 9], [24, B + 10], [6, B + 10], [6, B + 52], [0, B + 52]])]),
    selubung: belah([[21.4, B + 10.3], [23.4, B + 10.3], [23.4, B + 70], [21, B + 74], [7.4, B + 74], [7.4, B + 71.6], [20.2, B + 71.6], [21.4, B + 69]]),
    kristal: revolusi([[7, B + 12.2], [15, B + 12.2], [15, B + 21.8], [7, B + 21.8]], PUTAR, 72), pelat: gabung([revolusi([[6.4, B + 10.2], [16.5, B + 10.2], [16.5, B + 12], [6.4, B + 12]], PUTAR, 72), revolusi([[6.4, B + 22], [16.5, B + 22], [16.5, B + 23.6], [6.4, B + 23.6]], PUTAR, 72)]),
    massa: revolusi([[6.6, B + 23.8], [18, B + 23.8], [18.6, B + 24.4], [18.6, B + 42], [18, B + 42.6], [6.6, B + 42.6]], PUTAR, 80), baut: pindah(lubangEnam(17, 7, 6.2), 0, 0, B + 42.8),
  };
  return peraga(host, opsi, {
    aria: 'Peraga 3D akselerometer IEPE yang dibelah di atas meja getar, tersambung ke penguat dan layar hasil pembacaan ADC', p: { a: 50, G: 1, b: 0, t: 0.1 }, lantai: -56, simbolDiam: true,
    geseran: [{ n: 'a', label: 'Percepatan Puncak', min: 1, max: 100, langkah: 1, teks: (v) => `${v} g` }, { n: 'G', label: 'Penguatan G', min: 1, max: 20, langkah: 1, teks: (v) => `${v}×` }, { n: 'b', min: 0, max: 3, langkah: 1, tampil: () => false }, { n: 't', min: 0, max: 1, langkah: 0.001, tampil: () => false }],
    benda: [
      { id: 'meja', nama: 'Meja Getar', info: 'mewakili permukaan mesin yang bergetar', mesh: [mesh(gabung([revolusi([[13, -56], [44, -56], [45, -55], [45, -28], [44, -27], [13, -27]], PUTAR, 88)]), cat())] },
      { id: 'landasan', nama: 'Permukaan Mesin', info: 'sensor dibaut dengan stud agar getaran cepat diteruskan utuh', mesh: [mesh(gabung([pindah(silinder(34, -16, 15.8, 0.8), 0, 0, 0), silinder(12, -50, 34, 0.5)]), baja())], pose: goyang },
      { id: 'tapak', nama: 'Alas dan Tiang Sensor', mesh: [mesh(inti.tapak, bajaKilap({ side: 2 }))], pose: goyang }, { id: 'selubung', nama: 'Selubung', info: 'separuh depan dibuang agar isinya terlihat', mesh: [mesh(inti.selubung, baja({ side: 2 }))], pose: goyang },
      { id: 'kristal', nama: 'Kristal Piezo', info: 'gaya F = m·a menekannya sehingga timbul muatan listrik', mesh: [mesh(inti.kristal, kuning())], pose: goyang }, { id: 'pelat', nama: 'Elektrode', mesh: [mesh(inti.pelat, perunggu())], pose: goyang },
      { id: 'massa', nama: 'Massa Seismik', info: 'menekan kristal sebanding dengan percepatan', mesh: [mesh(inti.massa, logam(0x77797e, { roughness: 0.3 }))], pose: goyang }, { id: 'mur', nama: 'Mur Prabeban', mesh: [mesh(inti.baut, bajaGelap())], pose: goyang },
      { id: 'elektronik', nama: 'Penguat Dalam (IEPE)', info: 'mengubah muatan menjadi tegangan 100 mV/g', mesh: [mesh(pindah(silinder(14, 0, 2, 0.2), 0, 0, B + 58), cat(0x1f4d36)), mesh(gabung([balok(-5, -2, B + 60, 7, 6, 2.4, 0.4, 0.2), balok(5, 3, B + 60, 5, 5, 3, 0.4, 0.2), balok(6, -6, B + 60, 4, 3, 2, 0.3, 0.2)]), karet())], pose: goyang },
      { id: 'konektor', nama: 'Konektor', mesh: [mesh(gabung([silinder(7.2, B + 66, 14, 0.5), silinder(5, B + 80, 8, 0.5)]), perunggu())], pose: goyang },
      { id: 'kabel', nama: 'Kabel Berpelindung', mesh: [kabelAtas, mesh(kabel([[126, 14, -30], [136, 18, -28], [150, 18, -12], [166, 4, 0]], 1.8), karet())] },
      { id: 'penguat', nama: 'Penguat Sinyal', info: (p) => `V<sub>amp</sub> = ${p.G} × V<sub>sensor</sub>`, mesh: [mesh(balok(101, 14, -56, 50, 44, 44, 4, 1), cat(0x55585d)), mesh(gabung([pindah(keY(silinder(9, 0, 7, 0.6)), 92, -15.2, -34)]), bajaGelap())] },
      { id: 'penunjuk', nama: 'Kenop Penguatan', info: (p) => `G = ${p.G}×`, mesh: [mesh(balok(0, 4.6, -1, 1.8, 6, 1, 0.3, 0.1).rotateX(Math.PI / 2), kuning())], pose: (p, a, q) => { a.set(92, -15.4, -34); putarY(q, (-140 + 280 * (p.G - 1) / 19) * Math.PI / 180); } },
      { id: 'layar', nama: 'ADC dan Layar', info: (p) => `±10 V, ${BIT[p.b]} bit`, mesh: [mesh(L.badan, cat(0x2e3034)), mesh(L.kaca, bahanLayar()), masuk, keluar, potong, batas] }],
    susun(p) {
      const h = hitung(p), k = [p.a, p.G, p.b], v = (u) => h.va * Math.sin(PUTAR * 2 * u), n = 420;
      ganti(masuk, k, () => pita(Array.from({ length: n + 1 }, (_, i) => [X(i / n), Z(v(i / n))]), 0.6, -10.5));
      const y = Array.from({ length: n + 1 }, (_, i) => adc(v(i / n), h.lsb)); ganti(keluar, k, () => pita(y.map((q, i) => [X(i / n), Z(q)]), 1.1, -10.7));
      ganti(potong, k, () => { const g = []; if (h.potong) for (let i = 0; i < n; i++) if (Math.abs(v(i / n)) > VR && Math.abs(v((i + 1) / n)) > VR) g.push(pita([[X(i / n), Z(y[i])], [X((i + 1) / n), Z(y[i + 1])]], 1.8, -10.9)); return g.length ? gabung(g) : new T.BufferGeometry(); });
      const dz = 2.4 * Math.sin(PUTAR * p.t); ganti(kabelAtas, Math.round(dz * 20), () => kabel([[0, 0, B + 87 + dz], [0, 2, B + 96 + dz], [18, 14, B + 104 + dz / 2], [52, 24, 66], [84, 20, 16], [100, 14, -4], [101, 14, -12.6]], 1.8));
    },
    arah: { iso: [0.16, -1, 0.26] }, batas: () => ({ min: [-54, -20, -56], max: [LX + LA / 2 + 8, 34, 128] }), batasTetap: true,
    garis(p, G) { const s = Math.sin(PUTAR * p.t), z = B + 33 + 2.4 * s; if (Math.abs(s) > 0.12) G.panah([-30, -4, z], [-30, -4, z + s * 24], [1, 0, 0], 'u', 5); },
    label: (p) => { const h = hitung(p); return [{ t: 'F = m·a', k: 'u', p: [-30, -4, B + 64], dy: -10 }, { t: 'Kristal Piezo', k: 'u', p: [16, 0, B + 17], dx: 54 }, { t: 'Massa', p: [19, 0, B + 34], dx: 34 }, { t: h.potong ? 'Terpotong di ±10 V' : `V<sub>amp</sub> = ${angka(h.va, 2)} V`, k: 'u', p: [LX, -10, LZ + LB / 2 + 6], dy: -14 }, { t: `G = ${p.G}×`, p: [101, -8, -12], dy: -12 }]; },
    jalan: { nama: 'Getarkan', detik(p, dt) { p.t = (p.t + dt * 0.8) % 1; } },
    nilai: (p) => { const h = hitung(p); return ringkas(host, [['V<sub>sensor</sub>', `${angka(h.vs, 2)} V`], ['V<sub>amp</sub> = G·V<sub>sensor</sub>', `${angka(h.va, 2)} V`], ['Rentang Terpakai', h.potong ? '&gt; 100%' : `${angka(h.isi * 100, 0)}%`, h.potong || h.isi > 0.5 ? 'awas' : ''], ['Langkah Terkecil', langkahG(h.mg / 1000)], ['SNR = 6,02N + 1,76', `${koma(h.snr, 1)} dB`]], [0, 4]); },
    atas: tombol('Resolusi ADC', 'bit', BIT.map((n) => `${n} Bit`)), ...kel,
    ket: (p) => { const h = hitung(p); return `${h.potong ? 'Sinyal melewati ±10 V sehingga puncaknya terpotong (merah): kecilkan G.' : h.isi > 0.5 ? 'Ruang cadangan kurang dari 50%: lonjakan mudah terpotong.' : h.isi < 0.05 ? 'Hanya sebagian kecil rentang ADC terpakai: naikkan G agar resolusinya tidak terbuang.' : 'Rentang terpakai dengan ruang cadangan paling sedikit 50%.'} Abu-abu = sinyal masuk ADC, kuning = hasil pembacaan ${ribuan(2 ** h.N)} tingkat. Sensor 100 mV/g; gerak meja diperbesar.`; },
  });
}
/** Mur segi enam berlubang r. */
function lubangEnam(s, h, r) { const p = Array.from({ length: 6 }, (_, i) => [s / Math.sqrt(3) * Math.cos(i * Math.PI / 3), s / Math.sqrt(3) * Math.sin(i * Math.PI / 3)]); const f = tegak(poligonLubang(p, r), h, 0, 0.3); f.rotateX(-Math.PI / 2); f.translate(0, 0, h / 2); return f; }
const poligonLubang = (p, r) => { const s = new T.Shape(); p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); const l = new T.Path(); l.absarc(0, 0, r, 0, PUTAR, true); s.holes.push(l); return s; };

export const pasang = pilihan({ rantai });
