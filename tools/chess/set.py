import bpy, bmesh, numpy as np, math, sys
from mathutils import Vector
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(name,v,f,smooth=True):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(map(float,x)) for x in v],[],[tuple(map(int,x)) for x in f]); m.update()
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); return o
def curve(pts):
    """pts: (r,z,sharp). smooth Catmull between sharp corners"""
    out=[]; n=len(pts)
    segs=[];cur=[pts[0]]
    for p in pts[1:]:
        cur.append(p)
        if p[2]: segs.append(cur);cur=[p]
    if len(cur)>1: segs.append(cur)
    for s in segs:
        P=[np.array(p[:2],float) for p in s]
        if len(P)==2:
            for t in np.linspace(0,1,4)[:-1]: out.append(P[0]*(1-t)+P[1]*t)
            continue
        P=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]
        for i in range(1,len(P)-2):
            for t in np.linspace(0,1,9)[:-1]:
                a,b,c,d=P[i-1:i+3]; out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    out.append(np.array(pts[-1][:2],float)); return np.array(out)
def lathe(name,pts,N=128,mod=None):
    c=curve(pts); c[:,0]=np.maximum(c[:,0],0); M=len(c); v=[];f=[]
    for i,(r,z) in enumerate(c):
        for j in range(N):
            a=2*math.pi*j/N; rr,zz=(r,z) if mod is None else mod(r,z,a); v.append((rr*math.cos(a),rr*math.sin(a),zz))
    for i in range(M-1):
        for j in range(N):
            k=(j+1)%N; f.append((i*N+j,i*N+k,(i+1)*N+k,(i+1)*N+j))
    o=mesh(name,v,f); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.holes_fill(bm,edges=bm.edges,sides=0); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    b=o.modifiers.new('b','BEVEL'); b.width=.008; b.segments=2; b.limit_method='ANGLE'; b.angle_limit=math.radians(38)
    o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    return o
S=1
def foot(R,h=0):  # weighted Staunton base
    return [(0,0,1),(R,0,1),(R*1.0,.05,1),(R*1.0,.09,0),(R*.97,.15,0),(R*.88,.19,1),(R*.88,.21,1),(R*.84,.25,0),(R*.70,.33,0)]
def boolean(o,cut):
    m=o.modifiers.new('c','BOOLEAN'); m.object=cut; m.operation='DIFFERENCE'; m.solver='EXACT'; cut.hide_render=True; cut.hide_viewport=True
