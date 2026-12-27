/**
 * Peraga 3D Matematika Teknik Modul 8: mesin dengan massa tak seimbang di atas pegas dan peredam,
 * m·x″ + c·x′ + k·x = F₀·sin(ωt). Bawaannya sama dengan Animasi 5: m = 1, c = 0,4, k = 4, F₀ = 1,5, ω = 2,1.
 */
import { T, PUTAR, koma, silinder, bajaPutar, bajaHitam, mesh, ganti, logam, kuning, peraga, pilihan, tepi, rapi, grafik, gabung, geser, keX, balok, cat, nirkarat, pegas, peredam, motor } from './sistem-alat.js';

const F0 = 1.5, K = 4, SK = 12, Z0 = 82, XS = [-84, 84], YS = [-46, 46], ZP = 56;    // satuan tak berdimensi seperti Animasi 5; mm gambar per satuan x

function mesinGetar(host, opsi) {
  const X = (p, w = p.w) => F0 / Math.hypot(K - w * w, p.c * w), fase = (p) => Math.atan2(p.c * p.w, K - p.w * p.w), x = (p) => X(p) * Math.sin(p.a - fase(p)), z = (p) => Z0 + x(p) * SK;
  const alas = mesh(balok(-124, -76, 0, 248, 152, 10, 8), logam(0x5b5e63, { mm: true })), dudukan = mesh(gabung(XS.flatMap((u) => YS.map((v) => geser(silinder(18, 0, 3, 0.8), u, v, 10)))), nirkarat());
  const pelat = mesh(balok(-114, -66, 0, 228, 132, 10, 8), kuning({ mm: true })), M = mesh(geser(motor(100, 30), -66, 0, ZP), logam(0x7f858c, { mm: true })), kaki = mesh(gabung([balok(-44, -24, 10, 56, 48, ZP - 38, 3)]), bajaHitam());
  const D = peredam(11, 40, 58), putar = mesh(gabung([keX(silinder(5, -4, 34)), geser(keX(silinder(36, 0, 9, 1.2)), 18, 0, 0), geser(keX(silinder(11, 0, 5, 0.8)), 27, 0, 0)]), nirkarat()), berat = mesh(geser(keX(silinder(8, 0, 12, 1)), 27, 24, 0), cat(0xc23a2e)), pg = XS.flatMap((u) => YS.map((v) => ({ u, v, m: mesh(null, bajaPutar({ color: 0xb4b7bb })) })));
  const gr = grafik('Grafik amplitudo keadaan tunak terhadap frekuensi eksitasi', (p) => ({ x: [0.4, 4], y: [0, 2.05], sumbu: 'ω (rad/s)', kiri: '0,4', kanan: '4', kurva: [{ titik: [[2, 0], [2, 2.05]], w: 'a', putus: true, nama: 'ω<sub>n</sub> = √(k/m) = 2' }, { f: (w) => X(p, w), w: 'u', nama: 'amplitudo X(ω)' }], kini: p.w, titik: [[p.w, X(p), 'u']] }));
  return peraga(host, opsi, {
    aria: 'Peraga 3D motor dengan massa tak seimbang di atas pelat kuning yang ditopang empat pegas dan satu peredam', p: { w: 1.2, c: 0.4, a: 1.6 }, lantai: 0,
    geseran: [{ n: 'w', label: 'Frekuensi ω', min: 0.4, max: 4, langkah: 0.05, teks: (v) => `${rapi(v, 2)} rad/s` }, { n: 'c', label: 'Redaman c', min: 0.4, max: 3, langkah: 0.1, teks: (v) => rapi(v) }, { n: 'a', min: -1e9, max: 1e9, langkah: 1e-6 }],
    benda: [{ id: 'alas', nama: 'Pondasi', info: 'diam', mesh: [alas, dudukan] }, { id: 'pelat', nama: 'Pelat Mesin', info: (p) => `x = ${koma(x(p), 2)}`, mesh: [pelat], pose: (p, pos) => pos.set(0, 0, z(p)) }, { id: 'motor', nama: 'Motor', info: 'bergerak bersama pelat', mesh: [M, kaki], pose: (p, pos) => pos.set(0, 0, z(p)) },
      { id: 'putar', nama: 'Cakram', info: (p) => `ω = ${rapi(p.w, 2)} rad/s`, mesh: [putar], pose: (p, pos, q) => { pos.set(38, 0, z(p) + ZP); q.setFromAxisAngle(new T.Vector3(1, 0, 0), p.a); } }, { id: 'berat', nama: 'Massa Tak Seimbang', info: 'sumber gaya F₀·sin(ωt)', mesh: [berat], pose: (p, pos, q) => { pos.set(38, 0, z(p) + ZP); q.setFromAxisAngle(new T.Vector3(1, 0, 0), p.a); } },
      ...pg.map(({ u, v, m }, i) => ({ id: `p${i}`, nama: 'Pegas', info: 'kekakuan total k = 4', mesh: [m], pose: (p, pos) => pos.set(u, v, 13) })), { id: 'badan', nama: 'Peredam', info: (p) => `c = ${rapi(p.c)}`, mesh: [mesh(D.badan, cat(0x2d3034))], pose: (p, pos) => pos.set(0, 0, 10) }, { id: 'batang', nama: 'Batang Peredam', info: '', mesh: [mesh(D.batang, nirkarat())], pose: (p, pos) => pos.set(0, 0, z(p)) }],
    susun(p) { const l = Math.round((z(p) - 13) * 10) / 10; for (const { m } of pg) ganti(m, l, () => pegas(13, 3.6, 5, l)); },
    arah: { iso: [0.72, -1, 0.36] }, batas: () => ({ min: [-126, -78, 0], max: [126 + tepi(host, 16), 78, 236] }), batasTetap: true,
    garis(p, G) { const s = Math.sin(p.a), l = 50 * Math.abs(s); if (l > 8) G.panah([84, 0, z(p) + ZP], [84, 0, z(p) + ZP + Math.sign(s) * l], [0, 1, 0], 'p', 7); G.putus([-122, -68, Z0], [122, -68, Z0], 'p'); },
    label: (p) => [...(Math.abs(Math.sin(p.a)) > 0.16 ? [{ t: 'F₀·sin(ωt)', p: [84, 0, z(p) + ZP + 50 * Math.sin(p.a)], dx: 48 }] : []), { t: `x = ${koma(x(p), 2)}`, k: 'u', p: [-60, -66, z(p) + 5], tetap: true, dy: 2 }, { t: 'Pegas k', p: [-84, -46, 40], dx: -40, dy: 6 }, { t: 'Peredam c', p: [0, 0, 36], dy: 26 }],
    nilai: (p) => [['ω/ω<sub>n</sub>', koma(p.w / 2, 2)], ['Amplitudo X', koma(X(p), 2), X(p) > 1.4 ? 'awas' : ''], ['Beda Fase', `${Math.round(fase(p) / PUTAR * 360)}°`]],
    jalan: { nama: 'Putar Motor', detik(p, dt) { p.a = (p.a + dt * p.w * 1.6) % (PUTAR * 1000); } }, bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Memakai m = 1, k = 4, dan F₀ = 1,5 seperti Animasi 5, jadi ω<sub>n</sub> = 2 rad/s. Yang digambar hanya solusi khusus y<sub>p</sub>, yaitu getaran tunak dengan X = F₀/√((k − mω²)² + (cω)²). Geser ω mendekati 2: amplitudo memuncak. Besarkan c: puncaknya turun. Gaya dan pelat bergerak searah pada ω kecil dan berlawanan pada ω besar.',
  });
}
export const pasang = pilihan({ mesinGetar });
