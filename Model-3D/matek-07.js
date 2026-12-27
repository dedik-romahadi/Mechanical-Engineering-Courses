/**
 * Peraga 3D Matematika Teknik Modul 7: lendutan balok EI·y⁗ = w dengan empat syarat batas.
 * Kantilever: y = w·x²(6L² − 4Lx + x²)/(24EI). Dua tumpuan: y = w·x(L³ − 2Lx² + x³)/(24EI).
 */
import { T, koma, silinder, mesh, ganti, logam, kuning, peraga, pilihan, tombol, kelompok, rangkai, rapi, grafik, gabung, geser, keY, balok, baut, cat } from './sistem-alat.js';

const L = 2000, B = 50, E = 200000, P = 340, SKX = P / L, FAK = 0.6, Z = 128, NB = 9;   // mm, MPa; panjang gambar; mm gambar per mm lendutan

function balokLentur(host, opsi) {
  const I = (p) => B * p.h ** 3 / 12, y = (p, x) => p.w / (24 * E * I(p)) * (p.j ? x * (L ** 3 - 2 * L * x * x + x ** 3) : x * x * (6 * L * L - 4 * L * x + x * x)), dy = (p, x) => p.w / (24 * E * I(p)) * (p.j ? L ** 3 - 6 * L * x * x + 4 * x ** 3 : 12 * L * L * x - 12 * L * x * x + 4 * x ** 3);
  const maks = (p) => y(p, p.j ? L / 2 : L), tb = (p) => p.h * 0.36, F = (p) => FAK * Math.min(1, p.b);
  const bentuk = (p) => { const n = 48, t = tb(p), s = new T.Shape(), a = [], b = []; for (let i = 0; i <= n; i++) { const x = L * i / n, d = Math.atan(dy(p, x) * F(p) / SKX), c = [x * SKX, -y(p, x) * F(p)]; a.push([c[0] + Math.sin(d) * t / 2, c[1] + Math.cos(d) * t / 2]); b.push([c[0] - Math.sin(d) * t / 2, c[1] - Math.cos(d) * t / 2]); } [...b, ...a.reverse()].forEach(([u, v], i) => (i ? s.lineTo(u, v) : s.moveTo(u, v))); s.closePath(); const g = kotakY(s, 36); return g; };
  const kotakY = (s, l) => { const g = eks(s, l); g.rotateX(Math.PI / 2); return geser(g, 0, l / 2, 0); }, eks = (s, l) => new T.ExtrudeGeometry(s, { depth: l, bevelEnabled: false, curveSegments: 2 });
  const bm = mesh(null, kuning({ mm: true })), alas = mesh(balok(-60, -56, 0, 460, 112, 10, 8), logam(0x74777c, { mm: true }));
  const dinding = mesh(gabung([balok(-40, -42, 10, 40, 84, 158, 4), ...[[-24, 60], [24, 60], [-24, 152], [24, 152]].map(([v, z]) => { const g = baut(0, 0, 0, 9); g.rotateY(Math.PI / 2); return geser(g, 0, v, z); })]), logam(0x5b5e63, { mm: true }));
  const kiri = mesh(null, logam(0x9a9da2, { mm: true })), kanan = mesh(null, logam(0x9a9da2, { mm: true })), beban = Array.from({ length: NB }, () => mesh(null, cat(0x3a3d42)));
  const jx = (i) => L * (i + 0.5) / NB, k2 = kelompok('jenis', [{ j: 0 }, { j: 1 }], (p, i) => p.j === i);
  const gr = grafik('Grafik lendutan di sepanjang balok', (p) => ({ x: [0, L], y: [-Math.max(8, maks(p) * 1.15), Math.max(8, maks(p) * 1.15) * 0.12], sumbu: 'x (m)', kiri: '0', kanan: '2', kurva: [{ f: (x) => -y(p, x), w: 'u', nama: 'lendutan y(x)' }], datar: [{ y: 0, w: 'p', nama: 'balok sebelum dibebani' }] }), 110);
  return peraga(host, opsi, {
    aria: 'Peraga 3D balok kuning yang melendut di bawah beban merata, dijepit di dinding atau ditumpu di kedua ujung', p: { j: 0, w: 0.4, h: 40, b: 1 }, lantai: 0,
    atas: tombol('Jenis tumpuan', 'jenis', ['Kantilever', 'Dua Tumpuan']),
    geseran: [{ n: 'w', label: 'Beban Merata w', min: 0.1, max: 1, langkah: 0.05, teks: (v) => `${rapi(v, 2)} kN/m` }, { n: 'h', label: 'Tinggi Penampang h', min: 32, max: 60, langkah: 2, teks: (v) => `${Math.round(v)} mm` }, { n: 'j', min: 0, max: 1, langkah: 1 }, { n: 'b', min: 0, max: 3, langkah: 1e-6 }],
    benda: [{ id: 'alas', nama: 'Meja', info: '', mesh: [alas] }, { id: 'balok', nama: 'Balok Baja', info: (p) => `50 × ${Math.round(p.h)} mm, panjang 2 m`, mesh: [bm], pose: (p, pos) => pos.set(0, 0, Z) }, { id: 'dinding', nama: 'Jepitan', info: 'y(0) = 0 dan y′(0) = 0', mesh: [dinding], tampil: (p) => !p.j },
      { id: 'kiri', nama: 'Tumpuan Sendi', info: 'y(0) = 0 dan y″(0) = 0', mesh: [kiri], tampil: (p) => !!p.j }, { id: 'kanan', nama: 'Tumpuan Rol', info: 'y(L) = 0 dan y″(L) = 0', mesh: [kanan], tampil: (p) => !!p.j },
      ...beban.map((m, i) => ({ id: `w${i}`, nama: 'Beban Merata', info: (p) => `w = ${rapi(p.w, 2)} kN/m`, mesh: [m], pose: (p, pos, q) => { const x = jx(i), d = Math.atan(dy(p, x) * F(p) / SKX); pos.set(x * SKX + Math.sin(d) * (tb(p) / 2 + 0.3), 0, Z - y(p, x) * F(p) + Math.cos(d) * (tb(p) / 2 + 0.3)); q.setFromAxisAngle(new T.Vector3(0, 1, 0), d); } }))],
    susun(p) { ganti(bm, [p.j, p.w, p.h, Math.round(Math.min(1, p.b) * 200)], () => bentuk(p)); const t = Math.round((6 + 26 * p.w) * 10) / 10; for (const m of beban) ganti(m, t, () => balok(-15.5, -16, 0, 31, 32, t, 2, 0.8)); for (const [m, x, r] of [[kiri, 0, 0], [kanan, P, 1]]) ganti(m, p.h, () => { const a = Z - tb(p) / 2 - 0.4; return gabung([balok(x - 22, -26, 10, 44, 52, 14, 3), ...(r ? [geser(keY(silinder(9, -24, 48)), x, 0, 33)] : []), balok(x - 7, -22, r ? 42 : 24, 14, 44, a - (r ? 42 : 24), 2)]); }); },
    arah: { iso: [0.4, -1, 0.34] }, batas: () => ({ min: [-60, -58, 0], max: [432, 58, 200] }), batasTetap: true,
    garis(p, G) { G.putus([4, -19, Z], [P - 4, -19, Z], 'p'); },
    ukuran: (p) => { const x = p.j ? L / 2 : L, d = maks(p) * F(p); return d > 5 ? [[[x * SKX, -18, Z], [x * SKX, -18, Z - d], p.j ? [0, -20, 0] : [26, 0, 0], `y = ${rapi(maks(p) * Math.min(1, p.b))} mm`, { w: 'u', dx: p.j ? 0 : 18, dy: p.j ? 20 : 0 }]] : []; },
    label: (p) => [{ t: `w = ${rapi(p.w, 2)} kN/m`, p: [jx(6) * SKX, 0, Z + 22 + 26 * p.w], dy: -14 }, ...(p.j ? [{ t: 'Sendi', p: [0, -26, 40], dy: 34 }, { t: 'Rol', p: [P, -26, 40], dy: 34 }] : [{ t: 'Jepitan', p: [-20, 0, 168], dy: -20 }])],
    nilai: (p) => [['EI', `${koma(E * I(p) / 1e9, 1)} kN·m²`], ['y Maksimum', `${rapi(maks(p))} mm`], [p.j ? 'y″(0), y″(L)' : 'y″(L), y‴(L)', '0']],
    jalan: { nama: 'Pasang Beban', detik(p, dt) { p.b = p.b >= 3 ? 0 : p.b + dt * 0.7; } }, bawah: gr.html, ...rangkai(gr, k2),
    ket: 'EI·y⁗ = w diintegralkan empat kali, jadi ada empat konstanta. Kantilever memakai y(0) = y′(0) = 0 di jepitan dan y″(L) = y‴(L) = 0 di ujung bebas. Balok dua tumpuan memakai y = y″ = 0 di kedua ujung. Beban yang sama melendutkan kantilever 9,6 kali lebih besar. Lendutan digambar diperbesar.',
  });
}
export const pasang = pilihan({ balokLentur });
