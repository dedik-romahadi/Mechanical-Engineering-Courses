/**
 * Peraga 3D Pemodelan CAD Modul 10: bahu berfillet, pelat berusuk, pelat tiga lubang, kantilever tinggi minimum, substitusi material,
 * profil I dan persegi panjang ber-I sama, serta braket L iteratif. Ukuran mengikuti Gambar 2–7 (mm). opsi.simbol = gambar acuan tugas (hanya huruf).
 */
import { T, PUTAR, koma as komaD, ribuan as ribuanD, ekstrusi, persegi, poligon, kuning, baja, kaca, mesh, ganti, gabung, buangTutup, peraga, pilihan } from './benda.js';
// nilai yang memang bulat ditulis tanpa desimal nol; hasil pembulatan (mis. 119,0) tetap berdesimal
const utuh = (v, d) => (Math.abs(v - Math.round(v)) < 1e-6 ? 0 : d), koma = (v, d) => komaD(v, utuh(v, d)), ribuan = (v, d = 0) => ribuanD(v, utuh(v, d));

const mm = (v) => `${Math.round(v)} mm`, singkat = (v, d = 1) => koma(v, d).replace(/,0+$/, ''), setengah = (v) => `${singkat(v)} mm`, MPa = (v) => `${koma(v, 1)} MPa`, gram = (v) => `${ribuan(v, 1)} g`;
const newton = (v) => `${ribuan(v, 0)} N`, mm4 = (v) => `${ribuan(v, 0)} mm⁴`, RHO = 7.85e-3, E = 210000, IZIN = 125;
const HURUF = 'Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.';
const merahPanas = () => kaca(0xff4a3d, 0.6, { roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
/** Bentuk (x, z) ditebalkan w searah Y mulai y0; bentuk (y, z) ditebalkan w searah X mulai x0. */
const tebalY = (s, w, y0 = 0, b = 0, ruas = 40) => { const g = ekstrusi(s, w, b, ruas); g.rotateX(Math.PI / 2); g.translate(0, y0 + w, 0); return g; };
const tebalX = (s, w, x0 = 0, b = 0, ruas = 64) => { const g = ekstrusi(s, w, b, ruas); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); g.translate(x0, 0, 0); return g; };
/** Busur titik di sekitar (cx, cz) dari sudut a ke b (radian). */
const busur = (cx, cz, r, a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + r * Math.cos(t), cz + r * Math.sin(t)]; });
/** Dinding jepit di x ≤ 0 setinggi z0…z1, selebar y0…y1. */
const dinding = (y0, y1, z0, z1) => { const g = ekstrusi(persegi(-14, y0, 14, y1 - y0), z1 - z0, 0.8); g.translate(0, 0, z0); return g; };
const bahanDinding = () => baja({ mm: false, color: 0x77777a, metalness: 0.35, roughness: 0.7 });
/** Panah gaya F menunjuk ke bawah dan berujung di (x, y, z). */
const gayaTurun = (G, x, y, z, p = 26) => { for (const d of [-0.35, 0, 0.35]) G.ruas([x + d, y, z + p], [x + d, y, z + 1], 'u'); G.panah([x, y, z + p], [x, y, z + 0.6], [1, 0, 0], 'u', 6); };

/* Gambar 2: bahu bertingkat berfillet dan faktor konsentrasi tegangan. */
function bahu(host, opsi) {
  const L1 = 35, L2 = 32.5, d = 20, B = 12, badan = mesh(null, baja()), jepit = mesh(null, bahanDinding()), panas = mesh(null, merahPanas(), false), K = (p) => 1 + 0.5 * Math.sqrt(p.h / p.r);
  /** Busur fillet atas dari kaki (batang tipis) ke bahu; bila r > h busur berakhir di tepi bahu. */
  const lengkung = (p) => { const cz = d / 2 + p.r, a = p.r > p.h ? Math.PI + Math.asin((p.r - p.h) / p.r) : Math.PI; return busur(L1 + p.r, cz, p.r, 1.5 * Math.PI, a, 24); };
  const cermin = (t) => t.map(([x, z]) => [x, -z]).reverse();
  const profil = (p) => { const D = d / 2 + p.h, f = lengkung(p), atas = [[L1 + L2, d / 2], ...f, ...(p.r < p.h ? [[L1, D]] : []), [0, D]]; return poligon([...cermin(atas), ...atas]); };
  return peraga(host, opsi, {
    aria: 'Peraga 3D bahu bertingkat dengan fillet yang radiusnya dapat diubah', p: { r: 2, h: 5, s: 90 },
    geseran: [{ n: 'r', label: 'Radius Fillet r', min: 0.5, max: 10, langkah: 0.5, teks: setengah }, { n: 'h', label: 'Tinggi Bahu h', min: 2, max: 10, langkah: 1, teks: mm }, { n: 's', label: 'Tegangan σ Nominal', min: 40, max: 160, langkah: 5, teks: (v) => `${Math.round(v)} MPa` }],
    benda: [
      { id: 'badan', nama: 'Batang Bertingkat', info: (p) => `D = ${singkat(d + 2 * p.h)}, d = ${d}, r = ${singkat(p.r)} mm`, mesh: [badan] },
      { id: 'jepit', nama: 'Jepit (Fixed)', info: 'ujung tebal ditahan penuh', mesh: [jepit] },
      { id: 'panas', nama: 'Daerah Kritis Kaki Fillet', info: (p) => `σ maks = ${MPa(K(p) * p.s)}`, mesh: [panas] },
    ],
    susun(p) {
      ganti(badan, [p.r, p.h], () => tebalY(profil(p), B, 0, 0.25)); ganti(jepit, [1], () => dinding(-6, B + 6, -26, 26));
      panas.material.opacity = Math.max(0.12, Math.min(0.8, (K(p) - 1) / 1.6));
      ganti(panas, [p.r, p.h], () => { const f = lengkung(p), e = 1.6, cx = L1 + p.r, cz = d / 2 + p.r, luar = f.map(([x, z]) => [cx + (x - cx) * (1 + e / p.r), cz + (z - cz) * (1 + e / p.r)]), a = poligon([...f, ...luar.reverse()]), b = poligon([...f.map(([x, z]) => [x, -z]), ...luar.map(([x, z]) => [x, -z])]); return gabung([tebalY(a, B + 0.3, -0.15), tebalY(b, B + 0.3, -0.15)]); });
    },
    arah: { iso: [0.35, -1, 0.42] }, batas: () => ({ min: [-14, -14, -28], max: [84, 18, 40] }), batasTetap: true, lantai: -26.4,
    garis(p, G) { gayaTurun(G, L1 + L2 - 4, B / 2, d / 2, 18); G.putus([0, -0.4, 0], [L1 + L2 + 6, -0.4, 0], 'a', 22); },
    ukuran: (p) => { const D = d / 2 + p.h; return [[[L1 + L2, 0, -d / 2], [L1 + L2, 0, d / 2], [8, 0, 0], `d = ${d}`, { dx: 24 }], [[8, 0, -D], [8, 0, D], [0, -7, 0], `D = ${singkat(d + 2 * p.h)}`, { dx: 4 }]]; },
    label: (p) => [{ t: `r = ${singkat(p.r)}`, p: [L1 + 0.3 * p.r, 0, d / 2 + 0.3 * p.r], dx: 26, dy: -16 }, { t: 'F', k: 'u', p: [L1 + L2 - 4, B / 2, d / 2 + 18], dx: 12 }],
    nilai: (p) => [['Kₜ', koma(K(p), 2)], ['σ Maks = Kₜ·σ Nominal', MPa(K(p) * p.s)], ['SF = 250/σ Maks', koma(250 / (K(p) * p.s), 2)]],
    ket: 'Geser r: warna merah di kaki fillet memudar karena Kₜ turun, sedangkan σ nominal tetap. Dengan h = 5 mm dan σ nominal 90 MPa, cari r terkecil yang memberi SF ≥ 2.',
  });
}

