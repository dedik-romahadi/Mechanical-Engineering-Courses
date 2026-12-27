# Langkah 3 dari 3 (lihat ekspor.mjs): PNG render → webp + ukuran.json di folder `keluaran` modulnya; foto lain di folder itu dipertahankan.
import json,glob,os,sys
import numpy as np
from PIL import Image,ImageDraw
K=sys.argv[1]; JOB=json.load(open(K+'/job.json',encoding='utf8')); out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..',JOB['keluaran']); os.makedirs(out,exist_ok=True); tot=0
uk=json.load(open(out+'/ukuran.json')) if os.path.exists(out+'/ukuran.json') else {}
for f in sorted(glob.glob(K+'/render/*.png')):
    n=os.path.basename(f)[:-4]; i=Image.open(f).convert('RGBA'); j=json.load(open(f'{K}/render/{n}.json')); assert (j['w'],j['h'])==i.size,n
    lantai=JOB['foto'][n]['lantai']; tepi=JOB['foto'][n]['tepi']*j['ppm']
    if lantai==3:      # meja kerja yang memudar ke latar gambar: tidak ada tepi panel di belakang label
        y,x=np.mgrid[0:i.height,0:i.width]; r=tepi*1.6; dx=np.maximum(r-np.minimum(x,i.width-1-x),0); dy=np.maximum(r-np.minimum(y,i.height-1-y),0)
        u=np.clip((1-np.hypot(dx,dy)/r)*1.5,0,1); i.putalpha(Image.fromarray((u*u*(3-2*u)*255).astype(np.uint8)))
    if lantai==1:
        k=4; m=Image.new('L',(i.width*k,i.height*k),0); ImageDraw.Draw(m).rounded_rectangle((0,0,m.width-1,m.height-1),max(i.size)*.022*k,fill=255); i.putalpha(m.resize(i.size,Image.LANCZOS))
    i.save(f'{out}/{n}.webp',quality=84,method=6,alpha_quality=90); tot+=os.path.getsize(f'{out}/{n}.webp')
    uk[n]={k:([round(v,6) for v in j[k]] if isinstance(j[k],list) else round(j[k],4)) for k in ('ppm','ox','oy','ka','at','w','h')}
json.dump(uk,open(f'{out}/ukuran.json','w',newline='\n'),indent=1); print(len(uk),tot//1024,'KB')
