from PIL import Image
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
a=np.load('assets/raw/quarry.npy')
a=gaussian_filter(a,[.78,.78,0])
t=Image.fromarray((np.sqrt(np.clip(a/16,0,1))*255+.5).astype('uint8'))
t.save('public/generated/quarry-gi.webp',quality=98,method=5)
t.thumbnail((900,450));t.save('devlog/progress/2026-12-15_open_quarry_light.png')
