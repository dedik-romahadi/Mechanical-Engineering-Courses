/**
 * Peraga 3D Pemodelan CAD Modul 6: enam pandangan standar, kamera ortografik dan perspektif, kotak proyeksi sudut pertama
 * dan ketiga, muka miring (pandangan bantu), diagonal ruang, bidang potong A-A, BoundBox, dan balok bertingkat praktik.
 * Ukuran mengikuti Gambar 1–7 (mm). opsi.simbol = gambar acuan tugas (hanya huruf).
 */
import {
  T, RAD, PUTAR, koma as komaD, ribuan as ribuanD, ekstrusi, persegi, poligon, kuning, baja, kaca, bola, putaran, mesh, ganti, gabung, buangTutup, jalur, peraga, pilihan,
} from './benda.js';
// nilai yang memang bulat ditulis tanpa desimal nol; hasil pembulatan (mis. 119,0) tetap berdesimal
const utuh = (v, d) => (Math.abs(v - Math.round(v)) < 1e-6 ? 0 : d), koma = (v, d) => komaD(v, utuh(v, d)), ribuan = (v, d = 0) => ribuanD(v, utuh(v, d));

const mm = (v) => `${Math.round(v)} mm`, der = (v) => `${Math.round(v)}°`, mm2 = (v, d = 0) => `${ribuan(v, d)} mm²`, X1 = new T.Vector3(1, 0, 0), Y1 = new T.Vector3(0, 1, 0), Z1 = new T.Vector3(0, 0, 1);
/** Profil di bidang XZ yang di-Pad sejauh b searah +Y. */
const padXZ = (f, b, tumpul = 0) => { const g = ekstrusi(poligon(f), b, tumpul); g.rotateX(Math.PI / 2); g.translate(0, b, 0); return g; };
/** Lembar tipis pada bidang XZ (y = −tebal…0): sketsa atau muka yang dibahas. */
const lembarXZ = (f, tebal = 0.4) => { const g = ekstrusi(poligon(f), tebal); g.rotateX(Math.PI / 2); return g; };
const kacaBening = (o = 0.2) => kaca(0xc9ccd2, o, { roughness: 0.2 });
const tombol = (nama, daftar) => `<div class="baris"><span class="grup" role="group" aria-label="${nama}" data-pilih>${daftar.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`;
/** Menghubungkan deretan tombol [data-pilih] dengan satu keadaan peraga. */
const pilihDaftar = (n) => ({
  perbarui(p, $) { for (const b of $('[data-pilih]')?.children || []) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === p[n])); },
  siap(api) { api.$('[data-pilih]')?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur({ [n]: Number(t.dataset.i) }); }); },
});

/* Gambar 1: enam pandangan standar. */
const ARAH6 = {
  iso: [1, -1, 1], atas: [0, -0.0001, 1], depan: [0, -1, 0.0001], kanan: [1, 0, 0.0001], belakang: [0, 1, 0.0001], bawah: [0, 0.0001, -1], kiri: [-1, 0, 0.0001],
};
function pandangan(host, opsi) {
  const B = 50, L = 24, badan = mesh(null, baja());
  const panah = () => putaran([[0, 1.5], [4.4, 11], [1.7, 11], [1.7, L], [0, L]], false, 28);               // ujung di muka balok, ekor menjauh searah +Z
  const N = [['1 Depan', [0, -1, 0]], ['2 Atas', [0, 0, 1]], ['3 Kanan', [1, 0, 0]], ['4 Belakang', [0, 1, 0]], ['5 Bawah', [0, 0, -1]], ['6 Kiri', [-1, 0, 0]]];
  const kerucut = N.map((_, i) => mesh(panah(), i < 3 ? kuning() : baja({ mm: false, roughness: 0.4 })));
  const muka = (p, d) => [p.a / 2 + d[0] * p.a / 2, B / 2 + d[1] * B / 2, p.h / 2 + d[2] * p.h / 2], jauh = (q, d, k) => q.map((v, i) => v + d[i] * k);
  return peraga(host, opsi, {
    aria: 'Peraga 3D enam arah pandangan standar terhadap sebuah balok', p: { a: 80, h: 40 }, lantai: -44, arah: ARAH6,
    geseran: [{ n: 'a', label: 'Lebar a', min: 50, max: 110, langkah: 1, teks: mm }, { n: 'h', label: 'Tinggi h', min: 20, max: 60, langkah: 1, teks: mm }],
    benda: [{ id: 'badan', nama: 'Balok', info: (p) => `${Math.round(p.a)} × ${B} × ${Math.round(p.h)} mm`, mesh: [badan] }, ...N.map(([t, d], i) => ({ id: `panah${i}`, nama: `Arah Pandang ${t}`, mesh: [kerucut[i]], pose: (p, pos, q) => { pos.set(...muka(p, d)); q.setFromUnitVectors(Z1, new T.Vector3(...d)); } }))],
    susun(p) { ganti(badan, [p.a, p.h], () => ekstrusi(persegi(0, 0, p.a, B), p.h, 0.5)); },
    batas: () => ({ min: [-20, -24, -26], max: [112, 74, 82] }), batasTetap: true,
    label: (p) => N.map(([t, d], i) => ({ t, k: i < 3 ? 'u' : '', p: jauh(muka(p, d), d, L + 4), dy: [0, -10, 0, -8, 10, -6][i] })),
    nilai: (p) => [['Depan (XZ)', `${Math.round(p.a)} × ${Math.round(p.h)}`], ['Atas (XY)', `${Math.round(p.a)} × ${B}`], ['Kanan (YZ)', `${B} × ${Math.round(p.h)}`]],
    atas: '<div class="baris"><span class="grup" role="group" aria-label="Tombol angka pandangan standar"><button type="button" data-p="iso">0</button><button type="button" data-p="depan">1</button><button type="button" data-p="atas">2</button><button type="button" data-p="kanan">3</button><button type="button" data-p="belakang">4</button><button type="button" data-p="bawah">5</button><button type="button" data-p="kiri">6</button></span></div>',
    ket: 'Tekan 0 sampai 6 seperti di FreeCAD: kamera berpindah ke arah panah yang bernomor sama. Pandangan yang berhadapan (1 dan 4, 2 dan 5, 3 dan 6) selalu menampilkan ukuran yang sama.',
  });
}

