/**
 * Peraga 3D: enam jenis joint Assembly dan derajat kebebasan yang tersisa (Pemodelan CAD, Modul 11, Gambar 2).
 * Sumbu Z tiap joint = sumbu JCS yang dipakai FreeCAD. Komponen abu-abu diam (grounded), komponen kuning bergerak.
 */
import { T, RAD, PUTAR, logam, kuning, bajaHitam, ABU, ekstrusi, persegi, poligon, putaran, silinder, bola, busurBola, pasangPeraga } from './mesin.js';

const SX = new T.Vector3(1, 0, 0), SY = new T.Vector3(0, 1, 0), SZ = new T.Vector3(0, 0, 1);
const q = new T.Quaternion(), qx = new T.Quaternion().setFromAxisAngle(SY, Math.PI / 2);      // Z lokal → X dunia
const TINGGI = 46;                                    // pusat joint di atas meja
const JARAK = 62;                                     // jarak d pada Distance

/** dof: arah bebas pada JCS. s = translasi, r = rotasi. */
const JOINT = [
  { nama: 'Fixed', sisa: 0, bebas: [], ket: 'Fixed mengunci semua gerak: pelat atas dan pelat bawah berperilaku seperti satu benda. Tarik pelat kuning: tidak ada yang bergerak.' },
  { nama: 'Revolute', sisa: 1, bebas: ['Putar Z'], ket: 'Revolute menyisakan satu putaran terhadap sumbu Z, seperti engsel atau pin engkol. Tahan lengan kuning lalu putar.' },
  { nama: 'Cylindrical', sisa: 2, bebas: ['Geser Z', 'Putar Z'], ket: 'Cylindrical hanya menyamakan sumbu Z: poros masih bisa bergeser sepanjang sumbu dan berputar di dalam bus. Tarik poros searah sumbu, lalu melintang.' },
  { nama: 'Slider', sisa: 1, bebas: ['Geser Z'], ket: 'Slider menyisakan satu geseran searah sumbu Z, seperti peluncur pada rel. Tahan peluncur kuning lalu geser.' },
  { nama: 'Ball', sisa: 3, bebas: ['Putar X', 'Putar Y', 'Putar Z'], ket: 'Ball hanya menyamakan titik pusat: batang bebas miring ke segala arah dan berputar pada sumbunya, seperti rod end. Tarik ujung batang.' },
  { nama: 'Distance', sisa: 5, bebas: ['Geser X', 'Geser Y', 'Putar X', 'Putar Y', 'Putar Z'], ket: 'Distance hanya mengunci jarak d antara dua acuan. Bola kuning boleh mengitari bola abu-abu dan berputar sendiri; hanya geseran searah garis hubung (Z) yang hilang.' },
];
const BINGKAI = [{ min: [-52, -32, 0], max: [52, 32, 72] }, { min: [-82, -30, 0], max: [72, 40, 80] }, { min: [-84, -30, 0], max: [98, 30, 82] }, { min: [-80, -30, 0], max: [94, 30, 68] }, { min: [-54, -44, 0], max: [54, 44, 112] }, { min: [-60, -34, 0], max: [56, 34, 92] }];
const ARAH = ['Geser X', 'Geser Y', 'Geser Z', 'Putar X', 'Putar Y', 'Putar Z'];

function lengan(panjang, lebar, r, tebal, bahan) {
  const s = new T.Shape(), h = lebar / 2;
  s.absarc(0, 0, h, Math.PI / 2, 1.5 * Math.PI, false); s.lineTo(panjang, -h); s.absarc(panjang, 0, h, -Math.PI / 2, Math.PI / 2, false); s.closePath();
  for (const x of [0, panjang]) { const l = new T.Path(); l.absarc(x, 0, r, 0, PUTAR, true); s.holes.push(l); }
  return new T.Mesh(ekstrusi(s, tebal, 0.8), bahan);
}
const segiEnam = (sf, tebal) => ekstrusi(poligon(Array.from({ length: 6 }, (_, i) => [sf / Math.sqrt(3) * Math.cos(i * Math.PI / 3), sf / Math.sqrt(3) * Math.sin(i * Math.PI / 3)])), tebal, 0.7);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
const dudukan = (tinggi, bahan) => [mesh(putaran([[0, 0], [22, 0], [22, 5], [21, 6], [7, 6], [6, 8], [6, tinggi], [0, tinggi]]), bahan)];

