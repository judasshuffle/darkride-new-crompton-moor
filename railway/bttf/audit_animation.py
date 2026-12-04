import bpy,numpy as np,json
from pathlib import Path
from mathutils import Vector
s=bpy.context.scene;out={};objects=[o for o in s.objects if o.type=='MESH' and o.data.vertices];bases={};start=s.frame_current
for f in [0,15,30,45,60,120]:
 s.frame_set(f);dg=bpy.context.evaluated_depsgraph_get()
 for o in objects:
  e=o.evaluated_get(dg);m=e.to_mesh();v=np.array([tuple(p.co) for p in m.vertices]);b=np.array(e.matrix_world)
  if f==0:
   bases[o.name]=v;w=np.array([tuple(e.matrix_world@p.co) for p in m.vertices]);out[o.name]={'vertices':len(v),'bounds':[w.min(axis=0).tolist(),w.max(axis=0).tolist()],'matrix':b.tolist(),'deform':0.,'animation':bool(o.animation_data)}
  if len(v)!=len(bases[o.name]):out[o.name]['topologyChanges']=True
  else:out[o.name]['deform']=max(out[o.name]['deform'],float(np.max(np.abs(v-bases[o.name]))))
  if f==60:out[o.name]['matrixLoopError60']=float(np.max(np.abs(b-np.array(out[o.name]['matrix']))))
  if f==120:out[o.name]['matrixLoopError120']=float(np.max(np.abs(b-np.array(out[o.name]['matrix']))))
  e.to_mesh_clear()
s.frame_set(start);p=Path(r'C:/Projects/New Crompton Moor/new-train-bttf/animation-audit.json');p.write_text(json.dumps(out,indent=2));print('DEFORMING',[(n,d['deform'],d.get('topologyChanges')) for n,d in out.items() if d['deform']>1e-6 or d.get('topologyChanges')]);print('NONLOOP60',[(n,d['matrixLoopError60'],d['matrixLoopError120']) for n,d in out.items() if d['matrixLoopError60']>1e-4]);print('wheel',out['BTTF_Wheel01'])
