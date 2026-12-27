/**
 * Peraga 3D Optimalisasi dan Automasi Modul 10 (ANOVA dan rancangan percobaan): pembubutan dengan larik ortogonal Taguchi L9.
 * Level mengikuti studi kasus Sandvik di modul: V 150/200/250 m/min, f 0,10/0,15/0,20 mm/putaran, d 0,5/1,0/1,5 mm; MRR = V·f·d.
 */
import { PUTAR, ribuan, kuning, mesh, ganti, silinder, poligon, putaran, revolusi, peraga, pilihan } from './benda.js';
import { angka, tepi, ringkas, tombol, kelompok, baja, bajaKilap, bajaGelap, cat, gabung, pindah, keX, balok, segiEnam, tegak, pipa } from './opt-alat.js';

const V = [150, 200, 250], FEED = [0.1, 0.15, 0.2], DALAM = [0.5, 1, 1.5], DIA = 50;
const L9 = [[0, 0, 0], [0, 1, 1], [0, 2, 2], [1, 0, 1], [1, 1, 2], [1, 2, 0], [2, 0, 2], [2, 1, 0], [2, 2, 1], [1, 1, 1]];   // baris ke-10 = kombinasi optimum di modul

function bubut(host, opsi) {
  const R = DIA / 2, UJUNG = 118, KD = 3, KF = 20, lv = (p) => L9[p.t], dalam = (p) => DALAM[lv(p)[2]] * KD, langkah = (p) => FEED[lv(p)[1]] * KF, putar = (p) => 1000 * V[lv(p)[0]] / (Math.PI * DIA);
  const X = (p) => UJUNG + 4 - p.s, benda = mesh(null, baja({ roughness: 0.5 })), hasil = mesh(null, bajaKilap({ roughness: 0.24 })), geram = mesh(null, baja({ color: 0x8c93a6, roughness: 0.3 }));
  const rahang = () => { const g = [0, 1, 2].map((i) => { const b = balok(0, 0, 0, 24, 14, 20, 1.5); b.translate(12, 0, R + 0.05); b.rotateX(i * PUTAR / 3); return b; }); return gabung(g); };
  const kel = kelompok('trial', L9.map((_, t) => ({ t })), (p, i) => p.t === i), berputar = (p, a, q) => q.setFromAxisAngle({ x: 1, y: 0, z: 0 }, p.th * Math.PI / 180);
  return peraga(host, opsi, {
    aria: 'Peraga 3D pembubutan: benda kerja baja dijepit cekam tiga rahang dan disayat pahat bersisipan kuning', p: { t: 0, s: 56, th: 0 }, lantai: -62, simbolDiam: true,
    geseran: [{ n: 's', label: 'Panjang Tersayat', min: 6, max: 86, langkah: 1, teks: (v) => `${v} mm` }, { n: 't', min: 0, max: 9, langkah: 1, tampil: () => false }, { n: 'th', min: 0, max: 360, langkah: 1, putar: true, tampil: () => false }],
    benda: [
      { id: 'cekam', nama: 'Cekam Tiga Rahang', info: 'menjepit dan memutar benda kerja', mesh: [mesh(gabung([keX(silinder(52, -34, 34, 1.4)), keX(silinder(30, -58, 24, 1))]), cat(0x55585d)), mesh(rahang(), bajaGelap())], pose: berputar },
      { id: 'benda', nama: 'Benda Kerja', info: `baja, ⌀${DIA} mm sebelum disayat`, mesh: [benda], pose: berputar }, { id: 'hasil', nama: 'Permukaan Hasil', info: (p) => `alur makan f = ${angka(FEED[lv(p)[1]], 2)} mm/putaran menentukan kekasaran Ra`, mesh: [hasil], pose: berputar },
      { id: 'sisip', nama: 'Pahat Sisip', info: 'karbida berlapis, dapat diganti', mesh: [mesh(sisipan(), kuning({ roughness: 0.32 })), mesh(pindah(segiEnam(4, 1.2, 0.2), 4.6, -9.4, 0.05), bajaGelap())], pose: (p, a) => a.set(X(p), -(R - dalam(p)), 0), dof: ['s'] },
      { id: 'pemegang', nama: 'Pemegang Pahat', info: 'bergerak ke arah cekam sejauh f tiap putaran', mesh: [mesh(gabung([badanPahat()]), bajaGelap()), mesh(gabung([balok(12, -66, -34.4, 48, 40, 16.4, 2), balok(12, -66, -2.9, 48, 40, 9, 2), ...[-4, 12, 28].map((x) => pindah(segiEnam(8, 5), x, -74, 6.2))]), baja())], pose: (p, a) => a.set(X(p), -(R - dalam(p)), 0), dof: ['s'] },
      { id: 'eretan', nama: 'Eretan', mesh: [mesh(balok(12, -70, -61.5, 62, 62, 27, 3), cat(0x45484d))], pose: (p, a) => a.set(X(p), 0, 0) },
      { id: 'geram', nama: 'Geram', info: (p) => `${ribuan(V[lv(p)[0]] * FEED[lv(p)[1]] * DALAM[lv(p)[2]], 1)} cm³ tiap menit`, mesh: [geram], pose: (p, a) => a.set(X(p), -(R - dalam(p)), 0) }],
    skala: { s: 1 },
    susun(p) {
      const x = X(p), d = dalam(p), f = langkah(p), r = R - d, k = [p.t, p.s];
      ganti(benda, k, () => keX(revolusi([[0, 1], [R, 1], [R, x - 1.2], [r + 0.02, x + 0.4], [0, x + 0.4]], PUTAR, 96)));
      ganti(hasil, k, () => { const t = [], tinggi = 0.12 + f * f / 32; for (let a = UJUNG; a > x + 0.5; a -= f / 4) { const u = ((UJUNG - a) / f) % 1; t.push([r - tinggi + tinggi * 4 * (u - 0.5) ** 2, a]); } t.push([r - 0.01, x + 0.42]); return keX(putaran([[0, x + 0.42], ...t.reverse(), [0, UJUNG]], false, 96)); });
      ganti(geram, p.t, () => { const n = 130, q = 3 + 1.2 * lv(p)[1]; return pipa(Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = u * PUTAR * 3.6; return [-2 - 6 * u + q * u ** 0.4 * Math.sin(a) * 0.8, -1.6 - 9 * u - q * u ** 0.4 * (1 - Math.cos(a)) * 0.5, 1.2 + 26 * u + q * 0.4 * Math.sin(a + 1) * u]; }), 0.5 + 0.5 * lv(p)[2] * 0.6 + 2 * FEED[lv(p)[1]], 8); });
    },
    arah: { iso: [0.5, -1, 0.62] }, batas: () => ({ min: [-150 + tepi(host, 92), -80, -62], max: [136, 52, 56 + tepi(host, 70)] }), batasTetap: true,
    garis(p, G) { const x = X(p), r = R - dalam(p); G.panah([x + 4, -r - 40, 9], [x - 22, -r - 40, 9], [0, 1, 0], 'u', 6); G.busur([UJUNG + 1.5, 0, 0], [0, 1, 0], [0, 0, 1], 14, 2.6, 5.2, 'p'); },
    label: (p) => { const x = X(p), r = R - dalam(p); return [{ t: `f = ${angka(FEED[lv(p)[1]], 2)} mm/putaran`, k: 'u', p: [x - 22, -r - 40, 9], dy: 16, dx: -40 }, { t: p.t === 9 ? 'Kombinasi Optimum' : `Trial ${p.t + 1} dari 9`, p: [40, 0, R], dy: -44 }]; },
    jalan: { nama: 'Bubut', detik(p, dt) { p.th += dt * 200 * V[lv(p)[0]] / 200; p.s += dt * FEED[lv(p)[1]] * 50; if (p.s > 86) p.s = 6; } },
    nilai: (p) => { const [a, b, c] = lv(p); return ringkas(host, [['V', `${V[a]} m/min`], ['f', `${angka(FEED[b], 2)} mm/putaran`], ['d', `${angka(DALAM[c], 1)} mm`], ['n = 1.000V/(π·50)', `${ribuan(Math.round(putar(p)))} rpm`], ['MRR = V·f·d', `${ribuan(V[a] * FEED[b] * DALAM[c], 1).replace(/,0$/, '')} cm³/min`]], [3]); },
    atas: tombol('Trial Taguchi L9', 'trial', [...Array.from({ length: 9 }, (_, i) => String(i + 1)), 'Optimum']), ...kel,
    ket: 'Tombol 1–9 adalah larik ortogonal L9: tiap level muncul tiga kali, sehingga pengaruh V, f, dan d dapat dipisahkan tanpa mencoba 27 kombinasi. Kombinasi optimum (200; 0,15; 1,0) bukan salah satu dari sembilan trial, jadi perlu uji konfirmasi. d digambar 3× dan alur f digambar 20× lebih besar; ⌀50 mm adalah contoh.',
  });
}
/** Sisipan belah ketupat 80°: ujung di titik asal, badan ke −y, muka sayat di z = 0. */
function sisipan() { const g = tegak(poligon([[0, 0], [-0.4, -0.6], [2.6, -13], [16, -13], [13, -0.9], [12, -0.4], [0.5, 0]]), 3.6, 0); g.rotateX(-Math.PI / 2); g.translate(0, 0, -1.8); return g; }
function badanPahat() { const g = tegak(poligon([[1.2, -2.4], [3.4, -13.2], [3.4, -92], [21, -92], [21, -12], [16.4, -2.4]]), 14, 0); g.rotateX(-Math.PI / 2); g.translate(0, 0, -10.8); return g; }
export const pasang = pilihan({ bubut });