const Igab = (b, t, tr, hr) => { const a1 = b * t, a2 = tr * hr, y1 = t / 2, y2 = t + hr / 2, yb = (a1 * y1 + a2 * y2) / (a1 + a2); return { yb, I: b * t ** 3 / 12 + a1 * (y1 - yb) ** 2 + tr * hr ** 3 / 12 + a2 * (y2 - yb) ** 2 }; };
/* Gambar 3 dan Tugas 2: pelat dengan rusuk segitiga di tepi y = 0. */
function rusuk(host, opsi, simbol) {
  const pelat = mesh(null, baja()), rib = mesh(null, kuning({ mm: true })), V = (p) => p.a * p.b * p.t + 0.5 * p.r1 * p.r2 * p.tr, I = (p) => Igab(p.b, p.t, p.tr, p.r2);
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat dengan rusuk segitiga', p: simbol ? { a: 110, b: 80, t: 10, r1: 45, r2: 40, tr: 8 } : { a: 90, b: 70, t: 8, r1: 35, r2: 30, tr: 6 }, lantai: 0, simbolDiam: true,
    geseran: simbol ? [] : [{ n: 'r2', label: 'Kaki Tegak r₂', min: 5, max: 45, langkah: 1, teks: mm }, { n: 'r1', label: 'Kaki Mendatar r₁', min: 10, max: 80, langkah: 1, teks: mm }, { n: 'tr', label: 'Tebal Rusuk', min: 2, max: 14, langkah: 1, teks: mm }, { n: 't', label: 'Tebal Pelat t', min: 4, max: 16, langkah: 1, teks: mm }],
    benda: [
      { id: 'pelat', nama: 'Pelat (Pad)', info: (p) => `${p.a} × ${p.b} × ${Math.round(p.t)} mm`, mesh: [pelat] },
      { id: 'rib', nama: 'Rusuk Segitiga', info: (p) => `½ × ${Math.round(p.r1)} × ${Math.round(p.r2)} × ${Math.round(p.tr)} = ${ribuan(0.5 * p.r1 * p.r2 * p.tr, 1).replace(',0', '')} mm³`, mesh: [rib] },
    ],
    susun(p) { ganti(pelat, [p.a, p.b, p.t], () => ekstrusi(persegi(0, 0, p.a, p.b), p.t, 0.3)); ganti(rib, [p.r1, p.r2, p.tr, p.t], () => tebalY(poligon([[0, p.t], [p.r1, p.t], [0, p.t + p.r2]]), p.tr)); },
    arah: { iso: [-0.6, -1, 0.72] }, batas: () => (simbol ? { min: [-16, -14, 0], max: [124, 82, 56] } : { min: [-16, -14, 0], max: [104, 76, 62] }), batasTetap: true,
    garis(p, G) { if (simbol) return; const z = I(p).yb; G.putus([-0.4, -8, z], [-0.4, p.b + 6, z], 'm', 26); },
    ukuran: (p) => [[[0, 0, 0], [p.a, 0, 0], [0, -9, 0], simbol ? 'a' : `a = ${p.a}`, { dy: 14 }], [[p.a, 0, p.t], [p.a, p.b, p.t], [9, 0, 0], simbol ? 'b' : `b = ${p.b}`, { dx: simbol ? 10 : 22, dy: -10 }], [[0, 0, 0], [0, 0, p.t], [-9, 0, 0], simbol ? 't' : `t = ${Math.round(p.t)}`, { dx: simbol ? -12 : -26, dy: 4 }], [[0, 0, p.t], [0, 0, p.t + p.r2], [-9, 0, 0], simbol ? 'r₂' : `r₂ = ${Math.round(p.r2)}`, { dx: simbol ? -12 : -26 }]],
    label: (p) => [{ t: simbol ? 'r₁' : `r₁ = ${Math.round(p.r1)}`, k: 'u', p: [p.r1 * 0.72, 0, p.t], dx: 10, dy: 12 }, { t: simbol ? 'tᵣ' : `tᵣ = ${Math.round(p.tr)}`, k: 'u', p: [0, p.tr / 2, p.t + p.r2], dy: -16 }, ...(simbol ? [] : [{ t: 'Sumbu Netral', p: [0, p.b + 6, I(p).yb], dx: -10, dy: -14 }])],
    nilai: (p) => [['V Persamaan (2)', `${ribuan(V(p), 1).replace(',0', '')} mm³`], ['I di x = 0', mm4(I(p).I)], ['I/I Pelat Polos', `${koma(I(p).I / (p.b * p.t ** 3 / 12), 1)}×`]],
    ket: simbol ? `Rusuk kuning disketsa di bidang XZ (y = 0) dengan kaki di muka atas pelat, lalu Pad masuk ke arah pelat. ${HURUF}`
      : 'Tinggikan r₂ dan perhatikan garis putus-putus sumbu netral naik: I melonjak, volume hampir tetap. Bandingkan dengan menebalkan pelat dari 8 menjadi 16 mm yang menggandakan volume.',
  });
}

