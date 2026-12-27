/**
 * Peraga 3D Matematika Teknik Modul 6: konduksi radial pada dinding pipa uap, r²·T″ + r·T′ = 0,
 * T(r) = T₁ + (T₂ − T₁)·ln(r/R₁)/ln(R₂/R₁). Pipa dipotong seperempat supaya dindingnya terlihat.
 */
import { T, koma, silinder, bajaHitam, mesh, ganti, logam, kuning, bola, ekstrusi, peraga, pilihan, tepi, rapi, grafik, gabung, geser, keX, balok, warnaSuhu } from './sistem-alat.js';

const R1 = 50, N = 18, L = 190, ZC = 150;

function sektor(a, b) {
  const s = new T.Shape(), n = 48, u0 = -Math.PI / 2, u1 = Math.PI; for (let i = 0; i <= n; i++) { const t = u0 + (u1 - u0) * i / n; if (i) s.lineTo(b * Math.cos(t), b * Math.sin(t)); else s.moveTo(b * Math.cos(t), b * Math.sin(t)); }
  for (let i = n; i >= 0; i--) { const t = u0 + (u1 - u0) * i / n; s.lineTo(a * Math.cos(t), a * Math.sin(t)); } s.closePath(); return keX(ekstrusi(s, L, 0));
}
function pipaUap(host, opsi) {
  const suhu = (p, r) => p.T1 + (p.T2 - p.T1) * Math.log(r / R1) / Math.log(p.R2 / R1), rr = (p) => R1 + (p.R2 - R1) * p.u, tepiC = (p, i) => R1 + (p.R2 - R1) * i / N;
  const lapis = Array.from({ length: N }, () => mesh(null, new T.MeshStandardMaterial({ color: 0x888888, metalness: 0.15, roughness: 0.55 }))); for (const m of lapis) m.material.userData.tetap = true;
  const kaki = mesh(null, logam(0x74777c, { mm: true })), alas = mesh(balok(-10, -110, 0, 210, 220, 9, 6), logam(0x74777c, { mm: true })), titik = mesh(gabung([bola(4.4)]), kuning()), batang = mesh(gabung([keX(silinder(1.6, 3, 40, 0.2)), geser(keX(silinder(5, 0, 26, 1)), 40, 0, 0)]), bajaHitam());
  const gr = grafik('Grafik suhu terhadap jari-jari di dinding pipa', (p) => ({ x: [R1, p.R2], y: [0, 320], sumbu: 'r (mm)', kiri: '50', kanan: String(Math.round(p.R2)), kurva: [{ f: (r) => p.T1 + (p.T2 - p.T1) * (r - R1) / (p.R2 - R1), w: 'a', putus: true, nama: 'dinding datar (linier)' }, { f: (r) => suhu(p, r), w: 'u', nama: 'T(r) pada pipa' }], kini: rr(p), titik: [[rr(p), suhu(p, rr(p)), 'u']] }));
  return peraga(host, opsi, {
    aria: 'Peraga 3D pipa uap terpotong seperempat; warna dindingnya menunjukkan suhu dari permukaan dalam ke permukaan luar', p: { T1: 250, T2: 50, R2: 100, u: 0.4, s: 0 }, lantai: 0,
    geseran: [{ n: 'u', label: 'Letak Titik Ukur r', min: 0, max: 1, langkah: 0.01, teks: (v) => `${Math.round(v * 100)} %` }, { n: 'T1', label: 'Suhu Dalam T<sub>1</sub>', min: 100, max: 300, langkah: 10, teks: (v) => `${Math.round(v)} °C` }, { n: 'T2', label: 'Suhu Luar T<sub>2</sub>', min: 20, max: 90, langkah: 5, teks: (v) => `${Math.round(v)} °C` }, { n: 'R2', label: 'Jari-Jari Luar R<sub>2</sub>', min: 70, max: 120, langkah: 5, teks: (v) => `${Math.round(v)} mm` }, { n: 's', min: 0, max: 1, langkah: 1e-6 }],
    benda: [{ id: 'dinding', nama: 'Dinding Pipa', info: (p) => `${Math.round(p.T1)} °C di dalam, ${Math.round(p.T2)} °C di luar`, mesh: lapis, pose: (p, pos) => pos.set(0, 0, ZC) }, { id: 'kaki', nama: 'Penyangga', info: '', mesh: [kaki, alas] },
      { id: 'titik', nama: 'Titik Ukur', info: (p) => `r = ${rapi(rr(p))} mm, T = ${koma(suhu(p, rr(p)), 1)} °C`, mesh: [titik, batang], pose: (p, pos, q) => { const a = -0.62; pos.set(L, rr(p) * Math.cos(a), ZC + rr(p) * Math.sin(a)); q.identity(); } }],
    susun(p) {
      for (let i = 0; i < N; i++) { ganti(lapis[i], [p.R2, i], () => sektor(tepiC(p, i), tepiC(p, i + 1) - (i === N - 1 ? 0 : 0.02))); warnaSuhu(lapis[i].material.color, (suhu(p, (tepiC(p, i) + tepiC(p, i + 1)) / 2) - 20) / 280); }
      ganti(kaki, p.R2, () => gabung([26, 146].map((x) => { const a = Math.sqrt(p.R2 ** 2 - 34 ** 2); const s = new T.Shape(); s.moveTo(-46, 9); s.lineTo(46, 9); s.lineTo(40, ZC - a - 1); for (let k = 0; k <= 12; k++) { const y = 34 - 68 * k / 12; s.lineTo(y, ZC - Math.sqrt((p.R2 + 0.3) ** 2 - y * y)); } s.lineTo(-40, ZC - a - 1); s.closePath(); const g = ekstrusi(s, 18, 0); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); return geser(g, x, 0, 0); })));
    },
    arah: { iso: [0.95, -1, 0.42] }, batas: () => ({ min: [-12, -122, 0], max: [L + 66, 122, ZC + 122 + tepi(host, 20)] }), batasTetap: true,
    garis(p, G) { for (const a of [0.5, 1.3, 2.1, -1.2]) { if (a > Math.PI / 2 + 0.05) continue; const d = p.R2 - R1, f = (p.s + a) % 1, r = R1 + 3 + f * (d * 0.45), s = r + d * 0.42; const y = Math.cos(a), z = Math.sin(a); G.panah([L + 1, r * y, ZC + r * z], [L + 1, s * y, ZC + s * z], [1, 0, 0], 'p', 5); } },
    ukuran: (p) => [[[L, 0, ZC], [L, 0, ZC - R1], [0, 0, 0], 'R<sub>1</sub> = 50 mm', { dx: -40 }], [[0, 0, ZC], [0, 0, ZC + p.R2], [0, -14, 0], `R<sub>2</sub> = ${Math.round(p.R2)} mm`, { dx: -34 }]],
    label: (p) => [{ t: `T(r) = ${koma(suhu(p, rr(p)), 1)} °C`, k: 'u', p: [L + 66, rr(p) * 0.81, ZC - rr(p) * 0.58], dx: 8, dy: 18 }, { t: 'Uap Panas T<sub>1</sub>', p: [L * 0.5, -20, ZC + 6] }, { t: 'Udara Luar T<sub>2</sub>', p: [L * 0.6, p.R2 * 0.7, ZC + p.R2 * 0.72], dy: -22, dx: 30 }],
    nilai: (p) => [['r', `${rapi(rr(p))} mm`], ['T(r)', `${koma(suhu(p, rr(p)), 1)} °C`], ['Bila Linier', `${koma(p.T1 + (p.T2 - p.T1) * p.u, 1)} °C`]],
    jalan: { nama: 'Alirkan Panas', detik(p, dt) { p.s = (p.s + dt * 0.35) % 1; } }, bawah: gr.html, perbarui: gr.perbarui,
    ket: 'Persamaan r²·T″ + r·T′ = 0 memberi akar m = 0 yang berulang, jadi T(r) = c<sub>1</sub> + c<sub>2</sub>·ln r. Suhu turun lebih tajam di dekat permukaan dalam karena panas yang sama melewati luas yang lebih kecil. Tebalkan dinding: selisihnya dengan garis linier makin besar. Nilai suhu dan ukurannya contoh.',
  });
}
export const pasang = pilihan({ pipaUap });
