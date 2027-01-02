/** Peraga 3D Getaran Mekanik Modul 4: getaran paksa (Persamaan 2–3) dan gaya yang diteruskan ke pondasi (Persamaan 5). */
import {
  koma, ribuan, angka, sin, sqrt, PI, baja, bajaPutar, kuning, cat, karet, bajaTerang, mesh, gabung, geser, cakramX, lubangLingkar, porosX,
  panah, jejak, rigTegak, layarTegak, motor, mesinPegas, dmf, trans, fase, getar, pilihan,
} from './getaran-alat.js';

/* Persamaan (3): amplitudo dan keterlambatan fase massa terhadap gaya. m = 5 kg, k = 2000 N/m, F₀ = 10 N. */
function paksa(host, opsi) {
  const M = 5, K = 2000, WN = 20, F0 = 10, XST = F0 / K * 1000, rig = rigTegak(), Z = rig.tengah, layar = layarTegak(150, 30, Z, 270, 150), KIRI = 160, F = panah(bajaTerang({ color: 0xf4f4f4 }), 3.4), sF = 3.2;
  const w = (p) => p.r * WN, x = (p, t = p.t) => XST * dmf(p.r, p.z) * sin(w(p) * t - fase(p.r, p.z)), f = (p, t = p.t) => F0 * sin(w(p) * t);
  return getar(host, opsi, {
    aria: 'Peraga 3D massa di atas pegas dan peredam yang digetarkan gaya sinusoidal', p: { t: 1.03, r: 0.9, z: 0.15 }, lambat: 6, lantai: 0,
    geseran: [{ n: 'r', label: 'Rasio r = ω/ωₙ', min: 0.1, max: 2.5, langkah: 0.05, teks: (v) => koma(v, 2) }, { n: 'z', label: 'Rasio Redaman ζ', min: 0.1, max: 1, langkah: 0.05, teks: (v) => koma(v, 2) }],
    benda: [...rig.benda((p) => x(p), { pegas: `k = ${ribuan(K)} N/m`, peredam: (p) => `c = ${angka(2 * p.z * M * WN, 1)} N·s/m`, massa: `m = ${M} kg`, dof: [] }), { id: 'layar', nama: 'Layar Rekam', info: 'gaya (putih) dan simpangan (kuning) 1 s terakhir', mesh: [layar] }, { id: 'gaya', nama: 'Gaya Eksitasi', info: `F₀ = ${F0} N`, mesh: [F] }],
    susun(p) { rig.pasang(x(p), K); const q = f(p) * sF * 1.4; F.arahkan([0, 0, rig.atas + x(p) + (q < 0 ? -q : 0) + 1], [0, 0, q]); },
    arah: { iso: [0.28, -1, 0.34] }, batas: () => ({ min: [-190, -66, 0], max: [424, 66, 268] }),
    garis(p, G) {
      const o = { asal: [KIRI, 26, Z], u: [1, 0, 0], v: [0, 0, 1], L: 250, lama: 1, n: 180 }; jejak(G, { ...o, warna: 'p', f: (s) => f(p, p.t - s) * sF }); jejak(G, { ...o, tengah: false, f: (s) => x(p, p.t - s) });
      G.ruas([75, -42, Z + x(p)], [KIRI, 26, Z + x(p)], 'a');
    },
    label: (p) => [{ t: 'F(t)', p: [0, 0, rig.atas + x(p) + Math.abs(f(p)) * sF * 1.4], dx: 26 }, { t: 'x(t)', k: 'u', p: [KIRI, 26, Z + x(p)], dx: -6, dy: 20 }],
    nilai: (p) => [['ω', `${koma(w(p), 1)} rad/s`], ['DMF', koma(dmf(p.r, p.z), 2)], ['X = (F₀/k)·DMF', `${koma(XST * dmf(p.r, p.z), 1)} mm`], ['φ', `${koma(fase(p.r, p.z) * 180 / PI, 0)}°`]],
    ket: 'Tekan Getarkan (6 kali lebih lambat). Pada r kecil, simpangan kuning mengikuti gaya putih. Di sekitar r = 1 amplitudonya memuncak dan terlambat 90°. Pada r besar massa hampir diam dan bergerak berlawanan arah dengan gaya.',
  });
}

