# Langkah 3 dari 3 (lihat ekspor.mjs): PNG render → webp + ukuran.json di Gambar/Modul-11.
import json,glob,os,sys
from PIL import Image,ImageDraw
K=sys.argv[1]; out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../Pemodelan-Computer-Aided-Design/Gambar/Modul-11'); os.makedirs(out,exist_ok=True); uk={}; tot=0
for f in sorted(glob.glob(K+'/render/*.png')):
    n=os.path.basename(f)[:-4]; i=Image.open(f).convert('RGBA'); j=json.load(open(f'{K}/render/{n}.json')); assert (j['w'],j['h'])==i.size,n
    if j['lantai']==1:
        k=4; m=Image.new('L',(i.width*k,i.height*k),0); ImageDraw.Draw(m).rounded_rectangle((0,0,m.width-1,m.height-1),max(i.size)*.022*k,fill=255); i.putalpha(m.resize(i.size,Image.LANCZOS))
    i.save(f'{out}/{n}.webp',quality=84,method=6,alpha_quality=90); tot+=os.path.getsize(f'{out}/{n}.webp')
    uk[n]={k:([round(v,6) for v in j[k]] if isinstance(j[k],list) else round(j[k],4)) for k in ('ppm','ox','oy','ka','at','w','h')}
json.dump(uk,open(f'{out}/ukuran.json','w',newline='\n'),indent=1); print(len(uk),tot//1024,'KB')