/* Gambar 2: kamera ortografik dan perspektif, h' = h·f/D. */
function kamera(host, opsi) {
  const H = 80, W = 40, YD = -34, YJ = 34, C = H / 2, dekat = mesh(null, baja()), jauh = mesh(null, kuning({ mm: true })), mata = mesh(bola(4.5), new T.MeshStandardMaterial({ color: 0xff5a4d, roughness: 0.4 }));
  const layar = mesh(null, kacaBening(0.26), false), bd = mesh(null, baja(), false), bj = mesh(null, kuning(), false);
  const kotak = (y, w, h) => { const g = ekstrusi(persegi(y - w / 2, C - h / 2, w, h), 1); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); return g; };   // (x, y) lembar → (y, z) dunia, tebal searah X
  const K = (p, D) => (p.jenis ? p.f / D : 1), DJ = (p) => p.d + p.s;
  const sudut = (y, w, h) => [[y - w / 2, C - h / 2], [y + w / 2, C - h / 2], [y + w / 2, C + h / 2], [y - w / 2, C + h / 2]];
  const lepas = pilihDaftar('jenis');
  return peraga(host, opsi, {
    aria: 'Peraga 3D bidang gambar kamera ortografik dan perspektif', p: { jenis: 1, d: 200, s: 60, f: 80 }, lantai: 0,
    geseran: [{ n: 'd', label: 'Muka Dekat D₁', min: 130, max: 220, langkah: 5, teks: mm }, { n: 's', label: 'Selisih D₂ − D₁', min: 20, max: 90, langkah: 5, teks: mm }, { n: 'f', label: 'Bidang Gambar f', min: 50, max: 110, langkah: 5, teks: mm, tampil: (p) => p.jenis === 1 }],
    benda: [
      { id: 'dekat', nama: 'Muka Dekat', info: (p) => `h = ${H} mm pada D₁ = ${Math.round(p.d)} mm`, mesh: [dekat], dof: ['d'], pose: (p, pos) => pos.set(p.d, 0, 0) },
      { id: 'jauh', nama: 'Muka Jauh', info: (p) => `h = ${H} mm pada D₂ = ${Math.round(DJ(p))} mm`, mesh: [jauh], dof: ['s'], pose: (p, pos) => pos.set(DJ(p), 0, 0) },
      { id: 'mata', nama: 'Titik Mata E', mesh: [mata], tampil: (p) => p.jenis === 1, pose: (p, pos) => pos.set(0, 0, C) },
      { id: 'layar', nama: 'Bidang Gambar', info: (p) => (p.jenis ? `f = ${Math.round(p.f)} mm dari mata` : 'garis proyeksi sejajar sumbu pandang'), mesh: [layar], pose: (p, pos) => pos.set(p.f, 0, 0) },
      { id: 'bd', nama: 'Bayangan Muka Dekat', info: (p) => `h′ = ${koma(H * K(p, p.d), 1)} mm`, mesh: [bd], pose: (p, pos) => pos.set(p.f - 1.2, 0, 0) },
      { id: 'bj', nama: 'Bayangan Muka Jauh', info: (p) => `h′ = ${koma(H * K(p, DJ(p)), 1)} mm`, mesh: [bj], pose: (p, pos) => pos.set(p.f - 1.2, 0, 0) },
    ],
    susun(p) {
      ganti(dekat, 0, () => kotak(YD, W, H)); ganti(jauh, 0, () => kotak(YJ, W, H)); ganti(layar, 0, () => kotak(0, 124, 80));
      for (const [m, y, D] of [[bd, YD, p.d], [bj, YJ, DJ(p)]]) { const k = K(p, D); ganti(m, k, () => kotak(y * k, W * k, H * k)); }
    },
    arah: { iso: [-0.85, -1, 0.5], depan: [0, -1, 0.0001], kanan: [1, 0, 0.0001] }, batas: () => ({ min: [-4, -112, 0], max: [318, 56, 86] }), batasTetap: true,
    garis(p, G) {
      for (const [y, D, w] of [[YD, p.d, 'p'], [YJ, DJ(p), 'u']]) for (const [a, z] of sudut(y, W, H)) { const k = K(p, D), q = [p.f, a * k, C + (z - C) * k]; if (p.jenis) G.ruas([0, 0, C], q, w); G.putus(q, [D, a, z], w, 22); }
    },
    ukuran: (p) => [...(p.jenis ? [[[0, -62, 0], [p.f, -62, 0], [0, -14, 0], `f = ${Math.round(p.f)}`, { dy: 14 }]] : []), [[p.jenis ? 0 : p.f, -62, 0], [p.d, -62, 0], [0, -36, 0], p.jenis ? `D₁ = ${Math.round(p.d)}` : `Jarak ${Math.round(p.d - p.f)}`, { dy: 13 }], [[p.jenis ? 0 : p.f, -62, 0], [DJ(p), -62, 0], [0, -58, 0], p.jenis ? `D₂ = ${Math.round(DJ(p))}` : `Jarak ${Math.round(DJ(p) - p.f)}`, { dx: 60, dy: 16 }]],
    label: (p) => [...(p.jenis ? [{ t: 'Mata E', p: [0, 0, C], dy: -24 }] : []), { t: 'Muka Dekat', p: [p.d, YD, H], dy: -16 }, { t: 'Muka Jauh', k: 'u', p: [DJ(p), YJ, H], dy: -16 }, { t: 'Bidang Gambar', p: [p.f, 20, 80], dy: -14 }],
    nilai: (p) => [['h′ Muka Dekat', `${koma(H * K(p, p.d), 1)} mm`], ['h′ Muka Jauh', `${koma(H * K(p, DJ(p)), 1)} mm`]],
    atas: tombol('Jenis kamera', ['Ortografik (V, O)', 'Perspektif (V, P)']), ...lepas,
    ket: (p) => (p.jenis ? `Semua garis proyeksi bertemu di mata, jadi h′ = h·f/D: muka setinggi ${H} mm yang lebih jauh tampak lebih pendek. Geser selisih jarak dan bandingkan kedua bayangan di bidang gambar.` : `Garis proyeksi sejajar, jadi kedua bayangan tetap setinggi ${H} mm berapa pun jaraknya. Karena itu ukuran dapat dibandingkan pada kamera ortografik.`),
  });
}

