const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const code=fs.readFileSync(__dirname+'/../MALLARD-STATIONARY.js','utf8');
const c=JSON.parse(code.match(/var seed=(.*), markerSeen/)[1]),route=require('./network.json');
for(const mode of ['ok','busy','drift','other']){
 const db={};let tick;
 db[c.marker]={name:c.card.marker,userData:mode==='busy'?'busy':c.lease,description:c.lease+' | HOLD: timeout'};
 db[c.source]={type:'Track',name:c.expected,trackSpeed:0,trainSpeed:0,trainReversed:false,trackClosed:false,position:route.pos,trackPoints:route.r[2].points,trackDwell:route.r[2].normal.slice(),trainStation:89};
 db[c.source].trackDwell[89]=900;
 for(const f of c.baseline)db[f.id]={name:f.name,trackID:c.source,trackOffset:f.offset,userData:mode==='other'?'not json':'{"keep":1}',position:{...route.r[2].end,x:route.r[2].end.x+f.offset},rotation:route.rot};
 if(mode==='drift')db[c.baseline[11].id].position.x-=5.38;
 vm.runInNewContext(code,{print(){},Script:{setInterval(f){tick=f},scriptEnding:{connect(){}}},EntityViewer:{queryOctree(){},setPosition(){},setCenterRadius(){}},Vec3:{distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)},Quat:{dot:()=>1},
 Entities:{getEntityProperties:id=>({...db[id]}),findEntities:()=>Object.keys(db),editEntity(id,p){Object.assign(db[id],p)},addEntity(p){db.next={...p,trainSpeed:0,trainTime:0,trainReversed:false};return 'next'}}});
 for(let i=0;i<28;i++)tick();
 assert.equal(db.next?.trackSpeed===22,mode==='ok',mode);
 if(mode==='ok'){assert.equal(JSON.parse(db[c.baseline[0].id].userData).keep,1);assert.match(db.next.name,/^mallard-headless-[a-z0-9]+ \/ segment 1 \/ 1$/);}
}
console.log('Migration, owner, stale front bogie and metadata checks passed');
