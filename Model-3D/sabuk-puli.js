/**
 * Peraga 3D: transmisi sabuk terbuka dua puli (Pemodelan CAD, Modul 11, Gambar 6 kanan dan Tugas 5).
 * Sumbu puli = Z, puli penggerak di titik asal, puli yang digerakkan di (C, 0). Panjang sabuk = Persamaan (5).
 */
import { T, RAD, PUTAR, logam, kuning, bajaHitam, karet, ABU, koma, ekstrusi, persegi, putaran, silinder, pasangPeraga } from './mesin.js';

const N1 = 1450, LEBAR = 18, TEBAL = 3.2, DASAR = 16, SUMBU = DASAR + 4;     // tinggi alas puli di atas meja

/** Bentuk puli: pelek, bobot berlubang, dan naf berlubang poros + alur pasak. */
export function bentukPuli(r, poros = 9, lubang = 5) {
  const s = new T.Shape(); s.absarc(0, 0, r - 0.4, 0, PUTAR, false);
  const l = new T.Path(); l.absarc(0, 0, poros, 0, PUTAR, true); s.holes.push(l);
  const naf = poros + 7, bibir = Math.max(3.4, r * 0.07), dalam = r - bibir, rl = (dalam - naf) * 0.36;
  if (rl > 2.2) for (let i = 0; i < lubang; i++) { const a = i / lubang * PUTAR, h = new T.Path(); h.absarc((naf + dalam) / 2 * Math.cos(a), (naf + dalam) / 2 * Math.sin(a), Math.min(rl, (naf + dalam) / 2 * Math.sin(Math.PI / lubang) * 0.72), 0, PUTAR, true); s.holes.push(h); }
  const web = ekstrusi(s, LEBAR * 0.4, 0, 48); web.translate(0, 0, LEBAR * 0.3);
  const pelek = putaran([[dalam, 0], [r + 2.6, 0], [r + 2.6, 1.6], [r, 2.2], [r, LEBAR - 2.2], [r + 2.6, LEBAR - 1.6], [r + 2.6, LEBAR], [dalam, LEBAR], [dalam, 0]], false, 96);
  const nafG = putaran([[poros, -1], [naf, -1], [naf, LEBAR + 1], [poros, LEBAR + 1], [poros, -1]]);
  return [web, pelek, nafG];
}
/** Loop sabuk terbuka: jalur dalam menempel puli r1 di (0,0) dan r2 di (C,0), ditebalkan ke luar. */
export function bentukSabuk(r1, r2, C, lebar, tebal) {
  const b = Math.asin((r2 - r1) / C), jalur = (p, e, balik) => {
    const a = Math.PI / 2 + b;
    if (!balik) { p.absarc(0, 0, r1 + e, a, PUTAR - a, false); p.absarc(C, 0, r2 + e, -a, a, false); }
    else { p.absarc(C, 0, r2 + e, a, -a, true); p.absarc(0, 0, r1 + e, -a, a - PUTAR, true); }
  };
  const s = new T.Shape(); jalur(s, tebal, false); s.closePath(); const h = new T.Path(); jalur(h, 0.05, true); h.closePath(); s.holes.push(h);
  return ekstrusi(s, lebar, 0, 64);
}
/** Titik dan arah pada jalur sabuk untuk panjang busur s (mulai titik singgung atas puli 1, berlawanan jarum jam). */
export function titikSabuk(r1, r2, C, s, e = 0) {
  const b = Math.asin((r2 - r1) / C), a = Math.PI / 2 + b, l = Math.sqrt(C * C - (r2 - r1) ** 2), k1 = r1 * (PUTAR - 2 * a), k2 = r2 * 2 * a, total = k1 + k2 + 2 * l;
  let x = ((s % total) + total) % total;
  if (x < k1) { const t = a + x / r1; return [(r1 + e) * Math.cos(t), (r1 + e) * Math.sin(t), t, total]; } x -= k1;
  if (x < l) { const f = x / l, q = [Math.cos(a), -Math.sin(a)]; return [(r1 + e) * q[0] + (C + (r2 - r1) * q[0]) * f, (r1 + e) * q[1] + (r2 - r1) * q[1] * f, -a, total]; } x -= l;
  if (x < k2) { const t = -a + x / r2; return [C + (r2 + e) * Math.cos(t), (r2 + e) * Math.sin(t), t, total]; } x -= k2;
  const f = x / l, q = [Math.cos(a), Math.sin(a)]; return [C + (r2 + e) * q[0] - (C + (r2 - r1) * q[0]) * f, (r2 + e) * q[1] - (r2 - r1) * q[1] * f, a, total];
}

