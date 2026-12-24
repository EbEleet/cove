import os,numpy as np
from PIL import Image,ImageFilter,ImageEnhance
os.makedirs('web',exist_ok=True)
for k,p in(('wood',''),('marble','m_')):
  for c in 'wb':
    for t in 'KQRBNP':
      a=Image.open(f'out/{p}{c}{t}.png').convert('RGBA'); n=a.width; al=np.asarray(a)[...,3]; ys,xs=np.where(al>40); 
      rgb=a.convert('RGB')
      if c=='w': rgb=ImageEnhance.Color(ImageEnhance.Contrast(ImageEnhance.Brightness(rgb).enhance(1.05)).enhance(1.10)).enhance(1.12 if k=='wood' else 1)
      else: rgb=ImageEnhance.Brightness(rgb).enhance(1.12)
      rgb.putalpha(a.getchannel('A'))
      # soft contact shadow on the board, down and to the right (light comes from the upper left)
      base=ys.max(); row=xs[ys>base-n*.10]; cx=(row.min()+row.max())/2; w=(row.max()-row.min())/2
      Y,X=np.mgrid[0:n,0:n]; d=((X-cx-w*.26)/(w*1.10))**2+((Y-(base-w*.42)-w*.10)/(w*.56))**2; sh=np.clip(1.15-d,0,1)*150
      sh=Image.fromarray(sh.astype('uint8')).filter(ImageFilter.GaussianBlur(n*.022)); o=Image.new('RGBA',(n,n),(18,8,2,0)); o.putalpha(sh)
      # a thin dark edge keeps light pieces readable on light squares
      e=a.getchannel('A').filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.6)).point(lambda v:int(v*(.62 if c=='w' else .35))); ed=Image.new('RGBA',(n,n),(40,20,8,0) if k=='wood' else (30,32,38,0)); ed.putalpha(e)
      o=Image.alpha_composite(Image.alpha_composite(o,ed),rgb); o.save(f'web/{k}{c}{t}.webp',quality=82,method=6)
b=Image.open('out/board.png').convert('RGB'); b=ImageEnhance.Contrast(ImageEnhance.Color(b).enhance(1.35)).enhance(1.06); r,g,bl=b.split(); b=Image.merge('RGB',(r.point(lambda v:min(255,int(v*1.05))),g.point(lambda v:int(v*.99)),bl.point(lambda v:int(v*.80)))); b.resize((960,960),Image.LANCZOS).save('web/board.webp',quality=78,method=6)
h=Image.open('out/hero.png').convert('RGB'); h=ImageEnhance.Color(h).enhance(1.12); h.save('web/hero.webp',quality=76,method=6)
print(sum(os.path.getsize('web/'+f) for f in os.listdir('web'))//1024,'KB',os.path.getsize('web/board.webp')//1024,os.path.getsize('web/hero.webp')//1024)
