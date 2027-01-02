/**
 * Peraga 3D Sistem Kendali Cerdas Modul 2: katup kendali pneumatik sebagai aktuator yang jenuh.
 * Model sama dengan Animasi 2: y' = u − y, u diminta = 6(1 − y), u nyata dibatasi ±|u|maks; bukaan katup sebanding u.
 */
import { T, PUTAR, koma, silinder, bajaPutar, bajaHitam, mesh, ganti, ekstrusi, poligon, kuning, bola, putaran, peraga, pilihan,
  tepi, grafik, ingat, gabung, pipa, geser, keX, keY, balok, tabung, baut, cat, cairan, nirkarat } from './sistem-alat.js';

const DT = 0.01, TM = 6, ANGKAT = 3.4, LUAR = [[-96, -20], [-58, -20], [-50, -34], [36, -34], [46, -20], [96, -20], [96, 20], [46, 20], [40, 32], [-34, 32], [-42, 20], [-96, 20]];
const RONGGA = [[-96, -14], [-44, -14], [-44, -26], [26, -26], [26, -6], [26, 0], [34, 0], [34, -14], [96, -14], [96, 14], [34, 14], [34, 26], [-24, 26], [-24, 0], [-24, -6], [-30, -6], [-30, 14], [-96, 14]];
const LINTAS = [[-94, 0], [-40, -4], [-34, -18], [-16, -19], [0, -12], [2, 2], [14, 14], [30, 12], [44, 0], [94, 0]];

