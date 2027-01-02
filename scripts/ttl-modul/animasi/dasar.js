// ════════════════════════════════════════════════════════════
// HELPER ANIMASI MODUL TEKNIK TENAGA LISTRIK (dipakai animasi/modul-N.js)
// Satu tombol PAUSE per kanvas; kanvas yang dijeda digambar ulang saat resize
// atau saat tab Modul dibuka kembali (window._ttlGambarUlang).
// ════════════════════════════════════════════════════════════
// Notasi rumus di kanvas dan readout. Teks yang memuat <sub>…</sub> atau <sup>…</sup> (penanda
// yang sama dengan teks HTML modul, mis. 'R<sub>L</sub> = r') digambar dengan subskrip/superskrip
// sungguhan: ukuran 0,72× (tidak di bawah 8 px), turun 0,22 em atau naik 0,38 em. ctx dari
// _ttlKanvas sudah dibungkus _ttlRumusKtx, sehingga fillText/measureText (juga lewat _ttlTeks dan
// _ttlLabel) memahami penanda itu; teks tanpa penanda diteruskan apa adanya ke kanvas. _ttlTulis
// memasang penanda sebagai <sub>/<sup> sungguhan (teks lainnya di-escape).
function _ttlAdaRumus(s){return typeof s==='string'&&s.indexOf('<su')>=0;}
function _ttlPotongRumus(s){
  const rx=/<(sub|sup)>([\s\S]*?)<\/\1>/g, out=[]; let i=0, m;
  while((m=rx.exec(s))){ if(m.index>i) out.push([s.slice(i,m.index),0]); out.push([m[2],m[1]==='sub'?1:-1]); i=rx.lastIndex; }
  if(i<s.length) out.push([s.slice(i),0]);
  return out;
}
function _ttlRumusTata(ctx,s){
  const P=CanvasRenderingContext2D.prototype, f=ctx.font, al=ctx.textAlign, bl=ctx.textBaseline;
  const mm=/(\d+(?:\.\d+)?)px/.exec(f), px=mm?parseFloat(mm[1]):10;
  const kecil=f.replace(/\d+(?:\.\d+)?px/,Math.max(px*0.72,Math.min(px,8)).toFixed(2)+'px');
  const dyA=-P.measureText.call(ctx,'x').alphabeticBaseline;      // garis dasar alfabetik relatif ke y
  ctx.textAlign='left'; ctx.textBaseline='alphabetic';
  let W=0;
  const pot=_ttlPotongRumus(s).map(([t,k])=>{
    ctx.font=k?kecil:f; const m=P.measureText.call(ctx,t);
    const o={t,font:ctx.font,x:W,g:k===1?0.22*px:(k===-1?-0.38*px:0),m}; W+=m.width; return o;
  });
  ctx.font=f; ctx.textAlign=al; ctx.textBaseline=bl;
  const s0=al==='center'?-W/2:((al==='right'||al==='end')?-W:0);
  return {pot,W,s0,dyA};
}
function _ttlRumusUkur(ctx,s){
  const {pot,W,s0,dyA}=_ttlRumusTata(ctx,s);
  let kiri=Infinity, kanan=-Infinity, naik=-Infinity, turun=-Infinity;
  for(const p of pot){
    kiri=Math.min(kiri,s0+p.x-p.m.actualBoundingBoxLeft); kanan=Math.max(kanan,s0+p.x+p.m.actualBoundingBoxRight);
    naik=Math.max(naik,p.m.actualBoundingBoxAscent-p.g-dyA); turun=Math.max(turun,p.m.actualBoundingBoxDescent+p.g+dyA);
  }
  const b=pot.length?pot[0].m:{};
  return {width:W, actualBoundingBoxLeft:-kiri, actualBoundingBoxRight:kanan, actualBoundingBoxAscent:naik, actualBoundingBoxDescent:turun,
          fontBoundingBoxAscent:b.fontBoundingBoxAscent, fontBoundingBoxDescent:b.fontBoundingBoxDescent};
}
function _ttlRumus(ctx,s,x,y){
  const P=CanvasRenderingContext2D.prototype, {pot,s0,dyA}=_ttlRumusTata(ctx,s);
  const f=ctx.font, al=ctx.textAlign, bl=ctx.textBaseline;
  ctx.textAlign='left'; ctx.textBaseline='alphabetic';
  ctx.__rumus=(window._ttlRumusN=(window._ttlRumusN||0)+1);       // pengukur tata letak menyatukan potongannya
  for(const p of pot){ctx.font=p.font; P.fillText.call(ctx,p.t,x+s0+p.x,y+dyA+p.g);}
  ctx.__rumus=0; ctx.font=f; ctx.textAlign=al; ctx.textBaseline=bl;
}
// Teks yang keluar tepi kanvas digeser masuk (4 px dari tepi); teks yang diputar atau diskalakan dibiarkan.
function _ttlMasuk(ctx,t,x,y){
  const M=ctx.getTransform(), k=ctx.__k||1; if(Math.abs(M.a-k)>1e-4||M.b||M.c||Math.abs(M.d-k)>1e-4) return [x,y];
  const m=ctx.measureText(t), W=ctx.__W, H=ctx.__H, e=M.e/k, f=M.f/k;
  const ki=x+e-m.actualBoundingBoxLeft, ka=x+e+m.actualBoundingBoxRight, at=y+f-m.actualBoundingBoxAscent, ba=y+f+m.actualBoundingBoxDescent;
  if(ki<4) x+=4-ki; else if(ka>W-4) x-=Math.min(ka-W+4,ki-4);
  if(at<2) y+=2-at; else if(ba>H-2) y-=ba-H+2;
  return [x,y];
}
// Kotak tinta teks [kiri,atas,kanan,bawah]; null bila konteks diputar atau diskalakan. Kotak semua teks pada
// bingkai berjalan dicatat di ctx.__kotak (dikosongkan _ttlKanvas) untuk _ttlBebas.
function _ttlKotakTeks(ctx,t,x,y){
  const M=ctx.getTransform(), k=ctx.__k||1, e=M.e/k, f=M.f/k; if(Math.abs(M.a-k)>1e-4||M.b||M.c||Math.abs(M.d-k)>1e-4) return null;
  const m=ctx.measureText(t); return [x+e-m.actualBoundingBoxLeft,y+f-m.actualBoundingBoxAscent,x+e+m.actualBoundingBoxRight,y+f+m.actualBoundingBoxDescent];
}
// Tulis teks di (x,y); bila menimpa teks yang sudah ada pada bingkai ini, geser tegak (arah 1 = turun, -1 = naik)
// sampai bebas. Bila sisi itu penuh, sisi lain dicoba; bila keduanya penuh, tetap di tempat semula.
function _ttlBebas(ctx,t,x,y,arah){
  const H=ctx.__H, kena=yy=>{const [a,b]=_ttlMasuk(ctx,t,x,yy), k=_ttlKotakTeks(ctx,t,a,b); return !k?false:(ctx.__kotak||[]).some(q=>k[0]<q[2]+4&&k[2]>q[0]-4&&k[1]<q[3]+2&&k[3]>q[1]-2);};
  for(const s of [arah||1,-(arah||1)]) for(let d=0;d<H;d+=1){const yy=y+s*d; if(yy<10||yy>H-4) break; if(!kena(yy)){ctx.fillText(t,x,yy); return;}}
  ctx.fillText(t,x,y);
}
// Tepi gelap tipis di belakang teks terang supaya garis atau kurva yang dilewatinya tidak memotong huruf.
function _ttlTepi(ctx,t,x,y){
  if(typeof ctx.fillStyle!=='string') return;
  const c=ctx.fillStyle, n=c[0]==='#'?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)):(c.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
  if(0.3*n[0]+0.59*n[1]+0.11*n[2]<90) return;                     // teks gelap di atas bidang terang
  const P=CanvasRenderingContext2D.prototype;
  ctx.save(); ctx.strokeStyle='rgba(8,10,16,.9)'; ctx.lineWidth=3.5; ctx.lineJoin='round'; ctx.setLineDash([]);
  if(_ttlAdaRumus(t)){
    const {pot,s0,dyA}=_ttlRumusTata(ctx,t); ctx.textAlign='left'; ctx.textBaseline='alphabetic';
    for(const p of pot){ctx.font=p.font; P.strokeText.call(ctx,p.t,x+s0+p.x,y+dyA+p.g);}
  } else P.strokeText.call(ctx,t,x,y);
  ctx.restore();
}
function _ttlRumusKtx(ctx){
  if(!ctx||ctx.__ttlRumus) return ctx;
  const P=CanvasRenderingContext2D.prototype; ctx.__ttlRumus=true;
  ctx.fillText=function(t,x,y,w){[x,y]=_ttlMasuk(this,t,x,y); const k=_ttlKotakTeks(this,t,x,y); if(k&&this.__kotak) this.__kotak.push(k); _ttlTepi(this,t,x,y); if(_ttlAdaRumus(t)) return _ttlRumus(this,t,x,y); return w===undefined?P.fillText.call(this,t,x,y):P.fillText.call(this,t,x,y,w);};
  ctx.measureText=function(t){return _ttlAdaRumus(t)?_ttlRumusUkur(this,t):P.measureText.call(this,t);};
  return ctx;
}
function _ttlRumusHtml(s){
  const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return _ttlPotongRumus(String(s)).map(([t,k])=>k===1?'<sub>'+esc(t)+'</sub>':(k===-1?'<sup>'+esc(t)+'</sup>':esc(t))).join('');
}
// Ukuran kanvas: gambar dirancang dalam satuan logis (teks 9-12 px) lalu seluruh isinya diperbesar _ttlSkala kali
// supaya teksnya terbaca (10 px -> 14 px); kanvas ikut meninggi dan lebar logisnya tidak di bawah 700. Resolusi
// mengikuti layar (maks. 2x). Nilai kembali W dan H = ukuran logis; tersembunyi (lebar 0) -> W = 0.
function _ttlSkala(L){return Math.max(1,Math.min(1.4,L/700));}
function _ttlUkur(cv,h){
  const H=h||cv.__h||(cv.__h=cv.height), L=cv.clientWidth, s=_ttlSkala(L), k=s*Math.min(2,Math.max(1,window.devicePixelRatio||1)), W=L/s;
  if(L>0){cv.width=Math.round(W*k); const t=Math.round(H*k); if(cv.height!==t) cv.height=t;}
  const ctx=cv.getContext('2d'); ctx.setTransform(k,0,0,k,0,0); ctx.__k=k; ctx.__W=W; ctx.__H=H;
  return {ctx,W,H};
}
function _ttlKanvas(id,h){
  const cv=document.getElementById(id); if(!cv) return null;
  const {ctx,W,H}=_ttlUkur(cv,h); _ttlRumusKtx(ctx); ctx.__kotak=[];
  const bg=ctx.createLinearGradient(0,0,0,H); bg.addColorStop(0,'#020812'); bg.addColorStop(1,'#080c18');
  ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
  return {ctx,W,H};
}
function _ttlNilai(id,def){const el=document.getElementById(id); const v=parseFloat(el&&el.value); return Number.isFinite(v)?v:def;}
function _ttlTulis(id,teks){const el=document.getElementById(id); if(!el) return; if(_ttlAdaRumus(teks)) el.innerHTML=_ttlRumusHtml(teks); else el.textContent=teks;}
function _ttlGaris(ctx,x1,y1,x2,y2,warna,lebar,putus){
  ctx.strokeStyle=warna; ctx.lineWidth=lebar||1; ctx.setLineDash(putus||[]);
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); ctx.setLineDash([]);
}
function _ttlToggle(nama,btnId,gambar){
  const st=window._ttlJeda||(window._ttlJeda={});
  st[nama]=!st[nama];
  const b=document.getElementById(btnId); if(b) b.textContent=st[nama]?'▶ PLAY':'⏸ PAUSE';
  if(!st[nama]) gambar();
}
const _ttlJalan=nama=>!((window._ttlJeda||{})[nama]);
// Daftar animasi modul: [idKanvas, fungsiGambar, nama, [idSlider...]]; diisi modul-N.js lalu dipakai _ttlMulai().
const _TTL_DAFTAR=[];
function _ttlMulai(){
  const start=()=>{
    _TTL_DAFTAR.forEach(([id,gambar,nama,slider])=>{
      if(document.getElementById(id)) gambar();
      (slider||[]).forEach(sid=>{const s=document.getElementById(sid); if(s) s.addEventListener('input',()=>{if(!_ttlJalan(nama)) gambar();});});
    });
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
  // Dipanggil switchTab('modul') dan resize: hanya kanvas yang dijeda perlu digambar ulang.
  window._ttlGambarUlang=()=>{_TTL_DAFTAR.forEach(([,gambar,nama])=>{if(!_ttlJalan(nama)) gambar();});};
  window.addEventListener('resize',window._ttlGambarUlang);
}
