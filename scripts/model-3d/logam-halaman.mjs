// Pasang LOGAM KANVAS + ALAT KANVAS dan ikon benda berarsir di kanvas Matematika Teknik dan Sistem Kendali Cerdas.
//   node scripts/model-3d/logam-halaman.mjs [--periksa]
// Aman diulang: blok <script id="logam-kanvas"> ditulis ulang dari sumbernya, isi cabang ikon diganti menurut ikon-kanvas.mjs.
import {readFileSync,writeFileSync} from "node:fs";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
import {IKON,GANTI} from "./ikon-kanvas.mjs";
const akar=join(dirname(fileURLToPath(import.meta.url)),"..",".."), periksa=process.argv.includes("--periksa"), baca=f=>readFileSync(join(akar,f),"utf8").replace(/\r\n/g,"\n");
const pustaka=baca("scripts/cad-modul/animasi/logam.js").trimEnd()+"\n"+baca("scripts/model-3d/alat-kanvas.js").trimEnd()+"\n", blok=`<script id="logam-kanvas">\n${pustaka}</script>\n`;
const tutup=(s,i)=>{let n=0; for(let k=i;k<s.length;k++){if(s[k]==="{") n++; else if(s[k]==="}"&&--n===0) return k;} throw Error("kurung tidak seimbang");};
let beda=0;
for(const f of new Set([...Object.keys(IKON),...Object.keys(GANTI)])){
  const asal=baca(f); let s=asal.replace(/<script id="logam-kanvas">[\s\S]*?<\/script>\n/,"");
  for(const [ikon,isi] of Object.entries(IKON[f]||{})){const m=`if (obj.icon === '${ikon}'){`, i=s.indexOf(m); if(i<0||s.indexOf(m,i+1)>=0) throw Error(`${f}: cabang ${ikon} tidak tunggal`); const a=i+m.length, z=tutup(s,a-1); s=s.slice(0,a)+"\n"+isi.trim().split("\n").map(l=>"      "+l.trim()).join("\n")+"\n    "+s.slice(z);}
  for(const [lama,baru] of GANTI[f]||[]){if(s.includes(baru)) continue; const i=s.indexOf(lama); if(i<0||s.indexOf(lama,i+1)>=0) throw Error(`${f}: potongan tidak tunggal: ${lama.slice(0,60)}`); s=s.slice(0,i)+baru+s.slice(i+lama.length);}
  const i=s.indexOf("<body"); if(i<0) throw Error(f+": tanpa <body>"); const j=s.indexOf(">",i)+1, k=s[j]==="\n"?j+1:j; s=s.slice(0,k)+blok+s.slice(k);
  if(s!==asal){beda++; console.log((periksa?"belum: ":"ditulis: ")+f); if(!periksa) writeFileSync(join(akar,f),s);}
}
console.log(`${new Set([...Object.keys(IKON),...Object.keys(GANTI)]).size} halaman kanvas; ${beda} halaman ${periksa?"perlu diperbarui":"diperbarui"}.`); if(periksa&&beda) process.exit(1);
