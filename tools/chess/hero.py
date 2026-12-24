import sys; sys.path.insert(0,'.')
from set import *; from board import tiles
W,H,S=[int(x) for x in sys.argv[1:4]]
reset(); sc=cycles(W,H,S,False); M=mats(); tiles()
fr=wood('fr',(.030,.012,.007),(.075,.030,.015),.4,.35,.4,.6,'X')
for s in(-1,1):
    for v in ((9.3,.65,.34,(0,s*4.325,-.10)),(.65,8,.34,(s*4.325,0,-.10))):
        o=box(v[0],v[1],v[2],v[3]); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); b=o.modifiers.new('b','BEVEL'); b.width=.05; b.segments=4; o.data.materials.append(fr)
felt=bpy.data.materials.new('felt'); felt.use_nodes=True; p=[x for x in felt.node_tree.nodes if x.type=='BSDF_PRINCIPLED'][0]; p.inputs['Base Color'].default_value=(.006,.030,.021,1); p.inputs['Roughness'].default_value=.95; p.inputs['Sheen Weight'].default_value=.12
g=box(80,80,.02,(0,0,-.28)); g.data.materials.append(felt)
proto={}
for t in 'PNBRQK': proto[t]=MAKE[t](); widen(t,proto[t])
FEN='r3kb1r/p3qppp/2p2n2/1N2p1B1/2B1P3/1Q6/PPP2PPP/R3K2R'
k=.98
for r,row in enumerate(FEN.split('/')):
    c=0
    for ch in row:
        if ch.isdigit(): c+=int(ch); continue
        col='w' if ch.isupper() else 'b'
        for o in proto[ch.upper()]:
            d=o.copy(); d.data=o.data.copy(); d.data.materials.clear(); d.data.materials.append(M[col]); bpy.context.scene.collection.objects.link(d); a=0
            if ch.upper()=='N': a=math.radians(128 if col=='w' else 60)
            d.scale=Vector(o.scale)*k*.86
            d.rotation_euler=(0,0,a); d.location=(c-3.5,3.5-r,0.005)
            if o.name[:1]=='x': pass
        c+=1
for t in proto:
    for o in proto[t]: o.hide_render=True; o.location=(60,60,0)
for o in bpy.data.objects:
    if o.name.startswith('Cube') and o.hide_render: pass
world((.4,.55,.55),.05); area((-1.5,8.5,6),1.6,1150,(1,.80,.58),(-1,0,0)); area((-8,1,6),2.0,520,(1,.90,.78),(-2,0,.5)); area((8,3,4),4,120,(.65,.85,1),(0,0,0)); area((-3,-9,3),4,60,(.8,.95,1),(-2,0,.5))
c=cam((-5.35,-3.55,2.15),(-1.75,1.35,1.25),lens=46); c.data.dof.use_dof=True; c.data.dof.focus_distance=(Vector((-5.35,-3.55,2.15))-Vector((-2.5,.5,1.0))).length; c.data.dof.aperture_fstop=1.1
sc.view_settings.exposure=.1
sc.render.filepath='out/hero.png'; bpy.ops.render.render(write_still=True)
