/**
 * Peraga 3D Optimalisasi dan Automasi Modul 12 (alarm bertingkat, mesin keadaan, debounce): lampu susun di panel pemantau pompa.
 * Aturan dari tabel transisi modul: > 1,4 (5 sampel) → Warning, > 2,8 (3) → Alert, > 4,5 (2) → Critical, < 1,2 selama 10 sampel → Normal.
 */
import { koma, karet, mesh, ganti, silinder, peraga, pilihan } from './benda.js';
import { tepi, ringkas, tombol, kelompok, baja, bajaGelap, cat, nyala, gabung, pindah, kabel, layar, bahanLayar, pita, bintik } from './opt-alat.js';
import { BATAS, WARNA, SENSOR, LANTAI, bendaPompa, pitaZona } from './opt-pompa.js';

/** Urutan RMS (mm/s): lonjakan satu sampel 4,2, kenaikan perlahan seperti contoh modul, melewati 4,5, lalu pulih sesudah perbaikan. */
const DATA = [0.9, 0.9, 1, 0.9, 4.2, 1, 0.9, 0.9, 1.5, 1.8, 2.1, 2.5, 2.9, 3, 3.1, 3.4, 4, 4.7, 5, 5.2, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8];
const TINGKAT = [['Normal', 'Tanpa Aksi'], ['Warning', 'Catat dan Kirim Surel'], ['Alert', 'SMS ke Supervisor'], ['Critical', 'Mesin Dihentikan']], T_OFF = 1.2, ATURAN = [{ n: [5, 3, 2], pulih: 10 }, { n: [1, 1, 1], pulih: 1 }];
/** Menjalankan mesin keadaan dari sampel pertama sampai ke-k. */
function jalankan(k, a) {
  const { n, pulih } = ATURAN[a], hitung = [0, 0, 0]; let s = 0, rendah = 0, pindahan = 0;
  for (let i = 0; i <= k; i++) {
    const v = DATA[i], lama = s; BATAS.forEach((b, j) => { hitung[j] = v > b ? hitung[j] + 1 : 0; }); rendah = v < T_OFF ? rendah + 1 : 0;
    for (let j = 2; j >= s; j--) if (hitung[j] >= n[j]) { s = j + 1; break; }
    if (s && rendah >= pulih) s = 0; if (s !== lama) pindahan++;
  }
  return { s, hitung, rendah, pindahan, v: DATA[k] };
}

