/**
 * Peraga 3D Optimalisasi dan Automasi Modul 6 (fitur domain waktu): akselerometer di rumah bearing yang cincin luarnya cacat.
 * Sinyal mengikuti contoh kode modul: sin(2π·30t) + 0,3 sin(2π·60t) + derau, ditambah impak meluruh 2.000 Hz pada 104 Hz.
 */
import { PUTAR, koma, kuning, karet, mesh, ganti, peraga, pilihan } from './benda.js';
import { ringkas, tombol, kelompok, baja, bajaGelap, cat, merah, nyala, gabung, pindah, juring, rumah, bautKaki, badanSensor, konektor, kabel, layar, bahanLayar, pita, bintik, bendaBearing, porosPendek, B6205, acak, derau } from './opt-alat.js';

const FS = 25600, N = 25600, JARAK = Math.floor(FS / 104);
let z = null; const simpan = new Map();
/** Sinyal satu detik dan enam fiturnya untuk amplitudo impak A dan simpangan baku derau s. */
function sinyal(A, s) {
  const k = `${A}|${s}`; if (simpan.has(k)) return simpan.get(k);
  if (!z) { const g = derau(acak(42)); z = Float64Array.from({ length: N }, g); }
  const x = new Float64Array(N); for (let i = 0; i < N; i++) { const t = i / FS; x[i] = Math.sin(PUTAR * 30 * t) + 0.3 * Math.sin(PUTAR * 60 * t) + s * z[i]; }
  if (A) for (let j = 10; j < N; j += JARAK) for (let i = 0; i < 200 && j + i < N; i++) x[j + i] += A * Math.exp(-i / 30) * Math.sin(PUTAR * 2000 * i / FS);
  let m = 0, kuadrat = 0, mutlak = 0, puncak = 0; for (const v of x) { m += v / N; kuadrat += v * v / N; mutlak += Math.abs(v) / N; puncak = Math.max(puncak, Math.abs(v)); }
  let v2 = 0, v4 = 0; for (const v of x) { const d = (v - m) ** 2; v2 += d / N; v4 += d * d / N; }
  const rms = Math.sqrt(kuadrat), h = { x, rms, puncak, cf: puncak / rms, kurt: v4 / (v2 * v2), sf: rms / mutlak, jf: puncak / mutlak };
  if (simpan.size > 60) simpan.clear(); simpan.set(k, h); return h;
}
const KEADAAN = [['Sehat', 0, 0.4], ['Cacat Awal', 5, 0.4], ['Cacat Parah', 5, 2]];

