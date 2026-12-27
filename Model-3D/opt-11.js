/**
 * Peraga 3D Optimalisasi dan Automasi Modul 11 (sensor, ISO 10816, histeresis): pompa sentrifugal 50 kW dari contoh konkret Bagian 02.
 * Riwayat RMS: 0,9 (awal), 2,1 (bulan 6), 3,4 (bulan 8), 5,2 mm/s (bulan 9); di antaranya ditarik garis lurus.
 */
import { koma, karet, mesh, ganti, peraga, pilihan } from './benda.js';
import { angka, tepi, ringkas, tombol, kelompok, cat, nyala, kabel, layar, bahanLayar, pita, bintik } from './opt-alat.js';
import { BATAS, WARNA, zona, SENSOR, LANTAI, bendaPompa, pitaZona } from './opt-pompa.js';

const RIWAYAT = [[0, 0.9], [6, 2.1], [8, 3.4], [9, 5.2]], ZONA = [['A', 'Baik', 'Operasi Normal'], ['B', 'Dapat Diterima', 'Rencanakan Inspeksi'], ['C', 'Tidak Memuaskan', 'Perbaiki dalam 2 Minggu'], ['D', 'Bahaya', 'Hentikan Mesin']];
const rms = (b) => { for (let i = 1; i < RIWAYAT.length; i++) { const [x0, y0] = RIWAYAT[i - 1], [x1, y1] = RIWAYAT[i]; if (b <= x1) return y0 + (y1 - y0) * (b - x0) / (x1 - x0); } return 5.2; };

function pompa(host) {
  const LX = 222, LZ = 26, LA = 150, LB = 100, ATAS = 6, L = layar(LX, LZ, LA, LB, -10, LANTAI), X = (b) => LX - LA / 2 + 5 + b / 9 * (LA - 12), Z = (v) => LZ - LB / 2 + v / ATAS * LB;
  const jejak = mesh(null, nyala(0xf5f5f5, 0.9), false), titik = WARNA.map((w) => mesh(null, nyala(w, 1), false)), kel = kelompok('bulan', RIWAYAT.map(([b]) => ({ b })), (p, i) => p.b === RIWAYAT[i][0]);
  return peraga(host, {}, {
    aria: 'Peraga 3D pompa sentrifugal 50 kW dengan akselerometer kuning di rumah bearing dan layar tren getaran berpita zona ISO 10816', p: { b: 6, th: 0 }, lantai: LANTAI, simbolDiam: true,
    geseran: [{ n: 'b', label: 'Bulan Operasi', min: 0, max: 9, langkah: 0.25, teks: (v) => `${angka(v, 2)}` }, { n: 'th', min: 0, max: 360, langkah: 1, putar: true, tampil: () => false }],
    benda: [...bendaPompa(), { id: 'kabel', nama: 'Kabel Sensor', mesh: [mesh(kabel([[SENSOR[0], 0, SENSOR[2] + 33.6], [SENSOR[0] + 2, 0, SENSOR[2] + 42], [54, -12, 84], [104, -20, 74], [140, -4, 34], [158, 2.4, 10]], 1.5), karet())] },
      { id: 'layar', nama: 'Layar Tren', info: 'RMS kecepatan getaran, pita 10 Hz–1 kHz', mesh: [mesh(L.badan, cat(0x2e3034)), mesh(L.kaca, bahanLayar()), jejak, ...titik, ...pitaZona(LX - LA / 2, LX + LA / 2, Z, ATAS, -10.45)] }],
    susun(p) {
      const v = rms(p.b), t = [...RIWAYAT.filter(([b]) => b < p.b), [p.b, v]].map(([b, y]) => [X(b), Z(y)]); if (t.length < 2) t.push([t[0][0] + 0.01, t[0][1]]);
      ganti(jejak, p.b, () => pita(t, 1.3, -10.7)); titik.forEach((m, i) => { m.visible = zona(v) === i; }); ganti(titik[zona(v)], p.b, () => bintik([[X(p.b), Z(v)]], 3.4, -10.9));
    },
    arah: { iso: [0.1, -1, 0.3] }, batas: () => ({ min: [-164, -50, LANTAI], max: [LX + LA / 2 + (host.clientWidth < 520 ? 8 : 24), 44, 118 + tepi(host, 70)] }), batasTetap: true,
    garis(p, G) { const k = 4 + 3.4 * rms(p.b), x = SENSOR[0] - 20, z = SENSOR[2] + 12; G.panah([x, 0, z], [x, 0, z + k], [1, 0, 0], 'u', 4); G.panah([x, 0, z], [x, 0, z - k], [1, 0, 0], 'u', 4); },
    label: (p) => { const v = rms(p.b), z = zona(v); return [{ t: `Zona ${ZONA[z][0]}: ${ZONA[z][1]}`, k: 'u', p: [LX, -10, LZ + LB / 2 + 6], dy: -14 }, { t: 'Akselerometer', k: 'u', p: [SENSOR[0], 0, SENSOR[2] + 42], dy: -14, dx: -30 }, ...(host.clientWidth < 520 ? [] : ['A', 'B', 'C', 'D']).map((t, i) => ({ t, p: [LX + LA / 2 + 6, -10, Z((i ? BATAS[i - 1] : 0) / 2 + (i < 3 ? BATAS[i] : ATAS) / 2)], dx: 10 }))]; },
    jalan: { nama: 'Jalankan', detik(p, dt) { p.th += dt * 240; p.b += dt * 0.6; if (p.b > 9) p.b = 0; } },
    nilai: (p) => { const v = rms(p.b), z = zona(v), a = z > 1 ? 'awas' : ''; return ringkas(host, [['RMS', `${koma(v, 1)} mm/s`, a], ['Zona', ZONA[z][0], a], ['Batas Zona', z < 3 ? `≤ ${koma(BATAS[z], 1)} mm/s` : '&gt; 4,5 mm/s'], ['Tindakan', ZONA[z][2], a]], [2]); },
    atas: tombol('Pengukuran pada contoh', 'bulan', ['Awal', 'Bulan 6', 'Bulan 8', 'Bulan 9']), ...kel,
    ket: 'Riwayat pada contoh pompa 50 kW berpondasi kaku: 0,9; 2,1; 3,4; lalu 5,2 mm/s. Nilai di antara keempat pengukuran hanya ditarik garis lurus. Warna pita mengikuti zona ISO 10816-3 pada tabel; panjang panah getaran sebanding dengan RMS dan diperbesar.',
  });
}
export const pasang = pilihan({ pompa });
