const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
process.chdir(__dirname);
const world=JSON.parse(require('zlib').gunzipSync(fs.readFileSync('../../backups/lower-rebuild-20261219/models.json.gz'))).Entities;
const db=Object.fromEntries(world.map(e=>[e.id,{...e,localPosition:e.position}]));
const code=fs.readFileSync('../REFRESH-LOWER-MODELS.js','utf8');
const services=JSON.parse(code.match(/var services=(.*);/)[1]);
let tick,edits=[],report;
for(const s of services)db[db[s.frames[0].id].trackID].name=s.token+' / segment 1 / 1';
const ctx={print:x=>report=x,EntityViewer:{setPosition(){},setCenterRadius(){},queryOctree(){}},Script:{setInterval:f=>tick=f},Entities:{
 getChildrenIDs:()=>[],getEntityProperties:id=>db[id]||{},editEntity:(id,p)=>{
 assert.equal(db[id].type,'Model');assert.deepEqual(Object.keys(p),['localPosition']);assert.equal(p.localPosition,db[id].position);edits.push(id);
}},Vec3:{distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)}};
vm.runInNewContext(code,ctx);tick();console.log(report);assert.equal(edits.length,14);assert.equal(new Set(edits).size,14);
tick();assert.equal(edits.length,14);
edits=[];vm.runInNewContext(code.replace('frames,id,last,true','frames,id,last,false'),ctx);tick();console.log(report);assert.equal(new Set(edits).size,25);
const body=db[edits[0]];body.locked=true;
for(const s of services)for(const f of s.frames){let e=db[f.id];e.position={...e.position,x:e.position.x+13};}
edits=[];tick();assert.equal(edits.length,24);assert(!edits.includes(body.id));
console.log('Model-only writes, nested coaches, distance throttle and lock checks passed');
