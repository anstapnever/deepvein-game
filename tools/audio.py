import json,requests,subprocess,sys,time
from pathlib import Path
import numpy as np
from scipy import signal
import soundfile as sf
root=Path('assets/raw/audio');root.mkdir(exist_ok=True)
out=Path('public/generated/audio');out.mkdir(exist_ok=True)
table={}
manifest=Path('assets/recordings.json')
if manifest.exists():table.update(json.loads(manifest.read_text(encoding='utf8')))
sr=44100
def fetch(i):
    f=root/(i+'.mp3')
    if not f.exists():
        url=table[i][-1].replace('-lq','-hq')
        r=requests.get(url,timeout=30);r.raise_for_status();f.write_bytes(r.content)
    x,fs=sf.read(f,dtype='float32')
    if x.ndim==2:x=x.mean(axis=1)
    if fs!=sr:x=signal.resample_poly(x,sr,fs)
    x=signal.sosfilt(signal.butter(2,65,fs=sr,btype='highpass',output='sos'),x)
    return x
def normalize(x):
    return x/max(.0001,abs(x).max())*.83
def save(name,x,fade=.04):
    x=normalize(x.copy())
    k=min(len(x)//3,int(fade*sr))
    x[-k:]*=np.linspace(1,0,k);x[:min(k,90)]*=np.linspace(0,1,min(k,90))
    sf.write(root/'part.wav',x,sr)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(root/'part.wav'),'-b:a','160k',str(out/(name+'.mp3'))],check=True)
def cuts(x,name,length,count=5):
    y=np.abs(x[:len(x)//441*441].reshape(-1,441)).max(axis=1)
    peaks,_=signal.find_peaks(y,distance=length*84,height=max(y)*.085)
    best=sorted(peaks,key=lambda i:-y[i])[:count]
    for j,i in enumerate(best):
        onset=i
        while onset>max(i-10,0) and y[onset]>.09*y[i]:onset-=1
        save(name+str(j),x[onset*441:onset*441+int(sr*length)],.09)
    print(name,sorted(best),flush=True)
bank={'boots':('530589',.37),'shale':('677069',.29),'wet':('531566',.56),'splash':('553238',.43),'steel':('566041',.52),'strike':('583064',.54),'chips':('668606',.46),'crumble':('708654',.48),'fall':('426318',0)}
for name,(i,dur) in bank.items():
    try:
        x=fetch(i)
        if dur:cuts(x,name,dur)
        else:save(name,x)
    except Exception as e:print(name,e,flush=True)
manifest.write_text(json.dumps({i:table[i] for i,_ in bank.values()},ensure_ascii=False,indent=2),encoding='utf8')
