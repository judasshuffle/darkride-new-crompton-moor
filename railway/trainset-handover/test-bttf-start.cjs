const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=fs.readFileSync(__dirname+'/BTTF-HEADLESS-CONTINUOUS.js','utf8');
const c=JSON.parse(code.match(/var cfg=(.*);/)[1]);
for(const mode of ['ok','missing','busy','noDwell']){
 let tick;
 const t={type:'Track',trackPoints:c.route.r[1].points,position:c.route.pos,trackClosed:false,trainReversed:false,trainSpeed:0,trackSpeed:0,trackDwell:[]};
 const db={[c.source]:t};
 if(mode!=='missing')db[c.marker]={name:'NCM BTTF keeper second service / control marker',description:'BTTF STAGING HOLD',userData:mode==='busy'?'other':''};
 for(const f of c.baseline)db[f.id]={name:f.name,trackOffset:f.offset,trackID:c.source,position:c.parked,rotation:c.route.rot};
 vm.runInNewContext(code,{print(){},Script:{scriptEnding:{connect(){}},setInterval(fn){tick=fn},clearInterval(){},stop(){}},EntityViewer:{setPosition(){},setCenterRadius(){},queryOctree(){}},Entities:{getEntityProperties:id=>({...db[id]}),findEntities:()=>Object.keys(db),editEntity(id,p){assert([c.marker,c.source].includes(id));if(mode!=='noDwell'||!p.trackDwell)Object.assign(db[id],p)}},Vec3:{distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)}});
 for(let i=0;i<9;i++)tick();
 assert.equal(t.trackSpeed,mode==='ok'?22:0);
 if(mode==='ok'){assert.equal(t.trackDwell[46],10);assert.equal(t.trackDwell[89],900)}
 console.log(mode,'passed');
}
