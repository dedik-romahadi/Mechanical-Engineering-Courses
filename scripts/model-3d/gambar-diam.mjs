/** Gambar cadangan Model-3D/<id>.webp dari tampilan awal tiap peraga: node scripts/model-3d/gambar-diam.mjs [id ...] */
import { server, buka, tidur } from './peramban.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const D = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../Model-3D');
const DAFTAR = [['joint-rakitan', '{}'], ['engkol-peluncur', '{}'], ['kelonggaran', '{}'], ['balon-bom', '{}'], ['pusat-massa', '{}'], ['sabuk-puli', '{}'], ['engkol-peluncur-urai', "{awal:'urai'}"], ['pendorong-kotak', '{}']];
const pilih = process.argv.slice(2), s = await server(8795), b = await buka({ port: 9565 });
await b.k('Emulation.setDeviceMetricsOverride', { width: 1000, height: 900, deviceScaleFactor: 1, mobile: false });
await b.k('Page.navigate', { url: 'http://127.0.0.1:8795/kosong.html' }); await tidur(500);
for (const [id, opsi] of DAFTAR) {
  if (pilih.length && !pilih.includes(id)) continue;
  await b.e(`(async()=>{const h=document.createElement('div');document.body.replaceChildren(h);const M=await import('/Model-3D/${id.replace('-urai', '')}.js');window.a=M.pasang(h,${opsi});window.h=h;})()`); await tidur(2500);
  const r = await b.e(`(()=>{const r=h.shadowRoot.querySelector('.pentas').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()`);
  await b.e(`[...h.shadowRoot.querySelector('.pentas').children].forEach(x=>{if(x.querySelector&&x.querySelector('button')||x.tagName==='BUTTON')x.style.visibility='hidden'})`); await tidur(300);
  const f = await b.k('Page.captureScreenshot', { format: 'webp', quality: 84, clip: { ...r, scale: 1 } });
  fs.writeFileSync(path.join(D, id + '.webp'), Buffer.from(f.data, 'base64')); console.log(id, r.width, r.height, f.data.length * 0.75 | 0);
}
console.log(b.log.slice(0, 5)); b.tutup(); s.close(); process.exit(0);
