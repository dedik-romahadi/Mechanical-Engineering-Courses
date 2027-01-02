/**
 * Peraga 3D Teknik Tenaga Listrik Modul 2 (komponen sistem): rantai komponen, generator sinkron, transformator, konduktor ACSR,
 * dan bay gardu induk 150 kV. Rumus dan angkanya mengikuti Persamaan (1), (3), (8), (9), Gambar 1–5, dan tabel modul.
 * Opsi untuk foto render: potong (konduktor dipotong rata), satu (hanya satu ukuran konduktor).
 */
import { T, PUTAR, koma, ribuan, mesh, ganti, peraga, pilihan, poligon, ekstrusi, bidangBanyak, tepi, ringkas, tombol, kelompok, BAHAN, gabung, pipa, batang, lapis, lentur, kawat, dus, balok, tabung, kerucut, sirip, keX, keY, geser, rakit, rangka, tiang, trafoDistribusi, trafoDaya, TRAFO_G, TRAFO_D, arester, phb, menaraKisi, rantai as rentengan } from './listrik.js';

const SQ3 = Math.sqrt(3), KUNING = 0xf2a900, MATI = 0x9b9ea3;
/** Penghantar: kuning bila bertegangan (atau sedang dibahas), abu-abu bila tidak. */
const nyala = (m, ya) => { m.material.color.setHex(ya ? KUNING : MATI); m.material.metalness = ya ? 0 : 0.85; };
const penghantar = (g) => mesh(g, BAHAN.kuning());

