/**
 * Peraga 3D Pemodelan CAD Modul 14: kaleng bervolume tetap, pelat dan lengan kantilever, dua material sama kaku, serta
 * tabung pengganti poros pejal. Ukuran mengikuti Gambar 2–7 dan Persamaan (2)–(7) (mm, N, MPa).
 * opsi.simbol = gambar acuan tugas (hanya huruf).
 */
import {
  T, PUTAR, ABU, koma, ribuan, logam, bajaHitam, ekstrusi, persegi, poligon, kuning, baja, bajaPutar, mesh, ganti, gabung, revolusi, peraga, pilihan,
} from './benda.js';

const tepi = (host, x) => (host.clientWidth < 520 ? x : 0);                          // ruang label tambahan di layar ponsel
const mm = (v) => `${Math.round(v)} mm`, kg = (v, d = 2) => `${koma(v, d)} kg`, newton = (v) => `${ribuan(Math.round(v))} N`;
const E = { baja: 210000, al: 70000 }, RHO = { baja: 7.85e-6, al: 2.7e-6 }, EMISI = { baja: 2, al: 12 };
const alum = (o) => logam(0xb9bbbf, { mm: true, roughness: 0.46, ...o });
const tombol = (nama, data, isi) => `<div class="baris"><span class="grup" role="group" aria-label="${nama}" data-${data}>${isi.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`;
const kelompok = (data, n) => ({
  perbarui(p, $) { for (const b of $(`[data-${data}]`)?.children || []) b.setAttribute('aria-pressed', String(Number(b.dataset.i) === p[n])); },
  siap(api) { api.$(`[data-${data}]`)?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur({ [n]: Number(t.dataset.i) }); }); },
});

/* Gambar 4 dan Tugas 1: kaleng tertutup bervolume tetap. */
const badanKaleng = (r, h) => {                                 // bibir lipatan 0,8 mm dan tutup sedikit cekung hanya hiasan
  const b = Math.min(3, h * 0.08), q = Math.min(1.6, h * 0.05);
  return revolusi([[0, q], [r - 3, q], [r - 2.2, 0], [r + 0.8, 0], [r + 0.8, b], [r, b + 0.6], [r, h - b - 0.6], [r + 0.8, h - b], [r + 0.8, h], [r - 2.2, h], [r - 3, h - q], [0, h - q]], PUTAR, 112);
};
function kaleng(host, opsi, simbol) {
  const V0 = 500000, rO = Math.cbrt(V0 / (2 * Math.PI)), hO = 2 * rO, luas = (r) => 2 * Math.PI * r * r + 2 * V0 / r, aO = luas(rO), tinggi = (p) => V0 / (Math.PI * p.r ** 2);
  const kini = mesh(null, simbol ? bajaPutar() : kuning({ roughness: 0.42 })), acuan = mesh(simbol ? null : badanKaleng(rO, hO), bajaPutar()), X = (p) => (simbol ? 0 : p.r + 24);
  return peraga(host, opsi, {
    aria: 'Peraga 3D kaleng tertutup bervolume tetap dengan jari-jari yang dapat diubah', p: { r: simbol ? rO : 30 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'r', label: 'Jari-Jari r', min: 28, max: 70, langkah: 1, teks: mm }],
    benda: [{ id: 'kini', nama: 'Kaleng yang Diubah', info: (p) => `r = ${koma(p.r, 1)} mm, h = ${koma(tinggi(p), 1)} mm`, mesh: [kini], pose: (p, pos) => pos.set(X(p), 0, 0) },
      { id: 'acuan', nama: 'Kaleng Optimum', info: `r* = ${koma(rO, 2)} mm, h* = ${koma(hO, 2)} mm`, mesh: [acuan], tampil: () => !simbol, pose: (p, pos) => pos.set(-rO - 10, 0, 0) }],
    susun(p) { ganti(kini, p.r, () => badanKaleng(p.r, tinggi(p))); },
    arah: { iso: [0.25, -1, 0.42] }, batas: (p) => (simbol ? { min: [-52, -48, 0], max: [68, 48, hO + 8] } : { min: [-2 * rO - 30, -60, 0], max: [Math.max(110, X(p) + p.r + 70), 60, Math.max(130, tinggi(p) + tepi(host, 96) + 14)] }), batasTetap: true,
    ukuran: (p) => { const x = X(p), h = tinggi(p), r = p.r; return [[[x, 0, h], [x + r, 0, h], [0, 0, 5], simbol ? 'r' : `r = ${koma(r, 1).replace(',0', '')}`, { dy: -14 }], [[x + r, 0, 0], [x + r, 0, h], [12, 0, 0], simbol ? 'h' : `h = ${koma(h, 1)}`, { dx: simbol ? 14 : 34 }]]; },
    label: () => (simbol ? [] : [{ t: 'Optimum', p: [-rO - 10, 0, hO], dy: -20 }]),
    nilai: (p) => { const A = luas(p.r); return [['Volume V₀ (Tetap)', `${ribuan(V0)} mm³`], ['Luas A(r)', `${ribuan(A)} mm²`], ['Luas Minimum A*', `${ribuan(aO)} mm²`], ['Selisih', `+${koma(100 * (A / aO - 1), 1)} %`], ['h / 2r', koma(tinggi(p) / (2 * p.r), 2)]]; },
    jalan: simbol ? undefined : { nama: 'Sapu r', detik(p, dt) { p.r += dt * 9; if (p.r >= 70) p.r = 28; } },
    ket: simbol ? 'Volume kaleng ditetapkan; jari-jari r dan tinggi h saling bergantung. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Kedua kaleng berisi sama banyak. Geser r: luas pelat yang dibutuhkan kaleng kuning selalu lebih besar, kecuali saat tingginya sama dengan diameternya. Di sekitar optimum selisihnya hampir nol.',
  });
}

