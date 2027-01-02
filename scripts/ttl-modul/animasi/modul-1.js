// ════════════════════════════════════════════════════════════
// ANIMASI MODUL 1 TEKNIK TENAGA LISTRIK — Konsep Dasar Sistem Tenaga Listrik
// Kanvas: cvRantai, cvRugi, cvFasa, cvBeban, cvGen (satu tombol PAUSE per kanvas)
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

// ════════════════════════════════════════════════════════════
// ANIMASI 1 — Aliran energi bahan bakar → konsumen (efisiensi berantai)
// ════════════════════════════════════════════════════════════
let _raFrame=0;
function toggleRantai(){_ttlToggle('rantai','btnRantai',drawRantai);}
window.toggleRantai=toggleRantai;
function drawRantai(){
  const k=_ttlKanvas('cvRantai'); if(!k) return; const {ctx,W,H}=k;
  const ep=_ttlNilai('sl_ra_p',38)/100, et=_ttlNilai('sl_ra_t',96.5)/100, ed=_ttlNilai('sl_ra_d',93)/100, etrf=0.985;
  _ttlTulis('v_ra_p',(ep*100).toFixed(1)); _ttlTulis('v_ra_t',(et*100).toFixed(1)); _ttlTulis('v_ra_d',(ed*100).toFixed(1));
  const simpul=['Bahan bakar','Pembangkit','Trafo','Transmisi','Konsumen'];
  const tahap=['pembangkit','trafo','transmisi','distribusi'];
  const eta=[ep,etrf,et,ed];
  const nilai=[100]; for(let i=0;i<4;i++) nilai.push(nilai[i]*eta[i]);
  const warna=['#f97316','#a855f7','#22d3ee','#0ea5e9','#00e09e'];
  const padL=24,padR=24,top=44,maxH=H-120;
  const kolom=(W-padL-padR)/5, X=i=>padL+kolom*(i+0.5), tinggi=v=>v/100*maxH, lebarSimpul=Math.min(26,kolom*0.22);
  // Layar sempit: label rugi tanpa awalan "rugi" dan huruf lebih kecil agar tidak bertabrakan.
  const sempit=kolom<120;
  ctx.font=(sempit?"9px":"10px")+" 'JetBrains Mono',monospace";
  for(let i=0;i<4;i++){
    const x1=X(i)+lebarSimpul/2, x2=X(i+1)-lebarSimpul/2, h1=tinggi(nilai[i]), h2=tinggi(nilai[i+1]);
    const g=ctx.createLinearGradient(x1,0,x2,0); g.addColorStop(0,warna[i]+'88'); g.addColorStop(1,warna[i+1]+'88');
    ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(x1,top); ctx.lineTo(x2,top); ctx.lineTo(x2,top+h2); ctx.lineTo(x1,top+h2); ctx.closePath(); ctx.fill();
    // pita rugi turun ke bawah
    const rugi=nilai[i]-nilai[i+1], xm=(x1+x2)/2, wr=Math.max(2,h1-h2);
    ctx.fillStyle='rgba(239,68,68,.35)'; ctx.beginPath();
    ctx.moveTo(x1,top+h2); ctx.lineTo(x1,top+h1);
    ctx.quadraticCurveTo(xm-wr/2,top+h1,xm-wr/2,H-44); ctx.lineTo(xm+wr/2,H-44);
    ctx.quadraticCurveTo(xm+wr/2,top+h2,x1,top+h2); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(248,113,113,.95)'; ctx.textAlign='center';
    ctx.fillText((sempit?'':'rugi ')+tahap[i],xm,H-28); ctx.fillText(rugi.toFixed(1),xm,H-14);
    // partikel energi
    for(let p=0;p<6;p++){
      const frac=((_raFrame*0.006)+p/6)%1, x=x1+(x2-x1)*frac, y=top+(p+0.5)/6*h2;
      ctx.fillStyle='rgba(232,246,255,.85)'; ctx.beginPath(); ctx.arc(x,y,1.8,0,Math.PI*2); ctx.fill();
    }
  }
  // Layar sempit: label simpul genap dan ganjil diselang di dua baris agar tidak bertumpuk.
  for(let i=0;i<5;i++){
    const h=tinggi(nilai[i]), naik=sempit&&i%2===1?24:0;
    ctx.fillStyle=warna[i]; ctx.beginPath(); ctx.roundRect(X(i)-lebarSimpul/2,top,lebarSimpul,Math.max(3,h),4); ctx.fill();
    ctx.fillStyle='#e2e8f0'; ctx.textAlign='center'; ctx.font=(sempit?"600 9px":"600 11px")+" 'JetBrains Mono',monospace";
    ctx.fillText(simpul[i],X(i),top-22-naik);
    ctx.fillStyle=warna[i]; ctx.fillText(nilai[i].toFixed(sempit?1:2),X(i),top-8-naik);
    ctx.font="10px 'JetBrains Mono',monospace";
  }
  ctx.textAlign='left';
  let terbesar=0; for(let i=1;i<4;i++) if(nilai[i]-nilai[i+1]>nilai[terbesar]-nilai[terbesar+1]) terbesar=i;
  _ttlTulis('rantaiInfo','η<sub>total</sub> = '+(nilai[4]).toFixed(2)+' %   |   dari 100 MWh bahan bakar sampai konsumen '+nilai[4].toFixed(2)+' MWh   |   rugi terbesar di '+tahap[terbesar]+' ('+(nilai[terbesar]-nilai[terbesar+1]).toFixed(2)+' MWh)');
  if(_ttlJalan('rantai')){_raFrame++; requestAnimationFrame(drawRantai);}
}

