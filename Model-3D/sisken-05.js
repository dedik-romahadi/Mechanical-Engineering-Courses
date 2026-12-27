/**
 * Peraga 3D Sistem Kendali Cerdas Modul 5: sistem massa–pegas–peredam m·x″ + b·x′ + k·x = F yang diberi gaya step.
 * Bawaannya m = 2 kg, b = 12 N·s/m, k = 50 N/m dari contoh terhitung modul.
 */
import { T, PUTAR, koma, silinder, bajaPutar, bajaHitam, karet, mesh, ganti, logam, kuning, peraga, pilihan,
  tepi, rapi, grafik, gabung, geser, keX, keY, balok, baut, cat, nirkarat, pegas, peredam } from './sistem-alat.js';

const F = 20, SK = 120, X0 = 176, TM = 5;                       // gaya step (N), mm gambar per meter, letak muka massa saat x = 0

/** Respons step sistem orde dua dari keadaan diam (berlaku untuk redaman kurang, kritis, dan lebih). */
export function langkah(m, b, k, f, t) {
  const w = Math.sqrt(k / m), z = b / (2 * Math.sqrt(k * m)), a = z * w;
  if (Math.abs(z - 1) < 1e-4) return f / k * (1 - Math.exp(-w * t) * (1 + w * t));
  if (z < 1) { const d = w * Math.sqrt(1 - z * z); return f / k * (1 - Math.exp(-a * t) * (Math.cos(d * t) + a / d * Math.sin(d * t))); }
  const d = w * Math.sqrt(z * z - 1), r1 = -a + d, r2 = -a - d; return f / k * (1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2));
}

