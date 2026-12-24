import sys; sys.path.insert(0,'.')
from set import *
import random
def tiles(obj_z=0,seed=3,light=None,dark=None):
    random.seed(seed); L=light or wood('bl',(.60,.40,.20),(.80,.60,.36),.35,.42,.25,.9,'X'); D=dark or wood('bd',(.085,.036,.017),(.20,.088,.040),.4,.42,.25,.9,'X'); out=[]
    for r in range(8):
        for c in range(8):
            o=box(1,1,.12,(0,0,0)); bpy.context.view_layer.update()
            me=o.data; off=Vector((random.uniform(-40,40),random.uniform(-40,40),random.uniform(-9,9))); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
            me.transform(__import__('mathutils').Matrix.Translation(off)); o.location=Vector((c-3.5,3.5-r,-.06+obj_z))-off
            b=o.modifiers.new('b','BEVEL'); b.width=.006; b.segments=2; me.materials.append(D if (r+c)%2 else L); out.append(o)
    return out
if __name__=='__main__':
    reset(); sc=cycles(1040,1040,48,False); tiles(); box(9,9,.02,(0,0,-.12)); world((1,1,1),.75); area((-6,7,9),5,900,(1,.96,.9),(0,0,0)); cam((0,0,20),(0,0,0),ortho=8)
    sc.render.filepath='out/board.png'; bpy.ops.render.render(write_still=True)
