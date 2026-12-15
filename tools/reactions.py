"""Cut three distinct pain reactions from Kodack, Male Grunts (Freesound 256603, CC0)."""
from pathlib import Path
import requests,subprocess
src=Path("assets/raw/audio/256603.mp3")
if not src.exists():
    src.parent.mkdir(parents=True,exist_ok=True)
    response=requests.get("https://cdn.freesound.org/previews/256/256603_2276808-lq.mp3",timeout=30)
    response.raise_for_status()
    src.write_bytes(response.content)
for i,(start,end) in enumerate([(0.245,1.01),(3.55,4.25),(7.13,7.93)]):
    length=end-start
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(src),'-ac','1','-af',f'atrim=start={start}:end={end},afade=t=in:st={start}:d=0.012,afade=t=out:st={end-.08}:d=0.075,highpass=f=85','-b:a','112k',f'public/generated/audio/pain{i}.mp3'],check=True)