/* Gambar 1: rantai komponen dari pembangkit ke beban, dua baris seperti diagramnya. Bentuk khas, tidak berskala. */
const TINGKAT = [{ v: 13.8, t: '13,8 kV', nama: 'Generator – Trafo Penaik' }, { v: 150, t: '150 kV', nama: 'Transmisi' }, { v: 20, t: '20 kV', nama: 'Penyulang' }, { v: 0.4, t: '400 V', nama: 'Beban' }];
function rantai(host, opsi) {
  const A = 95, B = -95, tigaFasa = (d) => [-d, 0, d];
  const gen = [['beton', balok(-285, A, 0, 120, 44, 12)], ['cat', keX(tabung(-32, A, -274, 19, 52, 36))], ['catTua', keX(tabung(-32, A, -278, 21, 4, 36))], ['catTua', keX(tabung(-32, A, -224, 21, 4, 36))], ['baja', keX(tabung(-32, A, -296, 4, 90, 20))], ['alum', keX(kerucut(-32, A, -328, 20, 12, 32, 36))], ['alum', keX(tabung(-32, A, -340, 15, 12, 36))], ['cat', balok(-248, A, 48, 30, 26, 10, 2)], ['baja', dus(-272, A - 17, 12, -226, A + 17, 16)]];
  for (let i = 0; i < 7; i++) gen.push(['catTua', keX(tabung(-32, A, -268 + i * 7, 19.8, 1.4, 36))]);
  const portal = (x, y, h, w) => [['galv', gabung([-1, 1].flatMap((s) => [batang([x - 3, y + s * w, 0], [x - 3, y + s * w, h], 1.6), batang([x + 3, y + s * w, 0], [x + 3, y + s * w, h], 1.6), ...Array.from({ length: 7 }, (_, i) => batang([x + (i % 2 ? 3 : -3), y + s * w, h * i / 7], [x + (i % 2 ? -3 : 3), y + s * w, h * (i + 1) / 7], 0.9))]).concat([batang([x - 3, y - w, h], [x - 3, y + w, h], 1.8), batang([x + 3, y - w, h], [x + 3, y + w, h], 1.8)], Array.from({ length: 8 }, (_, i) => batang([x + (i % 2 ? 3 : -3), y - w + w * i / 4, h], [x + (i % 2 ? -3 : 3), y - w + w * (i + 1) / 4, h], 0.9))))]];
  const pmt = (x, y) => tigaFasa(15).flatMap((d) => [['galv', gabung([-3, 3].flatMap((u) => [batang([x + u, y + d - 3, 0], [x + u, y + d - 3, 22], 1.4), batang([x + u, y + d + 3, 0], [x + u, y + d + 3, 22], 1.4)]))], ['cat', balok(x, y + d, 22, 10, 9, 5)], ['porselen', sirip(x, y + d, 27, 1.7, 3, 15, 8, 18)], ['alum', tabung(x, y + d, 42, 2.4, 2.4, 18)], ['porselen', sirip(x, y + d, 44.4, 2, 3.4, 15, 8, 18)], ['alum', tabung(x, y + d, 59.4, 2.4, 2, 18)]]);
  const s = 0.14, t1 = geser(trafoDaya(), -165, A, 0, Math.PI, s), t2 = geser(trafoDaya(), 205, B, 0, Math.PI, s), hv = (x, y) => TRAFO_G.tinggi.map(([a, b, c]) => [x - a * s, y - b * s, c * s]), lv = (x, y) => TRAFO_G.rendah.map(([a, b, c]) => [x - a * s, y - b * s, c * s]);
  const M = { dasar: 0.075 * 30, atas: 0.85, pinggang: 17, tebal: 1.3, puncak: 26.6, tinggi: 30, w: 0.2, lengan: [[17.5, 1, 3.6], [21.4, -1, 3.6], [25.3, 1, 3.6]] }, Sm = 3.9, menara = [[95, A, 0], [250, A, 0.62]];
  const titikM = ([x, y, a]) => M.lengan.map(([z, sisi, u]) => [x + sisi * u * Sm * Math.sin(a) * -1 * 0 + sisi * u * Sm * Math.cos(a + Math.PI / 2), y + sisi * u * Sm * Math.sin(a + Math.PI / 2), z * Sm - 7]);
  const saluran = menara.flatMap(([x, y, a]) => { const g = menaraKisi(M, Sm); g.rotateZ(a + Math.PI / 2); g.translate(x, y, 0); return [['galv', g], ...titikM([x, y, a]).map(([u, v, w]) => { const r = rentengan(8, 6.4, 1.7); r.translate(u, v, w + 6.6); return ['porselen', r]; })]; });
  const gi = [...portal(-15, A, 78, 40), ...tigaFasa(17).map((d) => { const r = rentengan(6, 6, 1.7); r.translate(-15, A + d, 77); return ['porselen', r]; })];
  const kub = [0, 1, 2, 3].flatMap((i) => [['cat', balok(82 + i * 17, B, 3, 16, 24, 40, 1)], ['catTua', dus(76 + i * 17, B - 12.6, 28, 88 + i * 17, B - 12, 38)], ['kuning', dus(80 + i * 17, B - 12.8, 20, 84 + i * 17, B - 12, 24)]]).concat([['beton', dus(70, B - 18, 0, 144, B + 18, 3)]]);
  const tg = [18, -58, -128].flatMap((x, i) => [...geser([['beton', kerucut(0, 0, 0, 2.6, 1.6, 74, 20)]], x, B + 6), ['galv', dus(x - 1.6, B - 14, 68, x + 1.6, B + 26, 70.5)], ...tigaFasa(17).map((d) => ['porselen', sirip(x, B + 6 + d, 70.5, 0.9, 1.9, 6, 3, 14)])]);
  const sd = 0.2, td = geser(trafoDistribusi(), -128, B - 7, 34, 0, sd); td.push(['galv', dus(-140, B - 13, 32, -116, B - 1, 34)], ['galv', gabung([batang([-138, B - 2, 32], [-128, B + 4, 20], 1.4), batang([-118, B - 2, 32], [-128, B + 4, 20], 1.4)])]);
  const rumah = (x, y, w, d, h) => { const q = w / 2, e = d / 2, a = h + w * 0.32; return [['putih', dus(x - q, y - e, 0, x + q, y + e, h)], ['atap', bidangBanyak([[[x - q - 3, y - e - 3, h - 1], [x + q + 3, y - e - 3, h - 1], [x, y - e - 3, a]], [[x + q + 3, y + e + 3, h - 1], [x - q - 3, y + e + 3, h - 1], [x, y + e + 3, a]], [[x + q + 3, y - e - 3, h - 1], [x + q + 3, y + e + 3, h - 1], [x, y + e + 3, a], [x, y - e - 3, a]], [[x - q - 3, y + e + 3, h - 1], [x - q - 3, y - e - 3, h - 1], [x, y - e - 3, a], [x, y + e + 3, a]], [[x - q - 3, y - e - 3, h - 1], [x - q - 3, y + e + 3, h - 1], [x + q + 3, y + e + 3, h - 1], [x + q + 3, y - e - 3, h - 1]]])], ['kayu', dus(x - 4, y - e - 0.6, 0, x + 4, y - e, 15)], ['kaca', dus(x + q * 0.4, y - e - 0.6, 8, x + q * 0.8, y - e, 16)]]; };
  const beban = [...rumah(-215, B - 6, 40, 42, 24), ...rumah(-275, B - 2, 48, 46, 28)];
  const tiga = (a, b, k, r = 0.7) => gabung(a.map((p, i) => kawat(p, b[i], k, r))), hv1 = hv(-165, A), hv2 = hv(205, B), pm = (x, y, z) => tigaFasa(15).map((d) => [x, y + d, z]), pt = tigaFasa(17).map((d) => [-15, A + d, 70.6]), m1 = titikM(menara[0]), m2 = titikM(menara[1]), jt = (x) => tigaFasa(17).map((d) => [x, B + 6 + d, 77]);
  const K = [tiga(tigaFasa(8).map((d) => [-240 + d, A, 58]), lv(-165, A), 0, 1), gabung([tiga(hv1, pm(-80, A, 61.5), 5), tiga(pm(-80, A, 43), pt, 6), tiga(pt, m1, 6), tiga(m1, m2, 9), tiga(m2, hv2, 9)]), gabung([tiga(lv(205, B), tigaFasa(5).map((d) => [133 + d, B, 43]), 3), tiga(tigaFasa(5).map((d) => [82 + d, B, 43]), jt(18), 0), tiga(jt(18), jt(-58), 6), tiga(jt(-58), jt(-128), 6), tiga(jt(-128), TRAFO_D.tm.map(([a, b, c]) => [-128 + a * sd, B - 7 + b * sd, 34 + c * sd]), 0, 0.5)]), gabung([tiga(TRAFO_D.tr.slice(0, 3).map(([a, b, c]) => [-128 + a * sd, B - 7 + b * sd, 34 + c * sd]), tigaFasa(2).map((d) => [-196 + 0, B - 6 + d, 26.5 - Math.abs(d)]), 3, 0.5), kawat([-196, B - 6, 26.5], [-250, B - 2, 31], 0, 0.5)])].map(penghantar);
  const kel = kelompok('tingkat', TINGKAT.map((_, k) => ({ k })), (p, i) => p.k === i), I = (p) => p.S / (SQ3 * TINGKAT[p.k].v);
  const b = (id, nama, info, mesh) => ({ id, nama, info, mesh });
  return peraga(host, opsi, {
    aria: 'Peraga 3D rantai komponen sistem tenaga listrik dari generator sampai beban', p: { k: 1, S: 30000 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'S', label: 'Daya Semu S', min: 630, max: 60000, langkah: 10, teks: (v) => (v >= 1000 ? `${koma(v / 1000, 2)} MVA` : `${Math.round(v)} kVA`) }, { n: 'k', min: 0, max: 3, langkah: 1, tampil: () => false }],
    benda: [b('gen', 'Generator Sinkron', 'turbin memutar rotor; keluaran belasan kV', rakit(gen)), b('t1', 'Trafo Penaik', '13,8 → 150 kV: arus turun, rugi saluran turun', rakit(t1)), b('pmt', 'PMT 150 kV', 'memutus arus beban dan gangguan', rakit(pmt(-80, A))), b('rel', 'Rel 150 kV', 'tempat pasokan dan saluran bertemu', rakit(gi)), b('menara', 'Saluran Transmisi', 'SUTT 150 kV pada menara kisi', rakit(saluran)),
      b('t2', 'Trafo Penurun', '150 → 20 kV di gardu induk', rakit(t2)), b('kub', 'Rel 20 kV', 'kubikel berisi rel dan PMT penyulang', rakit(kub)), b('jtm', 'Penyulang', 'JTM 20 kV pada tiang beton', rakit(tg)), b('td', 'Trafo Distribusi', '20 kV → 400 V', rakit(td)), b('beban', 'Beban', 'rumah, motor, dan pemanas', rakit(beban)),
      ...K.map((m, i) => b(`k${i}`, `Penghantar ${TINGKAT[i].t}`, (p) => `I = ${ribuan(p.S / (SQ3 * TINGKAT[i].v))} A bila membawa S`, [m]))],
    susun(p) { K.forEach((m, i) => nyala(m, i === p.k)); },
    arah: { iso: tepi(host, 1) ? [-0.62, -1, 0.9] : [-0.18, -1, 0.72] }, batas: () => ({ min: [-338, -110, 0], max: [256, 100, 62 + tepi(host, 100)] }), batasTetap: true, garis() {},
    label: (p) => [{ t: 'Generator', p: [-270, A, 62], dy: -14 }, { t: 'Trafo Penaik', p: [-165, A, 70], dy: -12 }, { t: 'PMT', p: [-80, A, 0], dy: 20 }, { t: 'Rel 150 kV', p: [-15, A, 80], dy: -14 }, { t: 'Saluran', p: [95, A, 118], dy: -12 }, { t: 'Trafo Penurun', p: [205, B - 30, 0], dy: 16 }, { t: 'Rel 20 kV', p: [107, B - 18, 0], dy: 16 }, { t: 'Penyulang', p: [-20, B, 0], dy: 22 }, { t: 'Trafo Distribusi', p: [-128, B, 0], dy: 24 }, { t: 'Beban', p: [-245, B - 26, 0], dy: 14 }],
    nilai: (p) => [['Bagian', TINGKAT[p.k].nama], ['V<sub>L</sub>', TINGKAT[p.k].t], ['I<sub>n</sub> = S/(√3·V<sub>L</sub>)', `${I(p) < 1000 ? koma(I(p), 1) : ribuan(I(p))} A`]].slice(host.clientWidth < 520 ? 1 : 0),
    atas: tombol('Tingkat tegangan', 'tingkat', TINGKAT.map((x) => x.t)), ...kel,
    ket: 'Pilih tingkat tegangan: penghantarnya menyala kuning dan arusnya dihitung dengan Persamaan (1) untuk daya semu yang sama. Pada 150 kV arus paling kecil, sedangkan pada 400 V arus 30 MVA melewati 43.000 A, sehingga daya itu dibagi ke banyak trafo distribusi. Bentuk khas, tidak berskala.',
  });
}

