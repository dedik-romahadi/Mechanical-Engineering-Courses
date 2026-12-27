/**
 * Peraga 3D Sistem Kendali Cerdas Modul 3: benda dipanaskan, Persamaan (6): C dT/dt = q_in − h(T − T_amb),
 * sehingga G(s) = K/(τs + 1) dengan K = 1/h dan τ = C/h. Angkanya contoh, dapat diubah dengan geseran.
 */
import { T, koma, silinder, bajaHitam, karet, mesh, ekstrusi, kotakBulat, logam, kuning, peraga, pilihan,
  tepi, grafik, gabung, pipa, lengkung, geser, keY, balok, tabung, baut, cat, warnaSuhu } from './sistem-alat.js';

const TA = 25, TM = 60;                                            // T_amb (°C) dan panjang waktu (menit)

function pemanas(host, opsi) {
  const K = (p) => 1 / p.h, tau = (p) => p.C / p.h / 60, akhir = (p) => TA + K(p) * p.q, suhu = (p, t = p.t) => TA + K(p) * p.q * (1 - Math.exp(-t / tau(p)));
  const blok = mesh((() => { const g = ekstrusi(kotakBulat(-60, 0, 120, 50, 4, [[-32, 25, 8.2], [32, 25, 8.2]]), 70, 1); g.rotateX(Math.PI / 2); return geser(g, 0, 35, 20); })(), logam(0x9a9da2, { metalness: 0.55, roughness: 0.42 }));
  const lubangT = geser(tabung(3, 6, 0, 3), 0, 0, 70);
  const elemen = [-32, 32].map((x) => mesh(gabung([geser(keY(silinder(7.8, -44, 74)), x, 0, 45), geser(keY(silinder(10, -48, 5)), x, 0, 45)]), new T.MeshStandardMaterial({ color: 0x6a615c, metalness: 0.7, roughness: 0.4, emissive: 0xff4a10, emissiveIntensity: 0 })));
  elemen.forEach((m) => { m.material.userData.tetap = true; });
  const kabel = mesh(gabung([-32, 32].flatMap((x) => [-3, 3].map((d) => pipa(lengkung([[x + d, -48, 45], [x + d, -60, 45], [x + d, -70, 38], [x + d, -74, 22], [x + d, -78, 6], [x + d, -90, 1.6], [x + d, -108, 1.6]]), 1.5, 10)))), karet({ color: 0x8c2f22 }));
  const alas = mesh(gabung([balok(-78, -40, 0, 156, 80, 6, 5), ...[-46, 46].flatMap((x) => [-22, 22].map((y) => geser(silinder(6, 0, 14), x, y, 6)))]), cat(0x2f3134)), bautA = mesh(gabung([-70, 70].flatMap((x) => [-32, 32].map((y) => baut(x, y, 6, 5)))), bajaHitam());
  const probe = mesh(gabung([pipa([[0, 0, 52], [0, 0, 104]], 2.2, 14), geser(silinder(6, 0, 14), 0, 0, 100), lubangT]), kuning()), kawat = mesh(pipa(lengkung([[0, 0, 114], [2, 4, 124], [16, 20, 126], [44, 44, 108], [58, 52, 60], [64, 54, 6], [92, 56, 1.8]]), 1.4, 10), karet());
  const warna = new T.Color();
  const gr = grafik('Grafik suhu benda terhadap waktu', (p) => ({ x: [0, TM], y: [0, 160], sumbu: 't (menit)', kiri: '0', kanan: '60', kurva: [{ f: (t) => suhu(p, t), w: 'u', nama: 'T(t)' }], datar: [{ y: akhir(p), w: 'p', nama: 'suhu akhir' }, { y: TA, w: 'a', nama: 'T<sub>amb</sub>' }], kini: p.t, titik: [[tau(p), suhu(p, tau(p)), 'm'], [p.t, suhu(p), 'u']] }));
  return peraga(host, opsi, {
    aria: 'Peraga 3D blok logam dengan dua elemen pemanas dan termokopel; warnanya mengikuti suhu', p: { q: 50, h: 0.8, C: 480, t: 10 }, lantai: 0,
    geseran: [{ n: 'q', label: 'Kalor Masuk q<sub>in</sub>', min: 10, max: 60, langkah: 1, teks: (v) => `${Math.round(v)} W` }, { n: 'h', label: 'Pelepasan h', min: 0.5, max: 2, langkah: 0.05, teks: (v) => `${koma(v, 2)} W/°C` }, { n: 'C', label: 'Kapasitas C', min: 200, max: 900, langkah: 10, teks: (v) => `${Math.round(v)} J/°C` }, { n: 't', label: 'Waktu t', min: 0, max: TM, langkah: 0.1, teks: (v) => `${koma(v, 1)} menit` }],
    benda: [{ id: 'alas', nama: 'Alas Isolator', info: 'kalor hampir tidak keluar lewat bawah', mesh: [alas, bautA] }, { id: 'blok', nama: 'Benda yang Dipanaskan (Plant)', info: (p) => `C = ${Math.round(p.C)} J/°C, T = ${koma(suhu(p), 1)} °C`, mesh: [blok] },
      { id: 'elemen', nama: 'Elemen Pemanas', info: (p) => `q<sub>in</sub> = ${Math.round(p.q)} W`, mesh: [...elemen, kabel] }, { id: 'probe', nama: 'Termokopel', info: (p) => `keluaran T = ${koma(suhu(p), 1)} °C`, mesh: [probe, kawat] }],
    susun(p) { warnaSuhu(warna, (suhu(p) - TA) / 120); blok.material.color.copy(warna); for (const m of elemen) m.material.emissiveIntensity = p.q / 60 * 0.8; },
    arah: { iso: [0.55, -1, 0.45] }, batas: () => ({ min: [-96, -108, 0], max: [98, 56, 138 + tepi(host, 60)] }), batasTetap: true,
    garis(p, G) { const L = 4 + 30 * Math.min(1, (suhu(p) - TA) * p.h / 60); for (const z of [36, 56]) { G.panah([-63, 0, z], [-63 - L, 0, z], [0, 0, 1], 'm'); G.panah([63, 0, z], [63 + L, 0, z], [0, 0, 1], 'm'); } for (const x of [-42, 42]) G.panah([x, 0, 73], [x, 0, 73 + L], [1, 0, 0], 'm'); },
    label: (p) => [{ t: `T = ${koma(suhu(p), 1)} °C`, k: 'u', p: [0, 0, 118], dy: -20 }, { t: 'q<sub>in</sub>', p: [-32, -48, 45], dx: -26, dy: 16 }, { t: 'h(T − T<sub>amb</sub>)', p: [66, 0, 46], dx: 74, dy: 6 }],
    nilai: (p) => [['K = 1/h', `${koma(K(p), 2)} °C/W`], ['τ = C/h', `${koma(tau(p), 1)} menit`], ['Kalor Terbuang', `${koma((suhu(p) - TA) * p.h, 1)} W`], ['Suhu Akhir', `${koma(akhir(p), 1)} °C`]],
    jalan: { nama: 'Panaskan', detik(p, dt) { p.t += dt * 6; if (p.t >= TM) p.t = 0; } }, bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Panah merah = kalor yang terbuang, h(T − T<sub>amb</sub>). Suhu berhenti naik ketika kalor terbuang sama dengan q<sub>in</sub>. Titik merah pada grafik menandai t = τ, saat 63,2 % kenaikan tercapai. Ubah h: gain K dan konstanta waktu τ berubah bersama; ubah C: hanya τ yang berubah.',
  });
}

export const pasang = pilihan({ pemanas });