function massa(host, opsi) {
  const x = (p, t = p.t) => langkah(p.m, p.b, p.k, F, t), w = (p) => Math.sqrt(p.k / p.m), z = (p) => p.b / (2 * Math.sqrt(p.k * p.m)), L = (p) => X0 + x(p) * SK, ZS = 44, ZD = 74;
  const alas = mesh(gabung([balok(-14, -46, 0, 414, 92, 8, 4), ...[-30, 30].map((y) => balok(10, y - 4, 8, 380, 8, 5, 0, 0.8))]), logam(0x8b8f94, { mm: true })), dinding = mesh(gabung([balok(-14, -46, 8, 14, 92, 96, 1), balok(-6, -30, 8, 6, 60, 10, 0)]), bajaHitam({ color: 0x3a3b3f }));
  const kait = mesh(gabung([geser(keX(silinder(15, 0, 4)), 0, -22, ZS + 6), geser(keX(silinder(6, 0, 5)), 0, 22, ZS + 6)]), nirkarat()), pg = mesh(null, bajaPutar({ color: 0xb4b7bb })), D = peredam(12, 158, 156);
  D.badan.rotateY(Math.PI / 2); D.batang.rotateY(Math.PI / 2);
  const kotak = (s) => gabung([balok(0, -36, 24, 74, 72, 22 + s, 4, 1.2)]), badan = mesh(null, kuning({ mm: true })), roda = [16, 58].flatMap((a) => [-30, 30].map((y) => [a, y])), as = mesh(gabung([16, 58].map((a) => geser(keY(silinder(2.6, -35, 70)), a, 0, 21))), bajaHitam());
  const gr = grafik('Grafik posisi massa terhadap waktu', (p) => ({ x: [0, TM], y: [0, 2 * F / 30], sumbu: 't (s)', kiri: '0', kanan: '5', kurva: [{ f: (t) => x(p, t), w: 'u', nama: 'x(t)' }], datar: [{ y: F / p.k, w: 'p', nama: 'x(∞) = F/k' }], kini: p.t, titik: [[p.t, x(p), 'u']] }));
  return peraga(host, opsi, {
    aria: 'Peraga 3D massa kuning di atas rel yang dihubungkan ke dinding oleh pegas dan peredam', p: { m: 2, b: 12, k: 50, t: 0.35 }, lantai: 0,
    geseran: [{ n: 'm', label: 'Massa m', min: 1, max: 5, langkah: 0.5, teks: (v) => `${rapi(v)} kg` }, { n: 'b', label: 'Redaman b', min: 2, max: 40, langkah: 1, teks: (v) => `${Math.round(v)} N·s/m` }, { n: 'k', label: 'Kekakuan k', min: 30, max: 100, langkah: 5, teks: (v) => `${Math.round(v)} N/m` }, { n: 't', label: 'Waktu t', min: 0, max: TM, langkah: 0.01, teks: (v) => `${koma(v, 2)} s` }],
    benda: [{ id: 'alas', nama: 'Rel', info: 'gesekannya diabaikan', mesh: [alas] }, { id: 'dinding', nama: 'Dinding Tetap', info: '', mesh: [dinding, kait] },
      { id: 'pegas', nama: 'Pegas', info: (p) => `gaya k·x = ${koma(p.k * x(p), 1)} N`, mesh: [pg], pose: (p, pos, q) => { pos.set(4, -22, ZS + 6); q.setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2); } },
      { id: 'badan', nama: 'Peredam', info: (p) => `b = ${Math.round(p.b)} N·s/m`, mesh: [mesh(D.badan, cat(0x2d3034))], pose: (p, pos) => pos.set(5, 22, ZS + 6) }, { id: 'batang', nama: 'Batang Peredam', info: 'bergerak bersama massa', mesh: [mesh(D.batang, nirkarat())], pose: (p, pos) => pos.set(L(p), 22, ZS + 6) },
      { id: 'massa', nama: 'Massa', info: (p) => `m = ${rapi(p.m)} kg, x = ${koma(x(p), 3)} m`, mesh: [badan, as], pose: (p, pos) => pos.set(L(p), 0, 0) },
      ...roda.map(([a, y], i) => ({ id: `r${i}`, nama: 'Roda', info: '', mesh: [mesh(gabung([keY(silinder(8, -3.5, 7, 0.8)), keY(silinder(3.4, -4.6, 9.2))]), karet())], pose: (p, pos, q) => { pos.set(L(p) + a, y, 21); q.setFromAxisAngle(new T.Vector3(0, 1, 0), x(p) * SK / 8); } }))],
    susun(p) { const l = Math.round(L(p) * 10) / 10; ganti(pg, l, () => pegas(12, 3, 9, l - 4)); ganti(badan, p.m, () => kotak(8 * p.m)); },
    arah: { iso: [0.32, -1, 0.42] }, batas: () => ({ min: [-14, -64, 0], max: [400, 48, 100 + tepi(host, 190)] }), batasTetap: true,
    garis(p, G) { const a = [L(p) + 74, 0, 24 + 11 + 4 * p.m]; G.panah([a[0] + 6, 0, a[2]], [a[0] + 46, 0, a[2]], [0, 0, 1], 'm', 8); },
    ukuran: (p) => (x(p) * SK > 8 ? [[[X0, -46, 8], [L(p), -46, 8], [0, -16, 0], `x = ${koma(x(p), 2)} m`, { dy: 18 }]] : []),
    label: (p) => [{ t: `F = ${F} N`, p: [L(p) + 122, 0, 40], dx: 8, dy: -16 }, { t: 'Pegas k', p: [70, -22, ZS + 6], dy: 34 }, { t: 'Peredam b', p: [90, 22, ZS + 18], dy: -16 }, { t: `m = ${rapi(p.m)} kg`, k: 'u', p: [L(p) + 37, 0, 46 + 8 * p.m], dy: -16 }],
    nilai: (p) => ringkasNilai(host, [['ω<sub>n</sub> = √(k/m)', `${koma(w(p), 2)} rad/s`], ['ζ = b/(2√(km))', koma(z(p), 2)], ['Pole', z(p) < 1 ? `−${koma(z(p) * w(p), 2)} ± j${koma(w(p) * Math.sqrt(1 - z(p) ** 2), 2)}` : 'Dua Pole Nyata'], ['x(∞) = F/k', `${koma(F / p.k, 2)} m`]]),
    jalan: { nama: 'Beri Gaya Step', detik(p, dt) { p.t += dt; if (p.t >= TM) p.t = 0; } }, bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Bawaan m = 2 kg, b = 12 N·s/m, dan k = 50 N/m memberi ω<sub>n</sub> = 5 rad/s, ζ = 0,6, dan pole −3 ± j4, sama dengan contoh terhitung di modul. Kecilkan b: osilasi bertambah. Besarkan k: simpangan akhir mengecil. Simpangan digambar menurut skala geraknya sendiri.',
  });
}
const ringkasNilai = (host, b) => (host.clientWidth < 520 ? b.slice(0, 3) : b);

export const pasang = pilihan({ massa });
