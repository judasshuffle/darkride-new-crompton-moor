const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const code=fs.readFileSync(__dirname+'/../BTTF-JUNCTION.js','utf8');
const c=JSON.parse(code.match(/var seed=(.*), markerSeen/)[1]),route=require('./network.json');
for(const mode of ['ok','busy','drift','other']){
 const db={};let tick;
 db[c.marker]={name:c.card.marker,userData:mode==='busy'?'busy':c.lease,description:'HOLD: timeout: verify stopped source overlap segment 2 | stopped'};
 db[c.source]={type:'Track',name:c.expected,trackSpeed:0,trainSpeed:0,trainReversed:false,trackClosed:false,position:route.pos,trackPoints:route.r[1].points,trackDwell:route.r[1].normal.map(v=>v?10:0),trainStation:89};
 db[c.source].trackDwell[89]=900;
 for(const f of c.baseline)db[f.id]={name:f.name,trackID:c.source,trackOffset:f.offset,userData:mode==='other'?'not json':'{"keep":1}',position:{...route.r[1].end,x:route.r[1].end.x+f.offset},rotation:route.rot};
 if(mode!=="other")db[c.baseline[0].id].userData=JSON.stringify({keep:1,ncmTrain:{version:1,profile:'BTTF',name:'BTTF',number:null,autoStart:true,route:'Automatic',speed:22,acceleration:.5,dwell:10,bogies:3,frames:5}});
 if(mode==='drift')db[c.baseline[1].id].position.x-=5.38;
 vm.runInNewContext(code,{print(){},Script:{setInterval(f){tick=f},scriptEnding:{connect(){}}},EntityViewer:{queryOctree(){},setPosition(){},setCenterRadius(){}},Vec3:{distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)},Quat:{dot:()=>1},
 Entities:{getEntityProperties:id=>({...db[id]}),findEntities:()=>Object.keys(db),editEntity(id,p){Object.assign(db[id],p)},addEntity(p){db.next={...p,trainSpeed:0,trainTime:0,trainReversed:false};return 'next'}}});
 for(let i=0;i<18;i++)tick();
 assert.equal(db.next?.trackSpeed===22,mode==='ok',mode);
 if(mode==='ok'){assert.equal(JSON.parse(db[c.baseline[0].id].userData).keep,1);assert.match(db.next.name,/^bttf-headless-[a-z0-9]+ \/ segment 3 \/ 1$/);}
}
console.log('Migration, owner, stale front bogie and metadata checks passed');