/* Gambar 2: generator sinkron. Q alur stator tiga fasa satu lapis, rotor p kutub; f = p·n/120. */
function generator(host, opsi) {
  const L = 92, RB = 63, RS = 71, RL = 100, RO = 60, slot = (p) => Math.max(12, 3 * p), PITA = [0, 2, 1], FASA = ['R', 'S', 'T'], arahSumbu = new T.Vector3(0, 1, 0);
  const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)], tegak = (g) => { g.rotateX(Math.PI / 2); g.translate(0, L / 2, 0); return g; };         // ekstrusi Z → sepanjang Y, muka depan di −Y
  /** Sudut alur ke-k, searah jarum jam; pusat kelompok fasa R tepat di atas. */
  const sudutAlur = (p, k) => Math.PI / 2 - PUTAR * (k - (slot(p) / (3 * p) - 1) / 2) / slot(p);
  function inti(p) {
    const Q = slot(p), luar = Array.from({ length: 96 }, (_, i) => polar(RL, i / 96 * PUTAR)), s = poligon(luar), h = new T.Path(), w = Math.min(4, 0.27 * PUTAR * RB / Q); let awal = true;
    for (let k = 0; k < Q; k++) {                                                        // searah jarum jam
      const a = sudutAlur(p, k), c = [Math.cos(a), Math.sin(a)], n = [-c[1], c[0]], di = (r, d) => [r * c[0] + d * n[0], r * c[1] + d * n[1]], e = Math.asin(w / RB), q = [di(RB, w), di(RS + 6, w), di(RS + 6, -w), di(RB, -w)];
      for (let i = 1; i <= 4; i++) q.push(polar(RB, a - e - (PUTAR / Q - 2 * e) * i / 5));
      for (const [x, y] of q) { if (awal) h.moveTo(x, y); else h.lineTo(x, y); awal = false; }
    }
    h.closePath(); s.holes.push(h); return tegak(ekstrusi(s, L));
  }
  /** Belitan satu fasa: sisi kumparan di alur, kepala belitan melingkar pada bidangnya sendiri di luar inti. */
  function belitan(p, f) {
    const Q = slot(p), q = Q / (3 * p), g = [], r = Math.min(3.2, 0.2 * PUTAR * RB / Q), y = Math.round(Q / p);
    for (let k = 0; k < Q; k++) {
      const m = Math.floor(k / q); if (m % 3 !== PITA[f] || Math.floor(k / y) % 2) continue;
      const a = sudutAlur(p, k), b = sudutAlur(p, k + y), z = L / 2 + 6 + (f * q + k % q) * (2 * r + 0.8), t = [], di = (R, u, v) => { const [x, w] = polar(R, u); return [x, v, w]; }, R1 = RS + 2 * r + 2;
      t.push(di(RS, a, 0), di(RS, a, -z), di(R1, a, -z)); for (let i = 1; i < 12; i++) t.push(di(R1, a + (b - a) * i / 12, -z)); t.push(di(R1, b, -z), di(RS, b, -z), di(RS, b, z), di(R1, b, z)); for (let i = 1; i < 12; i++) t.push(di(R1, b + (a - b) * i / 12, z)); t.push(di(R1, a, z), di(RS, a, z), di(RS, a, 0));
      g.push(pipa(t, r, 10));
    }
    return gabung(g);
  }
  /** Kutub rotor ke-i: silinder beralur (p = 2) atau kutub tonjol. bagian: 0 sepatu, 1 badan, 2 kumparan medan. */
  function kutub(p, jenis, tanda) {
    const g = [], G = (s, t = L, b = 0) => { const e = ekstrusi(s, t, b); e.translate(0, 0, (L - t) / 2); return tegak(e); }, putar = (t, a) => t.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
    if (p === 2) {
      if (jenis === 1) g.push(G(poligon(Array.from({ length: 80 }, (_, i) => polar(44, i / 80 * PUTAR)))));
      else for (let i = 0; i < 2; i++) { if (jenis === 0 && i % 2 !== tanda) continue; const a = Math.PI / 2 - i * Math.PI; if (jenis === 0) { const u = 0.62; g.push(G(poligon([...Array.from({ length: 25 }, (_, j) => polar(RO, a - u + 2 * u * j / 24)), ...Array.from({ length: 25 }, (_, j) => polar(44.2, a + u - 2 * u * j / 24))]))); } }
      if (jenis === 2) for (const s of [0, Math.PI]) for (let j = -3; j <= 3; j++) { const c = s + j * 0.235, d = 0.07; g.push(G(poligon([polar(44.2, c - d), polar(RO - 1, c - d), polar(RO - 1, c + d), polar(44.2, c + d)]), L + 14)); }
      if (jenis === 1) for (const s of [0, Math.PI]) for (let j = -4; j < 4; j++) { const c = s + (j + 0.5) * 0.235, d = 0.044; g.push(G(poligon([polar(43.8, c - d), polar(RO, c - d), polar(RO, c + d), polar(43.8, c + d)]))); }
      return g.length ? gabung(g) : new T.BufferGeometry();
    }
    const lebar = Math.min(17, 0.27 * PUTAR * 46 / p), rk = p > 6 ? 30 : 24, u = 0.68 * Math.PI / p, atas = RO * Math.cos(u) - 5;
    if (jenis === 1) g.push(G(poligon(Array.from({ length: 64 }, (_, i) => polar(rk, i / 64 * PUTAR)))));
    for (let i = 0; i < p; i++) {
      const a = Math.PI / 2 - i * PUTAR / p; if (jenis === 0 && i % 2 !== tanda) continue;
      if (jenis === 0) g.push(G(poligon(putar([...Array.from({ length: 13 }, (_, j) => polar(RO, -u + 2 * u * j / 12)), [atas, RO * Math.sin(u)], [atas, -RO * Math.sin(u)]], a))));
      if (jenis === 1) g.push(G(poligon(putar([[rk - 4, -lebar / 2], [atas, -lebar / 2], [atas, lebar / 2], [rk - 4, lebar / 2]], a))));
      if (jenis === 2) { const w = Math.min(6, RO * Math.sin(u) - lebar / 2 - 0.6, Math.tan(Math.PI / p) * (rk + 4) - lebar / 2 - 0.5), x0 = rk + 3, x1 = atas - 1; for (const s of [-1, 1]) g.push(G(poligon(putar(s > 0 ? [[x0, lebar / 2 + 0.2], [x1, lebar / 2 + 0.2], [x1, lebar / 2 + w], [x0, lebar / 2 + w]] : [[x0, -lebar / 2 - w], [x1, -lebar / 2 - w], [x1, -lebar / 2 - 0.2], [x0, -lebar / 2 - 0.2]], a)), L + 14)); for (const d of [-1, 1]) { const e = ekstrusi(poligon(putar([[x0, -lebar / 2 - w], [x1, -lebar / 2 - w], [x1, lebar / 2 + w], [x0, lebar / 2 + w]], a)), 6.5); e.translate(0, 0, d > 0 ? L + 0.5 : -7); g.push(tegak(e)); } }
    }
    return gabung(g);
  }
  const M = { inti: mesh(null, BAHAN.inti()), U: mesh(null, BAHAN.kuning()), S: mesh(null, BAHAN.putih()), badan: mesh(null, BAHAN.alum()), medan: mesh(null, BAHAN.tembaga()) }, bel = FASA.map(() => mesh(null, BAHAN.tembaga()));
  const rumah = rakit([['cat', (() => { const s = poligon(Array.from({ length: 96 }, (_, i) => polar(RL + 8, i / 96 * PUTAR))); const h = new T.Path(); h.absarc(0, 0, RL + 0.3, 0, PUTAR, true); s.holes.push(h); return tegak(ekstrusi(s, L)); })()], ...Array.from({ length: 21 }, (_, i) => { const a = -0.18 * Math.PI + i / 20 * 1.36 * Math.PI, c = Math.cos(a), s = Math.sin(a), n = [-s, c]; return ['cat', tegak(ekstrusi(poligon([[RL + 7, -1.2], [RL + 14, -1.2], [RL + 14, 1.2], [RL + 7, 1.2]].map(([r, d]) => [r * c + d * n[0], r * s + d * n[1]])), L))]; }), ['catTua', dus(-92, -L / 2, -124, -48, L / 2, -112)], ['catTua', dus(48, -L / 2, -124, 92, L / 2, -112)], ['catTua', dus(-80, -L / 2, -112, -62, L / 2, -84)], ['catTua', dus(62, -L / 2, -112, 80, L / 2, -84)]]);
  const poros = rakit([['baja', keY(tabung(0, 0, -112, 13, 224, 40))], ['baja', keY(tabung(0, 0, -122, 26, 12, 40))], ...Array.from({ length: 6 }, (_, i) => { const [x, y] = polar(19.5, i / 6 * PUTAR); return ['alum', keY(tabung(x, y, -125, 3, 4, 6))]; })]);
  const e = (p, f) => Math.cos(p.p / 2 * p.a * Math.PI / 180 - f * PUTAR / 3), fr = (p) => p.p * p.n / 120, abu = new T.Color(0x7d5a42), terang = new T.Color(0xffc21a);
  const KASUS = [{ p: 2, n: 3000 }, { p: 4, n: 1500 }, { p: 12, n: 500 }], kel = kelompok('kasus', KASUS, (p, i) => p.p === KASUS[i].p && p.n === KASUS[i].n);
  const pose = (p, pos, q) => q.setFromAxisAngle(arahSumbu, p.a * Math.PI / 180);
  return peraga(host, opsi, {
    aria: 'Peraga 3D generator sinkron dengan stator tiga fasa dan rotor berkutub magnet', p: { p: opsi.p ?? 4, n: 1500, a: opsi.a ?? 20 }, lantai: -124, simbolDiam: true,
    geseran: [{ n: 'p', label: 'Jumlah Kutub p', min: 2, max: 12, langkah: 2, teks: (v) => String(Math.round(v)) }, { n: 'n', label: 'Putaran n', min: 100, max: 3600, langkah: 50, teks: (v) => `${ribuan(v)} rpm` }, { n: 'a', label: 'Sudut Rotor', min: 0, max: 360, langkah: 1, putar: true, teks: (v) => `${Math.round(v)}°` }],
    benda: [{ id: 'rumah', nama: 'Rumah Stator', info: 'menahan inti stator dan meneruskan torsi ke pondasi', mesh: rumah }, { id: 'inti', nama: 'Inti Stator', info: (p) => `${slot(p.p)} alur, baja berlaminasi`, mesh: [M.inti] },
      ...FASA.map((f, i) => ({ id: `f${f}`, nama: `Belitan Fasa ${f}`, info: (p) => `tegangan sesaat ${koma(e(p, i) * 100, 0)} % puncak`, mesh: [bel[i]] })),
      { id: 'badan', nama: 'Inti Rotor', info: (p) => (p.p === 2 ? 'rotor silinder untuk putaran tinggi' : 'rotor kutub tonjol'), mesh: [M.badan], pose }, { id: 'U', nama: 'Kutub Utara (U)', info: 'dibentuk arus medan DC', mesh: [M.U], pose }, { id: 'S', nama: 'Kutub Selatan (S)', info: 'dibentuk arus medan DC', mesh: [M.S], pose }, { id: 'medan', nama: 'Kumparan Medan', info: 'arus DC dari sistem eksitasi (AVR)', mesh: [M.medan], pose }, { id: 'poros', nama: 'Poros dan Kopling', info: 'diputar penggerak mula; putarannya dijaga governor', mesh: poros, pose }],
    susun(p) {
      ganti(M.inti, p.p, () => inti(p.p)); bel.forEach((m, i) => { ganti(m, p.p, () => belitan(p.p, i)); m.material.color.copy(abu).lerp(terang, opsi.polos ? 0.25 : Math.abs(e(p, i)) ** 1.5); });
      ganti(M.U, p.p, () => kutub(p.p, 0, 0)); ganti(M.S, p.p, () => kutub(p.p, 0, 1)); ganti(M.badan, p.p, () => kutub(p.p, 1)); ganti(M.medan, p.p, () => kutub(p.p, 2));
    },
    arah: { iso: [0.5, -1, 0.34] }, batas: () => ({ min: [-116, -112, -124], max: [116, 60, 124 + tepi(host, 90)] }), batasTetap: true, garis() {},
    label: (p) => { const a = p.a * Math.PI / 180, k = (i, r) => { const b = Math.PI / 2 - i * PUTAR / p.p - a; return [r * Math.cos(b), -L / 2 - 1, r * Math.sin(b)]; }, y = -L / 2 - 14; return [{ t: 'U', k: 'u', p: k(0, 50) }, { t: 'S', p: k(1, 50) }, ...(p.p > 2 ? [{ t: 'U', k: 'u', p: k(2, 50) }, { t: 'S', p: k(3, 50) }] : []), ...FASA.map((f, i) => { const u = sudutAlur(p.p, (PITA[i] + 0.5) * slot(p.p) / 3 / p.p - 0.5 + (p.p > 2 ? i * slot(p.p) / p.p : 0)); return { t: `Fasa ${f}`, p: [91 * Math.cos(u), y, 91 * Math.sin(u)] }; })]; },
    nilai: (p) => { const f = fr(p), ok = Math.abs(f - 50) < 0.01; return ringkas(host, [['f = p·n/120', `${koma(f, 1)} Hz ${ok ? '✓' : '✗'}`, ok ? '' : 'awas'], ['n untuk 50 Hz', `${ribuan(6000 / p.p)} rpm`], ['e<sub>R</sub>', `${koma(e(p, 0) * 100, 0)} %`], ['e<sub>S</sub>', `${koma(e(p, 1) * 100, 0)} %`], ['e<sub>T</sub>', `${koma(e(p, 2) * 100, 0)} %`]], [2, 3, 4]); },
    jalan: { nama: 'Putar Rotor', detik(p, dt) { p.a += dt * Math.min(120, 6 * p.n / 100); } },
    atas: tombol('Contoh generator', 'kasus', ['PLTU: 2 Kutub', 'Genset: 4 Kutub', 'PLTA: 12 Kutub']), ...kel,
    ket: 'Tambah jumlah kutub tanpa mengubah putaran: frekuensi naik, jadi putaran harus diturunkan agar tetap 50 Hz. Belitan menyala sebanding tegangan sesaatnya; urutan R, S, T bergeser 120° listrik dan jumlahnya selalu nol. Putaran diperlambat jauh supaya terlihat.',
  });
}

