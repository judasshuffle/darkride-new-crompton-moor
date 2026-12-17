const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),route=require('./network.json');
const code=fs.readFileSync('../FLEET-BOTH.js','utf8'),jobs=JSON.parse(code.match(/var seeds=(.*),stage/)[1]);
for(const mode of ['ok','busy','drift']){
let located=false,tick,n=0;const db={};
for(const c of jobs){
 const r=route.r[c.index];
 db[c.marker]={name:c.card.marker,userData:mode==='busy'?'busy':c.lease,description:c.hold};
 db[c.source]={type:'Track',name:c.expected,trackSpeed:0,trainSpeed:0,trainReversed:false,trackClosed:false,position:route.pos,trackPoints:r.points,trackDwell:r.normal.slice(),trainStation:r.stop};
 db[c.source].trackDwell[r.stop]=900;
 for(const f of c.baseline)db[f.id]={name:f.name,trackID:c.source,trackOffset:f.offset,userData:'{"keep":1}',position:{...r.end,x:r.end.x+f.offset},rotation:route.rot};
 if(mode==='drift')db[c.baseline[1].id].position.x+=5;
}
vm.runInNewContext(code,{print(){},Script:{setInterval(f){tick=f},scriptEnding:{connect(){}}},EntityViewer:{queryOctree(){},setPosition(p){if(p.x===route.r[2].end.x)located=true},setCenterRadius(){}},Vec3:{distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)},Quat:{dot:()=>1},
Entities:{getEntityProperties:id=>id===jobs[0].marker&&!located?{}:({...db[id]}),findEntities:()=>Object.keys(db),editEntity(id,p){Object.assign(db[id],p)},addEntity(p){const id='next'+ ++n;db[id]={...p,trainSpeed:0,trainTime:0,trainReversed:false};return id}}});
for(let i=0;i<55;i++)tick();
assert.equal(n,mode==='ok'?2:0);
if(n)for(const j of jobs)for(const b of j.baseline)assert.equal(db[db[b.id].trackID].trackSpeed,22);
}
console.log('Both transfers, owner and stale position guards passed');
