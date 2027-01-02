/** Peraga 3D Getaran Mekanik Modul 12: indikator statistik sinyal dan zona ISO 10816 (Persamaan 2–5 dan 7). */
import { T, koma, ribuan, angka, sin, cos, sqrt, PI, exp, abs, max, min, mesh, gabung, geser, silinder, balok, cat, bajaHitam, layarTegak, jejak, rigPutar, getar, pilihan } from './getaran-alat.js';

const FR = 30, FD = 107.5, ZONA = [0.71, 1.8, 4.5], NAMA = ['A', 'B', 'C', 'D'], LAMA = 0.2, N = 4000;      // Kelas I (motor kecil); 1.800 rpm; denyut cacat cincin luar 6205
function indikator(host, opsi) {
  const rig = rigPutar(), layar = layarTegak(-205, 66, 276, 330, 150), warna = [0x9aa0a6, 0xf2f2f2, 0xffc400, 0xe0452f], menara = mesh(gabung([geser(silinder(22, 0, 8), 172, 104, 0), geser(silinder(5, 8, 170), 172, 104, 0)]), cat());
  const lampu = warna.map((c, i) => mesh(geser(silinder(17, 0, 24, 3), 172, 104, 178 + i * 26), new T.MeshStandardMaterial({ color: c, roughness: 0.4, emissive: c, emissiveIntensity: 0 }))), tutup = mesh(geser(silinder(17, 0, 7, 2), 172, 104, 282), bajaHitam());
  /* x(t): dua harmonik putaran ditambah denyut meluruh pada frekuensi cacat (resonansi 900 Hz pada peraga ini). */
  const x = (p, t) => { const q = ((t * FD) % 1 + 1) % 1 / FD; return p.a * (sin(2 * PI * FR * t) + sin(4 * PI * FR * t) / 3) + p.d * exp(-q * 700) * sin(2 * PI * 900 * q); };
  let kunci = '', H = {}; const stat = (p) => { const k = `${p.a}|${p.d}`; if (k === kunci) return H; kunci = k; const v = [...Array(N)].map((_, i) => x(p, i / N * 0.4)), m = v.reduce((a, b) => a + b, 0) / N, e2 = v.reduce((a, b) => a + (b - m) ** 2, 0) / N, e4 = v.reduce((a, b) => a + (b - m) ** 4, 0) / N, rms = sqrt(v.reduce((a, b) => a + b * b, 0) / N), pk = max(...v.map(abs)); return H = { rms, pk, cf: pk / rms, ku: e4 / e2 / e2 }; };
  const zona = (p) => { const r = stat(p).rms; return ZONA.filter((b) => r > b).length; }, sk = (p) => min(16, 62 / stat(p).pk);
  return getar(host, opsi, {
    aria: 'Peraga 3D rig putar dengan accelerometer, layar sinyal, dan lampu zona getaran', p: { t: 0.05, a: 1, d: 4 }, lambat: 60, lantai: 0, tombol: 'Putar', ruang: 0.42,
    geseran: [{ n: 'a', label: 'Getaran Putaran', min: 0.5, max: 8, langkah: 0.1, teks: (v) => `${angka(v, 1)} mm/s` }, { n: 'd', label: 'Denyut Cacat', min: 0, max: 15, langkah: 0.5, teks: (v) => `${angka(v, 1)} mm/s` }],
    benda: [...rig.benda((p) => ({ z: 0.22 * x(p, p.t), n: 2 * PI * FR * p.t })), { id: 'layar', nama: 'Layar Sinyal', info: `${angka(LAMA, 1)} s terakhir; garis putus putih ±RMS, garis putus terluar ±puncak`, mesh: [layar] }, { id: 'menara', nama: 'Menara Lampu', mesh: [menara, tutup] }, ...lampu.map((m, i) => ({ id: `z${i}`, nama: `Zona ${NAMA[i]}`, info: ['mesin baru', 'layak beroperasi terus', 'jadwalkan tindakan', 'berbahaya, hentikan'][i], mesh: [m] }))],
    susun(p) { const z = zona(p); lampu.forEach((m, i) => { m.material.emissiveIntensity = i === z ? 0.55 : 0; m.material.color.setHex(i === z ? warna[i] : 0x3a3d41); }); },
    arah: { iso: [0.16, -1, 0.32] }, batas: () => ({ min: [-222, -80, 0], max: [222, 126, 360] }),
    garis(p, G) { const h = stat(p), s = sk(p), z = 276, a = -199, b = 119, y = 63; jejak(G, { asal: [a, y, z], u: [1, 0, 0], v: [0, 0, 1], L: b - a, lama: LAMA, n: 900, f: (q) => x(p, p.t - q) * s }); for (const i of [-1, 1]) { G.putus([a, y, z + i * h.rms * s], [b, y, z + i * h.rms * s], 'p'); G.putus([a, y, z + i * h.pk * s], [b, y, z + i * h.pk * s], 'a'); } },
    label: (p) => [{ t: 'Peak', p: [119, 63, 276 + stat(p).pk * sk(p)], dx: 26, dy: 4 }, { t: 'RMS', p: [119, 63, 276 + stat(p).rms * sk(p)], dx: 24, dy: 4 }, { t: `Zona ${NAMA[zona(p)]}`, k: 'u', p: [172, 104, 190 + zona(p) * 26], dx: 46, dy: 4 }],
    nilai: (p) => { const h = stat(p); return [['RMS', `${koma(h.rms, 2)} mm/s`], ['Peak', `${koma(h.pk, 2)} mm/s`], ['CF = Peak/RMS', koma(h.cf, 2)], ['Kurtosis', koma(h.ku, 2)], ['Zona Kelas I', NAMA[zona(p)]]]; },
    ket: 'Naikkan Denyut Cacat: crest factor dan kurtosis melonjak lebih dulu, sedangkan RMS baru naik sedikit. Naikkan Getaran Putaran: RMS dan zona naik, kurtosis turun. Batas zona Kelas I (motor di bawah 15 kW): 0,71, 1,8, dan 4,5 mm/s.',
  });
}

export const pasang = pilihan({ indikator });