/* Gambar 3 dan Tugas 1: balok bertakik di dalam kotak proyeksi. */
function pita(titik, w = 1.5) {                                   // garis pandangan sebagai pita tipis pada bidang z = 0
  const g = []; for (let i = 0; i < titik.length; i++) { const a = titik[i], b = titik[(i + 1) % titik.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); const s = ekstrusi(persegi(-w / 2, -w / 2, L + w, w), 0.5); s.translate(0, 0, -0.25); s.rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])); s.translate(a[0], a[1], 0); g.push(s); }
  return gabung(g);
}
const PROYEKSI = ['Sudut Pertama', 'Sudut Ketiga'];
function proyeksi(host, opsi, simbol) {
  const A = 120, B = 60, H = 80, GP = 26, M = 9;
  const profil = (p) => [[0, 0], [A, 0], [A, H - p.hn], [A / 2, H - p.hn], [A / 2, H], [0, H]];
  const badan = mesh(null, baja()), sketsa = mesh(null, kuning()), bidang = ['depan', 'atas', 'kanan'].map(() => [mesh(null, kacaBening(0.13), false), mesh(null, kuning(), false)]);
  const naik = (p) => (simbol ? 0 : p.metode ? M + 3 : GP + 3 + Math.sin(p.buka * RAD) * (B + GP + M)), q2 = new T.Quaternion();
  /* Bidang dibuat pada kedudukan terlipat: sudut ketiga di depan, atas, dan kanan benda; sudut pertama di belakang, bawah, dan kiri benda. */
  function lembar(i, p) {
    const k = p.metode, u0 = k ? -M : -GP, xa = k ? A + GP : A + M, z1 = k ? H + GP : H + M, y0 = k ? -GP : -M, y1 = k ? B + M : B + GP;
    const isi = i === 0 ? [[u0, u0, xa - u0, z1 - u0], [profil(p)]] : i === 1 ? [[u0, y0, xa - u0, y1 - y0], [[[0, 0], [A, 0], [A, B], [0, B]], [[A / 2, 0], [A / 2, B]]]] : [[y0, u0, y1 - y0, z1 - u0], [[[0, 0], [B, 0], [B, H], [0, H]], [[0, H - p.hn], [B, H - p.hn]]]];
    const letak = (g) => {
      if (i === 0) { g.rotateX(Math.PI / 2); g.translate(0, k ? -GP : B + GP, 0); } else if (i === 1) g.translate(0, 0, k ? H + GP : -GP); else { g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); g.translate(k ? A + GP : -GP, 0, 0); }
      return g;
    };
    const kc = ekstrusi(persegi(...isi[0]), 0.4); kc.translate(0, 0, -0.2);
    return [letak(kc), letak(gabung(isi[1].map((t) => pita(t))))];
  }
  /* Engsel: bidang Atas berputar mengelilingi garis lipat searah X, bidang Kanan mengelilingi garis lipat searah Z. */
  const engsel = (i) => (p, pos, q) => {
    const k = p.metode, h = i === 1 ? [0, k ? -GP : B + GP, k ? H + GP : -GP] : [k ? A + GP : -GP, k ? -GP : B + GP, 0];
    if (i) q.copy(q2.setFromAxisAngle(i === 1 ? X1 : Z1, (i === 1 ? 1 : -1) * p.buka * RAD)); if (i) pos.set(...h).sub(new T.Vector3(...h).applyQuaternion(q)); pos.z += naik(p);
  };
  const rata = (p) => p.buka > 89.5, lepas = simbol ? {} : pilihDaftar('metode'), nama = ['Bidang Depan', 'Bidang Atas', 'Bidang Kanan'];
  return peraga(host, opsi, {
    aria: 'Peraga 3D kotak proyeksi balok bertakik: tiga bidang gambar yang dibuka rata', p: { metode: 1, buka: 0, hn: 24 }, lantai: 0,
    geseran: [{ n: 'buka', label: 'Buka Bidang', min: 0, max: 90, langkah: 1, teks: der }, { n: 'hn', label: 'Tinggi Takik hₙ', min: 5, max: 50, langkah: 1, teks: mm }],
    benda: [
      { id: 'badan', nama: 'Balok Bertakik', info: `${A} × ${B} × ${H} mm`, mesh: [badan], pose: (p, pos) => pos.set(0, 0, naik(p)), tampil: (p) => simbol || !rata(p) },
      { id: 'sketsa', nama: 'Muka Depan (Bidang XZ)', mesh: [sketsa], tampil: () => simbol },
      ...bidang.map((m, i) => ({ id: `bidang${i}`, nama: nama[i], info: (p) => ['profil a × H bertakik', `rusuk takik di x = ${A / 2}`, `rusuk takik di z = ${Math.round(H - p.hn)}`][i], mesh: m, tampil: () => !simbol, pose: engsel(i), dof: i ? ['buka'] : [] })),
    ],
    skala: { buka: 0.012 },
    susun(p) {
      ganti(badan, p.hn, () => padXZ(profil(p), B)); if (simbol) { ganti(sketsa, p.hn, () => lembarXZ(profil(p), 0.5)); return; }
      bidang.forEach((m, i) => { const k = [p.metode, p.hn, i]; if (m[0].userData.k === String(k)) return; m[0].userData.k = String(k); const [a, b] = lembar(i, p); ganti(m[0], k, () => a); ganti(m[1], k, () => b); });
    },
    arah: { iso: simbol ? [1, -1, 1] : [0.62, -1, 0.62] },
    batas: (p) => {
      if (simbol) return { min: [-20, -16, 0], max: [A + 22, B + 4, H + 16] };
      const s = Math.sin(p.buka * RAD), z = naik(p), l = B + GP + M;
      return p.metode ? { min: [-M, -GP - 4, 0], max: [A + GP + s * l, B + M, z + H + GP + s * l] } : { min: [-GP - s * l, -M, 0], max: [A + M, B + GP + 4, z + H + M] };
    },
    ukuran: (p) => (simbol ? [[[0, 0, 0], [A, 0, 0], [0, -13, 0], 'a', { dy: 12 }], [[0, 0, 0], [0, 0, H], [-12, 0, 0], 'H', { dx: -14 }], [[A, 0, 0], [A, B, 0], [12, 0, 0], 'b', { dx: 14, dy: 6 }], [[A, 0, H - p.hn], [A, 0, H], [10, 0, 0], 'hₙ', { dx: 16 }], [[A / 2, B, H], [A, B, H], [0, 0, 9], 'a/2', { dy: -12 }]] : []),
    label: (p) => {
      if (simbol) return []; const v = new T.Vector3(), q = new T.Quaternion(), k = p.metode;
      return [[A / 4, k ? -GP : B + GP, k ? 12 : H + 3], [A * 0.25, k ? B : 0, k ? H + GP : -GP], [k ? A + GP : -GP, k ? B * 0.5 : B * 0.5, k ? -4 : H + 3]].map((t, i) => { q.identity(); v.set(0, 0, 0); engsel(i)(p, v, q); return { t: ['Depan', 'Atas', 'Kanan'][i], k: 'u', p: new T.Vector3(...t).applyQuaternion(q).add(v).toArray() }; });
    },
    nilai: (p) => [['A = a·H − (a/2)·hₙ', mm2(A * H - A / 2 * p.hn)]],
    atas: simbol ? '' : tombol('Metode proyeksi', PROYEKSI), ...lepas,
    jalan: simbol ? undefined : { nama: 'Buka Bidang', detik(p, dt) { p.arah = p.arah || 1; p.buka += p.arah * dt * 35; if (p.buka >= 90) p.arah = -1; if (p.buka <= 0) p.arah = 1; } },
    ket: (p) => (simbol ? 'Muka depan kuning adalah bidang sketsa XZ yang luasnya dibaca. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : p.metode ? 'Sudut ketiga: bidang gambar berada di antara pengamat dan benda. Geser Buka Bidang sampai 90° lalu tekan Depan: Atas berada di atas Depan, Kanan di kanan Depan.'
        : 'Sudut pertama: benda berada di antara pengamat dan bidang gambar. Geser Buka Bidang sampai 90° lalu tekan Depan: Atas berada di bawah Depan, Kanan di kiri Depan.'),
  });
}

