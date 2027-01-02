"""Cari ukuran dan letak teks gambar SVG modul TTL supaya tidak ada teks kecil (2 Januari 2027).

Tiap teks di bawah TARGET satuan (viewBox 660; 12,5 satuan = 19,3 px pada lebar gambar 1020 px) dibesarkan sampai TARGET, atau
sebesar yang muat, dan digeser sedikit bila perlu, tanpa menimpa teks, garis, atau tepi kotak (aturan dan pengukur yang sama dengan
periksa_gambar_chrome.py, font Inter yang lebih lebar). Baris angka sumbu dan tumpukan baris digeser bersama. Hasilnya disimpan di
ukuran_teks.json dan dipakai pustaka.svg() lewat besarkan_teks(); modul_N.py tidak diubah.

Pakai: python scripts/ttl-modul/cari_ukuran_teks.py [N ...]     sesudahnya: periksa_gambar_chrome.py (tanpa dan dengan --inter),
pasang_gambar.py N, model-3d.mjs, pasang_gaya.py, terapkan.py --semua. Jalankan ulang untuk modul yang gambarnya diubah."""
import html
import json
import pathlib
import re
import subprocess
import sys
import tempfile

SCR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SCR))
import periksa_gambar_chrome as PG  # noqa: E402
import pustaka  # noqa: E402

