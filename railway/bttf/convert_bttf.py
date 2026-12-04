"""Bake the BTTF train's evaluated rigid and deforming motion to portable skeletal FBX.
Adapted from Dan's convert_train_to_darkride.py; operates on a saved copy, never the live source.
"""
from pathlib import Path
import bpy,numpy as np,json,math,re
from mathutils import Matrix,Vector
ROOT=Path(__file__).parent;OUT=ROOT/'assets';OUT.mkdir(exist_ok=True)
FIRST,LAST=0,60
SCALE=1.435/(2*.30605);RAIL_Z=-.0357
source=bpy.context.scene;source.frame_set(FIRST);bpy.data.use_autopack=False
# Repair only the missing external image in this conversion copy.
for image in bpy.data.images:
 if image.name=='Tender_AO.png':image.filepath=r'C:/Users/DanGr/Desktop/back-to-the-future-train-steam-locomotive/textures/Tender_AO.png';image.reload()
objects=[o for o in source.objects if o.type=='MESH' and len(o.data.vertices)]
baseMeshes={};matrices={};vertices={};counts={}
for f in range(FIRST,LAST+1):
 source.frame_set(f);dg=bpy.context.evaluated_depsgraph_get();matrices[f]={};vertices[f]={}
 for o in objects:
  e=o.evaluated_get(dg);m=e.to_mesh();vertices[f][o.name]=np.array([tuple(v.co) for v in m.vertices],dtype=np.float64);matrices[f][o.name]=e.matrix_world.copy()
  if f==FIRST:baseMeshes[o.name]=bpy.data.meshes.new_from_object(e,preserve_all_data_layers=True,depsgraph=dg);counts[o.name]=len(m.vertices)
  assert len(m.vertices)==counts[o.name],('Animated topology unsupported',o.name)
  e.to_mesh_clear()
