/**
 * Peraga 3D Sistem Kendali Cerdas Modul 9: tangki dengan kendali muka air P dan PI.
 * Persamaannya sama dengan Animasi 2: y′ = (3e + K_i∫e dt − 0,4) − y dengan setpoint 1 dan gangguan tetap 0,4.
 */
import { T, koma, silinder, bajaHitam, mesh, ganti, kuning, bola, putaran, peraga, pilihan, PUTAR,
  tepi, grafik, ingat, gabung, pipa, lengkung, geser, keX, keY, balok, tabung, baut, cat, cairan, bening, nirkarat, motor } from './sistem-alat.js';

const DT = 0.005, TM = 10, R = 56, Z0 = 22, SK = 92;              // jari-jari tangki, dasar air, mm per satuan y

function tangki(host, opsi) {
  const sim = ingat((p) => String(p.Ki), (p) => { const buat = (ki) => { let y = 0, ie = 0; const Y = [], U = []; for (let i = 0; i <= TM / DT; i++) { const e = 1 - y; ie += e * DT; const u = 3 * e + ki * ie; Y.push(y); U.push(u); y += DT * (u - 0.4 - y); } return { Y, U }; }; return { a: buat(p.Ki), b: buat(0) }; });
  const i = (p) => Math.min(TM / DT, Math.round(p.t / DT)), y = (p) => sim(p).a.Y[i(p)], u = (p) => Math.max(0, sim(p).a.U[i(p)]), zA = (p) => Z0 + y(p) * SK;
  const kaca = mesh(tabung(R, R + 2.4, 16, 146, 72), bening({ opacity: 0.14 })), cincin = mesh(gabung([tabung(R - 0.6, R + 5, 159, 5, 72), putaran([[0, 10], [R + 8, 10], [R + 8, 17], [R - 0.2, 17], [R - 0.2, 21.5], [0, 21.5]], false, 72), ...[0, 1, 2, 3].map((k) => { const a = k * PUTAR / 4 + Math.PI / 4; return pipa([[(R + 5) * Math.cos(a), (R + 5) * Math.sin(a), 10], [(R + 5) * Math.cos(a), (R + 5) * Math.sin(a), 163]], 2, 12); }), ...[0, 1, 2, 3].map((k) => { const a = k * PUTAR / 4 + Math.PI / 4; return geser(silinder(6, 0, 11), (R - 8) * Math.cos(a), (R - 8) * Math.sin(a), 0); })]), nirkarat());
  const air = mesh(null, cairan(0x3d8fc4, { opacity: 0.6 }), false), muka = mesh(null, cairan(0x7cc0e6, { opacity: 0.55 }), false);
  const masuk = mesh(gabung([pipa(lengkung([[-150, 0, 196], [-110, 0, 196], [-60, 0, 196], [-34, 0, 196], [-24, 0, 192], [-20, 0, 182], [-20, 0, 172]], 6), 7, 20), geser(silinder(9, 0, 8), -20, 0, 168), geser(keX(silinder(11, 0, 5)), -96, 0, 196), geser(keX(silinder(11, 0, 5)), -61, 0, 196), geser(keX(silinder(11, 0, 5)), -150, 0, 196)]), nirkarat());
  const katup = mesh(gabung([geser(keX(putaran([[0, 0], [10, 0], [14, 9], [14, 21], [10, 30], [0, 30]])), -91, 0, 196), geser(silinder(6, 0, 12), -76, 0, 208), geser(silinder(16, 0, 9, 1), -76, 0, 219)]), cat(0x35506a)), tuas = mesh(gabung([geser(silinder(3.2, 0, 10), 0, 0, 228), balok(-3, -3, 236, 28, 6, 5, 2), geser(silinder(5, 0, 6), 0, 0, 235.5)]), kuning());
  const keluar = (s, z, r) => gabung([pipa(lengkung([[s * (R + 1), 0, z], [s * (R + 26), 0, z], [s * (R + 40), 0, z], [s * (R + 48), 0, z - 6], [s * (R + 50), 0, z - 16]], 6), r, 18), geser(keX(silinder(r + 4, 0, 4)), s > 0 ? R + 1 : -R - 5, 0, z)]);
  const kran = gabung([geser(bola(8.4), R + 24, 0, 36), geser(silinder(2.6, 0, 9), R + 24, 0, 43), balok(R + 14, -2, 51, 20, 4, 2.4, 1)]), bocor = gabung([geser(bola(7), -R - 24, 0, 36), geser(silinder(2.4, 0, 8), -R - 24, 0, 42), balok(-R - 32, -2, 49, 16, 4, 2.4, 1)]);
  const semprot = mesh(null, cairan(0x7cc0e6, { opacity: 0.7 }), false), pancarK = mesh(null, cairan(0x7cc0e6, { opacity: 0.7 }), false), pancarB = mesh(geser(silinder(2.6, 0, 14), -R - 50, 0, 6), cairan(0x7cc0e6, { opacity: 0.7 }), false);
  const batang = mesh(gabung([pipa([[30, 0, 22], [30, 0, 176]], 1.8, 12), balok(18, -7, 164.4, 24, 14, 14, 2)]), bajaHitam()), pelampung = mesh(gabung([tabung(2.4, 11, -4, 8, 40)]), kuning());
  const gr = grafik('Grafik muka air terhadap waktu untuk P saja dan PI', (p) => { const s = sim(p), a = (d) => d.map((v, k) => [k * DT, v]).filter((_, k) => k % 8 === 0); return { x: [0, TM], y: [0, 1.4], sumbu: 't', kiri: '0', kanan: '10', kurva: [{ titik: a(s.b.Y), w: 'a', nama: 'P saja' }, { titik: a(s.a.Y), w: 'u', nama: 'dengan K<sub>i</sub> ini' }], datar: [{ y: 1, w: 'p', nama: 'setpoint' }], kini: p.t, titik: [[p.t, y(p), 'u']] }; });
  return peraga(host, opsi, {
    aria: 'Peraga 3D tangki bening dengan katup masuk otomatis, pelampung pengukur muka air, dan kebocoran tetap', p: { Ki: 1, t: 4 }, lantai: 0,
    geseran: [{ n: 'Ki', label: 'Gain Integral K<sub>i</sub>', min: 0, max: 3, langkah: 0.05, teks: (v) => koma(v, 2) }, { n: 't', label: 'Waktu t', min: 0, max: TM, langkah: 0.01, teks: (v) => koma(v, 1) }],
    benda: [{ id: 'tangki', nama: 'Tangki (Plant)', info: (p) => `muka air y = ${koma(y(p), 3)}`, mesh: [cincin, kaca] }, { id: 'air', nama: 'Air', info: (p) => `y = ${koma(y(p), 3)}`, mesh: [air, muka] },
      { id: 'pelampung', nama: 'Pelampung (Sensor)', info: 'mengukur muka air y', mesh: [pelampung], pose: (p, pos) => pos.set(30, 0, zA(p)) }, { id: 'batang', nama: 'Batang Sensor', info: 'mengirim y ke controller', mesh: [batang] },
      { id: 'masuk', nama: 'Pipa Masuk', info: '', mesh: [masuk, semprot] }, { id: 'katup', nama: 'Katup Masuk (Aktuator)', info: (p) => `u = ${koma(u(p), 2)}`, mesh: [katup] }, { id: 'tuas', nama: 'Penunjuk Bukaan', info: (p) => `u = ${koma(u(p), 2)}`, mesh: [tuas], pose: (p, pos, q) => { pos.set(-76, 0, 0); q.setFromAxisAngle(new T.Vector3(0, 0, 1), -Math.PI / 2 + Math.min(1, u(p) / 3) * Math.PI / 2); } },
      { id: 'keluar', nama: 'Aliran Keluar', info: 'sebanding dengan muka air y', mesh: [mesh(gabung([keluar(1, 36, 5), kran]), nirkarat()), pancarK] }, { id: 'bocor', nama: 'Gangguan', info: 'keluar tetap 0,4', mesh: [mesh(gabung([keluar(-1, 36, 4.4), bocor]), cat(0x9c3327)), pancarB] }],
    susun(p) {
      const z = Math.max(Z0 + 0.3, Math.round(zA(p) * 5) / 5); ganti(air, z, () => silinder(R - 0.8, 21.8, z - 21.8, 0)); ganti(muka, z, () => geser(tabung(0.01, R - 0.9, 0, 0.4, 60), 0, 0, z));
      const r = Math.round(Math.sqrt(Math.min(3, u(p)) / 3) * 5.4 * 10) / 10; ganti(semprot, [r, z], () => (r < 0.3 ? new T.BufferGeometry() : geser(silinder(r, 0, 168 - z, 0), -20, 0, z))); const q = Math.round(Math.sqrt(Math.max(0, y(p))) * 4 * 10) / 10; ganti(pancarK, q, () => (q < 0.3 ? new T.BufferGeometry() : geser(silinder(q, 0, 18, 0), R + 50, 0, 2)));
      pancarB.visible = y(p) > 0.02;
    },
    arah: { iso: [0.22, -1, 0.3] }, batas: () => ({ min: [-152, -62, 0], max: [118, 62, 242 + tepi(host, 60)] }), batasTetap: true,
    garis(p, G) { const n = 40, z = Z0 + SK; for (let k = 0; k < n; k += 2) { const a = k / n * PUTAR, b = (k + 1) / n * PUTAR; G.ruas([(R + 3) * Math.cos(a), (R + 3) * Math.sin(a), z], [(R + 3) * Math.cos(b), (R + 3) * Math.sin(b), z], 'p'); } },
    label: (p) => [{ t: 'Setpoint', p: [R + 3, 0, Z0 + SK], dx: 40 }, { t: 'Katup Masuk u', k: 'u', p: [-76, 0, 240], dy: -14 }, { t: 'Gangguan 0,4', p: [-R - 50, 0, 6], dy: -64, dx: -8 }, { t: 'Pelampung', k: 'u', p: [30, 0, zA(p)], dy: 20 }],
    nilai: (p) => { const s = sim(p), g = (1 - s.a.Y[TM / DT]) * 100; return [['Muka Air y', koma(y(p), 3)], ['Bukaan u', koma(u(p), 2)], ['Sisa Error', `${koma(Math.abs(g), 1)} %`, Math.abs(g) > 2 ? 'awas' : '']]; },
    jalan: { nama: 'Isi Tangki', detik(p, dt) { p.t += dt; if (p.t >= TM) p.t = 0; } }, bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Persamaannya sama dengan Animasi 2: K<sub>p</sub> = 3, setpoint 1, dan gangguan tetap 0,4. Dengan K<sub>i</sub> = 0 muka air berhenti di bawah garis putih karena katup hanya terbuka selama masih ada error. Naikkan K<sub>i</sub>: suku integral menahan katup tetap terbuka walau error sudah nol.',
  });
}

export const pasang = pilihan({ tangki });
