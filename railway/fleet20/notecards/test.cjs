const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');
const route=require('./network.json'),code=fs.readFileSync(__dirname+'/../RAILWAY-SERVER.js','utf8');
const api={};vm.runInNewContext(code.replace('/* MIGRATION */','this.compact=compact;this.expand=expand;').replace('(function(){','(function(){').replace('}());','}).call(this);'),Object.assign(api,{EntityViewer:{setPosition(){},setCenterRadius(){}},Script:{setInterval(){},scriptEnding:{connect(){}}}}));
for(const mode of ['both','missing','parked','owned','wrong-offset','duplicate','legacy']){
 const db={},cards=[require('./MALLARD.json'),require('./BTTF.json')].map(c=>JSON.parse(JSON.stringify(c)));
 let tick,finish,n=0,clock=0,yard=false,refresh=0;
 cards.forEach((c,i)=>{
  if(!i&&mode==='both'){
   for(let k=5;k<=10;k++)for(const p of c.parts.slice(3,6)){
    c.parts.push({...p,name:p.name.replace(' / 02 / ',' / '+k+' / '),role:p.role.replace('coach.2','coach.'+k),offset:p.offset-24*(k-2)});
   }
  }
  if(i&&mode==='parked')c.autoStart=false;
  db['marker'+i]={name:c.marker,description:i&&mode==='legacy'?'legacy':'NCM ready',userData:i&&mode==='owned'?'busy':''};
  db['track'+i]={type:'Track',trackSpeed:0,trainSpeed:0,trainReversed:false,trackClosed:false,trackPoints:route.r[0].points,position:route.pos};
  c.parts.forEach((p,j)=>{
   const id=i+'-'+j;
   db[id]={name:p.name,position:{...route.home,x:route.home.x+p.offset},rotation:route.rot,trackID:'track'+i,trackOffset:p.offset,userData:j?'':JSON.stringify({other:1,ncmTrain:api.compact(c)})};
   assert(Buffer.byteLength(db[id].userData)<=1330);
   if(/^coach\.[2-9]\d*\.bogie|^coach\.10\.bogie/.test(p.role))
    db[id+'wheel']={type:'Model',parentID:id,localPosition:{x:0,y:-1,z:0},modelURL:'atp:/trainset-mark3-materials-20261127/mark3-'+p.role.split('.').pop()+'-bogie.fbx'};
   p.clips.forEach((a,k)=>db[id+'m'+k]={parentID:id,type:'Model',animation:{url:a.asset,lastFrame:a.lastFrame}});
  });
 });
 if(mode==='missing')delete db['1-3'];
 if(mode==='wrong-offset')db['1-3'].trackOffset=40;
 if(mode==='duplicate')db.extra={...db['1-2']};
 vm.runInNewContext(code,{Date:class extends Date{static now(){return clock}},print(){},EntityViewer:{setPosition(p){if(p.x===1680)yard=true},setCenterRadius(){},queryOctree(){}},Script:{scriptEnding:{connect(fn){finish=fn}},setInterval(fn){tick=fn},clearInterval(){}},
 Entities:{findEntities:()=>Object.keys(db),getEntityProperties:id=>({...db[id]}),getChildrenIDs:id=>Object.keys(db).filter(k=>db[k].parentID===id&&(yard||!k.endsWith("wheel"))),
 editEntity(id,p){if(p.localPosition)refresh++;if(p.animation)Object.assign(db[id].animation,p.animation);else Object.assign(db[id],p)},
 addEntity(p){const id='next'+(++n);db[id]={...p,trainSpeed:0,trainTime:0,trainReversed:false};return id},deleteEntity(id){delete db[id]}},
 Vec3:{distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)},Quat:{dot:()=>1}});
 const run=k=>{while(k--){clock+=500;tick()}};run(12);
 assert.equal(db.track0.trackSpeed,22,mode);assert.equal(db.track1.trackSpeed,mode==='both'?22:0,mode);
 if(mode==='both'){
  db.track0.trainSpeed=db.track1.trainSpeed=22;run(2);
  assert.equal(db['1-0m0'].animation.fps,318.625);assert.equal(db['0-0m0'].animation.fps,207.949);
  for(let part=0;part<3;part++){
   for(let i=0;i<2;i++){
    const t=db[db[i+'-0'].trackID];Object.assign(t,{trainStation:route.r[part].stop,trainSpeed:0,trainDwell:899});
    cards[i].parts.forEach((_,j)=>db[i+'-'+j].position={...route.r[part].end,x:route.r[part].end.x+cards[i].parts[j].offset});
   }
   run(20);for(let i=0;i<2;i++)assert.equal(db[db[i+'-0'].trackID].trackSpeed,22);
  }
  assert.equal(n,6);assert.ok(yard);assert.ok(refresh>=18*3,refresh);
  db.marker1.description='NCM stop';run(2);assert.equal(db[db['1-0'].trackID].trackSpeed,0);assert.equal(db[db['0-0'].trackID].trackSpeed,22);
 }
 finish();
}
console.log('Both trains: full circuits, independent stop, wheels and six exclusion cases passed');

