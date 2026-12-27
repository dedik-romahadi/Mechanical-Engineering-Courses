// ALAT GETARAN KANVAS — massa, pegas, peredam, dan rotor berarsir logam (sumber: scripts/getaran-modul/kanvas.js; memakai logam.js)
// Muka depan setiap benda sama persis dengan persegi yang diberikan; ketebalannya (d) condong ke kanan atas.
const _GT_DX=0.75, _GT_DY=0.5;
function _gtRona(m,k){const c=_LG_RONA[m]||m||_LG_RONA.baja; return 'rgb('+c.map(x=>Math.max(0,Math.min(255,Math.round(k>1?x+(255-x)*(k-1):x*k)))).join(',')+')';}
// Gradien melintang silinder dari (x0,y0) ke (x1,y1).
function _gtSilinder(ctx,x0,y0,x1,y1,m){const g=ctx.createLinearGradient(x0,y0,x1,y1); [[0,0.42],[0.28,1.42],[0.42,1.05],[0.78,0.55],[1,0.34]].forEach(([t,k])=>g.addColorStop(t,_gtRona(m,k))); return g;}
function _gtTeks(ctx,teks,x,y,uk,m){ctx.fillStyle=m==='gelap'||m==='hitam'||m==='merah'?'#ffffff':'#111111'; ctx.font='bold '+uk+'px JetBrains Mono'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(teks,x,y+1);}
// Balok: o = {m bahan, d tebal, arsir, teks, uk ukuran huruf, ty letak teks 0–1 dari atas}.
function _gtBalok(ctx,x,y,w,h,o){
  o=o||{}; const d=o.d===undefined?Math.min(16,Math.max(5,Math.min(w,h)*0.3)):o.d, u=d*_GT_DX, v=d*_GT_DY, m=o.m||'baja';
  const muka=(t,c)=>{ctx.beginPath(); t.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath(); ctx.fillStyle=c; ctx.strokeStyle=c; ctx.lineWidth=0.6; ctx.lineJoin='round'; ctx.fill(); ctx.stroke();};
  _lgAsli(ctx,()=>{
    ctx.globalAlpha=1; ctx.setLineDash([]); ctx.save(); ctx.shadowColor='rgba(0,0,0,.55)'; ctx.shadowBlur=9; ctx.shadowOffsetX=4; ctx.shadowOffsetY=5; muka([[x,y],[x+u,y-v],[x+w+u,y-v],[x+w+u,y+h-v],[x+w,y+h],[x,y+h]],_gtRona(m,0.5)); ctx.restore();
    let g=ctx.createLinearGradient(x+w,y,x+w+u,y+h); g.addColorStop(0,_gtRona(m,0.62)); g.addColorStop(1,_gtRona(m,0.38)); muka([[x+w,y],[x+w+u,y-v],[x+w+u,y+h-v],[x+w,y+h]],g);
    g=ctx.createLinearGradient(x,y,x+w,y); g.addColorStop(0,_gtRona(m,1.45)); g.addColorStop(1,_gtRona(m,1.18)); muka([[x,y],[x+u,y-v],[x+w+u,y-v],[x+w,y]],g);
    g=ctx.createLinearGradient(x,y,x+w*0.7,y+h); g.addColorStop(0,_gtRona(m,1.12)); g.addColorStop(1,_gtRona(m,0.74)); muka([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],g);
    if(o.arsir){ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip(); ctx.strokeStyle='rgba(20,22,25,.26)'; ctx.lineWidth=1.4; ctx.beginPath(); for(let q=x-h;q<x+w;q+=8){ctx.moveTo(q,y+h); ctx.lineTo(q+h,y);} ctx.stroke(); ctx.restore();}
    ctx.strokeStyle='rgba(255,255,255,.35)'; ctx.lineWidth=0.8; ctx.beginPath(); ctx.moveTo(x,y+h); ctx.lineTo(x,y); ctx.lineTo(x+w,y); ctx.lineTo(x+w,y+h); ctx.stroke();
    if(o.teks) _gtTeks(ctx,o.teks,x+w/2,y+h*(o.ty||0.5),o.uk||14,m);
  });
}
// Titik tengah muka atas balok: tempat duduk pegas atau batang di atasnya.
function _gtAtas(x,y,d){return [x+d*_GT_DX/2,y-d*_GT_DY/2];}
// Batang silinder berjari-jari r dari a ke b.
function _gtBatang(ctx,x0,y0,x1,y1,r,m){
  const L=Math.hypot(x1-x0,y1-y0); if(L<0.5) return;
  _lgAsli(ctx,()=>{ctx.globalAlpha=1; ctx.setLineDash([]); ctx.translate(x0,y0); ctx.rotate(Math.atan2(y1-y0,x1-x0)); ctx.fillStyle=_gtSilinder(ctx,0,-r,0,r,m||'baja'); ctx.fillRect(0,-r,L,2*r);});
}
// Pegas ulir dari a ke b: r jari-jari kumparan, n lilitan; belakang gelap, depan terang; kedua ujung menempel.
function _gtPegas(ctx,x0,y0,x1,y1,r,n,m,w){
  const L=Math.hypot(x1-x0,y1-y0); if(L<4) return; n=n||8; w=w||Math.max(1.8,r*0.26);
  _lgAsli(ctx,()=>{
    ctx.globalAlpha=1; ctx.setLineDash([]); ctx.translate(x0,y0); ctx.rotate(Math.atan2(y1-y0,x1-x0)); ctx.lineCap='round'; ctx.lineJoin='round';
    const K=Math.min(5,L*0.08), X=t=>K+(L-2*K)*t/n, garis=(depan,lebar,k,geser)=>{ctx.strokeStyle=_gtRona(m||'baja',k); ctx.lineWidth=lebar; ctx.beginPath();
      for(let i=0;i<n;i++){for(let j=0;j<=12;j++){const t=i+(depan?0:0.5)+j/24, y=-r*Math.cos(2*Math.PI*t)*1; const px=X(Math.min(n,t)); j?ctx.lineTo(px,y+geser):ctx.moveTo(px,y+geser);}} ctx.stroke();};
    garis(false,w,0.42,0); garis(true,w+1.2,0.3,0); garis(true,w,1,0); garis(true,w*0.35,1.65,-w*0.2);
    ctx.strokeStyle=_gtRona(m||'baja',0.9); ctx.lineWidth=w; ctx.beginPath(); ctx.moveTo(0,-r); ctx.lineTo(0,r); ctx.moveTo(0,-r); ctx.lineTo(X(0),-r); ctx.moveTo(L,-r); ctx.lineTo(L,r); ctx.moveTo(L,-r); ctx.lineTo(X(n),-r); ctx.stroke();
  });
}
// Peredam dari a (sisi tabung) ke b (sisi batang): tabung melekat di a, torak kuning terlihat lewat jendela tabung. T = panjang tabung.
function _gtPeredam(ctx,x0,y0,x1,y1,r,T,m){
  const L=Math.hypot(x1-x0,y1-y0); if(L<8) return; T=Math.min(T||L*0.55,L*0.86);
  _lgAsli(ctx,()=>{
    ctx.globalAlpha=1; ctx.setLineDash([]); ctx.translate(x0,y0); ctx.rotate(Math.atan2(y1-y0,x1-x0));
    const e=Math.min(6,T*0.14), q=r*0.62, s=Math.max(e+4,Math.min(T-10,L-T*0.92));       // letak torak: batang sepanjang 0,92 T
    ctx.fillStyle=_gtSilinder(ctx,0,-r,0,r,m||'baja'); ctx.fillRect(0,-r,T,2*r);
    ctx.fillStyle='#17181b'; ctx.fillRect(e,-q,T-2*e,2*q); ctx.fillStyle='rgba(214,150,30,.34)'; ctx.fillRect(e,-q,T-2*e,2*q);
    ctx.fillStyle=_gtSilinder(ctx,0,-r*0.24,0,r*0.24,'baja'); ctx.fillRect(s,-r*0.24,L-s,r*0.48);
    ctx.fillStyle=_gtSilinder(ctx,0,-q,0,q,'kuning'); ctx.fillRect(s-2,-q,6,2*q);
    ctx.fillStyle=_gtSilinder(ctx,0,-r,0,r,m||'baja'); ctx.fillRect(T-e,-r,e,2*r);
  });
}
// Bola berjari-jari r.
function _gtBola(ctx,x,y,r,m,teks,uk){
  _lgAsli(ctx,()=>{ctx.globalAlpha=1; ctx.setLineDash([]); const g=ctx.createRadialGradient(x-r*0.38,y-r*0.42,r*0.06,x-r*0.1,y-r*0.12,r*1.15); g.addColorStop(0,_gtRona(m,1.75)); g.addColorStop(0.3,_gtRona(m,1.08)); g.addColorStop(0.8,_gtRona(m,0.55)); g.addColorStop(1,_gtRona(m,0.32));
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fill(); if(teks) _gtTeks(ctx,teks,x,y,uk||11,m);});
}
// Cakram bubut menghadap pembaca: tebal d ke kanan atas, naf, dan lubang peringan yang ikut berputar sebesar `putar` rad.
function _gtCakram(ctx,x,y,r,o){
  o=o||{}; const m=o.m||'baja', d=o.d===undefined?r*0.3:o.d;
  _lgAsli(ctx,()=>{
    ctx.globalAlpha=1; ctx.setLineDash([]); const lap=Math.max(1,Math.ceil(d*1.2)); for(let i=lap;i>0;i--){const t=i/lap*d; ctx.fillStyle=_gtRona(m,0.36+0.16*(1-i/lap)); ctx.beginPath(); ctx.arc(x+t*_GT_DX,y-t*_GT_DY,r,0,2*Math.PI); ctx.fill();}
    const g=ctx.createLinearGradient(x-r*0.8,y-r*0.8,x+r*0.8,y+r*0.8); [[0,1.4],[0.3,0.86],[0.5,1.15],[0.72,0.68],[1,0.92]].forEach(([t,k])=>g.addColorStop(t,_gtRona(m,k))); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.4)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(x,y,r-0.7,0,2*Math.PI); ctx.stroke();
    const n=o.lubang||0; for(let i=0;i<n;i++){const a=(o.putar||0)+(i+0.5)/n*2*Math.PI, X=x+r*0.58*Math.cos(a), Y=y+r*0.58*Math.sin(a), q=r*0.13; ctx.fillStyle='#0c0c0e'; ctx.beginPath(); ctx.arc(X,Y,q,0,2*Math.PI); ctx.fill(); ctx.strokeStyle=_gtRona(m,0.45); ctx.lineWidth=1.2; ctx.beginPath(); ctx.arc(X,Y,q,0.1*Math.PI,1.1*Math.PI); ctx.stroke();}
    if(o.naf!==0){const q=r*(o.naf||0.26); ctx.fillStyle=_gtRona(m,0.42); ctx.beginPath(); ctx.arc(x+1.4,y+1.4,q,0,2*Math.PI); ctx.fill(); const h=ctx.createLinearGradient(x-q,y-q,x+q,y+q); h.addColorStop(0,_gtRona(m,1.6)); h.addColorStop(1,_gtRona(m,0.6)); ctx.fillStyle=h; ctx.beginPath(); ctx.arc(x,y,q,0,2*Math.PI); ctx.fill();}
  });
}
// Kolom atau bilah melengkung sepanjang titik [[x,y],…], tebal w.
function _gtBilah(ctx,titik,w,m){
  _lgAsli(ctx,()=>{ctx.globalAlpha=1; ctx.setLineDash([]); ctx.lineJoin='round'; ctx.lineCap='butt'; [[w,0.42,0],[w*0.72,0.95,-w*0.08],[w*0.26,1.5,-w*0.2]].forEach(([l,k,g])=>{ctx.strokeStyle=_gtRona(m||'baja',k); ctx.lineWidth=l; ctx.beginPath(); titik.forEach((p,i)=>i?ctx.lineTo(p[0]+g,p[1]+g):ctx.moveTo(p[0]+g,p[1]+g)); ctx.stroke();});});
}
// Kolom gedung berbentuk S (kedua ujung dijepit lantai) dari (x0,y0) ke (x1,y1).
function _gtKolom(ctx,x0,y0,x1,y1,w,m){const t=[]; for(let i=0;i<=12;i++){const s=i/12; t.push([x0+(x1-x0)*s*s*(3-2*s),y0+(y1-y0)*s]);} _gtBilah(ctx,t,w,m);}
// Roda: ban karet dan pelek.
function _gtRoda(ctx,x,y,r){
  _lgAsli(ctx,()=>{ctx.globalAlpha=1; ctx.setLineDash([]); ctx.fillStyle='#0d0d0f'; ctx.beginPath(); ctx.arc(x+r*0.2,y-r*0.13,r,0,2*Math.PI); ctx.fill(); const g=ctx.createRadialGradient(x-r*0.3,y-r*0.3,r*0.2,x,y,r); g.addColorStop(0,'#55585d'); g.addColorStop(1,'#1d1e21'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fill(); ctx.strokeStyle='#6b6f75'; ctx.lineWidth=0.8; ctx.stroke();});
  _gtCakram(ctx,x,y,r*0.56,{m:'putih',d:0,naf:0.3,lubang:5});
}
// Impeler: n sudu melengkung berputar di dalam rumah berjari-jari r.
function _gtKipas(ctx,x,y,r,putar,n,m){
  _lgAsli(ctx,()=>{ctx.globalAlpha=1; ctx.setLineDash([]); ctx.shadowBlur=0; const g=ctx.createRadialGradient(x-r*0.3,y-r*0.3,r*0.1,x,y,r); g.addColorStop(0,'#3a3d42'); g.addColorStop(1,'#131416'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fill();
    for(let i=0;i<n;i++){const a=putar+i/n*2*Math.PI, L=(q,b)=>[x+r*q*Math.cos(a+b),y+r*q*Math.sin(a+b)], t=[L(0.16,-0.4),L(0.55,-0.06),L(0.93,0.16),L(0.93,0.36),L(0.55,0.2),L(0.16,0.5)], k=0.75+0.55*Math.max(0,Math.cos(a+2.3)); ctx.fillStyle=_gtRona(m||'baja',k); ctx.strokeStyle=_gtRona(m||'baja',k*0.5); ctx.lineWidth=0.8; ctx.beginPath(); ctx.moveTo(...t[0]); ctx.quadraticCurveTo(...t[1],...t[2]); ctx.lineTo(...t[3]); ctx.quadraticCurveTo(...t[4],...t[5]); ctx.closePath(); ctx.fill(); ctx.stroke();}});
  _gtCakram(ctx,x,y,r*0.2,{m:'baja',d:0,naf:0});
}
// Cakram dilihat miring dari samping: elips rx × ry bertebal t pada poros mendatar.
function _gtPiring(ctx,x,y,rx,ry,t,m){
  _lgAsli(ctx,()=>{ctx.globalAlpha=1; ctx.setLineDash([]); ctx.shadowBlur=0; ctx.fillStyle=_gtSilinder(ctx,0,y-ry,0,y+ry,m); ctx.beginPath(); ctx.ellipse(x-t/2,y,rx,ry,0,Math.PI/2,1.5*Math.PI); ctx.lineTo(x+t/2,y-ry); ctx.ellipse(x+t/2,y,rx,ry,0,-Math.PI/2,Math.PI/2); ctx.closePath(); ctx.fill();
    const g=ctx.createLinearGradient(x,y-ry,x+rx,y+ry); g.addColorStop(0,_gtRona(m,1.3)); g.addColorStop(1,_gtRona(m,0.72)); ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(x+t/2,y,rx,ry,0,0,2*Math.PI); ctx.fill(); ctx.strokeStyle='rgba(255,255,255,.35)'; ctx.lineWidth=0.8; ctx.stroke();});
}
// AKHIR ALAT GETARAN KANVAS
