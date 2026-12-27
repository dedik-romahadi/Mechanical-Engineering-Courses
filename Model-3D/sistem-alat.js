/**
 * Alat bersama peraga 3D Sistem Kendali Cerdas (sisken-NN.js) dan Matematika Teknik (matek-NN.js), di atas benda.js:
 * bentuk (pegas ulir, peredam, pipa, motor, balok sudut bulat), baris tombol, dan grafik kecil di bawah adegan
 * yang memakai rumus yang sama dengan gerak bendanya.
 */
import { T, PUTAR, koma, ekstrusi, kotakBulat, putaran, silinder, logam, bajaPutar, bajaHitam } from './benda.js';

export * from './benda.js';

/** Angka berkoma tanpa nol di belakang (40 bukan 40,0). */
export const rapi = (v, d = 1) => koma(v, d).replace(/,?0+$/, (t) => (koma(v, d).includes(',') ? '' : t));
/** Ruang label tambahan di layar ponsel. */
export const tepi = (host, x) => (host.clientWidth < 520 ? x : 0);
/** Di layar ponsel baris nilai nomor `buang` disembunyikan supaya panelnya tidak menutupi benda. */
export const ringkas = (host, baris, buang) => (host.clientWidth < 520 ? baris.filter((_, i) => !buang.includes(i)) : baris);
export const tombol = (nama, data, isi) => `<div class="baris"><span class="grup" role="group" aria-label="${nama}" data-${data}>${isi.map((t, i) => `<button type="button" data-i="${i}">${t}</button>`).join('')}</span></div>`;
/** Baris tombol: tombol ke-i memasang keadaan daftar[i]; cocok(p, i) menandai yang sedang berlaku. */
export const kelompok = (data, daftar, cocok) => ({
  perbarui(p, $) { for (const b of $(`[data-${data}]`)?.children || []) b.setAttribute('aria-pressed', String(cocok(p, Number(b.dataset.i)))); },
  siap(api) { api.$(`[data-${data}]`)?.addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) api.atur(daftar[Number(t.dataset.i)]); }); },
});
/** Menyatukan beberapa pasangan { siap, perbarui } menjadi satu. */
export const rangkai = (...d) => ({ siap(a) { for (const k of d) k.siap?.(a); }, perbarui(p, $) { for (const k of d) k.perbarui?.(p, $); } });