/* Persamaan (2) dan Tugas 5: baji dengan pandangan bantu. */
function baji(host, opsi, simbol) {
  const A = 90, B = 50, badan = mesh(null, baja()), miring = mesh(null, kuning({ mm: true })), arah = { iso: [1, -1, 1], bantu: [0, 0, 1] };
  const L = (p) => Math.hypot(A, p.h1 - p.h2), n = (p) => [(p.h1 - p.h2) / L(p), 0, A / L(p)];
  return peraga(host, opsi, {
    aria: 'Peraga 3D baji dengan muka miring dan arah pandangan bantu', p: { h1: 60, h2: simbol ? 27 : 30 }, lantai: 0, arah,
    geseran: [{ n: 'h1', label: 'Tinggi Kiri h₁', min: 45, max: 90, langkah: 1, teks: mm }, { n: 'h2', label: 'Tinggi Kanan h₂', min: 10, max: 45, langkah: 1, teks: mm }],
    benda: [{ id: 'badan', nama: 'Baji', info: (p) => `trapesium ${A} × ${Math.round(p.h1)}/${Math.round(p.h2)}, Pad ${B} mm`, mesh: [badan] }, { id: 'miring', nama: 'Muka Miring', info: (p) => `${B} × ${koma(L(p), 3)} mm`, mesh: [miring] }],
    susun(p) {
      arah.bantu = n(p); ganti(badan, [p.h1, p.h2], () => padXZ([[0, 0], [A, 0], [A, p.h2], [0, p.h1]], B));
      ganti(miring, [p.h1, p.h2], () => { const g = ekstrusi(persegi(0, 0, L(p), B), 0.4); g.rotateY(Math.atan2(p.h1 - p.h2, A)); g.translate(0, 0, p.h1); return g; });
    },
    batas: () => ({ min: [-18, -16, 0], max: [A + 22, B + 8, 104] }), batasTetap: true,
    garis(p, G) { const v = n(p), c = [A / 2, B / 2, (p.h1 + p.h2) / 2 + 0.4]; G.panah(c.map((x, i) => x + v[i] * 32), c.map((x, i) => x + v[i] * 1.5), [0, 1, 0], 'p', 6); },
    ukuran: (p) => { const v = n(p); return [[[0, 0, 0], [A, 0, 0], [0, -12, 0], simbol ? 'a' : `a = ${A}`, { dy: 12 }], [[A, 0, 0], [A, B, 0], [12, 0, 0], simbol ? 'b' : `b = ${B}`, { dx: 18, dy: 8 }], [[0, 0, 0], [0, 0, p.h1], [-12, 0, 0], simbol ? 'h₁' : `${Math.round(p.h1)}`, { dx: -14 }], [[A, B, 0], [A, B, p.h2], [12, 0, 0], simbol ? 'h₂' : `${Math.round(p.h2)}`, { dx: 14 }], [[0, B, p.h1], [A, B, p.h2], [v[0] * 9, 0, v[2] * 9], 'L', { dx: 16, dy: -4 }]]; },
    label: (p) => { const v = n(p); return [{ t: 'Arah Pandangan Bantu', p: [A / 2 + v[0] * 34, B / 2, (p.h1 + p.h2) / 2 + v[2] * 34], dx: -20, dy: -16 }]; },
    nilai: (p) => [['L = √(a² + (h₁ − h₂)²)', `${koma(L(p), 3)} mm`], ['Luas Sebenarnya b·L', mm2(B * L(p), 2)], ['Tampak dari Atas a·b', mm2(A * B)]],
    sela: simbol ? '' : '<button type="button" data-p="bantu">Pandangan Bantu</button>',
    ket: simbol ? 'Panah menunjukkan arah pandangan bantu yang tegak lurus muka miring kuning. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Tekan Atas: muka miring kuning tampak memendek menjadi selebar a. Tekan Pandangan Bantu: kamera tegak lurus muka miring sehingga panjang sebenarnya L terlihat.',
  });
}

