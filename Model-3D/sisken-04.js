/**
 * Peraga 3D Sistem Kendali Cerdas Modul 4: dua meja servo dengan perintah posisi yang sama, tanpa dan dengan umpan balik encoder.
 * Persamaan (5): S = 1/(1 + GH). Acuan loop tertutup diskalakan sehingga posisi nominal keduanya tepat 200 mm.
 */
import { T, PUTAR, koma, silinder, bajaPutar, bajaHitam, karet, mesh, kuning, peraga, pilihan, logam,
  tepi, rapi, lengkung, gabung, pipa, geser, keX, balok, tabung, baut, cat, nirkarat, motor, pegas } from './sistem-alat.js';

const R0 = 200, PITCH = 10, YA = -52, YB = 52, Z = 26;

function servo(host, opsi) {
  const S = (p) => 1 / (1 + p.L), buka = (p) => R0 * (1 + p.d / 100), tutup = (p) => { const g = 1 + p.d / 100; return R0 * g * (1 + p.L) / (1 + p.L * g); };
  const ulir = () => gabung([keX(silinder(4.2, 0, 372)), keX(pegas(4.2, 1.6, 34, 340, 14, 6))]);
  const sumbu = (y, enc) => {
    const g = [balok(-8, y - 38, 0, 392, 76, 8, 3), ...[-27, 27].map((d) => balok(6, y + d - 5, 8, 360, 10, 7, 0, 1)), balok(-4, y - 16, 8, 12, 32, 32, 2), balok(368, y - 16, 8, 12, 32, 32, 2)];
    const b = [...[0, 372].flatMap((x) => [-32, 32].map((d) => baut(x === 0 ? 0 : 376, y + d, 8, 4))), ...Array.from({ length: 6 }, (_, i) => [-27, 27].map((d) => geser(silinder(2, 0, 0.6), 30 + i * 62, y + d, 15))).flat()];
    return { rangka: mesh(gabung(g), logam(0x8b8f94, { mm: true })), baut: mesh(gabung(b), bajaHitam()), motor: mesh(geser(motor(62, 19), -72, y, Z), cat(0x2d3034)), kopling: mesh(gabung([geser(keX(silinder(8, 0, 10)), -9, 0, 0)]), nirkarat()), ulir: mesh(ulir(), bajaPutar()) , skala: enc ? mesh(gabung([balok(6, y + 36, 8, 360, 3, 16, 0, 0.3), ...Array.from({ length: 73 }, (_, i) => balok(8 + i * 5 - 0.25, y + 35.2, i % 4 ? 18 : 14, 0.5, 0.9, i % 4 ? 5 : 9, 0, 0))]), nirkarat({ color: 0xd0d2d5 })) : null };
  };
  const meja = (enc) => gabung([balok(-34, -34, 17, 28, 68, 9 - 8, 0, 0), balok(-34, -33, 32, 68, 66, 9, 3), ...[-27, 27].flatMap((d) => [-26, 10].map((x) => balok(x, d - 9, 15.6, 16, 18, 16.6, 1))), balok(-12, -12, 17, 24, 24, 15.4, 1), ...[-26, 26].flatMap((x) => [-25, 25].map((y) => baut(x, y, 41, 5)))].slice(1));
  const A = sumbu(YA, false), B = sumbu(YB, true), kepala = mesh(gabung([balok(-9, 39.6, 14, 18, 9, 26, 1), balok(-9, 32, 34, 18, 9, 6, 1)]), cat(0x1f5f8f)), beban = (k) => mesh(gabung([geser(silinder(17, 0, 22, 1), 0, 0, 41.2), geser(silinder(5, 0, 8), 0, 0, 63)]), bajaHitam());
  const kabel = mesh(pipa(lengkung([[-10, YB + 46, 36], [-30, YB + 50, 26], [-60, YB + 46, 6], [-84, YB + 20, 4]]), 1.6, 10), karet());
  const X0 = 8, poros = (y, x) => ({ pose: (p, pos, q) => { pos.set(0, y, Z); q.setFromAxisAngle(new T.Vector3(1, 0, 0), x(p) / PITCH * PUTAR); } });
  return peraga(host, opsi, {
    aria: 'Peraga 3D dua meja servo berulir bola: satu tanpa umpan balik dan satu dengan encoder linear', p: { L: 9, d: 20 }, lantai: 0,
    geseran: [{ n: 'd', label: 'Gain Plant dG/G', min: -40, max: 40, langkah: 1, teks: (v) => `${v > 0 ? '+' : ''}${koma(v, 0)} %` }, { n: 'L', label: 'Gain Loop GH', min: 1, max: 30, langkah: 1, teks: (v) => String(Math.round(v)) }],
    benda: [
      { id: 'ra', nama: 'Meja Loop Terbuka', info: 'tidak ada sensor posisi', mesh: [A.rangka, A.baut, A.motor] }, { id: 'rb', nama: 'Meja Loop Tertutup', info: 'posisi dibaca encoder lalu dikoreksi', mesh: [B.rangka, B.baut, B.motor] },
      { id: 'ua', nama: 'Ulir Bola', info: `satu putaran = ${PITCH} mm`, mesh: [A.ulir, A.kopling], ...poros(YA, buka) }, { id: 'ub', nama: 'Ulir Bola', info: `satu putaran = ${PITCH} mm`, mesh: [B.ulir, B.kopling], ...poros(YB, tutup) },
      { id: 'enc', nama: 'Skala Encoder', info: 'umpan balik H', mesh: [B.skala] },
      { id: 'ma', nama: 'Meja Tanpa Umpan Balik', info: (p) => `y = ${rapi(buka(p))} mm`, mesh: [mesh(meja(), nirkarat()), beban()], pose: (p, pos) => pos.set(X0 + buka(p), YA, 0) },
      { id: 'mb', nama: 'Meja dengan Umpan Balik', info: (p) => `y = ${rapi(tutup(p))} mm`, mesh: [mesh(meja(), kuning()), beban(), kepala], pose: (p, pos) => pos.set(X0 + tutup(p), YB, 0) },
    ],
    arah: { iso: [0.3, -1, 0.72] }, batas: () => ({ min: [-80, -94, 0], max: [388, 100, 90 + tepi(host, 190)] }), batasTetap: true,
    garis(p, G) { G.putus([X0 + R0, YA - 44, 42], [X0 + R0, YB + 42, 42], 'p', 22); },
    ukuran: (p) => [[[X0 + R0, YA - 40, 9], [X0 + buka(p), YA - 40, 9], [0, -14, 0], Math.abs(p.d) < 1 ? '' : `${rapi(Math.abs(buka(p) - R0))} mm`, { w: 'm', dy: 16 }]].filter(() => Math.abs(p.d) >= 1),
    label: (p) => [{ t: 'Perintah 200 mm', p: [X0 + R0, YB + 42, 42], dy: -22, dx: p.d < 0 ? 66 : -66 }, { t: `y = ${rapi(tutup(p))} mm`, k: 'u', p: [X0 + tutup(p), YB, 70], dy: -26, dx: p.d < 0 ? -66 : 66 }, { t: `y = ${rapi(buka(p))} mm`, p: [X0 + buka(p), YA, 70], dy: -10, dx: p.d < 0 ? -62 : 62 }, { t: 'Loop Terbuka', p: [-60, YA, 0], dy: 28 }, { t: 'Loop Tertutup', k: 'u', p: [-60, YB, 60], dy: -12 }],
    nilai: (p) => [['S = 1/(1 + GH)', koma(S(p), 3)], ['Galat Loop Terbuka', `${koma(Math.abs(p.d), 0)} %`, p.d ? 'awas' : ''], ['Galat Loop Tertutup', `${koma(Math.abs(tutup(p) / R0 - 1) * 100, 2)} %`]],
    jalan: { nama: 'Ubah Beban', detik(p, dt) { p.w = (p.w || 0) + dt; p.d = 40 * Math.sin(p.w * 0.9); } },
    ket: 'Kedua meja mendapat perintah posisi yang sama. Ketika gain plant bergeser (misalnya karena beban atau suhu), meja tanpa sensor ikut bergeser sebesar itu, sedangkan meja ber-encoder hanya bergeser kira-kira S kalinya. Pada GH = 9, S = 0,1. Persamaan (5) berlaku tepat untuk pergeseran kecil; di sini galatnya dihitung lengkap.',
  });
}

export const pasang = pilihan({ servo });