/* ── Balok kantilever yang dapat melendut ── */
/** Penampang [[y, z], …] disapu sepanjang x = 0…L; sisi bawah turun sejauh w(u) = d·u²(3 − u)/2. */
function lentur(penampang, L, d, n = 36) {
  const pos = [], nor = [], uv = [], m = penampang.length, w = (u) => d * u * u * (3 - u) / 2, sl = (u) => d / L * (6 * u - 3 * u * u) / 2;
  let kel = 0;
  for (let i = 0; i < m; i++) {
    const [y0, z0] = penampang[i], [y1, z1] = penampang[(i + 1) % m], p = Math.hypot(y1 - y0, z1 - z0), ny = (z1 - z0) / p, nz = -(y1 - y0) / p;
    const v = (u, y, z, t) => { pos.push(u * L, y, z - w(u)); const s = nz * sl(u), q = Math.hypot(s, 1); nor.push(s / q, ny / q, nz / q); uv.push(u * L, t); };
    for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n; v(a, y0, z0, kel); v(b, y1, z1, kel + p); v(b, y0, z0, kel); v(a, y0, z0, kel); v(a, y1, z1, kel + p); v(b, y1, z1, kel + p); }
    kel += p;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const c = ekstrusi(poligon(penampang), 0.3); c.rotateX(Math.PI / 2); c.rotateZ(Math.PI / 2); c.translate(L - 0.3 + 0.01, 0, -d); return gabung([g, c]);
}
const kotakYZ = (b, z0, h) => [[-b / 2, z0], [b / 2, z0], [b / 2, z0 + h], [-b / 2, z0 + h]];
const profilI = (z0) => [[-50, 0], [50, 0], [50, 16], [4, 16], [4, 42], [50, 42], [50, 58], [-50, 58], [-50, 42], [-4, 42], [-4, 16], [-50, 16]].map(([y, z]) => [y, z + z0]);
/** Tiang penjepit di x < 0, berdiri di lantai. */
const tiang = (y0, y1, H) => { const g = ekstrusi(persegi(-46, y0, 46, y1 - y0), H, 1.2); return gabung([g, (() => { const k = ekstrusi(persegi(-78, y0 - 24, 78, y1 - y0 + 48), 10, 1); return k; })()]); };
const lend = (F, L, e, b, h) => 4 * F * L ** 3 / (e * b * h ** 3), tinggiPerlu = (F, L, e, b, d) => Math.cbrt(4 * F * L ** 3 / (e * b * d));
const panahF = (G, x, y, z, k = 70) => G.panah([x, y, z + k], [x, y, z + 2], [1, 0, 0], 'u', 12);

