import bpy as B
from pathlib import Path
from mathutils import Vector
raw=Path.cwd()/'assets/raw'
B.ops.wm.read_factory_settings(use_empty=True)
def fbx(name):
    B.ops.import_scene.fbx(filepath=str(raw/(name+'.fbx')),use_anim=True)
    return next(o for o in B.context.selected_objects if o.type=='ARMATURE')

import numpy as np,sys
# Reuse Mixamo's rest skeleton. Copy pure rotations to the same bones on one armature.
names=['Standing Melee Attack Downward','Two Cycle Sprint','Idle','Jump','Unarmed Walk Forward']
clips=['Mine','Run','Idle','Jump','Walk']
rig=fbx(names[0]);rig.name='Skeleton'
actions=[]
for i,n in enumerate(names):
    src=fbx(n) if i else rig
    a=src.animation_data.action
    print('clip',n,list(a.frame_range))
    a.name=clips[i];a.use_fake_user=True;actions.append(a)
    if i:B.data.objects.remove(src,do_unlink=True)
for o in list(B.context.scene.objects):
    if o!=rig:B.data.objects.remove(o,do_unlink=True)
rig.animation_data.action=None; rig.data.pose_position='REST'
name=sys.argv[-1]
B.ops.import_scene.gltf(filepath=str(raw/(name+'-ready.glb')))
body=max((o for o in B.context.scene.objects if o.type=='MESH'),key=lambda o:len(o.data.vertices))
B.ops.object.select_all(action='DESELECT')
body.select_set(True);B.context.view_layer.objects.active=body
B.ops.object.transform_apply(location=True,rotation=True,scale=True)
p=np.array([v.co[:] for v in body.data.vertices])
# Measure horizontal sections of the imported body.
for z in [.06,.25,.46,.66,.83,.92,1.,1.1,1.2,1.3,1.36,1.42,1.46,1.5,1.6]:
    row=p[abs(p[:,2]-z)<.025,0]
    if len(row):print(round(z,2),np.round(np.percentile(abs(row),[0,25,75,95,100]),3))
def smooth(a,b,x):
    v=np.clip((x-a)/(b-a),0,1)
    return v*v*(3-2*v)
x,y,z=p.T.copy();r=np.abs(x);side=np.sign(x)
if name=='Diver':
    # Lift arms from an open A-stance about the shoulders.
    pivot=.157;shoulder=1.426;alpha=1.096
    limit=.176+.028*smooth(1.38,1.15,z)+.23*np.maximum(1.15-z,0)
    fac=smooth(0,.019+.099*smooth(1.15,1.38,z),r-limit)*smooth(.63,.71,z)
    angle=fac*alpha
    p[:,0]=side*(pivot+(r-pivot)*np.cos(angle)+(shoulder-z)*np.sin(angle))
    p[:,2]=shoulder+(r-pivot)*np.sin(angle)+(z-shoulder)*np.cos(angle)
else:
    p[:,2]+=.048*smooth(.17,.65,r)
x,y,z=p.T.copy()
p[:,0]-=side*np.maximum(0,.071-z*.077)*(1-smooth(.48,.96,z))*smooth(.01,.085,abs(x))
p[:,1]+=.047*smooth(.18,.43,abs(x))*smooth(1.15,1.34,z)
p[:,0]=np.sign(p[:,0])*np.where(abs(p[:,0])>.19,.19+(abs(p[:,0])-.19)*.89,abs(p[:,0]))
body.data.vertices.foreach_set('co',p.astype('f').ravel())
body.data.update()
B.ops.wm.obj_export(filepath=str(raw/(name+'-T.obj')),export_selected_objects=True,export_materials=False)
# Restrict weights to anatomical chains, then normalize the nearest four influences.
bones=[];scores=[]
for bone in rig.data.bones:
    k=bone.name.split(':')[-1]
    if 'End' in k or 'Hand' in k and not k.endswith('Hand'):continue
    a=np.array((rig.matrix_world@bone.head_local)[:]);b=np.array((rig.matrix_world@bone.tail_local)[:])
    if k.endswith('Foot'):print('foot',k,a,b)
    if k.endswith('Hand'):b=a+np.array([np.sign(a[0])*.2,0,0])
    d=b-a
    t=np.clip((p-a)@d/max(d@d,.00001),0,1)
    dist=np.linalg.norm(p-a-t[:,None]*d,axis=1)
    if k.startswith(('Right','Left')):
        dist+=(side*np.sign(a[0])<0)*1.8
        if 'Arm' in k or 'Hand' in k:dist+=np.maximum(.153-abs(p[:,0]),0)*1.85
    if k=='Head': dist-=.08*smooth(1.5,1.61,p[:,2])
    scores.append(dist);bones.append(bone.name)
d=np.array(scores).T
idx=np.argsort(d,axis=1)[:,:4]
weights=np.exp(-np.take_along_axis(d,idx,axis=1)*39)
weights/=weights.sum(axis=1,keepdims=True)
groups=[body.vertex_groups.new(name=n) for n in bones]
for i,row in enumerate(weights):
    for j,w in enumerate(row):
        if w>.003:groups[idx[i,j]].add([i],float(w),'REPLACE')
body.parent=rig;body.matrix_parent_inverse=rig.matrix_world.inverted()
mod=body.modifiers.new('Mixamo','ARMATURE');mod.object=rig
rig.data.pose_position='POSE'
rig.select_set(True)
for a in actions:
    track=rig.animation_data.nla_tracks.new();track.name=a.name;track.strips.new(a.name,1,a);track.mute=True
rig.animation_data.action=actions[2]
B.context.scene.frame_set(1)
B.ops.export_scene.gltf(filepath=str(raw/'character.glb'),export_format='GLB',use_selection=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_range=False,export_optimize_animation_size=True)