/* Gambar 4 dan Tugas 3: pelat tiga lubang LinearPattern. */
function lubang(host, opsi, simbol) {
  const pelat = mesh(null, baja()), induk = mesh(null, kuning()), panas = mesh(null, merahPanas(), false), pusat = (p) => [0.25, 0.5, 0.75].map((f) => [f * p.a, p.b / 2]), Kt = (x) => 3 - 3.13 * x + 3.66 * x * x - 1.53 * x ** 3;
  const m0 = (p) => RHO * p.a * p.b * p.t, m = (p) => RHO * (p.a * p.b * p.t - 3 * Math.PI * p.d ** 2 * p.t / 4), s = (p) => Kt(p.d / p.b) * p.F / ((p.b - p.d) * p.t);
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat dengan tiga lubang penghemat massa yang ditarik gaya F', p: simbol ? { a: 125, b: 60, t: 8, d: 14, F: 0 } : { a: 110, b: 70, t: 10, d: 15, F: 12000 }, lantai: 0, simbolDiam: true,
    geseran: simbol ? [] : [{ n: 'd', label: 'Diameter Lubang d', min: 5, max: 25, langkah: 1, teks: mm }, { n: 't', label: 'Tebal Pelat t', min: 4, max: 16, langkah: 1, teks: mm }, { n: 'F', label: 'Gaya Tarik F', min: 2000, max: 30000, langkah: 500, teks: newton }],
    benda: [
      { id: 'pelat', nama: 'Pelat Berlubang', info: (p) => `${p.a} × ${p.b} × ${Math.round(p.t)} mm; hemat ${koma(100 * (1 - m(p) / m0(p)), 1)} % massa`, mesh: [pelat] },
      { id: 'induk', nama: 'Lubang Induk (Pocket)', info: 'di (a/4, b/2); LinearPattern menyalinnya searah X', mesh: [induk] },
      { id: 'panas', nama: 'Tepi Lubang Bertegangan Puncak', info: (p) => `σ maks = ${MPa(s(p))}`, mesh: [panas], tampil: () => !simbol },
    ],
    susun(p) {
      ganti(pelat, [p.a, p.b, p.t, p.d], () => ekstrusi(persegi(0, 0, p.a, p.b, pusat(p).map((c) => [...c, p.d / 2])), p.t, 0.4, 64));
      ganti(induk, [p.d, p.t, p.a, p.b], () => { const R = p.d / 2, g = ekstrusi(poligon(busur(...pusat(p)[0], R + 1.4, 0, PUTAR, 64).slice(0, -1), [[...pusat(p)[0], R]]), 0.5, 0, 64); g.translate(0, 0, p.t); return g; });
      panas.material.opacity = Math.max(0.12, Math.min(0.8, s(p) / 180));
      ganti(panas, [p.d, p.t, p.a, p.b, simbol], () => { const R = p.d / 2, u = 0.6; return gabung(pusat(p).flatMap(([x, y], i) => [Math.PI / 2, -Math.PI / 2].map((a) => { const r0 = R + (i ? 0.05 : 1.45), g = ekstrusi(poligon([...busur(x, y, r0, a - u, a + u), ...busur(x, y, r0 + 2.6, a + u, a - u)]), 0.35); g.translate(0, 0, p.t); return g; }))); });
    },
    arah: { iso: [0.45, -1, 1.05] }, batas: () => (simbol ? { min: [-6, -14, 0], max: [140, 64, 14] } : { min: [-30, -14, 0], max: [156, 74, 22] }), batasTetap: true,
    garis(p, G) {
      const y = p.b / 2, z = p.t / 2; G.putus([p.a / 8, y, p.t + 0.6], [7 * p.a / 8, y, p.t + 0.6], 'a', 24); if (simbol) return;
      G.panah([-3, y, z], [-24, y, z], [0, 1, 0], 'u', 6); G.panah([p.a + 3, y, z], [p.a + 24, y, z], [0, 1, 0], 'u', 6);
    },
    ukuran: (p) => [[[0, 0, 0], [p.a, 0, 0], [0, -9, 0], simbol ? 'a' : `a = ${p.a}`, { dy: 14 }], [[p.a, 0, 0], [p.a, p.b, 0], [simbol ? 9 : 31, 0, 0], simbol ? 'b' : `b = ${p.b}`, { dx: simbol ? 12 : 24, dy: 10 }], [[0, 0, 0], [0, 0, p.t], [-6, 0, 0], simbol ? 't' : `t = ${Math.round(p.t)}`, { dx: simbol ? -10 : -24 }]],
    label: (p) => [{ t: simbol ? 'ød' : `ød = ${Math.round(p.d)}`, k: 'u', p: [p.a / 4, p.b / 2 + p.d / 2 + 2, p.t], dy: -16 }, ...(simbol ? [] : [{ t: 'F', k: 'u', p: [-24, p.b / 2, p.t / 2], dy: -14 }, { t: 'F', k: 'u', p: [p.a + 24, p.b / 2, p.t / 2], dy: -14 }])],
    nilai: (p) => [['Massa Persamaan (4)', gram(m(p))], ['Hemat Massa', `${koma(100 * (1 - m(p) / m0(p)), 1)} %`], ['σ Maks di Tepi Lubang', MPa(s(p))]],
    ket: simbol ? `Hanya lubang induk bercincin kuning yang disketsa; dua lubang lain hasil LinearPattern searah X. ${HURUF}`
      : 'Besarkan d: massa turun, tetapi warna merah di tepi lubang menguat karena luas neto berkurang. Tegangan puncak terletak di tepi yang tegak lurus arah tarik, bukan di arah F.',
  });
}

