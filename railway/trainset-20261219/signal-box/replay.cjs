const fs=require('fs'),vm=require('vm'),z=require('zlib'),assert=require('node:assert/strict');
process.chdir(__dirname);
const code=fs.readFileSync('../TRAINSET.js','utf8'),jobs=JSON.parse(code.match(/var seeds=(.*),stage/)[1]);
const world=JSON.parse(z.gunzipSync(fs.readFileSync('../../backups/lower-rebuild-20261219/models.json.gz'))).Entities;
const route=require('../notecards/network.json');
for(const turn of ['left','right','auto','busy']){
 const [b,m]=jobs,db={},log=[],del=[];
 const ids=jobs.flatMap(j=>[j.source,j.marker,...j.baseline.map(f=>f.id)]);
 for(const e of world)if(ids.includes(e.id)||ids.includes(e.parentID)||e.type==='Track')db[e.id]={description:"",userData:"",trackClosed:false,trackOffset:0,trainSpeed:0,trainTime:0,trainReversed:false,...structuredClone(e),localPosition:e.position};
 const old=Object.values(db).find(e=>e.name.startsWith('mallard-headless-')&&!ids.includes(e.id));
 db.protected={trackID:old.id};
 let now=50000,fn,n=0,listener,avatar,stopped=false;
 if(turn!=='auto')for(const j of jobs){db[j.source].trainStation=route.r[j.index].points.length-1;db[j.source].trainDwell=0;}
 if(turn==='busy')db[m.marker].userData='other';
 let markerLoaded=false;
 const ctx={print:x=>log.push(x),Date:class extends Date{static now(){return now}},Script:{setInterval(f){fn=f},clearInterval(){},stop(){stopped=true},scriptEnding:{connect(){}}},
 EntityViewer:{setPosition(p){if(p&&Math.abs(p.x+1542.114)<1)markerLoaded=true},setCenterRadius(){},queryOctree(){}},Messages:{subscribe(){},messageReceived:{connect(f){listener=f}},sendMessage(){}},AvatarList:{getAvatar(){return avatar}},
 Vec3:{sum:(p,q)=>({x:p.x+q.x,y:p.y+q.y,z:p.z+q.z}),distance:(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z),multiplyQbyV:(_,v)=>v,subtract:(p,q)=>({x:p.x-q.x,y:p.y-q.y,z:p.z-q.z})},Quat:{dot:()=>1,inverse:x=>x},
 Entities:{getEntityProperties:id=>id===m.marker&&!markerLoaded?{}:({...db[id]}),findEntities:()=>Object.keys(db),getChildrenIDs:()=>[],
 addEntity(p){const id='new'+ ++n;db[id]={...p,id,trainSpeed:0,trainTime:0,trainReversed:false};return id},
 editEntity(id,p){assert.notEqual(id,'{b1544f9b-dd21-4029-b782-ba4f8ec0b75a}');if(p.animation)p.animation={...db[id].animation,...p.animation};Object.assign(db[id],p)},
 deleteEntity(id){assert(!Object.values(db).some(x=>x.trackID===id||x.parentID===id));del.push(id);delete db[id]}}};
 vm.runInNewContext(code,ctx);
 function run(k=50){while(k--&&!stopped){now+=500;fn()}assert(!log.some(x=>/Error|HOLD:/.test(x)),log.slice(-3).join().slice(-450))}
 const lead=j=>db[j.baseline[0].id],track=j=>db[lead(j).trackID];
 function place(j,p){for(const f of j.baseline){let x=db[f.id];x.position={...p,x:p.x+x.trackOffset}}}
 function go(j){const t=track(j);assert(t.trackSpeed>0,log.slice(-3).join().slice(-450));t.trainSpeed=t.trackSpeed;place(j,{x:200,y:8100,z:300});run()}
 function end(j,reverse=false){const t=track(j),i=t.trackDwell.indexOf(900);assert(i>=0);place(j,ctx.Vec3.sum(route.pos,t.trackPoints[i]));Object.assign(t,{trainStation:i,trainDwell:899,trainSpeed:0,trainReversed:reverse});run()}
 run(220);if(turn==='busy'){assert(stopped&&n===0&&!del.length);continue}
 assert.equal(db['{7065dfee-2714-409c-ad41-9e0514f8ca56}'].animation.running,false);assert(db[old.id]);assert.equal(n,1);go(b);go(m);
 avatar={sessionUUID:'rider',position:lead(b).position};
 listener('NCM.lower.points.1',JSON.stringify({engine:b.baseline[0].id,turn}),'rider');
 end(b);go(b);end(m);go(m);
 if(turn!=='auto'){
  assert.equal(track(b).trackDwell.indexOf(900),turn==='left'?60:32);
  end(b);go(b);assert.equal(track(b).trackSpeed,7);
  assert.equal(Math.max(...b.baseline.map(f=>db[f.id].trackOffset)),0);
  end(m);assert.equal(track(m).trackSpeed,0);
  end(b,true);go(b);assert.equal(track(b).trackDwell.indexOf(900),89);
  assert.equal(track(m).trackSpeed,0);
 }
 end(b);go(b);if(turn!=='auto')go(m);
 console.log(turn,'passed',n,'sections',del.length,'empty tracks retired');
}
