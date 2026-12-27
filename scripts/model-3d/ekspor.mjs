/**
 * Langkah 1 dari 3 gambar foto modul: geometri Model-3D/*.js → <folder kerja>/adegan/*.json.
 *   node scripts/model-3d/ekspor.mjs <folder kerja>
 *   blender -b --factory-startup -t 6 -P scripts/model-3d/render_gambar.py -- <folder kerja> 0.75 [nama ...]
 *   python scripts/model-3d/pasang_foto.py <folder kerja>
 * Folder kerja di luar repo. Sesudah itu jalankan ulang generator gambar modul (scripts/cad-modul/foto.py memakai ukuran.json).
 */
import { server, buka, tidur } from './peramban.mjs'; import fs from 'node:fs'; import path from 'node:path';
const K = process.argv[2]; if (!K) { console.error('pakai: node ekspor.mjs <folder kerja>'); process.exit(1); }
const daftar=[ // [nama, modul, opsi, aksi, id yang diambil (regex)]
 ['langkah-pelat','balon-bom','{}','','^pelat$'],['langkah-urai','balon-bom','{}','a.p.urai=62',''],['bom','balon-bom','{}','',''],
 ...[0,1,2,3,4,5].map(i=>['joint-'+i,'joint-rakitan','{}',`a.p.joint=${i};${i==1?'a.p.rv=-35':i==5?'a.p.da=0':''}`,'']),
 ['engkol-atas','engkol-peluncur','{}','',''],
 ...['dasar','engkol','batang','peluncur'].map(n=>['bagian-'+n,'engkol-peluncur','{}','a.sudutKe(0)','^'+n+'$']),
 ['bus-longgar','kelonggaran','{}','a.p.potong=0;a.p.d=24.94',''],['bus-sesak','kelonggaran','{}','a.p.potong=0;a.p.d=25.06','^(utuh|poros)$'],
 ['bus-saja','kelonggaran','{}','a.p.potong=0','^utuh$'],['poros-muka','kelonggaran','{}','a.p.potong=0;a.p.d=25','^poros$'],
 ['pelat-boss','pusat-massa','{}','','^(pelat|boss)$'],['massa-pelat','pusat-massa','{}','','^pelat$'],['massa-boss','pusat-massa','{}','','^boss$'],
 ['pelat-pin','pusat-massa','{varian:"pin"}','','^(pelat|boss)$'],
 ['sabuk','sabuk-puli','{}','',''],['puli-1','sabuk-puli','{}','a.p.th=0','^p1$'],['puli-2','sabuk-puli','{}','a.p.th=0','^p2$'],
 ['pendorong','pendorong-kotak','{}','a.p.th=308',''],
];
fs.mkdirSync(path.join(K,'adegan'),{recursive:true});const s=await server(8790),b=await buka({port:9560});
await b.k('Page.navigate',{url:'http://127.0.0.1:8790/kosong.html'});await tidur(800);
for(const [n,m,o,ak,re] of daftar){
 const r=await b.e(`(async()=>{const h=document.createElement('div');h.style.cssText='position:fixed;inset:0;width:900px';document.body.replaceChildren(h);const M=await import('/Model-3D/${m}.js');const a=M.pasang(h,${o});${ak};a.minta&&a.minta();a.ukurGambar();
 const re=new RegExp(${JSON.stringify(re||'.')}),out=[];const B=Array.isArray(a.bagian)?a.bagian:Object.values(a.benda);const {T}=await import('/Model-3D/mesin.js');
 for(const x of B){if(!x.g.visible||!re.test(x.id))continue;x.g.updateMatrixWorld(true);x.g.traverse(k=>{if(!k.isMesh)return;let g=k.geometry;if(g.index)g=g.toNonIndexed();const p=g.attributes.position,q=g.attributes.normal,P=[],N=[],v=new T.Vector3(),mt=k.matrixWorld,qq=new T.Quaternion(),ss=new T.Vector3(),tt=new T.Vector3();mt.decompose(tt,qq,ss);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mt);P.push(+v.x.toFixed(4),+v.y.toFixed(4),+v.z.toFixed(4));v.fromBufferAttribute(q,i);v.set(v.x/ss.x,v.y/ss.y,v.z/ss.z).normalize().applyQuaternion(qq);N.push(+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3))}
 const c=k.material;out.push({id:x.id,P,N,c:c.color.getHex(),m:c.metalness,r:c.roughness,cat:!!c.clearcoat,halus:!!c.bumpMap,kardus:!!c.map})})}return JSON.stringify(out)})()`);
 fs.writeFileSync(path.join(K,`adegan/${n}.json`),r);console.log(n,JSON.parse(r).length,(r.length/1e6).toFixed(1)+'MB');}
console.log(b.log.slice(0,5));b.tutup();s.close();process.exit(0);
