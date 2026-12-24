import sys; sys.path.insert(0,'.')
from set import *
S=int(sys.argv[1]) if len(sys.argv)>1 else 24; px=int(sys.argv[2]) if len(sys.argv)>2 else 200
for t in 'PNBRQK':
    reset(); sc=cycles(px,px,S); M=mats(); MM=marbles(); obs=MAKE[t](); widen(t,obs)
    world((.75,.8,.9),.22); area((-4.2,-3.2,5),1.8,430,(1,.95,.88)); area((4,-3,2.5),3,45,(.8,.9,1)); area((2.4,3.2,3.2),1.6,380,(1,.96,.9)); area((-3.2,2.6,2.2),1.4,260,(.9,.95,1))
    h={'P':1.365,'N':1.76,'B':1.855,'R':1.38,'Q':1.985,'K':2.31}[t]; el=math.radians(24); 
    # each piece is framed to fill its square, but a pawn stays smaller than a king
    size={'P':1.76,'N':1.93,'B':2.06,'R':1.72,'Q':2.13,'K':2.33}[t]; mid=h/2
    cam((0,-8*math.cos(el),mid+8*math.sin(el)),(0,0,mid),ortho=size)
    for k,MS in (('',M),('m_',MM)):
      for c in 'wb':
        for o in obs: o.data.materials.clear(); o.data.materials.append(MS[c])
        sc.render.filepath=f'out/{k}{c}{t}.png'; bpy.ops.render.render(write_still=True)