/* Persamaan (3) dan Tugas 1: kantilever dengan tinggi minimum dari tegangan izin. */
function kantilever(host, opsi, simbol) {
  const balok = mesh(null, baja()), jepit = mesh(null, bahanDinding()), muka = mesh(null, kuning({ mm: true })), panas = mesh(null, merahPanas(), false), hq = (p) => (simbol ? p.h : Math.sqrt(6 * p.F * p.L / (p.b * p.s))), hp = (p) => Math.ceil(hq(p) - 1e-9);
  const sig = (p) => 6 * p.F * p.L / (p.b * hp(p) ** 2), del = (p) => 4 * p.F * p.L ** 3 / (E * p.b * hp(p) ** 3);
  return peraga(host, opsi, {
    aria: 'Peraga 3D kantilever yang tingginya mengikuti tegangan izin', p: simbol ? { L: 200, b: 24, h: 34, F: 0, s: 1 } : { F: 800, L: 240, b: 20, s: 125 }, simbolDiam: true,
    geseran: simbol ? [] : [{ n: 'F', label: 'Beban Ujung F', min: 100, max: 2000, langkah: 50, teks: newton }, { n: 'L', label: 'Panjang L', min: 120, max: 300, langkah: 5, teks: mm }, { n: 'b', label: 'Lebar b', min: 10, max: 40, langkah: 1, teks: mm }, { n: 's', label: 'Tegangan Izin', min: 60, max: 200, langkah: 5, teks: (v) => `${Math.round(v)} MPa` }],
    benda: [
      { id: 'balok', nama: 'Kantilever b × h', info: (p) => `${Math.round(p.b)} × ${koma(hq(p), 2)} mm, panjang ${Math.round(p.L)} mm`, mesh: [balok] },
      { id: 'muka', nama: 'Sketch Penampang', info: (p) => `tinggi minimum ${koma(hq(p), 3)} mm`, mesh: [muka] },
      { id: 'jepit', nama: 'Jepit (Fixed)', info: 'momen terbesar F·L bekerja di sini', mesh: [jepit] },
      { id: 'panas', nama: 'Serat Terluar di Jepitan', info: 'tegangan tepat sama dengan tegangan izin', mesh: [panas], tampil: () => !simbol },
    ],
    susun(p) {
      const h = hq(p), y0 = -p.b / 2, K = [p.L, p.b, h]; ganti(balok, K, () => tebalX(persegi(y0, 0, p.b, h), p.L, 0, 0.3)); ganti(muka, K, () => tebalX(persegi(y0, 0, p.b, h), 0.5, p.L));
      ganti(jepit, [simbol ? 1 : 0], () => dinding(-32, 32, -16, simbol ? 60 : 88)); ganti(panas, K, () => gabung([[0, h * 0.14], [h * 0.86, h * 0.14]].map(([z, q], i) => tebalX(persegi(y0 - 0.15, z - (i ? 0 : 0.15), p.b + 0.3, q + 0.15), 26, 0.2))));
    },
    arah: { iso: [0.62, -1, 0.5] }, batas: () => (simbol ? { min: [-14, -34, -18], max: [222, 32, 66] } : { min: [-14, -34, -18], max: [322, 32, 112] }), batasTetap: true, lantai: -16.4,
    garis(p, G) { gayaTurun(G, p.L - 5, 0, hq(p), 28); },
    ukuran: (p) => { const y = -p.b / 2, h = hq(p); return [[[0, y, 0], [p.L, y, 0], [0, -14, 0], simbol ? 'L' : `L = ${Math.round(p.L)}`, { dy: 14 }], [[p.L, y, 0], [p.L, -y, 0], [0, 0, -8], simbol ? 'b' : `b = ${Math.round(p.b)}`, { dx: simbol ? 6 : 18, dy: 12 }], [[p.L, -y, 0], [p.L, -y, h], [0, 9, 0], simbol ? 'h<sub>req</sub>' : `h = ${singkat(h)}`, { dx: simbol ? 24 : 30 }]]; },
    label: (p) => [{ t: 'F', k: 'u', p: [p.L - 5, 0, hq(p) + 28], dx: 14 }],
    nilai: (p) => [['h Minimum', `${singkat(hq(p), 3)} mm`], ['h Dipilih', `${hp(p)} mm`], ['σ pada h Dipilih', MPa(sig(p))], ['δ pada h Dipilih', `${koma(del(p), 3)} mm`]],
    ket: simbol ? `Penampang kuning b × h disketsa di bidang YZ lalu Pad sepanjang L; tingginya mengikuti sel Spreadsheet. ${HURUF}`
      : 'Tinggi balok langsung mengikuti Persamaan (3). Lipatgandakan F menjadi empat kali: h minimum hanya dua kali lipat karena bergantung pada akar beban.',
  });
}

