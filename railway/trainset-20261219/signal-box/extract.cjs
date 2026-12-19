const fs=require('node:fs'),z=require('node:zlib');
const world=JSON.parse(z.gunzipSync(fs.readFileSync(__dirname+'/../../backups/fleet21-20261218-0946/models.json.gz'))).Entities;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const dist=(a,b)=>Math.hypot(...sub(a,b));
function points(label){
 const matches=world.filter(e=>e.type==='Track'&&e.name==='NCM Network v1 / '+label+' native Track');
 if(matches.length!==1||matches[0].rotation)throw Error(label);
 const t=matches[0];
 return t.trackPoints.map(p=>['x','y','z'].map(k=>p[k]+t.position[k]));
}
function turnout(id,main,branch){
 const line=points(main),spur=points(branch),start=spur[0];
 const nearest=line.slice(1).map((end,i)=>{
  const a=line[i],v=sub(end,a),u=Math.max(0,Math.min(1,dot(sub(start,a),v)/dot(v,v)));
  return {i,v,error:dist(start,a.map((x,j)=>x+u*v[j]))};
 }).sort((a,b)=>a.error-b.error)[0];
 const {i,v,error}=nearest;
 if(error>.1||dot(v,sub(spur[1],start))<=0)throw Error('Unverified entrance '+id);
 const delta=sub(spur[5],start),cross=v[0]*delta[2]-v[2]*delta[0];
 if(Math.abs(cross)/Math.hypot(v[0],v[2])<1)throw Error('Ambiguous turn');
 const length=spur.slice(1).reduce((s,p,j)=>s+dist(p,spur[j]),0);
 console.log(id,branch,length.toFixed(2),'m, projected entrance error',error.toFixed(3),'m',cross>0?'right':'left');
 return {id,main,branch,turn:cross>0?'right':'left',length,approach:line.slice(0,i+1),through:line.slice(i+1),spur};
}
const routes=[turnout('J04','Delph and Springside branch','Springside goods siding'),turnout('J05','Cox Green bypass','Quarry spur')];
fs.writeFileSync(__dirname+'/turnouts.json',JSON.stringify(routes,null,2)+'\n');