function katup(host, opsi) {
  const sim = ingat((p) => String(p.v), (p) => { let y = 0, jenuh = 0; const Y = [], U = [], M = []; for (let i = 0; i <= TM / DT; i++) { const m = 6 * (1 - y), u = Math.max(-p.v, Math.min(p.v, m)); if (Math.abs(m) > p.v) jenuh++; Y.push(y); U.push(u); M.push(m); y += DT * (u - y); } return { Y, U, M, jenuh: jenuh * DT }; });
  const i = (p) => Math.min(TM / DT, Math.round(p.t / DT)), angkat = (p) => sim(p).U[i(p)] * ANGKAT;
  const keBelakang = (s, a, b) => { const g = ekstrusi(s, b - a, 0.5); g.rotateX(Math.PI / 2); return geser(g, 0, b, 0); };       // bentuk XZ, tebal dari y = a sampai b
  const bawah = poligon([...LUAR.slice(0, 6), ...RONGGA.slice(0, 9).reverse()]), atas = poligon([...LUAR.slice(6), ...RONGGA.slice(9).reverse()]);
  const pelat = new T.Shape(); pelat.moveTo(-25, 0); pelat.lineTo(-10, 0); pelat.absarc(0, 0, 10, Math.PI, 0, true); pelat.lineTo(27, 0); pelat.lineTo(27, 15); pelat.lineTo(-25, 15); pelat.closePath();
  const flens = (x) => { const g = keBelakang(poligon([[-5, -34], [5, -34], [5, -14.2], [-5, -14.2]]), 0, 20), h = keBelakang(poligon([[-5, 14.2], [5, 14.2], [5, 34], [-5, 34]]), 0, 20), k = keBelakang(poligon([[-5, -34], [5, -34], [5, 34], [-5, 34]]), 20, 26); return geser(gabung([g, h, k]), x, 0, 0); };
  const badan = gabung([keBelakang(bawah, 0, 15), keBelakang(atas, 0, 15), keBelakang(poligon(LUAR), 15, 22), geser(ekstrusi(pelat, 6, 0.4), 0, 0, -6), flens(-91), flens(91)]);
  const kap = gabung([geser(silinder(26, 0, 6), 0, 4, 32), geser(tabung(4.6, 12, 38, 12), 0, 0, 0), ...[0, 1, 2, 3, 4, 5].map((k) => baut(21 * Math.cos(k * PUTAR / 6), 4 + 21 * Math.sin(k * PUTAR / 6), 38, 5))]);
  const yoke = gabung([...[-25, 25].map((x) => pipa([[x * 0.72, 8, 38], [x, 8, 52], [x, 8, 104]], 3.4, 16)), balok(-32, -4, 103, 64, 24, 6, 6)]);
  const kubah = gabung([putaran([[0, 109], [14, 109], [30, 113], [46, 121], [52, 121], [52, 126], [0, 126]]), putaran([[0, 126.6], [52, 126.6], [52, 131.6], [46, 131.6], [32, 142], [12, 146], [0, 146]]), ...Array.from({ length: 12 }, (_, k) => baut(49 * Math.cos(k * PUTAR / 12), 49 * Math.sin(k * PUTAR / 12), 131.6, 3.4)), geser(silinder(5, 0, 8), 0, 0, 145)]);
  const udara = pipa([[0, 0, 153], [0, 0, 160], [10, 0, 167], [58, 0, 167]], 2.2, 14);
  const sumbat = gabung([putaran([[0, 0.2], [8.8, 0.2], [12.5, 4], [12.5, 10], [8, 15], [3.2, 16], [3.2, 100], [0, 100]]), geser(silinder(6.4, 0, 5), 0, 0, 66), balok(2, -1.4, 67, 18, 2.8, 3, 0.4)]);
  const skala = balok(20.5, 5.6, 60, 9, 1.4, 32, 1, 0.3), garisSkala = gabung([0, 1, 2, 3, 4, 5].map((k) => balok(20.8, 4.8, 68.2 + k * ANGKAT, k % 5 ? 4 : 6, 0.9, 0.7, 0, 0)));
  const pasak = mesh(geser(gabung([tabung(3.8, 8, 0, 5), baut(8, 0, 1.2, 2.2)]), 0, 0, 71.4), cat(0xd64a3a));
  const air = mesh(keBelakang(poligon(RONGGA), 1.2, 14.6), cairan(0x3f8fc9, { opacity: 0.5 }), false);
  const bulat = Array.from({ length: 14 }, (_, k) => ({ k, m: mesh(bola(1.7), new T.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.4, metalness: 0 }), false) }));
  const panjang = LINTAS.slice(1).map((q, k) => Math.hypot(q[0] - LINTAS[k][0], q[1] - LINTAS[k][1])), total = panjang.reduce((a, b) => a + b, 0);
  const diLintas = (d) => { let r = d; for (let k = 0; k < panjang.length; k++) { if (r <= panjang[k]) { const f = r / panjang[k]; return [LINTAS[k][0] + (LINTAS[k + 1][0] - LINTAS[k][0]) * f, LINTAS[k][1] + (LINTAS[k + 1][1] - LINTAS[k][1]) * f]; } r -= panjang[k]; } return LINTAS[LINTAS.length - 1]; };
  const gr = grafik('Grafik keluaran y dan sinyal kendali terhadap waktu', (p) => { const q = sim(p), a = (d, f) => d.map((v, k) => [k * DT, v * f]).filter((_, k) => k % 3 === 0); return { x: [0, TM], y: [0, 1.25], sumbu: 't (s)', kiri: '0', kanan: '6', kurva: [{ titik: a(q.M, 0.2), w: 'm', putus: true, nama: 'u diminta / 5' }, { titik: a(q.U, 0.2), w: 'a', nama: 'u nyata / 5' }, { titik: a(q.Y, 1), w: 'u', nama: 'y' }], datar: [{ y: 1, w: 'p', nama: 'setpoint' }], kini: p.t, titik: [[p.t, q.Y[i(p)], 'u']] }; });
  return peraga(host, opsi, {
    aria: 'Peraga 3D katup kendali pneumatik yang badannya dipotong, dengan sumbat kuning yang bukaannya dibatasi pasak merah', p: { v: 1.5, t: 0.6, s: 0 }, lantai: -34,
    geseran: [{ n: 'v', label: 'Batas |u|<sub>maks</sub>', min: 0.5, max: 5, langkah: 0.1, teks: (v) => koma(v, 1) }, { n: 't', label: 'Waktu t', min: 0, max: TM, langkah: 0.01, teks: (v) => `${koma(v, 2)} s` }],
    benda: [
      { id: 'badan', nama: 'Badan Katup', info: 'dipotong di bidang tengah; aliran dari kiri ke kanan', mesh: [mesh(badan, cat(0x35506a)), mesh(kap, bajaHitam())] },
      { id: 'yoke', nama: 'Rangka dan Rumah Diafragma', info: 'udara kendali menggerakkan batang katup', mesh: [mesh(yoke, bajaHitam()), mesh(kubah, nirkarat()), mesh(udara, bajaPutar())] },
      { id: 'skala', nama: 'Skala Bukaan', info: 'satu garis = u bertambah 1', mesh: [mesh(skala, nirkarat()), mesh(garisSkala, bajaHitam({ color: 0x1c1c1e }))] },
      { id: 'sumbat', nama: 'Sumbat dan Batang', info: (p) => `u = ${koma(sim(p).U[i(p)], 2)}`, mesh: [mesh(sumbat, kuning())], pose: (p, pos) => pos.set(0, 0, angkat(p)) },
      { id: 'pasak', nama: 'Pembatas Gerak', info: (p) => `menahan bukaan pada u = ${koma(p.v, 1)}`, mesh: [pasak], pose: (p, pos) => pos.set(0, 0, p.v * ANGKAT) },
      { id: 'air', nama: 'Fluida Proses', info: 'lajunya sebanding bukaan', mesh: [air] },
      ...bulat.map(({ k, m }) => ({ id: `b${k}`, nama: 'Arah Aliran', info: '', mesh: [m], pose: (p, pos) => { const [x, z] = diLintas((k / 14 * total + p.s) % total); pos.set(x, 1.4, z); } })),
    ],
    susun() {},
    arah: { iso: [0.42, -1, 0.3] }, batas: () => ({ min: [-100, -52, -34], max: [104 + tepi(host, 10), 52, 172 + tepi(host, 70)] }), batasTetap: true,
    label: (p) => [{ t: Math.abs(sim(p).M[i(p)]) > p.v ? 'Jenuh di Pembatas' : 'Bukaan Bebas', k: 'u', p: [28, 5, 78 + p.v * ANGKAT * 0.5], dx: 74 }, { t: 'Udara Kendali', p: [58, 0, 167], dy: -16 }, { t: 'Sumbat', k: 'u', p: [0, -12, 8 + angkat(p)], dx: -48, dy: -2 }, { t: 'Aliran Masuk', p: [-92, 0, 34], dy: -12 }],
    nilai: (p) => { const q = sim(p), k = i(p), j = Math.abs(q.M[k]) > p.v; return [['u Diminta', koma(q.M[k], 2), j ? 'awas' : ''], ['u Nyata', koma(q.U[k], 2)], ['Keluaran y', koma(q.Y[k], 3)], ['Lama Jenuh', `${koma(q.jenuh, 2)} s`]]; },
    jalan: { nama: 'Beri Perintah', detik(p, dt) { p.t += dt * 0.8; p.s = (p.s + dt * 26 * sim(p).U[i(p)]) % total; if (p.t >= TM) p.t = 0; } },
    bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Plant dan gain sama dengan Animasi 2: y′ = u − y dengan u = 6(1 − y). Selama permintaan melebihi |u|<sub>maks</sub>, sumbat tertahan pembatas merah dan kenaikan y ditentukan kemampuan aktuator, bukan gain. Naikkan batasnya: jenuh makin singkat dan y makin cepat naik.',
  });
}

export const pasang = pilihan({ katup });
