/**
 * Peraga 3D Matematika Teknik Modul 13: respons step sendi lengan robot dengan dua pole nyata,
 * Y(s) = p₁p₂/[s(s + p₁)(s + p₂)]. PFD memisahkannya menjadi suku tetap, mode lambat, dan mode cepat.
 */
import { T, koma, silinder, bajaHitam, mesh, logam, kuning, peraga, pilihan, tepi, rapi, grafik, gabung, geser, keX, keY, balok, baut, cat, nirkarat, ekstrusi, poligon } from './sistem-alat.js';

const ZS = 112, L = 168, TM = 10;

function lengan(host, opsi) {
  const A = (p) => p.b / (p.b - p.a), B = (p) => p.a / (p.b - p.a), lambat = (p, t = p.t) => 1 - A(p) * Math.exp(-p.a * t), y = (p, t = p.t) => lambat(p, t) + B(p) * Math.exp(-p.b * t), th = (v) => v * Math.PI / 2;
  const alas = mesh(gabung([geser(silinder(74, 0, 12, 1.4), 0, 0, 0), geser(silinder(42, 0, 26, 1.4), 0, 0, 12), ...Array.from({ length: 6 }, (_, i) => baut(62 * Math.cos(i * Math.PI / 3 + 0.3), 62 * Math.sin(i * Math.PI / 3 + 0.3), 12, 9))]), logam(0x5b5e63, { mm: true }));
  const garpu = mesh(gabung([balok(-26, -40, 38, 52, 14, 98, 6, 1.2), balok(-26, 26, 38, 52, 14, 98, 6, 1.2)]), logam(0x7f858c, { mm: true })), mtr = mesh(gabung([geser(keY(silinder(25, 0, 42, 1.4)), 0, 40.4, ZS), geser(keY(silinder(20, 0, 7, 1)), 0, 82, ZS), geser(keY(silinder(12, 0, 5, 1)), 0, -45.4, ZS)]), cat(0x35506a));
  const s = poligon([[-34, -17], [20, -22], [L - 12, -11], [L, -11], [L, 11], [L - 12, 11], [20, 22], [-34, 17]]), badan = mesh((() => { const g = ekstrusi(s, 34, 1.4); g.rotateX(Math.PI / 2); return geser(g, 0, 17, 0); })(), kuning({ mm: true })), poros = mesh(gabung([keY(silinder(10, -25.6, 51.2, 0.6))]), nirkarat());
  const jepit = mesh(gabung([geser(keX(silinder(13, 0, 12, 1)), L, 0, 0), balok(L + 12, -20, -7, 10, 40, 14, 2), balok(L + 22, -20, -6, 30, 7, 12, 1.5), balok(L + 22, 13, -6, 30, 7, 12, 1.5)]), bajaHitam()), benda = mesh(balok(L + 30, -12.6, -13, 26, 25.2, 26, 2), nirkarat());
  const gr = grafik('Grafik respons sendi dan pendekatan mode lambat', (p) => ({ x: [0, TM], y: [-0.35, 1.1], sumbu: 't (s)', kiri: '0', kanan: '10', kurva: [{ f: (t) => lambat(p, t), w: 'a', putus: true, nama: 'tanpa mode cepat' }, { f: (t) => y(p, t), w: 'u', nama: 'y(t) lengkap' }], datar: [{ y: 1, w: 'p', nama: 'perintah' }], kini: p.t, titik: [[p.t, y(p), 'u']] }));
  const ujung = (v, r) => [r * Math.cos(th(v)), 0, ZS + r * Math.sin(th(v))];
  return peraga(host, opsi, {
    aria: 'Peraga 3D lengan robot satu sendi berwarna kuning yang berputar dari mendatar ke tegak', p: { a: 0.4, b: 3, t: 1.2 }, lantai: 0,
    geseran: [{ n: 'a', label: 'Pole Lambat −p<sub>1</sub>', min: 0.2, max: 1, langkah: 0.05, teks: (v) => `−${rapi(v, 2)}` }, { n: 'b', label: 'Pole Cepat −p<sub>2</sub>', min: 2, max: 6, langkah: 0.25, teks: (v) => `−${rapi(v, 2)}` }, { n: 't', label: 'Waktu t', min: 0, max: TM, langkah: 0.02, teks: (v) => `${koma(v, 2)} s` }],
    benda: [{ id: 'alas', nama: 'Alas Robot', info: 'diam', mesh: [alas, garpu] }, { id: 'motor', nama: 'Motor Servo dan Roda Gigi', info: 'memutar sendi', mesh: [mtr] }, { id: 'lengan', nama: 'Lengan', info: (p) => `θ = ${koma(y(p) * 90, 1)}°`, mesh: [badan, poros, jepit], pose: (p, pos, q) => { pos.set(0, 0, ZS); q.setFromAxisAngle(new T.Vector3(0, 1, 0), -th(y(p))); } }, { id: 'benda', nama: 'Benda Kerja', info: '', mesh: [benda], pose: (p, pos, q) => { pos.set(0, 0, ZS); q.setFromAxisAngle(new T.Vector3(0, 1, 0), -th(y(p))); } }],
    arah: { iso: [0.3, -1, 0.24] }, batas: () => ({ min: [-168, -76, 0], max: [L + 66 + tepi(host, 6), 90, ZS + L + 84] }), batasTetap: true,
    garis(p, G) { G.putus([0, -48, ZS], [0, -48, ZS + L + 60], 'p'); const a = ujung(lambat(p), 40), b = ujung(lambat(p), L + 58); G.putus([a[0], -48, a[2]], [b[0], -48, b[2]], 'a'); if (y(p) > 0.05) G.busur([0, -48, ZS], [1, 0, 0], [0, 0, 1], 84, 0, th(y(p)), 'u'); },
    label: (p) => { const m = ujung(y(p) / 2, 84), q = ujung(lambat(p), L + 58); return [{ t: `θ = ${koma(y(p) * 90, 1)}°`, k: 'u', p: [m[0], -48, m[2]], dx: 34 }, { t: 'Perintah 90°', p: [0, -48, ZS + L + 30], dx: 56 }, { t: 'Tanpa Mode Cepat', p: [q[0], -48, q[2]], dx: -10, dy: 22 }, { t: 'Motor Servo', p: [-10, -45, 92], dx: -58, dy: 20 }]; },
    nilai: (p) => [['Mode Lambat', koma(-A(p) * Math.exp(-p.a * p.t), 3)], ['Mode Cepat', koma(B(p) * Math.exp(-p.b * p.t), 3)], ['y = 1 + Keduanya', koma(y(p), 3)]],
    jalan: { nama: 'Gerakkan Lengan', detik(p, dt) { p.t += dt; if (p.t >= TM) p.t = 0; } }, bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Pole bawaan −0,4 dan −3 sama dengan pilihan lengan robot di Animasi 5; di sini responsnya tanpa zero, dari keadaan diam. PFD memberi y(t) = 1 − [p₂/(p₂ − p₁)]·e<sup>−p₁t</sup> + [p₁/(p₂ − p₁)]·e<sup>−p₂t</sup>, dan y = 1 berarti 90°. Garis putus abu-abu segera berimpit dengan lengan karena mode cepat cepat habis; pole lambat yang menentukan lamanya gerak.',
  });
}
export const pasang = pilihan({ lengan });
