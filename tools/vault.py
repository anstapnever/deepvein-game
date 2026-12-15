"""Deepvein / Amethyst vault. Run from project root with Blender -b."""
import bpy as B, numpy as np, math, random, json, sys
from pathlib import Path
from mathutils import Vector, noise
from math import sin,cos,tau,pi
R=Path.cwd(); out=R/'public/generated';raw=R/'assets/raw'
rng=random.Random(210414); rand=rng.uniform
B.ops.wm.read_factory_settings(use_empty=True)
s=B.context.scene
s.world=B.data.worlds.new('Subterranean'); s.world.color=(.001,.002,.004)
def material(name,c,e=0):
    m=B.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*c,1)
    if e:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=e
    return m
stone=material('schist',(.22,.23,.25));am=material('amethyst',(.24,.067,.75),.48);sil=material('quartz',(.4,.67,.93),.51)
def mesh(name,v,f,m,uv=None,light=None):
    d=B.data.meshes.new(name); d.from_pydata(v,[],f);d.update()
    o=B.data.objects.new(name,d);s.collection.objects.link(o);d.materials.append(m)
    for n,data in [('UVMap',uv),('Bake',light)]:
        if data is None:continue
        u=d.uv_layers.new(name=n); arr=np.array(data,dtype=np.float32)[np.array([x.vertex_index for x in d.loops])]
        u.data.foreach_set('uv',arr.ravel())
    return o
def N(x,y,z=0):return noise.fractal(Vector((x,y,z)),1.,2.,5,noise_basis='PERLIN_NEW')
def bed(x,y):
    r=math.hypot((x-3)*.91,y-1)+.9*N(x*.28,y*.28)+.21*sin(x*2.4+y*.5)
    h=.23+.14*N(x*.48,y*.48)+.05*N(x*2,y*2)+.20*sin(x*.48+y*.23)*cos(y*.35)
    h+=max(0,math.hypot(x,y)-13)**1.4*(.068+.06*N(x*.16,y*.16))
    return h-.78*min(1,max(0,(8.7-r)/1.95))
v=[];f=[];uv=[];lm=[]
def grid(nx,ny,fn,bounds,invert=False):
    k=len(v);a,b,c,d=bounds
    for j in range(ny+1):
        for i in range(nx+1):
            r=i/nx;t=j/ny
            pt,st=fn(r,t);v.append(pt);uv.append(st);lm.append((a+r*(c-a),b+t*(d-b)))
            if i*j:
                q=len(v)-1;face=(q-nx-2,q-nx-1,q,q-1)
                f.append(face[::-1] if invert else face)
grid(200,200,lambda u,t:((u*44-22,t*44-22,bed(u*44-22,t*44-22)),(u*10,t*10)),(.006,.008,.494,.76))
floor_faces=len(f)
def wall(u,t):
    a=u*tau;z=t*23-2
    r=18.7+1.5*sin(6*a+.26*z)+1.3*cos(11*a-.12*z)+.71*sin(24*a+.41*z)
    r+=2.3*N(cos(a)*4,sin(a)*4,z*.29)+.45*N(18*cos(a),18*sin(a),z*1.1)+1.6*sin(z*1.3+a*4)*.3
    r-=max(z-9,0)**1.4*.22
    return (r*cos(a),r*sin(a),z+.6*N(a*6,z*.72)),(u*19,t*3.8)
grid(320,70,wall,(.504,.009,.993,.687),True)
def roof(u,t):
    a=u*tau;r=1.1+20*t
    return ((-3+cos(a)*r)*(1-.06*t),2+sin(a)*r,20-r*.45+2*N(cos(a)*5*t,sin(a)*5*t)),(u*13,t*5)
grid(160,40,roof,(.006,.77,.994,.99))
# Probe texels sit in a reserved strip of the map.
probes=[]
for j in range(13):
    for i in range(13):
        x=(i-6)*2.5;y=(j-6)*2.5
        u=.51+i*.037;t=.696+j*.005
        k=len(v)
        for dx,dy in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            v.append((x+.035*dx,y+.035*dy,bed(x,y)+1.34));lm.append((u+.003*dx,t+.0018*dy));uv.append((0,0))
        f.append(tuple(range(k,k+4)));probes.append([u,t])
cave=mesh('vault',v,f,stone,uv,lm)
for p in cave.data.polygons:p.use_smooth=p.index<floor_faces
# Split the floor into a separate material group on export.
def lamp(name,pos,color,power,radius):
    l=B.data.lights.new(name,'POINT');l.color=color;l.energy=power;l.shadow_soft_size=radius
    o=B.data.objects.new(name,l);s.collection.objects.link(o);o.location=pos