/* Persamaan (3): transformator satu fasa; angka bawaan sama dengan Animasi 1. */
function trafo(host, opsi) {
  const X = 46, H = 128, Z0 = 26, kaki = 26, inti = rakit([['inti', (() => { const s = poligon([[-X - kaki / 2, 0], [X + kaki / 2, 0], [X + kaki / 2, H + 2 * Z0], [-X - kaki / 2, H + 2 * Z0]]); const h = new T.Path(); [[-X + kaki / 2, Z0], [-X + kaki / 2, Z0 + H], [X - kaki / 2, Z0 + H], [X - kaki / 2, Z0]].forEach(([x, y], i) => (i ? h.lineTo(x, y) : h.moveTo(x, y))); h.closePath(); s.holes.push(h); const g = []; for (let i = 0; i < 9; i++) { const e = ekstrusi(s, 2.5); e.rotateX(Math.PI / 2); e.translate(0, -13 + i * 2.9 + 2.7, 0); g.push(e); } return gabung(g); })()], ['catTua', dus(-X - 20, -18, -8, -X + 20, 18, 0)], ['catTua', dus(X - 20, -18, -8, X + 20, 18, 0)], ['baja', keY(tabung(-X, -Z0 / 2 - H - Z0, -17, 3, 34, 16))], ['baja', keY(tabung(X, -Z0 / 2 - H - Z0, -17, 3, 34, 16))]]);
  const gulungan = rakit([['putih', gabung([-X, X].flatMap((x) => [balok(x, 0, Z0 + 2, 38, 38, 3, 4), balok(x, 0, Z0 + H - 5, 38, 38, 3, 4)]))], ['kayu', gabung([-X, X].map((x) => { const s = poligon([[-16, -16], [16, -16], [16, 16], [-16, 16]]); const h = new T.Path(); [[-14.6, -14.6], [-14.6, 14.6], [14.6, 14.6], [14.6, -14.6]].forEach(([a, b], i) => (i ? h.lineTo(a, b) : h.moveTo(a, b))); h.closePath(); s.holes.push(h); const g = ekstrusi(s, H - 11); g.translate(x, 0, Z0 + 5.5); return g; }))]]);
  const p1 = mesh(null, BAHAN.tembaga()), p2 = mesh(null, BAHAN.kuning()), n1 = (p) => Math.round(p.N1 / 25), n2 = (p) => Math.max(1, Math.round(p.N2 / 25));
  /** Lilitan persegi bersudut bulat mengelilingi kaki inti di x, `n` putaran, kedua ujung keluar ke arah `s`. */
  const lilit = (x, n, r, s) => { const t = [], tinggi = H - 16 - 2 * r, z0 = Z0 + 8 + r, q = 16.4 + r, m = 20, d = Math.min(tinggi, n * 2.3 * r * 3), a0 = z0 + (tinggi - d) / 2; for (let i = 0; i <= n * m; i++) { const u = i / m * PUTAR + (s > 0 ? 0 : Math.PI), c = Math.cos(u), v = Math.sin(u), k = Math.min(1.24, 1 / Math.max(Math.abs(c), Math.abs(v))); t.push([x + q * k * c, q * k * v, a0 + d * i / (n * m)]); } t.unshift([x + s * 46, 0, t[0][2]]); t.push([x + s * 46, 0, t.at(-1)[2]]); return pipa(t, r, 8); };
  const a = (p) => p.N1 / p.N2, V2 = (p) => 20000 / a(p), I1 = (p) => p.S / 20, I2 = (p) => p.S * 1000 / V2(p), V = (v) => (v >= 1000 ? `${koma(v / 1000, 2)} kV` : `${koma(v, 1)} V`);
  const r1 = (p) => Math.min(1.25, (H - 20) / n1(p) * 0.42), r2 = (p) => Math.min(4.6, (H - 20) / n2(p) * 0.42, 0.9 + 0.055 * Math.sqrt(I2(p)));
  return peraga(host, opsi, {
    aria: 'Peraga 3D transformator dengan inti berlaminasi, belitan primer, dan belitan sekunder', p: { N1: 1000, N2: 50, S: 100 }, lantai: -8, simbolDiam: true,
    geseran: [{ n: 'N1', label: 'Lilitan Primer N<sub>1</sub>', min: 400, max: 2400, langkah: 20, teks: (v) => ribuan(v) }, { n: 'N2', label: 'Lilitan Sekunder N<sub>2</sub>', min: 10, max: 400, langkah: 2, teks: (v) => String(Math.round(v)) }, { n: 'S', label: 'Beban S', min: 10, max: 400, langkah: 5, teks: (v) => `${Math.round(v)} kVA` }],
    benda: [{ id: 'inti', nama: 'Inti Besi Berlaminasi', info: 'membawa fluks bersama; pelat tipis menekan rugi eddy', mesh: inti }, { id: 'gulungan', nama: 'Isolasi Belitan', info: 'memisahkan belitan dari inti', mesh: gulungan }, { id: 'primer', nama: 'Belitan Primer', info: (p) => `${ribuan(p.N1)} lilitan, ${koma(I1(p), 2)} A pada 20 kV`, mesh: [p1] }, { id: 'sekunder', nama: 'Belitan Sekunder', info: (p) => `${Math.round(p.N2)} lilitan, ${koma(I2(p), 1)} A pada ${V(V2(p))}`, mesh: [p2] }],
    susun(p) { ganti(p1, [n1(p), r1(p)], () => lilit(-X, n1(p), r1(p), -1)); ganti(p2, [n2(p), r2(p)], () => lilit(X, n2(p), r2(p), 1)); },
    arah: { iso: [0.32, -1, 0.3] }, batas: () => ({ min: [-116 + tepi(host, 6), -24, -8], max: [116 - tepi(host, 6), 24, H + 2 * Z0 + 14 + tepi(host, 74)] }), batasTetap: true,
    garis(p, G) { const y = -14.5, z0 = Z0 / 2, z1 = H + Z0 * 1.5; G.panah([-X, y, z1 - 6], [X - 4, y, z1 - 6], [0, 0, 1], 'p', 7); G.panah([X, y, z0], [-X + 4, y, z0], [0, 0, 1], 'p', 7); },
    label: (p) => [{ t: `V<sub>1</sub> = 20 kV`, p: [-X - 52, 0, Z0 + H / 2] }, { t: `V<sub>2</sub> = ${V(V2(p))}`, k: 'u', p: [X + 52, 0, Z0 + H / 2] }, { t: 'Fluks Φ', p: [0, -14, H + Z0 * 1.5 + 6], dy: -18 }, { t: `N<sub>1</sub> = ${ribuan(p.N1)}`, p: [-X, -20, Z0], dy: 34 }, { t: `N<sub>2</sub> = ${Math.round(p.N2)}`, k: 'u', p: [X, -20, Z0], dy: 34 }],
    nilai: (p) => ringkas(host, [['a = N<sub>1</sub>/N<sub>2</sub>', koma(a(p), 2)], ['V<sub>2</sub> = V<sub>1</sub>/a', V(V2(p))], ['I<sub>1</sub>', `${koma(I1(p), 2)} A`], ['I<sub>2</sub> = a·I<sub>1</sub>', `${I2(p) < 1000 ? koma(I2(p), 1) : ribuan(I2(p))} A`]], [1]),
    ket: 'Kurangi N<sub>2</sub>: V<sub>2</sub> turun dan I<sub>2</sub> naik dengan perbandingan yang sama, sehingga kawat sekunder harus lebih tebal, sedangkan V·I tetap. Satu lilitan yang tergambar mewakili 25 lilitan. Trafo satu fasa tanpa rugi, sama dengan Animasi 1.',
  });
}

