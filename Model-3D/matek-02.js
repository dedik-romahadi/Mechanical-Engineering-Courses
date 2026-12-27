/**
 * Peraga 3D Matematika Teknik Modul 2: bola tembaga yang mendingin (Contoh 2.6), T(t) = 20 + 80·e^(−kt).
 */
import { T, PUTAR, koma, silinder, bajaHitam, mesh, logam, kuning, bola, peraga, pilihan, rapi, grafik, gabung, geser, balok, pipa, lengkung, nirkarat, cat } from './sistem-alat.js';

const R = 46, ZC = 118, TA = 20, T0 = 100, TM = 60;

const DINGIN = new T.Color(0xb87333), PANAS = new T.Color(0xff3c12);

function pendinginan(host, opsi) {
  const suhu = (p, t = p.t) => TA + (T0 - TA) * Math.exp(-p.k * t), u = (p) => (suhu(p) - TA) / (T0 - TA);
  const isi = mesh(geser(bola(R), 0, 0, 0), logam(0xb87333, { roughness: 0.3 })); const rR = R * Math.cos(0.72), zR = ZC - R * Math.sin(0.72) - 4;
  const lingkar = Array.from({ length: 49 }, (_, i) => [(rR + 2.4) * Math.cos(i / 48 * PUTAR), (rR + 2.4) * Math.sin(i / 48 * PUTAR), zR]);
  const dudukan = mesh(gabung([pipa(lingkar, 3.4, 12), ...[0, 1, 2].map((i) => { const a = i / 3 * PUTAR + 0.5; return pipa([[(rR + 5) * Math.cos(a), (rR + 5) * Math.sin(a), zR], [(rR + 26) * Math.cos(a), (rR + 26) * Math.sin(a), 11]], 3, 12); })]), nirkarat());
  const pelat = mesh(balok(-100, -72, 0, 260, 144, 10, 8), logam(0x74777c, { mm: true })), keramik = mesh(geser(silinder(72, 0, 3, 0.8), 0, 0, 10), cat(0xd9d6cd));
  const termo = mesh(gabung([pipa([[0, 0, ZC + R - 14], [0, 0, ZC + R + 48]], 2.4, 14), geser(silinder(6, 0, 20, 1), 0, 0, ZC + R + 44)]), nirkarat()), kabel = mesh(pipa(lengkung([[0, 0, ZC + R + 64], [8, 0, ZC + R + 80], [50, 4, ZC + R + 78], [92, 14, ZC + 40], [112, 18, 60]]), 2, 10), bajaHitam({ color: 0x1b1c1e }));
  const alat = mesh(gabung([balok(88, -14, 10, 60, 40, 52, 5, 1.2)]), cat(0x2d3034)), layar = mesh(balok(94, -15.2, 30, 48, 1.6, 24, 0, 0), cat(0x0b1410)), tombol = mesh(gabung([102, 118, 134].map((x) => { const g = silinder(3.4, 0, 3); g.rotateX(Math.PI / 2); return geser(g, x, -14, 20); })), kuning());
  const gr = grafik('Grafik suhu bola terhadap waktu', (p) => ({ x: [0, TM], y: [0, 105], sumbu: 't (menit)', kiri: '0', kanan: '60', kurva: [{ f: (t) => suhu(p, t), w: 'u', nama: 'T(t)' }], datar: [{ y: TA, w: 'p', nama: 'suhu ruang 20 °C' }], kini: p.t, titik: [[p.t, suhu(p), 'u']] }));
  return peraga(host, opsi, {
    aria: 'Peraga 3D bola tembaga panas di atas dudukan dengan termokopel dan penunjuk suhu', p: { k: 0.1, t: 10 }, lantai: 0,
    geseran: [{ n: 'k', label: 'Konstanta k', min: 0.05, max: 0.2, langkah: 0.01, teks: (v) => `${rapi(v, 2)} per menit` }, { n: 't', label: 'Waktu t', min: 0, max: TM, langkah: 0.5, teks: (v) => `${rapi(v)} menit` }],
    benda: [{ id: 'bola', nama: 'Bola Tembaga', info: (p) => `T = ${koma(suhu(p), 2)} °C`, mesh: [isi], pose: (p, pos) => pos.set(0, 0, ZC) }, { id: 'dudukan', nama: 'Dudukan Kawat', info: 'bidang sentuhnya kecil', mesh: [dudukan] },
      { id: 'pelat', nama: 'Meja', info: '', mesh: [pelat, keramik] }, { id: 'termo', nama: 'Termokopel', info: 'mengukur suhu bola', mesh: [termo, kabel] }, { id: 'alat', nama: 'Penunjuk Suhu', info: (p) => `${koma(suhu(p), 1)} °C`, mesh: [alat, layar, tombol] }],
    susun(p) { const bahan = isi.material; bahan.color.copy(DINGIN).lerp(PANAS, u(p)); bahan.emissive.copy(bahan.color); bahan.emissiveIntensity = 0.02 + 0.4 * u(p); bahan.userData.tetap = true; },
    arah: { iso: [0.3, -1, 0.34] }, batas: () => ({ min: [-104, -74, 0], max: [162, 74, 256] }), batasTetap: true,
    garis(p, G) { const L = 44 * u(p); if (L < 3) return; for (let i = 0; i < 8; i++) { const a = -0.35 + i * 0.785, c = Math.cos(a), s = Math.sin(a); if (Math.abs(c) < 0.2 && s > 0) continue; if (i === 6) continue; G.panah([(R + 7) * c, 0, ZC + (R + 7) * s], [(R + 7 + L) * c, 0, ZC + (R + 7 + L) * s], [0, 1, 0], 'p', Math.min(6, L * 0.4)); } },
    label: (p) => [{ t: `T = ${koma(suhu(p), 1)} °C`, k: 'u', p: [0, -R, ZC], tetap: true }, { t: 'Termokopel', p: [0, 0, ZC + R + 40], dx: -54 }, { t: 'Ruang 20 °C', p: [-92, 0, 178], dy: -10 }, { t: 'Penunjuk Suhu', p: [118, -14, 62], dy: -12, dx: 10 }],
    nilai: (p) => [['T(t)', `${koma(suhu(p), 2)} °C`], ['T − 20', `${koma(suhu(p) - TA, 2)} °C`], ['dT/dt', `${koma(-p.k * (suhu(p) - TA), 2)} °C/menit`]],
    jalan: { nama: 'Dinginkan Bola', detik(p, dt) { p.t += dt * 6; if (p.t >= TM) p.t = 0; } }, bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Data Contoh 2.6: T(0) = 100 °C, suhu ruang 20 °C, dan k = 0,1 per menit. Panah putih menunjukkan laju pelepasan panas, sebanding dengan selisih suhu T − 20. Makin kecil selisihnya, makin pelan bola mendingin. Warna bola hanya menandai suhunya; tembaga pada suhu ini tidak berpijar.',
  });
}
export const pasang = pilihan({ pendinginan });