def ball(r,loc,seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=loc,segments=seg,ring_count=seg//2); o=bpy.context.object; bpy.ops.object.shade_smooth(); return o
def box(sx,sy,sz,loc,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=(sx,sy,sz); return o
def collar(r,z,s=1): # stacked rings
    return [(r*.72,z,1),(r*1.0,z+.02,1),(r*1.04,z+.045,0),(r*1.0,z+.07,1),(r*.78,z+.085,1),(r*.86,z+.10,1),(r*.88,z+.12,0),(r*.84,z+.14,1),(r*.62,z+.155,1)]
def pawn():
    return [lathe('P',foot(.39)+[(.245,.46,0),(.17,.62,0),(.145,.76,0),(.15,.84,1)]+[(.27,.86,1),(.285,.885,0),(.26,.915,1),(.16,.93,1),(.13,.945,1)]+[(.19,1.0,0),(.235,1.09,0),(.24,1.15,0),(.215,1.25,0),(.14,1.335,0),(.0,1.365,1)])]
def rook():
    o=lathe('R',foot(.43)+[(.30,.42,0),(.245,.58,0),(.23,.78,0),(.245,.93,1),(.31,.95,1),(.325,.975,0),(.31,1.0,1),(.26,1.015,1),(.27,1.06,0),(.33,1.13,1),(.345,1.15,1),(.345,1.38,1),(.255,1.38,1),(.25,1.24,1),(0,1.23,1)])
    for k in range(3): boolean(o,box(.105,.9,.24,(0,0,1.40),(0,0,math.radians(30+60*k))))
    return [o]
def bishop():
    o=lathe('B',foot(.41)+[(.255,.46,0),(.175,.66,0),(.145,.86,0),(.15,1.02,1)]+collar(.26,1.03)+[(.15,1.2,1),(.20,1.26,0),(.235,1.36,0),(.225,1.47,0),(.17,1.60,0),(.095,1.70,0),(.055,1.725,1),(.05,1.74,1),(.08,1.775,0),(.075,1.82,0),(.0,1.855,1)])
    boolean(o,box(.6,.9,.042,(.17,0,1.55),(0,math.radians(-52),0)))
    return [o]
def queen():
    def mod(r,z,a):
        if z>1.735 and r>.16:
            k=min(1,(z-1.735)/.085); s=.5+.5*math.cos(a*9); return r,z-k*.07*(1-s**.6)
        return r,z
    o=lathe('Q',foot(.45)+[(.29,.48,0),(.20,.72,0),(.16,.98,0),(.165,1.18,1)]+collar(.29,1.19)+[(.165,1.36,1),(.175,1.44,0),(.215,1.60,0),(.275,1.75,0),(.30,1.82,1),(.262,1.82,1),(.215,1.76,1),(.17,1.78,0),(.08,1.86,0),(.055,1.87,1),(.085,1.905,0),(.08,1.955,0),(0,1.985,1)],180,mod)
    return [o]
def king():
    o=lathe('K',foot(.46)+[(.30,.50,0),(.21,.76,0),(.175,1.04,0),(.18,1.26,1)]+collar(.30,1.27)+[(.18,1.44,1),(.19,1.52,0),(.23,1.68,0),(.28,1.83,0),(.285,1.86,1),(.255,1.885,1),(.19,1.94,0),(.09,1.985,0),(.06,2.0,1),(.075,2.03,0),(.05,2.06,1),(0,2.06,1)])
    a=[]
    def arm(pts):
        v=[(x,y,z) for y in(-.036,.036) for x,z in pts]; n=len(pts); f=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
        c=mesh('x',v,f,False); b=c.modifiers.new('b','BEVEL'); b.width=.012; b.segments=3; a.append(c)
    w,t,L=.03,.062,.12; cz=2.19
    arm([(-t,cz-.15),(t,cz-.15),(w,cz-w),(L,cz-t),(L,cz+t),(w,cz+w),(t,cz+L),(-t,cz+L),(-w,cz+w),(-L,cz+t),(-L,cz-t),(-w,cz-w)])
    return [o]+a
def knight():
    from scipy import ndimage as nd; from skimage import measure, draw
    # side outline, facing left. x,z in units; drawn as a closed Catmull curve with corners
    P=[(.30,.40,1),(.335,.60,0),(.36,.85,0),(.345,1.10,0),(.27,1.34,0),(.15,1.52,0),(.045,1.615,0),(.02,1.76,1),(-.045,1.665,0),(-.085,1.60,1),(-.17,1.53,0),(-.235,1.42,0),(-.29,1.30,0),(-.375,1.175,0),(-.425,1.08,0),(-.42,.995,0),(-.37,.94,0),(-.315,.945,1),(-.285,.975,0),(-.22,1.0,0),(-.13,1.03,0),(-.055,1.04,1),(-.075,.965,0),(-.15,.86,0),(-.225,.74,0),(-.27,.60,0),(-.28,.40,1)]
    c=curve(P+[P[0]]); res=230; pad=.12
    X=lambda x:(x+.56)*res; Z=lambda z:(z-.28)*res
    W,H=int(1.05*res),int(1.62*res); im=np.zeros((W,H),bool); rr,cc=draw.polygon(X(c[:,0]),Z(c[:,1]),(W,H)); im[rr,cc]=1
    d=nd.distance_transform_edt(im)/res; xs=np.arange(W)/res-.56; zs=np.arange(H)/res+.28; XX,ZZ=np.meshgrid(xs,zs,indexing='ij')
    lim=np.interp(ZZ,[.4,.7,1.0,1.3,1.6,1.8],[.25,.215,.19,.17,.11,.05]); lim=np.where(XX<-.15,np.minimum(lim,np.interp(XX,[-.43,-.3,-.15],[.095,.115,.175])),lim)
    R=lim*1.0; q=np.clip(d/R,0,1); h=lim*np.sqrt(1-(1-q)**2); h=nd.gaussian_filter(h,2.0)*(im)
    # mane: locks along the back of the neck
    back=np.array([(.335,.52),(.35,.85),(.335,1.10),(.262,1.33),(.145,1.50),(.05,1.60)]); 
    bb=curve([(x,z,0) for x,z in back]); from scipy.spatial import cKDTree
    t,idx=cKDTree(bb).query(np.c_[XX.ravel(),ZZ.ravel()]); t=t.reshape(W,H); s=(idx/len(bb)).reshape(W,H)
    band=np.clip(1-t/.155,0,1); lock=np.abs(((s*7.0+t*4.2)%1)-.5)*2
    edge=np.exp(-((t-.155)/.014)**2)*(ZZ<1.56)*(ZZ>.5)
    h=h-.020*(band>0)*np.clip((lock-.72)/.28,0,1)**1.0*(ZZ>.45)-.022*edge+.010*(band>0)
    def dent(x,z,r,a,sx=1,sz=1): 
        nonlocal h; h=h-a*np.exp(-(((XX-x)/sx)**2+((ZZ-z)/sz)**2)/r**2)
    dent(-.145,1.375,.045,.030); dent(-.135,1.37,.024,-.034)            # eye socket, eye
    dent(-.375,1.075,.018,.03); dent(-.10,1.10,.06,-.022)               # nostril, cheek
    def groove(p,w,a):
        nonlocal h; g=curve([(x,z,0) for x,z in p]); tt,_=cKDTree(g).query(np.c_[XX.ravel(),ZZ.ravel()]); h=h-a*np.exp(-(tt.reshape(W,H)/w)**2)
    groove([(-.41,1.01),(-.355,1.03),(-.30,1.055)],.010,.03)            # mouth
    groove([(-.055,1.04),(.0,1.09),(.02,1.18),(-.01,1.27)],.014,.018)   # jaw
    groove([(-.085,1.60),(-.035,1.60),(.0,1.63),(.012,1.70)],.012,.02)  # ear
    groove([(-.20,1.45),(-.15,1.435),(-.10,1.40)],.010,.012)            # brow
    D=int(.30*res); ys=np.arange(-D,D+1)/res; vol=h[:,None,:]-np.abs(ys)[None,:,None]; vol=np.where(im[:,None,:],vol,-np.minimum(.05,nd.distance_transform_edt(~im)/res)[:,None,:]-0*ys[None,:,None])
    vol=nd.gaussian_filter(vol,1.0)
    v,f,_,_=measure.marching_cubes(vol[::1,::1,::1],0.0,step_size=2); v=v/res; v[:,0]-=.56; v[:,1]-=D/res; v[:,2]+=.28
    o=mesh('N',v,f[:,::-1]); m=o.modifiers.new('s','SMOOTH'); m.iterations=3; m.factor=.4
    b=lathe('Nb',foot(.43)+[(.335,.36,0),(.34,.40,1),(.355,.42,0),(.34,.45,1),(.30,.46,1),(0,.46,1)])
    return [o,b]
MAKE=dict(P=pawn,R=rook,B=bishop,Q=queen,K=king,N=knight)
def wood(name,a,b,ring,rough,coat=.35,scale=1.0,axis='Z',dark=False):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=[x for x in n if x.type=='BSDF_PRINCIPLED'][0]
    tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(5*scale,5*scale,.55*scale) if axis=='Z' else (.55*scale,5*scale,5*scale)
    no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.2; no.inputs['Detail'].default_value=7; no.inputs['Distortion'].default_value=.8
    f2=n.new('ShaderNodeTexNoise'); f2.inputs['Scale'].default_value=16; f2.inputs['Detail'].default_value=3
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.30; r.color_ramp.elements[0].color=(*a,1); r.color_ramp.elements[1].position=.72; r.color_ramp.elements[1].color=(*b,1)
    mx=n.new('ShaderNodeMixRGB'); mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=ring; r2=n.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position=.38; r2.color_ramp.elements[1].position=.62; r2.color_ramp.elements[0].color=(.45,.4,.36,1)
    l.new(tc.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],no.inputs['Vector']); l.new(mp.outputs[0],f2.inputs['Vector']); l.new(no.outputs[0],r.inputs[0]); l.new(f2.outputs[0],r2.inputs[0]); l.new(r.outputs[0],mx.inputs[1]); l.new(r2.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],p.inputs['Base Color'])
    p.inputs['Roughness'].default_value=rough; p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.12
    return m
