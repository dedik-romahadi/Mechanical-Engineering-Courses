/**
 * Peraga 3D: kelonggaran radial poros di dalam bus (Pemodelan CAD, Modul 11, Gambar 4 dan Tugas 2).
 * Bus 40 × 40 × 30 mm dengan lubang ⌀25, poros sepanjang 60 mm; sumbu bersama = Y dunia. Celah digambar 60× lebih besar.
 */
import { T, RAD, PUTAR, logam, kuning, bajaHitam, perunggu, ABU, koma, ekstrusi, putaran, silinder, pasangPeraga } from './mesin.js';

const D = 25, R = D / 2, TEBAL = 30, PANJANG = 60, S = 20, BESAR = 60, Z = 22;       // Z = tinggi sumbu di atas meja
const jejari = (d) => R - (D - d) / 2 * BESAR;                                          // jari-jari poros yang digambar
const tegak = (o) => { o.rotation.x = Math.PI / 2; return o; };                        // Z lokal → −Y dunia, Y lokal → Z dunia

/** Penampang rumah (luar) atau bus perunggu tipis (dalam); `utuh` false = seperempat depan-atas dibuang. */
function penampang(luar, utuh) {
  const s = new T.Shape(), a = R + 2, q = Math.PI / 2;
  if (utuh) {
    if (luar) { s.moveTo(-S, -S); s.lineTo(S, -S); s.lineTo(S, S); s.lineTo(-S, S); s.closePath(); } else s.absarc(0, 0, a - 0.02, 0, PUTAR, false);
    const l = new T.Path(); l.absarc(0, 0, luar ? a : R, 0, PUTAR, true); s.holes.push(l);
  } else if (luar) { s.moveTo(0, S); s.lineTo(-S, S); s.lineTo(-S, -S); s.lineTo(S, -S); s.lineTo(S, 0); s.lineTo(a, 0); s.absarc(0, 0, a, 0, q, true); s.closePath(); }
  else { s.absarc(0, 0, a - 0.02, q, PUTAR, false); s.lineTo(R, 0); s.absarc(0, 0, R, 0, q, true); s.closePath(); }
  return ekstrusi(s, TEBAL, luar && utuh ? 0.6 : 0, 64);
}

