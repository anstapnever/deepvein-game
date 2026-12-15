"""Real motor and fire recordings from Freesound CC0. See assets/LICENSES.md."""
from pathlib import Path
import subprocess
import requests
import numpy as np
import soundfile as sf
from scipy.signal import butter,sosfilt
def sample(k,author,starts,length,name):
    dst=Path('assets/raw/audio')/(str(k)+'.mp3')
    if not dst.exists():
        url=f'https://cdn.freesound.org/previews/{k//1000}/{k}_{author}-hq.mp3'
        r=requests.get(url,timeout=120)
        r.raise_for_status()
        dst.write_bytes(r.content)
    for idx,start in enumerate(starts):
        with sf.SoundFile(dst) as f:
            rate=f.samplerate
            f.seek(round(rate*start))
            a=f.read(round(length*rate),always_2d=True).mean(axis=1)
        a=sosfilt(butter(2,[80,6600],btype='bandpass',fs=rate,output='sos'),a)
        a*=.79/np.max(np.abs(a))
        if len(starts)==1:
            n=rate//2
            t=np.linspace(0,1,n)
            a=np.concatenate([a[n:-n],a[-n:]*(1-t)+a[:n]*t])
        else:
            n=round(rate*.045)
            a[:n]*=np.linspace(0,1,n)
            a[-n:]*=np.linspace(1,0,n)
        out='public/generated/audio/'+name+(str(idx) if len(starts)>1 else '')+'.mp3'
        subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','-','-ar','32000','-b:a','96k',out],input=a.astype('float32').tobytes(),check=True)
sample(574091,97550,[1.55,2.12,2.81,19.2,19.93],.399,'motor')
sample(595247,10912485,[.8],19,'hearth')
