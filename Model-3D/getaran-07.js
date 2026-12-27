/** Peraga 3D Getaran Mekanik Modul 7: dua massa dan dua mode (Persamaan 2–4), dan absorber tertala (Persamaan 5). */
import { koma, ribuan, angka, sin, cos, sqrt, PI, abs, atan2, hypot, max, min, baja, cat, kuning, mesh, gabung, balok, geser, silinder, duaKereta, rigTegak, pegas, kawat, panah, layarTegak, jejak, tombolPilih, getar, pilihan } from './getaran-alat.js';

const TS = 5;
function mode(host, opsi) {
  const K = duaKereta(), pil = tombolPilih('j', ['Mode 1', 'Mode 2', 'Campuran'], 'Pola gerak'), A = 30;
  const w = (p) => [sqrt(p.k / p.m), sqrt((p.k + 2 * p.k2) / p.m)], x = (p, t = p.t) => { const [a, b] = w(p), u = p.j === 1 ? 0 : p.j === 2 ? 0.5 : 1, v = p.j === 0 ? 0 : p.j === 2 ? 0.5 : 1, c = u * cos(a * t), d = v * cos(b * t); return [A * (c + d), A * (c - d)]; };
  return getar(host, opsi, {
    aria: 'Peraga 3D dua kereta yang dihubungkan tiga pegas', p: { t: 0, j: 1, m: 1, k: 100, k2: 100 }, lambat: TS, lantai: 0, atas: pil.html, siap: (a) => pil.pasang(a, () => ({ t: 0 })), perbarui: pil.tandai, tombol: 'Lepaskan',
    geseran: [{ n: 'k2', label: 'Pegas Penghubung k₂', min: 20, max: 300, langkah: 10, teks: (v) => `${Math.round(v)} N/m` }, { n: 'm', label: 'Massa m₁ = m₂', min: 0.5, max: 3, langkah: 0.1, teks: (v) => `${angka(v, 1)} kg` }, { n: 'j', min: 0, max: 2, langkah: 1 }],
    benda: K.benda(x, { massa: (p) => `m = ${angka(p.m, 1)} kg`, pegas: (i) => (p) => `k = ${Math.round(i === 1 ? p.k2 : p.k)} N/m` }),
    susun(p) { K.pasang(...x(p), p.k, p.k2); }, arah: { iso: [0.22, -1, 0.42] }, batas: () => ({ min: [-268, -66, 0], max: [268, 66, 258] }), ruang: 0.16,
    garis(p, G) { K.rekam(G, (s) => x(p, p.t - s), 2, 0.85); },
    label: (p) => K.label(x(p)),
    nilai: (p) => { const [a, b] = w(p), [u, v] = x(p); return [['ω₁ = √(k/m)', `${koma(a, 2)} rad/s`], ['ω₂ = √((k + 2k₂)/m)', `${koma(b, 2)} rad/s`], ['f₁ dan f₂', `${koma(a / 2 / PI, 2)} dan ${koma(b / 2 / PI, 2)} Hz`], ['Regangan k₂', `${koma(abs(v - u) < 0.05 ? 0 : v - u, 1)} mm`]]; },
    ket: 'Pada Mode 1 pegas tengah tidak pernah meregang, jadi mengubah k₂ tidak mengubah ω₁. Pada Mode 2 pegas tengah bekerja paling keras. Pilih Campuran: hanya m₁ yang ditarik, dan geraknya memuat kedua frekuensi (5 kali lebih lambat).',
  });
}