/* ── Bentuk ── */
const kurang = (a, b) => a.map((v, i) => v - b[i]), silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const satuan = (a) => { const p = Math.hypot(...a) || 1; return a.map((v) => v / p); }, titik = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Menyatukan geometri (posisi, normal, uv) tanpa menyebar larik ke tumpukan panggilan. */
export function gabung(daftar) {
  const d = daftar.map((g) => (g.index ? g.toNonIndexed() : g)), n = d.reduce((a, g) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let i = 0; for (const { attributes: a } of d) { pos.set(a.position.array, i * 3); nor.set(a.normal.array, i * 3); if (a.uv) uv.set(a.uv.array, i * 2); i += a.position.count; }
  const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); h.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); h.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return h;
}
/** Batang bulat (atau bersegi bila `rata`) berjari-jari r sepanjang titik-titik. */
export function pipa(ttk, r, sisi = 14, rata = false) {
  const n = ttk.length, m = ((n - 1) * 6 + 6) * sisi, pos = new Float32Array(m * 3), nor = new Float32Array(m * 3); let u = null, i = 0;
  const cincin = ttk.map((c, k) => {
    const t = satuan(kurang(ttk[Math.min(k + 1, n - 1)], ttk[Math.max(k - 1, 0)]));
    if (!u) u = satuan(silang(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const s = titik(u, t); u = satuan(u.map((v, j) => v - s * t[j])); const w = silang(t, u);
    return { c, t, d: Array.from({ length: sisi }, (_, j) => { const a = (j + 0.5) / sisi * PUTAR, x = Math.cos(a), y = Math.sin(a); return [u[0] * x + w[0] * y, u[1] * x + w[1] * y, u[2] * x + w[2] * y]; }) };
  });
  const taruh = (q, d, nn) => { pos[i] = q.c[0] + r * d[0]; pos[i + 1] = q.c[1] + r * d[1]; pos[i + 2] = q.c[2] + r * d[2]; nor[i] = nn[0]; nor[i + 1] = nn[1]; nor[i + 2] = nn[2]; i += 3; };
  for (let k = 0; k + 1 < n; k++) for (let j = 0; j < sisi; j++) {
    const a = cincin[k], b = cincin[k + 1], l = (j + 1) % sisi, f = rata ? satuan(a.d[j].map((v, q) => v + a.d[l][q])) : null;
    for (const [q, e] of [[a, j], [a, l], [b, l], [a, j], [b, l], [b, j]]) taruh(q, q.d[e], f || q.d[e]);
  }
  const O = [0, 0, 0]; for (const [q, s] of [[cincin[0], -1], [cincin[n - 1], 1]]) for (let j = 0; j < sisi; j++) { const l = (j + 1) % sisi, f = q.t.map((x) => x * s); taruh(q, O, f); taruh(q, q.d[s > 0 ? j : l], f); taruh(q, q.d[s > 0 ? l : j], f); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
}
/** Kurva halus (Catmull–Rom) melalui titik-titik; untuk kabel dan selang. */
export function lengkung(ttk, n = 8) {
  const h = [], q = (i) => ttk[Math.min(ttk.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < ttk.length; i++) for (let k = 0; k < n; k++) { const t = k / n; h.push([0, 1, 2].map((j) => { const [a, b, c, d] = [q(i - 1)[j], q(i)[j], q(i + 1)[j], q(i + 2)[j]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); })); }
  h.push(ttk[ttk.length - 1]); return h;
}
/** Pegas ulir sepanjang Z dari z = 0 sampai z = L (ujung rapat): R jari-jari lilitan, d tebal kawat, n lilitan aktif. */
export function pegas(R, d, n, L, ruas = 18, sisi = 9) {
  const N = n + 2, m = Math.round(N * ruas), ttk = [], z0 = d / 2, tinggi = L - d;
  for (let i = 0; i <= m; i++) { const u = i / m * N, a = u * PUTAR, rapat = d * 1.04, z = u < 1 ? rapat * u : u > N - 1 ? tinggi - rapat * (N - u) : rapat + (tinggi - 2 * rapat) * (u - 1) / n; ttk.push([R * Math.cos(a), R * Math.sin(a), z0 + z]); }
  return pipa(ttk, d / 2, sisi);
}
export const geser = (g, x = 0, y = 0, z = 0) => { g.translate(x, y, z); return g; };
/** Benda bersumbu Z diputar menjadi bersumbu X atau Y (arah positif). */
export const keX = (g) => { g.rotateY(Math.PI / 2); return g; }, keY = (g) => { g.rotateX(-Math.PI / 2); return g; };
/** Balok a × b × c dari sudut (x, y, z), sudut tegak dibulatkan f dan tepi datar ditumpulkan t. */
export const balok = (x, y, z, a, b, c, f = 0, t = Math.min(0.6, c * 0.1)) => geser(ekstrusi(kotakBulat(x, y, a, b, f), c, t), 0, 0, z);
/** Tabung berongga sepanjang Z: jari-jari dalam a, luar b. */
export const tabung = (a, b, z0, h, ruas = 48) => putaran([[a, z0], [b, z0], [b, z0 + h], [a, z0 + h], [a, z0]], false, ruas);
/** Baut kepala segi enam menghadap +Z di (x, y, z). */
export const baut = (x, y, z, d) => geser(gabung([ekstrusi(kotakSegi(6, d * 0.9), d * 0.62, d * 0.08), silinder(d * 0.42, d * 0.62, d * 0.25)]), x, y, z);
function kotakSegi(n, r) { const s = new T.Shape(); for (let i = 0; i < n; i++) { const a = i / n * PUTAR; if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a)); else s.moveTo(r, 0); } s.closePath(); return s; }
/** Peredam: { badan (z 0 → H), batang (turun h dari pangkal atas) }. Jarak sambungan L harus di antara H dan H + h. */
export const peredam = (r, H, h = H * 0.82) => ({
  badan: gabung([silinder(r, 2, H - 2, 1), silinder(r * 1.12, H - 5, 5, 0.8), silinder(r * 0.45, 0, 3)]),
  batang: gabung([silinder(r * 0.3, -h, h), silinder(r * 0.45, -3, 3)]),
});
/** Motor listrik bersirip bersumbu X: dari x = 0 (tutup kipas) sampai x = p (flens), jari-jari r; berpusat di sumbu. */
export function motor(p, r) {
  const sirip = Array.from({ length: 28 }, (_, i) => { const g = balok(p * 0.2, -r * 0.022, r * 0.9, p * 0.64, r * 0.044, r * 0.14, 0, 0); g.rotateX(i / 28 * PUTAR); return g; });
  return gabung([keX(putaran([[0, 0], [r * 0.8, 0], [r * 0.95, p * 0.04], [r * 0.95, p * 0.18], [r * 0.92, p * 0.18], [r * 0.92, p * 0.86], [r * 1.04, p * 0.86], [r * 1.04, p * 0.95], [r * 0.6, p], [0, p]])), ...sirip,
    balok(p * 0.34, -r * 0.36, r * 0.98, p * 0.32, r * 0.72, r * 0.42, 2, 0.8)]);
}
/** Bahan yang warnanya mengikuti suhu: biru keabu-abuan (dingin) → jingga → merah menyala; u 0..1. */
const DINGIN = new T.Color(0x5f7488), HANGAT = new T.Color(0xd08a2c), PANAS = new T.Color(0xe0401c);
export const warnaSuhu = (c, u) => { const v = Math.min(1, Math.max(0, u)); return v < 0.5 ? c.copy(DINGIN).lerp(HANGAT, v * 2) : c.copy(HANGAT).lerp(PANAS, v * 2 - 1); };
export const cat = (warna, o) => new T.MeshPhysicalMaterial({ color: warna, metalness: 0, roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.3, ...o });
export const cairan = (warna = 0x3d8fc4, o) => new T.MeshPhysicalMaterial({ color: warna, metalness: 0, roughness: 0.12, transparent: true, opacity: 0.72, depthWrite: false, ...o });
export const bening = (o) => new T.MeshPhysicalMaterial({ color: 0xdfe8ec, metalness: 0, roughness: 0.08, transparent: true, opacity: 0.16, depthWrite: false, side: 2, ...o });
export const nirkarat = (o) => logam(0xb9bcc0, { roughness: 0.34, ...o });
export { bajaPutar, bajaHitam };

/* ── Grafik kecil di bawah adegan ── */
const W = { u: '#FFD60A', p: '#f5f5f5', a: '#a6a6ac', m: '#ff6a60' };
/**
 * Grafik terhadap waktu (atau peubah lain) di bawah adegan. lukis(p) → { x: [a, b], y: [a, b], sumbu, kurva: [{ f | titik, w, nama, putus, sampai }],
 * datar: [{ y, w, nama }], kini, titik: [[x, y, w]] }. Skala mendatar dan tegaknya diberi angka di kedua ujung.
 */
export function grafik(nama, lukis, tinggi = 132) {
  const html = `<div class="grafik" role="img" aria-label="${nama}"><div data-legenda style="display:flex;flex-wrap:wrap;gap:2px 16px;font-size:12.5px;font-weight:600"></div><svg data-svg style="display:block;width:100%;height:${tinggi}px;overflow:visible" height="${tinggi}"></svg></div>`;
  let kunci = '';
  return {
    html,
    perbarui(p, $) {
      const el = $('[data-svg]'); if (!el) return; const w = Math.max(240, el.clientWidth || 640), h = tinggi, d = lukis(p), L = 8, R = w - 8, A = 8, B = h - 20;
      const X = (v) => L + (v - d.x[0]) / (d.x[1] - d.x[0]) * (R - L), Y = (v) => B - (Math.min(d.y[1], Math.max(d.y[0], v)) - d.y[0]) / (d.y[1] - d.y[0]) * (B - A), n = 180;
      const garis = (k) => { const t = k.titik || Array.from({ length: n + 1 }, (_, i) => { const x = d.x[0] + (d.x[1] - d.x[0]) * i / n; return [x, k.f(x)]; }); return `<polyline fill="none" stroke="${W[k.w]}" stroke-width="${k.w === 'a' ? 1.6 : 2.2}"${k.putus ? ' stroke-dasharray="6 5"' : ''} stroke-linejoin="round" opacity="${k.pudar || 1}" points="${t.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ')}"/>`; };
      const isi = `<rect x="${L}" y="${A}" width="${R - L}" height="${B - A}" rx="6" fill="#101012" stroke="#2f2f34"/>${(d.datar || []).map((g) => `<line x1="${L}" x2="${R}" y1="${Y(g.y).toFixed(1)}" y2="${Y(g.y).toFixed(1)}" stroke="${W[g.w || 'a']}" stroke-dasharray="5 5" stroke-width="1.3"/>`).join('')}${d.kurva.map(garis).join('')}${d.kini === undefined ? '' : `<line x1="${X(d.kini).toFixed(1)}" x2="${X(d.kini).toFixed(1)}" y1="${A}" y2="${B}" stroke="#d6d6da" stroke-width="1" opacity=".55"/>`}${(d.titik || []).map(([x, y, c]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="5" fill="${W[c]}" stroke="#101012" stroke-width="1.5"/>`).join('')}<text x="${L}" y="${h - 5}" fill="#b9b9bf" font-size="12">${d.kiri ?? ''}</text><text x="${w / 2}" y="${h - 5}" fill="#b9b9bf" font-size="12" text-anchor="middle">${d.sumbu}</text><text x="${R}" y="${h - 5}" fill="#b9b9bf" font-size="12" text-anchor="end">${d.kanan ?? ''}</text>`;
      if (isi === kunci) return; kunci = isi; el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = isi;
      const l = [...d.kurva, ...(d.datar || [])].filter((k) => k.nama).map((k) => `<span style="color:${W[k.w || 'a']}">${k.putus || !(k.f || k.titik) ? '┄' : '━'} ${k.nama}</span>`).join(''), e = $('[data-legenda]'); if (e.dataset.t !== l) { e.dataset.t = l; e.innerHTML = l; }
    },
  };
}
/** Integrasi langkah tetap yang disimpan per kunci parameter: buat(p) → larik keadaan; hasil diambil ulang bila kuncinya sama. */
export function ingat(kunci, buat) { let k = '', isi = null; return (p) => { const b = kunci(p); if (b !== k) { k = b; isi = buat(p); } return isi; }; }
