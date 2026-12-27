/**
 * Peraga 3D: modul pendorong kotak pada kasus Forum Modul 11 (motor, sabuk, puli engkol, engkol-peluncur, konveyor).
 * Ukuran dari teks kasus: puli ⌀60 dan ⌀180 berjarak 250, engkol r = 40, batang 160 (mm). Bagian lain hanya pelengkap.
 * Bidang mekanisme = XZ, sumbu putar = Y. Lapisan dari belakang ke depan: rangka, puli, batang, peluncur.
 */
import { T, RAD, PUTAR, logam, kuning, bajaHitam, karet, perunggu, ABU, koma, ekstrusi, persegi, poligon, putaran, silinder, pasangPeraga } from './mesin.js';
import { bentukPuli, bentukSabuk } from './sabuk-puli.js';

const r = 40, l = 160, D1 = 60, D2 = 180, C = 250;
const Z0 = 124, YP = -17;                                                   // tinggi sumbu engkol; bidang tengah peluncur
const MOTOR = [-C * Math.cos(0.26), C * Math.sin(0.26)];                    // letak puli motor terhadap O
const X = (th) => r * Math.cos(th) + Math.sqrt(l * l - (r * Math.sin(th)) ** 2);
const MUKA = 110, KOTAK = 60, F0 = l - r + MUKA, LANGKAH = 2 * r;           // muka pendorong = x + MUKA; F0 = muka terdekat
const MULAI = F0 + LANGKAH - KOTAK - 1;                                     // sisi kiri kotak baru di meja pengumpan
const bungkus = (d) => ((d % 360) + 360) % 360;
const TH_A = Math.acos(((MULAI - 3 - MUKA) ** 2 + r * r - l * l) / (2 * r * (MULAI - 3 - MUKA))) / RAD;   // pendorong sudah lewat kotak baru

const depan = (o) => { o.rotation.x = Math.PI / 2; return o; };             // Z lokal → −Y dunia, Y lokal → Z dunia
const kotakan = (x, y, z, p, b, t, m, tumpul = 0.6) => { const o = new T.Mesh(ekstrusi(persegi(x, y, p, b), t, tumpul), m); o.position.z = z; return o; };

function kardus() {
  const n = 256, d = new Uint8Array(n * n * 4); let a = 3; const acak = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < n; y++) { const g = 0.97 + 0.05 * Math.sin(y * 0.8) * acak(); for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, v = g * (0.95 + acak() * 0.08); d[i] = Math.min(255, 192 * v); d[i + 1] = 146 * v; d[i + 2] = 96 * v; d[i + 3] = 255; } }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 60, 1 / 60); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return new T.MeshStandardMaterial({ map: t, metalness: 0, roughness: 0.88 });
}