/* Gambar 4 dan Persamaan (8): empat ukuran ACSR berjajar. Kawat menurut susunan khas 26/7 dan 54/7. */
const ACSR = [{ A: 70, kha: 240, a: 1.85, s: 1.44, n: [10, 16] }, { A: 150, kha: 385, a: 2.7, s: 2.1, n: [10, 16] }, { A: 240, kha: 530, a: 3.45, s: 2.68, n: [10, 16] }, { A: 400, kha: 720, a: 3.07, s: 3.07, n: [12, 18, 24] }];
ACSR.forEach((k) => { k.d = 3 * k.s + 2 * k.n.length * k.a; });
function konduktor(host, opsi) {
  const S = 3.4, daftar = opsi.satu !== undefined ? [ACSR[opsi.satu]] : ACSR, P = 150, jarak = 26; let x = 0; const pusat = daftar.map((k) => { const c = x + k.d * S / 2; x += k.d * S + jarak; return c; }).map((c) => c - (x - jarak) / 2), lebar = x - jarak, zc = (k) => k.d * S / 2;
  const bagian = daftar.map((k, i) => {
    const m = k.n.length, ujung = (j) => (opsi.potong ? 0 : j) * 20, g = [], pas = (q) => { q.rotateZ(-Math.PI / 2); q.translate(pusat[i], P / 2, zc(k)); return q; };
    k.n.forEach((n, j) => g.push(pas(lapis(n, (1.5 * k.s + (j + 0.5) * k.a) * S, k.a / 2 * S * 0.995, (j % 2 ? 1 : -1) * k.d * S * 11, 0, P - ujung(j + 1), 10, 14))));
    return { k, i, al: mesh(gabung(g), BAHAN.alum()), fe: mesh(pas(gabung([pipa([[0, 0, 0], [P, 0, 0]], k.s / 2 * S, 14), lapis(6, k.s * S, k.s / 2 * S * 0.995, k.d * S * 9, 0, P, 14, 18)])), BAHAN.baja()) };
  });
  const R = (p) => 28.2 * p.L / ACSR[p.k].A, kel = kelompok('ukuran', ACSR.map((_, k) => ({ k })), (p, i) => p.k === i);
  return peraga(host, opsi, {
    aria: 'Peraga 3D empat ukuran konduktor ACSR berjajar dengan inti baja terkupas', p: { k: opsi.satu ?? 2, L: 12, I: 300 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'L', label: 'Panjang Penyulang L', min: 1, max: 40, langkah: 1, teks: (v) => `${Math.round(v)} km` }, { n: 'I', label: 'Arus I', min: 50, max: 800, langkah: 10, teks: (v) => `${Math.round(v)} A` }, { n: 'k', min: 0, max: 3, langkah: 1, tampil: () => false }],
    benda: bagian.map(({ k, al, fe }, i) => ({ id: `k${i}`, nama: `ACSR ${k.A} mm²`, info: `${k.n.reduce((a, b) => a + b, 0)} kawat aluminium + 7 kawat baja, ⌀${koma(k.d, 1)} mm, ±${k.kha} A`, mesh: [al, fe] })),
    susun(p) { bagian.forEach(({ al }, i) => { const ya = !opsi.polos && i === p.k; al.material.color.setHex(ya ? 0xffc21a : 0xc4c6ca); }); },
    arah: { iso: [0.3, -1, 0.42] }, batas: () => ({ min: [-lebar / 2 - 12, -P / 2 - 10, -16], max: [lebar / 2 + 12, P / 2, 96 + tepi(host, 90)] }), batasTetap: true,
    ukuran: (p) => { if (opsi.satu !== undefined) return []; const k = ACSR[p.k], c = pusat[p.k], r = k.d * S / 2; return [[[c - r, -P / 2, zc(k)], [c + r, -P / 2, zc(k)], [0, 0, -r - 12], `⌀${koma(k.d, 1)}`, { dy: 14 }]]; },
    label: () => daftar.map((k, i) => ({ t: `${k.A} mm²`, p: [pusat[i], 0, k.d * S], dy: -14 })),
    nilai: (p) => { const k = ACSR[p.k], ok = p.I <= k.kha; return ringkas(host, [['Penampang A', `${k.A} mm²`], ['R = ρL/A', `${koma(R(p), 2)} Ω`], ['Rugi 3I²R', `${koma(3 * p.I ** 2 * R(p) / 1000, 0)} kW`], ['Batas Arus', `±${k.kha} A ${ok ? '✓' : '✗'}`, ok ? '' : 'awas']], [0]); },
    atas: tombol('Ukuran konduktor', 'ukuran', ACSR.map((k) => `${k.A} mm²`)), ...kel,
    ket: 'ACSR 240 mm² sepanjang 12 km mempunyai R = 1,41 Ω, sama dengan contoh Persamaan (8), dengan ρ = 0,0282 Ω·mm²/m. Bandingkan ukurannya: penampang lebih besar menurunkan R dan rugi serta menaikkan batas arus, tetapi konduktornya lebih berat. Rugi untuk tiga fasa; susunan kawat khas.',
  });
}

