# Langkah 2 dari 3 (lihat ekspor.mjs): render ortografik Cycles (CPU) dari <folder kerja>/adegan ke <folder kerja>/render.
# Pantulan memakai studio.exr bawaan Blender (Poly Haven studio_small_01, CC0). Gambar komponen berlatar transparan.
import bpy, json, sys, os, math, numpy as np
from mathutils import Vector, Matrix
A=sys.argv[sys.argv.index('--')+1:]; D=os.path.abspath(A[0]); SKALA=float(A[1]); PILIH=A[2:]
OUT=os.path.join(D,'render'); os.makedirs(OUT,exist_ok=True)
ISO=(1,-1,1)
# nama: (adegan, arah kamera, piksel lebar maks, lantai?, tepi mm)
JOB={
 'langkah-pelat':('langkah-urai',ISO,620,1,12),'langkah-urai':('langkah-urai',ISO,620,1,12),'bom':('bom',ISO,1300,1,14),
 **{f'joint-{i}':(f'joint-{i}',ISO,640,1,12) for i in range(6)},
 'engkol-atas':('engkol-atas',(0,0,1),1400,1,24),
 'bagian-dasar':('bagian-dasar',(0,0,1),1000,0,1),'bagian-engkol':('bagian-engkol',(0,0,1),500,0,1),'bagian-batang':('bagian-batang',(0,0,1),900,0,1),'bagian-peluncur':('bagian-peluncur',(0,0,1),420,0,1),
 'bus-longgar':('bus-longgar',(0,-1,0),760,0,1),'bus-sesak':('bus-sesak',(0,-1,0),760,0,1),'bus-saja':('bus-saja',(0,-1,0),700,0,1),'poros-muka':('poros-muka',(0,-1,0),520,0,1),
 'pelat-boss':('pelat-boss',(0,-1,0),1000,2,20),'massa-pelat-atas':('massa-pelat',(0,0,1),800,0,1),'massa-pelat-depan':('massa-pelat',(0,-1,0),800,0,1),'massa-boss-atas':('massa-boss',(0,0,1),300,0,1),'massa-boss-depan':('massa-boss',(0,-1,0),360,0,1),
 'pelat-pin':('pelat-pin',ISO,900,1,30),
 'sabuk':('sabuk',(0,0,1),1300,1,26),'puli-1':('puli-1',(0,0,1),420,0,1),'puli-2':('puli-2',(0,0,1),700,0,1),
 'pendorong':('pendorong',(0,-1,0),1500,0,2),
}
def bahan(k):
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']
    c=[((k['c']>>s)&255)/255 for s in (16,8,0)]; c=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c]
    if k['id']=='sabuk': c=[.055,.055,.057]
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Metallic'].default_value=k['m']; b.inputs['Roughness'].default_value=k['r']
    if k['cat']: b.inputs['Coat Weight'].default_value=.3; b.inputs['Coat Roughness'].default_value=.25
    t=n.nodes.new('ShaderNodeTexCoord'); mp=n.nodes.new('ShaderNodeMapping'); nz=n.nodes.new('ShaderNodeTexNoise'); bp=n.nodes.new('ShaderNodeBump')
    n.links.new(t.outputs['Object'],mp.inputs[0]); n.links.new(mp.outputs[0],nz.inputs['Vector'])
    if k['cat']: mp.inputs['Scale'].default_value=(1.4,)*3; nz.inputs['Detail'].default_value=3; bp.inputs['Strength'].default_value=.05
    elif k['kardus']:
        mp.inputs['Scale'].default_value=(.12,.12,1.2); nz.inputs['Detail'].default_value=8; bp.inputs['Strength'].default_value=.12; b.inputs['Base Color'].default_value=(.46,.27,.12,1)
    else: mp.inputs['Scale'].default_value=(.02,1.1,1.1); nz.inputs['Detail'].default_value=8; bp.inputs['Strength'].default_value=.10 if k['halus'] else .03
    bp.inputs['Distance'].default_value=.2; n.links.new(nz.outputs[0],bp.inputs['Height']); n.links.new(bp.outputs[0],b.inputs['Normal'])
    if k['m']>.5:
        r=n.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value=.3; r.inputs[2].default_value=.7; r.inputs[3].default_value=max(.12,k['r']-.12); r.inputs[4].default_value=k['r']+.14
        n.links.new(nz.outputs[0],r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Roughness'])
    return m
def muat(nama):
    semua=[]
    for i,k in enumerate(json.load(open(os.path.join(D,'adegan',nama+'.json')))):
        P=np.array(k['P'],np.float32).reshape(-1,3); N=np.array(k['N'],np.float32).reshape(-1,3); semua.append(P)
        me=bpy.data.meshes.new('x'); n=len(P)//3
        me.vertices.add(len(P)); me.vertices.foreach_set('co',P.ravel()); me.loops.add(len(P)); me.loops.foreach_set('vertex_index',np.arange(len(P)))
        me.polygons.add(n); me.polygons.foreach_set('loop_start',np.arange(n)*3); me.polygons.foreach_set('use_smooth',np.ones(n,bool)); me.update()
        me.normals_split_custom_set(N.tolist()); me.materials.append(bahan(k))
        bpy.context.collection.objects.link(bpy.data.objects.new(k['id'],me))
    return np.vstack(semua)
def lampu(pusat,arah,uk,kuat,R):
    l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size=uk[0]*R; l.size_y=uk[1]*R; l.energy=kuat*R*R; o=bpy.data.objects.new('l',l)
    v=Vector(arah).normalized(); o.location=pusat+v*R*3; o.rotation_euler=v.to_track_quat('Z','Y').to_euler(); bpy.context.collection.objects.link(o)
for nama in (PILIH or JOB):
    adegan,arah,px,lantai,tepi=JOB[nama]
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
    P=muat(adegan)
    if nama=='langkah-pelat':
        for ob in list(bpy.data.objects):
            if ob.name.split('.')[0]!='pelat': bpy.data.objects.remove(ob)
    f=Vector(arah).normalized(); up=Vector((0,1,0)) if abs(f.z)>.99 else Vector((0,0,1)); ka=up.cross(f).normalized(); at=f.cross(ka)
    a=P@np.array(ka); b=P@np.array(at); d=P@np.array(f)
    x0,x1,y0,y1=[float(v) for v in (a.min()-tepi,a.max()+tepi,b.min()-tepi,b.max()+tepi)]; w,h=x1-x0,y1-y0; asp=1.2 if nama[:5] in ('joint','langk') else 1.87 if nama=='bom' else 0
    if asp:
        if w/h<asp: q=(h*asp-w)/2; x0-=q; x1+=q
        else: q=(w/asp-h)/2; y0-=q; y1+=q
        w,h=x1-x0,y1-y0
    ppm=px*SKALA/max(w,h)
    pusat=ka*((x0+x1)/2)+at*((y0+y1)/2)+f*float((d.min()+d.max())/2); R=max(w,h)/2
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=max(w,h); c.clip_end=1e5; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); s.camera=o
    M=Matrix((ka,at,f)).transposed().to_4x4(); M.translation=pusat+f*(R*8+400); o.matrix_world=M
    s.render.resolution_x=round(w*ppm); s.render.resolution_y=round(h*ppm); s.render.resolution_percentage=100
    wd=bpy.data.worlds.new('w'); s.world=wd; wd.use_nodes=True; nt=wd.node_tree; bg=nt.nodes['Background']
    e=nt.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(os.path.join(bpy.utils.resource_path('LOCAL'),'datafiles','studiolights','world','studio.exr'))
    hs=nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=.1; ad=nt.nodes.new('ShaderNodeMixRGB'); ad.blend_type='ADD'; ad.inputs[0].default_value=1; ad.inputs[2].default_value=(.42,.42,.42,1)
    nt.links.new(e.outputs[0],hs.inputs['Color']); nt.links.new(hs.outputs[0],ad.inputs[1]); nt.links.new(ad.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.55
    Q=lambda x,y,z:(ka*x+at*y+f*z)
    lampu(pusat,Q(-.9,1.1,1.5),(1.6,1.6),(48 if arah==(0,-1,0) else 75),R); datar=arah!=ISO; lampu(pusat,Q(1.5,.3,.9),(1.0,1.8),20,R); lampu(pusat,Q(.15,.25,1),(1.2,2.2),(5 if arah==(0,-1,0) else 11) if datar else 16,R)
    if lantai:
        z=float(P[:,2].min())-.2; me=bpy.data.meshes.new('f'); q=R*60; me.from_pydata([(-q,-q,z),(q,-q,z),(q,q,z),(-q,q,z)],[],[(0,1,2,3)]); fo=bpy.data.objects.new('f',me); bpy.context.collection.objects.link(fo)
        fm=bpy.data.materials.new('f'); fm.use_nodes=True; fb=fm.node_tree.nodes['Principled BSDF']; fb.inputs['Base Color'].default_value=(.011,.011,.0115,1); fb.inputs['Roughness'].default_value=.55 if lantai==2 else .8; fb.inputs['Specular IOR Level'].default_value=.25; me.materials.append(fm)
    s.render.engine='CYCLES'; cy=s.cycles; cy.device='CPU'; cy.samples=40; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=6; cy.use_adaptive_sampling=True
    s.render.film_transparent=not lantai or lantai==2; s.view_settings.view_transform='AgX' if 'AgX' in [i.identifier for i in s.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
    s.view_settings.view_transform='Standard'; s.view_settings.exposure=-.15
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.filepath=os.path.join(OUT,nama+'.png')
    bpy.ops.render.render(write_still=True)
    json.dump({'ppm':ppm,'ox':-x0*ppm,'oy':y1*ppm,'ka':list(ka),'at':list(at),'w':s.render.resolution_x,'h':s.render.resolution_y,'lantai':lantai},open(os.path.join(OUT,nama+'.json'),'w'))
    print('SELESAI',nama,s.render.resolution_x,s.render.resolution_y,flush=True)
