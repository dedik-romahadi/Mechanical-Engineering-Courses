/**
 * Peraga 3D Teknik Tenaga Listrik Modul 5: hubungan bintang dan segitiga pada kotak terminal motor (Gambar 5, Persamaan 9).
 */
import { PUTAR, koma, mesh, revolusi, ganti, peraga, pilihan, tepi, ringkas, tombol, kelompok, BAHAN, gabung, pipa, dus, balok, tabung, keY, rakit } from './listrik.js';

const SQ3 = Math.sqrt(3), Z = Math.hypot(30, 15);                                                        // beban contoh 30 + j15 Ω per fasa

/* Kotak terminal terbuka, satuan mm. Baris bawah U1 V1 W1, baris atas W2 U2 V2 (penempatan baku). */
function terminal(host, opsi) {
  const X = [-34, 0, 34], ZB = -17, ZA = 17, BAWAH = ['U1', 'V1', 'W1'], ATAS = ['W2', 'U2', 'V2'], semua = [...X.map((x) => [x, ZB]), ...X.map((x) => [x, ZA])], keDepan = (g, x, y, z) => { g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
  const cincin = (x, y, z, r0, r1, t, n = 36) => { const g = keY(revolusi([[r0, 0], [r1, 0], [r1, t], [r0, t], [r0, 0]], PUTAR, n)); g.translate(x, y, z); return g; }, mur = (x, y, z, t = 5) => cincin(x, y, z, 2.9, 6.2, t, 6);
  const kotak = rakit([['cat', gabung([dus(-72, 14, -58, 72, 18, 58), dus(-72, -30, -58, -67, 14, 58), dus(67, -30, -58, 72, 14, 58), dus(-67, -30, 53, 67, 14, 58), dus(-67, -30, -58, -44, 14, -53), dus(44, -30, -58, 67, 14, -53), dus(-44, 4, -58, 44, 14, -53), dus(-44, -30, -58, 44, -22, -53), ...[-17, 17].map((x) => dus(x - 5, -22, -58, x + 5, 4, -53))])], ['catTua', balok(0, 9, -32, 104, 10, 64, 2)], ['baja', gabung([[-62, -46], [62, -46], [-62, 46], [62, 46]].map(([x, z]) => cincin(x, -30, z, 0, 4, 6, 24)))], ['karet', gabung(X.map((x) => { const g = tabung(x, -9, -66, 9, 14, 28); return g; }))]]);
  const pasak = rakit([['tembaga', gabung(semua.map(([x, z]) => keDepan(tabung(0, 0, 0, 2.9, 30, 20), x, 4, z)))], ['galv', gabung(semua.map(([x, z]) => mur(x, -4.4, z, 8.4)))]]), penutup = rakit([['galv', gabung(semua.map(([x, z]) => mur(x, z === ZB ? -14.6 : -12, z)))]]);
  const bilah = (x0, z0, x1, z1) => { const w = 6.5; return dus(Math.min(x0, x1) - w, -7, Math.min(z0, z1) - w, Math.max(x0, x1) + w, -4.4, Math.max(z0, z1) + w); };
  const ganjal = mesh(gabung(X.map((x) => cincin(x, -7, ZB, 2.9, 6.4, 2.6))), BAHAN.galv());                                  // pengisi tempat bilah saat bintang
  const batang = mesh(null, BAHAN.kuning()), kabel = rakit([['karet', gabung(X.map((x) => pipa([[x, -9, -100], [x, -9, -52], [x, -9, -44], [x, -8.3, -34]], 4.2, 18)))], ['tembaga', gabung(X.map((x) => pipa([[x, -8.3, -34], [x, -8.3, -28]], 2.6, 14)))], ['galv', gabung(X.flatMap((x) => [cincin(x, -9.6, ZB, 3, 6.6, 2.6), dus(x - 3.4, -9.6, -29, x + 3.4, -7, ZB - 5)]))]]);
  const Vf = (p) => (p.k ? p.V : p.V / SQ3), If = (p) => Vf(p) / Z, IL = (p) => If(p) * (p.k ? SQ3 : 1), P = (p) => 3 * If(p) ** 2 * 30 / 1000, kel = kelompok('hubungan', [{ k: 0 }, { k: 1 }], (p, i) => p.k === i);
  return peraga(host, opsi, {
    aria: 'Peraga 3D kotak terminal motor tiga fasa dengan bilah hubung bintang atau segitiga', p: { V: 400, k: opsi.k ?? 0 }, lantai: -112, simbolDiam: true,
    geseran: [{ n: 'V', label: 'Tegangan Saluran V<sub>L</sub>', min: 200, max: 690, langkah: 10, teks: (v) => `${Math.round(v)} V` }, { n: 'k', min: 0, max: 1, langkah: 1, tampil: () => false }],
    benda: [{ id: 'kotak', nama: 'Kotak Terminal', info: 'tutupnya dilepas', mesh: kotak }, { id: 'pasak', nama: 'Enam Terminal', info: 'kumparan U1–U2, V1–V2, dan W1–W2; ujung kumparan yang sama tidak pernah berhadapan tegak', mesh: pasak },
      { id: 'bilah', nama: 'Bilah Hubung', info: (p) => (p.k ? 'segitiga: U1–W2, V1–U2, W1–V2' : 'bintang: W2, U2, dan V2 menjadi titik netral'), mesh: [batang] }, { id: 'kabel', nama: 'Kabel Sumber L1, L2, L3', info: (p) => `arus saluran ${koma(IL(p), 2)} A`, mesh: kabel }, { id: 'ganjal', nama: 'Cincin Ganjal', info: 'mengisi tempat bilah pada hubungan bintang', mesh: [ganjal], tampil: (p) => !p.k }, { id: 'mur', nama: 'Mur Pengunci', info: 'mengencangkan bilah dan sepatu kabel', mesh: penutup }],
    susun(p) { ganti(batang, p.k, () => (p.k ? gabung(X.map((x) => bilah(x, ZB, x, ZA))) : bilah(X[0], ZA, X[2], ZA))); },
    arah: { iso: [0.34, -1, 0.3] }, batas: () => ({ min: [-76, -40, -100], max: [76, 20, 62 + tepi(host, 66)] }), batasTetap: true, garis() {},
    label: (p) => [...X.map((x, i) => ({ t: BAWAH[i], p: [x, -24, ZB], dx: 24 })), ...X.map((x, i) => ({ t: ATAS[i], p: [x, -24, ZA], dy: -22 })), { t: p.k ? 'Tiga Bilah Tegak' : 'Titik Netral', k: 'u', p: [p.k ? -40 : -40, -8, p.k ? 2 : ZA], dx: -62 }, ...X.map((x, i) => ({ t: `L${i + 1}`, p: [x, -10, -90], dx: 18 }))],
    nilai: (p) => ringkas(host, [['V<sub>fasa</sub>', `${koma(Vf(p), Math.abs(Vf(p) % 1) < 0.05 ? 0 : 1)} V`], ['I<sub>fasa</sub>', `${koma(If(p), 2)} A`], ['I<sub>L</sub>', `${koma(IL(p), 2)} A`], ['P', `${koma(P(p), 2).replace(/,?0+$/, '')} kW`]], [1]),
    atas: tombol('Hubungan', 'hubungan', ['Bintang (Y)', 'Segitiga (Δ)']), ...kel,
    ket: 'Hanya letak bilah yang berubah; kumparannya tetap sama, 30 + j15 Ω per fasa. Pada 400 V hubungan segitiga memberi I<sub>fasa</sub> 11,93 A dan I<sub>L</sub> 20,66 A, sama dengan Persamaan (9). Pindah ke bintang: tegangan fasa turun √3 kali, sedangkan arus saluran dan daya tinggal sepertiga; prinsip ini dipakai pada start bintang–segitiga.',
  });
}

export const pasang = pilihan({ terminal });