export function pasang(host, opsi = {}) {
  const SY = new T.Vector3(0, 1, 0), rangka = logam(ABU.gelap, { mm: true, metalness: 0.4, roughness: 0.6 }), baja = logam(ABU.sedang, { mm: true }), bulat = logam(ABU.terang, { roughness: 0.24 });
  const hitam = bajaHitam(), cat = kuning(), catMm = kuning({ mm: true }), krt = karet(), kdr = kardus(), pita = new T.MeshStandardMaterial({ color: 0xd9c79a, metalness: 0, roughness: 0.4 });
  const pegas = (g, m, x, y, z) => { const o = depan(new T.Mesh(g, m)); o.position.set(x, y, z); return o; };      // y = muka belakang; tebal ke arah −Y

  // Rangka: pelat dasar, dinding belakang, rel, dan kaki rel
  const dinding = pegas(ekstrusi(poligon([[-300, -Z0 + 12], [70, -Z0 + 12], [70, 60], [20, 112], [-300, 112]]), 8, 0.8), rangka, 0, 46, Z0);
  const flens = (x, z, y = 38) => pegas(putaran([[9, 0], [22, 0], [22, 4], [13, 6], [9, 6], [9, 0]]), hitam, x, y, z);
  const rel = kotakan(96, YP - 13, Z0 - 24, 130, 26, 10, bulat, 0.5);
  const diam = [kotakan(-310, -70, 0, 800, 130, 12, rangka, 1.2), dinding, flens(0, Z0), flens(MOTOR[0], Z0 + MOTOR[1]), rel, kotakan(104, YP - 9, 12, 14, 18, Z0 - 36, hitam), kotakan(204, YP - 9, 12, 14, 18, Z0 - 36, hitam)];
  for (const x of [-290, 480]) for (const y of [-60, 50]) { const b = new T.Mesh(putaran([[6, 0], [6, 5], [5.4, 5.8], [3, 5.8], [3, 2], [0, 2]]), bulat); b.position.set(x, y, 12); diam.push(b); }
  // Motor di belakang dinding
  const motor = [pegas(putaran([[0, 0], [30, 0], [38, 4], [38, 88], [34, 92], [9, 92], [9, 94], [0, 94]]), hitam, MOTOR[0], 140, Z0 + MOTOR[1])];
  for (let i = 0; i < 18; i++) { const a = i / 18 * PUTAR, s = pegas(ekstrusi(persegi(-1.1, 37, 2.2, 5), 72, 0), hitam, MOTOR[0], 130, Z0 + MOTOR[1]); s.quaternion.setFromAxisAngle(SY, -a).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2)); motor.push(s); }
  // Puli: mesh berporos di titik asal, muka belakang y = 30, muka depan y = 12
  const puli = (d, m1, m2, n, pasak) => [...bentukPuli(d / 2, 8, n).map((g, i) => pegas(g, i ? m2 : m1, 0, 30, 0)), pegas(silinder(7.9, 0, 40, 0.8), bulat, 0, 47, 0), pasak].filter(Boolean);
  const pin = [pegas(silinder(6, 0, 36, 0.8), bulat, r, 27, 0), pegas(putaran([[0, 0], [9, 0], [9, 4], [0, 4]]), hitam, r, -2.6, 0), pegas(putaran([[6, 0], [11, 0], [11, 4.4], [6, 4.4], [6, 0]]), hitam, r, 12, 0)];
  const lengkung = new T.Shape();
  lengkung.absarc(0, 0, 18, Math.PI / 2, 1.5 * Math.PI, false); lengkung.lineTo(r, -14); lengkung.absarc(r, 0, 14, -Math.PI / 2, Math.PI / 2, false); lengkung.closePath();
  const engkol = [...puli(D2, baja, logam(ABU.terang, { roughness: 0.3 }), 6), pegas(ekstrusi(lengkung, 6, 0.8), catMm, 0, 17.6, 0), ...pin];
  // Batang: mata di kedua ujung dengan bus perunggu, lapisan y = −2 … 7
  const bt = new T.Shape(); bt.absarc(0, 0, 14, 0.5, PUTAR - 0.5, false); bt.lineTo(26, -6.5); bt.lineTo(l - 26, -6.5); bt.absarc(l, 0, 14, Math.PI + 0.5, 3 * Math.PI - 0.5, false); bt.lineTo(l - 26, 6.5); bt.lineTo(26, 6.5); bt.closePath();
  for (const x of [0, l]) { const h = new T.Path(); h.absarc(x, 0, 8.4, 0, PUTAR, true); bt.holes.push(h); }
  const bus = (x) => pegas(putaran([[6.1, 0], [8.4, 0], [8.4, 9.4], [6.1, 9.4], [6.1, 0]]), perunggu(), x, 7.2, 0);
  const batang = [pegas(ekstrusi(bt, 9, 0.8), logam(ABU.terang, { mm: true }), 0, 7, 0), bus(0), bus(l)];
  // Peluncur di atas rel, lengan pendorong, dan pelat pendorong berlapis karet
  const peluncur = [kotakan(-26, YP - 13, Z0 - 13.8, 52, 26, 27.6, catMm, 1), pegas(silinder(6, 0, 40, 0.8), bulat, 0, 9, Z0), pegas(putaran([[0, 0], [9, 0], [9, 4], [0, 4]]), hitam, 0, YP - 13.2, Z0)];
  const tangkai = new T.Mesh(silinder(6, 0, MUKA - 34, 0.6), bulat); tangkai.rotation.y = Math.PI / 2; tangkai.position.set(26, YP, Z0); peluncur.push(tangkai);
  peluncur.push(kotakan(MUKA - 9, YP - 24, Z0 - 12, 6, 48, 34, baja, 0.6), kotakan(MUKA - 3, YP - 24, Z0 - 11.6, 3, 48, 33.2, krt, 0.4));
  // Konveyor rol dan meja pengumpan
  const xA = F0 + 4, xB = 488, konveyor = [kotakan(xA, YP - 42, Z0 - 44, xB - xA, 6, 20, baja), kotakan(xA, YP + 36, Z0 - 44, xB - xA, 6, 20, baja), kotakan(MULAI - 3, YP - 172, Z0 - 26, KOTAK + 6, 128, 4, baja, 0.6)];
  for (let x = xA + 11; x < xB - 6; x += 19) konveyor.push(pegas(silinder(8, 0, 72, 0.8), bulat, x, YP + 36, Z0 - 30));
  for (const x of [xA + 6, xB - 32]) for (const y of [YP - 41, YP + 37]) konveyor.push(kotakan(x, y, 12, 12, 4, Z0 - 56, hitam, 0.4));
  for (const x of [MULAI + 2, MULAI + KOTAK - 12]) konveyor.push(kotakan(x, YP - 166, 0, 10, 10, Z0 - 26, hitam, 0.4));
  const buatKotak = () => [kotakan(0, -24, 0, KOTAK, 48, 42, kdr, 0.8), kotakan(0.4, -4, 42, KOTAK - 0.8, 8, 0.25, pita, 0)];
  const kotak = [0, 1, 2, 3].map(() => buatKotak());

  /** Letak kotak ke-k (0 = yang baru) sebagai fungsi sudut engkol; berulang tiap putaran. */
  function letak(p, k, pos) {
    const d = bungkus(p.th), F = X(d * RAD) + MUKA; let maju = 0, y = 0;
    if (d < 180) { maju = 0; y = d < TH_A ? -130 : -130 + 130 * Math.min(1, (d - TH_A) / (176 - TH_A)); } else maju = Math.max(0, F - MULAI);
    const x = MULAI + maju + k * (KOTAK + 1); pos.set(x, k ? YP : YP + y, Z0 - 22);
  }
  const benda = [
    { id: 'rangka', nama: 'Rangka', info: 'grounded (acuan diam)', mesh: diam },
    { id: 'motor', nama: 'Motor', info: '1.450 rpm', mesh: motor },
    { id: 'p1', nama: 'Puli Motor', info: '⌀60', mesh: puli(D1, hitam, hitam, 0), dof: ['th'], pose: (p, pos, k) => { pos.set(MOTOR[0], 0, Z0 + MOTOR[1]); k.setFromAxisAngle(SY, -p.th * RAD * D2 / D1); } },
    { id: 'p2', nama: 'Puli Engkol', info: '⌀180, r = 40, Revolute', mesh: engkol, dof: ['th'], pose: (p, pos, k) => { pos.set(0, 0, Z0); k.setFromAxisAngle(SY, -p.th * RAD); } },
    { id: 'sabuk', nama: 'Sabuk', info: 'C = 250', mesh: [new T.Mesh(bentukSabuk(D1 / 2, D2 / 2, C, 12.8, 3.2), krt)], pose: (p, pos, k) => { pos.set(MOTOR[0], 27.4, Z0 + MOTOR[1]); k.setFromAxisAngle(SY, 0.26).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2)); } },
    { id: 'batang', nama: 'Batang', info: 'l = 160, Revolute di kedua ujung', mesh: batang, dof: ['th'], pose: (p, pos, k) => { const a = p.th * RAD; pos.set(r * Math.cos(a), 0, Z0 + r * Math.sin(a)); k.setFromAxisAngle(SY, Math.asin(r * Math.sin(a) / l)); } },
    { id: 'peluncur', nama: 'Peluncur dan Pendorong', info: 'Slider searah X', mesh: peluncur, dof: ['th'], pose: (p, pos) => pos.set(X(p.th * RAD), 0, 0) },
    { id: 'konveyor', nama: 'Konveyor Rol', mesh: konveyor },
    ...kotak.map((m, k) => ({ id: `kotak${k}`, nama: 'Kotak Biskuit', mesh: m, tampil: (p) => (k > 0 || bungkus(p.th) >= TH_A) && k < 3, pose: (p, pos) => letak(p, k, pos) })),
  ];
  return pasangPeraga(host, opsi, {
    aria: 'Peraga 3D modul pendorong kotak: motor, sabuk, puli engkol, batang, peluncur, dan konveyor',
    p: { th: 300 },
    geseran: [{ n: 'th', label: 'Sudut Engkol θ', min: 0, max: 360, langkah: 1, putar: true, teks: (v) => `${Math.round(v)}°` }],
    skala: { th: 1.2 }, benda,
    arah: { iso: [0.55, -1, 0.62] },
    susun(p) { const d = bungkus(p.th), maju = d < 180 ? 0 : Math.max(0, X(d * RAD) + MUKA - MULAI), o = 1 - Math.max(0, maju - 36) / 25; for (const m of kotak[2]) { m.material.transparent = o < 1; m.material.opacity = Math.max(0, o); } },      // kotak terakhir meninggalkan konveyor
    batas: () => ({ min: [-285, -120, 0], max: [470, 100, 215] }),
    garis(p, G) {
      const a = p.th * RAD, y = -4, x = X(a);
      G.ruas([0, y, Z0], [r * Math.cos(a), y, Z0 + r * Math.sin(a)], 'u'); G.ruas([r * Math.cos(a), y, Z0 + r * Math.sin(a)], [x, y, Z0], 'p');
      G.ukur([0, y, Z0], [x, y, Z0], [0, 0, -Z0 + 22]);
    },
    label(p) { const a = p.th * RAD, y = -4, x = X(a); return [{ t: 'x', k: 'u', p: [x / 2, y, 22] }, { t: 'r', k: 'u', p: [r * Math.cos(a) / 2, y, Z0 + r * Math.sin(a) / 2], dx: -14, dy: -10 }, { t: 'l', p: [(r * Math.cos(a) + x) / 2, y, Z0 + r * Math.sin(a) / 2], dy: -16 }]; },
    nilai: (p) => [['θ', `${Math.round(bungkus(p.th))}°`], ['x', `${koma(X(p.th * RAD), 1)} mm`]],
    ket: 'Tahan puli engkol, batang, atau peluncur lalu geser: seluruh mekanisme bergerak bersama karena hanya ada satu DOF. Amati kapan pendorong menyentuh kotak dan kapan ia mundur untuk kotak berikutnya.',
    jalan: { nama: 'Jalankan Modul', detik(p, dt) { p.th += 75 * dt; } },
  });
}