def mats(): return {'w':wood('w',(.72,.47,.22),(.86,.64,.36),.25,.38,.4), 'b':wood('b',(.030,.016,.010),(.075,.036,.020),.35,.30,.6)}
def cycles(w,h,s,transparent=True):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=s; sc.cycles.use_denoising=True; sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.film_transparent=transparent; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
    sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA' if transparent else 'RGB'; sc.cycles.max_bounces=6
    return sc
def area(loc,size,power,col=(1,1,1),to=(0,0,.8)):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=power; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def world(c,s):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(*c,1); b.inputs[1].default_value=s
def cam(loc,to,ortho=None,lens=50):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera=o
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    else: c.lens=lens
    return o

def marble(name,a,b,rough=.12):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=[x for x in n if x.type=='BSDF_PRINCIPLED'][0]
    tc=n.new('ShaderNodeTexCoord'); no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.6; no.inputs['Detail'].default_value=9; no.inputs['Distortion'].default_value=1.6
    r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.40; e[0].color=(*a,1); e[1].position=.60; e[1].color=(*a,1); k=e.new(.497); k.color=(*b,1); k=e.new(.46); k.color=(*a,1); k=e.new(.535); k.color=(*a,1)
    l.new(tc.outputs['Object'],no.inputs['Vector']); l.new(no.outputs[0],r.inputs[0]); l.new(r.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=rough; p.inputs['Coat Weight'].default_value=.3
    return m
def marbles(): return {'w':marble('mw',(.84,.83,.80),(.50,.51,.54)),'b':marble('mb',(.020,.023,.030),(.085,.085,.095))}
WIDE={'P':1.10,'N':1.10,'B':1.26,'R':1.06,'Q':1.30,'K':1.32}
def widen(t,obs):
    for o in obs:
        if o.name[:1] in 'x' : o.scale=(1.25,1.15,1.0); continue
        o.scale=(WIDE[t],WIDE[t],1)
