import bpy,json,numpy as np
from pathlib import Path
from mathutils import Vector,Matrix,kdtree
R=Path(__file__).parent;j=json.loads((R/'conversion-report.json').read_text());report=[]
for c in j['components']:
 expectedScene=bpy.data.scenes['DR BTTF '+c['name']];mesh=next(o for o in expectedScene.objects if o.type=='MESH');expected={}
 bpy.context.window.scene=expectedScene
 for f in [0,17,37,59]:
  expectedScene.frame_set(f);e=mesh.evaluated_get(bpy.context.evaluated_depsgraph_get());m=e.to_mesh();expected[f]=[v.co.copy() for v in m.vertices];e.to_mesh_clear()
 imported=bpy.data.scenes.new('CHECK '+c['name']);bpy.context.window.scene=imported;bpy.ops.import_scene.fbx(filepath=str(R/'assets'/c['file']),anim_offset=0,use_anim=True)
 objects=[o for o in imported.objects if o.type=='MESH'];errors=[]
 for f,vs in expected.items():
  imported.frame_set(f);bpy.context.view_layer.update();pts=[]
  for o in objects:
   e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=e.to_mesh();pts += [e.matrix_world@v.co for v in m.vertices];e.to_mesh_clear()
  kd=kdtree.KDTree(len(pts))
  for i,v in enumerate(pts):kd.insert(v,i)
  kd.balance();errors.append(max(kd.find(v)[2] for v in vs))
 c['fbxRoundTripMaxErrorMetres']=max(errors);print('ROUNDTRIP',c['name'],errors,flush=True);assert max(errors)<.001,(c['name'],errors);report.append({'component':c['name'],'maxErrorMetres':max(errors)})
# Build an assembled animated preview, keeping original component export scenes intact.
preview=bpy.data.scenes.new('DR BTTF assembled preview');preview.frame_start=0;preview.frame_end=60;preview.render.fps=24;bpy.context.window.scene=preview
for c in j['components']:
 sc=bpy.data.scenes['DR BTTF '+c['name']];rig=next(o for o in sc.objects if o.type=='ARMATURE');m=next(o for o in sc.objects if o.type=='MESH');nr=rig.copy();nr.name='Preview '+c['name'];preview.collection.objects.link(nr);nm=m.copy();preview.collection.objects.link(nm);nm.parent=nr
 for mod in nm.modifiers:
  if mod.type=='ARMATURE':mod.object=nr
 x,y,z=c['sourceCentre'];nr.location=(-y*j['scale'],x*j['scale'],z*j['scale'])
preview.frame_set(0);bpy.ops.wm.save_as_mainfile(filepath=str(R/'BTTF-Darkride-converted.blend'))
(R/'fbx-roundtrip-validation.json').write_text(json.dumps(report,indent=2));(R/'conversion-report.json').write_text(json.dumps(j,indent=2));print('ALL_FBX_ROUNDTRIPS_PASS',flush=True)