/* Gambar 4 dan Tugas 2: diagonal ruang dan pemendekan isometrik. */
function diagonal(host, opsi, simbol) {
  const padat = mesh(null, baja()), kosong = mesh(null, kacaBening(0.26), false), tali = mesh(null, kuning()), K = Math.sqrt(2 / 3), D = (p) => Math.hypot(p.a, p.b, p.c), v = new T.Vector3();
  const kotak = (p) => [[0, 0], [p.a, 0], [p.a, p.b], [0, p.b]];
  return peraga(host, opsi, {
    aria: 'Peraga 3D diagonal ruang sebuah balok', p: { a: 100, b: 60, c: 40, padat: 0 }, lantai: -0.2, simbolDiam: true,
    geseran: [{ n: 'a', label: 'Panjang a', min: 40, max: 120, langkah: 1, teks: mm }, { n: 'b', label: 'Lebar b', min: 30, max: 80, langkah: 1, teks: mm }, { n: 'c', label: 'Tinggi c', min: 20, max: 80, langkah: 1, teks: mm }],
    benda: [
      { id: 'badan', nama: 'Balok', info: (p) => `${Math.round(p.a)} × ${Math.round(p.b)} × ${Math.round(p.c)} mm`, mesh: [padat], tampil: (p) => p.padat === 1 },
      { id: 'kosong', nama: 'Balok', info: (p) => `${Math.round(p.a)} × ${Math.round(p.b)} × ${Math.round(p.c)} mm, dibuat tembus pandang`, mesh: [kosong], tampil: (p) => !p.padat },
      { id: 'diagonal', nama: 'Diagonal Ruang', info: (p) => `d = ${koma(D(p), 3)} mm`, mesh: [tali], tampil: (p) => !p.padat, pose: (p, pos, q) => q.setFromUnitVectors(Z1, v.set(p.a, p.b, p.c).normalize()) },
    ],
    susun(p) { const k = [p.a, p.b, p.c]; ganti(padat, k, () => ekstrusi(persegi(0, 0, p.a, p.b), p.c, 0.5)); ganti(kosong, k, () => ekstrusi(persegi(0, 0, p.a, p.b), p.c)); ganti(tali, k, () => putaran([[0, 0], [0.9, 0], [0.9, D(p)], [0, D(p)]], false, 20)); },
    arah: { iso: simbol ? [0.55, -1, 0.55] : [1, -1, 1] }, batas: () => ({ min: [-14, -18, 0], max: [134, 84, 82] }), batasTetap: true,
    garis(p, G) { if (p.padat) return; const f = kotak(p), a = f.map((q) => [...q, 0]), b = f.map((q) => [...q, p.c]); jalur(G, a, 'p', true); jalur(G, b, 'p', true); a.forEach((q, i) => G.ruas(q, b[i], 'p')); },
    ukuran: (p) => [[[0, 0, 0], [p.a, 0, 0], [0, -12, 0], simbol ? 'a' : `a = ${Math.round(p.a)}`, { dy: 12 }], [[p.a, 0, 0], [p.a, p.b, 0], [12, 0, 0], simbol ? 'b' : `b = ${Math.round(p.b)}`, { dx: 18, dy: 8 }], [[0, 0, 0], [0, 0, p.c], [-10, 0, 0], simbol ? 'c' : `c = ${Math.round(p.c)}`, { dx: simbol ? -12 : -24 }]],
    label: (p) => [{ t: 'd', k: 'u', p: [p.a / 2, p.b / 2, p.c / 2], dy: -16 }, { t: '(0, 0, 0)', p: [0, 0, 0], dx: -26, dy: 14 }, { t: '(a, b, c)', p: [p.a, p.b, p.c], dx: 14, dy: -16 }],
    nilai: (p) => [['d = √(a² + b² + c²)', `${koma(D(p), 3)} mm`], ['Rusuk a Tampak k·a', `${koma(K * p.a, 1)} mm`]],
    ket: simbol ? 'Diagonal ruang d menghubungkan sudut (0, 0, 0) dengan sudut (a, b, c). Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Ubah satu ukuran dan lihat d ikut memanjang. Pada pandangan isometrik setiap rusuk tampak memendek dengan faktor k = √(2/3) ≈ 0,816, sedangkan nilai d dibaca dari model.',
  });
}

