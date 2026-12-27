/**
 * Peraga 3D Matematika Teknik Modul 12: motor DC yang dikendalikan PWM, u(t) = V₀·Σ[H(t − nT) − H(t − nT − d·T)].
 * V₀ = 12 V dan T = 1 ms; tegangan rata-ratanya V₀·d.
 */
import { T, PUTAR, koma, silinder, bajaHitam, mesh, logam, kuning, peraga, pilihan, tepi, rapi, grafik, gabung, geser, keX, balok, cat, nirkarat, pipa, lengkung, motor } from './sistem-alat.js';

const V0 = 12, NT = 5, ZM = 66;

function pwm(host, opsi) {
  const hidup = (p) => p.d > 0 && p.t - Math.floor(p.t + 1e-9) < p.d - 1e-9;
  const alas = mesh(balok(-190, -86, 0, 370, 172, 10, 8), logam(0x5b5e63, { mm: true })), mtr = mesh(geser(motor(116, 36), 0, 0, ZM), logam(0x8d9299, { mm: true })), kaki = mesh(balok(24, -30, 10, 70, 60, ZM - 44, 3), bajaHitam());
  const roda = mesh(gabung([keX(silinder(6, -2, 40)), geser(keX(silinder(44, 0, 14, 1.4)), 18, 0, 0), geser(keX(silinder(14, 0, 5, 1)), 32, 0, 0)]), kuning()), tanda = mesh(gabung([balok(32.1, -3, 18, 1.4, 6, 22, 0, 0)]), bajaHitam({ color: 0x1b1c1e }));
  const kotak = mesh(balok(-170, -72, 10, 96, 78, 34, 5, 1.4), cat(0x2d3034)), sirip = mesh(gabung(Array.from({ length: 9 }, (_, i) => balok(-164 + i * 8, -62, 44, 3, 58, 16, 0, 0.4))), nirkarat()), lampuM = new T.MeshStandardMaterial({ color: 0x3a3b3f, emissive: 0xffc61a, emissiveIntensity: 0, roughness: 0.35 }); lampuM.userData.tetap = true;
  const lampu = mesh((() => { const g = silinder(6.5, 0, 5, 1); g.rotateX(Math.PI / 2); return geser(g, -90, -71.6, 27); })(), lampuM), aki = mesh(gabung([balok(-168, 24, 10, 86, 50, 56, 4, 1.4)]), cat(0x35506a)), kutub = mesh(gabung([geser(silinder(6, 0, 9, 1), -150, 49, 66), geser(silinder(6, 0, 9, 1), -100, 49, 66)]), nirkarat());
  const merah = mesh(gabung([pipa(lengkung([[-100, 49, 72], [-98, 48, 88], [-84, 30, 84], [-66, 0, 60], [-66, -14, 36], [-74, -20, 30]]), 2.4, 10), pipa(lengkung([[-74, -48, 32], [-54, -48, 34], [-10, -44, 70], [30, -26, 112], [40, -13, 112]]), 2.4, 10)]), cat(0xb3271e)), hitam = mesh(gabung([pipa(lengkung([[-150, 49, 72], [-152, 46, 90], [-126, 22, 96], [-60, 14, 70], [-58, -8, 30], [-74, -12, 22]]), 2.4, 10), pipa(lengkung([[-74, -60, 26], [-48, -62, 28], [0, -56, 60], [46, -34, 108], [52, -13, 110]]), 2.4, 10)]), cat(0x17181a));
  const gr = grafik('Grafik tegangan PWM terhadap waktu', (p) => { const q = []; for (let i = 0; i < NT; i++) q.push([i, p.d > 0 ? V0 : 0], [i + p.d, p.d > 0 ? V0 : 0], [i + p.d, p.d < 1 ? 0 : V0], [i + 1, p.d < 1 ? 0 : V0]); return { x: [0, NT], y: [-0.6, 13.5], sumbu: 't (ms)', kiri: '0', kanan: '5', kurva: [{ titik: q, w: 'u', nama: 'u(t)' }], datar: [{ y: V0 * p.d, w: 'p', nama: 'V<sub>avg</sub> = V₀·d' }], kini: p.t, titik: [[p.t, hidup(p) ? V0 : 0, 'u']] }; });
  return peraga(host, opsi, {
    aria: 'Peraga 3D motor DC beroda kuning yang dihubungkan ke pengendali PWM dan aki 12 volt', p: { d: 0.4, t: 0.2, a: 0.3 }, lantai: 0,
    geseran: [{ n: 'd', label: 'Duty Cycle d', min: 0, max: 1, langkah: 0.05, teks: (v) => `${Math.round(v * 100)} %` }, { n: 't', label: 'Waktu t', min: 0, max: NT, langkah: 0.01, teks: (v) => `${koma(v, 2)} ms` }, { n: 'a', min: -1e9, max: 1e9, langkah: 1e-6 }],
    benda: [{ id: 'alas', nama: 'Meja', info: '', mesh: [alas] }, { id: 'aki', nama: 'Aki', info: 'V₀ = 12 V', mesh: [aki, kutub] }, { id: 'kotak', nama: 'Pengendali PWM', info: (p) => (hidup(p) ? 'saklar menutup, u = 12 V' : 'saklar membuka, u = 0 V'), mesh: [kotak, sirip, lampu] }, { id: 'kabel', nama: 'Kabel', info: '', mesh: [merah, hitam] },
      { id: 'motor', nama: 'Motor DC', info: 'induktansinya meratakan arus', mesh: [mtr, kaki] }, { id: 'roda', nama: 'Roda', info: (p) => `diputar oleh V<sub>avg</sub> = ${rapi(V0 * p.d)} V`, mesh: [roda, tanda], pose: (p, pos, q) => { pos.set(118, 0, ZM); q.setFromAxisAngle(new T.Vector3(1, 0, 0), p.a); } }],
    susun(p) { lampu.material.emissiveIntensity = hidup(p) ? 1.6 : 0; lampu.material.color.setHex(hidup(p) ? 0xffd23c : 0x3a3b3f); },
    arah: { iso: [0.62, -1, 0.5] }, batas: () => ({ min: [-192, -88, 0], max: [184, 88, 150 + tepi(host, 30)] }), batasTetap: true,
    label: (p) => [{ t: hidup(p) ? 'Menutup: 12 V' : 'Membuka: 0 V', k: hidup(p) ? 'u' : undefined, p: [-122, -72, 26], dy: 58 }, { t: 'Aki 12 V', p: [-126, 49, 78], dy: -22 }, { t: 'Motor DC', p: [58, 0, 122], dy: -18 }, { t: 'Roda', k: 'u', p: [144, 0, 110], dx: 22, dy: -10 }],
    nilai: (p) => [['u(t)', hidup(p) ? '12 V' : '0 V'], ['Lama Menutup d·T', `${rapi(p.d, 2)} ms`], ['V<sub>avg</sub> = V₀·d', `${rapi(V0 * p.d)} V`]],
    jalan: { nama: 'Jalankan PWM', detik(p, dt) { p.t = (p.t + dt * 0.5) % NT; p.a = (p.a + dt * p.d * 7) % (PUTAR * 1000); } }, bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Setiap periode T = 1 ms saklar menutup selama d·T lalu membuka, jadi u(t) adalah jumlah pasangan Heaviside. Motor terlalu lamban untuk mengikuti tiap pulsa dan hanya merasakan rata-ratanya, 12·d volt. Ubah d: tinggi pulsa tetap 12 V, tetapi roda berputar lebih cepat atau lebih pelan. Waktu diperlambat sekitar 2.000 kali.',
  });
}
export const pasang = pilihan({ pwm });