export function pasang(host, opsi = {}) {
  const simbol = !!opsi.simbol, SZ = new T.Vector3(0, 0, 1);
  const abu = logam(ABU.terang, { roughness: 0.32 }), web1 = logam(ABU.sedang, { mm: true }), cat = kuning(), catMm = kuning({ mm: true }), hitam = bajaHitam(), baja = logam(ABU.terang, { roughness: 0.2 });
  const puli = (m, w) => [new T.Mesh(new T.BufferGeometry(), w), new T.Mesh(new T.BufferGeometry(), m), new T.Mesh(new T.BufferGeometry(), m), new T.Mesh(silinder(8.9, -6, LEBAR + 16, 0.8), baja), new T.Mesh(ekstrusi(persegi(-2.2, 6.5, 4.4, 5), LEBAR + 3, 0.3), hitam)];
  const p1 = puli(abu, web1), p2 = puli(cat, catMm), sabuk = new T.Mesh(new T.BufferGeometry(), karet());
  const tanda = Array.from({ length: 3 }, () => { const m = new T.Mesh(ekstrusi(persegi(0, -5, 0.5, 10), LEBAR - 5, 0), new T.MeshStandardMaterial({ color: 0xf2f2f2, metalness: 0, roughness: 0.7 })); return m; });
  const kaki = () => [new T.Mesh(ekstrusi(persegi(-24, -24, 48, 48, [[-17, -17, 3], [17, -17, 3], [17, 17, 3], [-17, 17, 3]]), 9, 0.8), hitam), new T.Mesh(putaran([[0, 9], [17, 9], [15, DASAR], [0, DASAR]]), hitam), ...[[-17, -17], [17, -17], [17, 17], [-17, 17]].map(([x, y]) => { const m = new T.Mesh(putaran([[5, 9], [5, 12.4], [4.6, 13], [2.6, 13], [2.6, 10.6], [0, 10.6]]), baja); m.position.set(x, y, 0); return m; })];
  const ganti = (m, g) => { m.geometry.dispose(); m.geometry = g; };
  let kunci = '';
  const hitung = (p) => ({ L: 2 * p.C + Math.PI * (p.D1 + p.D2) / 2 + (p.D2 - p.D1) ** 2 / (4 * p.C), i: p.D2 / p.D1, lilit: 180 - 2 * Math.asin((p.D2 - p.D1) / (2 * p.C)) / RAD });
  return pasangPeraga(host, opsi, {
    aria: 'Peraga 3D transmisi sabuk terbuka dua puli',
    p: { D1: 75, D2: 150, C: 250, th: 20 },
    geseran: [{ n: 'D1', label: 'Puli Penggerak D₁', min: 40, max: 120, langkah: 1, teks: (v) => `${Math.round(v)} mm` }, { n: 'D2', label: 'Puli Digerakkan D₂', min: 80, max: 240, langkah: 1, teks: (v) => `${Math.round(v)} mm` }, { n: 'C', label: 'Jarak Pusat C', min: 150, max: 400, langkah: 1, teks: (v) => `${Math.round(v)} mm` }, { n: 'th', min: -1e6, max: 1e6, langkah: 1 }],
    rem(p) { p.C = Math.max(p.C, Math.ceil((p.D1 + p.D2) / 2 + 12)); },
    skala: { th: 0.65 },
    benda: [
      { id: 'kaki1', nama: 'Dudukan Puli Penggerak', info: 'grounded', mesh: kaki() },
      { id: 'kaki2', nama: 'Dudukan Puli Digerakkan', mesh: kaki(), pose: (p, pos) => pos.set(p.C, 0, 0) },
      { id: 'p1', nama: 'Puli Penggerak', info: (p) => `⌀D₁ = ${Math.round(p.D1)} mm, n₁ = 1.450 rpm, Revolute`, mesh: p1, dof: ['th'], pose: (p, pos, k) => { pos.set(0, 0, SUMBU); k.setFromAxisAngle(SZ, p.th * RAD); } },
      { id: 'p2', nama: 'Puli Digerakkan', info: (p) => `⌀D₂ = ${Math.round(p.D2)} mm, n₂ = ${koma(N1 / hitung(p).i, 0)} rpm, Revolute`, mesh: p2, dof: simbol ? [] : ['C'], pose: (p, pos, k) => { pos.set(p.C, 0, SUMBU); k.setFromAxisAngle(SZ, p.th * RAD * p.D1 / p.D2); } },
      { id: 'sabuk', nama: 'Sabuk', info: (p) => `L = ${koma(hitung(p).L, 2)} mm`, mesh: [sabuk], pose: (p, pos) => pos.set(0, 0, SUMBU + 2.6) },
      ...tanda.map((m, i) => ({ id: `t${i}`, nama: 'Sabuk', mesh: [m], pose: (p, pos, k) => { const r1 = p.D1 / 2, r2 = p.D2 / 2, tot = titikSabuk(r1, r2, p.C, 0)[3], [x, y, a] = titikSabuk(r1, r2, p.C, p.th * RAD * r1 + tot * i / 3, TEBAL - 0.25); pos.set(x, y, SUMBU + 5); k.setFromAxisAngle(SZ, a); } })),
    ],
    susun(p) {
      const k = [p.D1, p.D2, p.C].map((v) => v.toFixed(2)); if (k.join() === kunci) return; const lama = kunci.split(','); kunci = k.join();
      if (lama[0] !== k[0]) bentukPuli(p.D1 / 2, 9, p.D1 > 60 ? 4 : 0).forEach((g, i) => ganti(p1[i], g));
      if (lama[1] !== k[1]) bentukPuli(p.D2 / 2, 9, 5).forEach((g, i) => ganti(p2[i], g));
      ganti(sabuk, bentukSabuk(p.D1 / 2, p.D2 / 2, p.C, LEBAR - 5.2, TEBAL));
    },
    batas: (p) => { const y = Math.max(p.D1, p.D2) / 2 + 6; return { min: [-p.D1 / 2 - 6, -y - 22, 0], max: [p.C + p.D2 / 2 + 6, y, 44] }; },
    garis(p, G) {
      const z = SUMBU + LEBAR + 11, y = -Math.max(p.D1, p.D2) / 2 - 18;
      G.ukur([0, 0, z], [p.C, 0, z], [0, y, 0]);
      const a = 0.9; G.panah([-Math.cos(a) * p.D1 / 2, -Math.sin(a) * p.D1 / 2, z], [Math.cos(a) * p.D1 / 2, Math.sin(a) * p.D1 / 2, z], [Math.sin(a), -Math.cos(a), 0], 'p'); G.panah([Math.cos(a) * p.D1 / 2, Math.sin(a) * p.D1 / 2, z], [-Math.cos(a) * p.D1 / 2, -Math.sin(a) * p.D1 / 2, z], [Math.sin(a), -Math.cos(a), 0], 'p');
      G.panah([p.C - Math.cos(a) * p.D2 / 2, -Math.sin(a) * p.D2 / 2, z], [p.C + Math.cos(a) * p.D2 / 2, Math.sin(a) * p.D2 / 2, z], [Math.sin(a), -Math.cos(a), 0]); G.panah([p.C + Math.cos(a) * p.D2 / 2, Math.sin(a) * p.D2 / 2, z], [p.C - Math.cos(a) * p.D2 / 2, -Math.sin(a) * p.D2 / 2, z], [Math.sin(a), -Math.cos(a), 0]);
    },
    label(p) {
      const z = SUMBU + LEBAR + 11, y = -Math.max(p.D1, p.D2) / 2 - 18, h = hitung(p), n = (s, v) => (simbol ? s : `${s} = ${v}`);
      return [{ t: n('C', Math.round(p.C)), k: 'u', p: [p.C / 2, y, z] }, { t: n('øD₁', Math.round(p.D1)), p: [0, 0, z], dy: -16, dx: -10 }, { t: n('øD₂', Math.round(p.D2)), k: 'u', p: [p.C, 0, z], dy: -18, dx: -14 }, { t: n('L', koma(h.L, 2)), p: [p.C * 0.45, (p.D1 + p.D2) / 4 + 6, SUMBU + LEBAR], dy: -16 }];
    },
    nilai: (p) => { const h = hitung(p); return [['L', `${koma(h.L, 2)} mm`], ['i = D₂/D₁', koma(h.i, 2)], ['n₂', `${koma(N1 / h.i, 0)} rpm`], ['Lilit Puli 1', `${koma(h.lilit, 1)}°`, h.lilit < 120 ? 'awas' : '']]; },
    ket: simbol ? 'Sabuk = dua busur lilit dan dua garis singgung luar. Tahan puli lalu putar untuk melihat arah geraknya. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Tahan puli abu-abu lalu putar: puli kuning ikut berputar lebih lambat sesuai i. Tarik puli kuning untuk mengubah jarak pusat C; panjang sabuk L dan sudut lilit langsung menyesuaikan.',
    jalan: { nama: 'Putar Otomatis', detik(p, dt) { p.th += 110 * dt; } },
  });
}
