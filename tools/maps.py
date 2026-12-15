import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from pathlib import Path
p=Path('assets/raw');o=Path('public/generated')
a=np.load(p/'light.npy')
a=gaussian_filter(a,[.83,.83,0])
t=Image.fromarray((np.sqrt(np.clip(a/16,0,1))*255+.5).astype('uint8'))
t.save(o/'gi.webp',quality=98,method=5); t.thumbnail((900,450));t.save('devlog/progress/2026-12-15_stage1_irradiance_fixed.png')
for base,name in [('rocky_terrain_02','bed'),('rock_face_03','wall'),('rock_boulder_dry','stone')]:
 def m(k):return Image.open(p/(base+'_'+k+'.jpg'))
 color=np.asarray(m('Diffuse').convert('RGB'),np.float32)
 occ=np.asarray(m('AO').convert('L'),np.float32)/255.
 color=color*(.28+.72*occ[:,:,None])
 n=m('nor_gl').convert('RGB')
 for kind,img in [('color',Image.fromarray(np.uint8(color.clip(0,255)))),('normal',n),('rough',m('Rough').convert('L'))]:
    img.thumbnail((2048,2048) if name!='stone' and kind!='rough' else (1024,1024))
    img.save(o/(name+'-'+kind+'.webp'),quality=92 if kind=='normal' else 87,method=5)