const BAHAN = [['Titanium', 110000, 4.43e-3], ['Aluminium', 70000, 2.7e-3], ['Magnesium', 45000, 1.74e-3]];
/* Persamaan (5) dan Tugas 4: baja diganti material lain dengan kekakuan lentur sama. */
function material(host, opsi, simbol) {
  const L = 320, st = mesh(null, baja()), al = mesh(null, kuning({ mm: true })), jepit = mesh(null, bahanDinding()), dim = simbol ? 200 : L, jarak = 34;
  const hi = (p) => p.h * (E / BAHAN[p.m][1]) ** (1 / 3), I = (p) => p.b * p.h ** 3 / 12, del = (p) => p.F * dim ** 3 / (3 * E * I(p)), ms = (p) => RHO * L * p.b * p.h, mi = (p) => BAHAN[p.m][2] * L * p.b * hi(p);
  /** Balok setinggi h yang melendut menurut garis elastis kantilever; alasnya di z = 0 saat tanpa beban. */
  const lentur = (h, b, dl, y0) => { const w = (x) => -dl * (3 * x * x - x ** 3) / 2, n = 32, u = Array.from({ length: n + 1 }, (_, i) => i / n); return tebalY(poligon([...u.map((x) => [x * dim, w(x)]), ...u.map((x) => [x * dim, w(x) + h]).reverse()]), b, y0); };
  const y1 = (p) => -p.b - jarak / 2, y2 = jarak / 2;
  return peraga(host, opsi, {
    aria: 'Peraga 3D dua kantilever berbeda material dengan lendutan sama', p: simbol ? { h: 20, b: 26, m: 1, F: 0 } : { h: 12, b: 25, m: 1, F: 300 }, simbolDiam: true,
    geseran: simbol ? [] : [{ n: 'F', label: 'Beban Ujung F', min: 0, max: 600, langkah: 20, teks: newton }, { n: 'h', label: 'Tinggi Baja h', min: 10, max: 20, langkah: 0.5, teks: setengah }],
    benda: [
      { id: 'st', nama: 'Kantilever Baja', info: (p) => `h = ${singkat(p.h)} mm, massa ${gram(ms(p))}`, mesh: [st] },
      { id: 'al', nama: (p) => `Kantilever ${BAHAN[p.m][0]}`, info: (p) => `h = ${koma(hi(p), 1)} mm, massa ${gram(mi(p))}`, mesh: [al] },
      { id: 'jepit', nama: 'Jepit (Fixed)', info: 'kedua balok dijepit pada dinding yang sama', mesh: [jepit] },
    ],
    susun(p) { const dl = del(p); ganti(st, [p.h, p.b, dl], () => lentur(p.h, p.b, dl, y1(p))); ganti(al, [p.h, p.b, dl, p.m], () => lentur(hi(p), p.b, dl, y2)); ganti(jepit, [1], () => dinding(-62, 62, -22, 52)); },
    arah: { iso: [0.7, -1, 0.62] }, batas: () => (simbol ? { min: [-14, -64, -24], max: [242, 62, 78] } : { min: [-14, -64, -30], max: [384, 62, 92] }), batasTetap: true, lantai: -22.4,
    garis(p, G) { const dl = del(p); for (const [y, h] of [[y1(p), p.h], [y2, hi(p)]]) { if (p.F > 0 || simbol) gayaTurun(G, dim - 4, y + p.b / 2, h - dl, 26); if (dl > 0.3) { G.putus([0, y - 0.3, h], [dim, y - 0.3, h], 'a', 26); G.ruas([dim, y, h], [dim, y + p.b, h], 'a'); } } },
    ukuran: (p) => { const dl = del(p), h = hi(p); return [[[dim, y1(p) + p.b, -dl], [dim, y1(p) + p.b, p.h - dl], [10, 0, 0], simbol ? 'h' : `h = ${singkat(p.h)}`, { dx: simbol ? 12 : 0, dy: simbol ? 4 : 30 }], [[dim, y2 + p.b, -dl], [dim, y2 + p.b, h - dl], [10, 0, 0], simbol ? 'h<sub>Al</sub>' : `h = ${koma(h, 1)}`, { dx: simbol ? 18 : 2, dy: simbol ? 0 : 25 }], ...(simbol ? [[[0, y1(p), 0], [dim, y1(p), 0], [0, -14, 0], 'L', { dy: 14 }], [[dim, y1(p), 0], [dim, y1(p) + p.b, 0], [0, 0, -8], 'b', { dx: 8, dy: 14 }]] : [])]; },
    label: (p) => [{ t: 'Baja', p: [dim * 0.3, y1(p) + p.b / 2, p.h], dy: 12 }, { t: BAHAN[p.m][0], k: 'u', p: [dim * 0.62, y2 + p.b / 2, hi(p)], dy: -16 }],
    nilai: (p) => [['Massa Baja', gram(ms(p))], [`Massa ${BAHAN[p.m][0]}`, gram(mi(p))], ['δ Kedua Balok', `${koma(del(p), 2)} mm`]],
    atas: simbol ? '' : `<div class="baris"><span class="grup" role="group" aria-label="Material pengganti" data-pilih>${BAHAN.map(([t], i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`,
    perbarui(p, $) { for (const b of $('[data-pilih]')?.children || []) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === p.m)); },
    siap(api) { api.$('[data-pilih]')?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur({ m: Number(t.dataset.i) }); }); },
    ket: simbol ? `Kedua balok sama panjang dan sama lebar; hanya tingginya yang berbeda supaya kekakuan lenturnya sama. ${HURUF}`
      : 'Naikkan F: kedua balok melendut sama besar karena E·I dibuat sama, padahal massanya berbeda. Ganti materialnya dan lihat tinggi balok kuning menyesuaikan.',
  });
}

