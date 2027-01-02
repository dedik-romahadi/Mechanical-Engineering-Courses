/** Bagian sistem DC untuk peraga 3D Teknik Tenaga Listrik Modul 3 dan 4: blok baterai dan motor DC. Bentuk khas, tidak berskala. */
import { gabung, balok, dus, tabung, keX, geser } from './listrik.js';

export * from './listrik.js';

/** Satu blok baterai berpusat di (x, y): badan, tutup, enam sumbat, dan dua kutub (positif di −X). */
export function baterai(x, y = 0, z = 0, k = 1) {
  return geser([['catTua', balok(0, 0, 0, 34, 24, 26, 2)], ['baja', balok(0, 0, 26, 35.5, 25.5, 3, 2)], ['putih', dus(-13, -12.6, 6, 13, -12, 19)], ['baja', gabung(Array.from({ length: 6 }, (_, i) => tabung(-10 + i * 4, 5, 29, 1.3, 1.2, 14)))],
    ['alum', gabung([-11, 11].map((a) => tabung(a, -5, 29, 2.1, 4, 18)))]], x, y, z, 0, k);
}
export const kutubAki = (x, y = 0, k = 1) => [-1, 1].map((s) => [x + s * 11 * k, y - 5 * k, 32 * k]);
/** Motor DC berporos X di (x, y): rumah bersirip, tutup ujung, kotak terminal, poros, dan puli. */
export function motorDC(x, y = 0, k = 1) {
  return geser([['beton', balok(0, 0, 0, 66, 40, 5)], ['baja', gabung([-16, 16].map((a) => balok(a, 0, 5, 9, 28, 7)))], ['cat', keX(tabung(-24, 0, -23, 13, 46, 40))], ['catTua', gabung([-25, 21].map((a) => keX(tabung(-24, 0, a, 14.4, 5, 40))))],
    ['cat', gabung(Array.from({ length: 12 }, (_, i) => { const g = dus(-19, -0.6, 12.4, 19, 0.6, 15.2); g.rotateX(i / 12 * Math.PI * 2); g.translate(0, 0, 24); return g; }))], ['catTua', balok(-6, 0, 37, 18, 14, 9, 1.5)], ['baja', keX(tabung(-24, 0, 26, 2.4, 14, 20))], ['alum', keX(tabung(-24, 0, 32, 9, 7, 32))]], x, y, 0, 0, k);
}