function alarm(host) {
  const LX = 222, LZ = 22, LA = 150, LB = 92, ATAS = 6, L = layar(LX, LZ, LA, LB, -10, LANTAI), n = DATA.length, X = (i) => LX - LA / 2 + 5 + i / (n - 1) * (LA - 10), Z = (v) => LZ - LB / 2 + v / ATAS * LB, k = (p) => Math.min(n - 1, Math.floor(p.k + 1e-6));
  const jejak = mesh(null, nyala(0xf5f5f5, 0.85), false), titik = mesh(null, nyala(0xffffff, 1), false), LY = -3.5, LX2 = LX + 14, z0 = LZ + LB / 2 + 6, bentukLampu = (i) => pindah(silinder(9, 0, 13, 1), LX2, LY, z0 + 16 + 14.4 * i);
  const redup = [0x123d20, 0x463a06, 0x4a2809, 0x47120e], mati = redup.map((w, i) => ({ id: `mati${i}`, nama: `Lampu ${TINGKAT[i][0]}`, info: 'padam', mesh: [mesh(bentukLampu(i), cat(w, { roughness: 0.25, clearcoat: 0.8 }))], tampil: (p) => jalankan(k(p), p.a).s !== i })), hidup = WARNA.map((w, i) => ({ id: `lampu${i}`, nama: `Lampu ${TINGKAT[i][0]}`, info: TINGKAT[i][1].toLowerCase(), mesh: [mesh(bentukLampu(i), nyala(w, 1.15))], tampil: (p) => jalankan(k(p), p.a).s === i }));
  const kel = kelompok('aturan', [{ a: 0 }, { a: 1 }], (p, i) => p.a === i);
  return peraga(host, {}, {
    aria: 'Peraga 3D pompa dengan akselerometer, layar pemantau, dan lampu susun empat tingkat: hijau, kuning, oranye, dan merah', p: { k: 14, a: 0, th: 0 }, lantai: LANTAI, simbolDiam: true,
    geseran: [{ n: 'k', label: 'Sampel Ke-', min: 0, max: n - 1, langkah: 1, teks: (v) => `${Math.floor(v + 1e-6) + 1} dari ${n}` }, { n: 'a', min: 0, max: 1, langkah: 1, tampil: () => false }, { n: 'th', min: 0, max: 360, langkah: 1, putar: true, tampil: () => false }],
    benda: [...bendaPompa(), { id: 'kabel', nama: 'Kabel Sensor', mesh: [mesh(kabel([[SENSOR[0], 0, SENSOR[2] + 33.6], [SENSOR[0] + 2, 0, SENSOR[2] + 42], [54, -12, 84], [104, -20, 74], [140, -4, 34], [158, 2.4, 10]], 1.5), karet())] },
      { id: 'layar', nama: 'Panel Pemantau', info: 'RMS tiap sampel terhadap ketiga ambang', mesh: [mesh(L.badan, cat(0x2e3034)), mesh(L.kaca, bahanLayar()), jejak, titik, ...pitaZona(LX - LA / 2, LX + LA / 2, Z, ATAS, -10.45)] },
      { id: 'tiang', nama: 'Tiang Lampu Susun', mesh: [mesh(gabung([pindah(silinder(8, 0, 2.4, 0.4), LX2, LY, z0), pindah(silinder(3.2, 2.4, 11, 0.3), LX2, LY, z0), pindah(silinder(9.4, 13.4, 2.5, 0.4), LX2, LY, z0), pindah(silinder(9.4, 0, 3, 0.8), LX2, LY, z0 + 16 + 57.6)]), baja())] }, { id: 'sekat', nama: 'Cincin Lampu', mesh: [mesh(gabung([1, 2, 3].map((i) => pindah(silinder(9.3, 0, 1.3, 0.2), LX2, LY, z0 + 16 + 14.4 * i - 1.35))), bajaGelap())] }, ...mati, ...hidup],
    susun(p) {
      const q = k(p), t = DATA.slice(0, q + 1).map((v, i) => [X(i), Z(v)]); ganti(titik, q, () => bintik(t, 1.7, -10.9)); if (t.length < 2) t.push([t[0][0] + 0.01, t[0][1]]); ganti(jejak, q, () => pita(t, 0.9, -10.7));
    },
    arah: { iso: [0.1, -1, 0.3] }, batas: () => ({ min: [-164, -50, LANTAI], max: [LX + LA / 2 + 8, 44, 172 + tepi(host, 60)] }), batasTetap: true,
    garis() {},
    label: (p) => { const h = jalankan(k(p), p.a); return [{ t: TINGKAT[h.s][0], k: 'u', p: [LX2, LY, z0 + 16 + 14.4 * h.s + 6.5], dx: -52 }, { t: `${koma(h.v, 1)} mm/s`, p: [X(k(p)), -10, Z(h.v)], dx: k(p) < 22 ? 42 : 0, dy: k(p) < 22 ? 4 : -18 }]; },
    jalan: { nama: 'Jalankan', detik(p, dt) { if (jalankan(k(p), p.a).s < 3) p.th += dt * 300; p.k += dt * 1.6; if (p.k >= n - 0.02) p.k = 0; } },
    nilai: (p) => {
      const h = jalankan(k(p), p.a), { n: N, pulih } = ATURAN[p.a], turun = h.s > 0 && h.v < T_OFF, j = Math.min(2, h.s);
      return ringkas(host, [['RMS', `${koma(h.v, 1)} mm/s`, h.v > BATAS[1] ? 'awas' : ''], ['Status', TINGKAT[h.s][0], h.s > 1 ? 'awas' : ''], ['Tindakan', TINGKAT[h.s][1]], turun ? [`Di Bawah ${koma(T_OFF, 1)}`, `${h.rendah} dari ${pulih} sampel`] : h.s === 3 ? ['Di Atas 4,5', `${h.hitung[2]} sampel`] : [`Di Atas ${koma(BATAS[j], 1)}`, `${h.hitung[j]} dari ${N[j]} sampel`], ['Perpindahan Status', `${h.pindahan} kali`]], [2]);
    },
    atas: tombol('Aturan', 'aturan', ['Debounce 5/3/2 Sampel', 'Tanpa Debounce']), ...kel,
    ket: (p) => (p.a ? 'Tanpa debounce, lonjakan tunggal 4,2 mm/s pada sampel ke-5 langsung menyalakan Alert, lalu padam lagi: alarm palsu.' : 'Lonjakan tunggal 4,2 mm/s pada sampel ke-5 diabaikan karena belum lima sampel berturut-turut di atas 1,4. Status kembali Normal sesudah 10 sampel di bawah 1,2 mm/s.') + ' Urutan data adalah contoh yang mengikuti cerita pompa pada modul; eskalasi karena waktu tidak disertakan.',
  });
}
export const pasang = pilihan({ alarm });