/* Gambar 3 dan Tugas 4: pelat kantilever dengan dua kendala. */
function pelat(host, opsi, simbol) {
  const B = 60, L = 500, Z = simbol ? 60 : 110, KALI = 20, badan = mesh(null, baja()), jepit = mesh(tiang(-55, 55, Z + (simbol ? 90 : 110)), bajaHitam());
  const sig = (p) => 6 * p.F * L / (B * p.t ** 2), del = (p) => lend(p.F, L, E.baja, B, p.t), d = (p) => KALI * p.k * del(p), tS = (p) => Math.sqrt(6 * p.F * L / (B * 100)), tD = (p) => tinggiPerlu(p.F, L, E.baja, B, 1);
  return peraga(host, opsi, {
    aria: 'Peraga 3D pelat kantilever baja dengan tebal yang dapat diubah', p: { t: simbol ? 44 : 50, F: 3000, k: simbol ? 0 : 1 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 't', label: 'Tebal t', min: 30, max: 70, langkah: 1, teks: mm }, { n: 'F', label: 'Beban F', min: 1000, max: 4000, langkah: 250, teks: newton }, { n: 'k', min: 0, max: 1, langkah: 1, tampil: () => false }],
    benda: [{ id: 'jepit', nama: 'Tiang Penjepit', info: 'ujung pelat tidak dapat bergeser atau berputar', mesh: [jepit] }, { id: 'badan', nama: 'Pelat Baja', info: (p) => `${B} × ${Math.round(p.t)} × ${L} mm`, mesh: [badan] }],
    susun(p) { ganti(badan, [p.t, p.F, p.k], () => lentur(kotakYZ(B, Z, p.t), L, d(p))); },
    arah: { iso: [0.55, -1, 0.42] }, batas: () => ({ min: [-80, -90, 0], max: [L + (simbol ? 60 : 90) + tepi(host, 90), 60, Z + (simbol ? 130 : 190)] }), batasTetap: true,
    garis(p, G) { const x = L - 6, z = Z + p.t - d(p); panahF(G, x, 0, z); if (!simbol) { G.putus([0, -B / 2, Z], [L, -B / 2, Z], 'p', 26); G.putus([0, -B / 2, Z + p.t], [L, -B / 2, Z + p.t], 'p', 26); } },
    ukuran: (p) => [[[0, -B / 2, Z], [L, -B / 2, Z], [0, -46, simbol ? 0 : -20], simbol ? 'L' : `L = ${L}`, { dy: 14 }], [[L, B / 2, Z - d(p)], [L, B / 2, Z + p.t - d(p)], [16, 0, 0], simbol ? 't<sub>req</sub>' : `t = ${Math.round(p.t)}`, { dx: simbol ? 22 : 30 }], [[L, -B / 2, Z - d(p)], [L, B / 2, Z - d(p)], [simbol ? 12 : 10, 0, -14], simbol ? 'b' : `b = ${B}`, { dx: 16, dy: 12 }]],
    label: (p) => [{ t: simbol ? 'F' : `F = ${newton(p.F)}`, k: 'u', p: [L - 6, 0, Z + p.t - d(p) + 70], dy: -14 }],
    nilai: (p) => { const s = sig(p), q = del(p); return [['σ (Batas 100 MPa)', `${koma(s, 1)} MPa ${s <= 100.0001 ? '✓' : '✗'}`], ['δ (Batas 1 mm)', `${koma(q, 2)} mm ${q <= 1.0001 ? '✓' : '✗'}`], ['t<sub>σ</sub> · t<sub>δ</sub>', `${koma(tS(p), 2)} · ${koma(tD(p), 2)} mm`], ['Massa', kg(RHO.baja * B * L * p.t)]]; },
    ket: simbol ? 'Pelat dijepit di satu ujung dan memikul F di ujung bebas. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Kecilkan t perlahan: batas defleksi terlampaui lebih dulu, sedangkan tegangan masih aman. Karena itu defleksi menjadi kendala aktif, dan t minimum adalah yang terbesar dari kedua batas. Lendutan digambar 20 × lebih besar.',
  });
}