// ════════════════════════════════════════════════════════════
// ANIMASI 2 — Rugi saluran sebagai persen daya kirim terhadap tegangan
// ════════════════════════════════════════════════════════════
let _ruFrame=0;
function toggleRugi(){_ttlToggle('rugi','btnRugi',drawRugi);}
window.toggleRugi=toggleRugi;
function drawRugi(){
  const k=_ttlKanvas('cvRugi'); if(!k) return; const {ctx,W,H}=k;
  const P=_ttlNilai('sl_ru_p',100), R=_ttlNilai('sl_ru_r',5), V=_ttlNilai('sl_ru_v',150), pf=0.9;
  _ttlTulis('v_ru_p',P.toFixed(0)); _ttlTulis('v_ru_r',R.toFixed(1)); _ttlTulis('v_ru_v',V.toFixed(0));
  const persen=v=>P*1e6*R/((v*1e3)**2*pf*pf)*100;
  const padL=52,padR=18,padT=22,padB=36, x0=padL,y0=H-padB,plotW=W-padL-padR,plotH=H-padT-padB;
  const vMin=20,vMax=500,pMax=30;
  const X=v=>x0+(v-vMin)/(vMax-vMin)*plotW, Y=p=>y0-Math.min(p,pMax)/pMax*plotH;
  ctx.font="10px 'JetBrains Mono',monospace";
  for(const p of [0,10,20,30]){_ttlGaris(ctx,x0,Y(p),x0+plotW,Y(p),'rgba(148,163,184,.10)',1); ctx.fillStyle='rgba(148,163,184,.65)'; ctx.fillText(p+'%',8,Y(p)+4);}
  _ttlGaris(ctx,x0,padT,x0,y0,'rgba(148,163,184,.45)',1.2); _ttlGaris(ctx,x0,y0,x0+plotW,y0,'rgba(148,163,184,.45)',1.2);
  for(const v of [20,70,150,275,500]){
    _ttlGaris(ctx,X(v),padT,X(v),y0,'rgba(168,85,247,.28)',1,[3,4]);
    ctx.fillStyle='rgba(148,163,184,.75)'; ctx.textAlign='center'; ctx.fillText(v+' kV',X(v),y0+16);
  }
  ctx.textAlign='left';
  _ttlGaris(ctx,x0,Y(3),x0+plotW,Y(3),'rgba(239,68,68,.8)',1.5,[6,4]);
  ctx.fillStyle='rgba(239,68,68,.9)'; ctx.fillText('batas rugi 3%',x0+plotW-96,Y(3)-6);
  ctx.strokeStyle='rgba(255,179,0,.95)'; ctx.lineWidth=2.4; ctx.beginPath();
  for(let i=0;i<=300;i++){const v=vMin+(i/300)*(vMax-vMin); i?ctx.lineTo(X(v),Y(persen(v))):ctx.moveTo(X(v),Y(persen(v)));}
  ctx.stroke();
  const vBatas=Math.sqrt(P*1e6*R/(0.03*pf*pf))/1e3;
  if(vBatas>=vMin && vBatas<=vMax){
    _ttlGaris(ctx,X(vBatas),padT,X(vBatas),y0,'rgba(236,72,153,.85)',1.5,[3,3]);
    ctx.fillStyle='rgba(236,72,153,.95)'; ctx.fillText('V min = '+vBatas.toFixed(1)+' kV',Math.min(X(vBatas)+6,x0+plotW-120),padT+14);
  }
  const pSel=persen(V), denyut=1+0.3*Math.sin(_ruFrame*0.1);
  ctx.fillStyle='#00e5ff'; ctx.beginPath(); ctx.arc(X(V),Y(pSel),5*denyut,0,Math.PI*2); ctx.fill();
  if(pSel>pMax){ctx.fillStyle='rgba(0,229,255,.9)'; ctx.fillText('> 30%',X(V)+8,Y(pMax)+12);}
  const IL=P*1e6/(Math.sqrt(3)*V*1e3*pf), Prugi=pSel/100*P;
  _ttlTulis('rugiInfo','V<sub>L</sub> = '+V.toFixed(0)+' kV → I<sub>L</sub> = '+IL.toFixed(1)+' A   |   P<sub>rugi</sub> = '+Prugi.toFixed(3)+' MW ('+pSel.toFixed(2)+' % dari P)   |   V<sub>L</sub> minimum untuk rugi ≤ 3% = '+vBatas.toFixed(1)+' kV');
  if(_ttlJalan('rugi')){_ruFrame++; requestAnimationFrame(drawRugi);}
}

