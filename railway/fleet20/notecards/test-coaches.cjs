const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const card=require('./MALLARD.json'),db={},edits=[],track='t';
let tick,now=1;
const context={Date:{now:()=>now},print(){},Script:{setInterval(fn){tick=fn}},
 EntityViewer:{setPosition(){},setCenterRadius(){},queryOctree(){}},
 Entities:{getEntityProperties:id=>db[id],findEntities:()=>Object.keys(db),getChildrenIDs:id=>[id+'m'],editEntity(id,p){assert.deepEqual(Object.keys(p),['localPosition']);edits.push(id)}},
 Vec3:{distance:(a,b)=>Math.abs(a.x-b.x)}};
db[require('../marvin/mallard.json').loco]={trackID:track};db.t={name:'mallard-headless-test',trainSpeed:22};
function add(i){
 for(const [kind,d] of [['carrier',0],['front',8.0526],['rear',-8.0526]]){
  const id=i+kind;
  db[id]={name:card.coachPrefix+i+' / '+kind+(d?'-bogie-follower':''),trackID:track,trackOffset:-24*i+d,position:{x:1}};
  if(d)db[id+'m']={type:'Model',parentID:id,modelURL:'atp:/trainset-mark3-materials-20261127/mark3-'+kind+'-bogie.fbx',localPosition:{x:0}};
 }
}
vm.runInNewContext(fs.readFileSync('../BOGIES.js','utf8'),context);
add(2);tick();tick();assert.equal(edits.length,2);
for(let i=3;i<=102;i++)add(i);
db['4frontm'].locked=true;db['7rearm'].parentID='other';db['8frontm'].modelURL='other';
now+=16000;tick();assert.equal(edits.length,199);
delete db['5rear'];now+=16000;tick();assert.equal(edits.length,199);
console.log('Coach bridge: 1 to 101, invalid models, throttle and incomplete set passed');
