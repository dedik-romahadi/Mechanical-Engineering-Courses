// ALAT KANVAS — benda berarsir untuk ikon animasi aplikasi (sumber: scripts/model-3d/alat-kanvas.js; dipasang scripts/model-3d/logam-halaman.mjs)
// Semua ikon digambar di kotak ±90 × ±115 berpusat di (cx, cy) dengan skala s; gerak v dan t berasal dari rumus halaman.
// Model: x ke kanan, y menjauhi pembaca, z ke atas. Membutuhkan LOGAM KANVAS (_lg*).
const _akS=lebar=>Math.min(1.15,lebar/190);
const _akP=(cx,cy,s,az,el)=>_lgProyeksi(az===undefined?20:az,el===undefined?14:el,s,cx,cy);
const _akKotak=(x,y,z,a,b,c,m,f)=>_lgPrisma(_lgKotak(x,y,a,b,f||0),z,z+c,m);
function _akTaruh(muka,x,y,z){return muka.map(q=>({...q,p:q.p.map(p=>[p[0]+x,p[1]+y,p[2]+z])}));}
function _akPutarY(muka,a){const c=Math.cos(a),s=Math.sin(a),R=p=>[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c]; return muka.map(q=>({...q,p:q.p.map(R),n:R(q.n)}));}      // searah jarum jam dilihat dari depan
// cakram bersumbu y (menghadap pembaca), jari-jari r, tebal b, pusat (x, y, z)
const _akCakram=(x,y,z,r,b,m,n)=>_lgPrisma(_lgLingkar(0,0,r,n||36),0,b,m,p=>[x+p[0],y-p[2],z+p[1]]);
function _akGaris(ctx,P,ttk,w,l){const q=ttk.map(P); ctx.beginPath(); q.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1])); ctx.strokeStyle=w; ctx.lineWidth=l; ctx.stroke();}
// Pegas ulir antara titik a dan b: bagian belakang digambar dahulu, lalu bagian depan yang mengilap.
function _akPegas(ctx,P,a,b,R,d,n){
  const D=b.map((x,i)=>x-a[i]), L=Math.hypot(...D)||1, t=D.map(x=>x/L), u=Math.abs(t[2])>0.9?[1,0,0]:[0,0,1], v=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]], N=n*16, q=[];
  for(let i=0;i<=N;i++){const k=i/N, f=k*n*2*Math.PI, c=Math.cos(f)*R, s=Math.sin(f)*R; q.push([0,1,2].map(j=>a[j]+D[j]*k+u[j]*c+v[j]*s));}
  const muka=i=>{const k=i/N*n*2*Math.PI; return (u[0]*Math.cos(k)+v[0]*Math.sin(k))*P.f[0]+(u[1]*Math.cos(k)+v[1]*Math.sin(k))*P.f[1]+(u[2]*Math.cos(k)+v[2]*Math.sin(k))*P.f[2];};
  _lgAsli(ctx,()=>{ctx.lineCap='round'; ctx.lineJoin='round'; for(const depan of [false,true]) for(const [w,l] of depan?[['#3a3d42',1.25],['#a9afb7',0.85],['#eef1f4',0.28]]:[['#24262a',1.2],['#63686f',0.8]]){
    ctx.strokeStyle=w; ctx.lineWidth=d*l*P.sk; ctx.beginPath(); let aktif=false; for(let i=0;i<=N;i++){const ada=(muka(i)>=-0.02)===depan; const c=P(q[i]); if(ada){aktif?ctx.lineTo(c[0],c[1]):ctx.moveTo(c[0],c[1]);} aktif=ada;} ctx.stroke();}});
}
function _akTeks(ctx,P,p,teks,w,uk){_lgAsli(ctx,()=>{const q=P(p); ctx.fillStyle=w||'#0a0a0a'; ctx.font='bold '+Math.max(8,Math.round((uk||13)*P.sk))+'px JetBrains Mono, monospace'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(teks,q[0],q[1]);});}
function _akPanah(ctx,a,b,w,l){_lgAsli(ctx,()=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1]); if(d<2) return; const u=[(b[0]-a[0])/d,(b[1]-a[1])/d], k=Math.min(9,d*0.6); ctx.strokeStyle=ctx.fillStyle=w; ctx.lineWidth=l||2; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0]-u[0]*k*0.8,b[1]-u[1]*k*0.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(b[0],b[1]); ctx.lineTo(b[0]-u[0]*k-u[1]*k*0.45,b[1]-u[1]*k+u[0]*k*0.45); ctx.lineTo(b[0]-u[0]*k+u[1]*k*0.45,b[1]-u[1]*k-u[0]*k*0.45); ctx.closePath(); ctx.fill();});}