function getaran(host, opsi) {
  const LX = 158, LZ = 18, LA = 136, LB = 92, skala = LB / 2 / 13.4, DETIK = 0.1, L = layar(LX, LZ, LA, LB, -10, -48);
  const jejak = mesh(null, nyala(0xffc400, 0.95), false), garis = mesh(null, nyala(0xe8e8e8, 0.8), false), titik = mesh(null, nyala(0xff4a3c, 1), false), cacat = mesh(null, merah()), dudukan = 40.4, h = (p) => sinyal(p.A, p.s);
  const kel = kelompok('keadaan', KEADAAN.map(([, A, s]) => ({ A, s })), (p, i) => p.A === KEADAAN[i][1] && Math.abs(p.s - KEADAAN[i][2]) < 1e-6), xDi = (i) => LX - LA / 2 + i / (DETIK * FS) * LA, zDi = (v) => LZ + v * skala;
  return peraga(host, opsi, {
    aria: 'Peraga 3D akselerometer kuning di atas rumah bearing yang tersambung ke layar pemantau berisi sinyal getaran', p: { A: 5, s: 0.4, th: 20 }, lantai: -48, simbolDiam: true,
    geseran: [{ n: 'A', label: 'Amplitudo Impak', min: 0, max: 8, langkah: 0.5, teks: (v) => `${koma(v, Number.isInteger(v) ? 0 : 1)} g` }, { n: 's', label: 'Derau σ', min: 0.4, max: 2, langkah: 0.2, teks: (v) => `${koma(v, Math.abs(v - Math.round(v)) < 1e-6 ? 0 : 1)} g` }, { n: 'th', min: 0, max: 7200, langkah: 1, tampil: () => false }],
    benda: [
      { id: 'rumah', nama: 'Rumah Bearing', info: 'meneruskan getaran ke sensor', mesh: [mesh(pindah(rumah(48, 20), 0, 8, 0), cat())] }, { id: 'baut', nama: 'Baut Kaki', mesh: [mesh(bautKaki(48, 54, 8), baja())] },
      ...bendaBearing(porosPendek(), bajaGelap({ roughness: 0.3 })), { id: 'cacat', nama: 'Cacat Cincin Luar', info: 'memicu impak tiap kali bola melewatinya', mesh: [cacat], tampil: (p) => p.A > 0 },
      { id: 'sensor', nama: 'Akselerometer', info: 'dibaut di atas rumah bearing, keluaran dalam g', mesh: [mesh(pindah(badanSensor(), 0, 8, dudukan), kuning({ roughness: 0.4 })), mesh(pindah(konektor(), 0, 8, dudukan), baja())] },
      { id: 'kabel', nama: 'Kabel Sensor', mesh: [mesh(kabel([[0, 8, dudukan + 33.5], [2, 8, dudukan + 42], [22, 14, dudukan + 44], [66, 26, 52], [112, 24, 20], [130, 14, 8], [140, 2.4, 8]], 1.5), karet())] },
      { id: 'layar', nama: 'Layar Pemantau', info: 'cuplikan 0,1 detik dari sinyal satu detik', mesh: [mesh(L.badan, cat(0x2e3034)), mesh(L.kaca, bahanLayar()), jejak, garis, titik] }],
    susun(p) {
      const k = [p.A, p.s]; if (jejak.userData.kunci === JSON.stringify(k)) return;
      const { x, rms } = h(p), n = Math.round(DETIK * FS), kolom = 230, t = []; let puncak = [0, 0];
      for (let c = 0; c < kolom; c++) { const a = Math.floor(c * n / kolom), b = Math.floor((c + 1) * n / kolom); let lo = a, hi = a; for (let i = a; i < b; i++) { if (x[i] < x[lo]) lo = i; if (x[i] > x[hi]) hi = i; if (Math.abs(x[i]) > Math.abs(puncak[1])) puncak = [i, x[i]]; } for (const i of [Math.min(lo, hi), Math.max(lo, hi)]) t.push([xDi(i), zDi(Math.max(-13.2, Math.min(13.2, x[i])))]); }
      ganti(jejak, k, () => pita(t, 0.7, -10.5)); ganti(garis, k, () => gabung([rms, -rms].flatMap((v) => Array.from({ length: 24 }, (_, i) => { const a = LX - LA / 2 + (i + 0.2) * LA / 24; return pita([[a, zDi(v)], [a + LA / 24 * 0.6, zDi(v)]], 0.7, -10.8); })))); ganti(titik, k, () => bintik([[xDi(puncak[0]), zDi(Math.max(-13.2, Math.min(13.2, puncak[1])))]], 1.7, -11));
      const l = 0.08 + 0.02 * p.A; ganti(cacat, p.A, () => juring(23.61, 24.6 + 0.12 * p.A, -Math.PI / 2, l, -0.08, 2.6));
    },
    arah: { iso: [0.12, -1, 0.24] }, batas: () => ({ min: [-68, -14, -48], max: [LX + LA / 2 + 8, 26, (host.clientWidth < 520 ? 130 : 128)] }), batasTetap: true,
    garis() {},
    label: (p) => [{ t: 'Akselerometer', k: 'u', p: [0, 8, dudukan + 12], dx: -72 }, { t: `±RMS = ${koma(h(p).rms, 2)} g`, p: [LX, -10, LZ + LB / 2 + 6], dy: -14 }, { t: '0,1 s', p: [LX + LA / 2 - 10, -10, LZ - LB / 2 - 6], dy: 12 }],
    jalan: { nama: 'Putar Poros', detik(p, dt) { p.th = (p.th + dt * 90) % 7200; } },
    nilai: (p) => { const f = h(p); return ringkas(host, [['RMS', `${koma(f.rms, 2)} g`], ['Puncak', `${koma(f.puncak, 2)} g`], ['Crest Factor', koma(f.cf, 2), f.cf > 4 ? 'awas' : ''], ['Kurtosis', koma(f.kurt, 2), f.kurt > 3 ? 'awas' : ''], ['Shape Factor', koma(f.sf, 3)], ['Impulse Factor', koma(f.jf, 2)]], [1, 4, 5]); },
    atas: tombol('Keadaan bearing', 'keadaan', KEADAAN.map(([n]) => n)), ...kel,
    ket: `Impak menaikkan <i>crest factor</i> dan kurtosis jauh lebih tajam daripada RMS. Saat derau ikut membesar, RMS naik dan keduanya turun lagi. Garis putus putih = ±RMS, titik merah = puncak pada layar. Fitur dihitung dari sinyal satu detik (25.600 sampel) dengan derau acak tetap; bearing ${B6205.n} bola diputar lambat.`,
  });
}
export const pasang = pilihan({ getaran });