/* Gambar 6 dan Tugas 5: lengan baja dan aluminium dengan kekakuan sama. */
function dua(host, opsi, simbol) {
  const B = 100, L = 700, Z = simbol ? 50 : 90, JARAK = 210, D = 1.5, KALI = 10, st = mesh(null, baja()), al = mesh(null, alum()), jepit = mesh(tiang(-JARAK - 75, 75, Z + 150), bajaHitam());
  const h = (p, m) => tinggiPerlu(p.F, L, E[m], B, D), massa = (p, m) => RHO[m] * B * L * h(p, m), d = (p) => KALI * D * p.k;
  const satu = (m, y) => ({ st: m === 'baja', y });
  return peraga(host, opsi, {
    aria: 'Peraga 3D lengan baja dan lengan aluminium dengan kekakuan lentur sama', p: { F: 4000, k: simbol ? 0 : 1 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'F', label: 'Beban Ujung F', min: 1000, max: 6000, langkah: 250, teks: newton }, { n: 'k', min: 0, max: 1, langkah: 1, tampil: () => false }],
    benda: [{ id: 'jepit', nama: 'Tiang Rak', info: 'menjepit kedua lengan', mesh: [jepit] },
      { id: 'baja', nama: 'Lengan Baja', info: (p) => `h = ${koma(h(p, 'baja'), 2)} mm, ${kg(massa(p, 'baja'))}`, mesh: [st] },
      { id: 'al', nama: 'Lengan Aluminium', info: (p) => `h = ${koma(h(p, 'al'), 2)} mm, ${kg(massa(p, 'al'))}`, mesh: [al], pose: (p, pos) => pos.set(0, -JARAK, 0) }],
    susun(p) { ganti(st, [p.F, p.k], () => lentur(kotakYZ(B, Z, h(p, 'baja')), L, d(p))); ganti(al, [p.F, p.k], () => lentur(kotakYZ(B, Z, h(p, 'al')), L, d(p))); },
    arah: { iso: [0.75, -1, 0.62] }, batas: () => ({ min: [-80, -JARAK - 100, 0], max: [L + (simbol ? 70 : 130) + tepi(host, 90), 60, Z + (simbol ? 170 : 300)] }), batasTetap: true,
    garis(p, G) { for (const { st: s, y } of [satu('baja', 0), satu('al', -JARAK)]) panahF(G, L - 8, y, Z + h(p, s ? 'baja' : 'al') - d(p), 60); },
    ukuran: (p) => [...[['baja', 0], ['al', -JARAK]].map(([m, y]) => [[L, y + B / 2, Z - d(p)], [L, y + B / 2, Z + h(p, m) - d(p)], [16, 0, 0], simbol ? `h<sub>${m === 'baja' ? 'St' : 'Al'}</sub>` : `h = ${koma(h(p, m), 2)}`, { dx: simbol ? 20 : 38 }]), [[0, -JARAK - B / 2, Z], [L, -JARAK - B / 2, Z], [0, -40, -10], simbol ? 'L' : `L = ${L}`, { dy: 14 }]],
    label: (p) => [{ t: 'Baja', p: [L * 0.55, 0, Z + h(p, 'baja')], dy: -12 }, { t: 'Aluminium', p: [L * 0.55, -JARAK, Z + h(p, 'al')], dy: -12 }, ...[[0, 'baja'], [-JARAK, 'al']].map(([y, m]) => ({ t: 'F', k: 'u', p: [L - 8, y, Z + h(p, m) - d(p) + 60], dy: -13 }))],
    nilai: (p) => { const a = massa(p, 'baja'), b = massa(p, 'al'); return [['Material', 'Baja · Al'], ['Massa (kg)', `${koma(a, 2)} · ${koma(b, 2)}`], ['Jejak (kg CO₂)', `${koma(EMISI.baja * a, 2)} · ${koma(EMISI.al * b, 2)}`], ['Massa Al / Baja', `${koma(b / a, 2)} ×`], ['Jejak Al / Baja', `${koma(EMISI.al * b / (EMISI.baja * a), 2)} ×`]]; },
    ket: simbol ? 'Kedua lengan sama panjang, sama lebar, dan sama kaku, sehingga tingginya berbeda. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Kedua lengan selalu melendut 1,5 mm (digambar 10 ×) karena tingginya dihitung ulang dari Persamaan (2). Ubah F: rasio massa dan rasio jejak tidak pernah berubah.',
  });
}