JS = r"""
const TARGET=12.5, SUBMIN=9;
const asal=ukurSvg.toString().replace('return {id','return {B,elT,id').replace('function ukurSvg','function ukurB'); eval('window.ukurB='+asal);
function pasang(el,o,s,x,y){
  const f=s/o.s; el.setAttribute('font-size',s); el.setAttribute('x',x); el.setAttribute('y',y);
  o.tsp.forEach(q=>{q.e.setAttribute('dy',q.dy*f); if(q.fs) q.e.setAttribute('font-size',Math.max(s*0.72,Math.min(s*0.9,SUBMIN)));});
}
function cari(svg){
  const d=ukurB(svg), W=d.W, H=d.H, E=d.elT, B=d.B.filter(b=>!/#243653 w0\.7$/.test(b.desk));
  const R=d.R.map(r=>[r[0],r[1],r[0]+r[2],r[1]+r[3]]);
  for(const im of svg.querySelectorAll('image')){const b=im.getBBox(), m=matriks(svg,im), p=pt(m,b.x,b.y), q=pt(m,b.x+b.width,b.y+b.height); R.push([p[0],p[1],q[0],q[1]]);}
  const rot=el=>{const m=matriks(svg,el); return Math.abs(m.a-1)>1e-3||Math.abs(m.b)>1e-3;};
  const ukur=i=>{const el=E[i], m=matriks(svg,el), b=el.getBBox(), c=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(p=>pt(m,...p)), X=c.map(p=>p[0]), Y=c.map(p=>p[1]); return {x0:Math.min(...X),x1:Math.max(...X),y0:Math.min(...Y),y1:Math.max(...Y),ink:tinta(el,m)};};
  const O=E.map(el=>({s:+el.getAttribute('font-size'),x:+el.getAttribute('x'),y:+el.getAttribute('y'),an:el.getAttribute('text-anchor'),tsp:[...el.querySelectorAll('tspan')].map(e=>({e,dy:parseFloat(e.getAttribute('dy')||0),fs:!!e.getAttribute('font-size')}))}));
  const dalam=(u,r)=>u.x0>=r[0]&&u.x1<=r[2]&&u.y0>=r[1]&&u.y1<=r[3], D0=E.map((_,i)=>{const u=ukur(i); return R.map(r=>dalam(u,r));});
  const C=E.map((_,i)=>ukur(i)); const kini=E.map((_,i)=>[O[i].s,O[i].x,O[i].y]);
  const bentrok=(i,u,abai)=>{
    if(u.x0<7||u.y0<7||u.y1>H-7||u.x1>W-18) return true;
    for(let j=0;j<R.length;j++){const r=R[j], k=u.x0-2<r[2]&&r[0]<u.x1+2&&u.y0-1<r[3]&&r[1]<u.y1+1, dd=u.x0-2>=r[0]&&u.x1+2<=r[2]&&u.y0-1>=r[1]&&u.y1+1<=r[3]; if(k&&!dd) return true; if(D0[i][j]&&!dd) return true; if(dd&&!D0[i][j]) return true;
      if(dd&&D0[i][j]&&r[2]-r[0]<W*.9&&(u.ink[0]<r[0]+2.5||u.ink[2]>r[2]-2.5||u.ink[1]<r[1]+2||u.ink[3]>r[3]-2)) return true;}
    for(let j=0;j<C.length;j++){ if(j===i||abai.has(j)) continue; const a=u.ink,b=C[j].ink; if(Math.min(a[2],b[2])-Math.max(a[0],b[0])>-3.5&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>-1.9) return true; }
    for(const b of B){const k=u.ink, t=b.tambah; for(const [x,y] of b.P) if(x>k[0]-1-t&&x<k[2]+1+t&&y>k[1]-.6-t&&y<k[3]+.6+t) return true;}
    return false; };
  // satuan: baris (y sama, >=3), tumpukan (x sama, jarak < 19), selain itu sendiri-sendiri
  const sisa=new Set(E.map((_,i)=>i).filter(i=>!rot(E[i])&&!d.PL.some(p=>p.milik===i)&&O[i].s<TARGET)), U=[];
  for(const i of [...sisa]){ if(!sisa.has(i)) continue; const k=[...sisa].filter(j=>O[j].x===O[i].x&&O[j].an===O[i].an&&O[j].s===O[i].s).sort((a,b)=>O[a].y-O[b].y);
    let g=[i]; const p=k.indexOf(i); for(let q=p+1;q<k.length&&O[k[q]].y-O[k[q-1]].y<19;q++) g.push(k[q]); for(let q=p-1;q>=0&&O[k[q+1]].y-O[k[q]].y<19;q--) g.unshift(k[q]);
    if(g.length>1){U.push({j:'t',g}); g.forEach(q=>sisa.delete(q));} }
  for(const i of [...sisa]){ if(!sisa.has(i)) continue; const g=[...sisa].filter(j=>O[j].y===O[i].y&&O[j].an===O[i].an&&O[j].s===O[i].s); if(g.length>2){U.push({j:'b',g}); g.forEach(q=>sisa.delete(q));} else {U.push({j:'s',g:[i]}); sisa.delete(i);} }
  const geser=[]; for(let dx=-16;dx<=16;dx+=1) for(let dy=-10;dy<=10;dy+=1) geser.push([dx,dy,Math.abs(dx)+1.3*Math.abs(dy)]); geser.sort((a,b)=>a[2]-b[2]);
  const coba=(u,s)=>{ const abai=new Set(u.g); const gs=u.j==='t'?[0,.5,1,1.5,2,2.5,3]:[0]; let pilih=null;
    // kotak pada geser 0 dihitung sekali per jarak, lalu digeser secara aljabar
    for(const g of gs){ u.g.forEach((i,n)=>pasang(E[i],O[i],s,O[i].x,O[i].y+(n-(u.g.length-1)/2)*g)); const K=u.g.map(i=>ukur(i));
      let saling=false; for(let a=0;a<K.length&&!saling;a++) for(let b=a+1;b<K.length;b++){const p=K[a].ink,q=K[b].ink; if(Math.min(p[2],q[2])-Math.max(p[0],q[0])>-3.5&&Math.min(p[3],q[3])-Math.max(p[1],q[1])>-1.9){saling=true;break;}} if(saling) continue;
      for(const [dx,dy,c] of geser){ if(u.j==='b'&&dx) continue; if(pilih&&c+g*1.2>=pilih[0]) break;
        if(K.every((k,n)=>!bentrok(u.g[n],{x0:k.x0+dx,x1:k.x1+dx,y0:k.y0+dy,y1:k.y1+dy,ink:[k.ink[0]+dx,k.ink[1]+dy,k.ink[2]+dx,k.ink[3]+dy]},abai))){pilih=[c+g*1.2,g,dx,dy]; break;} } }
    return pilih; };
  const balik=u=>u.g.forEach(i=>pasang(E[i],O[i],...kini[i]));
  const naik=u=>{ for(let s=TARGET;s>Math.max(...u.g.map(i=>kini[i][0]))+.01;s-=.5){ const p=coba(u,s); if(p){ const [,g,dx,dy]=p; u.g.forEach((i,n)=>{kini[i]=[s,O[i].x+dx,O[i].y+(n-(u.g.length-1)/2)*g+dy]; pasang(E[i],O[i],...kini[i]); C[i]=ukur(i);}); return true; } } balik(u); return false; };
  // kelompok yang tidak muat bersama: tiap anggota dicari letaknya sendiri, tetapi ukurannya tetap sama
  const lepas=u=>{ const k0=u.g.map(i=>kini[i].slice()); for(let s=TARGET;s>k0[0][0]+.01;s-=.5){ let ok=true;
      for(const i of u.g){ const p=coba({j:'s',g:[i]},s); if(!p){ok=false;break;} kini[i]=[s,O[i].x+p[2],O[i].y+p[3]]; pasang(E[i],O[i],...kini[i]); C[i]=ukur(i); }
      if(ok) return; u.g.forEach((i,n)=>{kini[i]=k0[n].slice(); pasang(E[i],O[i],...kini[i]); C[i]=ukur(i);}); } };
  for(let lewat=0;lewat<3;lewat++) for(const u of U){ if(u.g.every(i=>kini[i][0]>=TARGET)) continue; if(!naik(u)&&u.g.length>1&&lewat===1) lepas(u); }
  const out={}; E.forEach((el,i)=>{const k=kini[i]; if(k[0]!==O[i].s) out[i]=[el.textContent,O[i].s,+k[0].toFixed(1),+(k[1]-O[i].x).toFixed(1),+(k[2]-O[i].y).toFixed(1)];});
  return {id:svg.dataset.id,label:svg.getAttribute('aria-label'),out,kecil:E.map((el,i)=>[el.textContent,kini[i][0]]).filter(q=>q[1]<TARGET)};
}
"""