/* Denah persegi panjang x0…x1 × y0…y1 dikurangi lingkaran (cx, cy, r) yang boleh terpotong salah satu tepi y. */
function denah(x0, x1, y0, y1, cx, cy, r) {
  const kena = (y) => Math.abs(y - cy) < r - 1e-6, t = [], n = 40, di = (u) => [cx + r * Math.cos(u), cy + r * Math.sin(u)];
  t.push([x0, y0]); if (kena(y0)) { const s = Math.asin((y0 - cy) / r); for (let i = 0; i <= n; i++) t.push(di(Math.PI - s - (Math.PI - 2 * s) * i / n)); }
  t.push([x1, y0], [x1, y1]); if (kena(y1)) { const s = Math.asin((y1 - cy) / r); for (let i = 0; i <= n; i++) t.push(di(s - (Math.PI + 2 * s) * i / n)); }
  t.push([x0, y1]); return poligon(t, cy - r > y0 - 1e-6 && cy + r < y1 + 1e-6 ? [[cx, cy, r]] : []);
}
/** Garis potong A-A pada bidang y: bingkai bidang dan panah arah pandang +Y. */
function bingkaiAA(G, xa, xb, za, zb, y, z) {
  const s = [[xa, y, za], [xb, y, za], [xb, y, zb], [xa, y, zb]]; for (let i = 0; i < 4; i++) G.putus(s[i], s[(i + 1) % 4], 'm', 20);
  for (const x of [xa, xb]) G.panah([x, y - 18, z], [x, y - 1, z], [0, 0, 1], 'm', 5);
}

