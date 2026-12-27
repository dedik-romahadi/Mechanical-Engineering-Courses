/** Gambar cadangan Model-3D/<id>.webp dari tampilan awal tiap peraga: node scripts/model-3d/gambar-diam.mjs [id atau awalan-id* ...] */
import { server, buka, tidur } from './peramban.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const D = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../Model-3D');
const DI = path.join(D, '../scripts/model-3d/daftar'), DAFTAR = [];
for (const f of fs.readdirSync(DI).sort()) for (const m of (await import(pathToFileURL(path.join(DI, f)).href)).default.model || []) DAFTAR.push([m.id || m.nama, m.nama, m.opsi || {}]);
const PORT = Number(process.env.PORT || 8795), pilih = process.argv.slice(2), cocok = (id) => pilih.some((x) => (x.endsWith('*') ? id.startsWith(x.slice(0, -1)) : id === x));
const s = await server(PORT), b = await buka({ port: PORT + 770 });
await b.k('Emulation.setDeviceMetricsOverride', { width: 1000, height: 900, deviceScaleFactor: 1, mobile: false });
await b.k('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/kosong.html' }); await tidur(500);
for (const [id, nama, opsi] of DAFTAR) {
  if (pilih.length && !cocok(id)) continue;
  await b.e(`(async()=>{const h=document.createElement('div');document.body.replaceChildren(h);const M=await import('/Model-3D/${nama}.js');window.a=M.pasang(h,${JSON.stringify(opsi)});window.h=h;})()`); await tidur(1200);
  const r = await b.e(`(()=>{const r=h.shadowRoot.querySelector('.pentas').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()`);
  await b.e(`[...h.shadowRoot.querySelector('.pentas').children].forEach(x=>{if(x.querySelector&&x.querySelector('button')||x.tagName==='BUTTON')x.style.visibility='hidden'})`); await tidur(300);
  const f = await b.k('Page.captureScreenshot', { format: 'webp', quality: 84, clip: { ...r, scale: 1 } });
  fs.writeFileSync(path.join(D, id + '.webp'), Buffer.from(f.data, 'base64')); console.log(id, r.width, r.height, f.data.length * 0.75 | 0);
}
console.log(b.log.slice(0, 5)); b.tutup(); s.close(); process.exit(0);