def main():
    modul = [int(a) for a in sys.argv[1:] if a.isdigit()] or list(range(1, 15))
    pustaka.PAKAI_UKURAN = False
    berkas = SCR / "ukuran_teks.json"
    data = json.loads(berkas.read_text(encoding="utf-8")) if berkas.exists() else {}
    ukur_js = (SCR.parent / "cad-modul" / "ukur_gambar.js").read_text(encoding="utf-8").split("const pre = document")[0]
    gambar = PG.kumpulkan(modul)

    def satu(potong):
        bag = []
        for gid, s in potong:
            w, h = s.split('viewBox="0 0 ')[1].split('"')[0].split()[:2]
            bag.append(s.replace("<svg ", f'<svg width="{w}" height="{h}" data-id="{gid}" ', 1))
        kepala = '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">'
        skrip = ("Promise.all(['400 11px Inter','600 11px Inter','700 11px Inter'].map(f=>document.fonts.load(f))).then(()=>document.fonts.ready).then(()=>{"
                 + ukur_js + JS + "const pre=document.createElement('pre'); pre.textContent='DA'+'TA>>'+JSON.stringify([...document.querySelectorAll('svg[data-id]')].map(cari))+'<<DA'+'TA'; document.body.appendChild(pre);})"
                 ".catch(e=>{document.body.textContent='GALAT '+e.stack})")
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            f = pathlib.Path(tmp) / "c.html"
            f.write_text(f'<!doctype html><meta charset="utf-8">{kepala}<body>{"".join(bag)}<script>{skrip}</script>', encoding="utf-8")
            r = subprocess.run([PG.INTI.cari_chrome(), "--headless=new", "--disable-gpu", "--no-first-run", f"--user-data-dir={tmp}/p",
                                "--virtual-time-budget=30000", "--dump-dom", f.as_uri()], capture_output=True, timeout=600)
        k = r.stdout.decode("utf-8", "replace")
        m = re.search(r"DATA&gt;&gt;(.*?)&lt;&lt;DATA", k, re.S)
        if not m:
            sys.exit("gagal: " + k[-600:])
        return json.loads(html.unescape(m.group(1)))

    import concurrent.futures as cf
    with cf.ThreadPoolExecutor(6) as ex:
        hasil = sum(ex.map(satu, [gambar[i::12] for i in range(12) if gambar[i::12]]), [])
    for d in sorted(hasil, key=lambda d: [int(x) for x in re.findall(r"\d+", d["id"])]):
        data[d["label"]] = d["out"]
        print(d["id"], "dibesarkan", len(d["out"]), "| masih kecil:", d["kecil"])
    berkas.write_text("{\n" + ",\n".join(f'"{k}": {json.dumps(v, ensure_ascii=False)}' for k, v in data.items()) + "\n}\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