/* Gambar 5 dan Persamaan (9): bay penghantar 150 kV pada rel tunggal, tiga fasa. Ukuran cm × 0,2. */
function bay(host, opsi) {
  const S = 0.2, Y = [-300, 0, 300], TOP = 250, X = { rel: 0, pt: -760, pms1: 330, pmt: 710, ct: 1010, pms2: 1340, la: 1640, portal: 1900 };
  const di = (b, x, y, z = 0, az = 0) => geser(b, x * S, y * S, z * S, az, S), semua = (f) => Y.flatMap((y, i) => f(y, i)), skala = (g) => { g.scale(S, S, S); return g; };
  const kabel = (daftar, r = 3.2) => skala(gabung(daftar.map(([a, b, s]) => kawat(a, b, s, r, 10))));
  const penopang = rangka(TOP, 60, 7), relX = [0, -250, -500], ZR = 640;
  const portalRel = [-1, 1].flatMap((s) => { const y = s * 520, g = [[-620, 0], [120, 0]].flatMap(([x]) => di(rangka(470, 60, 7), x, y)); g.push(['galv', skala(gabung([batang([-650, y - 20, 476], [150, y - 20, 476], 10), batang([-650, y + 20, 476], [150, y + 20, 476], 10), ...Array.from({ length: 12 }, (_, i) => batang([-650 + i * 66, y - 20, 476], [-617 + i * 66, y + 20, 476], 5))]))]); for (const x of relX) g.push(...di([['porselen', sirip(0, 0, 482, 9, 17, 146, 12)], ['alum', tabung(0, 0, 628, 9, 6, 20)]], x, y)); return g; });
  const rel = [skala(gabung(relX.map((x) => { const g = tabung(0, 0, -600, 7, 1200, 20); keY(g); g.translate(x, 0, ZR + 1); return g; }))), kabel(semua((y, i) => [[[relX[i], y, ZR - 6], [X.pt, y, 470], 60]])), kabel(semua((y, i) => [[[relX[i], y, ZR - 6], [X.pms1 - 92, y, 458], 90]]))];
  const pt = semua((y) => di([...penopang, ['cat', tabung(0, 0, 250, 26, 40, 32)], ['porselen', sirip(0, 0, 290, 12, 20, 156, 13)], ['alum', tabung(0, 0, 446, 15, 14, 28)], ['alum', tabung(0, 0, 460, 3, 10, 14)]], X.pt, y));
  const pms = (x) => semua((y) => di([...geser(rangka(TOP, 46, 7), -80), ...geser(rangka(TOP, 46, 7), 80), ['galv', dus(-118, -14, 252, 118, 14, 266)], ...[-80, 80].flatMap((u) => [['alum', tabung(u, 0, 266, 14, 8, 24)], ['porselen', sirip(u, 0, 274, 9, 17, 150, 13)], ['alum', tabung(u, 0, 424, 12, 10, 24)]])], x, y));
  /** Lengan pemisah: tiap lengan berputar 90° pada porosnya sendiri; buka 0…1. */
  const lengan = (x, buka, sisi) => skala(gabung(semua((y, i) => { const g = gabung([tabung(0, 0, 434, 7, 20, 18), dus(-4, -4, 440, 79, 4, 450), dus(-14, -5, 452, 0, 5, 460)]); if (sisi > 0) g.rotateZ(Math.PI); g.rotateZ(buka * Math.PI / 2 * -sisi); g.translate(x + sisi * 80, y, 0); return [g]; })));
  const pmt = semua((y) => di([...rangka(TOP, 64, 7), ['cat', balok(0, 0, 252, 74, 60, 26, 4)], ['cat', balok(0, -46, 90, 62, 40, 110, 3)], ['porselen', sirip(0, 0, 278, 12, 21, 134, 12)], ['alum', tabung(0, 0, 412, 19, 22, 28)], ['alum', dus(12, -7, 418, 60, 7, 424)], ['porselen', sirip(0, 0, 434, 15, 25, 150, 12)], ['alum', tabung(0, 0, 584, 19, 14, 28)], ['alum', dus(-60, -7, 588, -12, 7, 594)]], X.pmt, y));
  const tandaPmt = mesh(skala(gabung(Y.map((y) => dus(X.pmt - 14, y - 68, 168, X.pmt + 14, y - 66, 186)))), BAHAN.nyala());
  const ct = semua((y) => di([...penopang, ['cat', balok(0, 0, 250, 62, 62, 34, 4)], ['porselen', sirip(0, 0, 284, 13, 22, 150, 12)], ['alum', kerucut(0, 0, 434, 18, 32, 16, 32)], ['alum', tabung(0, 0, 450, 32, 44, 36)], ['alum', kerucut(0, 0, 494, 32, 12, 16, 32)], ['alum', dus(-58, -6, 468, 58, 6, 476)], ['baja', balok(0, -36, 262, 26, 10, 18)]], X.ct, y));
  const la = semua((y) => di([...penopang, ['porselen', sirip(0, 0, 256, 11, 19, 170, 15)], ['alum', tabung(0, 0, 250, 14, 6, 24)], ['alum', tabung(0, 0, 426, 13, 8, 24)], ['alum', tabung(0, 0, 434, 3, 12, 14)], ['cat', balok(0, -38, 150, 20, 14, 26)], ['tembaga', pipa([[14, -16, 252], [20, -38, 240], [6, -38, 178]], 1.8, 8)], ['tembaga', pipa([[0, -38, 150], [0, -38, 8]], 1.8, 8)]], X.la, y));
  const portal = [...[-1, 1].flatMap((s) => di(rangka(960, 90, 9), X.portal, s * 480)), ['galv', skala(gabung([...[-30, 30].flatMap((u) => [batang([X.portal + u, -500, 960], [X.portal + u, 500, 960], 9), batang([X.portal + u, -500, 1010], [X.portal + u, 500, 1010], 9)]), ...Array.from({ length: 14 }, (_, i) => batang([X.portal - 30, -500 + i * 71, i % 2 ? 960 : 1010], [X.portal - 30, -429 + i * 71, i % 2 ? 1010 : 960], 6))]))], ...Y.map((y) => { const g = rentengan(10, 150, 13); g.rotateY(-1.12); g.translate((X.portal + 34) * S * 0, 0, 0); g.scale(S, S, S); g.translate((X.portal + 34) * S, y * S, 958 * S); return ['porselen', g]; })];
  const ujung = (y) => [X.portal + 34 + 150 * Math.sin(1.12), y, 958 - 150 * Math.cos(1.12)];
  const M = { rel: rel.map(penghantar), kiri: mesh(null, BAHAN.kuning()), tengah1: mesh(null, BAHAN.kuning()), tengah2: mesh(null, BAHAN.kuning()), kanan: mesh(null, BAHAN.kuning()),
    a: penghantar(kabel(semua((y) => [[[X.pms1 + 92, y, 458], [X.pmt - 58, y, 592], 16]]))), b: penghantar(kabel(semua((y) => [[[X.pmt + 58, y, 422], [X.ct - 58, y, 472], 14], [[X.ct + 58, y, 472], [X.pms2 - 92, y, 458], 14]]))), c: penghantar(kabel(semua((y) => [[[X.pms2 + 92, y, 458], [X.la, y, 447], 14], [[X.la, y, 447], ujung(y), 20], [ujung(y), [X.portal + 620, y, 860], 30]]))) };
  const Isc = (p) => p.S / (SQ3 * 150), rating = (i) => (i <= 31.5 ? '31,5 kA' : i <= 40 ? '40 kA' : 'Melebihi 40 kA'), tahap = (p) => (p.pms < 0.5 ? 2 : p.pmt < 0.5 ? 1 : 0);
  return peraga(host, opsi, {
    aria: 'Peraga 3D bay gardu induk 150 kV: rel, pemisah, pemutus tenaga, trafo arus, dan arester', p: { S: 2200, pmt: 1, pms: 1, awas: 0 }, lantai: -2, simbolDiam: true,
    geseran: [{ n: 'S', label: 'Daya Hubung Singkat Rel S<sub>sc</sub>', min: 500, max: 12000, langkah: 100, teks: (v) => `${ribuan(v)} MVA` }, ...['pmt', 'pms', 'awas'].map((n) => ({ n, min: 0, max: 1, langkah: 0.01, tampil: () => false }))],
    benda: [{ id: 'rel', nama: 'Rel 150 kV', info: 'selalu bertegangan; semua bay bertemu di sini', mesh: [...rakit(portalRel), ...M.rel] }, { id: 'pt', nama: 'Trafo Tegangan (PT)', info: '150 kV/100 V, mengukur tegangan rel', mesh: rakit(pt) },
      { id: 'pms', nama: 'Pemisah (PMS)', info: (p) => (p.pms > 0.5 ? 'tertutup; hanya boleh dibuka tanpa arus' : 'terbuka: celah isolasinya terlihat'), mesh: [...rakit([...pms(X.pms1), ...pms(X.pms2)]), M.kiri, M.tengah1, M.tengah2, M.kanan] },
      { id: 'pmt', nama: 'Pemutus Tenaga (PMT) SF₆', info: (p) => `${p.pmt > 0.5 ? 'tertutup' : 'terbuka'}; kontaknya di dalam tabung, jadi keadaannya dibaca dari penunjuk`, mesh: [...rakit(pmt), tandaPmt] }, { id: 'ct', nama: 'Trafo Arus (CT)', info: 'menurunkan arus untuk relai dan meter', mesh: rakit(ct) }, { id: 'la', nama: 'Arester Surja', info: 'membuang surja petir dari saluran ke tanah', mesh: rakit(la) },
      { id: 'portal', nama: 'Portal Saluran', info: 'ujung saluran transmisi', mesh: rakit(portal) }, { id: 'k1', nama: 'Penghantar PMS–PMT', info: (p) => (p.pms > 0.5 ? 'bertegangan' : 'bebas tegangan'), mesh: [M.a] }, { id: 'k2', nama: 'Penghantar PMT–CT–PMS', info: (p) => (p.pms > 0.5 && p.pmt > 0.5 ? 'berarus' : 'tidak berarus'), mesh: [M.b] }, { id: 'k3', nama: 'Penghantar Saluran', info: (p) => (p.pms > 0.5 && p.pmt > 0.5 ? 'berarus' : 'tidak berarus'), mesh: [M.c] }],
    susun(p) {
      const b = 1 - p.pms, dekat = p.pms > 0.97, pmt = p.pmt > 0.5; ganti(M.kiri, b, () => lengan(X.pms1, b, -1)); ganti(M.tengah1, b, () => lengan(X.pms1, b, 1)); ganti(M.tengah2, b, () => lengan(X.pms2, b, -1)); ganti(M.kanan, b, () => lengan(X.pms2, b, 1));
      nyala(M.kiri, true); nyala(M.tengah1, dekat); nyala(M.a, dekat); nyala(M.tengah2, dekat && pmt); nyala(M.b, dekat && pmt); nyala(M.kanan, dekat && pmt); nyala(M.c, dekat && pmt); tandaPmt.material.color.setHex(pmt ? 0xffd60a : 0xe8e8e8); tandaPmt.material.emissiveIntensity = 0;
    },
    arah: { iso: tepi(host, 1) ? [1, -0.72, 0.62] : [0.34, -1, 0.42] }, batas: () => ({ min: [-800 * S, -480 * S, 60 * S], max: [2160 * S, 480 * S, (960 + tepi(host, 700)) * S] }), batasTetap: true, garis() {},
    label: (p) => { const z = 660, y = -300; return [...(p.awas > 0.5 ? [{ t: 'Interlock: Buka PMT Dahulu', k: 'u', p: [X.pmt * S, 0, 860 * S] }] : []), { t: 'Rel', k: 'u', p: [-250 * S, -600 * S, ZR * S], dy: -14 }, { t: 'PT', p: [X.pt * S, y * S, 0], dy: 16 }, { t: 'PMS', p: [X.pms1 * S, y * S, 0], dy: 16 }, { t: `PMT ${p.pmt > 0.5 ? 'Tutup' : 'Buka'}`, k: p.pmt > 0.5 ? 'u' : '', p: [X.pmt * S, y * S, 0], dy: 16 }, { t: 'CT', p: [X.ct * S, y * S, 510 * S], dy: -12 }, { t: 'PMS', p: [X.pms2 * S, y * S, 0], dy: 16 }, { t: 'Arester', p: [X.la * S, y * S, 0], dy: 16 }, { t: 'Saluran', p: [2080 * S, -300 * S, 890 * S], dy: 22 }]; },
    nilai: (p) => { const i = Isc(p), t = tahap(p); return ringkas(host, [['I<sub>sc</sub> = S<sub>sc</sub>/(√3·V<sub>L</sub>)', `${koma(i, 2)} kA`], ['Rating PMT', rating(i), i > 40 ? 'awas' : ''], ['Keadaan', ['Berbeban', 'Arus Terputus', 'Terisolasi'][t]], ['Aman Dirawat', t === 2 ? 'Setelah Ditanahkan' : 'Belum', t === 2 ? '' : 'awas']], [3]); },
    atas: tombol('Urutan operasi', 'operasi', ['Normal', 'Buka PMT', 'Buka PMS']),
    perbarui(p, $) { [...($('[data-operasi]')?.children || [])].forEach((b, i) => b.setAttribute('aria-pressed', String(tahap(p) === i))); },
    siap(api) {
      let jam = 0; api.$('[data-operasi]')?.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return; const i = Number(b.dataset.i), p = api.p; clearTimeout(jam);
        if (i === 0) { api.atur({ awas: 0 }); if (p.pms < 0.99) { api.menuju({ pms: 1 }, 900); jam = setTimeout(() => api.atur({ pms: 1, pmt: 1 }), 1100); } else api.atur({ pmt: 1 }); }
        if (i === 1) { api.atur({ pmt: 0, awas: 0 }); if (p.pms < 0.99) api.menuju({ pms: 1 }, 900); }
        if (i === 2) { if (p.pmt > 0.5) { api.atur({ awas: 1 }); jam = setTimeout(() => api.atur({ awas: 0 }), 3500); } else api.menuju({ pms: 0, awas: 0 }, 900); }
      });
    },
    ket: 'Kuning = bertegangan. Untuk merawat PMT: buka PMT lebih dulu, baru kedua PMS; interlock menolak bila urutannya dibalik. Rating PMT dipilih di atas arus hubung singkat rel: 2.200 MVA memberi 8,47 kA, sama dengan contoh Persamaan (9). Pada bay penghantar nyata ada PMS kedua di sisi saluran; Gambar 5 menyederhanakannya.',
  });
}

export const pasang = pilihan({ rantai, generator, trafo, konduktor, bay });
