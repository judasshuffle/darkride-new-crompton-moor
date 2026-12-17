const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),route=require('./network.json');
const code=fs.readFileSync('../RAILWAY-CUTOVER.js','utf8'),jobs=JSON.parse(code.match(/var jobs=(.*),stage/)[1]);
const db={};let tick;
for(const j of jobs){
 const c=require('./'+j.name.toUpperCase()+'.json');
 db[j.marker]={name:c.marker,userData:j.owner,description:j.owner+' | RUN segment 3 | completed laps 1'};
 db[j.name]={name:j.owner+' / segment 3 / 3',type:'Track',trackPoints:route.r[2].points,trackClosed:false,position:route.pos,trainStation:51,trainSpeed:0,trackSpeed:22,trainDwell:9,trainReversed:false};
 for(const b of j.baseline)db[b.id]={name:b.name,trackID:j.name,trackOffset:b.offset,position:{...route.pos,x:route.pos.x+b.offset},rotation:route.rot,userData:'{"keep":1}'};
}
db[jobs[0].baseline[0].id].userData=JSON.stringify({ncmTrain:{version:1,profile:'BTTF',name:'BTTF',number:null,autoStart:true,route:'Automatic',speed:22,acceleration:.5,dwell:10,bogies:3,frames:5}});
vm.runInNewContext(code,{print:console.log,Script:{setInterval(f){tick=f},scriptEnding:{connect(){}}},EntityViewer:{queryOctree(){},setPosition(){},setCenterRadius(){}},Vec3:{distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)},Quat:{dot:()=>1},Entities:{getEntityProperties:id=>({...db[id]}),findEntities:()=>Object.keys(db),editEntity(id,p){Object.assign(db[id],p)}}});
tick();assert.notEqual(db[jobs[0].marker].description,'NCM stop');
for(const j of jobs){
 let m=db[j.marker],t=db[j.name];t.name=j.owner+' / segment 3 / 4';
 tick();tick();assert.equal(m.description,'NCM stop');tick();assert.equal(m.userData,j.owner);
 t.trackSpeed=0;m.userData=j.released;m.description='HOLD: operator stop or controller ownership changed | stopped';
 for(let i=0;i<12;i++)tick();
 assert.equal(t.trackSpeed,22);t.trainSpeed=1;t.trainDwell=0;tick();
}
assert.equal(JSON.parse(db[jobs[1].baseline[0].id].userData).keep,1);