export function pasang(host, opsi = {}) {
  const simbol = !!opsi.simbol, baja = logam(ABU.sedang, { mm: true }), kun = perunggu({ mm: true }), hitam = bajaHitam();
  const buat = (utuh) => [[penampang(true, utuh), baja], [penampang(false, utuh), kun]].map(([g, m]) => { const o = tegak(new T.Mesh(g, m)); o.position.set(0, TEBAL / 2, Z); return o; });
  const poros = tegak(new T.Mesh(silinder(1, -PANJANG / 2, PANJANG, 0.04), logam(ABU.terang, { roughness: 0.24 })));
  const tanda = tegak(new T.Mesh(silinder(1.4, PANJANG / 2 - 0.6, 0.75, 0.1), hitam)); tanda.position.z = 7;      // titik penanda putaran di muka depan
  const merah = new T.MeshStandardMaterial({ color: 0xd93a2b, metalness: 0.2, roughness: 0.5 });
  const tabrak = tegak(new T.Mesh(putaran([[1, -TEBAL / 2], [1, TEBAL / 2]]), merah)); tabrak.position.z = Z;
  const isi = (p) => Math.PI / 4 * Math.max(0, p.d * p.d - D * D) * TEBAL;
  return pasangPeraga(host, opsi, {
    aria: 'Peraga 3D poros di dalam bus: kelonggaran radial dan interferensi',
    p: { d: 24.94, y: 0, th: 0, potong: 1 }, lantai: 0,
    geseran: [{ n: 'd', label: 'Diameter Poros d', min: 24.9, max: 25.1, langkah: 0.01, teks: (v) => `${koma(v, 2)} mm` }, { n: 'y', min: -14, max: 14, langkah: 1 }, { n: 'th', min: -180, max: 180, langkah: 1, putar: true }],
    skala: { th: 0.22 },
    benda: [
      { id: 'utuh', nama: 'Bus', info: '40 × 40 × 30 mm, lubang ⌀25, grounded', mesh: buat(true), tampil: (p) => !p.potong },
      { id: 'potong', nama: 'Bus (Dipotong)', info: '40 × 40 × 30 mm, lubang ⌀25, grounded', mesh: buat(false), tampil: (p) => !!p.potong },
      { id: 'poros', nama: 'Poros', info: (p) => `⌀${koma(p.d, 2)} × 60 mm, Cylindrical joint`, mesh: [poros, tanda], dof: ['y', 'th'], pose: (p, pos, k) => { pos.set(0, p.y, Z); k.setFromAxisAngle(new T.Vector3(0, 1, 0), p.th * RAD); } },
      { id: 'tabrak', nama: 'Daerah Tumpang Tindih', info: (p) => `${koma(isi(p), 2)} mm³`, mesh: [tabrak], tampil: (p) => p.d > D + 1e-6 },
    ],
    rem(p) { p.d = Math.round(p.d * 100) / 100; },
    susun(p) { const r = jejari(p.d); poros.scale.set(r, r, 1); tabrak.scale.set(r + 0.06, r + 0.06, 1); },
    arah: { iso: [0.9, -1, 0.75] }, batas: () => ({ min: [-22, -46, 0], max: [22, 46, 52] }), batasTetap: true,
    garis(p, G) {
      const r = jejari(p.d), y = -TEBAL / 2 - 0.2;
      G.putus([0, -52, Z], [0, 52, Z], 'a');
      if (Math.abs(R - r) > 0.05) { G.panah([0, y, Z + R + 9], [0, y, Z + Math.max(R, r)], [1, 0, 0], r > R ? 'm' : 'u', 3); if (r < R) G.panah([0, y, Z + r - 7], [0, y, Z + r], [1, 0, 0], 'u', 3); }
      if (simbol) { G.ukur([0, y - 0.5, Z - R], [0, y - 0.5, Z + R], [-30, 0, 0]); const yy = p.y - PANJANG / 2 - 1; G.ukur([0, yy, Z - r], [0, yy, Z + r], [26, 0, 0]); }
    },
    label(p) {
      const y = -TEBAL / 2 - 0.2, c = (D - p.d) / 2;
      const daftar = [{ t: simbol ? 'c' : `c = ${koma(c, 3)} mm`, k: c < 0 ? 'm' : 'u', p: [0, y, Z + R + 9], dy: -13 }];
      if (simbol) daftar.push({ t: 'øD', k: 'u', p: [-30, y, Z] }, { t: 'ød', k: 'u', p: [26, p.y - PANJANG / 2 - 1, Z] });
      return daftar;
    },
    nilai: (p) => { const c = (D - p.d) / 2; return [['D', '25 mm'], ['d', `${koma(p.d, 2)} mm`], ['c', `${koma(c, 3)} mm`, c < 0 ? 'awas' : ''], ['Part Common', `${koma(isi(p), 2)} mm³`, c < 0 ? 'awas' : '']]; },
    ket: (p) => (simbol ? 'Bus diam (grounded) dan poros sesumbu lewat Cylindrical joint. Celah digambar jauh lebih besar dari aslinya. Tarik poros: ia masih bisa bergeser dan berputar.'
      : p.d < 25 ? 'Kelonggaran: poros lebih kecil dari lubang, jadi ada celah di sekelilingnya (digambar 60× lebih besar). Tarik poros untuk menggeser atau memutarnya: 2 DOF tersisa.'
        : p.d > 25 ? 'Interferensi: poros lebih besar dari lubang. Bagian merah menempati ruang yang sama dengan bus (digambar 60× lebih besar), padahal joint tetap terbentuk tanpa peringatan.'
          : 'Pas: diameter poros sama dengan diameter lubang, jadi celahnya nol dan volume Part Common juga nol.'),
    atas: '<div class="baris" data-angka><span class="grup" role="group" aria-label="Keadaan suaian" data-suai><button type="button" data-d="24.94">Kelonggaran</button><button type="button" data-d="25">Pas</button><button type="button" data-d="25.06">Interferensi</button></span></div>',
    sela: '<button type="button" data-potong aria-pressed="true">Potong Bus</button>',
    perbarui(p, $) { for (const b of $('[data-suai]').children) b.setAttribute('aria-pressed', String(b.dataset.d < 25 ? p.d < 25 : b.dataset.d > 25 ? p.d > 25 : p.d === 25)); $('[data-potong]').setAttribute('aria-pressed', String(!!p.potong)); },
    siap(api) {
      api.$('[data-suai]').addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.menuju({ d: Number(t.dataset.d) }); });
      api.$('[data-potong]').addEventListener('click', () => { api.p.potong = api.p.potong ? 0 : 1; api.minta(); });
    },
  });
}