/* Persamaan (5): m = 1000 kg dan k = 100000 N/m (ωₙ = 10 rad/s), massa tambahan 50 kg; redaman utama 2%. */
function absorber(host, opsi) {
  const M = 1000, K = 100000, MA = 50, C = 2 * 0.02 * sqrt(K * M), F0 = 200, SK = 0.9, rig = rigTegak({ lebar: 170 }), ZA = 92, layar = layarTegak(165, 30, 200, 250, 170), pil = tombolPilih('a', ['Tanpa Absorber', 'Dengan Absorber'], 'Absorber');
  const kecil = mesh(gabung([geser(balok(74, 60, 40, 4, 1.4), 0, 0, 0), geser(silinder(18, -4, 5), 0, 0, 0)]), kuning()), dudukan = mesh(geser(silinder(18, 0, 5), 0, 0, 0), cat()), ulir = pegas({ r: 14, n: 6 }), F = panah(baja({ color: 0xf4f4f4 }), 4);
  /* Penyelesaian tunak: [k + kₐ − mω² + icω, −kₐ; −kₐ, kₐ − mₐω²]. */
  const hasil = (p) => { const w = p.w, a = p.a ? p.ka - MA * w * w : 1, ka = p.a ? p.ka : 0, re = (K + ka - M * w * w) * a - ka * ka, im = C * w * a, n2 = re * re + im * im, X = F0 * a / sqrt(n2) * 1000, Y = p.a ? F0 * ka / sqrt(n2) * 1000 : 0; return { X, Y, f: atan2(im, re) }; };
  const x = (p, t = p.t) => { const h = hasil(p), g = SK * h.X; return max(-27, min(27, g)) * sin(p.w * t - h.f); }, y = (p, t = p.t) => { const h = hasil(p); return max(-30, min(30, SK * h.Y)) * sin(p.w * t - h.f); }, wa = (p) => sqrt(p.ka / MA);
  const tala = (p) => abs(wa(p) - p.w) < 0.05;
  return getar(host, opsi, {
    aria: 'Peraga 3D massa utama berpegas dengan massa absorber kuning di atasnya', p: { t: 0.16, a: 1, w: 10, ka: 5000 }, lambat: 3, lantai: 0, atas: pil.html, siap: (a) => pil.pasang(a), perbarui: pil.tandai, ruang: 0.2,
    geseran: [{ n: 'ka', label: 'Pegas Absorber kₐ', min: 3000, max: 8000, langkah: 100, teks: (v) => `${ribuan(v)} N/m` }, { n: 'w', label: 'Frekuensi Gangguan ω', min: 6, max: 14, langkah: 0.1, teks: (v) => `${angka(v, 1)} rad/s` }, { n: 'a', min: 0, max: 1, langkah: 1 }],
    benda: [...rig.benda(x, { pegas: `k = ${ribuan(K)} N/m`, peredam: 'redaman kecil, ζ = 2%', massa: `m = ${ribuan(M)} kg`, nama: 'Massa Utama', dof: [] }), { id: 'layar', nama: 'Papan Rekam', info: 'massa utama putih, absorber kuning', mesh: [layar] },
      { id: 'dudukan', nama: 'Dudukan Pegas', mesh: [dudukan], tampil: (p) => p.a === 1, pose: (p, pos) => pos.set(0, 0, rig.atas + x(p)) }, { id: 'ulir', nama: 'Pegas Absorber', info: (p) => `kₐ = ${ribuan(p.ka)} N/m`, mesh: [ulir], tampil: (p) => p.a === 1 }, { id: 'kecil', nama: 'Massa Absorber', info: `mₐ = ${MA} kg`, mesh: [kecil], tampil: (p) => p.a === 1, pose: (p, pos) => pos.set(0, 0, rig.atas + ZA + y(p)) }, { id: 'F', nama: 'Gaya Gangguan', info: `F₀ = ${F0} N`, mesh: [F] }],
    susun(p) { rig.pasang(x(p), 2000); if (p.a) ulir.pasang([0, 0, rig.atas + 5 + x(p)], [0, 0, rig.atas + ZA - 4 + y(p)], kawat(p.ka / 5, 28, 6)); F.arahkan([-108, 0, rig.tengah + x(p)], [0, 0, 34 * sin(p.w * p.t)]); },
    arah: { iso: [0.28, -1, 0.3] }, batas: () => ({ min: [-125, -66, 0], max: [418, 66, 330] }),
    garis(p, G) { const o = { asal: [172, 26, 200], u: [1, 0, 0], v: [0, 0, 1], L: 236, lama: 2, n: 180 }; jejak(G, { ...o, warna: 'p', f: (s) => x(p, p.t - s) }); if (p.a) jejak(G, { ...o, tengah: false, f: (s) => y(p, p.t - s) }); },
    label: (p) => [...(p.a ? [{ t: 'mₐ', k: 'u', p: [0, -30, rig.atas + ZA + 20 + y(p)] }] : []), { t: 'F(t)', p: [-108, 0, rig.tengah + x(p)], dx: -26, dy: 4 }],
    nilai: (p) => { const h = hasil(p); return [...(p.a ? [['ωₐ = √(kₐ/mₐ)', `${koma(wa(p), 2)} rad/s`]] : []), ['X Massa Utama', `${koma(h.X, 1)} mm`], ...(p.a ? [['X Absorber', `${koma(h.Y, 1)} mm`], ['Keadaan', tala(p) ? 'Tertala' : 'Belum Tertala']] : [])]; },
    ket: 'Dengan ωₐ = ω, massa utama berhenti dan massa kecil yang berayun. Geser ω menjauh dari 10 rad/s: muncul dua puncak baru di kiri dan kanan. Simpangan besar dibatasi pada gambar; angka di panel tidak dibatasi. Gerak 3 kali lebih lambat.',
  });
}

export const pasang = pilihan({ mode, absorber });
