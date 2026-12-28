/**
 * Render cetak untuk gambar modul Word: adegan Three.js (komponen Model-3D/) → PNG transparan + letak titik jangkar.
 *   node scripts/model-3d/cetak/cetak.mjs <folder-kerja> [nama-adegan atau awalan* ...]
 * Hasil: <folder-kerja>/<nama>.png dan <nama>.json {w, h, titik: {nama: [x, y] piksel}}. Label ditambahkan susun_word.py.
 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { buka } from '../peramban.mjs';
const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), [kerja, ...pilih] = process.argv.slice(2);
if (!kerja) throw new Error('beri folder kerja di luar repo');
fs.mkdirSync(kerja, { recursive: true });
const TIPE = { '.js': 'text/javascript', '.webp': 'image/webp' }, PORT = Number(process.env.PORT || 8931);
/* pasangPeraga diganti penangkap spek, supaya benda dari peraga halaman web dapat dirender tanpa antarmukanya. */
const TANGKAP = 'export function pasangPeraga(host, opsi, spek) { if (globalThis.__cetak) { globalThis.__spek = spek; return new Proxy({ p: { ...spek.p } }, { get: (o, k) => (k in o ? o[k] : () => null) }); }';
const s = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/kosong.html') { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!doctype html><meta charset=utf8><body>'); return; }
  const f = path.join(AKAR, u); if (!f.startsWith(AKAR + path.sep)) { r.writeHead(403); r.end(); return; }
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404); r.end(); return; }
    if (u === '/Model-3D/mesin.js') { const t = d.toString('utf8'), k = 'export function pasangPeraga(host, opsi, spek) {'; if (!t.includes(k)) throw new Error('mesin.js berubah: pasangPeraga tidak ditemukan'); d = t.replace(k, TANGKAP); }
    r.writeHead(200, { 'content-type': TIPE[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d);
  });
});
await new Promise((ok) => s.listen(PORT, '127.0.0.1', ok));
const b = await buka({ port: PORT + 700 }); let gagal = 0;
try {
  await b.k('Page.navigate', { url: `http://127.0.0.1:${PORT}/kosong.html` }); await new Promise((ok) => setTimeout(ok, 500));
  const nama = await b.e(`(async()=>{globalThis.__cetak=true;globalThis.A=await import('/scripts/model-3d/cetak/adegan.js');globalThis.C=await import('/scripts/model-3d/cetak/perender.js');return Object.keys(A.ADEGAN)})()`);
  const mau = nama.filter((n) => !pilih.length || pilih.some((x) => (x.endsWith('*') ? n.startsWith(x.slice(0, -1)) : n === x)));
  for (const n of mau) {
    try {
      const h = await b.e(`(async()=>C.cetak(await A.ADEGAN[${JSON.stringify(n)}]()))()`);
      fs.writeFileSync(path.join(kerja, n + '.png'), Buffer.from(h.png.split(',')[1], 'base64')); delete h.png; fs.writeFileSync(path.join(kerja, n + '.json'), JSON.stringify(h)); console.log('ok', n, h.w, h.h);
    } catch (e) { gagal++; console.log('GAGAL', n, String(e.message).split('\n').slice(0, 3).join(' | ')); }
  }
  console.log(`${mau.length - gagal}/${mau.length} adegan`);
} finally { b.tutup(); s.close(); }
process.exit(gagal ? 1 : 0);