/* Persamaan 5 dan Tugas 3: poros pejal dan tabung bermomen inersia sama. */
function poros(host, opsi, simbol) {
  const L = 100, pj = mesh(null, bajaPutar()), tb = mesh(null, simbol ? bajaPutar() : kuning({ roughness: 0.42 })), dO = (p) => p.ds / (1 - p.k ** 4) ** 0.25, J = 40;
  const X = (p) => p.ds / 2 + J + dO(p) / 2;
  return peraga(host, opsi, {
    aria: 'Peraga 3D poros pejal dan tabung pengganti dengan momen inersia sama', p: { ds: 50, k: 0.75 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'k', label: 'Rasio k = dᵢ/dₒ', min: 0, max: 0.9, langkah: 0.05, teks: (v) => koma(v, 2) }, { n: 'ds', label: 'Diameter Pejal ⌀dₛ', min: 30, max: 60, langkah: 1, teks: mm }],
    benda: [{ id: 'pejal', nama: 'Poros Pejal', info: (p) => `⌀${Math.round(p.ds)} mm`, mesh: [pj] }, { id: 'tabung', nama: 'Tabung Pengganti', info: (p) => `⌀${koma(dO(p), 2)}/⌀${koma(p.k * dO(p), 2)} mm`, mesh: [tb], pose: (p, pos) => pos.set(X(p), 0, 0) }],
    susun(p) {
      const b = 0.6, r = p.ds / 2, R = dO(p) / 2, q = p.k * R;
      ganti(pj, p.ds, () => revolusi([[0, 0], [r - b, 0], [r, b], [r, L - b], [r - b, L], [0, L]], PUTAR, 96));
      ganti(tb, [p.ds, p.k], () => revolusi(q > 0.5 ? [[q, 0], [R - b, 0], [R, b], [R, L - b], [R - b, L], [q, L]] : [[0, 0], [R - b, 0], [R, b], [R, L - b], [R - b, L], [0, L]], PUTAR, 96));
    },
    arah: { iso: [0.2, -1, 0.75] }, batas: () => ({ min: [-34, -50, 0], max: [148, 50, L + (simbol ? 26 : 78 + tepi(host, 47))] }), batasTetap: true,
    ukuran: (p) => { const x = X(p), R = dO(p) / 2; return [[[-p.ds / 2, 0, L], [p.ds / 2, 0, L], [0, 0, 14], simbol ? '⌀d<sub>s</sub>' : `⌀${Math.round(p.ds)}`, { dy: -14 }], [[x - R, 0, L], [x + R, 0, L], [0, 0, 14], simbol ? '⌀d<sub>o</sub>' : `⌀${koma(dO(p), 2)}`, { dy: -14 }]]; },
    label: (p) => (p.k * dO(p) > 9 ? [{ t: simbol ? '⌀d<sub>i</sub>' : `⌀${koma(p.k * dO(p), 2)}`, k: 'u', p: [X(p), 0, L], dy: 4 }] : []),
    nilai: (p) => { const r = dO(p) ** 2 * (1 - p.k ** 2) / p.ds ** 2; return [['I (Sama)', `${ribuan(Math.PI * p.ds ** 4 / 64)} mm⁴`], ['dₒ', `${koma(dO(p), 3)} mm`], ['dᵢ', `${koma(p.k * dO(p), 3)} mm`], ['V Tabung / V Pejal', `${koma(100 * r, 1)} %`], ['Hemat Bahan', `${koma(100 * (1 - r), 1)} %`]]; },
    ket: simbol ? 'Kedua benda memiliki momen inersia sama. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : 'Perbesar k: diameter luar hanya sedikit membesar, tetapi bahan yang dipakai turun tajam. Momen inersia kedua benda tetap sama.',
  });
}

