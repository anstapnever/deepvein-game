from pathlib import Path
import json,requests,soundfile as sf,numpy as np
import subprocess
from scipy.signal import butter,sosfilt
from concurrent.futures import ThreadPoolExecutor
bank={'gate':341191,'arrival':586008}
def field(pair):
    name,k=pair
    dst=Path('assets/raw/audio')/(str(k)+'.flac')
    if not dst.exists():
        meta=Path('temp/snd'+str(k)+'.json')
        if meta.exists():x=json.loads(meta.read_text())
        else:
            r=requests.get('https://datasets-server.huggingface.co/filter',params={'dataset':'benjamin-paine/freesound-laion-640k','config':'default','split':'train','where':'"freesound_id"='+str(k)},timeout=60)
            r.raise_for_status();x=r.json()['rows'][0]['row']
        assert x.get('commercial_use')==1 and x['license']==0 and not x['attribution_required'] and x['freesound_id']==k
        r=requests.get(x['audio'][0]['src'],timeout=40);r.raise_for_status()
        dst.write_bytes(r.content)
    a,sr=sf.read(dst,dtype='float32')
    if a.ndim>1:a=a.mean(axis=1)
    print(name,len(a)/sr,sr,flush=True)
    a=sosfilt(butter(2,56,fs=sr,btype='highpass',output='sos'),a[:sr*32])
    def save(n,x):
        x=x.copy();x*=.82/max(abs(x).max(),.0001)
        z=min(sr//18,len(x)//8);x[-z:]*=np.linspace(1,0,z) if n not in ("air","flow","cave") else 1
        f=dst.with_name(n+'.wav');sf.write(f,x,sr)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(f),'-b:a','128k','public/generated/audio/'+n+'.mp3'],check=True)
    save(name,a)
with ThreadPoolExecutor(2) as ex:list(ex.map(field,bank.items()))