/* Gambar 6 dan Tugas 5: profil I dan persegi panjang selebar B dengan momen inersia sama. */
function profilI(host, opsi, simbol) {
  const badan = mesh(null, baja()), kotak = mesh(null, kuning({ mm: true })), P = simbol ? 60 : 100, I = (p) => (p.B * p.H ** 3 - (p.B - p.tw) * (p.H - 2 * p.tf) ** 3) / 12, A = (p) => p.B * p.H - (p.B - p.tw) * (p.H - 2 * p.tf), hR = (p) => Math.cbrt(12 * I(p) / p.B), xR = (p) => p.B / 2 + 26;
  const bentuk = ({ B, H, tf, tw }) => { const b = B / 2, h = H / 2, w = tw / 2, k = h - tf; return poligon([[-b, -h], [b, -h], [b, -k], [w, -k], [w, k], [b, k], [b, h], [-b, h], [-b, k], [-w, k], [-w, -k], [-b, -k]]); };
  return peraga(host, opsi, {
    aria: 'Peraga 3D batang profil I di samping persegi panjang yang momen inersianya sama', p: simbol ? { B: 60, H: 85, tf: 8, tw: 7 } : { B: 50, H: 90, tf: 6, tw: 5 }, lantai: 0, simbolDiam: true,
    geseran: simbol ? [] : [{ n: 'B', label: 'Lebar Sayap B', min: 30, max: 80, langkah: 1, teks: mm }, { n: 'H', label: 'Tinggi H', min: 40, max: 120, langkah: 1, teks: mm }, { n: 'tf', label: 'Tebal Sayap', min: 3, max: 12, langkah: 0.5, teks: setengah }, { n: 'tw', label: 'Tebal Badan', min: 3, max: 10, langkah: 0.5, teks: setengah }],
    benda: [
      { id: 'badan', nama: 'Profil I', info: (p) => `A = ${ribuan(A(p), 0)} mm², I = ${mm4(I(p))}`, mesh: [badan], pose: (p, pos) => pos.set(0, 0, p.H / 2) },
      { id: 'kotak', nama: 'Persegi Panjang Ber-I Sama', info: (p) => `${Math.round(p.B)} × ${koma(hR(p), 1)} mm, A = ${ribuan(p.B * hR(p), 0)} mm²`, mesh: [kotak], tampil: () => !simbol, pose: (p, pos) => pos.set(0, 0, p.H / 2) },
    ],
    susun(p) { ganti(badan, [p.B, p.H, p.tf, p.tw], () => tebalY(bentuk(p), P, 0, 0.3)); ganti(kotak, [p.B, hR(p)], () => tebalY(persegi(xR(p), -hR(p) / 2, p.B, hR(p)), P, 0, 0.3)); },
    arah: { iso: [0.42, -1, 0.42] }, batas: () => (simbol ? { min: [-42, -6, -10], max: [48, 60, 96] } : { min: [-62, -8, -8], max: [176, 100, 166] }), batasTetap: true,
    garis(p, G) { const z = p.H / 2; G.putus([-p.B / 2 - 8, -0.6, z], [(simbol ? p.B / 2 : xR(p) + p.B) + 8, -0.6, z], 'm', simbol ? 20 : 36); if (simbol) G.putus([0, -0.6, -2], [0, -0.6, p.H + 6], 'a', 20); },
    ukuran: (p) => { const b = p.B / 2, h = p.H, z = (p.H - hR(p)) / 2; return [[[-b, 0, h], [b, 0, h], [0, 0, 8], simbol ? 'B' : `B = ${Math.round(p.B)}`, { dy: -14, dx: simbol ? -22 : 0 }], [[-b, 0, 0], [-b, 0, h], [-8, 0, 0], simbol ? 'H' : `H = ${Math.round(p.H)}`, { dx: simbol ? -10 : -26, dy: simbol ? -26 : -22 }], ...(simbol ? [] : [[[xR(p) + p.B, 0, z], [xR(p) + p.B, 0, z + hR(p)], [9, 0, 0], `h = ${koma(hR(p), 1)}`, { dx: 28, dy: 18 }]])]; },
    label: (p) => [{ t: 'X', p: [(simbol ? p.B / 2 : xR(p) + p.B) + 8, 0, p.H / 2], dx: 10, dy: simbol ? 0 : -8 }, ...(simbol ? [{ t: 'Y', p: [0, 0, p.H + 6], dy: -10 }, { t: 't<sub>f</sub>', k: 'u', p: [p.B / 2, 0, p.H - p.tf / 2], dx: 18 }, { t: 't<sub>w</sub>', k: 'u', p: [p.tw / 2, 0, p.H / 4], dx: 18 }] : [])],
    nilai: (p) => [['I Persamaan (6)', mm4(I(p))], ['A Profil I', `${ribuan(A(p), 0)} mm²`], ['Massa Persegi Panjang', `${koma(p.B * hR(p) / A(p), 1)}×`]],
    ket: simbol ? `Profil berpusat di titik asal. Di FreeCAD sketsanya di bidang XY; di sini batang ditidurkan supaya penampangnya terbaca. ${HURUF}`
      : 'Balok kuning selalu sama kakunya dengan profil I. Tipiskan badan profil: I hampir tidak berubah karena sayap yang jauh dari sumbu X menyimpan sebagian besar momen inersia.',
  });
}

