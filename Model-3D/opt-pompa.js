/**
 * Pompa sentrifugal 50 kW dan motornya untuk peraga 3D Optimalisasi dan Automasi Modul 11 dan 12, beserta zona ISO 10816-3 dan tangga warnanya.
 * Sumbu poros sejajar X pada z = 0; lantai z = −62. Bentuk khas, tidak berskala terhadap satu merek.
 */
import { PUTAR, mesh, silinder, poligon, revolusi, ekstrusi, kuning } from './benda.js';
import { baja, bajaKilap, bajaGelap, cat, nyala, gabung, pindah, keX, balok, segiEnam, badanSensor, konektor, pita } from './opt-alat.js';

/** Batas zona RMS kecepatan (mm/s) untuk mesin 15–300 kW berpondasi kaku, sama dengan tabel modul. */
export const BATAS = [1.4, 2.8, 4.5], WARNA = [0x2fae5a, 0xf2c200, 0xf07f1c, 0xe0382c];
export const zona = (v) => (v <= BATAS[0] ? 0 : v <= BATAS[1] ? 1 : v <= BATAS[2] ? 2 : 3);
export const SENSOR = [29, 0, 27.6], LANTAI = -62;

const sirip = () => { const t = [], n = 44; for (let i = 0; i < n; i++) { const a = PUTAR * i / n, e = PUTAR / n; for (const [k, r] of [[0, 33], [0.28, 37.5], [0.52, 37.5], [0.8, 33]]) t.push([r * Math.cos(a + k * e), r * Math.sin(a + k * e)]); } return keX(pindah(ekstrusi(poligon(t), 84), 0, 0, -138)); };
const flens = (r, x, t, n, rb) => gabung([keX(pindah(silinder(r, 0, t, 0.5), 0, 0, x)), ...Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * PUTAR; return keX(pindah(segiEnam(5, 2.4, 0.3), rb * Math.cos(a), rb * Math.sin(a), x + t)); })]);
/** Rumah keong: penampang spiral di bidang YZ yang bersambung ke pipa buang tegak. */
function keong() {
  const t = [], n = 60, r = (a) => 36 + 12 * a / PUTAR; for (let i = 0; i <= n; i++) { const a = i / n * PUTAR; t.push([r(a) * Math.cos(a), r(a) * Math.sin(a)]); }
  return keX(pindah(ekstrusi(poligon(t.slice(0, -1)), 30, 3), 0, 0, 62));
}
/** Daftar benda untuk peraga(); p.th = sudut poros (derajat). */
export function bendaPompa() {
  const putar = (p, a, q) => q.setFromAxisAngle({ x: 1, y: 0, z: 0 }, p.th * Math.PI / 180), kakiMotor = [-122, -70].flatMap((x) => [-26, 26].map((y) => [x, y]));
  const kopling = gabung([keX(revolusi([[7, -34], [15, -34], [15, -26], [21, -25], [21, -18.6], [7, -18.6]], PUTAR, 64)), keX(revolusi([[7, -13.4], [21, -13.4], [21, -7], [15, -6], [15, 2], [7, 2]], PUTAR, 64)), ...Array.from({ length: 6 }, (_, i) => keX(pindah(silinder(2.2, -24, 16, 0.2), 17.6 * Math.cos(i * PUTAR / 6), 17.6 * Math.sin(i * PUTAR / 6), 0)))]);
  return [
    { id: 'landasan', nama: 'Landasan Baja', info: 'pondasi kaku', mesh: [mesh(gabung([balok(-18, 0, LANTAI, 270, 88, 12, 3)]), cat(0x3c3f44)), mesh(gabung([-146, 110].flatMap((x) => [-36, 36].map((y) => pindah(segiEnam(9, 5), x, y, LANTAI + 12)))), baja())] },
    { id: 'motor', nama: 'Motor Listrik 50 kW', info: 'bersirip pendingin udara', mesh: [mesh(gabung([sirip(), keX(silinder(36, -54, 9, 1.5)), ...kakiMotor.map(([x, y]) => balok(x, y, LANTAI + 12.05, 16, 18, 26, 2)), balok(-96, 0, 34, 30, 28, 15, 3)]), cat(0x5c6066)), mesh(gabung([keX(silinder(39.5, -160, 22, 2.5)), ...[10, 17, 24, 31].map((r) => keX(revolusi([[r, -160.7], [r + 2.4, -160.7], [r + 2.4, -159.9], [r, -159.9]], PUTAR, 56)))]), cat(0x46494e)), mesh(gabung(kakiMotor.map(([x, y]) => pindah(segiEnam(5, 3, 0.3), x, y > 0 ? y + 12 : y - 12, LANTAI + 12.05))), baja())] },
    { id: 'poros', nama: 'Poros dan Kopling', info: 'meneruskan putaran motor ke pompa', mesh: [mesh(gabung([keX(silinder(6.95, -45, 26.6, 0.4)), keX(silinder(6.95, -13.4, 20, 0.4))]), bajaKilap()), mesh(kopling, kuning())], pose: putar },
    { id: 'rumah', nama: 'Rumah Bearing Pompa', info: 'tempat akselerometer dipasang', mesh: [mesh(gabung([keX(revolusi([[8, 8], [23, 8], [24, 9], [24, 50], [31, 60], [31, 61.9], [8, 61.9]], PUTAR, 80)), balok(29, 0, LANTAI + 12.05, 26, 46, 6, 2), balok(29, 0, LANTAI + 18, 10, 30, 24, 1), pindah(silinder(10.5, 0, 6.6, 0.4), 29, 0, 21)]), cat(0x5c6066)), mesh(gabung([-17, 17].map((y) => pindah(segiEnam(7, 4), 29, y, LANTAI + 18.05))), baja())] },
    { id: 'keong', nama: 'Rumah Keong', info: 'mengubah kecepatan air menjadi tekanan', mesh: [mesh(gabung([keong(), pindah(silinder(12, 0, 44, 0.5), 77, 26, 34), balok(77, 0, LANTAI + 12.05, 22, 52, 16, 2)]), cat(0x5c6066)), mesh(gabung([pindah(silinder(22, 0, 5, 0.5), 77, 26, 78), ...Array.from({ length: 6 }, (_, i) => pindah(segiEnam(5, 2.4, 0.3), 77 + 17 * Math.cos(i * PUTAR / 6), 26 + 17 * Math.sin(i * PUTAR / 6), 83)), keX(silinder(14, 92, 18, 0.5)), flens(24, 108, 5, 6, 19)]), baja())] },
    { id: 'sensor', nama: 'Akselerometer', info: 'arah radial, dibaut pada rumah bearing', mesh: [mesh(pindah(badanSensor(), ...SENSOR), kuning({ roughness: 0.4 })), mesh(pindah(konektor(), ...SENSOR), baja())] },
  ];
}
/** Pita warna zona di layar: bidang [x0, x1] × ketinggian z(v), v dari 0 sampai atas. */
export const pitaZona = (x0, x1, z, atas, y) => [0, ...BATAS].map((a, i) => { const b = i < 3 ? BATAS[i] : atas; return mesh(pita([[x0, (z(a) + z(b)) / 2], [x1, (z(a) + z(b)) / 2]], z(b) - z(a), y), nyala(WARNA[i], 0.16), false); });
