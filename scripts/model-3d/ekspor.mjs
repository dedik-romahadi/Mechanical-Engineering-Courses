/**
 * Langkah 1 dari 3 gambar foto modul: geometri Model-3D/*.js → <folder kerja>/<modul>/adegan/*.json + job.json.
 *   node scripts/model-3d/ekspor.mjs <folder kerja> <modul> [foto ...]            mis. cad-05
 *   blender -b --factory-startup -t 6 -P scripts/model-3d/render_gambar.py -- <folder kerja>/<modul> 0.75 [foto ...]
 *   python scripts/model-3d/pasang_foto.py <folder kerja>/<modul>
 * Folder kerja di luar repo. Daftar foto per modul: scripts/model-3d/foto/<modul>.mjs, export default { keluaran, foto: { nama:
 *   { model, opsi, aksi (JS; a = api peraga), ambil (regex id benda), hanya (regex; bingkai tetap memuat semuanya), arah, px,
 *     lantai (0 tanpa, 1 meja kerja berbingkai, 2 lantai transparan, 3 meja kerja yang memudar di tepi; bawaan gambar baru), tepi (mm), rasio (lebar/tinggi, opsional) } } }.
 * Sesudah itu jalankan ulang generator gambar modul (scripts/cad-modul/foto.py memakai ukuran.json).
 */
import { server, buka, tidur } from './peramban.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const [K0, modul, ...pilih] = process.argv.slice(2); if (!modul) { console.error('pakai: node ekspor.mjs <folder kerja> <modul> [foto ...]'); process.exit(1); }
const K = path.join(K0, modul), { default: D } = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'foto', modul + '.mjs')).href);
fs.mkdirSync(path.join(K, 'adegan'), { recursive: true });
fs.writeFileSync(path.join(K, 'job.json'), JSON.stringify({ keluaran: D.keluaran, foto: D.foto }, null, 1));
const PORT = Number(process.env.PORT || 8790), s = await server(PORT), b = await buka({ port: PORT + 770 });
await b.k('Page.navigate', { url: `http://127.0.0.1:${PORT}/kosong.html` }); await tidur(500);
for (const [n, f] of Object.entries(D.foto)) {
  if (pilih.length && !pilih.includes(n)) continue;
  const r = await b.e(`(async()=>{const h=document.createElement('div');h.style.cssText='position:fixed;inset:0;width:900px';document.body.replaceChildren(h);const M=await import('/Model-3D/${f.model}.js');const a=M.pasang(h,${JSON.stringify(f.opsi || {})});${f.aksi || ''};a.minta&&a.minta();a.ukurGambar();
 const re=new RegExp(${JSON.stringify(f.ambil || '.')}),out=[];const B=Array.isArray(a.bagian)?a.bagian:Object.values(a.benda);const {T}=await import('/Model-3D/mesin.js');
 for(const x of B){if(!x.g.visible||!re.test(x.id))continue;x.g.updateMatrixWorld(true);x.g.traverse(k=>{if(!k.isMesh||!k.visible)return;let g=k.geometry;if(g.index)g=g.toNonIndexed();const p=g.attributes.position,q=g.attributes.normal,w=g.attributes.color,P=[],N=[],C=[],v=new T.Vector3(),mt=k.matrixWorld,qq=new T.Quaternion(),ss=new T.Vector3(),tt=new T.Vector3();mt.decompose(tt,qq,ss);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mt);P.push(+v.x.toFixed(4),+v.y.toFixed(4),+v.z.toFixed(4));v.fromBufferAttribute(q,i);v.set(v.x/ss.x,v.y/ss.y,v.z/ss.z).normalize().applyQuaternion(qq);N.push(+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3));if(w)C.push(+w.getX(i).toFixed(3),+w.getY(i).toFixed(3),+w.getZ(i).toFixed(3))}
 const c=k.material;out.push({id:x.id,P,N,...(w?{C}:{}),c:c.color.getHex(),m:c.metalness,r:c.roughness,cat:!!c.clearcoat,halus:!!c.bumpMap,kardus:!!c.map,buram:c.transparent?c.opacity:1})})}return JSON.stringify(out)})()`);
  fs.writeFileSync(path.join(K, `adegan/${n}.json`), r); console.log(n, JSON.parse(r).length, (r.length / 1e6).toFixed(1) + 'MB');
}
console.log(b.log.slice(0, 5)); b.tutup(); s.close(); process.exit(0);
