"""Deepvein / Sunset Quarry. Run from project root with Blender -b."""
import bpy as B, numpy as np, math, random, json, sys
from pathlib import Path
from mathutils import Vector, noise
from math import sin,cos,tau,pi
R=Path.cwd(); out=R/'public/generated';raw=R/'assets/raw'
rng=random.Random(210414); rand=rng.uniform
B.ops.wm.read_factory_settings(use_empty=True)
s=B.context.scene
s.world=B.data.worlds.new('Subterranean'); s.world.color=(.27,.36,.55)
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
    h=.23+.095*N(.6*x,.6*y)+.05*N(2*x,2*y)
    yard=min(1,max(0, (abs(x)-9)*.2),max(0,(r-10)*.1))
    return h+(.55*N(.117*x,.137*y)+.48*sin(a*3)+.71)*yard + max(0,r-26)**1.59*(.08+.032*N(x*.58,y*.58))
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
grid(200,200,lambda u,t:((u*80-40,t*80-40,bed(u*80-40,t*80-40)),(u*17,t*17)),(.006,.008,.494,.98))
floor_faces=len(f)
def bench(u,t):
    a=u*tau
    c,d=cos(a),sin(a)
    skyline=1-.82*math.exp(-((a-1.79)/.55)**4)
    rise=10+skyline*(21+6.5*sin(7*a)+4*cos(a*12)+6*N(c*2,d*2))
    h=rise*t
    terrace=h*.187+.18*sin(a*5)+.23*N(2*c,2*d,t*2)
    cut=math.floor(terrace)+.5+.5*math.tanh((terrace%1-.5)*13)
    r=33.4+cut*3.24+1.4*sin(a*5)+1.3*cos(a*13)+1.7*N(c*6,d*6,h*.27)+.53*N(30*c,30*d,h*.43)
    z=h-1+.55*N(c*8,d*8,t*9)+1.74*sin(16*a)*t
    return (r*c,r*d,z),(u*39,t*6.2)
grid(420,104,bench,(.504,.009,.993,.687),True)
# Probe texels sit in a reserved strip of the map.
probes=[]
for j in range(13):
    for i in range(13):
        x=(i-6)*5;y=(j-6)*5
        u=.51+i*.037;t=.696+j*.005
        k=len(v)
        for dx,dy in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            v.append((x+.035*dx,y+.035*dy,bed(x,y)+1.34));lm.append((u+.003*dx,t+.0018*dy));uv.append((0,0))
        f.append(tuple(range(k,k+4)));probes.append([u,t])
cave=mesh('quarry',v,f,stone,uv,lm)
for p in cave.data.polygons:p.use_smooth=p.index<floor_faces
# Split the floor into a separate material group on export.
def lamp(name,pos,color,power,radius):
    l=B.data.lights.new(name,'POINT');l.color=color;l.energy=power;l.shadow_soft_size=radius
    o=B.data.objects.new(name,l);s.collection.objects.link(o);o.location=pos

sun=B.data.lights.new('Late sun','SUN');sun.color=(1,.59,.29);sun.energy=5.6;sun.angle=.08
sunObj=B.data.objects.new('Late sun',sun);s.collection.objects.link(sunObj)
sunObj.rotation_euler=Vector((.27,-1,-.46)).to_track_quat('-Z','Y').to_euler()
for x,y in [(-7,4),(-11,7),(4,8),(12,5),(-6,-4),(17,8)]:
    lamp('porch',(x,y,2.8),(.99,.46,.14),260,.31)
# Occluders for indirect light match the building footprints in the playable scene.
for x,y,w,d,h in [(-11,10,6,5,4),(-3,10,7,5,4.8),(6,11,4.1,5,3.35)]:
    B.ops.mesh.primitive_cube_add(location=(x,y,h/2))
    B.context.object.scale=(w*.5,d*.5,h*.5)
    B.context.object.data.materials.append(material('lumber',(.23,.115,.063)))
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
B.ops.export_scene.gltf(filepath=str(raw/'quarry.glb'),export_format='GLB',use_selection=True,export_lights=False,export_yup=True)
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
(out/'outpost.json').write_text(json.dumps(samples))
print('BAKE stats',np.percentile(arr,[25,50,85,97,99,100]),flush=True)
np.save(raw/'quarry.npy',arr[::-1])
# Compositor denoise the irradiance using OpenImageDenoise.
try:
    im.filepath_raw=str(raw/'quarry.exr');im.file_format='OPEN_EXR';im.save()
except Exception as e:print(e)
print('BAKE DONE',flush=True)
