/**
 * Peraga 3D Matematika Teknik Modul 4: tangki pencampuran bervolume tetap, y′ + (r/V)·y = r·c_in dengan y(0) = 0.
 */
import { T, PUTAR, koma, silinder, mesh, ganti, logam, kuning, putaran, peraga, pilihan, rapi, grafik, gabung, geser, keX, balok, tabung, pipa, lengkung, cat, cairan, bening, nirkarat } from './sistem-alat.js';

const V = 100, R = 60, Z0 = 24, ZA = 140, TM = 90;                // liter, jari-jari dalam, dasar, muka cairan, menit
const JERNIH = new T.Color(0x8dbdd6), PEKAT = new T.Color(0xe8900f);

function campur(host, opsi) {
  const y = (p, t = p.t) => p.c * V * (1 - Math.exp(-p.r * t / V)), c = (p) => y(p) / V, rona = (m, k) => m.material.color.copy(JERNIH).lerp(PEKAT, Math.min(1, k / 0.5) ** 0.8);
  const cM = cairan(0x3d8fc4, { opacity: 0.68 }), cA = cairan(0x3d8fc4, { opacity: 0.6 }), cI = cairan(0xd98a20, { opacity: 0.82 }), cO = cairan(0x3d8fc4, { opacity: 0.82 }); for (const m of [cM, cA, cI, cO]) m.userData.tetap = true;
  const badan = mesh(gabung([tabung(R - 0.6, R + 5, 172, 5, 72), putaran([[0, 10], [R + 8, 10], [R + 8, 17], [R - 0.2, 17], [R - 0.2, Z0 - 0.4], [0, Z0 - 0.4]], false, 72), ...[0, 1, 2, 3].map((k) => { const a = k * PUTAR / 4 + Math.PI / 4; return pipa([[(R + 5) * Math.cos(a), (R + 5) * Math.sin(a), 10], [(R + 5) * Math.cos(a), (R + 5) * Math.sin(a), 176]], 2, 12); }), ...[0, 1, 2, 3].map((k) => { const a = k * PUTAR / 4 + Math.PI / 4; return geser(silinder(6, 0, 11), (R - 8) * Math.cos(a), (R - 8) * Math.sin(a), 0); })]), nirkarat());
  const kaca = mesh(tabung(R, R + 2.4, 17, 156, 72), bening({ opacity: 0.13 })), isi = mesh(silinder(R - 0.8, Z0, ZA - Z0, 0), cM, false), muka = mesh(geser(tabung(0.01, R - 0.9, 0, 0.4, 60), 0, 0, ZA), cA, false);
  const jembatan = mesh(gabung([balok(-R - 8, -11, 177, 2 * R + 16, 22, 7, 2)]), logam(0x74777c)), motorA = mesh(gabung([geser(silinder(17, 0, 40, 1.2), 0, 0, 186), geser(silinder(20, 0, 5, 1), 0, 0, 184), geser(silinder(13, 0, 6, 1), 0, 0, 226)]), cat(0x35506a));
  const aduk = mesh(gabung([silinder(2.8, 44, 142, 0.4), geser(silinder(6, 0, 12, 0.8), 0, 0, 46), ...[0, 1, 2].map((k) => { const g = balok(4, -1.4, -7, 28, 2.8, 14, 0, 0.4); g.rotateX(0.7); g.translate(0, 0, 52); g.rotateZ(k * PUTAR / 3); return g; })]), kuning());
  const masuk = mesh(gabung([pipa(lengkung([[-112, 0, 210], [-90, 0, 210], [-60, 0, 210], [-46, 0, 206], [-40, 0, 196], [-40, 0, 184]], 6), 6.4, 20), geser(silinder(8.6, 0, 7), -40, 0, 180), geser(keX(silinder(10.5, 0, 5)), -112, 0, 210)]), nirkarat());
  const keluar = mesh(gabung([pipa(lengkung([[R + 1, 0, 38], [R + 26, 0, 38], [R + 40, 0, 38], [R + 48, 0, 32], [R + 50, 0, 22]], 6), 6.4, 20), geser(keX(silinder(10.5, 0, 4)), R + 1, 0, 38)]), nirkarat()), pI = mesh(null, cI, false), pO = mesh(null, cO, false);
  const gr = grafik('Grafik massa zat terlarut terhadap waktu', (p) => ({ x: [0, TM], y: [0, p.c * V * 1.15], sumbu: 't (menit)', kiri: '0', kanan: '90', kurva: [{ f: (t) => y(p, t), w: 'u', nama: 'y(t)' }], datar: [{ y: p.c * V, w: 'p', nama: 'keadaan tunak c<sub>in</sub>·V' }], kini: p.t, titik: [[p.t, y(p), 'u']] }));
  return peraga(host, opsi, {
    aria: 'Peraga 3D tangki pencampuran bening dengan pengaduk, pipa masuk larutan garam, dan pipa keluar', p: { r: 5, c: 0.3, t: 20, a: 0.4 }, lantai: 0,
    geseran: [{ n: 'r', label: 'Laju Alir r', min: 2, max: 10, langkah: 0.5, teks: (v) => `${rapi(v)} L/menit` }, { n: 'c', label: 'Konsentrasi Masuk c<sub>in</sub>', min: 0.1, max: 0.5, langkah: 0.05, teks: (v) => `${rapi(v, 2)} kg/L` }, { n: 't', label: 'Waktu t', min: 0, max: TM, langkah: 0.5, teks: (v) => `${rapi(v)} menit` }, { n: 'a', min: -1e9, max: 1e9, langkah: 1e-6 }],
    benda: [{ id: 'badan', nama: 'Tangki', info: 'volume cairan tetap 100 L', mesh: [badan, kaca] }, { id: 'isi', nama: 'Larutan', info: (p) => `y = ${koma(y(p), 2)} kg`, mesh: [isi, muka] }, { id: 'jembatan', nama: 'Motor Pengaduk', info: '', mesh: [jembatan, motorA] },
      { id: 'aduk', nama: 'Pengaduk', info: 'membuat konsentrasi seragam', mesh: [aduk], pose: (p, pos, q) => q.setFromAxisAngle(new T.Vector3(0, 0, 1), p.a) }, { id: 'masuk', nama: 'Aliran Masuk', info: (p) => `r·c<sub>in</sub> = ${rapi(p.r * p.c, 2)} kg/menit`, mesh: [masuk, pI] }, { id: 'keluar', nama: 'Aliran Keluar', info: (p) => `(r/V)·y = ${koma(p.r * c(p), 2)} kg/menit`, mesh: [keluar, pO] }],
    susun(p) { rona(isi, c(p)); rona(muka, c(p)); rona(pO, c(p)); rona(pI, p.c); const q = Math.round((2.4 + 0.28 * p.r) * 10) / 10; ganti(pI, q, () => geser(silinder(q, 0, 180 - ZA - 0.6, 0), -40, 0, ZA + 0.6)); ganti(pO, q, () => geser(silinder(q, 0, 21, 0), R + 50, 0, 1)); },
    arah: { iso: [0.24, -1, 0.3] }, batas: () => ({ min: [-138, -68, 0], max: [122, 68, 262] }), batasTetap: true,
    label: (p) => [{ t: 'Masuk r, c<sub>in</sub>', p: [-92, 0, 212], dy: 34, dx: -22 }, { t: `y = ${koma(y(p), 1)} kg`, k: 'u', p: [26, -R, 100], tetap: true }, { t: 'Keluar r', p: [R + 50, 0, 40], dy: -22, dx: 14 }, { t: 'Pengaduk', p: [18, 0, 210], dx: 50 }],
    nilai: (p) => [['Zat Terlarut y', `${koma(y(p), 2)} kg`], ['Konsentrasi y/V', `${koma(c(p), 3)} kg/L`], ['y′', `${koma(p.r * p.c - p.r * c(p), 2)} kg/menit`]],
    jalan: { nama: 'Alirkan Larutan', detik(p, dt) { p.a += dt * 3; p.t += dt * 8; if (p.t >= TM) p.t = 0; } }, bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Tangki 100 L mula-mula berisi air murni, y(0) = 0. Laju masuk dan keluar sama, jadi muka cairan tetap dan hanya kadarnya yang berubah. Selisih r·c<sub>in</sub> dan (r/V)·y adalah y′. Ketika keduanya sama besar, y berhenti naik. Besarkan r: keadaan tunak lebih cepat tercapai, tetapi nilainya tetap c<sub>in</sub>·V.',
  });
}
export const pasang = pilihan({ campur });
