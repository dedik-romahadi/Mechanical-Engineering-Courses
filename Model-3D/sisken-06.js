/**
 * Peraga 3D Sistem Kendali Cerdas Modul 6: cakram berputar yang dibaca kamera setiap 1/f_s detik (aliasing).
 * Persamaan (3): f_N = f_s/2; frekuensi terbaca f_a = f − f_s·bulat(f/f_s).
 */
import { T, PUTAR, koma, silinder, bajaPutar, bajaHitam, mesh, ekstrusi, cakram, kuning, peraga, pilihan, logam,
  tepi, rapi, grafik, gabung, geser, balok, baut, cat, nirkarat, motor, keX, keY, tombol, kelompok, rangkai } from './sistem-alat.js';

const LAMBAT = 10, ZC = 92, JX = 76;

function cakramSampling(host, opsi) {
  const alias = (p) => p.f - p.fs * Math.round(p.f / p.fs), sampel = (p) => Math.floor(p.t * p.fs + 1e-6) / p.fs, sudut = (f, t) => Math.PI / 2 - PUTAR * f * t;   // searah jarum jam dilihat dari depan
  const satu = (x) => { const lub = Array.from({ length: 6 }, (_, i) => [34 * Math.cos((i + 0.5) / 6 * PUTAR), 34 * Math.sin((i + 0.5) / 6 * PUTAR), 9]);
    const c = ekstrusi(cakram(56, lub), 7, 0.8); c.rotateX(Math.PI / 2); const h = gabung([geser(keY(silinder(12, -12, 16, 1)), 0, 0, 0), ...Array.from({ length: 4 }, (_, i) => { const g = baut(0, 0, 0, 3.4); g.rotateX(Math.PI / 2); return geser(g, 8 * Math.cos(i * PUTAR / 4 + 0.4), -12, 8 * Math.sin(i * PUTAR / 4 + 0.4)); })]);
    const tanda = ekstrusi((() => { const s = new T.Shape(); s.moveTo(15, -3.4); s.lineTo(53, -5.5); s.absarc(0, 0, 53.3, -0.103, 0.103, false); s.lineTo(15, 3.4); s.closePath(); return s; })(), 1.2, 0.2); tanda.rotateX(Math.PI / 2); geser(tanda, 0, -7, 0);
    const m = motor(58, 20); m.rotateZ(-Math.PI / 2); geser(m, x, 66, ZC);
    return { putar: [mesh(c, logam(0x9a9da2, { roughness: 0.36 })), mesh(h, nirkarat()), mesh(tanda, kuning())], diam: [mesh(m, cat(0x2d3034)), mesh(gabung([balok(x - 26, 4, 0, 52, 66, 7, 4), balok(x - 9, 14, 7, 18, 46, ZC - 26, 2)]), bajaHitam())] }; };
  const A = satu(-JX), B = satu(JX), putar = (x, s) => (p, pos, q) => { pos.set(x, 0, ZC); q.setFromAxisAngle(new T.Vector3(0, -1, 0), s(p)); };
  const kamera = mesh(gabung([geser(balok(-14, -11, -11, 28, 22, 22, 3), JX + 74, -84, 128), (() => { const g = gabung([silinder(8, 0, 14, 0.8), silinder(9.4, 10, 6, 0.8)]); g.rotateX(-1.02 + Math.PI); g.rotateZ(-0.72); return geser(g, JX + 66, -74, 126); })(), geser(silinder(2.6, 0, 118), JX + 74, -84, 0), geser(silinder(18, 0, 4), JX + 74, -84, 0)]), cat(0x26282c));
  const lampu = mesh(geser(silinder(2.2, 0, 1), JX + 74, -96, 0), new T.MeshStandardMaterial({ color: 0x400000, emissive: 0xff3020, emissiveIntensity: 0.9 })); lampu.geometry = (() => { const g = silinder(2.4, 0, 1.2); g.rotateX(Math.PI / 2); return geser(g, JX + 74, -95, 133); })(); lampu.material.userData.tetap = true;
  const daftar = [{ f: 9, fs: 10 }, { f: 9, fs: 9 }, { f: 9, fs: 30 }], kel = kelompok('kasus', daftar.map((d) => ({ ...d, t: 0 })), (p, i) => p.f === daftar[i].f && p.fs === daftar[i].fs);
  const gr = grafik('Grafik sinyal asli, titik sampel, dan frekuensi yang terbaca', (p) => { const t0 = Math.floor(p.t), s = []; for (let k = 0; k <= p.fs; k++) s.push([k / p.fs, Math.sin(PUTAR * p.f * k / p.fs), 'u']); return { x: [0, 1], y: [-1.15, 1.15], sumbu: 't (s)', kiri: '0', kanan: '1', kurva: [{ titik: Array.from({ length: 481 }, (_, i) => [i / 480, Math.sin(PUTAR * p.f * i / 480)]), w: 'a', nama: 'sinyal asli', pudar: 0.75 }, { titik: Array.from({ length: 241 }, (_, i) => [i / 240, Math.sin(PUTAR * alias(p) * i / 240)]), w: 'u', putus: true, nama: 'yang terbaca dari titik sampel' }], kini: p.t - t0, titik: s }; });
  return peraga(host, opsi, {
    aria: 'Peraga 3D dua cakram bertanda kuning: putaran sebenarnya dan putaran yang terbaca kamera', p: { f: 9, fs: 10, t: 0.26 }, lantai: 0,
    geseran: [{ n: 'f', label: 'Putaran Asli f', min: 1, max: 20, langkah: 1, teks: (v) => `${Math.round(v)} Hz` }, { n: 'fs', label: 'Frekuensi Sampling f<sub>s</sub>', min: 2, max: 40, langkah: 1, teks: (v) => `${Math.round(v)} Hz` }, { n: 't', min: 0, max: 1, langkah: 0.001, tampil: () => false }],
    benda: [{ id: 'da', nama: 'Motor', info: 'memutar cakram pada frekuensi f', mesh: A.diam }, { id: 'db', nama: 'Motor', info: 'cakram yang sama, dilihat kamera', mesh: B.diam },
      { id: 'a', nama: 'Putaran Sebenarnya', info: (p) => `${Math.round(p.f)} putaran per detik`, mesh: A.putar, pose: putar(-JX, (p) => sudut(p.f, p.t)) }, { id: 'b', nama: 'Putaran yang Terbaca', info: (p) => `gambar diperbarui ${Math.round(p.fs)} kali per detik`, mesh: B.putar, pose: putar(JX, (p) => sudut(p.f, sampel(p))) },
      { id: 'kamera', nama: 'Kamera (Pencuplik)', info: (p) => `satu gambar setiap ${koma(1000 / p.fs, 1)} ms`, mesh: [kamera, lampu] }],
    susun(p) { lampu.material.emissiveIntensity = p.t - sampel(p) < 0.3 / p.fs ? 1.1 : 0.05; },
    arah: { iso: [0.1, -1, 0.26] }, batas: () => ({ min: [-140, -60, 0], max: [166, 70, 186 + tepi(host, 150)] }), batasTetap: true,
    garis(p, G) { const v = [0, 0, 1], u = [1, 0, 0]; G.busur([-JX, -9, ZC], u, v, 66, 2.2, 0.95, 'p'); const a = alias(p); if (Math.abs(a) > 1e-9) G.busur([JX, -9, ZC], u, v, 66, a > 0 ? 2.2 : 0.95, a > 0 ? 0.95 : 2.2, Math.abs(a - p.f) < 1e-9 ? 'p' : 'm'); },
    label: (p) => { const a = alias(p); return [{ t: `Sebenarnya: ${Math.round(p.f)} Hz`, p: [-JX, 0, ZC + 66], dy: -18 }, { t: a === 0 ? 'Terbaca: Diam' : `Terbaca: ${rapi(Math.abs(a))} Hz${a < 0 ? ' Mundur' : ''}`, k: 'u', p: [JX, 0, ZC + 66], dy: -18 }]; },
    nilai: (p) => { const s = p.f < p.fs / 2; return [['f<sub>N</sub> = f<sub>s</sub>/2', `${rapi(p.fs / 2)} Hz`], ['f Terhadap f<sub>N</sub>', s ? 'Di Bawah ✓' : 'Di Atas ✗', s ? '' : 'awas'], ['Terbaca', `${rapi(Math.abs(alias(p)))} Hz`]]; },
    jalan: { nama: `Putar (${LAMBAT} × Lebih Lambat)`, detik(p, dt) { p.t = (p.t + dt / LAMBAT) % 1; } }, atas: tombol('Contoh sampling', 'kasus', ['9 Hz, f<sub>s</sub> = 10 Hz', '9 Hz, f<sub>s</sub> = 9 Hz', '9 Hz, f<sub>s</sub> = 30 Hz']), bawah: gr.html, ...rangkai(kel, gr),
    ket: 'Kedua cakram berputar sama cepat; cakram kanan hanya terlihat saat kamera mengambil gambar. Bila f melebihi f<sub>N</sub>, tanda kuning tampak berputar pelan, diam, atau mundur, dan titik sampelnya tidak dapat dibedakan dari sinyal berfrekuensi rendah.',
  });
}

export const pasang = pilihan({ cakram: cakramSampling });