export function pasang(host, opsi = {}) {
  const baja = logam(ABU.sedang, { mm: true }), bajaBulat = logam(ABU.terang, { roughness: 0.22 }), kaki = bajaHitam(), cat = kuning({ mm: true }), catBulat = kuning(), hitam = bajaHitam();
  const di = (k) => (p) => p.joint === k;
  const benda = [];
  const tambah = (joint, id, nama, bagian, lain = {}) => benda.push({ id, nama, mesh: bagian, tampil: di(joint), ...lain });

  // 0 Fixed: dua pelat dibaut
  tambah(0, 'fx-diam', 'Pelat Bawah', [mesh(ekstrusi(persegi(-50, -30, 100, 60, [[0, 0, 5.2]]), 14, 0.8), baja, 0, 0, TINGGI - 32), mesh(ekstrusi(persegi(-50, -30, 100, 60), TINGGI - 32, 0.6), kaki)], { info: 'grounded (acuan diam)' });
  tambah(0, 'fx', 'Pelat Atas', [mesh(ekstrusi(persegi(-34, -30, 68, 60, [[0, 0, 5.2]]), 14, 0.8), cat, 0, 0, TINGGI - 18), mesh(silinder(5, TINGGI - 30, 30), bajaBulat), mesh(putaran([[5.2, 0], [10, 0], [10, 1.8], [5.2, 1.8]]), bajaBulat, 0, 0, TINGGI - 4), mesh(segiEnam(16, 6.4), hitam, 0, 0, TINGGI - 2.2)], { info: 'Fixed, 0 DOF', dof: [] });
  // 1 Revolute: dua lengan dan pin
  tambah(1, 'rv-diam', 'Lengan Diam', [(() => { const l = lengan(70, 24, 6, 9, baja); l.rotation.z = Math.PI; l.position.z = TINGGI - 10; return l; })(), mesh(silinder(5.9, TINGGI - 14, 27), bajaBulat), mesh(silinder(9, TINGGI - 14, 3.6), bajaBulat), mesh(putaran([[5.9, 0], [9, 0], [9, 2.4], [5.9, 2.4]]), hitam, 0, 0, TINGGI + 9.4), mesh(ekstrusi(persegi(-82, -12, 24, 24), TINGGI - 10, 0.8), kaki)], { info: 'grounded, dengan pin engsel' });
  tambah(1, 'rv', 'Lengan Bergerak', [lengan(70, 24, 6, 9, cat)], { info: 'Revolute, 1 DOF', dof: ['rv'], pose: (p, pos, k) => { pos.set(0, 0, TINGGI + 0.2); k.setFromAxisAngle(SZ, p.rv * RAD); } });
  // 2 Cylindrical: poros di dalam bus
  const poros = [[silinder(10, -66, 132, 1.2), bajaBulat], [silinder(10.05, -58, 16, 0.4), catBulat], [silinder(10.05, 42, 16, 0.4), catBulat]].map(([g, m]) => { const o = mesh(g, m); o.quaternion.copy(qx); return o; });
  const pasak = mesh(silinder(2.6, 8, 11), hitam, 50, 0, 0);
  const bus = (() => { const o = mesh(putaran([[10.3, -30], [11.3, -31], [19, -31], [20, -30], [20, 30], [19, 31], [11.3, 31], [10.3, 30], [10.3, -30]]), logam(0xb8863c, { roughness: 0.3 })); o.quaternion.copy(qx); o.position.z = TINGGI; return o; })();
  const klem = (() => { const t = new T.Shape(); t.moveTo(-36, 0); t.lineTo(36, 0); t.lineTo(36, 10); t.lineTo(27, 12); t.lineTo(27, TINGGI); t.absarc(0, TINGGI, 27, 0, Math.PI, false); t.lineTo(-27, 12); t.lineTo(-36, 10); t.closePath(); const l = new T.Path(); l.absarc(0, TINGGI, 20.05, 0, PUTAR, true); t.holes.push(l); const o = mesh(ekstrusi(t, 44, 0.8), baja); o.quaternion.set(0.5, 0.5, 0.5, 0.5); o.position.x = -22; return o; })();
  tambah(2, 'cy-diam', 'Bus dan Rumahnya', [bus, klem], { info: 'grounded' });
  tambah(2, 'cy', 'Poros', [...poros, pasak], { info: 'Cylindrical, 2 DOF', dof: ['cz', 'cr'], pose: (p, pos, k) => { pos.set(p.cz, 0, TINGGI); k.setFromAxisAngle(SX, p.cr * RAD); } });
  // 3 Slider: peluncur mengapit rel
  const profil = (titik, panjang, m) => { const o = mesh(ekstrusi(poligon(titik), panjang, 0.6), m); o.quaternion.set(0.5, 0.5, 0.5, 0.5); return o; };   // X profil → Y dunia, Y profil → Z dunia
  const Z0 = TINGGI - 22;
  const rel = profil([[-15, Z0 - 10], [15, Z0 - 10], [15, Z0], [10, Z0 + 4], [10, Z0 + 8], [15, Z0 + 12], [15, Z0 + 18], [-15, Z0 + 18], [-15, Z0 + 12], [-10, Z0 + 8], [-10, Z0 + 4], [-15, Z0]], 150, logam(ABU.terang, { mm: true })); rel.position.x = -75;
  const kereta = profil([[-29, Z0 + 1], [-15.8, Z0 + 1], [-10.8, Z0 + 4.6], [-10.8, Z0 + 7.4], [-15.8, Z0 + 11.4], [-15.8, Z0 + 18.8], [15.8, Z0 + 18.8], [15.8, Z0 + 11.4], [10.8, Z0 + 7.4], [10.8, Z0 + 4.6], [15.8, Z0 + 1], [29, Z0 + 1], [29, Z0 + 32], [-29, Z0 + 32]], 50, cat); kereta.position.x = -25;
  const baut = [[-16, -19], [16, -19], [-16, 19], [16, 19]].map(([x, y]) => mesh(putaran([[4.6, 0], [4.6, 3.6], [4.2, 4], [2.4, 4], [2.4, 1.6], [0, 1.6]]), hitam, x, y, Z0 + 32));
  tambah(3, 'sl-diam', 'Rel', [rel, mesh(ekstrusi(persegi(-75, -24, 150, 48), Z0 - 10, 0.6), kaki)], { info: 'grounded' });
  tambah(3, 'sl', 'Peluncur', [kereta, ...baut], { info: 'Slider, 1 DOF', dof: ['sl'], pose: (p, pos) => pos.set(p.sl, 0, 0) });
  // 4 Ball: mangkuk dan batang berkepala bola
  const mangkuk = putaran([[0, -26], [24, -26], [24, 2], [23, 3], ...busurBola(16.4, 0.18, -Math.PI / 2, 24)]);
  tambah(4, 'bl-diam', 'Mangkuk', [mesh(mangkuk, baja, 0, 0, TINGGI - 14), ...dudukan(TINGGI - 40 + 0.5, kaki)], { info: 'grounded' });
  tambah(4, 'bl', 'Batang Bola', [mesh(bola(16), bajaBulat), mesh(putaran([[0, 14], [6, 14], [6, 58], [8.5, 60], [8.5, 72], [7.5, 73], [0, 73]]), catBulat), (() => { const o = mesh(silinder(3, -20, 40), hitam, 0, 0, 66); o.quaternion.copy(qx); return o; })()], { info: 'Ball, 3 DOF', dof: ['bx', 'by', 'bz'], pose: (p, pos, k) => { pos.set(0, 0, TINGGI - 14); k.setFromAxisAngle(SX, p.bx * RAD).multiply(q.setFromAxisAngle(SY, p.by * RAD)).multiply(q.setFromAxisAngle(SZ, p.bz * RAD)); } });
  // 5 Distance: dua bola berjarak d
  tambah(5, 'ds-diam', 'Bola Acuan', [mesh(bola(13), bajaBulat, -JARAK / 2, 0, TINGGI), ...dudukan(TINGGI - 11, kaki).map((o) => { o.position.x = -JARAK / 2; return o; })], { info: 'grounded' });
  tambah(5, 'ds', 'Bola Bergerak', [mesh(bola(13), catBulat), mesh(silinder(2.6, 11, 10), hitam), (() => { const o = mesh(putaran([[12.98, -2.2], [13.25, -2.2], [13.25, 2.2], [12.98, 2.2]]), hitam); return o; })()], {
    info: `Distance, 5 DOF, d = ${JARAK} mm`, dof: ['da', 'de'],
    pose: (p, pos, k) => { arahJarak(p, pos).multiplyScalar(JARAK).add(v.set(-JARAK / 2, 0, TINGGI)); k.setFromAxisAngle(SX, p.dx * RAD).multiply(q.setFromAxisAngle(SY, p.dy * RAD)).multiply(q.setFromAxisAngle(SZ, p.dz * RAD)); },
  });
  const v = new T.Vector3(), arahJarak = (p, ke) => ke.set(Math.cos(p.de * RAD) * Math.cos(p.da * RAD), Math.cos(p.de * RAD) * Math.sin(p.da * RAD), Math.sin(p.de * RAD));

  const der = (x) => `${Math.round(x)}°`, mm = (x) => `${Math.round(x)} mm`;
  const g = (n, joint, label, min, max, teks, lain = {}) => ({ n, label, min, max, langkah: 1, teks, tampil: di(joint), ...lain });
  const Y = [0, 1, 0], Z = [0, 0, 1], X = [1, 0, 0];
  return pasangPeraga(host, opsi, {
    aria: 'Peraga 3D enam jenis joint: Fixed, Revolute, Cylindrical, Slider, Ball, dan Distance',
    p: { joint: 1, rv: 35, cz: 0, cr: 40, sl: 0, bx: -18, by: 26, bz: 0, da: 0, de: 0, dx: 0, dy: 0, dz: 0 },
    geseran: [g('rv', 1, 'Putar Z', -180, 180, der, { putar: true }), g('cz', 2, 'Geser Z', -20, 20, mm), g('cr', 2, 'Putar Z', -180, 180, der, { putar: true }), g('sl', 3, 'Geser Z', -50, 50, mm),
      g('bx', 4, 'Putar X', -42, 42, der), g('by', 4, 'Putar Y', -42, 42, der), g('bz', 4, 'Putar Z', -180, 180, der, { putar: true }),
      g('da', 5, 'Kitari Mendatar', -120, 120, der), g('de', 5, 'Kitari Tegak', -14, 75, der), g('dx', 5, 'Putar X', -180, 180, der, { putar: true }), g('dy', 5, 'Putar Y', -180, 180, der, { putar: true }), g('dz', 5, 'Putar Z', -180, 180, der, { putar: true })],
    skala: { rv: 0.8, cr: 0.35, bx: 1, by: 1, bz: 0.3, da: 1, de: 1 },
    benda, batasTetap: true,
    batas: (p) => BINGKAI[p.joint],
    garis(p, G) {
      if (p.joint === 0) { G.putus([0, 0, 0], [0, 0, 84], 'a'); return; }
      if (p.joint === 1) { G.putus([0, 0, 4], [0, 0, 82], 'a'); G.panah([0, 0, 70], [0, 0, 84], X, 'p'); G.busur([0, 0, TINGGI + 12], X, Y, 46, (p.rv - 32) * RAD, (p.rv + 32) * RAD, 'u', true); }
      if (p.joint === 2) { G.putus([-92, 0, TINGGI], [92, 0, TINGGI], 'a'); G.panah([p.cz + 66, 0, TINGGI], [96, 0, TINGGI], Z, 'p'); G.panah([0, 0, TINGGI + 40], [26, 0, TINGGI + 40], Z); G.panah([0, 0, TINGGI + 40], [-26, 0, TINGGI + 40], Z); G.busur([p.cz - 50, 0, TINGGI], Y, Z, 18, -0.4, 2.3, 'u', true); }
      if (p.joint === 3) { G.panah([p.sl + 6, 0, TINGGI + 26], [p.sl + 34, 0, TINGGI + 26], Z); G.panah([p.sl - 6, 0, TINGGI + 26], [p.sl - 34, 0, TINGGI + 26], Z); G.putus([-90, 0, TINGGI], [90, 0, TINGGI], 'a'); G.panah([78, 0, TINGGI], [94, 0, TINGGI], Z, 'p'); }
      if (p.joint === 4) { const c = [0, 0, TINGGI - 14]; G.busur(c, X, Z, 82, Math.PI / 2 - 0.65, Math.PI / 2 + 0.65, 'u', true); G.busur(c, Y, Z, 82, Math.PI / 2 - 0.65, Math.PI / 2 + 0.65, 'u', true); }
      if (p.joint === 5) { const b = arahJarak(p, new T.Vector3()).multiplyScalar(JARAK), a = [-JARAK / 2, 0, TINGGI], u = [a[0] + b.x, b.y, a[2] + b.z], n = Math.hypot(b.x, b.y) || 1; G.ukur(a, u, [-b.x * b.z / n / JARAK * 26, -b.y * b.z / n / JARAK * 26, n / JARAK * 26]); }
    },
    label(p) {
      if (p.joint === 1) return [{ t: 'Z', p: [0, 0, 84], dy: -12 }];
      if (p.joint === 2 || p.joint === 3) return [{ t: 'Z', p: [p.joint === 2 ? 96 : 94, 0, TINGGI], dx: 13 }];
      if (p.joint === 5) { const b = arahJarak(p, new T.Vector3()).multiplyScalar(JARAK / 2), n = Math.hypot(b.x, b.y) || 1; return [{ t: 'd', k: 'u', p: [-JARAK / 2 + b.x - b.x * b.z / n / JARAK * 60, b.y - b.y * b.z / n / JARAK * 60, TINGGI + b.z + 26 + 0], dy: -14 }]; }
      return [];
    },
    nilai: (p) => [['Joint', JOINT[p.joint].nama], ['DOF sisa', String(JOINT[p.joint].sisa)]],
    ket: (p) => JOINT[p.joint].ket,
    atas: `<div class="baris"><span class="grup" role="group" aria-label="Jenis joint" data-joint>${JOINT.map((j, i) => `<button type="button" data-j="${i}">${j.nama}</button>`).join('')}</span></div>`,
    bawah: `<div class="dof" aria-live="polite"><span>Gerak yang tersisa:</span>${ARAH.map((a) => `<i>${a}</i>`).join('')}</div>`,
    jalan: { nama: 'Peragakan', detik(p, dt) {
      const t = (p.t = (p.t || 0) + dt), s = Math.sin(t * 1.4);
      if (p.joint === 1) p.rv = 70 * s; if (p.joint === 2) { p.cz = 20 * s; p.cr += 70 * dt; } if (p.joint === 3) p.sl = 48 * s;
      if (p.joint === 4) { p.bx = 28 * s; p.by = 28 * Math.cos(t * 1.4); p.bz += 40 * dt; } if (p.joint === 5) { p.da = 60 * s; p.de = 22 + 22 * Math.sin(t * 0.9); p.dz += 60 * dt; }
    } },
    perbarui(p, $) {
      if (p._j === p.joint) return; p._j = p.joint;
      for (const b of $('[data-joint]').children) b.setAttribute('aria-pressed', String(Number(b.dataset.j) === p.joint));
      [...$('.dof').querySelectorAll('i')].forEach((e, i) => { const ada = JOINT[p.joint].bebas.includes(ARAH[i]); e.className = ada ? 'ada' : ''; e.setAttribute('aria-label', `${ARAH[i]} ${ada ? 'bebas' : 'terkunci'}`); });
      const t = $('[data-a=jalan]'); if (t) t.hidden = p.joint === 0;
    },
    siap(api) { api.$('[data-joint]').addEventListener('click', (e) => { const t = e.target.closest('button'); if (!t) return; api.henti(); api.pilih(null); api.p.joint = Number(t.dataset.j); api.p.t = 0; api.pandang('iso', true); }); },
  });
}