/* Gambar 5 dan Tugas 4: bidang potong A-A. */
function potong(host, opsi, simbol) {
  const A = 120, B = 70, R = 12, belakang = mesh(null, baja()), depan = mesh(null, kacaBening(0.2), false), muka = mesh(null, kuning({ mm: true }));
  const E = (p) => p.y - B / 2, W = (p) => (Math.abs(E(p)) < R ? 2 * Math.sqrt(R * R - E(p) ** 2) : 0);
  return peraga(host, opsi, {
    aria: 'Peraga 3D bidang potong yang digeser pada balok berlubang', p: { y: B / 2, h: 40 }, lantai: 0,
    geseran: [{ n: 'y', label: 'Letak Bidang y₀', min: 2, max: 68, langkah: 0.5, teks: (v) => `${koma(v, 1).replace(',0', '')} mm` }, { n: 'h', label: 'Tinggi h', min: 20, max: 60, langkah: 1, teks: mm }],
    benda: [
      { id: 'belakang', nama: 'Bagian yang Digambar', info: 'terlihat dari arah panah A', mesh: [belakang] },
      { id: 'depan', nama: 'Bagian yang Disembunyikan', info: 'model aslinya tetap utuh', mesh: [depan] },
      { id: 'muka', nama: 'Penampang A-A', info: (p) => mm2(p.h * (A - W(p)), 1), mesh: [muka], dof: ['y'], pose: (p, pos) => pos.set(0, p.y, 0) },
    ],
    susun(p) {
      ganti(belakang, [p.y, p.h], () => ekstrusi(denah(0, A, p.y, B, A / 2, B / 2, R), p.h)); ganti(depan, [p.y, p.h], () => ekstrusi(denah(0, A, 0, p.y, A / 2, B / 2, R), p.h));
      const w = W(p); ganti(muka, [w, p.h], () => gabung((w ? [[0, (A - w) / 2], [(A + w) / 2, (A - w) / 2]] : [[0, A]]).map(([x, l]) => lembarXZ([[x, 0], [x + l, 0], [x + l, p.h], [x, p.h]], 0.4))));
    },
    arah: { iso: [0.6, -1, 0.72] }, batas: () => ({ min: [-22, -18, 0], max: [A + 24, B + 6, 72] }), batasTetap: true,
    garis(p, G) { bingkaiAA(G, -10, A + 10, 0, p.h + 9, p.y, p.h + 9); const f = [[0, 0], [A, 0], [A, p.y], [0, p.y]]; for (const z of [0, p.h]) jalur(G, f.slice(0, 2).concat(f.slice(2)).map((q) => [...q, z]), 'a', true); for (const [x, y] of f.slice(0, 2)) G.ruas([x, y, 0], [x, y, p.h], 'a'); },
    ukuran: (p) => [[[0, 0, 0], [A, 0, 0], [0, -11, 0], simbol ? 'a' : `a = ${A}`, { dy: 12 }], [[A, 0, 0], [A, B, 0], [12, 0, 0], simbol ? 'b' : `b = ${B}`, { dx: 18, dy: 8 }], [[A, B, 0], [A, B, p.h], [10, 0, 0], simbol ? 'h' : `h = ${Math.round(p.h)}`, { dx: simbol ? 12 : 26 }], ...(!simbol && W(p) ? [[[(A - W(p)) / 2, p.y, p.h], [(A + W(p)) / 2, p.y, p.h], [0, 0, 15], `w = ${koma(W(p), 2).replace(',00', '')}`, { dy: -14 }]] : [])],
    label: (p) => [{ t: 'A', p: [-10, p.y - 18, p.h + 9], dx: -8, dy: -12 }, { t: 'A', p: [A + 10, p.y - 18, p.h + 9], dx: 8, dy: -12 }, ...(simbol ? [{ t: 'ød', k: 'u', p: [A / 2, B / 2, p.h], dy: -20 }] : [])],
    nilai: (p) => [['w = 2√(r² − e²)', W(p) ? `${koma(W(p), 2)} mm` : 'tidak mengenai lubang'], ['A = h·(a − w)', mm2(p.h * (A - W(p)), 1)]],
    jalan: simbol ? undefined : { nama: 'Geser Bidang', detik(p, dt) { p.arah = p.arah || 1; p.y += p.arah * dt * 16; if (p.y >= 68) p.arah = -1; if (p.y <= 2) p.arah = 1; } },
    ket: simbol ? 'Bidang A-A melewati pusat lubang pada y = b/2; muka kuning adalah penampang yang diarsir. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Tarik penampang kuning atau geser y₀. Tepat di pusat lubang (y₀ = 35) celahnya selebar d sehingga luas potongan terkecil; di luar lubang penampangnya utuh a × h.',
  });
}

/* Gambar 6 dan Tugas 3: kotak pembatas balok yang diputar. */
function kotak(host, opsi, simbol) {
  const C = 40, badan = mesh(null, baja()), s = (p) => Math.sin(p.th * RAD), c = (p) => Math.cos(p.th * RAD);
  const XL = (p) => p.a * c(p) + p.b * s(p), YL = (p) => p.a * s(p) + p.b * c(p);
  return peraga(host, opsi, {
    aria: 'Peraga 3D kotak pembatas balok yang diputar terhadap sumbu Z', p: { th: 30, a: 120, b: 80 }, lantai: -0.2, skala: { th: 1.2 },
    geseran: [{ n: 'th', label: 'Sudut θ', min: 0, max: 90, langkah: 1, teks: der }, { n: 'a', label: 'Alas a', min: 60, max: 130, langkah: 1, teks: mm }, { n: 'b', label: 'Alas b', min: 40, max: 90, langkah: 1, teks: mm }],
    benda: [{ id: 'badan', nama: 'Balok', info: (p) => `θ = ${Math.round(p.th)}° terhadap sumbu Z`, mesh: [badan], dof: ['th'], pose: (p, pos, q) => q.setFromAxisAngle(Z1, p.th * RAD) }],
    susun(p) { ganti(badan, [p.a, p.b], () => ekstrusi(persegi(0, 0, p.a, p.b), C, 0.5)); },
    arah: { iso: [-0.22, -1, 1.05] }, batas: () => ({ min: [-92, -24, 0], max: [152, 172, 60] }), batasTetap: true,
    garis(p, G) {
      const x0 = -p.b * s(p), x1 = x0 + XL(p), y1 = YL(p), f = [[x0, 0], [x1, 0], [x1, y1], [x0, y1]];
      for (const z of [0, C]) for (let i = 0; i < 4; i++) G.putus([...f[i], z], [...f[(i + 1) % 4], z], 'u', 24); for (const q of f) G.putus([...q, 0], [...q, C], 'u', 8);
      const g = [[0, 0], [p.a, 0], [p.a, p.b], [0, p.b]]; for (let i = 0; i < 4; i++) G.putus([...g[i], 0], [...g[(i + 1) % 4], 0], 'a', 18);
      if (p.th > 3) G.busur([0, 0, C + 0.5], [1, 0, 0], [0, 1, 0], 44, 0, p.th * RAD, 'm');
    },
    ukuran: (p) => { const x0 = -p.b * s(p), x1 = x0 + XL(p); return [[[x0, 0, 0], [x1, 0, 0], [0, -16, 0], simbol ? 'XLength' : `XLength = ${koma(XL(p), 1)}`, { dy: 13 }], [[x1, 0, 0], [x1, YL(p), 0], [15, 0, 0], simbol ? 'YLength' : `YLength = ${koma(YL(p), 1)}`, { dx: 34, dy: 8 }]]; },
    label: (p) => [...(p.th > 8 ? [{ t: 'θ', p: [54 * Math.cos(p.th * RAD / 2), 54 * Math.sin(p.th * RAD / 2), C], dy: 0 }] : []), { t: 'a', p: [p.a / 2 * c(p), p.a / 2 * s(p), C], dy: -16 }, { t: 'b', p: [-p.b / 2 * s(p), p.b / 2 * c(p), C], dx: 14, dy: -8 }],
    nilai: (p) => [['XLength', `${koma(XL(p), 3)} mm`], ['YLength', `${koma(YL(p), 3)} mm`], ['ZLength', `${C} mm`], ['√(a² + b²)', `${koma(Math.hypot(p.a, p.b), 3)} mm`]],
    jalan: simbol ? undefined : { nama: 'Putar Balok', detik(p, dt) { p.arah = p.arah || 1; p.th += p.arah * dt * 24; if (p.th >= 90) p.arah = -1; if (p.th <= 0) p.arah = 1; } },
    ket: simbol ? 'Kotak kuning putus-putus selalu sejajar sumbu global, sedangkan baloknya diputar θ terhadap sumbu Z. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Putar balok: kotak pembatas tetap sejajar sumbu global dan ikut membesar. XLength paling besar saat tan θ = b/a, yaitu ketika diagonal alas sejajar sumbu X.',
  });
}

