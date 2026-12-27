/**
 * Peraga 3D Teknik Tenaga Listrik Modul 10: pengubah tap pada regulator tegangan bertingkat (Gambar 5, Persamaan 5).
 * Susunan khas regulator 32 tingkat: delapan tap lilitan seri, dua jari kontak, dan sakelar pembalik.
 */
import { T, PUTAR, koma, mesh, revolusi, ganti, peraga, pilihan, tepi, ringkas, BAHAN, gabung, pipa, heliks, dus, balok, tabung, keY, rakit } from './listrik.js';

const pas = (v, d) => koma(v, d).replace(/,(\d*?)0+$/, (_, a) => (a ? `,${a}` : ''));                    // tanpa nol di ujung desimal

function regulator(host, opsi) {
  const R = 46, XD = 62, ZD = 78, XK = -78, sudut = (i) => (210 - i * 30) / 180 * Math.PI, LEBAR = 11 / 180 * Math.PI, titik = (i, r = R) => [XD + r * Math.cos(sudut(i)), ZD + r * Math.sin(sudut(i))];
  const cakram = (x, y, z, r, t, n = 40) => { const g = keY(tabung(0, 0, 0, r, t, n)); g.translate(x, y, z); return g; };
  const papan = rakit([['serat', cakram(XD, 0, ZD, 62, 5, 72)], ['baja', cakram(XD, -16, ZD, 5, 21, 28)], ['serat', dus(XD - 34, 0, -2, XD + 34, 5, 20)], ['galv', gabung([dus(XD - 52, 0, -10, XD - 44, 8, 40), dus(XD + 44, 0, -10, XD + 52, 8, 40), dus(XK - 34, -26, -10, XD + 56, 30, -4)])]]);
  const kontak = Array.from({ length: 9 }, (_, i) => { const [x, z] = titik(i); return mesh(cakram(x, -7, z, 7, 7, 36), BAHAN.tembaga()); });
  const jari = [0, 1].map((k) => mesh(gabung([(() => { const g = dus(8, -13 - k * 3.6, -2, R + 3, -10.4 - k * 3.6, 2); return g; })(), (() => { const g = dus(R - 4, -10.5 - k * 3.6, -2, R + 3, -7, 2); return g; })(), cakram(0, -13 - k * 3.6, 0, 9, 2.6, 28)]), BAHAN.alum()));
  /** Lilitan seri: delapan bagian sepanjang kaki inti; bagian ke-i aktif bila tap yang dipilih melewatinya. */
  const zS = (i) => 26 + i * 13, bagian = Array.from({ length: 8 }, (_, i) => mesh(gabung([(() => { const t = heliks(23, 0, 4, zS(i) + 1.6, zS(i) + 11.4, 60).map(([x, a, b]) => [XK + a, b, x]); return pipa(t, 1.75, 10); })()]), BAHAN.tembaga()));
  const inti = rakit([['inti', gabung([dus(XK - 11, -11, 2, XK + 11, 11, 150), dus(XK - 58, -11, -4, XK + 11, 11, 14), dus(XK - 58, -11, 142, XK + 11, 11, 160), dus(XK - 58, -11, 14, XK - 40, 11, 142)])], ['catTua', (() => { const g = revolusi([[12, 20], [18.5, 20], [18.5, 136], [12, 136], [12, 20]], PUTAR, 48); g.translate(XK, 0, 0); return g; })()]]);
  const hantar = rakit([['tembaga', gabung(Array.from({ length: 9 }, (_, i) => { const [x, z] = titik(i), zz = zS(i) + (i === 8 ? -1 : 0); return pipa([[XK + 22, 6, zz], [XK + 40 + i * 2.6, 14 + i * 1.6, zz], [XD - 68, 14 + i * 1.6, 46 + i * 8], [x - 4, 14 + i * 1.6, z], [x, 12, z], [x, 1, z]], 0.9, 8); }))]]);
  const pembalik = mesh(null, BAHAN.kuning()), kp = rakit([['tembaga', gabung([[XD - 22, 14], [XD + 22, 14], [XD, 2]].map(([x, z]) => cakram(x, -6, z, 4.6, 6, 28)))]]);
  const tap = (p) => { const m = Math.abs(p.n); return [Math.ceil(m / 2), Math.floor(m / 2)]; }, V = (p) => p.V * (1 + 0.00625 * p.n), auto = (v) => Math.max(-16, Math.min(16, Math.round((20 / v - 1) / 0.00625))), q = new T.Vector3(0, -1, 0), tanda = (n) => (n > 0 ? '+' : n < 0 ? '−' : '');
  return peraga(host, opsi, {
    aria: 'Peraga 3D pengubah tap regulator tegangan 32 tingkat dengan lilitan seri, sembilan kontak, dua jari, dan sakelar pembalik', p: { V: 19.4, n: 5 }, lantai: -10, simbolDiam: true,
    geseran: [{ n: 'V', label: 'Tegangan Masuk V<sub>in</sub>', min: 18, max: 22, langkah: 0.1, teks: (v) => `${koma(v, Math.abs(v - Math.round(v)) < 0.01 ? 0 : 1)} kV` }, { n: 'n', label: 'Nomor Tingkat n', min: -16, max: 16, langkah: 1, teks: (v) => `${tanda(Math.round(v))}${Math.abs(Math.round(v))}` }],
    benda: [{ id: 'inti', nama: 'Inti dan Lilitan Shunt', info: 'lilitan shunt tersambung ke tegangan penyulang', mesh: inti }, ...bagian.map((m, i) => ({ id: `s${i}`, nama: `Lilitan Seri Bagian ${i + 1}`, info: (p) => (i < tap(p)[1] ? 'dilalui penuh: menambah atau mengurangi 1,25 %' : i < tap(p)[0] ? 'dijembatani kedua jari: berpengaruh setengahnya, 5/8 %' : 'tidak dipakai'), mesh: [m] })),
      { id: 'hantar', nama: 'Penghantar Tap', info: 'dari tiap bagian lilitan ke kontak tetap', mesh: hantar }, { id: 'papan', nama: 'Papan Kontak', info: 'bahan isolasi', mesh: papan }, ...kontak.map((m, i) => ({ id: `k${i}`, nama: i ? `Kontak Tap ${i}` : 'Kontak Netral', info: i ? `${pas(i * 1.25, 2)} % lilitan seri` : 'tidak menambah tegangan', mesh: [m] })),
      ...jari.map((m, k) => ({ id: `j${k}`, nama: `Jari Kontak ${k + 1}`, info: 'kedua jari bergantian melangkah sehingga beban tidak pernah terputus', mesh: [m], pose: (p, pos, u) => { pos.set(XD, 0, ZD); const t = tap(p)[k], b = Math.abs(p.n) % 2 ? 0 : (k ? -1 : 1) * LEBAR * 0.34; u.setFromAxisAngle(q, sudut(t) - b); } })), { id: 'kp', nama: 'Kontak Pembalik', info: 'kiri menaikkan, kanan menurunkan', mesh: kp }, { id: 'balik', nama: 'Sakelar Pembalik', info: (p) => (p.n > 0 ? 'lilitan seri menambah tegangan' : p.n < 0 ? 'lilitan seri mengurangi tegangan' : 'berpindah hanya saat jari di netral'), mesh: [pembalik] }],
    susun(p) {
      const [a, b] = tap(p); bagian.forEach((m, i) => m.material.color.setHex(i < b ? 0xffc21a : i < a ? 0xe0a44a : 0x8c5a3c)); kontak.forEach((m, i) => m.material.color.setHex(i === a || i === b ? 0xffc21a : 0xc47a48));
      ganti(pembalik, p.n < 0, () => { const x = p.n < 0 ? XD + 22 : XD - 22; return gabung([pipa([[XD, -7.6, 2], [x, -7.6, 14]], 2, 12), cakram(XD, -9, 2, 3.4, 3, 24), cakram(x, -9, 14, 3.4, 3, 24)]); });
    },
    arah: { iso: [0.2, -1, 0.24] }, batas: () => ({ min: [XK - 62, -26, -12], max: [XD + 66 + tepi(host, 12), 34, 204 + tepi(host, 60)] }), batasTetap: true, garis() {},
    label: (p) => [...kontak.map((_, i) => { const [x, z] = titik(i, R + 11); return { t: i ? String(i) : 'N', k: tap(p).includes(i) ? 'u' : '', p: [x, -8, z] }; }), { t: 'Lilitan Seri', k: 'u', p: [XK, -24, zS(8)], dy: -20 }, { t: p.n < 0 ? 'Turun' : 'Naik', k: 'u', p: [p.n < 0 ? XD + 22 : XD - 22, -9, 14], dx: p.n < 0 ? 40 : -40 }, { t: 'Inti', p: [XK - 49, -11, 60], dx: -4 }],
    nilai: (p) => { const v = V(p), ok = v >= 19 && v <= 21; return ringkas(host, [['V<sub>in</sub>', `${pas(p.V, 1)} kV`], ['1 + 0,00625n', pas(1 + 0.00625 * p.n, 5)], ['V<sub>out</sub>', `${pas(v, 2)} kV ${ok ? '✓' : '✗'}`, ok ? '' : 'awas'], ['Jari pada Tap', tap(p)[0] === tap(p)[1] ? (tap(p)[0] ? `${tap(p)[0]}` : 'N') : `${tap(p)[1] || 'N'} dan ${tap(p)[0]}`]], [0, 1]); },
    atas: '<div class="baris"><span class="grup" role="group" aria-label="Pengatur" data-atur><button type="button" data-i="0">Netral</button><button type="button" data-i="1">Atur ke 20 kV</button></span></div>',
    perbarui(p, $) { [...($('[data-atur]')?.children || [])].forEach((b, i) => b.setAttribute('aria-pressed', String(i ? p.n === auto(p.V) && p.n !== 0 : p.n === 0))); },
    siap(api) { api.$('[data-atur]')?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) api.atur({ n: b.dataset.i === '1' ? auto(api.p.V) : 0 }); }); },
    ket: 'Delapan tap menjadi 16 tingkat karena kedua jari boleh berdiri pada satu kontak (genap) atau menjembatani dua kontak (ganjil); sakelar pembalik menggandakannya menjadi 32. Untuk V<sub>in</sub> 19,4 kV dibutuhkan n = +5, sama dengan contoh Persamaan (5); V<sub>out</sub> 20,01 kV karena tiap tingkat 0,625 % dari V<sub>in</sub>, bukan 125 V tetap. Batas ✓ memakai 20 kV ± 5 %. Susunan kontak khas; reaktor penyeimbang antara kedua jari tidak digambar.',
  });
}

export const pasang = pilihan({ regulator });
