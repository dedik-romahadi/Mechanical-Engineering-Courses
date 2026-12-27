/**
 * Peraga 3D: rakitan dudukan pin dengan balloon dan tabel BOM, bisa diurai (Pemodelan CAD, Modul 11, Gambar 5).
 * Pelat 120 × 70 × 15, dua pin ⌀10 × 50, boss ⌀30 × 40 di muka atas pelat; titik asal = sudut pelat.
 */
import { T, logam, kuning, ABU, koma, ribuan, ekstrusi, persegi, silinder, pasangPeraga } from './mesin.js';

const RHO = 0.00785;                                    // g/mm³ (baja)
const BOM = [
  { id: 'pelat', nama: 'Pelat dasar 120 × 70 × 15', jumlah: 1, bahan: 'S235', v: 120 * 70 * 15 },
  { id: 'pin', nama: 'Pin ⌀10 × 50', jumlah: 2, bahan: 'C45', v: Math.PI * 25 * 50 },
  { id: 'boss', nama: 'Boss ⌀30 × 40', jumlah: 1, bahan: 'S235', v: Math.PI * 225 * 40 },
];
const NAIK = { pin1: 74, pin2: 74, boss: 38 };

export function pasang(host, opsi = {}) {
  const T_ = 15, benda = [
    { id: 'pelat', nama: '1 · Pelat Dasar', info: '120 × 70 × 15 mm, S235, grounded', mesh: [new T.Mesh(ekstrusi(persegi(0, 0, 120, 70), T_, 1), logam(ABU.sedang, { mm: true }))] },
    ...[[1, 30], [2, 90]].map(([i, x]) => ({ id: `pin${i}`, nama: '2 · Pin', info: '⌀10 × 50 mm, C45, 2 buah, Fixed', mesh: [new T.Mesh(silinder(5, 0, 50, 0.8), logam(ABU.terang, { roughness: 0.2 }))], dof: ['urai'], pose: (p, pos) => pos.set(x, 35, T_ + NAIK[`pin${i}`] * p.urai / 100) })),
    { id: 'boss', nama: '3 · Boss', info: '⌀30 × 40 mm, S235, Fixed', mesh: [new T.Mesh(silinder(15, 0, 40, 1), kuning())], dof: ['urai'], pose: (p, pos) => pos.set(60, 35, T_ + NAIK.boss * p.urai / 100) },
  ];
  // [nomor, titik yang ditunjuk, letak balloon]
  const balon = (p) => { const u = p.urai / 100; return [[1, [120, 8, 9], [152, -14, 20]], [2, [90, 35, T_ + 46 + NAIK.pin2 * u], [128, 62, T_ + 72 + NAIK.pin2 * u]], [3, [48, 26, T_ + 36 + NAIK.boss * u], [2, -8, T_ + 62 + NAIK.boss * u]]]; };
  const total = BOM.reduce((a, b) => a + b.v * RHO * b.jumlah, 0);
  return pasangPeraga(host, opsi, {
    aria: 'Peraga 3D rakitan pelat, dua pin, dan boss dengan balloon 1 sampai 3 dan tabel BOM',
    p: { urai: 0 },
    geseran: [{ n: 'urai', label: 'Urai Rakitan', min: 0, max: 100, langkah: 1, teks: (v) => `${Math.round(v)}%` }],
    skala: { urai: 0.7 }, benda,
    batas: (p) => ({ min: [-14, -18, 0], max: [154, 76, 92 + 74 * p.urai / 100] }),
    garis(p, G) {
      const u = p.urai / 100;
      for (const [, a, b] of balon(p)) G.ruas(a, b, 'p');
      if (u > 0.03) for (const [x, n] of [[30, 74], [90, 74], [60, 38]]) G.putus([x, 35, T_], [x, 35, T_ + n * u], 'a', Math.max(3, Math.round(n * u / 5)));
    },
    label: (p) => balon(p).map(([n, , b]) => ({ t: String(n), k: 'balon', p: b })),
    ket: 'Klik baris tabel untuk melihat komponennya, atau klik komponen untuk melihat barisnya. Tarik pin atau boss ke atas untuk mengurai rakitan; nomor balloon selalu sama dengan nomor baris BOM.',
    bawah: `<div class="gulir"><table><thead><tr><th>No</th><th>Nama Komponen</th><th class="k">Jumlah</th><th>Bahan</th><th class="k">Massa (g)</th></tr></thead><tbody>${BOM.map((b, i) => `<tr data-b="${b.id}"><td>${i + 1}</td><td>${b.nama}</td><td class="k">${b.jumlah}</td><td>${b.bahan}</td><td class="k">${koma(b.v * RHO * b.jumlah, 1)}</td></tr>`).join('')}</tbody><tfoot><tr><td></td><td>Total (ρ = 7,85 g/cm³)</td><td class="k">4</td><td></td><td class="k">${ribuan(total, 1)}</td></tr></tfoot></table></div>`,
    dipilih(id, $$) { for (const t of $$('tbody tr')) t.classList.toggle('nyala', !!id && id.startsWith(t.dataset.b)); },
    siap(api) {
      let pilih = null;
      api.$('tbody').addEventListener('click', (e) => { const t = e.target.closest('tr'); if (!t) return; const id = t.dataset.b === 'pin' ? 'pin1' : t.dataset.b; pilih = pilih === id ? null : id; api.pilih(pilih); api.benda.pin2.bahan[0].emissiveIntensity = pilih === 'pin1' ? 0.16 : 0; });
    },
  });
}