/* Gambar 7: balok bertingkat praktik terbimbing, tanpa atau dengan potongan A-A. */
function tingkat(host, opsi) {
  const A = 120, B = 60, H = 80, ZR = 50, XS = 60, HX = 90, R = 10, belakang = mesh(null, baja()), depan = mesh(null, kacaBening(0.2), false), muka = mesh(null, kuning({ mm: true }));
  const W = (y) => (Math.abs(y - B / 2) < R ? 2 * Math.sqrt(R * R - (y - B / 2) ** 2) : 0), lepas = pilihDaftar('potong');
  const badan = (y0, y1) => { const r = ekstrusi(denah(XS, A, y0, y1, HX, B / 2, R), ZR); return gabung([ekstrusi(persegi(0, y0, XS, y1 - y0), H), buangTutup(r, 0, XS)]); };
  return peraga(host, opsi, {
    aria: 'Peraga 3D balok bertingkat berlubang dengan potongan A-A', p: { potong: 1, y: B / 2 }, lantai: 0,
    geseran: [{ n: 'y', label: 'Letak Bidang Potong', min: 2, max: 58, langkah: 1, teks: mm, tampil: (p) => p.potong === 1 }],
    benda: [
      { id: 'belakang', nama: 'Balok Bertingkat', info: `${A} × ${B} × ${H} mm, lubang ⌀${2 * R}`, mesh: [belakang] },
      { id: 'depan', nama: 'Bagian yang Disembunyikan', info: 'model aslinya tetap utuh', mesh: [depan], tampil: (p) => p.potong === 1 },
      { id: 'muka', nama: 'Penampang A-A', info: (p) => mm2(A * H - 60 * 30 - W(p.y) * ZR), mesh: [muka], tampil: (p) => p.potong === 1, dof: ['y'], pose: (p, pos) => pos.set(0, p.y, 0) },
    ],
    susun(p) {
      const y = p.potong ? p.y : 0; ganti(belakang, y, () => badan(y, B)); if (!p.potong) return; ganti(depan, y, () => badan(0, y));
      const w = W(y); ganti(muka, w, () => gabung(w ? [lembarXZ([[0, 0], [HX - w / 2, 0], [HX - w / 2, ZR], [XS, ZR], [XS, H], [0, H]]), lembarXZ([[HX + w / 2, 0], [A, 0], [A, ZR], [HX + w / 2, ZR]])] : [lembarXZ([[0, 0], [A, 0], [A, ZR], [XS, ZR], [XS, H], [0, H]])]));
    },
    arah: { iso: [1, -1, 1] }, batas: () => ({ min: [-20, -20, 0], max: [A + 20, B + 4, H + 30] }), batasTetap: true,
    garis(p, G) { if (p.potong) bingkaiAA(G, -9, A + 9, 0, H + 9, p.y, H + 9); },
    ukuran: () => [[[0, 0, 0], [A, 0, 0], [0, -12, 0], `${A}`, { dy: 12 }], [[A, 0, 0], [A, B, 0], [13, 0, 0], `${B}`, { dx: 14, dy: 6 }], [[0, 0, 0], [0, 0, H], [-12, 0, 0], `${H}`, { dx: -14 }], [[A, B, 0], [A, B, ZR], [11, 0, 0], `${ZR}`, { dx: 14 }]],
    label: (p) => [{ t: `⌀${2 * R} Tembus`, k: 'u', p: [HX, B / 2, ZR], dy: -22 }, ...(p.potong ? [{ t: 'A', p: [-9, p.y - 18, H + 9], dx: -8, dy: -10 }, { t: 'A', p: [A + 9, p.y - 18, H + 9], dx: 8, dy: -10 }] : [])],
    nilai: (p) => [['Luas Muka Depan', mm2(A * H - 60 * 30)], ...(p.potong ? [['Luas Potongan', mm2(A * H - 60 * 30 - W(p.y) * ZR)]] : [])],
    atas: tombol('Tampilan', ['Utuh', 'Potongan A-A']), ...lepas,
    ket: 'Tekan Depan, Atas, dan Kanan lalu bandingkan dengan ketiga pandangan pada lembar Anda. Pada bidang y = 30 celah lubang tampak penuh ⌀20; geser bidangnya dan lihat celah menyempit lalu hilang.',
  });
}

export const pasang = pilihan({ pandangan, kamera, proyeksi, baji, diagonal, potong, kotak, tingkat });
