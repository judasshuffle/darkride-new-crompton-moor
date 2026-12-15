const assert=require('node:assert/strict'),vm=require('node:vm');
const src=require('node:fs').readFileSync(__dirname+'/BTTF-WHEELS.js','utf8');
const refs=JSON.parse(src.match(/var cfg=(.*), refs=cfg/)[1]).refs;
for(const mode of ['normal','foreign','wrongClip','wrongTrack','missing']){
 const w={},writes=[];let tick;
 for(const r of refs){
 w[r.id]={type:'Model',parentID:r.parent,modelURL:r.url,animation:{url:r.clip,lastFrame:60,fps:0,running:false}};
 w[r.parent]={position:{},trackID:'first'};
 }
 w.first={type:'Track',name:'bttf-headless-mxohzlt8 / segment 3 / 1',trainSpeed:22,trainDwell:0};
 const saved=w[refs[1].id];if(mode==='missing')delete w[refs[1].id];if(mode==='foreign')w[refs[1].id].serverScripts='other';
 if(mode==='wrongClip')w[refs[1].id].animation.url='other';
 if(mode==='wrongTrack')w.first.name='mallard-headless-test / segment 3 / 1';
 vm.runInNewContext(src,{print(){},Script:{stop(){},setInterval(fn){tick=fn}},EntityViewer:{setPosition(){},setCenterRadius(){},queryOctree(){}},Entities:{getEntityProperties:id=>w[id]||{},editEntity(id,p){writes.push([id,Object.keys(p).join()]);Object.assign(w[id].animation,p.animation)}}});
 tick();
 if(mode==='wrongTrack'){assert.equal(writes.length,0);continue}
 if(mode!=='normal'){assert.equal(writes.length,6);assert(!writes.some(x=>x[0]===refs[1].id));if(mode==='missing'){w[refs[1].id]=saved;tick();assert.equal(writes.length,7)}continue}
 assert.equal(writes.length,7);
 assert.equal(w[refs[0].id].animation.fps,318.625);
 w.first.trainDwell=10;tick();
 for(const r of refs)assert.equal(w[r.id].animation.fps,r.rate?0:24);
 w.second={...w.first,trainSpeed:3,name:'bttf-headless-mxohzlt8 / segment 1 / 2',trainDwell:0};
 for(const r of refs)w[r.parent].trackID='second';
 tick();assert.equal(w[refs[0].id].animation.fps,43.449);
 assert(writes.every(([id,k])=>refs.some(r=>r.id===id)&&k==='animation'));
}
console.log('BTTF wheel tests passed');