/* Gambar 7 dan Tugas 2: lengan braket kantilever, pejal atau desain B berprofil I. */
function lengan(host, opsi, simbol) {
  const B = 100, L = 700, F = 4000, Z = simbol ? 60 : 130, KALI = 10, m = opsi.bahan === 'al' ? 'al' : 'baja', badan = mesh(null, m === 'al' ? alum() : baja()), jepit = mesh(tiang(-75, 75, Z + (simbol ? 130 : 150)), bajaHitam()), kel = kelompok('desain', 'desain');
  const tinggi = (p) => (p.desain ? 58 : p.h), del = (p) => (p.desain ? 4 * F * L ** 3 / (E.baja * (B * 58 ** 3 - 92 * 26 ** 3)) : lend(F, L, E.baja, B, p.h)), V = (p) => (p.desain ? L * (B * 58 - 2 * 46 * 26) : B * L * p.h), d = (p) => KALI * p.k * del(p);
  return peraga(host, opsi, {
    aria: 'Peraga 3D lengan braket kantilever pejal dan berprofil I', p: { h: opsi.h ?? 56, desain: opsi.desain ?? 0, k: simbol ? 0 : 1 }, lantai: 0, simbolDiam: true,
    geseran: [{ n: 'h', label: 'Tinggi h', min: 30, max: 90, langkah: 1, teks: mm, tampil: (p) => !p.desain }, { n: 'desain', min: 0, max: 1, langkah: 1, tampil: () => false }, { n: 'k', min: 0, max: 1, langkah: 1, tampil: () => false }],
    benda: [{ id: 'jepit', nama: 'Tiang Rak', info: 'jepit di bidang Sketch YZ', mesh: [jepit] }, { id: 'badan', nama: 'Lengan', info: (p) => (p.desain ? 'desain B, flens 16 dan badan 8 mm' : `${B} × ${Math.round(p.h)} × ${L} mm`), mesh: [badan] }],
    susun(p) { ganti(badan, [p.h, p.desain, p.k], () => lentur(p.desain ? profilI(Z) : kotakYZ(B, Z, p.h), L, d(p))); },
    arah: { iso: [0.62, -1, 0.45] }, batas: () => ({ min: [-80, -120, 0], max: [L + (simbol ? 80 : 120) + tepi(host, 130), 80, Z + (simbol ? 160 : 250)] }), batasTetap: true,
    garis(p, G) {
      panahF(G, L - 8, 0, Z + tinggi(p) - d(p)); if (simbol) return;
      const q = [[-B / 2, Z], [B / 2, Z], [B / 2, Z + 90], [-B / 2, Z + 90]];                         // ruang pasang h ≤ 90
      q.forEach(([y, z], i) => { const [y1, z1] = q[(i + 1) % 4]; G.putus([L, y, z], [L, y1, z1], 'p', 9); if (i !== 1) G.putus([0, y, z], [L, y, z], 'a', 40); });
    },
    ukuran: (p) => [[[0, -B / 2, Z], [L, -B / 2, Z], [0, -60, simbol ? 0 : -30], simbol ? 'L' : `L = ${L}`, { dy: 14 }], [[L, B / 2, Z - d(p)], [L, B / 2, Z + tinggi(p) - d(p)], [20, 0, 0], simbol ? 'h<sub>req</sub>' : `h = ${Math.round(tinggi(p))}`, { dx: simbol ? 24 : 32 }], [[L, -B / 2, Z - d(p)], [L, B / 2, Z - d(p)], [14, 0, -16], simbol ? 'b' : `b = ${B}`, { dx: 18, dy: 12 }]],
    label: (p) => [{ t: simbol ? 'F' : `F = ${newton(F)}`, k: 'u', p: [L - 8, 0, Z + tinggi(p) - d(p) + 70], dy: -14 }, ...(simbol ? [] : [{ t: 'Ruang Pasang h ≤ 90', p: [L * 0.35, -B / 2, Z + 90], dy: -14 }])],
    nilai: (p) => { const M = RHO.baja * V(p), q = del(p); return [['δ (Batas 1,5 mm)', `${koma(q, 2)} mm ${q <= 1.5 ? '✓' : '✗'}`], ['Volume', `${ribuan(V(p))} mm³`], ['Massa', kg(M)], ['Jejak', `${koma(2 * M, 2)} kg CO₂`]]; },
    atas: simbol ? '' : tombol('Desain lengan', 'desain', ['A · Pelat Pejal', 'Desain B · Profil I']), ...(simbol ? {} : kel),
    ket: simbol ? 'Lengan dijepit di satu ujung dan memikul F di ujung bebas. Huruf pada gambar sama dengan simbol di teks tugas; nilainya mengikuti soal Anda.'
      : (p) => (p.desain ? 'Profil I memindahkan bahan ke flens, jauh dari sumbu netral. Lendutannya masih di bawah 1,5 mm dengan massa sekitar 61 % pelat pejal. Lendutan digambar 10 × lebih besar.' : 'Turunkan h sampai lendutan tepat melewati 1,5 mm: h bulat terkecil yang memenuhi kendala adalah 56 mm, sama dengan sapuan pada langkah 4. Lendutan digambar 10 × lebih besar.'),
  });
}

export const pasang = pilihan({ kaleng, pelat, dua, poros, lengan });