/* Persamaan (5): dua jalur gaya (pegas dan peredam) dari mesin ke pondasi. */
function isolasi(host, opsi) {
  const M = 50, W = 157.08, F0 = 200, rig = mesinPegas(), mt = motor({ R: 40, L: 112, H: 54 }), ZP = rig.atas + 54, AMP = 2;
  const badan = mesh(gabung([rig.pelat]), baja()), bodi = mesh(geser(mt.badan, 18, 0, 12 + 54), cat(0x59636b)), rotor = mesh(gabung([geser(mt.poros(56), 18, 0, 0), cakramX(34, 46, 14, lubangLingkar(6, 21, 4.4))]), bajaPutar()), beban = mesh(geser(porosX(6, 44, 20), 0, 0, 24), kuning());
  const F = panah(kuning(), 4), R = panah(bajaTerang({ color: 0xf4f4f4 }), 4);
  const x = (p) => AMP * dmf(p.r, p.z) * sin(W * p.t - fase(p.r, p.z)), k = (p) => M * (W / p.r) ** 2, ft = (p) => { const D = dmf(p.r, p.z), u = W * p.t - fase(p.r, p.z); return D * (sin(u) + 2 * p.z * p.r * Math.cos(u)); }, S = 34, klip = (v) => Math.max(-3, Math.min(3, v)) * S;
  return getar(host, opsi, {
    aria: 'Peraga 3D motor di atas empat pegas isolator dan pondasi beton dengan panah gaya masuk dan gaya yang diteruskan', p: { t: 0.008, r: 2.5, z: 0.1 }, lambat: 45, lantai: 0,
    geseran: [{ n: 'r', label: 'Rasio r = ω/ωₙ', min: 0.8, max: 4, langkah: 0.05, teks: (v) => koma(v, 2) }, { n: 'z', label: 'Rasio Redaman ζ', min: 0.05, max: 0.6, langkah: 0.05, teks: (v) => koma(v, 2) }],
    benda: [{ id: 'pondasi', nama: 'Pondasi', info: 'menerima gaya yang lolos', mesh: [rig.slab, rig.cawan] }, { id: 'pegas', nama: 'Pegas Isolator', info: (p) => `k total = ${ribuan(k(p) / 1000)} N/mm`, mesh: rig.ulir }, { id: 'peredam', nama: 'Peredam', info: (p) => `c = ${ribuan(2 * p.z * M * W / p.r)} N·s/m`, mesh: rig.dp.mesh },
      { id: 'mesin', nama: 'Mesin', info: `M = ${M} kg, 1.500 rpm; simpangan diperbesar`, mesh: [badan, bodi], pose: (p, pos) => pos.set(0, 0, rig.ZB + x(p)) },
      { id: 'rotor', nama: 'Rotor Takseimbang', info: 'sumber gaya F₀ sin ωt', mesh: [rotor, beban], pose: (p, pos, q) => { pos.set(0, 0, ZP + x(p)); q.setFromAxisAngle({ x: 1, y: 0, z: 0 }, PI / 2 - W * p.t); } }, { id: 'gaya', nama: 'Gaya', mesh: [F, R] }],
    susun(p) { rig.pasang(x(p), k(p) / 4); F.arahkan([110, 0, ZP], [0, 0, S * sin(W * p.t)]); R.arahkan([160, -40, 20], [0, 0, klip(ft(p))]); },
    ruang: 0.24, arah: { iso: [0.55, -1, 0.42] }, batas: () => ({ min: [-140, -92, -60], max: [190, 92, 268] }), garis() {},
    label: (p) => [{ t: 'F(t)', k: 'u', p: [110, 0, ZP], dx: 28 }, { t: 'F_T(t)'.replace('_T', 'ᴛ'), p: [160, -40, 20], dx: 30 }],
    nilai: (p) => { const q = trans(p.r, p.z); return [['ωₙ', `${koma(W / p.r, 1)} rad/s`], ['Tr = Fᴛ/F₀', koma(q, 3)], ['F₀ → Fᴛ', `${F0} → ${koma(F0 * q, 0)} N`], ['Keadaan', p.r > sqrt(2) ? 'Mengisolasi' : 'Memperbesar']]; },
    ket: 'Rasio r diubah dengan mengganti kekakuan pegas; putaran mesin tetap 1.500 rpm. Pegas yang lunak (r > √2) meneruskan gaya lebih kecil dari F₀. Naikkan ζ pada r = 4: gaya yang lolos justru bertambah lewat peredam. Panah putih dibatasi 3F₀.',
  });
}

export const pasang = pilihan({ paksa, isolasi });
