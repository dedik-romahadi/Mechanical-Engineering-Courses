/**
 * Peraga 3D Teknik Tenaga Listrik Modul 13 (single line diagram): peralatan sistem contoh Gambar 1 di belakang, simbolnya di papan di depannya.
 * Reaktansi tiap peralatan dikonversi ke dasar bersama dengan Persamaan (3).
 */
import { T, PUTAR, koma, mesh, peraga, pilihan, tepi, ringkas, tombol, kelompok, BAHAN, gabung, kawat, pipa, dus, batang, tabung, sirip, balok, putaran, poligon, ekstrusi, rakit, geser, portal, menara, bentangan, rel, turunan, trafo, kutub, pembangkit, terminal, halaman, FASA, ZR, HP } from './gardu.js';

/** Pengenal: [nama, X pada dasar sendiri, MVA, kV pengenal, kV dasar tingkatnya]; saluran memakai ohm. */
export const ALAT = [['Generator G', 0.18, 60, 13.8, 13.8], ['Trafo T1', 0.09, 75, 150, 150], ['Saluran', 45, 0, 150, 150], ['Trafo T2', 0.08, 30, 150, 150], ['Motor M', 0.2, 4, 6.3, 6.6]];
export const keDasar = (i, S) => { const [, x, s, v, b] = ALAT[i]; return s ? x * S / s * (v / b) ** 2 : x * S / (b * b); };