// ════════════════════════════════════════════════════════════
// ANIMASI 3 — Tegangan tiga fasa seimbang dan fasor berputar
// ════════════════════════════════════════════════════════════
let _faFrame=0;
function toggleFasa(){_ttlToggle('fasa','btnFasa',drawFasa);}
window.toggleFasa=toggleFasa;
function drawFasa(){
  const k=_ttlKanvas('cvFasa'); if(!k) return; const {ctx,W,H}=k;
  const f=_ttlNilai('sl_fa_f',50), Vf=_ttlNilai('sl_fa_v',230);
  _ttlTulis('v_fa_f',f.toFixed(1)); _ttlTulis('v_fa_v',Vf.toFixed(0));
  const Vm=Math.SQRT2*Vf, cy=H/2, Rr=Math.min(H*0.36,W*0.13), cx=24+Rr;
  const theta=_faFrame*0.02*(f/50);
  const fasa=[['R','#ef4444',0],['S','#f59e0b',-2*Math.PI/3],['T','#22d3ee',-4*Math.PI/3]];
  ctx.strokeStyle='rgba(148,163,184,.25)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(cx,cy,Rr,0,Math.PI*2); ctx.stroke();
  _ttlGaris(ctx,cx-Rr-6,cy,cx+Rr+6,cy,'rgba(148,163,184,.35)',1); _ttlGaris(ctx,cx,cy-Rr-6,cx,cy+Rr+6,'rgba(148,163,184,.35)',1);
  const xs=cx+Rr+40, xe=W-18, siklus=2;
  _ttlGaris(ctx,xs,cy,xe,cy,'rgba(148,163,184,.45)',1.2);
  ctx.font="10px 'JetBrains Mono',monospace";
  for(const [nama,warna,geser] of fasa){
    const a=theta+geser, px=cx+Rr*Math.cos(a), py=cy-Rr*Math.sin(a);
    _ttlGaris(ctx,cx,cy,px,py,warna,2.4);
    ctx.fillStyle=warna; ctx.beginPath(); ctx.arc(px,py,3.5,0,Math.PI*2); ctx.fill();
    ctx.fillText(nama,px+(Math.cos(a)>=0?6:-14),py-4);
    _ttlGaris(ctx,px,py,xs,py,warna+'55',1,[3,4]);
    ctx.strokeStyle=warna; ctx.lineWidth=2; ctx.beginPath();
    for(let i=0;i<=300;i++){const psi=(i/300)*siklus*2*Math.PI; const x=xs+(i/300)*(xe-xs); const y=cy-Rr*Math.sin(a-psi); i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
    ctx.stroke();
  }
  // jumlah sesaat ketiga fasa (selalu nol)
  ctx.strokeStyle='rgba(255,255,255,.75)'; ctx.lineWidth=1.2; ctx.beginPath();
  let jumlahMaks=0;
  for(let i=0;i<=120;i++){
    const psi=(i/120)*siklus*2*Math.PI, x=xs+(i/120)*(xe-xs);
    let s=0; for(const [, , geser] of fasa) s+=Math.sin(theta+geser-psi);
    jumlahMaks=Math.max(jumlahMaks,Math.abs(s)); i?ctx.lineTo(x,cy-Rr*s):ctx.moveTo(x,cy-Rr*s);
  }
  ctx.stroke();
  ctx.fillStyle='rgba(148,163,184,.75)'; ctx.fillText('+'+Vm.toFixed(0)+' V',xs+4,cy-Rr-6); ctx.fillText('−'+Vm.toFixed(0)+' V',xs+4,cy+Rr+14);
  ctx.fillText('2 siklus = '+(2000/f).toFixed(1)+' ms',xe-118,H-8);
  ctx.fillStyle='rgba(255,255,255,.8)'; ctx.fillText('v<sub>R</sub> + v<sub>S</sub> + v<sub>T</sub>',xe-120,cy-6);
  _ttlTulis('fasaInfo','V<sub>f</sub> = '+Vf.toFixed(0)+' V rms → V<sub>m</sub> = √2·V<sub>f</sub> = '+Vm.toFixed(1)+' V   |   V<sub>L</sub> = √3·V<sub>f</sub> = '+(Math.sqrt(3)*Vf).toFixed(1)+' V   |   T = 1/f = '+(1000/f).toFixed(2)+' ms   |   jumlah sesaat = '+(jumlahMaks*Vm).toFixed(3)+' V');
  if(_ttlJalan('fasa')){_faFrame++; requestAnimationFrame(drawFasa);}
}

// ════════════════════════════════════════════════════════════
// ANIMASI 4 — Kurva beban harian, faktor beban, faktor kapasitas, cadangan
// ════════════════════════════════════════════════════════════
let _beFrame=0;
const _TTL_BENTUK=[0.08,0.03,0,0,0.03,0.10,0.24,0.36,0.44,0.48,0.50,0.52,0.48,0.48,0.50,0.52,0.60,0.80,0.96,1,0.92,0.72,0.42,0.20];
function toggleBeban(){_ttlToggle('beban','btnBeban',drawBeban);}
window.toggleBeban=toggleBeban;
function drawBeban(){
  const k=_ttlKanvas('cvBeban'); if(!k) return; const {ctx,W,H}=k;
  const puncak=_ttlNilai('sl_be_puncak',80), kap=_ttlNilai('sl_be_kap',120);
  const dasar=Math.min(_ttlNilai('sl_be_dasar',30),puncak);
  _ttlTulis('v_be_puncak',puncak.toFixed(0)); _ttlTulis('v_be_dasar',dasar.toFixed(0)); _ttlTulis('v_be_kap',kap.toFixed(0));
  const beban=_TTL_BENTUK.map(s=>dasar+(puncak-dasar)*s);
  const E=beban.reduce((a,b)=>a+b,0), rata=E/24, LF=rata/puncak*100, CF=rata/kap*100, cadangan=(kap-puncak)/puncak*100;
  const padL=46,padR=18,padT=22,padB=32, x0=padL,y0=H-padB,plotW=W-padL-padR,plotH=H-padT-padB;
  const yMax=Math.max(kap,puncak)*1.12;
  const X=h=>x0+h/24*plotW, Y=v=>y0-v/yMax*plotH;
  ctx.font="10px 'JetBrains Mono',monospace";
  for(let i=0;i<=4;i++){const v=yMax*i/4; _ttlGaris(ctx,x0,Y(v),x0+plotW,Y(v),'rgba(148,163,184,.10)',1); ctx.fillStyle='rgba(148,163,184,.65)'; ctx.fillText(v.toFixed(0),8,Y(v)+4);}
  for(let h=0;h<=24;h+=3){ctx.fillStyle='rgba(148,163,184,.7)'; ctx.textAlign='center'; ctx.fillText(String(h).padStart(2,'0'),X(h),y0+16);}
  ctx.textAlign='left';
  _ttlGaris(ctx,x0,padT,x0,y0,'rgba(148,163,184,.45)',1.2); _ttlGaris(ctx,x0,y0,x0+plotW,y0,'rgba(148,163,184,.45)',1.2);
  ctx.fillStyle='rgba(34,211,238,.14)'; ctx.beginPath(); ctx.moveTo(X(0),Y(0));
  beban.forEach((v,h)=>{ctx.lineTo(X(h),Y(v)); ctx.lineTo(X(h+1),Y(v));}); ctx.lineTo(X(24),Y(0)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(34,211,238,1)'; ctx.lineWidth=2.2; ctx.beginPath();
  beban.forEach((v,h)=>{h?ctx.lineTo(X(h),Y(v)):ctx.moveTo(X(h),Y(v)); ctx.lineTo(X(h+1),Y(v));}); ctx.stroke();
  _ttlGaris(ctx,x0,Y(kap),x0+plotW,Y(kap),'rgba(249,115,22,.9)',1.6,[7,4]);
  _ttlGaris(ctx,x0,Y(puncak),x0+plotW,Y(puncak),'rgba(239,68,68,.85)',1.3,[5,4]);
  _ttlGaris(ctx,x0,Y(rata),x0+plotW,Y(rata),'rgba(0,224,158,.9)',1.3,[5,4]);
  ctx.fillStyle='rgba(249,115,22,.95)'; ctx.fillText('kapasitas '+kap.toFixed(0)+' MW',x0+6,Y(kap)-5+(Math.abs(Y(kap)-Y(puncak))<13&&kap<=puncak?17:0));
  ctx.fillStyle='rgba(239,68,68,.95)'; ctx.fillText('puncak '+puncak.toFixed(0)+' MW',x0+6,Y(puncak)-5+(Math.abs(Y(kap)-Y(puncak))<13&&kap>puncak?17:0));
  ctx.fillStyle='rgba(0,224,158,.95)'; ctx.fillText('rata-rata '+rata.toFixed(1)+' MW',x0+6,Y(rata)-5);
  const jam=(_beFrame*0.03)%24, iJam=Math.floor(jam);
  _ttlGaris(ctx,X(jam),padT,X(jam),y0,'rgba(255,255,255,.35)',1);
  ctx.fillStyle='#e8f6ff'; ctx.beginPath(); ctx.arc(X(jam),Y(beban[iJam]),4.5,0,Math.PI*2); ctx.fill();
  ctx.fillText('pukul '+String(iJam).padStart(2,'0')+'.00 — '+beban[iJam].toFixed(1)+' MW',Math.min(X(jam)+8,x0+plotW-170),y0-8);
  _ttlTulis('bebanInfo','E harian = '+E.toFixed(1)+' MWh   |   P<sub>rata</sub> = '+rata.toFixed(2)+' MW   |   LF = '+LF.toFixed(2)+' %   |   CF = '+CF.toFixed(2)+' %   |   cadangan = '+cadangan.toFixed(1)+' %'+(kap<puncak?'   ⚠ kapasitas lebih kecil daripada beban puncak!':''));
  if(_ttlJalan('beban')){_beFrame++; requestAnimationFrame(drawBeban);}
}

// ════════════════════════════════════════════════════════════
// ANIMASI 5 — Generator sinkron: kutub, putaran, dan frekuensi
// ════════════════════════════════════════════════════════════
let _geFrame=0, _geSudut=0;
function toggleGen(){_ttlToggle('gen','btnGen',drawGen);}
window.toggleGen=toggleGen;
function drawGen(){
  const k=_ttlKanvas('cvGen'); if(!k) return; const {ctx,W,H}=k;
  const p=Math.max(2,Math.round(_ttlNilai('sl_ge_p',4)/2)*2), n=_ttlNilai('sl_ge_n',1500);
  _ttlTulis('v_ge_p',String(p)); _ttlTulis('v_ge_n',n.toFixed(0));
  const f=p*n/120, nSinkron=6000/p;
  const cy=H/2, Rs=Math.min(H*0.40,W*0.15), cx=28+Rs, Rr=Rs*0.70;
  // stator
  // benda diarsir dengan warna logam asli (_lgAsli dari animasi/logam.js milik CAD); cahaya dari kiri atas
  const bulat=(r,w)=>{const g=ctx.createLinearGradient(cx-r,cy-r,cx+r,cy+r); w.forEach((c,i)=>g.addColorStop(i/(w.length-1),c)); return g;};
  _lgAsli(ctx,()=>{
    const cincin=(r0,r1,w)=>{ctx.fillStyle=bulat(r1,w); ctx.beginPath(); ctx.arc(cx,cy,r1,0,Math.PI*2); ctx.arc(cx,cy,r0,0,Math.PI*2,true); ctx.fill();};
    cincin(Rs,Rs+7,['#e6e9ec','#8d9298','#4b4f55']);                                  // rumah
    cincin(Rr+4,Rs,['#6d7278','#4a4e54','#33363b']);                                  // inti stator
    ctx.fillStyle='#17181a'; for(let i=0;i<24;i++){const a=i*Math.PI/12; ctx.save(); ctx.translate(cx,cy); ctx.rotate(a); ctx.fillRect(Rr+3,-Rs*0.035,(Rs-Rr)*0.5,Rs*0.07); ctx.restore();}   // alur
    const kx=cx-Rs*0.05, ky=cy-Rr-4-(Rs-Rr)*0.5, g=ctx.createLinearGradient(kx,0,kx+Rs*0.1,0); [[0,'#8a5200'],[0.4,'#ffd772'],[1,'#a86a00']].forEach(q=>g.addColorStop(q[0],q[1])); ctx.fillStyle=g; ctx.fillRect(kx,ky,Rs*0.1,(Rs-Rr)*0.5);   // kumparan yang diamati
  });
  ctx.fillStyle='rgba(255,179,0,.95)';
  ctx.font="10px 'JetBrains Mono',monospace"; ctx.textAlign='center'; ctx.fillText('kumparan',cx,cy-Rs-12); ctx.textAlign='left';
  // rotor
  const lebarSudut=Math.PI*2/p;
  for(let i=0;i<p;i++){
    const a=_geSudut+i*lebarSudut;
    _lgAsli(ctx,()=>{
      const u=lebarSudut*0.38, v=lebarSudut*0.2, U=i%2===0, r1=Rr*0.8;
      ctx.fillStyle=bulat(Rr,['#c98a5a','#a05f38','#6d3c20']); ctx.beginPath(); ctx.arc(cx,cy,r1,a-v*1.45,a+v*1.45); ctx.arc(cx,cy,Rr*0.42,a+v*1.45,a-v*1.45,true); ctx.closePath(); ctx.fill();   // kumparan medan
      ctx.fillStyle=bulat(Rr,['#a9adb2','#7c8086','#53575c']); ctx.beginPath(); ctx.arc(cx,cy,r1,a-v,a+v); ctx.arc(cx,cy,Rr*0.3,a+v,a-v,true); ctx.closePath(); ctx.fill();                          // badan kutub
      ctx.fillStyle=bulat(Rr,U?['#ff9a90','#e5484d','#96262b']:['#9cc4ff','#3b82f6','#1e4f9e']); ctx.beginPath(); ctx.arc(cx,cy,Rr,a-u,a+u); ctx.arc(cx,cy,r1,a+u,a-u,true); ctx.closePath(); ctx.fill();    // sepatu kutub
      if(p<=12){ctx.fillStyle='#fff'; ctx.font="700 "+Math.max(9,Math.min(12,Rr*0.17))+"px 'JetBrains Mono',monospace"; ctx.textAlign='center'; ctx.fillText(U?'U':'S',cx+Rr*0.9*Math.cos(a),cy+Rr*0.9*Math.sin(a)+4);}
    });
  }
  _lgAsli(ctx,()=>{[[0.42,['#8f9499','#63676c','#3c4045']],[0.2,['#f0f2f4','#a4a9ae','#5a5f64']]].forEach(([r,w])=>{ctx.fillStyle=bulat(Rr*r,w); ctx.beginPath(); ctx.arc(cx,cy,Rr*r,0,Math.PI*2); ctx.fill();});});   // teras dan poros
  // gelombang tegangan kumparan (3 siklus, digeser mengikuti sudut rotor)
  const xs=cx+Rs+36, xe=W-18, amp=Rs*0.85, siklus=3;
  _ttlGaris(ctx,xs,cy,xe,cy,'rgba(148,163,184,.45)',1.2);
  const fase=_geSudut*p/2;
  ctx.strokeStyle='rgba(236,72,153,1)'; ctx.lineWidth=2.2; ctx.beginPath();
  for(let i=0;i<=300;i++){const psi=(i/300)*siklus*2*Math.PI; const x=xs+(i/300)*(xe-xs); const y=cy-amp*Math.cos(fase-psi+Math.PI/2); i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
  ctx.stroke();
  ctx.fillStyle='rgba(148,163,184,.8)'; ctx.fillText('3 siklus = '+(f>0?(3000/f).toFixed(1):'—')+' ms',xe-128,H-8);
  const sinkron=Math.abs(f-50)<=0.5;
  ctx.fillStyle=sinkron?'rgba(0,224,158,.95)':'rgba(255,179,0,.95)'; ctx.font="600 13px 'JetBrains Mono',monospace";
  ctx.fillText('f = '+f.toFixed(2)+' Hz',xs+6,24);
  const info=document.getElementById('genInfo');
  if(info){
    info.style.color=sinkron?'var(--green)':'var(--amber)';
    info.textContent='f = p·n/120 = '+p+' × '+n.toFixed(0)+' / 120 = '+f.toFixed(2)+' Hz   |   putaran sinkron untuk 50 Hz = '+nSinkron.toFixed(0)+' rpm'+(sinkron?'   ✓ sinkron dengan jaringan 50 Hz':'   ✗ belum sinkron');
  }
  if(_ttlJalan('gen')){_geFrame++; _geSudut+=0.02*(n/1500); requestAnimationFrame(drawGen);}
}

// Kickoff kelima animasi setelah DOM siap
(function(){
  const daftar=[['cvRantai',()=>drawRantai(),'rantai'],['cvRugi',()=>drawRugi(),'rugi'],['cvFasa',()=>drawFasa(),'fasa'],['cvBeban',()=>drawBeban(),'beban'],['cvGen',()=>drawGen(),'gen']];
  const slider={rantai:['sl_ra_p','sl_ra_t','sl_ra_d'],rugi:['sl_ru_p','sl_ru_r','sl_ru_v'],fasa:['sl_fa_f','sl_fa_v'],beban:['sl_be_puncak','sl_be_dasar','sl_be_kap'],gen:['sl_ge_p','sl_ge_n']};
  const start=()=>{
    daftar.forEach(([id,gambar,nama])=>{
      if(document.getElementById(id)) gambar();
      (slider[nama]||[]).forEach(sid=>{const s=document.getElementById(sid); if(s) s.addEventListener('input',()=>{if(!_ttlJalan(nama)) gambar();});});
    });
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
  // Dipanggil switchTab('modul') dan resize: hanya kanvas yang dijeda perlu digambar ulang.
  window._ttlGambarUlang=()=>{daftar.forEach(([,gambar,nama])=>{if(!_ttlJalan(nama)) gambar();});};
  window.addEventListener('resize',window._ttlGambarUlang);
})();
