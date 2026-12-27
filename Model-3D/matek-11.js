/**
 * Peraga 3D Matematika Teknik Modul 11: hammer test pada braket. Ketukan palu dimodelkan δ(t);
 * respons impulsnya h(t) = invers Laplace dari 1/(s² + cs + k). Bawaannya Contoh 1: y″ + 4y′ + 13y = δ(t).
 */
import { T, koma, silinder, bajaHitam, mesh, ganti, logam, kuning, peraga, pilihan, rapi, grafik, gabung, geser, keX, balok, baut, cat, nirkarat, pipa, lengkung } from './sistem-alat.js';

const P = 200, ZP = 112, SK = 90, TA = -0.4, TM = 4;              // panjang pelat, sumbu pelat, mm gambar per satuan h, rentang waktu

function palu(host, opsi) {
  const h = (p, t = p.t) => { if (t <= 0) return 0; const a = p.c / 2, D = p.k - a * a, e = Math.exp(-a * t); if (Math.abs(D) < 1e-6) return t * e; const w = Math.sqrt(Math.abs(D)); return D > 0 ? e * Math.sin(w * t) / w : e * Math.sinh(w * t) / w; };
  const d = (p) => h(p) * SK, lentur = (p, x) => -d(p) * (x / P) ** 2 * (3 - x / P) / 2, zT = (p) => ZP + lentur(p, P), mir = (p) => 1.5 * d(p) / P, naik = (p) => (p.t < 0 ? 70 * (p.t / TA) ** 1.6 : 70 * (1 - Math.exp(-7 * p.t)));
  const alas = mesh(balok(-56, -62, 0, 330, 124, 10, 8), logam(0x74777c, { mm: true })), dinding = mesh(gabung([balok(-44, -40, 10, 44, 80, 160, 4), ...[[-24, 44], [24, 44], [-24, 148], [24, 148]].map(([v, z]) => { const g = baut(0, 0, 0, 9); g.rotateY(Math.PI / 2); return geser(g, 0, v, z); })]), logam(0x5b5e63, { mm: true }));
  const pelat = mesh(null, logam(0x9a9da2, { mm: true })), ujung = mesh(balok(-24, -28, 3.4, 48, 56, 30, 4, 1), kuning({ mm: true })), sensor = mesh(gabung([geser(silinder(7, 0, 11, 1), 8, 16, 33.6), geser(silinder(3, 0, 5, 0.4), 8, 16, 44.6)]), cat(0xc23a2e));
  const kabel = mesh(null, bajaHitam({ color: 0x1b1c1e })), kepala = mesh(gabung([silinder(4, 0, 6, 0.6), geser(silinder(11, 0, 34, 1.4), 0, 0, 6), geser(silinder(8, 0, 12, 1), 0, 0, 40)]), nirkarat()), gagang = mesh(gabung([geser(keX(silinder(4.4, 10, 96, 1)), 0, 0, 23), geser(keX(silinder(7, 60, 48, 2)), 0, 0, 23)]), cat(0x8a5a2c));
  const bentuk = (p) => { const n = 40, s = new T.Shape(), a = [], b = []; for (let i = 0; i <= n; i++) { const x = i / n * (P + 24), y = x <= P ? lentur(p, x) : lentur(p, P) - (x - P) * mir(p); a.push([x, y + 3]); b.push([x, y - 3]); } [...b, ...a.reverse()].forEach(([u, v], i) => (i ? s.lineTo(u, v) : s.moveTo(u, v))); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 56, bevelEnabled: false, curveSegments: 2 }); g.rotateX(Math.PI / 2); return geser(g, 0, 28, ZP); };
  const gr = grafik('Grafik respons impuls h(t)', (p) => { const m = Math.max(...Array.from({ length: 80 }, (_, i) => h(p, i * 0.03))); return { x: [TA, TM], y: [-0.8 * m, 1.15 * m], sumbu: 't (s)', kiri: '−0,4', kanan: '4', kurva: [{ titik: [[0, 0], [0, 1.15 * m]], w: 'm', putus: true, nama: 'δ(t)' }, { f: (t) => h(p, t), w: 'u', nama: 'h(t)' }], datar: [{ y: 0, w: 'a' }], kini: p.t, titik: [[p.t, h(p), 'u']] }; });
  return peraga(host, opsi, {
    aria: 'Peraga 3D palu uji yang mengetuk ujung braket; sensor merah merekam getaran braket sesudah ketukan', p: { c: 4, k: 13, t: 0.3 }, lantai: 0,
    geseran: [{ n: 'c', label: 'Redaman c', min: 0.5, max: 8, langkah: 0.5, teks: (v) => rapi(v) }, { n: 'k', label: 'Kekakuan k', min: 5, max: 40, langkah: 1, teks: (v) => String(Math.round(v)) }, { n: 't', label: 'Waktu t', min: TA, max: TM, langkah: 0.01, teks: (v) => `${koma(v, 2)} s` }],
    benda: [{ id: 'alas', nama: 'Meja dan Penjepit', info: 'diam', mesh: [alas, dinding] }, { id: 'pelat', nama: 'Braket', info: 'pangkalnya dijepit', mesh: [pelat] }, { id: 'ujung', nama: 'Massa Ujung', info: (p) => `h = ${koma(h(p), 3)}`, mesh: [ujung], pose: (p, pos, q) => { pos.set(P, 0, zT(p)); q.setFromAxisAngle(new T.Vector3(0, 1, 0), mir(p)); } },
      { id: 'sensor', nama: 'Akselerometer', info: 'merekam respons getar', mesh: [sensor], pose: (p, pos, q) => { pos.set(P, 0, zT(p)); q.setFromAxisAngle(new T.Vector3(0, 1, 0), mir(p)); } }, { id: 'kabel', nama: 'Kabel Sensor', info: '', mesh: [kabel] }, { id: 'palu', nama: 'Palu Uji', info: 'memberi impuls saat t = 0', mesh: [kepala, gagang], pose: (p, pos) => pos.set(P - 4, -10, ZP + 34.2 + naik(p)) }],
    susun(p) { const k = Math.round(d(p) * 10) / 10; ganti(pelat, k, () => bentuk(p)); const a = mir(p), u = [P + 8 * Math.cos(a) + 49 * Math.sin(a), 16, zT(p) + 49 * Math.cos(a) - 8 * Math.sin(a)]; ganti(kabel, k, () => pipa(lengkung([u, [u[0] + 2, 22, u[2] + 9], [P + 6, 44, ZP + 44], [P - 4, 52, 70], [P - 10, 54, 11]]), 1.6, 9)); },
    arah: { iso: [0.34, -1, 0.3] }, batas: () => ({ min: [-60, -64, 0], max: [340, 64, 306] }), batasTetap: true,
    garis(p, G) { G.putus([4, -29, ZP], [P + 60, -29, ZP], 'p'); if (Math.abs(p.t) < 0.04) G.panah([P - 40, -10, ZP + 96], [P - 40, -10, ZP + 38], [1, 0, 0], 'p', 9); },
    label: (p) => [{ t: 'Palu Uji', p: [P - 4, -10, ZP + 86 + naik(p)], dy: -18 }, { t: 'Akselerometer', p: [P + 8, 16, ZP + 44 - d(p)], dx: 78, dy: 4 }, { t: `h = ${koma(h(p), 3)}`, k: 'u', p: [P, -28, zT(p) + 18], tetap: true }, { t: 'Penjepit', p: [-20, -40, 130], dy: -34 }],
    nilai: (p) => { const D = p.k - p.c * p.c / 4; return [['h(t)', koma(h(p), 3)], ['Pole', D > 1e-6 ? `−${rapi(p.c / 2, 2)} ± j${rapi(Math.sqrt(D), 2)}` : 'Dua Pole Nyata']]; },
    jalan: { nama: 'Ketuk Braket', detik(p, dt) { p.t += dt * 0.6; if (p.t >= TM) p.t = TA; } }, bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Bawaan c = 4 dan k = 13 sama dengan Contoh 1, y″ + 4y′ + 13y = δ(t) dari keadaan diam. Palu hanya menyentuh sesaat; sesudah itu braket bergetar sendiri mengikuti h(t). Kecilkan c: getaran bertahan lebih lama. Besarkan k: getaran lebih cepat dan simpangannya mengecil. Simpangan digambar diperbesar dan geraknya diperlambat.',
  });
}
export const pasang = pilihan({ palu });
