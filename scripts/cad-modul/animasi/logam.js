// LOGAM KANVAS — arsiran benda 3D untuk animasi dan kanvas forum (sumber: scripts/cad-modul/animasi/logam.js)
// Benda = daftar muka {p:[[x,y,z],…], n:[nx,ny,nz], m:'baja'}; _lgBenda membuang muka yang membelakangi pembaca,
// mengurutkan dari yang terjauh, lalu mengarsir menurut arah cahaya. Proyeksi: ortografis azimut az, elevasi el (derajat).
const _LG_RONA={baja:[176,182,190],gelap:[92,96,102],kuning:[255,190,30],merah:[224,72,62],tembaga:[205,120,72],biru:[92,150,205],kayu:[186,142,92],putih:[226,228,232],hitam:[38,39,42]};
function _lgProyeksi(az,el,sk,cx,cy){
  const a=az*Math.PI/180, e=el*Math.PI/180, ca=Math.cos(a), sa=Math.sin(a), ce=Math.cos(e), se=Math.sin(e);
  const P=p=>[cx+sk*(p[0]*ca-p[1]*sa), cy-sk*(p[2]*ce+(p[0]*sa+p[1]*ca)*se)];
  P.f=[-sa*ce,-ca*ce,se]; P.sk=sk;
  // cahaya utama dari kiri atas pembaca, cahaya pengisi dari kanan
  const u=[-ca*0.55-sa*0.35*ce,sa*0.55-ca*0.35*ce,0.78], v=[ca*0.8-sa*0.5,-sa*0.8-ca*0.5,0.25], N=w=>{const L=Math.hypot(...w); return w.map(x=>x/L);};
  P.l=N(u); P.l2=N(v); P.h=N([P.l[0]+P.f[0],P.l[1]+P.f[1],P.l[2]+P.f[2]]); return P;
}
const _lgDot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function _lgWarna(P,n,m,k){
  const c=_LG_RONA[m]||m||_LG_RONA.baja, d=Math.max(0,_lgDot(n,P.l)), d2=Math.max(0,_lgDot(n,P.l2)), s=Math.pow(Math.max(0,_lgDot(n,P.h)),26);
  const t=(0.2+0.92*d+0.24*d2)*(k||1), g=70*s*(k||1); return 'rgb('+c.map(x=>Math.min(255,Math.round(x*t+g))).join(',')+')';
}
// Warna logam sudah bertema: selama menggambar, pemetaan warna kanvas tema-premium dimatikan (mode 'asli').
function _lgAsli(ctx,gambar){const c=ctx.canvas, m=c.__tpMode; c.__tpMode='asli'; ctx.save(); try{gambar();} finally{ctx.restore(); c.__tpMode=m;}}
function _lgMuka(ctx,P,q){
  const pts=q.p.map(P); let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; pts.forEach(([x,y])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);});
  ctx.beginPath(); pts.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1])); ctx.closePath();
  if(q.halus){ctx.fillStyle=ctx.strokeStyle=_lgWarna(P,q.n,q.m);}      // ruas permukaan lengkung: warna rata, tanpa garis sambungan
  else{const g=ctx.createLinearGradient(x0,y0,x1*0.6+x0*0.4,y1); g.addColorStop(0,_lgWarna(P,q.n,q.m,1.07)); g.addColorStop(1,_lgWarna(P,q.n,q.m,0.87)); ctx.fillStyle=g; ctx.strokeStyle=_lgWarna(P,q.n,q.m,1.22);}
  ctx.lineJoin='round'; ctx.lineWidth=q.halus?0.9:0.7; ctx.fill(); ctx.stroke();
}
function _lgBenda(ctx,P,muka){
  _lgAsli(ctx,()=>muka.filter(q=>_lgDot(q.n,P.f)>1e-6).map(q=>[q.p.reduce((s,v)=>s+_lgDot(v,P.f),0)/q.p.length+(q.atas||0),q]).sort((a,b)=>a[0]-b[0]).forEach(([,q])=>_lgMuka(ctx,P,q)));
}
// Proyeksi yang membuat semua muka pas dan terpusat di kotak layar x0,y0–x1,y1 (skala paling besar `maks`).
function _lgMuat(muka,az,el,x0,y0,x1,y1,maks){
  const p=[].concat(...muka.map(q=>q.p)).map(_lgProyeksi(az,el,1,0,0)), X=p.map(q=>q[0]), Y=p.map(q=>q[1]), a=Math.min(...X), b=Math.max(...X), c=Math.min(...Y), d=Math.max(...Y), sk=Math.max(0.05,Math.min((x1-x0)/(b-a),(y1-y0)/(d-c),maks||1e9));
  return _lgProyeksi(az,el,sk,(x0+x1-sk*(a+b))/2,(y0+y1-sk*(c+d))/2);
}
// Bayangan lembut di bawah benda: titik = tapak benda pada lantai (model), digambar sebelum benda.
function _lgBayang(ctx,P,titik,kuat){
  const q=titik.map(P); _lgAsli(ctx,()=>{ctx.shadowColor='rgba(0,0,0,'+(kuat||0.75)+')'; ctx.shadowBlur=16; ctx.shadowOffsetX=7; ctx.shadowOffsetY=7; ctx.fillStyle='#050505';
  ctx.beginPath(); q.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1])); ctx.closePath(); ctx.fill();});
}
// ── pembentuk benda ──
// Prisma tegak: bentuk = [[x,y],…] berlawanan jarum jam; ruas yang berarah hampir sama dengan tetangganya (lengkung) digambar halus.
function _lgPrisma(bentuk,z0,z1,m,taruh){
  const T=taruh||(p=>p), O=T([0,0,0]), V=v=>T(v).map((x,i)=>x-O[i]), n=bentuk.length, out=[], arah=bentuk.map((a,i)=>{const b=bentuk[(i+1)%n]; return Math.atan2(b[1]-a[1],b[0]-a[0]);});
  const beda=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  bentuk.forEach((a,i)=>{const b=bentuk[(i+1)%n], L=Math.hypot(b[0]-a[0],b[1]-a[1]); if(L<1e-9) return;
    const halus=[(i+1)%n,(i+n-1)%n].some(j=>beda(arah[i],arah[j])<0.4&&beda(arah[i],arah[j])>1e-6)&&n>10;
    out.push({p:[[a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1],[a[0],a[1],z1]].map(T),n:V([(b[1]-a[1])/L,-(b[0]-a[0])/L,0]),m,halus});});
  out.push({p:bentuk.map(p=>T([p[0],p[1],z1])),n:V([0,0,1]),m,atas:1e3},{p:bentuk.map(p=>T([p[0],p[1],z0])).reverse(),n:V([0,0,-1]),m,atas:1e3}); return out;
}
function _lgLingkar(x,y,r,n){return Array.from({length:n||40},(_,i)=>{const t=i/(n||40)*2*Math.PI; return [x+r*Math.cos(t),y+r*Math.sin(t)];});}
function _lgKotak(x0,y0,a,b,f,miring){      // persegi a × b; f = jari-jari fillet, atau panjang chamfer bila miring
  if(!f) return [[x0,y0],[x0+a,y0],[x0+a,y0+b],[x0,y0+b]]; const o=[], k=miring?1:9;
  [[a-f,f,-1],[a-f,b-f,0],[f,b-f,1],[f,f,2]].forEach(([x,y,q])=>{for(let i=0;i<=k;i++){const t=(q+i/k)*Math.PI/2; o.push([x0+x+f*Math.cos(t),y0+y+f*Math.sin(t)]);}}); return o;
}
// Benda putar terhadap sumbu Z: profil = [[r,z],…] berlawanan jarum jam pada bidang r-z; sudut phi derajat; ruas n per putaran.
function _lgPutar(profil,phi,m,n){
  const k=Math.max(2,Math.round((n||72)*phi/360)), out=[], R=(p,t)=>[p[0]*Math.cos(t),p[0]*Math.sin(t),p[1]];
  profil.forEach((a,i)=>{const b=profil[(i+1)%profil.length], L=Math.hypot(b[0]-a[0],b[1]-a[1]); if(L<1e-9||(a[0]<1e-9&&b[0]<1e-9)) return; const nr=(b[1]-a[1])/L, nz=-(b[0]-a[0])/L;
    for(let j=0;j<k;j++){const t0=j/k*phi*Math.PI/180, t1=(j+1)/k*phi*Math.PI/180, t=(t0+t1)/2; out.push({p:[R(a,t0),R(b,t0),R(b,t1),R(a,t1)],n:[nr*Math.cos(t),nr*Math.sin(t),nz],m,halus:true});}});
  if(phi<360){const e=phi*Math.PI/180; out.push({p:profil.map(p=>R(p,0)),n:[0,-1,0],m:'kuning'},{p:profil.map(p=>R(p,e)).reverse(),n:[-Math.sin(e),Math.cos(e),0],m:'kuning'});} return out;
}
// Batang berpenampang lingkaran jari-jari r sepanjang garis pusat titik = [[x,y,z],…].
function _lgPipa(titik,r,m){
  const out=[], K=20, S=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]), X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], N=a=>{const L=Math.hypot(...a)||1; return a.map(x=>x/L);};
  let u=null; const cincin=titik.map((c,i)=>{const t=N(S(titik[Math.min(i+1,titik.length-1)],titik[Math.max(i-1,0)],-1)); if(!u) u=N(X(t,Math.abs(t[2])<0.9?[0,0,1]:[1,0,0])); u=N(S(u,t,-_lgDot(u,t))); const v=X(t,u);
    return Array.from({length:K},(_,j)=>{const q=j/K*2*Math.PI, d=u.map((x,w)=>x*Math.cos(q)+v[w]*Math.sin(q)); return [S(c,d,r),d,t];});});
  for(let i=0;i+1<cincin.length;i++) for(let j=0;j<K;j++){const a=cincin[i],b=cincin[i+1],l=(j+1)%K; out.push({p:[a[j][0],a[l][0],b[l][0],b[j][0]],n:N(S(a[j][1],a[l][1])),m,halus:true});}
  const A=cincin[0], B=cincin[cincin.length-1]; out.push({p:A.map(q=>q[0]),n:A[0][2].map(x=>-x),m},{p:B.map(q=>q[0]),n:B[0][2],m}); return out;
}
// Lubang tegak tembus dari muka z = h sampai z = 0; dipanggil sesudah bendanya digambar.
function _lgLubang(ctx,P,x,y,r,h,m){
  const c=_lgLingkar(x,y,r,48), jalur=z=>{ctx.beginPath(); c.forEach((p,i)=>{const q=P([p[0],p[1],z]); i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);}); ctx.closePath();};
  _lgAsli(ctx,()=>{jalur(h); ctx.clip(); ctx.fillStyle='#070707'; ctx.fill();
  _lgBenda(ctx,P,c.map((a,i)=>{const b=c[(i+1)%48], t=(i+0.5)/48*2*Math.PI; return {p:[[a[0],a[1],0],[b[0],b[1],0],[b[0],b[1],h],[a[0],a[1],h]],n:[-Math.cos(t),-Math.sin(t),0],m:m||'gelap',halus:true};}));
  }); _lgAsli(ctx,()=>{jalur(h); ctx.strokeStyle='rgba(20,20,22,.8)'; ctx.lineWidth=0.9; ctx.stroke();});
}