source.frame_set(FIRST)
# Packed textures are exported raw, with no display/view transform baked into them.
materialMap={};materialReport={}
for o in objects:
 for old in o.data.materials:
  if not old or old.name in materialMap:continue
  m=bpy.data.materials.new('DR_'+old.name);m.use_nodes=True;p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');op=next((n for n in old.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None) if old.use_nodes else None
  images=[n.image for n in old.node_tree.nodes if n.type=='TEX_IMAGE' and n.image and n.image.size[0]>0] if old.use_nodes else []
  usable=[i for i in images if i.name!='Untitled'];image=next((i for i in usable if 'png' in i.name),usable[0] if usable else None)
  p.inputs['Roughness'].default_value=.4;p.inputs['Metallic'].default_value=.15
  if op:
   for k in ['Base Color','Roughness','Metallic','Alpha']:
    if k in op.inputs:p.inputs[k].default_value=op.inputs[k].default_value
  rec={'name':m.name,'roughness':float(p.inputs['Roughness'].default_value),'metallic':float(p.inputs['Metallic'].default_value),'albedo':list(p.inputs['Base Color'].default_value)[:3]}
  if image:
   name=re.sub(r'[^A-Za-z0-9_-]','_',image.name)+'.png';dest=OUT/name
   image.filepath_raw=str(dest);image.file_format='PNG';image.save()
   node=m.node_tree.nodes.new('ShaderNodeTexImage');node.image=image;m.node_tree.links.new(node.outputs['Color'],p.inputs['Base Color']);rec['albedoMap']=name
   if 'Emission' in old.name:
    m.node_tree.links.new(node.outputs['Color'],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=1.;rec['emissiveMap']=name
  if 'Glass' in old.name:
   p.inputs['Base Color'].default_value=(.3,.4,.45,1);p.inputs['Alpha'].default_value=.28;p.inputs['Roughness'].default_value=.15;rec.update(albedo=[.3,.4,.45],opacity=.28,roughness=.15)
  materialMap[old.name]=m;materialReport[m.name]=rec
# Assign tender and front trucks explicitly; other moving details get their own clock.
def ancestry(o):
 names=[]
 while o:names.append(o.name);o=o.parent
 return names
def moving(o):return any(max(abs(matrices[f][o.name][i][j]-matrices[0][o.name][i][j]) for i in range(4) for j in range(4))>1e-6 for f in range(1,61))
def deforming(o):return any(np.max(np.abs(vertices[f][o.name]-vertices[0][o.name]))>1e-6 for f in range(1,61))
# The source's small wheels have no active rotation curves. Add calibrated rolling cycles.
addedWheelCycles=[]
for o in objects:
 if 'WheelFront' in o.name and not moving(o):
  name=o.name;w=np.array([tuple(matrices[0][name]@Vector(v)) for v in vertices[0][name]]);pivot=Vector((w.min(axis=0)+w.max(axis=0))/2);base=matrices[0][name].copy()
  for f in range(61):matrices[f][name]=Matrix.Translation(pivot)@Matrix.Rotation(2*math.pi*f/60,4,'Y')@Matrix.Translation(-pivot)@base
  addedWheelCycles.append(name)
groups={k:[] for k in ['locomotive','front-truck','tender','tender-truck-rear','tender-truck-front','mechanisms','tender-mechanisms','accordion']}
for o in objects:
 an=ancestry(o)
 if o.name=='BTTF_Accordion ':g='accordion'
 elif 'BTTF_Tender_Bogie.001' in an:g='tender-truck-front'
 elif 'BTTF_Tender_Bogie' in an:g='tender-truck-rear'
 elif o.name=='BTTF_Tender':g='tender'
 elif 'BTTF_Bogie' in an or 'BTTF_Bogie.003' in an:g='front-truck'
 elif moving(o) and not ('Wheel' in o.name or 'Rod' in o.name):g='mechanisms'
 else:g='locomotive'
 if g in ['locomotive','mechanisms'] and o.name!='BTTF_Loco':
  w=np.array([tuple(matrices[0][o.name]@Vector(v)) for v in vertices[0][o.name]]);cx=float((w[:,0].min()+w[:,0].max())/2)
  if cx < -2:g='tender-mechanisms' if g=='mechanisms' else 'tender'
 groups[g].append(o)
report={'scale':SCALE,'gauge':1.435,'railSourceZ':RAIL_Z,'frames':[0,60],'sourceObjects':len(objects),'addedSmallWheelCycles':addedWheelCycles,'components':[],'materials':materialReport,'animationPreserved':{}}
for group,obs in groups.items():
 if not obs:continue
 points=np.concatenate([np.array([tuple(matrices[0][o.name]@Vector(v)) for v in vertices[0][o.name]]) for o in obs]);lo,hi=points.min(axis=0),points.max(axis=0);centre=(lo+hi)/2
 N=Matrix.Scale(SCALE,4)@Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Translation(-Vector(centre));Ni=N.inverted()
 scene=bpy.data.scenes.new('DR BTTF '+group);scene.frame_start=0;scene.frame_end=60;scene.render.fps=24;bpy.context.window.scene=scene
 arm=bpy.data.armatures.new(group+'_skeleton');rig=bpy.data.objects.new(group+'_rig',arm);scene.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT');root=arm.edit_bones.new('TrainRoot');root.head=(0,0,0);root.tail=(0,.2,0)
 bones={};kinds={};baseWorld={}
 for index,o in enumerate(obs):
  name=o.name;world=np.array([tuple(N@matrices[0][name]@Vector(v)) for v in vertices[0][name]]);baseWorld[name]=world
  if deforming(o):
   kinds[name]='deforming';bones[name]=[]
   for vi,v in enumerate(world):
    b=arm.edit_bones.new('Deform_%02d_%03d'%(index,vi));b.head=v;b.tail=Vector(v)+Vector((0,.1,0));b.parent=root;bones[name].append((b.name,Vector(v)))
  elif moving(o):
   kinds[name]='rigid';pivot=Vector(world.mean(axis=0));b=arm.edit_bones.new('Part_%02d_%s'%(index,re.sub(r'[^A-Za-z0-9_]','_',name)));b.head=pivot;b.tail=pivot+Vector((0,.2,0));b.parent=root;bones[name]=[(b.name,pivot)]
  else:kinds[name]='static';bones[name]=[]
 bpy.ops.object.mode_set(mode='OBJECT');rig.select_set(False)
 meshes=[]
 for o in obs:
  mesh=baseMeshes[o.name].copy();mesh.transform(N@matrices[0][o.name]);mesh.update()
  for i,m in enumerate(list(mesh.materials)):
   if m:mesh.materials[i]=materialMap[m.name]
  obj=bpy.data.objects.new('DR_'+o.name,mesh);scene.collection.objects.link(obj);obj.parent=rig;mod=obj.modifiers.new('Baked animation','ARMATURE');mod.object=rig
  if kinds[o.name]=='deforming':
   for vi,(bn,pivot) in enumerate(bones[o.name]):obj.vertex_groups.new(name=bn).add([vi],1.,'REPLACE')
  else:obj.vertex_groups.new(name=bones[o.name][0][0] if bones[o.name] else 'TrainRoot').add(list(range(len(mesh.vertices))),1.,'REPLACE')
  meshes.append((obj,o))
 previous={};maxError=0.
 for f in range(61):
  scene.frame_set(f)
  for o in obs:
   name=o.name
   if kinds[name]=='deforming':
    for vi,(bn,pivot) in enumerate(bones[name]):
     b=rig.pose.bones[bn];b.rotation_mode='QUATERNION';b.location=N@matrices[f][name]@Vector(vertices[f][name][vi])-pivot;b.keyframe_insert('location',frame=f,group=bn)
   elif kinds[name]=='rigid':
    bn,pivot=bones[name][0];delta=N@matrices[f][name]@matrices[0][name].inverted()@Ni;b=rig.pose.bones[bn];b.rotation_mode='QUATERNION';q=delta.to_quaternion();q.normalize()
    if bn in previous and q.dot(previous[bn])<0:q.negate()
    previous[bn]=q.copy();b.location=delta@pivot-pivot;b.rotation_quaternion=q;b.scale=delta.to_scale()
    for channel in ['location','rotation_quaternion','scale']:b.keyframe_insert(channel,frame=f,group=bn)
  bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
  for obj,o in meshes:
   ev=obj.evaluated_get(dg);m=ev.to_mesh();actual=np.array([tuple(v.co) for v in m.vertices]);expected=np.array([tuple(N@matrices[f][o.name]@Vector(v)) for v in vertices[f][o.name]]);maxError=max(maxError,float(np.max(np.linalg.norm(actual-expected,axis=1))));ev.to_mesh_clear()
 assert maxError<.0002,(group,'animation bake error metres',maxError)
 # Bake n-gons explicitly, retaining all UV/material/weight layers.
 for obj,o in meshes:
  tri=obj.modifiers.new('Export triangles','TRIANGULATE')
 scene.frame_set(0)
 for obj in scene.objects:obj.select_set(False)
 for obj,o in meshes:obj.select_set(True)
 bpy.context.view_layer.objects.active=meshes[0][0];bpy.ops.object.join();joined=bpy.context.object;joined.name='BTTF_'+group
 rig.select_set(True);bpy.context.view_layer.objects.active=rig
 if rig.animation_data and rig.animation_data.action:rig.animation_data.action.name='BTTF_'+group+'_loop'
 path=OUT/(group+'.fbx');bpy.ops.export_scene.fbx(filepath=str(path),use_selection=True,object_types={'MESH','ARMATURE'},use_mesh_modifiers=True,add_leaf_bones=False,use_armature_deform_only=True,bake_anim=True,bake_anim_use_all_bones=True,bake_anim_use_nla_strips=False,bake_anim_use_all_actions=False,bake_anim_force_startend_keying=True,bake_anim_step=1.,bake_anim_simplify_factor=0.,axis_forward='-Z',axis_up='Y',path_mode='STRIP',embed_textures=False)
 physical=(hi-lo)*SCALE
 rec={'name':group,'file':path.name,'sourceObjects':[o.name for o in obs],'sourceCentre':centre.tolist(),'dimensions':{'x':float(physical[1]),'y':float(physical[2]),'z':float(physical[0])},'localY':float((centre[2]-RAIL_Z)*SCALE-2),'localX':float(-centre[1]*SCALE),'bones':len(arm.bones),'maxVertexErrorMetres':maxError,'animated':bool(rig.animation_data),'materials':[m.name for m in joined.data.materials if m]}
 rec['animationMode']='ambient' if group in ['mechanisms','tender-mechanisms','accordion'] else 'wheels';diam=.56249 if group=='locomotive' else .3224335;rec['framesPerMetre']=60/(math.pi*diam*SCALE);report['components'].append(rec)
 report['animationPreserved'].update({o.name:kinds[o.name] for o in obs if kinds[o.name]!='static'});print('CONVERTED',group,'bones',len(arm.bones),'max_error',maxError,flush=True)
loco=next(c for c in report['components'] if c['name']=='locomotive')
for c in report['components']:c['trackOffsetFromLoco']=(c['sourceCentre'][0]-loco['sourceCentre'][0])*SCALE
(ROOT/'conversion-report.json').write_text(json.dumps(report,indent=2));bpy.context.window.scene=source;source.frame_set(0);bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'BTTF-Darkride-converted.blend'))
print('BTTF_CONVERSION_COMPLETE',len(report['components']),len(report['animationPreserved']),flush=True)
