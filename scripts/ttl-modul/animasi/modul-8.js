// ════════════════════════════════════════════════════════════
// ANIMASI MODUL 8 TEKNIK TENAGA LISTRIK — Sistem Tenaga Listrik Saluran Transmisi
// Kanvas: cvRugiTegangan, cvIsolator, cvAndongan, cvKorona
// Benda (piring isolator, menara, konduktor) diarsir dengan animasi/logam.js milik CAD (awalan _lg).
// Layar lebar memakai tata letak berdampingan; ponsel (W < 560) memakai kanvas lebih tinggi yang bertumpuk.
// ════════════════════════════════════════════════════════════
const _SQ3_8=Math.sqrt(3);
const _T8_F10="10px 'JetBrains Mono',monospace", _T8_T10="600 10px 'JetBrains Mono',monospace", _T8_T11="600 11px 'JetBrains Mono',monospace";
function _t8N(v,d){return v.toLocaleString('id-ID',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
// _ttlKanvas dengan tinggi khusus ponsel; s = layar sempit.
function _t8Kanvas(id,hPonsel){
  const cv=document.getElementById(id); if(!cv) return null;
  const L=cv.clientWidth, k=_ttlKanvas(id,L>0&&L<560?hPonsel:0); return k&&{...k,s:k.W<560};
}
function _t8Teks(ctx,t,x,y,warna,font,rata){ctx.fillStyle=warna; ctx.font=font||_T8_F10; ctx.textAlign=rata||'left'; ctx.fillText(t,x,y);}
const _t8R=v=>_t8N(v,Math.abs(v)>=1000?0:1);   // nilai besar tanpa desimal supaya muat
// Teks di atas pelat gelap, di kanan garis x; pindah ke kiri bila tidak muat sampai batas x1.
// hindar = x garis tegak lain: bila label di kanan akan memotongnya, label dipindah ke kiri garisnya sendiri.
function _t8Label(ctx,t,x,y,x0,x1,warna,hindar){
  ctx.font=_T8_T10; ctx.textAlign='left'; const w=ctx.measureText(t).width; let q=x+5; if(q+w>x1||(hindar>x&&hindar<q+w+4&&x-5-w>x0)) q=x-5-w; q=Math.max(x0+3,Math.min(q,x1-w));
  ctx.fillStyle='rgba(10,10,12,.88)'; ctx.fillRect(q-2,y-10,w+4,14); _t8Teks(ctx,t,q,y,warna,_T8_T10);
}
// Konduktor atau kawat berbayang sepanjang titik-titik layar: sisi gelap, badan, dan kilap atas.
function _t8Kawat(ctx,titik,lebar,rona){
  const w=rona||['#7a5200','#ffbe1e','rgba(255,244,205,.85)'];
  _lgAsli(ctx,()=>{ctx.lineCap='round'; ctx.lineJoin='round'; [[lebar+1.6,w[0],0.6],[lebar,w[1],0],[lebar*0.3,w[2],-lebar*0.22]].forEach(([l,c,dy])=>{ctx.lineWidth=l; ctx.strokeStyle=c; ctx.beginPath(); titik.forEach(([x,y],i)=>i?ctx.lineTo(x,y+dy):ctx.moveTo(x,y+dy)); ctx.stroke();});});
}
// Satu piring isolator (mm, titik gantung z = 0): tudung logam, cangkang, pasak.
const _T8_CANGKANG=[[0,-108],[60,-100],[92,-112],[127,-104],[112,-84],[72,-69],[50,-66],[0,-66]], _T8_TUDUNG=[[0,-70],[49,-70],[49,-46],[27,-22],[20,0],[0,0]], _T8_PASAK=[[0,-146],[10,-146],[10,-104],[0,-104]];
function _t8Piring(ctx,x,y,sk,warna){
  const P=_lgProyeksi(0,14,sk,x,y); _lgBenda(ctx,P,_lgPutar(_T8_PASAK,360,'baja',14)); _lgBenda(ctx,P,_lgPutar(_T8_CANGKANG,360,warna,32)); _lgBenda(ctx,P,_lgPutar(_T8_TUDUNG,360,'gelap',20));
}
// Menara kisi dari samping: tanah yt, titik gantung konduktor yg, m = satuan layar per meter tegak.
function _t8Menara(ctx,x,yt,yg,m){
  const H=(yt-yg)/m, puncak=H+1.7+9, z=H+1.7-1.6, lebar=h=>(h<z?2.4-(2.4-0.8)*h/z:h<H+7.3?0.8:0.8*(puncak-h)/(puncak-H-7.3)), Q=(s,h)=>[x+s*lebar(h)*m,yt-h*m], tk=[0]; let l=0;
  while(l<z-1.5){l=Math.min(z,l+Math.max(1.6,2.2*lebar(l))); tk.push(l);} for(l=z+1.7;l<=H+7.3;l+=1.7) tk.push(l);
  _lgAsli(ctx,()=>{
    const garis=(a,b,w,c)=>{ctx.strokeStyle=c; ctx.lineWidth=w; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke();}; ctx.lineCap='round';
    for(let i=0;i+1<tk.length;i++){garis(Q(-1,tk[i]),Q(1,tk[i+1]),1,'#8f949b'); garis(Q(1,tk[i]),Q(-1,tk[i+1]),1,'#6d7177'); garis(Q(-1,tk[i+1]),Q(1,tk[i+1]),1,'#a2a7ad');}
    const naik=s=>{ctx.beginPath(); [0,z,H+7.3,puncak].forEach((h,i)=>{const q=Q(s,h); i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);}); ctx.stroke();};
    ctx.lineWidth=2.2; ctx.strokeStyle='#d3d7dc'; naik(-1); ctx.strokeStyle='#878c93'; naik(1);
    garis([x-1.3*m,yg-1.7*m],[x+1.3*m,yg-1.7*m],3,'#c3c7cc');
    for(let i=0;i<6;i++){const y=yg-1.7*m*(1-(i+0.6)/6.4); ctx.fillStyle=i%2?'#b9b6ae':'#dedbd3'; ctx.beginPath(); ctx.ellipse(x,y,Math.max(2,0.42*m),Math.max(0.8,0.13*m),0,0,2*Math.PI); ctx.fill();}
  });
}

// ── ANIMASI 4 — Rugi daya terhadap tingkat tegangan ──
let _rtFrame=0;
function toggleRugiTegangan(){_ttlToggle('rugitegangan','btnRugiTegangan',drawRugiTegangan);}
window.toggleRugiTegangan=toggleRugiTegangan;
function drawRugiTegangan(){
  const k=_t8Kanvas('cvRugiTegangan',300); if(!k) return; const {ctx,W,H,s}=k;
  const P=_ttlNilai('sl_rt_p',300), L=_ttlNilai('sl_rt_l',120), r=_ttlNilai('sl_rt_r',0.08), pf=_ttlNilai('sl_rt_pf',0.9);
  _ttlTulis('v_rt_p',_t8N(P)); _ttlTulis('v_rt_l',_t8N(L)); _ttlTulis('v_rt_r',_t8N(r,3)); _ttlTulis('v_rt_pf',_t8N(pf,2));
  const R=r*L, tingkat=[[70,'rgba(239,68,68,.85)'],[150,'rgba(255,179,0,.85)'],[275,'rgba(0,229,255,.85)'],[500,'rgba(0,224,158,.85)']];
  const hasil=tingkat.map(([V,c])=>{const I=P*1e6/(_SQ3_8*V*1e3*pf); const loss=3*I*I*R/1e6; return {V,c,I,loss,eta:P/(P+loss)*100};});
  const maks=Math.max(...hasil.map(h=>Math.min(h.loss,P*1.5)))*1.15||1, fase=Math.min(1,(_rtFrame%120)/60), rona=h=>h.loss>0.1*P?'rgba(239,68,68,.85)':h.c;
  if(s){                                                   // ponsel: batang mendatar, keterangan di bawah tiap batang
    _t8Teks(ctx,'R = '+_t8N(R,2)+' Ω per fasa',10,18,'rgba(148,163,184,.9)'); _t8Teks(ctx,'merah = rugi > 10 % daya',10,33,'rgba(148,163,184,.9)');
    hasil.forEach((h,i)=>{const y=48+i*62, w=Math.max(2,Math.min(h.loss,P*1.5)/maks*(W-72)*fase); _t8Teks(ctx,h.V+' kV',10,y+17,'#e2e8f0',_T8_T10); ctx.fillStyle=rona(h); ctx.fillRect(58,y,w,24);
      _t8Teks(ctx,_t8R(h.loss)+' MW ('+_t8R(h.loss/P*100)+' %)',58,y+37,'#e2e8f0',_T8_T10); _t8Teks(ctx,'I = '+_t8N(h.I)+' A · η '+_t8N(h.eta,1)+' %',58,y+50,'rgba(148,163,184,.9)');});
  }else{
    const padL=84,padR=24,padT=42,padB=40,plotW=W-padL-padR,plotH=H-padT-padB,bw=plotW/4*0.6;
    for(let i=0;i<=4;i++){const v=maks*i/4, y=padT+plotH-v/maks*plotH; _ttlGaris(ctx,padL,y,padL+plotW,y,'rgba(148,163,184,.12)',1); _t8Teks(ctx,_t8N(v,1)+' MW',padL-6,y+4,'rgba(148,163,184,.7)',_T8_F10,'right');}
    hasil.forEach((h,i)=>{
      const x=padL+plotW/4*(i+0.5)-bw/2, val=Math.min(h.loss,P*1.5), hh=val/maks*plotH*fase; ctx.fillStyle=rona(h); ctx.fillRect(x,padT+plotH-hh,bw,hh);
      _t8Teks(ctx,_t8R(h.loss)+' MW ('+_t8R(h.loss/P*100)+' %)',x+bw/2,padT+plotH-hh-6,'#e2e8f0',W<700?_T8_T10:_T8_T11,'center');
      _t8Teks(ctx,h.V+' kV',x+bw/2,padT+plotH+14,'rgba(148,163,184,.9)',_T8_F10,'center'); _t8Teks(ctx,'I = '+_t8N(h.I)+' A'+(W<700?'':' · η '+_t8N(h.eta,1)+' %'),x+bw/2,padT+plotH+27,'rgba(148,163,184,.9)',_T8_F10,'center');
    });
    _t8Teks(ctx,'R = '+_t8N(R,2)+' Ω per fasa; merah = rugi > 10 % daya',padL,18,'rgba(148,163,184,.9)');
  }
  _ttlTulis('rugiTeganganInfo',hasil.map(h=>h.V+' kV: I = '+_t8N(h.I,1)+' A, rugi = '+_t8N(h.loss,2)+' MW ('+_t8N(h.loss/P*100,2)+' %)').join('   |   ')+'   |   rugi ∝ 1/V²: 150→500 kV membagi rugi '+_t8N((500/150)**2,1)+' kali');
  if(_ttlJalan('rugitegangan')){_rtFrame++; requestAnimationFrame(drawRugiTegangan);}
}

// ── ANIMASI 1 — Distribusi tegangan pada rentengan isolator ──
let _isFrame=0;
function toggleIsolator(){_ttlToggle('isolator','btnIsolator',drawIsolator);}
window.toggleIsolator=toggleIsolator;
function drawIsolator(){
  const k=_t8Kanvas('cvIsolator',556); if(!k) return; const {ctx,W,H,s}=k;
  const n=Math.round(_ttlNilai('sl_is_n',5)), kk=_ttlNilai('sl_is_k',0.11), VL=_ttlNilai('sl_is_v',150);
  _ttlTulis('v_is_n',_t8N(n)); _ttlTulis('v_is_k',_t8N(kk,2)); _ttlTulis('v_is_v',_t8N(VL));
  // bentuk baku: V_{m+1} = (1+k)V_m + k Σ_{j=1}^{m-1} V_j
  const V=[1]; for(let m=1;m<n;m++){let j0=0; for(let j=0;j<m-1;j++) j0+=V[j]; V.push((1+kk)*V[m-1]+kk*j0);}
  const tot=V.reduce((a,b)=>a+b,0), Vfasa=VL/_SQ3_8, sk=Vfasa/tot;
  const volt=V.map(v=>v*sk), vmax=Math.max(...volt), eff=Vfasa/(n*vmax)*100;
  // rentengan di kiri (menara di atas, konduktor di bawah)
  const x0=s?46:80, yTop=26, tinggi=(s?300:H)-60, dy=tinggi/n, kp=Math.min(30/127,dy/150), fase=(Math.sin(_isFrame*0.05)+1)/2;
  _t8Teks(ctx,'lengan menara',s?6:x0,yTop-10,'rgba(148,163,184,.9)',_T8_F10,s?'left':'center');
  _lgAsli(ctx,()=>{const g=ctx.createLinearGradient(0,yTop-4,0,yTop+4); g.addColorStop(0,'#dfe2e6'); g.addColorStop(1,'#6f747b'); ctx.fillStyle=g; ctx.fillRect(x0-40,yTop-4,80,8); ctx.strokeStyle='#8c9198'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(x0,yTop+4); ctx.lineTo(x0,yTop+tinggi); ctx.stroke();});
  _t8Kawat(ctx,[[x0-24,yTop+tinggi+2],[x0+24,yTop+tinggi+2]],6);
  for(let i=0;i<n;i++){
    const y=yTop+dy*(i+0.5), idx=i, rel=volt[idx]/vmax, q=rel*rel*(0.8+0.2*fase*rel);      // makin merah = makin terbebani
    _t8Piring(ctx,x0,y-80*kp,kp,[196+34*q,194-126*q,188-130*q]);
    _t8Teks(ctx,'piring '+(idx+1)+': '+_t8N(volt[idx],2)+' kV ('+_t8N(volt[idx]/Vfasa*100,1)+' %)',x0+40,y+4,'#e2e8f0',_T8_T10);
  }
  _t8Teks(ctx,'konduktor '+VL+' kV'+(s?'':' (fasa '+_t8N(Vfasa,1)+' kV)'),x0+(s?40:34),yTop+tinggi+(s?10:14),'rgba(255,179,0,.95)',_T8_F10);
  // batang distribusi di kanan (ponsel: di bawah)
  const bx=s?14:Math.max(x0+290,W*0.52), bw2=W-bx-14, by=s?372:58, bh=(s?H-26:H-26)-by, wb=bw2/n*0.7, d=bw2/n<34?0:1;
  if(s){_t8Teks(ctx,'Tegangan tiap piring (kV)',14,by-48,'rgba(148,163,184,.85)',_T8_T10); _t8Teks(ctx,'piring 1 = terdekat menara',14,by-34,'rgba(148,163,184,.85)',_T8_F10);}
  else _t8Teks(ctx,(W<760?'kV':'Tegangan')+' tiap piring'+(W<760?'':' (kV)')+' · piring 1 = terdekat menara',W<760?W-8:bx+bw2/2,16,'rgba(148,163,184,.85)',W<760?_T8_T10:_T8_T11,W<760?'right':'center');
  const yr=by+bh-Vfasa/n/vmax*bh;
  for(let i=0;i<n;i++){const idx=i, hh=volt[idx]/vmax*bh, x=bx+bw2/n*(i+0.5)-wb/2; ctx.fillStyle=idx===n-1?'rgba(239,68,68,.85)':'rgba(0,229,255,.8)'; ctx.fillRect(x,by+bh-hh,wb,hh);
    const yt=by+bh-hh-4; _t8Teks(ctx,_t8N(volt[idx],d),x+wb/2,Math.abs(yt-3-yr)<9?yr-5:yt,'#e2e8f0',_T8_F10,'center'); _t8Teks(ctx,'#'+(idx+1),x+wb/2,by+bh+13,'rgba(148,163,184,.85)',_T8_F10,'center');}
  _ttlGaris(ctx,bx,yr,bx+bw2,yr,'rgba(0,224,158,.9)',1.4,[5,4]);
  const xl=s?14:bx+bw2/2-72, yl=by-(s?20:26); _ttlGaris(ctx,xl,yl-4,xl+22,yl-4,'rgba(0,224,158,.9)',1.4,[5,4]); _t8Teks(ctx,'rata-rata '+_t8N(Vfasa/n,2)+' kV',xl+28,yl,'rgba(0,224,158,.95)');
  _ttlTulis('isolatorInfo','n = '+n+', k = '+_t8N(kk,2)+': tegangan piring (dari konduktor) = '+volt.slice().reverse().map(v=>_t8N(v,2)).join(' / ')+' kV;  piring terdekat konduktor memikul '+_t8N(vmax,2)+' kV ('+_t8N(vmax/(Vfasa/n),2)+'× rata-rata)   |   efisiensi rentengan = V/(n·V<sub>maks</sub>) = '+_t8N(eff,2)+' %   |   k → 0 (cincin perata, grading) membuat distribusi merata');
  if(_ttlJalan('isolator')){_isFrame++; requestAnimationFrame(drawIsolator);}
}

// ── ANIMASI 2 — Andongan, gaya tarik, dan jarak bebas ──
let _anFrame=0;
function toggleAndongan(){_ttlToggle('andongan','btnAndongan',drawAndongan);}
window.toggleAndongan=toggleAndongan;
function drawAndongan(){
  const k=_t8Kanvas('cvAndongan',300); if(!k) return; const {ctx,W,H,s}=k;
  const L=_ttlNilai('sl_an_l',350), w=_ttlNilai('sl_an_w',9), T=_ttlNilai('sl_an_t',25), Hm=_ttlNilai('sl_an_h',30), Tk=_ttlNilai('sl_an_suhu',30);
  _ttlTulis('v_an_l',_t8N(L)); _ttlTulis('v_an_w',_t8N(w,1)); _ttlTulis('v_an_t',_t8N(T,1)); _ttlTulis('v_an_h',_t8N(Hm)); _ttlTulis('v_an_suhu',_t8N(Tk));
  // pendekatan: tarik turun 4 kN dari 30 ke 75 °C (25 → 21 kN, sama dengan tabel dan Gambar 5), tidak kurang dari 30 % T
  const Tef=Math.max(T*0.3,T-4/45*(Tk-30));
  const S=w*L*L/(8*Tef*1000), bebas=Hm-S;
  const padL=s?30:46,padR=padL,padT=s?44:30,padB=24,plotW=W-padL-padR,plotH=H-padT-padB;
  const skY=plotH/Math.max(Hm+10.7,Math.min(S,Hm)+10.7);
  const X=x=>padL+x/L*plotW, Y=h=>padT+plotH-h*skY;
  _lgAsli(ctx,()=>{const g=ctx.createLinearGradient(0,Y(0),0,H); g.addColorStop(0,'#4b4c4f'); g.addColorStop(1,'#1b1b1d'); ctx.fillStyle=g; ctx.fillRect(0,Y(0),W,H-Y(0)); ctx.fillStyle='#8a8c90'; ctx.fillRect(0,Y(0)-1,W,1.4);});
  ctx.save(); ctx.beginPath(); ctx.rect(0,0,W,Y(0)); ctx.clip();         // konduktor yang menyentuh tanah tidak digambar di bawahnya
  _t8Kawat(ctx,Array.from({length:81},(_,i)=>{const u=i/80; return [X(L*u),Y(Hm-4*S*u*(1-u))];}),2.6); ctx.restore();
  [0,L].forEach(x=>_t8Menara(ctx,X(x),Y(0),Y(Hm),skY));
  _ttlGaris(ctx,X(L/2),Y(Hm),X(L/2),Y(Math.max(0,Hm-S)),'rgba(0,229,255,.9)',1.5,[4,3]); if(bebas>0) _ttlGaris(ctx,X(L/2),Y(Hm-S),X(L/2),Y(0),'rgba(0,224,158,.9)',1.5,[4,3]);
  const y1=Math.min(Y(Hm-S/2)+4,Y(Math.max(0,bebas))-12,Y(0)-26), y2=Math.max(y1+20,Math.min(Y(0)-6,Y(Math.max(0,bebas)/2)+4)), bahaya=s&&bebas<8.5;
  _t8Label(ctx,'S = '+_t8N(S,2)+' m',X(L/2),Math.max(padT+8,y1),0,W-padR-2.6*skY,'rgba(0,229,255,.95)');
  _t8Label(ctx,(s?'bebas ':'jarak bebas ')+_t8N(bebas,2)+' m'+(bebas<8.5?' ⚠ < 8,5 m':''),X(L/2)-(bahaya?80:0),Math.min(Y(0)-6,y2),0,W-padR-(bahaya?0:2.6*skY),bebas<8.5?'rgba(239,68,68,.95)':'rgba(0,224,158,.95)');
  if(s){_t8Teks(ctx,'gawang '+_t8N(L)+' m',W/2,16,'rgba(148,163,184,.9)',_T8_F10,'center'); _t8Teks(ctx,'T efektif '+_t8N(Tef,1)+' kN pada '+Tk+' °C',W/2,31,'rgba(148,163,184,.9)',_T8_F10,'center');}
  else _t8Teks(ctx,'gawang '+_t8N(L)+' m · T efektif '+_t8N(Tef,1)+' kN pada '+Tk+' °C',W/2,18,'rgba(148,163,184,.9)',_T8_F10,'center');
  // titik bergerak sepanjang konduktor
  const p=(_anFrame*0.01)%1, yy=Hm-4*S*p*(1-p); if(yy>0){ctx.fillStyle='#00e5ff'; ctx.beginPath(); ctx.arc(X(L*p),Y(yy),4,0,Math.PI*2); ctx.fill();}
  _ttlTulis('andonganInfo','S = wL²/(8T) = '+_t8N(w,1)+'×'+L+'²/(8×'+_t8N(Tef*1000)+') = '+_t8N(S,3)+' m; panjang konduktor ≈ L + 8S²/(3L) = '+_t8N(L+8*S*S/(3*L),2)+' m   |   jarak bebas = '+Hm+' − '+_t8N(S,2)+' = '+_t8N(bebas,2)+' m (minimum SUTT 150 kV 8,5 m di lapangan terbuka)   |   suhu naik → konduktor memuai → T turun → S bertambah');
  if(_ttlJalan('andongan')){_anFrame++; requestAnimationFrame(drawAndongan);}
}

// ── ANIMASI 3 — Korona: tegangan kritis dan rugi Peek ──
let _koFrame=0;
function toggleKorona(){_ttlToggle('korona','btnKorona',drawKorona);}
window.toggleKorona=toggleKorona;
function drawKorona(){
  const k=_t8Kanvas('cvKorona',380); if(!k) return; const {ctx,W,H,s}=k;
  const r=_ttlNilai('sl_ko_r',1.05), D=_ttlNilai('sl_ko_d',500), m=_ttlNilai('sl_ko_m',0.87), VL=_ttlNilai('sl_ko_v',150), nb=Math.round(_ttlNilai('sl_ko_n',1));
  _ttlTulis('v_ko_r',_t8N(r,2)); _ttlTulis('v_ko_d',_t8N(D)); _ttlTulis('v_ko_m',_t8N(m,2)); _ttlTulis('v_ko_v',_t8N(VL)); _ttlTulis('v_ko_n',_t8N(nb));
  // konduktor berkas: r_eq = (n·r·a^(n-1))^(1/n), a = s/(2·sin(π/n)), s = 40 cm; V_c dari gradien permukaan terbesar
  const lingkar=nb===1?1:40/(2*Math.sin(Math.PI/nb)), req=nb===1?r:Math.pow(nb*r*Math.pow(lingkar,nb-1),1/nb), pusat=1+(nb-1)*r/lingkar;
  const Vc=21.1*m*nb*r*Math.log(D/req)/pusat, Vf=VL/_SQ3_8;
  const rugi=V=>V>Vc?241*75*Math.sqrt(req/D)*(V-Vc)*(V-Vc)*1e-5:0;   // kW/km/fasa
  const padL=s?46:84,padR=s?20:170,padT=s?116:26,padB=34,plotW=W-padL-padR,plotH=H-padT-padB;
  const Vmax=Math.max(Vf*1.3,Vc*1.4,100), X=v=>padL+v/Vmax*plotW, Pm=Math.max(rugi(Vmax),1), Y=p=>padT+plotH-p/Pm*plotH, tik=s?(Vmax<1000?3:2):5;
  _ttlGaris(ctx,padL,padT,padL,padT+plotH,'rgba(148,163,184,.45)',1.2); _ttlGaris(ctx,padL,padT+plotH,padL+plotW,padT+plotH,'rgba(148,163,184,.45)',1.2);
  for(let i=0;i<=tik;i++) _t8Teks(ctx,_t8N(Vmax*i/tik)+' kV',X(Vmax*i/tik),padT+plotH+16,'rgba(148,163,184,.7)',_T8_F10,s&&i===tik?'right':'center');
  if(s) _t8Teks(ctx,'kW/km',4,padT-8,'rgba(148,163,184,.7)');
  for(let i=1;i<=4;i++) _t8Teks(ctx,_t8R(Pm*i/4)+(s?'':' kW/km'),padL-4,Y(Pm*i/4)+4,'rgba(148,163,184,.7)',_T8_F10,'right');
  ctx.strokeStyle='rgba(236,72,153,.95)'; ctx.lineWidth=2.4; ctx.beginPath(); for(let i=0;i<=200;i++){const v=Vmax*i/200; i?ctx.lineTo(X(v),Y(rugi(v))):ctx.moveTo(X(v),Y(rugi(v)));} ctx.stroke();
  const a=0.5+0.5*Math.sin(_koFrame*0.1), lewat=Vf>Vc;
  _ttlGaris(ctx,X(Vc),padT,X(Vc),padT+plotH,'rgba(255,179,0,.9)',1.5,[5,4]);
  _ttlGaris(ctx,X(Vf),padT,X(Vf),padT+plotH,lewat?'rgba(239,68,68,'+a.toFixed(2)+')':'rgba(0,224,158,.9)',2);
  _t8Label(ctx,'V<sub>c</sub> = '+_t8N(Vc,1)+' kV',X(Vc),padT+14,padL,padL+plotW,'rgba(255,179,0,.95)',X(Vf));
  const tf='V<sub>fasa</sub> = '+_t8N(Vf,1)+' kV'+(lewat?' ⚠ KORONA':' aman'), wf=lewat?'rgba(239,68,68,.95)':'rgba(0,224,158,.95)';
  if(s) _t8Label(ctx,tf,X(Vf),padT+34,padL,padL+plotW,wf,X(Vc)); else _t8Teks(ctx,tf,X(Vf),padT-9,wf,_T8_T10,'center');   // layar lebar: di atas bidang grafik, bebas dari garis dan kurva
  // berkas dilihat dari ujung: penampang ACSR berbayang, bingkai pemisah, dan pendar korona
  const cx=s?70:W-80, cy=s?54:H/2-14, R=nb>1?26:0, q=Array.from({length:nb},(_,i)=>{const t=2*Math.PI*i/nb+(nb===4?Math.PI/4:nb===3?-Math.PI/2:0); return [cx+R*Math.cos(t),cy+R*Math.sin(t)];});
  _lgAsli(ctx,()=>{
    if(nb>1){ctx.strokeStyle='#54575c'; ctx.lineWidth=4; ctx.beginPath(); q.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath(); ctx.stroke();}
    q.forEach(([x,y])=>{
      if(lewat){const g=ctx.createRadialGradient(x,y,8,x,y,16+7*a); g.addColorStop(0,'rgba(178,140,255,'+(0.45+0.4*a).toFixed(2)+')'); g.addColorStop(1,'rgba(140,90,255,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,16+7*a,0,2*Math.PI); ctx.fill();}
      const bulat=(u,v,w,c)=>{const g=ctx.createRadialGradient(u-w*0.35,v-w*0.4,w*0.1,u,v,w); g.addColorStop(0,c[0]); g.addColorStop(1,c[1]); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(u,v,w,0,2*Math.PI); ctx.fill();};
      bulat(x,y,10,['#3a3b3e','#1f2022']); for(let j=0;j<12;j++){const t=j/12*2*Math.PI; bulat(x+7.8*Math.cos(t),y+7.8*Math.sin(t),2,['#ffffff','#8d9197']);} for(let j=0;j<7;j++){const t=j/7*2*Math.PI; bulat(x+4*Math.cos(t),y+4*Math.sin(t),1.8,['#f0f1f3','#84888e']);} bulat(x,y,2,['#8f939a','#45484d']);
    });
  });
  if(s){_t8Teks(ctx,'berkas '+nb+'×',cx+56,cy-2,'rgba(148,163,184,.9)'); _t8Teks(ctx,'r<sub>eq</sub> = '+_t8N(req,2)+' cm',cx+56,cy+14,'rgba(148,163,184,.9)');}
  else{_t8Teks(ctx,'berkas '+nb+'×',cx,cy+62,'rgba(148,163,184,.9)',_T8_F10,'center'); _t8Teks(ctx,'r<sub>eq</sub> = '+_t8N(req,2)+' cm',cx,cy+77,'rgba(148,163,184,.9)',_T8_F10,'center');}
  _ttlTulis('koronaInfo','r<sub>eq</sub> = '+_t8N(req,3)+' cm ('+nb+' sub-konduktor); V<sub>c</sub> = '+(nb===1?'21,1·m·δ·r·ln(D/r)':'21,1·m·δ·n·r·ln(D/r<sub>eq</sub>)/(1 + (n − 1)·r/a)')+' = '+_t8N(Vc,2)+' kV fasa = '+_t8N(Vc*_SQ3_8,1)+' kV antar-saluran   |   V<sub>fasa</sub> '+_t8N(Vf,2)+' kV → '+(lewat?'rugi korona ≈ '+_t8N(rugi(Vf),3)+' kW/km/fasa (Peek, cuaca cerah; hujan bisa ×5–10)':'di bawah V<sub>c</sub>: tanpa korona (cuaca cerah)')+'   |   gradien permukaan ≈ '+_t8N(Vf*pusat/(nb*r*Math.log(D/req)),2)+' kV/cm rms (kritis ≈ 21,1·m)');
  if(_ttlJalan('korona')){_koFrame++; requestAnimationFrame(drawKorona);}
}

_TTL_DAFTAR.push(['cvRugiTegangan',()=>drawRugiTegangan(),'rugitegangan',['sl_rt_p','sl_rt_l','sl_rt_r','sl_rt_pf']]);
_TTL_DAFTAR.push(['cvIsolator',()=>drawIsolator(),'isolator',['sl_is_n','sl_is_k','sl_is_v']]);
_TTL_DAFTAR.push(['cvAndongan',()=>drawAndongan(),'andongan',['sl_an_l','sl_an_w','sl_an_t','sl_an_h','sl_an_suhu']]);
_TTL_DAFTAR.push(['cvKorona',()=>drawKorona(),'korona',['sl_ko_r','sl_ko_d','sl_ko_m','sl_ko_v','sl_ko_n']]);
_ttlMulai();