function diagram(host, opsi) {
  const G = -300, R = [-222, -98, 98, 222], T1 = -160, T2 = 160, MT = 300, PA = R[1] + 44, PB = R[2] - 44, MX = [0], z0 = 30, Y = -112, z = 1.2;
  const gen = rakit(pembangkit(G, 0, 0.85)), mot = rakit(pembangkit(MT, 0, 0.6)), t1 = rakit(trafo(T1, 0, true)), t2 = rakit(trafo(T2)), rels = R.map((x, i) => rakit(i === 1 || i === 2 ? rel(x) : rel(x, 0, 34, z0)));
  const naik = (daftar, x, s, urut) => daftar.map((p, f) => pipa([p, [p[0] + 2 * s, p[1], 54], [p[0] + 9 * s, p[1], 57], [p[0] + 22 * s, p[1], 56], [x + FASA[urut(f)], p[1], z0 + 1]], 0.7, 8));
  const kuning = (g) => mesh(gabung(g), BAHAN.kuning()), kabel = [kuning(terminal(G, 0, 0.85).map((p, f) => kawat([p[0], p[1], p[2] - 1], [R[0] + FASA[f], p[1], z0 + 1], 3, 0.8))), kuning([...naik(kutub(T1, 0, true, 'rendah'), R[0], -1, (f) => 2 - f), ...kutub(T1, 0, true, 'tinggi').map((p, f) => kawat(p, [R[1] + FASA[f], p[1], ZR], 1, 0.7))]),
    kuning([bentangan(PA, PB, MX), turunan(PA, R[1]), turunan(PB, R[2])]), kuning([...kutub(T2, 0, false, 'tinggi').map((p, f) => kawat(p, [R[2] + FASA[2 - f], p[1], ZR], 1, 0.7)), ...naik(kutub(T2, 0, false, 'rendah'), R[3], 1, (f) => f)]), kuning(terminal(MT, 0, 0.6).map((p, f) => kawat([p[0], p[1], p[2] - 1], [R[3] + FASA[2 - f], p[1], z0 + 1], 2, 0.8)))];
  /* Papan simbol: garis dan cincin timbul di atas papan gelap. */
  const papan = mesh(dus(-345, Y - 34, -3, 345, Y + 34, 0), BAHAN.catTua()); papan.material.color.setHex(0x1b1b1e);
  const cincin = (x, r) => { const g = putaran([[r - 1.8, z - 1.2], [r + 1.8, z - 1.2], [r + 1.8, z + 1.2], [r - 1.8, z + 1.2], [r - 1.8, z - 1.2]], false, 48); g.translate(x, Y, 0); return g; }, garis = (a, b) => dus(a, Y - 1.3, 0, b, Y + 1.3, 2.4), kotak = (x) => dus(x - 5, Y - 5, 0, x + 5, Y + 5, 3.4);
  const huruf = (d, x) => gabung(d.map((q) => pipa(q.map(([a, b]) => [x + a, Y + b, z + 0.6]), 1.3, 8))), G_ = [[[5.5, 4.5], [2, 7.5], [-3, 6.6], [-6, 2.5], [-6, -2.5], [-3, -6.6], [2, -7.5], [6, -4.6], [6, 0], [1.2, 0]]], M_ = [[[-6, -7], [-6, 7], [0, -1.5], [6, 7], [6, -7]]];
  const simbol = [gabung([cincin(G, 17), huruf(G_, G), garis(G + 18.6, R[0])]), gabung([cincin(T1 - 8, 13), cincin(T1 + 8, 13), garis(R[0], T1 - 22.6), garis(T1 + 22.6, R[1])]), gabung([garis(R[1], R[2])]), gabung([cincin(T2 - 8, 13), cincin(T2 + 8, 13), garis(R[2], T2 - 22.6), garis(T2 + 22.6, R[3])]), gabung([cincin(MT, 17), huruf(M_, MT), garis(R[3], MT - 18.6)])].map((g) => mesh(g, BAHAN.kuning({ roughness: 0.5 })));
  const simRel = mesh(gabung(R.map((x) => dus(x - 2.6, Y - 24, 0, x + 2.6, Y + 24, 3.4))), BAHAN.putih()), pmtS = mesh(gabung([R[0] + 22, R[1] + 22, R[2] - 22].map(kotak)), BAHAN.putih());
  const beban = mesh(gabung([dus(R[2] - 1.2, Y - 31, 0, R[2] + 1.2, Y - 22, 2.4), ekstrusi(poligon([[R[2] - 5, Y - 28], [R[2] + 5, Y - 28], [R[2], Y - 34]].reverse()), 3)]), BAHAN.putih());
  const tautan = [[G, 48, -17], [T1, 40, -13], [0, 60, -2], [T2, 40, -13], [MT, 30, -17]].map(([x, , d]) => mesh(gabung([dus(x - 0.7, Y - d, 0.2, x + 0.7, -40, 0.9)]), BAHAN.alum()));
  const DAFTAR = [-1, 0, 1, 2, 3, 4].map((lihat) => ({ lihat })), kel = kelompok('lihat', DAFTAR, (p, i) => p.lihat === i - 1), aktif = (p, i) => p.lihat < 0 || p.lihat === i;
  const b = (id, nama, info, m) => ({ id, nama, info, mesh: m }), peng = (i) => { const [, x, s, v] = ALAT[i]; return s ? `${s} MVA, ${koma(v, v % 1 ? 1 : 0)} kV, X = ${koma(x, 2)} pu` : '45 Ω, 80 km'; }, isi = (i) => (p) => `${peng(i)} → ${koma(keDasar(i, p.S), 4)} pu`;
  const fisik = [[...gen, kabel[0]], [...t1, kabel[1]], [...rakit([...portal(PA), ...portal(PB), ...MX.flatMap((x) => menara(x))]), kabel[2]], [...t2, kabel[3]], [...mot, kabel[4]]];
  return peraga(host, opsi, {
    aria: 'Peraga 3D generator, dua transformator, saluran 150 kV, dan motor, dengan simbol single line diagram di papan di depannya', p: { S: 100, lihat: -1 }, lantai: -3, simbolDiam: true,
    geseran: [{ n: 'S', label: 'Daya Dasar, S<sub>base</sub>', min: 10, max: 200, langkah: 10, teks: (v) => `${v} MVA` }, { n: 'lihat', min: -1, max: 4, langkah: 1, tampil: () => false }],
    benda: [...fisik.map((m, i) => b(`a${i}`, ALAT[i][0], isi(i), m)), ...simbol.map((m, i) => b(`s${i}`, `Simbol ${ALAT[i][0]}`, isi(i), [m])), ...rels.map((m, i) => b(`r${i}`, `Rel ${i + 1}`, ['13,8 kV', '150 kV', '150 kV, beban 20 MW', '6,6 kV'][i], m)), b('simrel', 'Simbol Rel', 'garis tebal', [simRel]), b('pmt', 'Simbol PMT', 'kotak: pemutus tenaga', [pmtS]), b('beban', 'Simbol Beban', 'panah: 20 MW di rel 3', [beban]), ...tautan.map((m, i) => ({ ...b(`t${i}`, 'Pasangan', 'alat dan simbolnya', [m]), tampil: (p) => p.lihat === i })), b('papan', 'Papan Diagram', '', [papan]), b('tanah', 'Halaman', '', halaman([-345, -40, -66, 40], [66, -40, 345, 40]))],
    susun(p) { simbol.forEach((m, i) => { m.material.color.setHex(aktif(p, i) ? 0xf2a900 : 0x6c6d72); }); kabel.forEach((m, i) => { m.material.color.setHex(aktif(p, i) ? 0xf2a900 : 0x8d9095); }); },
    arah: { iso: tepi(host, 1) ? [-0.3, -1, 1.1] : [0, -1, 0.72] }, batas: () => ({ min: [-338, -146, 0], max: [338, 40, 88 + tepi(host, 110)] }), batasTetap: true, garis() {},
    label: (p) => [...[[G, 0], [T1, 1], [0, 2], [T2, 3], [MT, 4]].map(([x, i]) => ({ t: `${koma(keDasar(i, p.S), i === 4 ? 2 : 3)} pu`, k: aktif(p, i) ? 'u' : '', p: [x, Y - 18, 0], dy: 22 })), ...[[G, 0, 50], [T1, 1, HP], [0, 2, 92], [T2, 3, HP], [MT, 4, 36]].filter(([, i]) => aktif(p, i)).map(([x, i, h]) => ({ t: ALAT[i][0], p: [x, 0, h], dy: -14 })), ...R.map((x, i) => ({ t: `Rel ${i + 1}`, p: [x, Y + 24, 2], dy: -8 }))],
    nilai: (p) => { const i = p.lihat; return i < 0 ? ringkas(host, [['S<sub>base</sub>', `${p.S} MVA`], ['Jumlah G sampai Rel 3', `${koma(keDasar(0, p.S) + keDasar(1, p.S) + keDasar(2, p.S), 3)} pu`]], []) : ringkas(host, [[ALAT[i][0], peng(i)], ...(ALAT[i][2] ? [['Faktor S', koma(p.S / ALAT[i][2], 3)], ['Faktor V²', koma((ALAT[i][3] / ALAT[i][4]) ** 2, 3)]] : [['Z<sub>base</sub>', `${koma(22500 / p.S, p.S % 100 ? 1 : 0)} Ω`]]), ['X pada Dasar Baru', `${koma(keDasar(i, p.S), 4)} pu`]], [2]); },
    atas: tombol('Peralatan yang ditinjau', 'lihat', ['Semua', 'Generator', 'Trafo T1', 'Saluran', 'Trafo T2', 'Motor']), ...kel,
    ket: 'Tiap alat di belakang berpasangan dengan satu simbol di papan depan: lingkaran untuk mesin, dua lingkaran untuk trafo, garis tebal untuk rel, kotak untuk PMT, dan panah untuk beban. Angka di bawah simbol adalah reaktansinya pada daya dasar yang dipilih; pada 100 MVA hasilnya sama dengan Tabel 3. Bentuk peralatan khas, tidak berskala.',
  });
}

export const pasang = pilihan({ diagram });
