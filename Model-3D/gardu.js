/**
 * Bagian gardu dan saluran untuk peraga 3D sistem tenaga (Model-3D/ttl-06.js, ttl-07.js, ttl-13.js), di atas listrik.js.
 * Saluran berjalan searah X; fasa berjajar searah Y pada portal dan searah X pada rel. Bentuk khas, tidak berskala.
 */
import { gabung, batang, kawat, balok, tabung, kerucut, sirip, dus, keX, geser, rakit, bidangBanyak, trafoDaya, TRAFO_G, menaraKisi, rantai } from './listrik.js';

export * from './listrik.js';

export const FASA = [-14, 0, 14], ZR = 39, HP = 66, ZI = HP - 17, JF = 13, SK = 0.13;
const M = { dasar: 2.2, atas: 0.85, pinggang: 17, tebal: 1.3, puncak: 26.6, tinggi: 30, w: 0.2, lengan: [[21.4, -1, 3.6], [17.5, 1, 3.6], [25.3, 1, 3.6]] }, SM = 3.1;

/** Portal baja di (x, y): penghantar datang searah X dan berjajar searah Y. */
export function portal(x, y = 0, w = 20, h = HP) {
  const g = [-1, 1].flatMap((s) => [batang([-3, s * w, 0], [-3, s * w, h], 1.6), batang([3, s * w, 0], [3, s * w, h], 1.6), ...Array.from({ length: 6 }, (_, i) => batang([i % 2 ? 3 : -3, s * w, h * i / 6], [i % 2 ? -3 : 3, s * w, h * (i + 1) / 6], 0.9))]);
  g.push(batang([-3, -w, h], [-3, w, h], 1.8), batang([3, -w, h], [3, w, h], 1.8), ...Array.from({ length: 8 }, (_, i) => batang([i % 2 ? 3 : -3, -w + w * i / 4, h], [i % 2 ? -3 : 3, -w + w * (i + 1) / 4, h], 0.9)));
  const iso = FASA.map((_, i) => { const r = rantai(5, 16, 1.6); r.translate(0, (i - 1) * JF, h - 1); return r; });
  return geser([['galv', gabung(g)], ['porselen', gabung(iso)]], x, y);
}
/** Titik gantung ketiga fasa pada portal di (x, y). */
export const gantung = (x, y = 0) => FASA.map((_, i) => [x, y + (i - 1) * JF, ZI]);
/** Menara kisi untuk saluran searah X, beserta rentengan isolatornya. */
export function menara(x, y = 0) { const g = menaraKisi(M, SM); g.rotateZ(Math.PI / 2); g.translate(x, y, 0); return [['galv', g], ...titikMenara(x, y).map((t) => { const r = rantai(6, 6.4, 1.6); r.translate(t[0], t[1], t[2] + 6.6); return ['porselen', r]; })]; }
export const titikMenara = (x, y = 0) => M.lengan.map(([z, s, u]) => [x, y + s * u * SM, z * SM - 7]);
/** Penghantar tiga fasa dari portal ke portal melewati menara di xs. */
export function bentangan(a, b, xs, y = 0, lendut = 5) { const t = [gantung(a, y), ...xs.map((x) => titikMenara(x, y)), gantung(b, y)], g = []; for (let i = 0; i + 1 < t.length; i++) for (const f of [0, 1, 2]) g.push(kawat(t[i][f], t[i + 1][f], lendut, 0.75)); return gabung(g); }
/** Tiga batang rel searah Y di (x, y), panjang 2L, pada penyangga isolator. */
export function rel(x, y = 0, L = 50, z = ZR) {
  const p = [['alum', gabung(FASA.map((d) => { const g = keX(tabung(-z, 0, -L, 1.5, 2 * L, 14)); g.rotateZ(Math.PI / 2); g.translate(x + d, y, 0); return g; }))]];
  for (const d of FASA) for (const s of [-1, 1]) p.push(['porselen', sirip(x + d, y + s * (L - 14), z - 15, 1.4, 2.8, 13.5, 6, 16)], ['galv', tabung(x + d, y + s * (L - 14), 0, 1.5, z - 15, 12)]);
  return p;
}
/** Penghantar turun dari portal di px ke rel di rx. */
export const turunan = (px, rx, y = 0) => gabung(gantung(px, y).map(([a, b, c], f) => kawat([a, b, c], [rx + FASA[px > rx ? 2 - f : f], b, ZR + 1], 0.6, 0.75)));
/** Trafo daya di (x, y); balik = true membuat sisi tegangan tingginya menghadap +X. */
export const trafo = (x, y = 0, balik = false, s = SK) => geser(trafoDaya(), x, y, 0, balik ? Math.PI : 0, s);
export const kutub = (x, y, balik, sisi, s = SK) => TRAFO_G[sisi].map(([a, b, c]) => { const k = balik ? -s : s; return [x + a * k, y + b * k, c * s]; });
/** Generator sinkron berporos X berpusat di (x, y); kotak terminalnya di atas. */
export function pembangkit(x, y = 0, k = 1) {
  const p = [['beton', balok(0, 0, 0, 78, 40, 10)], ['cat', keX(tabung(-29, 0, -18, 18, 46, 36))], ['catTua', keX(tabung(-29, 0, -22, 20, 4, 36))], ['catTua', keX(tabung(-29, 0, 28, 20, 4, 36))], ['alum', keX(kerucut(-29, 0, -36, 17, 11, 14, 36))], ['cat', balok(6, 0, 45, 26, 22, 9, 2)],
    ...[-1, 0, 1].map((i) => ['porselen', sirip(12, i * 7, 54, 0.8, 1.7, 6, 4, 14)]), ...Array.from({ length: 6 }, (_, i) => ['catTua', keX(tabung(-29, 0, -12 + i * 7, 18.8, 1.4, 36))])];
  return geser(p, x, y, 0, 0, k);
}
export const terminal = (x, y = 0, k = 1) => [-1, 0, 1].map((i) => [x + 12 * k, y + i * 7 * k, 60 * k]);
/** Rumah beratap pelana dan jendelanya (menghadap −Y). */
export function rumah(x, y, w, d, h) {
  const q = w / 2, e = d / 2, a = h + w * 0.32;
  return [['putih', dus(x - q, y - e, 0, x + q, y + e, h)], ['kayu', dus(x - 2.5, y - e - 0.5, 0, x + 2.5, y - e, 9)], ['atap', bidangBanyak([[[x - q - 2, y - e - 2, h - 1], [x + q + 2, y - e - 2, h - 1], [x, y - e - 2, a]], [[x + q + 2, y + e + 2, h - 1], [x - q - 2, y + e + 2, h - 1], [x, y + e + 2, a]], [[x + q + 2, y - e - 2, h - 1], [x + q + 2, y + e + 2, h - 1], [x, y + e + 2, a], [x, y - e - 2, a]], [[x - q - 2, y + e + 2, h - 1], [x - q - 2, y - e - 2, h - 1], [x, y - e - 2, a], [x, y + e + 2, a]], [[x - q - 2, y - e - 2, h - 1], [x - q - 2, y + e + 2, h - 1], [x + q + 2, y + e + 2, h - 1], [x + q + 2, y - e - 2, h - 1]]])]];
}
export const jendela = ([x, y, w, d, h]) => [-1, 1].map((s) => dus(x + s * w * 0.29 - w * 0.11, y - d / 2 - 0.7, h * 0.42, x + s * w * 0.29 + w * 0.11, y - d / 2, h * 0.74));
export const halaman = (...d) => rakit(d.map(([a, b, c, e]) => ['tanah', dus(a, b, -3, c, e, 0)]));
