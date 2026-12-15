from PIL import Image
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
import sys
level=sys.argv[1] if len(sys.argv)>1 else 'flooded'
a=np.load(f'assets/raw/{level}.npy')
a=gaussian_filter(a,[.78,.78,0])
t=Image.fromarray((np.sqrt(np.clip(a/16,0,1))*255+.5).astype('uint8'))
t.save(f'public/generated/{level}-gi.webp',quality=98,method=5)
t.thumbnail((900,450));t.save(f'devlog/progress/2026-12-15_stage3_{level}_light.png')
