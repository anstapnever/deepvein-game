"""Deepvein / Flooded mine. Run from project root with Blender -b."""
import bpy as B, numpy as np, math, random, json, sys
from pathlib import Path
from mathutils import Vector, noise
from math import sin,cos,tau,pi
level='glacial' if '--glacial' in sys.argv else 'basalt' if '--basalt' in sys.argv else 'flooded'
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
    a=math.atan2(y,x)
    r=math.hypot(x,y)
    if level=='glacial':
        basin=math.hypot(x+1.5,(y-1)*1.28)+.76*N(x*.34,y*.45)
        return -.13+.07*N(x*.59,y*.67)+.52*min(1,max(0,(basin-7.5)/2.5))+.056*max(0,r-15)**2
    if level=='basalt':
        channel=abs(abs(y)-4.5-1.13*sin(.36*x))
        return .72+.097*N(x*.6,y*.8)+.105*sin(.6*x)*cos(.56*y)-2.2*min(1,max(0,(2.17-channel)/1.14))+.068*max(0,r-15)**2
    shore=abs(y-1.65-1.1*sin(.29*x))-.59*N(x*.4,y*.35)
    island=math.hypot(x-9,y+4)
    base=.38+.115*N(x*.63,y*.54)+.059*N(x*2,y*2)+.16*sin(.63*x)*cos(y*.58)
    wet=min(1,max(0,(6.7-shore)/2.65))*min(1,max(0,(16-r)/1.8))*min(1,max(0,(island-2)/2))
    return base-.67*wet+.76*max(0,(r-15)*.36)**1.7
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
    a=u*tau;z=t*28-2
    r=21.1+1.5*sin(6*a+.26*z)+1.3*cos(11*a-.12*z)+.71*sin(24*a+.41*z)
    r+=2.3*N(cos(a)*4,sin(a)*4,z*.29)+.45*N(18*cos(a),18*sin(a),z*1.1)+1.6*sin(z*1.3+a*4)*.3
    if level=='glacial':
        r+=.8*sin(a*21+.34*z)+1.33*sin(a*9+z*.24)+.67*cos(z*1.6+sin(a*8))
    if level=='basalt':
        r+=1.1*cos(35*a)+.76*sin(51*a-.07*z)+.96*sin(.6*z+3*a)
    r-=max(z-12,0)**1.4*.17
    return (r*cos(a),r*sin(a),z+.6*N(a*6,z*.72)),(u*19,t*3.8)
grid(384,92,wall,(.504,.009,.993,.687),True)
def roof(u,t):
    a=u*tau;r=1.5+24*t
    return ((-4+cos(a)*r)*(1-.06*t),3+sin(a)*r,24-r*.37+2*N(cos(a)*5*t,sin(a)*5*t)),(u*13,t*5)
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
cave=mesh(level,v,f,stone,uv,lm)
for p in cave.data.polygons:p.use_smooth=p.index<floor_faces
# Split the floor into a separate material group on export.
def lamp(name,pos,color,power,radius):
    l=B.data.lights.new(name,'POINT');l.color=color;l.energy=power;l.shadow_soft_size=radius
    o=B.data.objects.new(name,l);s.collection.objects.link(o);o.location=pos
ice=(.095,.67,1);gold=(1,.37,.071)
if level=='basalt':ice=(.083,.18,.71);gold=(1,.19,.03)
if level=='glacial':ice=(.17,.63,1);gold=(1,.54,.18)
for x in range(-15,16,5):
    if level=='basalt':
        for side in [-1,1]:lamp('lava',(x,side*(4.5+1.13*sin(x*.36)),.46),(1,.083,.003),1610,1.65)
    elif level=='glacial':
        lamp('ice',(x,8+cos(x),3),(.12,.75,1),1980,2.35)
        lamp('frost',(x,-4,.8),(.23,.78,1),430,1.85)
    else:
        for y in [-1,4]:lamp('water',(x,y,.68),(.018,1,.74),460,1.85)
for x,y,z in [(-12,-6,3.6),(-7,-10,3.3),(1,-12,3),(8,-9,3.3),(13,-4,4),(-12,9,4),(-4,12,4),(3,9,4),(10,8,4),(-10,0,7),(10,1,7),(0,2,9)]:
    lamp('lantern',(x,y,z),gold,368,.42)
lamp('skylight',(-4,3,19),ice,7400,2)
lamp('waterfall',(-5,11,9),(1,.083,.002) if level=='basalt' else (.074,.46,1),2800,2)
lamp('shaft',(1,-2,10),ice,2400,2.4)
for i in range(9):
    a=i*tau/9
    lamp('ledge',(16*cos(a),16*sin(a),5+3*sin(a*4)),ice,1100,1.9)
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
B.ops.export_scene.gltf(filepath=str(raw/(level+'.glb')),export_format='GLB',export_lights=False,export_yup=True)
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
(out/(level+'.json')).write_text(json.dumps(samples))
print('BAKE stats',np.percentile(arr,[25,50,85,97,99,100]),flush=True)
np.save(raw/(level+'.npy'),arr[::-1])
# Compositor denoise the irradiance using OpenImageDenoise.
try:
    im.filepath_raw=str(raw/(level+'.exr'));im.file_format='OPEN_EXR';im.save()
except Exception as e:print(e)
print('BAKE DONE',flush=True)
