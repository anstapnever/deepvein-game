from pathlib import Path
import requests, concurrent.futures as cf
root=Path("assets/raw")
def load(a):
    d=requests.get("https://api.polyhaven.com/files/"+a,headers={'User-Agent':'Deepvein, local web game scene authoring'},timeout=30).json()
    print(a,list(d),flush=True)
    for k in ('Diffuse','nor_gl','Rough','Displacement','AO'):
        if k not in d:continue
        m=d[k]['2k']
        u=m.get('jpg',m.get('png',m.get('exr')))['url']
        f=root/(a+'_'+k+'.'+u.split('.')[-1])
        if f.exists():continue
        r=requests.get(u,timeout=90);r.raise_for_status();f.write_bytes(r.content)
if __name__=='__main__':
    with cf.ThreadPoolExecutor(3) as ex:
        list(ex.map(load,['rocky_terrain_02','rock_boulder_dry','rock_face_03']))
