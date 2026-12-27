/**
 * Peraga 3D Sistem Kendali Cerdas Modul 1: oven konveyor dengan kendali on–off dan proporsional.
 * Model dan angkanya sama dengan Animasi 5: K = 2, τ = 3 s, setpoint r = 1, pemanas penuh u = 1,5r/K.
 */
import { T, PUTAR, koma, silinder, bajaHitam, karet, mesh, ganti, ekstrusi, obround, logam, kuning, peraga, pilihan,
  tepi, ringkas, tombol, kelompok, rangkai, gabung, pipa, lengkung, geser, keX, keY, balok, tabung, baut, cat, nirkarat, grafik, ingat } from './sistem-alat.js';

const K = 2, TAU = 3, TMAKS = 20, DT = 0.02, PENUH = 1.5 / K;

function oven(host, opsi) {
  const simulasi = ingat((p) => [p.m, p.h, p.Kp].join(), (p) => {
    const y = [0], u = []; let nyala = true, ubah = 0;
    for (let i = 0; i <= TMAKS / DT; i++) {
      if (p.m) u.push(p.Kp * (1 - y[i])); else { if (nyala && y[i] > 1 + p.h) { nyala = false; ubah++; } else if (!nyala && y[i] < 1 - p.h) { nyala = true; ubah++; } u.push(nyala ? PENUH : 0); }
      y.push(y[i] + DT * (K * u[i] - y[i]) / TAU);
    }
    const akhir = y.slice(Math.floor(y.length * 0.6)); return { y, u, ubah, riak: (Math.max(...akhir) - Math.min(...akhir)) / 2 };
  });
  const di = (p) => Math.min(TMAKS / DT, Math.round(p.t / DT)), XL = -190, XR = 190, RR = 13, ZB = 46;
  const badan = nirkarat(), kaki = bajaHitam(), gelap = cat(0x2b2d31);
  const rangka = [...[-150, 150].flatMap((x) => [-52, 44].map((y) => balok(x - 4, y, 0, 8, 8, ZB - 14, 1))), balok(-190, -52, ZB - 16, 380, 8, 9, 1), balok(-190, 44, ZB - 16, 380, 8, 9, 1)];
  const sangga = [XL, XR].flatMap((x) => [-52, 44].map((y) => balok(x - 7, y, ZB - 16, 14, 8, 24, 2)));
  const ruang = [balok(-92, 52, ZB - 16, 200, 12, 108, 1), balok(-92, -52, ZB + 82, 200, 116, 10, 1), balok(-92, -52, ZB - 16, 8, 104, 12, 0.5), balok(100, -52, ZB - 16, 8, 104, 12, 0.5),
    balok(-92, -52, ZB + 56, 8, 104, 27, 0.5), balok(100, -52, ZB + 56, 8, 104, 27, 0.5), ...[-88, 104].flatMap((x) => [balok(x - 4, -52, ZB - 16, 8, 8, 100, 1)])];
  const cerobong = geser(gabung([tabung(9, 11, 0, 26), tabung(9, 14, 0, 3)]), -20, 24, ZB + 92);
  const kotakKendali = gabung([balok(126, 56, 24, 48, 16, 70, 2), balok(120, 52, 44, 8, 8, 10)]);
  const layar = mesh(geser(ekstrusi(obround(0, 0, 14, 12, T.Shape), 1), 0, 0, 0), new T.MeshStandardMaterial({ color: 0x3a3a20, emissive: 0xffd60a, emissiveIntensity: 0.5, roughness: 0.5 }));
  layar.geometry.rotateX(Math.PI / 2); layar.geometry.translate(150, 55.6, 78); layar.material.userData.tetap = true;
  const sabuk = mesh(gabung([(() => { const s = obround((XL + XR) / 2, 0, XR - XL, 2 * RR + 5, T.Shape); s.holes.push(obround((XL + XR) / 2, 0, XR - XL, 2 * RR + 0.6)); const g = ekstrusi(s, 78, 0.4); g.rotateX(Math.PI / 2); return geser(g, 0, 39, ZB); })()]), logam(0x6d7074, { roughness: 0.55 }));
  const rol = [XL, XR].map((x) => ({ x, m: [mesh(gabung([keY(geser(silinder(RR, -38, 76), 0, 0, 0)), keY(silinder(4, -52, 104))]), nirkarat()), mesh(gabung([keY(geser(silinder(1.6, 38, 1.2), 7, 0, 0)), keY(geser(silinder(1.6, -39.2, 1.2), 7, 0, 0))]), karet())] }));
  const nada = Array.from({ length: 24 }, (_, i) => i), rusuk = mesh(new T.BufferGeometry(), logam(0x9a9da2, { roughness: 0.4 }));
  const panas = Array.from({ length: 5 }, (_, i) => mesh(pipa([[-66 + i * 15, -46, ZB + 66], [-66 + i * 15, 52, ZB + 66]], 2.6, 14), new T.MeshStandardMaterial({ color: 0x4a4644, emissive: 0xff4a10, emissiveIntensity: 0, metalness: 0.2, roughness: 0.6 })));
  panas.forEach((m) => { m.material.userData.tetap = true; });
  const reflektor = mesh(balok(-76, -46, ZB + 74, 80, 96, 3, 1), nirkarat({ roughness: 0.2 }));
  const probe = mesh(gabung([pipa([[82, 0, ZB + 34], [82, 0, ZB + 100]], 2, 14), geser(silinder(4.5, 0, 9), 82, 0, ZB + 92), geser(silinder(7, 0, 9), 82, 0, ZB + 101)]), kuning());
  const kabel = mesh(pipa(lengkung([[82, 0, ZB + 107], [82, 6, ZB + 116], [86, 30, ZB + 120], [100, 56, ZB + 116], [124, 66, ZB + 92], [142, 66, ZB + 66], [146, 64, 92]]), 1.4, 10), karet());
  const roti = () => { const g = ekstrusi((() => { const s = new T.Shape(); s.moveTo(-15, 0); s.lineTo(15, 0); s.bezierCurveTo(19, 6, 17, 15, 9, 16.5); s.bezierCurveTo(3, 18, -3, 18, -9, 16.5); s.bezierCurveTo(-17, 15, -19, 6, -15, 0); return s; })(), 38, 2.2); g.rotateX(Math.PI / 2); return geser(g, 0, 19, 0); };
  const rotiBahan = new T.MeshStandardMaterial({ color: 0xc58845, roughness: 0.75, metalness: 0 }), RJ = 5, jarak = (XR - XL) / RJ;
  const kel = kelompok('mode', [{ m: 0, t: 0 }, { m: 1, t: 0 }], (p, i) => p.m === i);
  const gr = grafik('Grafik keluaran y dan sinyal pemanas u terhadap waktu', (p) => { const s = simulasi(p), a = s.y.map((y, i) => [i * DT, y]).filter((_, i) => i % 4 === 0), b = s.u.map((u, i) => [i * DT, p.m ? u / p.Kp : u]).filter((_, i) => i % 2 === 0), i = di(p); return { x: [0, TMAKS], y: [0, 1.25], sumbu: 't (s)', kiri: '0', kanan: '20', kurva: [{ titik: b, w: 'a', nama: p.m ? 'u/K<sub>p</sub>' : 'u' }, { titik: a, w: 'u', nama: 'y' }], datar: [{ y: 1, w: 'p', nama: 'setpoint r = 1' }], kini: p.t, titik: [[p.t, s.y[i], 'u']] }; }, 120);
  return peraga(host, opsi, {
    aria: 'Peraga 3D oven konveyor yang dibuka sisi depannya, dengan pemanas, termokopel, dan roti di atas sabuk', p: { m: 0, h: 0.05, Kp: 4, t: 14.6, s: 0 }, lantai: 0,
    geseran: [{ n: 'm', min: 0, max: 1, langkah: 1, tampil: () => false }, { n: 'h', label: 'Lebar Histeresis', min: 0.01, max: 0.2, langkah: 0.01, teks: (v) => `±${koma(v, 2)}`, tampil: (p) => p.m === 0 }, { n: 'Kp', label: 'Gain Proporsional K<sub>p</sub>', min: 0.5, max: 12, langkah: 0.1, teks: (v) => koma(v, 1), tampil: (p) => p.m === 1 }, { n: 't', label: 'Waktu t', min: 0, max: TMAKS, langkah: 0.02, teks: (v) => `${koma(v, 1)} s` }],
    benda: [
      { id: 'oven', nama: 'Ruang Oven (Plant)', info: 'dinding depan dibuka supaya isinya terlihat', mesh: [mesh(gabung([...ruang, cerobong]), badan)] },
      { id: 'rangka', nama: 'Rangka', info: 'menyangga oven dan sabuk', mesh: [mesh(gabung([...rangka, ...sangga]), kaki)] },
      { id: 'pemanas', nama: 'Elemen Pemanas (Aktuator)', info: (p) => `u = ${koma(simulasi(p).u[di(p)], 2)}`, mesh: [...panas, reflektor] },
      { id: 'sensor', nama: 'Termokopel (Sensor)', info: (p) => `membaca y = ${koma(simulasi(p).y[di(p)], 3)}`, mesh: [probe, kabel] },
      { id: 'kendali', nama: 'Controller', info: (p) => (p.m ? 'u = K<sub>p</sub>(r − y)' : 'pemanas penuh atau mati'), mesh: [mesh(kotakKendali, gelap), layar] },
      { id: 'sabuk', nama: 'Sabuk Konveyor', info: 'membawa roti melewati zona panas', mesh: [sabuk, rusuk] },
      ...rol.map((r, i) => ({ id: `rol${i}`, nama: 'Rol Sabuk', info: '', mesh: r.m, pose: (p, pos, q) => { pos.set(r.x, 0, ZB); q.setFromAxisAngle(new T.Vector3(0, 1, 0), p.s / (RR + 1.5)); } })),
      ...Array.from({ length: RJ }, (_, i) => ({ id: `roti${i}`, nama: 'Roti', info: 'produk yang dipanggang', mesh: [mesh(roti(), rotiBahan)], tampil: (p) => { const x = (i * jarak + p.s) % (XR - XL); return x > 14 && x < XR - XL - 14; }, pose: (p, pos) => pos.set(XL + (i * jarak + p.s) % (XR - XL), 0, ZB + RR + 2.6) })),
    ],
    susun(p) {
      const s = simulasi(p), u = Math.min(1, s.u[di(p)] / (p.m ? 1.2 : PENUH)); for (const m of panas) { m.material.emissiveIntensity = 0.95 * u; m.material.color.set(u > 0.02 ? 0x7a2a14 : 0x4a4644); }
      ganti(rusuk, Math.round((p.s % 15.833) * 4), () => gabung(nada.map((i) => balok(XL + (i * 15.833 + p.s) % (XR - XL) - 0.7, -38, ZB + RR + 2.3, 1.4, 76, 0.5, 0, 0))));
    },
    arah: { iso: [0.36, -1, 0.42] }, batas: () => ({ min: [-196, -60, 0], max: [198, 80, 178 + tepi(host, 130)] }), batasTetap: true,
    label: (p) => [{ t: 'Pemanas (Aktuator)', p: [-36, -46, ZB + 66], dy: 26, dx: -20 }, { t: 'Termokopel (Sensor)', k: 'u', p: [82, 0, ZB + 110], dy: -18, dx: -tepi(host, 46) }, { t: 'Controller', p: [150, 56, 60], dy: 34, dx: 6 }],
    nilai: (p) => { const s = simulasi(p), i = di(p); return p.m ? [['Suhu y', koma(s.y[i], 3)], ['Pemanas u', koma(s.u[i], 2)], ['Error Tunak', koma(Math.abs(1 - s.y[s.y.length - 1]), 3)]] : [['Suhu y', koma(s.y[i], 3)], ['Pemanas', s.u[i] ? 'Menyala' : 'Mati'], ['Riak', `±${koma(s.riak, 3)}`], ['Hidup–Mati', `${s.ubah} kali`]]; },
    jalan: { nama: 'Jalankan Oven', detik(p, dt) { p.t += dt; p.s = (p.s + dt * 26) % (XR - XL); if (p.t >= TMAKS) p.t = 0; } },
    atas: tombol('Strategi kendali', 'mode', ['On–Off', 'Proporsional']), bawah: gr.html, ...rangkai(kel, gr),
    ket: 'Model yang sama dengan Animasi 5: K = 2, τ = 3 s, suhu dinyatakan sebagai kelipatan setpoint. On–off: pemanas menyala penuh atau mati, sehingga suhu bergelombang selebar histeresis. Proporsional: pemanas meredup mendekati setpoint, suhu tenang, tetapi tersisa error tunak.',
  });
}

export const pasang = pilihan({ oven });
