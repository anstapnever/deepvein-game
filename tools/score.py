"""Edit CC0 recordings into level cues. Each edit is aligned to a musical phrase."""
from pathlib import Path
import subprocess
import requests
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt
sr=32000
def loop(k):
    dst=Path('assets/raw/audio')/f'{k}.mp3'
    if not dst.exists():
        r=requests.get(f'https://cdn.freesound.org/previews/629/{k}_12574855-hq.mp3',timeout=40)
        r.raise_for_status()
        dst.write_bytes(r.content)
    x,rate=sf.read(dst,dtype='float32',always_2d=True)
    x=resample_poly(x,sr,rate,axis=0)
    if x.shape[1]==1:x=np.repeat(x,2,axis=1)
    return x*(.12/np.sqrt(np.mean(x*x)))
def edit(name,phrases):
    total=[]
    for phrase in phrases:
        y=phrase.copy()
        fade=np.linspace(0,1,480)[:,None]
        y[:480]*=fade
        y[-480:]*=1-fade
        total.append(y)
    y=np.concatenate(total)
    y=sosfilt(butter(2,7000,fs=sr,btype='low',output='sos'),y,axis=0)
    y*=.86/np.max(abs(y))
    path=Path('public/generated/audio')/(name+'.mp3')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ac','2','-ar',str(sr),'-i','-','-b:a','112k',str(path)],input=y.astype('float32').tobytes(),check=True)
    print(name,len(y)/sr,path.stat().st_size)
piano,chords,beat=map(loop,[629173,629158,629140])
n=min(len(piano),len(chords)//2,len(beat))
p,a,b,d=piano[:n],chords[:n],chords[n:2*n],beat[:n]
edit('daylight',[a+.16*d,b+.42*d,p*.74+.26*d,b*.84,a+.4*d,b+.47*d,p*.71,a*.86+.18*d])
dream,keys=map(loop,[629153,629146])
n=min(len(dream)//2,len(keys))
a,b,k=dream[:n],dream[n:2*n],keys[:n]
edit('undertow',[a,b,k*.73,b*.87,a*.89,k*.74])

bell,space,epiano=map(loop,[629172,629157,629170])
def mellow(a,hz):
    return sosfilt(butter(2,hz,fs=sr,btype='low',output='sos'),a,axis=0)
def quiet_beat(x,beat):
    from scipy.signal import resample
    repeats=4 if len(x)/sr<11 else round(len(x)/sr/3)
    return resample(np.tile(beat[:len(beat)//4],(repeats,1)),len(x),axis=0)
def arrange(name,x,level):
    m=len(x)//2
    a=x[:m]
    b=x[m:2*m]
    d=quiet_beat(a,beat)
    edit(name,[a,b+.14*d,mellow(a,1400)+level*d,b*.84,mellow(a,900),b*.87+.24*d])
arrange('facets',mellow(bell,4200),.17)
arrange('frostline',space,.1)
arrange('afterglow',epiano,.52)