/* Gambar 7: braket L praktik terbimbing dari iterasi awal sampai aluminium. */
const TAL = 8 * Math.cbrt(3);
const LANGKAH = [['Awal', { t: 8, r: 2, hr: 0, d: 0 }], ['Fillet', { t: 8, r: 10, hr: 0, d: 0 }], ['Rusuk', { t: 8, r: 10, hr: 30, d: 0 }], ['Lubang', { t: 8, r: 10, hr: 30, d: 20 }], ['Aluminium', { t: TAL, r: 10, hr: 30, d: 20 }]];
/** Hasil FEM pada langkah praktik halaman: [t dibulatkan, r, hr, d, σ maks (MPa), δ maks (mm), massa (g)]. */
const FEM = [[8, 2, 0, 0, 188, 0.277, 532.4], [8, 6, 0, 0, 129.1, null, 535.1], [8, 10, 0, 0, 113, 0.23, 540.5], [8, 10, 30, 0, 144.6, 0.115, 568.4], [8, 10, 30, 15, 133.8, 0.134, 557.3], [8, 10, 30, 20, 164.2, 0.154, 548.7], [8, 10, 30, 25, 176.5, 0.184, 537.6], [12, 10, 30, 25, 87.7, 0.209, 255.4], [12, 10, 30, 20, 88.5, 0.173, 261.1]];
function braket(host, opsi) {
  const L = 100, H = 80, W = 50, KR = 40, TB = 5, ZL = 50, kaki = mesh(null, baja()), rib = mesh(null, kuning({ mm: true })), Al = (p) => p.t > 9, dalam = (p, u, v, a, b) => (1 - u / KR - v / p.hr) / (a / KR + b / p.hr);
  const alas = (r) => busur(r, r, r, 1.5 * Math.PI, Math.PI, 14);                                       // busur fillet sudut dalam pada koordinat (u, v) dari sudut
  /** Lintasan fillet rusuk–braket: [u, v, normal u, normal v, jari-jari] mulai ujung rusuk sampai puncaknya. */
  const lintasan = (p) => {
    const q = [], vm = Math.min(p.hr, p.d > 0 ? ZL - p.d / 2 - p.t : 1e9), n = 16; if (p.hr <= p.r + 0.5) return q;
    for (let i = 0; i <= n; i++) q.push([KR + (p.r - KR) * i / n, 0, 0, 1]); for (let i = 1; i <= 14; i++) { const a = Math.PI / 2 * i / 14; q.push([p.r - p.r * Math.sin(a), p.r - p.r * Math.cos(a), Math.sin(a), Math.cos(a)]); } for (let i = 1; i <= n; i++) q.push([0, p.r + (vm - p.r) * i / n, 1, 0]);
    return q.map(([u, v, a, b]) => [u, v, a, b, Math.max(0, Math.min(p.f, dalam(p, u, v, a, b)))]);
  };
  const volume = (p) => {
    let v = ((L + H - p.t) * p.t + (1 - Math.PI / 4) * p.r ** 2) * W - 2 * Math.PI / 4 * 81 * p.t - Math.PI / 4 * p.d ** 2 * p.t; const n = 400;
    if (p.hr > 0.5) { for (let i = 0; i < n; i++) { const u = (i + 0.5) * KR / n, dasar = u < p.r ? p.r - Math.sqrt(p.r ** 2 - (p.r - u) ** 2) : 0; v += TB * Math.max(0, p.hr * (1 - u / KR) - dasar) * KR / n; } const q = lintasan(p); for (let i = 1; i < q.length; i++) { const c = (q[i][4] + q[i - 1][4]) / 2; v += 2 * 1.08 * (1 - Math.PI / 4) * c * c * Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); } }
    return v;
  };
  const fem = (p) => FEM.find(([t, r, hr, d]) => t === Math.round(p.t) && Math.abs(r - p.r) < 0.01 && Math.abs(hr - p.hr) < 0.01 && Math.abs(d - p.d) < 0.01), massa = (p) => fem(p)?.[6] ?? volume(p) * (Al(p) ? 2.7e-3 : RHO);
  /** Sapuan fillet cekung jari-jari berubah di kedua sisi rusuk; (u, v) diukur dari sudut dalam (L − t, t). */
  const sapuan = (p) => {
    const q = lintasan(p), pos = [], nor = [], x0 = L - p.t, m = 8; if (!q.length || p.f <= 0) return null;
    for (const s of [1, -1]) {
      const titik = ([u, v, a, b, c], j) => { const t = Math.PI / 2 * j / m, dy = c * (1 - Math.sin(t)), n = c * (1 - Math.cos(t)); return [[x0 - u - a * n, W / 2 + s * (TB / 2 + dy), p.t + v + b * n], [-a * Math.cos(t), s * Math.sin(t), b * Math.cos(t)]]; };
      const tri = (...k) => { for (const [o, n] of s > 0 ? k : [k[0], k[2], k[1]]) { pos.push(...o); nor.push(...n); } };
      for (let i = 0; i < q.length - 1; i++) for (let j = 0; j < m; j++) { const A = titik(q[i], j), B = titik(q[i + 1], j), C = titik(q[i + 1], j + 1), D = titik(q[i], j + 1); tri(A, C, B); tri(A, D, C); }
      const z = q[q.length - 1]; if (z[4] > 0.05) { const o = [[x0 - z[0], W / 2 + s * TB / 2, p.t + z[1]], [0, 0, 1]]; for (let j = 0; j < m; j++) tri(o, [titik(z, j)[0], [0, 0, 1]], [titik(z, j + 1)[0], [0, 0, 1]]); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return gabung([g]);
  };
  return peraga(host, opsi, {
    aria: 'Peraga 3D braket L dari iterasi awal sampai versi aluminium', p: { ...LANGKAH[0][1], f: 5 }, lantai: 0,
    geseran: [{ n: 'r', label: 'Fillet r', min: 2, max: 10, langkah: 1, teks: mm }, { n: 'hr', label: 'Tinggi Rusuk hr', min: 0, max: 30, langkah: 1, teks: mm }, { n: 'd', label: 'Lubang Kaki Tegak d', min: 0, max: 25, langkah: 1, teks: mm }],
    benda: [
      { id: 'kaki', nama: 'Braket L (Pad 50)', info: (p) => `tebal ${singkat(p.t, 2)} mm, ${Al(p) ? 'aluminium' : 'baja'}, fillet r = ${Math.round(p.r)} mm`, mesh: [kaki] },
      { id: 'rib', nama: 'Rusuk (Pad 5 Simetris)', info: (p) => `kaki 40 × ${Math.round(p.hr)} mm dengan fillet 5 mm`, mesh: [rib], tampil: (p) => p.hr > 0.5 },
    ],
    susun(p) {
      const { t, r, d } = p, x0 = L - t;
      ganti(kaki, [t, r, d], () => gabung([
        buangTutup(ekstrusi(persegi(0, 0, x0 - r, W, [[L - 70, W / 4, 4.5], [L - 70, 3 * W / 4, 4.5]]), t, 0, 48), 0, x0 - r),
        buangTutup(buangTutup(tebalY(poligon([[x0 - r, 0], [L, 0], [L, t + r], ...alas(r).map(([u, v]) => [x0 - u, t + v]).reverse()]), W), 0, x0 - r), 2, t + r),
        buangTutup(tebalX(persegi(0, t + r, W, H - t - r, d > 0.5 ? [[W / 2, ZL, d / 2]] : []), t, x0), 2, t + r),
      ]));
      ganti(rib, [t, r, d, p.hr, p.f], () => {
        if (p.hr <= 0.5) return new T.BufferGeometry(); const z = d > 0.5 ? Math.min(p.hr, ZL - d / 2 - t) : p.hr, puncak = z < p.hr ? [[x0, t + z], [x0 - KR * (1 - z / p.hr), t + z]] : [[x0, t + p.hr]];
        const s = tebalY(poligon([[x0 - KR, t], [x0, t], ...puncak]), TB, W / 2 - TB / 2), f = sapuan(p); return f ? gabung([s, f]) : s;
      });
    },
    arah: { iso: [-0.62, -1, 0.72] }, batas: () => ({ min: [-20, -14, 0], max: [122, 56, 122] }), batasTetap: true,
    garis(p, G) { const x = L - p.t; for (const y of [W * 0.2, W * 0.5, W * 0.8]) G.panah([x - 26, y, H - 3], [x - 0.6, y, H - 3], [0, 0, 1], 'u', 5); },
    ukuran: () => [[[0, 0, 0], [L, 0, 0], [0, -9, 0], `${L}`, { dy: 14 }], [[0, 0, 0], [0, W, 0], [-9, 0, 0], `${W}`, { dx: -12, dy: 10 }], [[L, 0, 0], [L, 0, H], [9, 0, 0], `${H}`, { dx: 14 }]],
    label: (p) => [{ t: 'F = 900 N', k: 'u', p: [L - p.t - 26, W * 0.5, H - 3], dx: -16, dy: 20 }, { t: `r = ${Math.round(p.r)}`, p: [L - p.t - p.r * 0.3, 0, p.t + p.r * 0.3], dx: 6, dy: 24 }, ...(p.d > 0.5 ? [{ t: `ød = ${Math.round(p.d)}`, k: 'u', p: [L - p.t, W, ZL], dx: -42, dy: 34 }] : [])],
    nilai: (p) => { const f = fem(p), s = f && f[4]; return [[Al(p) ? 'Massa Aluminium' : 'Massa Baja', gram(massa(p))], ['σ Maks FEM', f ? `${singkat(s)} MPa` : 'Jalankan FEM'], ['δ Maks FEM', f ? (f[5] ? `${koma(f[5], 3)} mm` : '–') : 'Jalankan FEM'], ['SF', f ? koma((Al(p) ? 240 : 250) / s, 2) : '–']]; },
    atas: `<div class="baris"><span class="grup" role="group" aria-label="Iterasi braket" data-pilih>${LANGKAH.map(([t], i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`,
    perbarui(p, $) { [...($('[data-pilih]')?.children || [])].forEach((b, i) => b.setAttribute('aria-pressed', String(Object.entries(LANGKAH[i][1]).every(([k, v]) => Math.abs(p[k] - v) < 0.01)))); },
    siap(api) { api.$('[data-pilih]')?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur({ ...LANGKAH[Number(t.dataset.i)][1] }); }); },
    ket: 'Tekan tombol iterasi berurutan. Nilai σ dan δ adalah hasil FEM pada langkah praktik (mesh 4 mm), jadi hanya muncul pada kombinasi yang dihitung di sana; massa dihitung ulang untuk setiap ukuran.',
  });
}

export const pasang = pilihan({ bahu, rusuk, lubang, kantilever, material, profil: profilI, braket });