vio=(.45,.115,1);ice=(.43,.73,1);gold=(1,.4,.098)
clusters=[(3,8.9,16,0),(-10,7.6,7.5,1),(12,1,6,1),(-11,-7,4.1,0),(8,-10.6,3.3,0),(-2.5,14,5.3,0),(9,11,8,1),(-13,1,3.2,0),(1,-15,4,1),(-8,-13,2.4,1),(14,-7,3,0)]
def crystal(vv,ff,uu,x,y,z,h,r,lean,az):
    axis=Vector((sin(lean)*cos(az),sin(lean)*sin(az),cos(lean)))
    A=axis.cross(Vector((1,.1,0))).normalized();D=axis.cross(A);ori=rand(0,6.28);k=len(vv)
    radii=[rand(.87,1.13) for i in range(6)]
    taper=[rand(.725,.89) for i in range(6)]
    for j in range(5):
        for i in range(7):
            th=i*pi/3+ori
            p=[-.12,.18,taper[i%6],.965,1][j]
            b=[.82,1,.97,.24,.015][j]*r*radii[i%6]
            loc=Vector((x,y,z))+axis*(h*p)+(A*cos(th)+D*sin(th))*b
            vv.append(tuple(loc));uu.append((i/6,p))
            q=len(vv)-1
            if i*j:ff.append((q-8,q-7,q,q-1))
for ix,(x,y,H,white) in enumerate(clusters):
    vv=[];ff=[];uu=[];z=bed(x,y)-.24
    for j in range(30 if ix==0 else 17):
        a=j*2.4;d=(0 if j==0 else rand(.08,.265))*H
        h=H if j==0 else H*rand(.24,.89)*(1-.5*d/(H*.265))
        crystal(vv,ff,uu,x+cos(a)*d,y+sin(a)*d,z,h,h*rand(.082,.149),(.127 if not j else rand(.08,.87)),(2.87 if not j else a))
    mesh(('white' if white else 'purple')+str(ix),vv,ff,sil if white else am,uu)
    lamp('lattice',(x,y-1,z+H*.52),ice if white else vio,95*H,1.18)
    lamp('bounce',(x,y-1.65,z+1.42),ice if white else vio,225,.75)
for x,y,z in [(-7,-5,2.8),(-10,1,2.85),(-12,7,3.15),(-7,11,2.9),(7,-10,2.6),(10,5,3.2),(1,-14,2.8)]:
    lamp('carbide',(x,y,z),gold,182,.25)
lamp('fissure',(-3,2,16),ice,6400,2.2)
lamp('skylight',(-2,0,8),(.52,.72,1),850,3)
lamp('edge',(-3,-12,5),(.72,.82,1),430,2)
B.ops.object.select_all(action='DESELECT')
cave.select_set(True);B.context.view_layer.objects.active=cave
# Export glTF axes +X right, +Y up, -Z forward.
import bmesh
bm=bmesh.new();bm.from_mesh(cave.data);bm.faces.ensure_lookup_table()
bmesh.ops.delete(bm,geom=list(bm.faces)[-169:],context='FACES')
copy=cave.data.copy();bm.to_mesh(copy);bm.free()
orig=cave.data;cave.data=copy
copy.materials.append(stone.copy());copy.materials[1].name='floor'
for p in copy.polygons:
    if p.index<floor_faces:p.material_index=1
B.ops.export_scene.gltf(filepath=str(raw/'vault.glb'),export_format='GLB',export_lights=False,export_yup=True)
cave.data=orig
if '--geometry' in sys.argv:quit()
s.render.engine='CYCLES'
prefs=B.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='OPTIX';prefs.refresh_devices()
for dev in prefs.devices:dev.use=dev.type=='OPTIX'
assert any(d.use and '3060' in d.name for d in prefs.devices)
s.cycles.device='GPU';s.cycles.samples=192;s.cycles.use_denoising=True
s.cycles.denoiser='OPENIMAGEDENOISE';s.cycles.max_bounces=7;s.cycles.diffuse_bounces=5
s.cycles.sample_clamp_indirect=16
s.render.bake.use_pass_color=False;s.render.bake.use_pass_direct=True;s.render.bake.use_pass_indirect=True
w,h=4096,2048
im=B.data.images.new('irradiance',w,h,float_buffer=True)
node=stone.node_tree.nodes.new('ShaderNodeTexImage');node.image=im;stone.node_tree.nodes.active=node
cave.data.uv_layers.active_index=1;cave.data.uv_layers[1].active_render=True
print('BAKE START',flush=True)
B.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=5,uv_layer='Bake')
arr=np.empty(w*h*4,np.float32);im.pixels.foreach_get(arr);arr=arr.reshape((h,w,4))[:,:,:3]
samples=[arr[int(y*h)-2:int(y*h)+2,int(x*w)-2:int(x*w)+2].mean((0,1)).tolist() for x,y in probes]
(out/'probes.json').write_text(json.dumps(samples))
print('BAKE stats',np.percentile(arr,[25,50,85,97,99,100]),flush=True)
np.save(raw/'light.npy',arr[::-1])
# Compositor denoise the irradiance using OpenImageDenoise.
try:
    im.filepath_raw=str(raw/'irradiance.exr');im.file_format='OPEN_EXR';im.save()
except Exception as e:print(e)
print('BAKE DONE',flush=True)