// Massa menggantung pada pegas (dan peredam); v = simpangan ke bawah, −1..1.
function _akMassaGantung(ctx,cx,cy,s,v,redam){
  const P=_akP(cx,cy,s), zm=22-34*v, x1=redam?-24:0;
  _lgBenda(ctx,P,_akKotak(-62,-18,98,124,36,10,'gelap',4)); if(redam) _lgBenda(ctx,P,_lgPipa([[24,0,98],[24,0,60]],3,'baja').concat(_lgPipa([[24,0,zm],[24,0,Math.max(zm+4,34)]],3,'baja')));
  _akPegas(ctx,P,[x1,0,97],[x1,0,zm],redam?11:14,3.4,8);
  if(redam){_lgBenda(ctx,P,_lgPipa([[24,0,zm],[24,0,zm+30]],2.6,'baja')); _lgBenda(ctx,P,_lgPipa([[24,0,64],[24,0,64-44]].map(q=>[q[0],q[1],q[2]+22]),8,'gelap'));}
  _lgBenda(ctx,P,_akKotak(-34,-20,zm-46,68,40,46,'kuning',4)); _akTeks(ctx,P,[0,-21,zm-23],'m','#1a1400',17);
}
// Bandul: a = sudut simpangan (rad, positif ke kanan).
function _akBandul(ctx,cx,cy,s,a,maks){
  const P=_akP(cx,cy,s,14,10), L=138, z0=88, x=L*Math.sin(a), z=z0-L*Math.cos(a);
  _lgBenda(ctx,P,_akKotak(-46,-14,z0+6,92,28,9,'gelap',4)); _lgBenda(ctx,P,_akKotak(-9,-7,z0-6,18,14,13,'baja',2));
  _lgAsli(ctx,()=>{ctx.setLineDash([4,5]); const q=[]; for(let i=-12;i<=12;i++){const b=i/12*(maks||0.6); q.push([L*Math.sin(b),0,z0-L*Math.cos(b)]);} _akGaris(ctx,P,q,'rgba(200,204,210,.4)',1.2);});
  _lgBenda(ctx,P,_lgPipa([[0,0,z0],[x*0.88,0,z0-(z0-z)*0.88]],2.2,'baja')); _lgBenda(ctx,P,_akCakram(0,8,z0,6,16,'tembaga'));
  const c=P([x,0,z]), r=17*s; _lgAsli(ctx,()=>{const g=ctx.createRadialGradient(c[0]-r*0.4,c[1]-r*0.45,r*0.08,c[0],c[1],r); g.addColorStop(0,'#fff3c4'); g.addColorStop(0.35,'#ffc21f'); g.addColorStop(1,'#7c5200'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(c[0],c[1],r,0,7); ctx.fill();});
}
// Gedung bertingkat yang bergoyang: g = geseran puncak (satuan gambar).
function _akGedung(ctx,cx,cy,s,g,tanah){
  const P=_akP(cx,cy,s,24,16), n=6, h=28, z0=-92, dx=k=>g*(k/n)*(0.35+0.65*k/n)+(tanah||0);
  _lgBenda(ctx,P,_akKotak(-62+(tanah||0),-34,z0-9,124,68,9,'gelap',3));
  for(let k=0;k<n;k++){const a=dx(k), b=dx(k+1), z=z0+k*h, dl=(p)=>[p[0]+a+(b-a)*(p[2]-z)/h,p[1],p[2]], M=(q)=>q.map(f=>({...f,p:f.p.map(dl)}));
    _lgBenda(ctx,P,M([].concat(...[[-30,14],[24,14],[-30,-20],[24,-20]].map(([x,y])=>_akKotak(x,y,z,6,6,h-5,'baja')))));
    _lgBenda(ctx,P,M(_akKotak(-22,-14,z,44,24,h-6,[74,92,110]))); _lgAsli(ctx,()=>{for(let w=0;w<3;w++){const q=[[-18+w*13,-14.4,z+6],[-9+w*13,-14.4,z+6],[-9+w*13,-14.4,z+17],[-18+w*13,-14.4,z+17]].map(dl).map(P); ctx.fillStyle='rgba(255,206,84,'+(0.45+0.4*((k*7+w*3)%4)/4)+')'; ctx.beginPath(); q.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1])); ctx.fill();}});
    _lgBenda(ctx,P,_akKotak(-34+b,-24,z+h-5,68,48,5,k===n-1?'kuning':'putih'));}
}
// Tangki bening; isi 0..1 tinggi cairan, w = rona cairan [r,g,b], pekat 0..1, aduk = sudut pengaduk atau null.
function _akTangki(ctx,cx,cy,s,isi,w,pekat,aduk,lebar,tinggi,keluar){
  const P=_akP(cx,cy,s,0,20), R=lebar||44, H=tinggi||104, z0=-52, e=Math.sin(20*Math.PI/180), c=(z)=>P([0,0,z]), el=(z,r,mulai,akhir,balik)=>{const q=c(z); ctx.ellipse(q[0],q[1],r*s,r*s*e,0,mulai===undefined?0:mulai,akhir===undefined?7:akhir,!!balik);};
  const badan=(za,zb,r)=>{const a=c(za), b=c(zb); ctx.beginPath(); ctx.moveTo(a[0]-r*s,a[1]); ctx.lineTo(b[0]-r*s,b[1]); el(zb,r,Math.PI,0,true); ctx.lineTo(a[0]+r*s,a[1]); el(za,r,0,Math.PI); ctx.closePath();};
  _lgBenda(ctx,P,_akTaruh(_lgPutar([[0,0],[R+7,0],[R+7,7],[0,7]],360,'baja',48),0,0,z0-9)); if(keluar!==false) _lgBenda(ctx,P,_lgPipa([[R*0.55,-6,z0-8],[R*0.55,-6,z0-24]],5,'baja'));
  _lgAsli(ctx,()=>{const z=z0+H*Math.max(0.02,Math.min(1,isi)), a=c(0), g=ctx.createLinearGradient(a[0]-R*s,0,a[0]+R*s,0), k=(f,o)=>'rgba('+w.map(v=>Math.round(Math.min(255,v*f))).join(',')+','+o+')', o=0.35+0.6*pekat;
    g.addColorStop(0,k(0.45,o)); g.addColorStop(0.28,k(1,o)); g.addColorStop(0.6,k(0.85,o)); g.addColorStop(1,k(0.35,o)); badan(z0,z,R-1.5); ctx.fillStyle=g; ctx.fill(); ctx.beginPath(); el(z,R-1.5); ctx.fillStyle=k(1.08,Math.min(1,o+0.12)); ctx.fill();});
  if(aduk!==null&&aduk!==undefined){const a=aduk; _lgBenda(ctx,P,_lgPipa([[0,0,z0+22],[0,0,z0+H+26]],2.4,'baja')); _lgBenda(ctx,P,[0,1].flatMap(k=>{const b=a+k*Math.PI; return _lgPipa([[0,0,z0+22],[22*Math.cos(b),22*Math.sin(b),z0+22]],3.4,'kuning');})); _lgBenda(ctx,P,_akTaruh(_lgPutar([[0,0],[11,0],[11,18],[0,18]],360,'gelap',30),0,0,z0+H+20));}
  _lgAsli(ctx,()=>{const a=c(0), g=ctx.createLinearGradient(a[0]-R*s,0,a[0]+R*s,0); [[0,.5],[.07,.12],[.2,.34],[.3,.05],[.86,.03],[.94,.22],[1,.45]].forEach(([x,o])=>g.addColorStop(x,'rgba(235,242,248,'+o+')')); badan(z0,z0+H,R); ctx.fillStyle=g; ctx.fill(); ctx.beginPath(); el(z0+H,R); ctx.strokeStyle='#cfd4da'; ctx.lineWidth=2.4*s; ctx.stroke();});
  return {P,z0,H,R};
}
// Pipa masuk di kiri atas tangki dengan pancaran sampai muka cairan.
function _akIsiTangki(ctx,T,isi,w,x){
  const P=T.P, s=P.sk, X=x===undefined?-T.R*0.5:x, z=T.z0+T.H*isi, a=P([X,0,T.z0+T.H+12]), b=P([X,0,z]); _lgAsli(ctx,()=>{ctx.fillStyle='rgba('+w.join(',')+',.75)'; ctx.fillRect(a[0]-2.6*s,a[1],5.2*s,Math.max(0,b[1]-a[1]));});
  _lgBenda(ctx,P,_lgPipa([[X-46,0,T.z0+T.H+28],[X-10,0,T.z0+T.H+28],[X-3,0,T.z0+T.H+26],[X,0,T.z0+T.H+20],[X,0,T.z0+T.H+11]],5.5,'baja'));
}
// Parasut: v = laju relatif 0..1 (panjang panah), kemudi goyangan kecil dari t.
function _akParasut(ctx,cx,cy,s,geser,v){
  const n=8, R=62, y=cy-28*s+geser*s, X=u=>cx+R*s*Math.sin(u), T=[cx,y+74*s];
  _lgAsli(ctx,()=>{ctx.strokeStyle='rgba(214,218,224,.85)'; ctx.lineWidth=1.1; for(let i=0;i<=n;i++){const u=-Math.PI/2+i/n*Math.PI; ctx.beginPath(); ctx.moveTo(X(u),y+6*s*Math.cos(u)); ctx.lineTo(T[0]+(i-n/2)*1.6*s,T[1]); ctx.stroke();}
    for(let i=0;i<n;i++){const a=-Math.PI/2+i/n*Math.PI, b=a+Math.PI/n, m=(a+b)/2, g=ctx.createLinearGradient(0,y-52*s,0,y+8*s), kuning=i%2===0, t=0.62+0.38*Math.cos(m+0.5), k=(f)=>'rgb('+(kuning?[255,190,30]:[226,228,232]).map(c=>Math.round(Math.min(255,c*f*t))).join(',')+')'; g.addColorStop(0,k(1.12)); g.addColorStop(1,k(0.6)); ctx.fillStyle=g;
      ctx.beginPath(); ctx.moveTo(cx,y-52*s); ctx.quadraticCurveTo(X(a)*0.92+cx*0.08,y-44*s,X(a),y+6*s*Math.cos(a)); ctx.quadraticCurveTo(X(m),y+(6*Math.cos(m)-6)*s,X(b),y+6*s*Math.cos(b)); ctx.quadraticCurveTo(X(b)*0.92+cx*0.08,y-44*s,cx,y-52*s); ctx.closePath(); ctx.fill(); ctx.strokeStyle='rgba(20,20,22,.5)'; ctx.lineWidth=0.8; ctx.stroke();}});
  _lgBenda(ctx,_akP(T[0],T[1]+13*s,s,28,18),_akKotak(-13,-13,-13,26,26,26,'kayu',2)); _akPanah(ctx,[cx+34*s,T[1]+2*s],[cx+34*s,T[1]+(12+30*v)*s],'#d6d9de',2.2);
}
// Balok melendut: f(u) = lendutan (positif ke bawah, satuan gambar) pada u 0..1; tinggi h(u); dari x0 sampai x1.
function _akBalok(ctx,P,x0,x1,f,h,m,b){
  const n=28, L=x1-x0, q=[]; b=b||13; for(let i=0;i<n;i++){const u=i/n, w=(i+1)/n, X=x0+u*L, Y=x0+w*L, a=-f(u)+h(u)/2, c=-f(w)+h(w)/2, d=a-h(u), e=c-h(w), k=Math.hypot(Y-X,c-a), N=[-(c-a)/k,0,(Y-X)/k], K=Math.hypot(Y-X,e-d);
    q.push({p:[[X,-b,d],[Y,-b,e],[Y,-b,c],[X,-b,a]],n:[0,-1,0],m,halus:true},{p:[[X,-b,a],[Y,-b,c],[Y,b,c],[X,b,a]],n:N,m,halus:true},{p:[[X,b,d],[Y,b,e],[Y,-b,e],[X,-b,d]],n:[(e-d)/K,0,-(Y-X)/K],m,halus:true});}
  const a=-f(1), t=h(1)/2, c=-f(0), r=h(0)/2; q.push({p:[[x1,-b,a-t],[x1,b,a-t],[x1,b,a+t],[x1,-b,a+t]],n:[1,0,0],m},{p:[[x0,b,c-r],[x0,-b,c-r],[x0,-b,c+r],[x0,b,c+r]],n:[-1,0,0],m}); _lgBenda(ctx,P,q);
}
const _akJepit=(ctx,P,x)=>_lgBenda(ctx,P,_akKotak(x-16,-24,-44,16,48,88,'gelap',2));
const _akTumpuan=(ctx,P,x,z)=>{_lgBenda(ctx,P,_akKotak(x-15,-15,z-30,30,30,6,'gelap',2)); _lgBenda(ctx,P,_lgPrisma([[x-11,z-24],[x+11,z-24],[x,z]],-13,13,'baja',p=>[p[0],-p[2],p[1]]));};
// Motor bersirip di atas alas dengan roda berjari di depan; a = sudut poros.
function _akMotor(ctx,cx,cy,s,a,opsi){
  const o=opsi||{}, P=_akP(cx,cy,s,o.az===undefined?-52:o.az,16), r=30; if(o.alas!==false) _lgBenda(ctx,P,_akKotak(-26,-34,-44,52,72,7,'gelap',3)); _lgBenda(ctx,P,_akKotak(-18,-26,-37,36,50,14,'gelap'));
  _lgBenda(ctx,P,_akCakram(0,38,0,r*0.94,8,'gelap',32)); _lgBenda(ctx,P,_akCakram(0,30,0,r,58,'baja',44)); _lgBenda(ctx,P,_akKotak(-13,-14,r-4,26,32,14,'gelap',2)); _lgBenda(ctx,P,_akCakram(0,-28,0,r*1.05,6,'gelap',40)); _lgBenda(ctx,P,_akCakram(0,-34,0,5,16,'baja',20));
  _lgBenda(ctx,P,_akCakram(0,-46,0,20,7,'kuning',36)); const c=(k,q)=>P([q*Math.cos(k),-53.4,q*Math.sin(k)]); _lgAsli(ctx,()=>{for(let k=0;k<4;k++){const b=-a+k*Math.PI/2, m=c(b,12.5); ctx.fillStyle=k?'#2b2d31':'#c23a2e'; ctx.beginPath(); ctx.arc(m[0],m[1],3.4*s,0,7); ctx.fill();}});
  return P;
}
function _akTermometer(ctx,cx,cy,s,T){
  _lgAsli(ctx,()=>{const w=13*s, y0=cy-92*s, y1=cy+48*s, r=22*s, X=cx-26*s; let g=ctx.createLinearGradient(X-w,0,X+w,0); [[0,'#5b6168'],[.25,'#f2f5f7'],[.5,'#aab0b7'],[1,'#454a50']].forEach(q=>g.addColorStop(q[0],q[1])); ctx.fillStyle=g; ctx.beginPath(); ctx.roundRect(X-w,y0,2*w,y1-y0+r,w); ctx.fill(); ctx.beginPath(); ctx.arc(X,y1+r*0.9,r,0,7); ctx.fill();
    ctx.fillStyle='#0c0d0f'; ctx.beginPath(); ctx.roundRect(X-w*0.55,y0+w*0.7,w*1.1,y1-y0,w*0.5); ctx.fill(); const h=Math.max(0,Math.min(1,T))*(y1-y0-w); g=ctx.createLinearGradient(X-w*0.5,0,X+w*0.5,0); [[0,'#8c5c00'],[.35,'#ffe08a'],[1,'#a86d00']].forEach(q=>g.addColorStop(q[0],q[1])); ctx.fillStyle=g; ctx.fillRect(X-w*0.42,y1-h,w*0.84,h+r*0.6);
    g=ctx.createRadialGradient(X-r*0.3,y1+r*0.5,1,X,y1+r*0.9,r*0.8); g.addColorStop(0,'#fff0be'); g.addColorStop(.4,'#ffbe1e'); g.addColorStop(1,'#7c5200'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(X,y1+r*0.9,r*0.76,0,7); ctx.fill(); ctx.strokeStyle='rgba(226,230,234,.7)'; ctx.lineWidth=1.3; for(let i=0;i<=10;i++){const y=y1-i/10*(y1-y0-w); ctx.beginPath(); ctx.moveTo(X+w*1.25,y); ctx.lineTo(X+w*(i%5?1.7:2.1),y); ctx.stroke();}});
}
function _akCangkir(ctx,cx,cy,s,uap,t){
  const P=_akP(cx,cy+14*s,s,0,22), q=[[0,-40],[26,-40],[33,-30],[40,20],[36.5,20],[30,-27],[24,-35],[0,-35]], T=P([0,0,0]);
  _lgBenda(ctx,P,_lgPutar([[0,-46],[52,-41],[52,-38],[0,-42]],360,'putih',48)); _lgBenda(ctx,P,_lgPipa(Array.from({length:13},(_,i)=>{const a=-1.35+i/12*2.7; return [34+20*Math.cos(a),0,-6+19*Math.sin(a)];}),4,'putih'));
  _lgBenda(ctx,P,_lgPutar(q,360,'putih',56)); const e=Math.sin(22*Math.PI/180), m=P([0,0,13]); _lgAsli(ctx,()=>{const g=ctx.createRadialGradient(m[0]-9*s,m[1]-3*s,1,m[0],m[1],36*s); g.addColorStop(0,'#8a5a30'); g.addColorStop(1,'#2c1809'); ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(m[0],m[1],35.5*s,35.5*s*e,0,0,7); ctx.fill();
    ctx.lineCap='round'; for(let i=0;i<3;i++){const x=m[0]+(i-1)*14*s, f=Math.sin(t*2+i)*5*s; ctx.strokeStyle='rgba(236,240,244,'+(0.1+0.5*uap)+')'; ctx.lineWidth=3*s; ctx.beginPath(); ctx.moveTo(x,m[1]-8*s); ctx.bezierCurveTo(x+8*s+f,m[1]-28*s,x-9*s-f,m[1]-44*s,x+3*s+f,m[1]-66*s); ctx.stroke();}}); void T;
}
// Penampang tabung tebal tiga dimensi: r1, r2; isi(ctx, x, y, s) menggambar mukanya sesudah badan luar selesai.
function _akTabungPotong(ctx,cx,cy,s,r1,r2,warna){
  const D=[34*s,-20*s]; _lgAsli(ctx,()=>{const n=60, a=Math.atan2(D[1],D[0]); for(let i=0;i<n;i++){const u=a+Math.PI/2+i/n*Math.PI, w=u+Math.PI/n*1.4, m=(u+w)/2+Math.PI, t=0.32+0.62*Math.max(0,Math.cos(m-(-2.1)))+0.25*Math.max(0,Math.cos(m-0.6)), k='rgb('+[176,182,190].map(c=>Math.round(c*t)).join(',')+')', X=(q,f)=>[cx+f*D[0]+r2*s*Math.cos(q+Math.PI),cy+f*D[1]+r2*s*Math.sin(q+Math.PI)];
      ctx.fillStyle=ctx.strokeStyle=k; ctx.lineWidth=0.8; ctx.beginPath(); [X(u,0),X(w,0),X(w,1),X(u,1)].forEach((v,j)=>j?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1])); ctx.closePath(); ctx.fill(); ctx.stroke();}
    const g=ctx.createRadialGradient(cx,cy,r1*s,cx,cy,r2*s); warna.forEach((w,i)=>g.addColorStop(i/(warna.length-1),w)); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,r2*s,0,2*Math.PI); ctx.moveTo(cx+r1*s,cy); ctx.arc(cx,cy,r1*s,2*Math.PI,0,true); ctx.fill('evenodd');
    ctx.save(); ctx.beginPath(); ctx.arc(cx,cy,r1*s,0,7); ctx.clip(); const h=ctx.createLinearGradient(cx-r1*s,cy+r1*s,cx+r1*s,cy-r1*s); h.addColorStop(0,'#6d7178'); h.addColorStop(0.45,'#26282b'); h.addColorStop(1,'#060606'); ctx.fillStyle=h; ctx.fillRect(cx-r1*s,cy-r1*s,2*r1*s,2*r1*s); ctx.fillStyle='#050505'; ctx.beginPath(); ctx.arc(cx+D[0],cy+D[1],r1*s,0,7); ctx.fill(); ctx.restore();
    ctx.strokeStyle='#d9dce0'; ctx.lineWidth=1.2; for(const r of [r1,r2]){ctx.beginPath(); ctx.arc(cx,cy,r*s,0,7); ctx.stroke();}});
}
// Palu uji di atas balok di atas meja; naik = tinggi kepala palu dari muka balok, denyut = waktu sejak ketukan (negatif: belum diketuk).
function _akPalu(ctx,cx,cy,s,naik,denyut){
  const P=_akP(cx,cy,s,22,16); _lgBenda(ctx,P,_akKotak(-76,-30,-74,152,60,10,'gelap',4)); [-58,46].forEach(x=>_lgBenda(ctx,P,_akKotak(x,-22,-100,12,44,26,'gelap'))); _lgBenda(ctx,P,_akKotak(-34,-20,-64,68,40,38,'kuning',4));
  _lgAsli(ctx,()=>{const c=P([0,0,-26]); for(let k=0;k<4;k++){const r=denyut*42-k*13; if(!(r>3&&r<62)) continue; const o=(1-r/62)*0.8; ctx.strokeStyle='rgba(255,255,255,'+o+')'; ctx.lineWidth=1.6; ctx.beginPath(); ctx.ellipse(c[0],c[1],r*s,r*s*0.32,0,0,7); ctx.stroke();}});
  const z=-26+naik; _lgBenda(ctx,P,_akTaruh(_lgPutar([[0,0],[6,0],[8,3],[8,9],[11,11],[11,38],[0,38]],360,'baja',30),0,0,z)); _lgBenda(ctx,P,_akPutarY(_lgPipa([[8,0,0],[86,0,0]],4.4,'kayu'),-0.18).map(q=>({...q,p:q.p.map(p=>[p[0],p[1],p[2]+z+25])})));
}
// Lengan robot satu sendi: a = sudut dari tegak ke kiri (rad).
function _akLengan(ctx,cx,cy,s,a){
  const P=_akP(cx,cy,s,18,14); _lgBenda(ctx,P,_akTaruh(_lgPutar([[0,0],[44,0],[44,7],[26,11],[20,26],[0,26]],360,'gelap',44),0,0,-98)); _lgBenda(ctx,P,_akKotak(-15,-17,-74,9,34,30,'baja',2).concat(_akKotak(6,-17,-74,9,34,30,'baja',2)));
  const S=[0,0,-52], L=112, U=[-Math.sin(a),0,Math.cos(a)], ti=(d,w)=>[S[0]+U[0]*d+Math.cos(a)*(w||0),0,S[2]+U[2]*d+Math.sin(a)*(w||0)]; const b=[[-9,0],[9,0],[6,L],[-6,L]].map(([w,d])=>ti(d,w)); _lgBenda(ctx,P,_lgPrisma(b.map(p=>[p[0],p[2]]),-6,6,'kuning',p=>[p[0],-p[2],p[1]]));
  _lgBenda(ctx,P,_akCakram(0,19,S[2],13,38,'baja',32)); const e=ti(L); _lgBenda(ctx,P,_akCakram(e[0],9,e[2],9,18,'gelap',26)); [-1,1].forEach(k=>_lgBenda(ctx,P,_lgPipa([ti(L,0),ti(L+12,k*9),ti(L+27,k*6)],2.6,'baja')));
}
// Servo kecil dengan tuas; a = sudut tuas.
function _akServo(ctx,cx,cy,s,a){
  const P=_akP(cx,cy,s,-26,20); _lgBenda(ctx,P,_akKotak(-52,-4,-52,104,40,70,'gelap',2)); _lgBenda(ctx,P,_akKotak(-70,4,0,18,24,6,'gelap').concat(_akKotak(52,4,0,18,24,6,'gelap'))); _lgBenda(ctx,P,_akCakram(18,-4,-16,20,9,'gelap',36)); _lgBenda(ctx,P,_akCakram(18,-13,-16,9,7,'baja',26));
  const c=Math.cos(a), k=Math.sin(a), b=[[-34,-5],[-34,5],[-8,10],[8,10],[34,5],[34,-5],[8,-10],[-8,-10]].reverse().map(([x,z])=>[x*c-z*k,x*k+z*c]); _lgBenda(ctx,P,_lgPrisma(b,0,6,'kuning',p=>[18+p[0],-20-p[2],-16+p[1]])); _lgBenda(ctx,P,_akCakram(18,-26,-16,5,3,'baja',20));
}
// Pompa sentrifugal dengan motor di belakangnya dan akselerometer di rumah bantalan; a = sudut impeler, g = getaran.
function _akPompa(ctx,cx,cy,s,a,g){
  const P=_akP(cx-10*s,cy+g*s,s,24,14); _lgBenda(ctx,_akP(cx-10*s,cy,s,24,14),_akKotak(-46,-20,-74,96,96,9,'gelap',4)); _lgBenda(ctx,P,_akKotak(-14,34,-65,28,30,34,'gelap')); _lgBenda(ctx,P,_akCakram(0,78,0,27,40,'baja',40)); _lgBenda(ctx,P,_akCakram(0,40,0,10,24,'baja',26)); _lgBenda(ctx,P,_akKotak(-16,-12,-65,32,26,34,'gelap'));
  _lgBenda(ctx,P,_akKotak(20,-12,0,24,26,62,'biru',3)); _lgBenda(ctx,P,_akTaruh(_lgPutar([[0,0],[19,0],[19,6],[0,6]],360,'baja',32),32,1,62)); _lgBenda(ctx,P,_akCakram(0,16,0,44,30,'biru',52)); const c=P([0,-14.4,0]), r=33*s;
  _lgAsli(ctx,()=>{const h=ctx.createRadialGradient(c[0]-8*s,c[1]-8*s,2,c[0],c[1],r); h.addColorStop(0,'#2c3036'); h.addColorStop(1,'#08090a'); ctx.fillStyle=h; ctx.beginPath(); ctx.ellipse(c[0],c[1],r*0.94,r,0,0,7); ctx.fill(); ctx.lineCap='round'; for(let k=0;k<6;k++){const b=a+k*Math.PI/3, q=(d,w)=>[c[0]+0.94*d*s*Math.cos(b+w),c[1]+d*s*Math.sin(b+w)], u=q(8,0), v=q(20,-0.35), w=q(30,-0.95); ctx.beginPath(); ctx.moveTo(u[0],u[1]); ctx.quadraticCurveTo(v[0],v[1],w[0],w[1]); ctx.strokeStyle='#6f4a00'; ctx.lineWidth=6.5*s; ctx.stroke(); ctx.strokeStyle='#ffc21f'; ctx.lineWidth=4*s; ctx.stroke();} ctx.fillStyle='#d7dade'; ctx.beginPath(); ctx.arc(c[0],c[1],8*s,0,7); ctx.fill();});
  _lgBenda(ctx,P,_akTaruh(_lgPutar([[0,0],[7,0],[7,12],[0,12]],360,'merah',24),0,50,9.5)); return P;
}
// Pengeras suara: v = simpangan kerucut.
function _akSpeaker(ctx,cx,cy,s,v){
  const P=_akP(cx-14*s,cy,s,-30,12); _lgBenda(ctx,P,_akKotak(-44,-2,-66,88,58,132,'kayu',3)); for(const [z,R,d] of [[-22,34,v*3],[38,17,v*1.2]]){const c=P([0,-3,z]), x=0.87*R*s, y=R*s, o=d*s*0.6; _lgAsli(ctx,()=>{ctx.fillStyle='#8f959c'; ctx.beginPath(); ctx.ellipse(c[0],c[1],x*1.08,y*1.08,0,0,7); ctx.fill(); let g=ctx.createRadialGradient(c[0]+o,c[1],1,c[0],c[1],y); g.addColorStop(0,'#060606'); g.addColorStop(0.7,'#33363b'); g.addColorStop(1,'#121315'); ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(c[0],c[1],x,y,0,0,7); ctx.fill(); ctx.strokeStyle='rgba(210,214,220,.25)'; ctx.lineWidth=1; for(const f of [0.85,0.6]){ctx.beginPath(); ctx.ellipse(c[0]+o*(1-f),c[1],x*f,y*f,0,0,7); ctx.stroke();} g=ctx.createRadialGradient(c[0]+o-y*0.1,c[1]-y*0.12,1,c[0]+o,c[1],y*0.34); g.addColorStop(0,'#fff0be'); g.addColorStop(0.5,'#ffbe1e'); g.addColorStop(1,'#6f4a00'); ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(c[0]+o,c[1],x*0.32,y*0.32,0,0,7); ctx.fill();});}
}
// Mesin di atas empat pegas: v = simpangan (positif ke bawah), a = sudut massa tak seimbang.
function _akMesinPegas(ctx,cx,cy,s,v,a){
  const P=_akP(cx,cy,s,22,14), z=-26-v*14; _lgBenda(ctx,P,_akKotak(-76,-34,-84,152,68,9,'gelap',4)); [[-50,20],[50,20],[-50,-20],[50,-20]].forEach(([x,y])=>_akPegas(ctx,P,[x,y,-75],[x,y,z],9,3,4));
  _lgBenda(ctx,P,_akKotak(-66,-32,z,132,64,9,'baja',4)); _lgBenda(ctx,P,_akKotak(-30,-14,z+9,60,36,20,'gelap')); _lgBenda(ctx,P,_akCakram(0,30,z+48,34,46,'baja',44)); _lgBenda(ctx,P,_akKotak(-15,-10,z+80,30,30,12,'gelap',2)); _lgBenda(ctx,P,_akCakram(0,-16,z+48,27,8,'kuning',40)); _lgBenda(ctx,P,_akCakram(17*Math.cos(a),-24,z+48-17*Math.sin(a),7,5,'merah',24)); _lgBenda(ctx,P,_akCakram(0,-24,z+48,5,4,'gelap',20));
}
// Mobil seperempat: v = simpangan badan (positif ke bawah).
function _akSuspensi(ctx,cx,cy,s,v){
  const P=_akP(cx,cy,s,20,12), z=42-v*20; _lgBenda(ctx,P,_akKotak(-84,-30,-106,168,60,8,'gelap',2)); _lgBenda(ctx,P,_akCakram(0,12,-64,34,22,'hitam',48)); _lgBenda(ctx,P,_akCakram(0,-10.5,-64,21,2,'baja',36)); _lgBenda(ctx,P,_akCakram(0,-12.6,-64,7,5,'gelap',24));
  _lgBenda(ctx,P,_lgPipa([[0,-20,-64],[0,-20,-30]],3.4,'baja')); _lgBenda(ctx,P,_akKotak(-20,-32,-36,40,24,6,'gelap',2)); _lgBenda(ctx,P,_lgPipa([[0,-20,-30],[0,-20,4]],6,'gelap')); _lgBenda(ctx,P,_lgPipa([[0,-20,4],[0,-20,z]],2.6,'baja')); _akPegas(ctx,P,[0,-20,-30],[0,-20,z],14,3.6,6);
  _lgBenda(ctx,P,_akKotak(-70,-36,z,140,60,30,'kuning',6)); return P;
}
// Dua tangki berhubungan: h1, h2 = 0..1.
function _akDuaTangki(ctx,cx,cy,s,h1,h2){
  const R=26, H=92, A=_akTangki(ctx,cx-42*s,cy,s,h1,[84,160,214],0.8,null,R,H,false), P=A.P; _lgBenda(ctx,P,_lgPipa([[R+2,-3,-40],[84-R-2,-3,-40]],5,'baja')); _akTangki(ctx,cx+42*s,cy,s,h2,[84,160,214],0.8,null,R,H); _akIsiTangki(ctx,A,h1,[120,190,236],0);
}
// Menara listrik kisi baja.
function _akMenara(ctx,cx,cy,s){
  const P=_akP(cx,cy,s,30,10), b=(z)=>z<30?34-26*(z+96)/126:8, q=[], L=(a,c,r)=>q.push([a,c,r||1.7]), zs=[-96,-56,-22,6,30,56,82]; for(let i=0;i+1<zs.length;i++){const u=b(zs[i]), w=b(zs[i+1]), K=[[-1,-1],[1,-1],[1,1],[-1,1]]; for(let k=0;k<4;k++){const m=(k+1)%4; L([K[k][0]*u,K[k][1]*u,zs[i]],[K[k][0]*w,K[k][1]*w,zs[i+1]],2.2); L([K[k][0]*u,K[k][1]*u,zs[i]],[K[m][0]*w,K[m][1]*w,zs[i+1]],1.1); L([K[k][0]*w,K[k][1]*w,zs[i+1]],[K[m][0]*w,K[m][1]*w,zs[i+1]],1.1);}}
  for(const [z,x] of [[30,64],[56,54],[82,44]]) for(const d of [-1,1]){L([d*8,-8,z],[d*x,0,z],1.6); L([d*8,8,z],[d*x,0,z],1.6); L([0,0,z+12],[d*x,0,z],1.3);} L([0,0,82],[0,0,104],2); const d3=v=>v[0]*P.f[0]+v[1]*P.f[1]+v[2]*P.f[2]; q.sort((a,b)=>d3(a[0])+d3(a[1])-d3(b[0])-d3(b[1])); _lgAsli(ctx,()=>{ctx.lineCap='round'; for(const [a,c,r] of q){const k=Math.max(0,Math.min(1,0.5+(d3(a)+d3(c))/110)), w=v=>'rgb('+[176,182,190].map(x=>Math.round(x*v)).join(',')+')'; _akGaris(ctx,P,[a,c],w(0.28),r*2.1*s+0.6); _akGaris(ctx,P,[a,c],w(0.6+0.5*k),r*1.25*s);}}); for(const [z,x] of [[30,64],[56,54],[82,44]]) for(const d of [-1,1]) _lgBenda(ctx,P,_akTaruh(_lgPutar([[0,-16],[3.6,-14],[3.6,-2],[0,0]],360,'tembaga',14),d*x,0,z)); return P;
}
// Cakram enkoder bercelah dengan pembaca; a = sudut, nyala = celah terbaca.
function _akEnkoder(ctx,cx,cy,s,a,nyala){
  const P=_akP(cx-8*s,cy,s,20,12); _lgBenda(ctx,P,_akCakram(0,44,0,22,34,'gelap',36)); _lgBenda(ctx,P,_akCakram(0,10,0,5,12,'baja',20)); _lgBenda(ctx,P,_akCakram(0,-2,0,54,3,'baja',60)); _lgAsli(ctx,()=>{for(let k=0;k<12;k++){const b=-a-k*Math.PI/6, w=0.13, q=[[40,-w],[50,-w],[50,w],[40,w]].map(([r,d])=>P([r*Math.cos(b+d),-5.3,r*Math.sin(b+d)])); ctx.fillStyle=k?'#0b0c0d':'#ffbe1e'; ctx.beginPath(); q.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1])); ctx.fill();}});
  _lgBenda(ctx,P,_akCakram(0,-5,0,14,6,'kuning',32)); _lgBenda(ctx,P,_akKotak(40,-20,-11,30,30,22,'gelap',2)); const c=P([55,-20.4,0]); _lgAsli(ctx,()=>{ctx.shadowColor='#ffcf4a'; ctx.shadowBlur=nyala?14:0; ctx.fillStyle=nyala?'#ffd75e':'#3b3d42'; ctx.beginPath(); ctx.arc(c[0],c[1],4.4*s,0,7); ctx.fill();});
}
// Sakelar tuas pada kotak panel; hidup = tuas ke atas.
function _akSakelar(ctx,P,x,z,l,t,hidup){
  _lgBenda(ctx,P,_akKotak(x-l/2,-6,z-t/2,l,24,t,'gelap',3)); _lgBenda(ctx,P,_akCakram(x,-6,z,l*0.24,4,'baja',26)); const k=hidup?1:-1; _lgBenda(ctx,P,_lgPipa([[x,-10,z],[x,-24,z+k*t*0.24]],l*0.085,hidup?'kuning':'baja'));
}
const _akLampu=(ctx,x,y,r,hidup)=>_lgAsli(ctx,()=>{ctx.shadowColor='#ffcf4a'; ctx.shadowBlur=hidup?26:0; const g=ctx.createRadialGradient(x-r*0.35,y-r*0.35,1,x,y,r); (hidup?['#fffbe8','#ffd75e','#c98a00']:['#8b9096','#4a4d52','#1d1e20']).forEach((w,i)=>g.addColorStop(i/2,w)); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill(); ctx.shadowBlur=0; ctx.fillStyle='#9aa0a7'; ctx.fillRect(x-r*0.42,y+r*0.9,r*0.84,r*0.5);});
// Kolom tertekuk: a = simpangan tengah.
function _akKolom(ctx,cx,cy,s,a){
  const P=_akP(cx,cy,s,16,12), H=94; _lgBenda(ctx,P,_akKotak(-34,-24,-H-22,68,48,9,'gelap',3)); _lgBenda(ctx,P,_lgPrisma([[-13,-H-13],[13,-H-13],[0,-H]],-13,13,'baja',p=>[p[0],-p[2],p[1]])); _lgBenda(ctx,P,_lgPipa(Array.from({length:25},(_,i)=>[a*Math.sin(Math.PI*i/24),0,-H+2*H*i/24]),6.5,'kuning')); _lgBenda(ctx,P,_akKotak(-22,-18,H,44,36,8,'gelap',3));
  const q=P([0,0,H+8]); _akPanah(ctx,[q[0],q[1]-26*s],[q[0],q[1]-2*s],'#e0483e',3);
}
// Pelat bertumpu di keempat tepi; a = lendutan tengah (positif ke atas), rona kuning = naik, biru = turun.
function _akPelat(ctx,cx,cy,s,a){
  const P=_akP(cx,cy,s,32,30), n=14, L=78, z=(i,j)=>a*26*Math.sin(Math.PI*i/n)*Math.sin(Math.PI*j/n), q=[]; [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([x,y])=>_lgBenda(ctx,P,_akKotak(x*70-5,y*70-5,-58,10,10,54,'gelap'))); _lgBenda(ctx,P,[].concat(_akKotak(-L-4,L,-6,2*L+8,6,7,'gelap'),_akKotak(-L-4,-L,-6,5,2*L,7,'gelap'),_akKotak(L-1,-L,-6,5,2*L,7,'gelap')));
  for(let i=0;i<n;i++) for(let j=0;j<n;j++){const X=k=>-L+2*L*k/n, h=[z(i,j),z(i+1,j),z(i+1,j+1),z(i,j+1)], u=(h[0]+h[2])/52, dx=(h[1]-h[0])/(2*L/n), dy=(h[3]-h[0])/(2*L/n), k=Math.hypot(dx,dy,1), w=Math.min(1,Math.abs(u)*1.5), c=[176,182,190].map((v,m)=>Math.round(v+((u>0?[255,190,30]:[70,140,215])[m]-v)*w)); q.push({p:[[X(i),X(j),h[0]],[X(i+1),X(j),h[1]],[X(i+1),X(j+1),h[2]],[X(i),X(j+1),h[3]]],n:[-dx/k,-dy/k,1/k],m:c});}
  _lgBenda(ctx,P,q); _lgBenda(ctx,P,_akKotak(-L-4,-L-6,-6,2*L+8,6,7,'gelap'));
}
// Pipa organa terpotong dengan gelombang berdiri; w = fasa waktu.
function _akOrgan(ctx,cx,cy,s,w){
  const P=_akP(cx,cy,s,0,14), z0=-70, z1=96, r=22; _lgBenda(ctx,P,_akTaruh(_lgPutar([[0,0],[40,0],[40,8],[0,8]],360,'gelap',44),0,0,z0-36)); _lgBenda(ctx,P,_akTaruh(_lgPutar([[0,0],[6,0],[r,26],[0,26]],360,'baja',40),0,0,z0-27)); _lgBenda(ctx,P,_akTaruh(_lgPutar([[0,0],[r,0],[r,z1-z0],[r-3,z1-z0],[r-3,20],[0,20]],360,'baja',44),0,0,z0));
  _lgAsli(ctx,()=>{const a=P([-12,-r,z1-10]), b=P([12,-r,z0+14]), g=ctx.createLinearGradient(a[0],0,b[0],0); g.addColorStop(0,'#050506'); g.addColorStop(0.6,'#24272b'); g.addColorStop(1,'#0b0c0d'); ctx.fillStyle=g; ctx.beginPath(); ctx.roundRect(a[0],a[1],b[0]-a[0],b[1]-a[1],5*s); ctx.fill(); ctx.strokeStyle='#ffc21f'; ctx.lineWidth=2.4; ctx.beginPath(); for(let i=0;i<=50;i++){const u=i/50, x=(a[0]+b[0])/2+9*s*Math.sin(3*Math.PI*u)*Math.sin(w), y=b[1]+(a[1]-b[1])*u; i?ctx.lineTo(x,y):ctx.moveTo(x,y);} ctx.stroke();
    const c=P([0,0,z1]); for(let k=0;k<3;k++){const R=14+((w*6+k*22)%66); ctx.strokeStyle='rgba(226,230,234,'+0.5*(1-R/80)+')'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.arc(c[0],c[1],R*s*0.6,-Math.PI*0.85,-Math.PI*0.15); ctx.stroke();}});
}
// Kapasitor koaksial: tabung luar tipis dan batang tembaga di tengahnya.
function _akKoaksial(ctx,cx,cy,s,w){
  _akTabungPotong(ctx,cx,cy,s,58,66,['#c9ced4','#7d838a']); _lgAsli(ctx,()=>{ctx.strokeStyle='rgba(255,206,84,.55)'; ctx.lineWidth=1.2; ctx.setLineDash([4,4]); ctx.lineDashOffset=-w*10; for(let k=0;k<12;k++){const a=k*Math.PI/6; ctx.beginPath(); ctx.moveTo(cx+26*s*Math.cos(a),cy+26*s*Math.sin(a)); ctx.lineTo(cx+57*s*Math.cos(a),cy+57*s*Math.sin(a)); ctx.stroke();} ctx.setLineDash([]);
    const g=ctx.createRadialGradient(cx-8*s,cy-9*s,1,cx,cy,25*s); g.addColorStop(0,'#ffd9bd'); g.addColorStop(0.45,'#cd7848'); g.addColorStop(1,'#5f2d14'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,25*s,0,7); ctx.fill(); ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='bold '+Math.round(12*Math.max(0.8,s))+'px JetBrains Mono, monospace'; for(let k=0;k<8;k++){const a=k*Math.PI/4, b=a+Math.PI/8; ctx.fillStyle='#2a0f04'; ctx.fillText('+',cx+17*s*Math.cos(a),cy+17*s*Math.sin(a)); ctx.fillStyle='#10222f'; ctx.fillText('\u2212',cx+62*s*Math.cos(b),cy+62*s*Math.sin(b));}});
}
// Kabel tergantung antara dua menara; f(u) = andongan ke bawah.
function _akKabel(ctx,cx,cy,s,f){
  const P=_akP(cx,cy,s,18,14), L=72; for(const x of [-L,L]){_lgBenda(ctx,P,_akKotak(x-14,-14,-92,28,28,8,'gelap',2)); _lgBenda(ctx,P,_akKotak(x-6,-6,-84,12,12,142,'baja')); _lgBenda(ctx,P,_akCakram(x,-6,50,7,6,'gelap',24));}
  _lgBenda(ctx,P,_lgPipa(Array.from({length:25},(_,i)=>[-L+2*L*i/24,-9,50-f(i/24)]),2.8,'kuning')); for(let i=0;i<6;i++){const u=(i+1)/7, q=P([-L+2*L*u,-9,46-f(u)]); _akPanah(ctx,[q[0],q[1]+3*s],[q[0],q[1]+20*s],'#e0483e',1.6);}
}
// Fader audio: d = [[tinggi 0..1, teks], ...].
function _akFader(ctx,cx,cy,s,d){
  const P=_akP(cx,cy,s,16,14), n=d.length, w=Math.min(46,132/n), W=n*w+18; _lgBenda(ctx,P,_akKotak(-W/2,0,-74,W,16,148,'gelap',5)); d.forEach(([h,t],i)=>{const x=(i-(n-1)/2)*w, a=P([x-2.5,-0.5,54]), b=P([x+2.5,-0.5,-46]); _lgAsli(ctx,()=>{ctx.fillStyle='#050506'; ctx.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]); ctx.strokeStyle='rgba(214,218,224,.5)'; ctx.lineWidth=1; for(let k=0;k<=5;k++){const p=P([x-13,-0.5,-46+20*k]), q=P([x-6,-0.5,-46+20*k]); ctx.beginPath(); ctx.moveTo(p[0],p[1]); ctx.lineTo(q[0],q[1]); ctx.stroke();}}); _lgBenda(ctx,P,_akKotak(x-10,-13,-53+100*h,20,13,14,'kuning',2)); _akTeks(ctx,P,[x,-1,-62],t,'#e6e9ed',11);});
}
// AKHIR ALAT KANVAS
