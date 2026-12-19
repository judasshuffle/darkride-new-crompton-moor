const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const engine='{16658665-13e8-44e1-9c80-04720bc040c2}',tender='{465a0f42-721f-497c-8d09-a227c07fe161}';
const db={},pos={x:859.46,y:8061.79,z:1059.94};
for(const id of [engine,tender])db[id]={name:'NCM v3 keeper BTTF / BTTF Train / '+(id===engine?'locomotive':'tender')+' frame',trackID:'track'};
let now=0,tick,click,button,n=0,hash;
const event={connect(f){click=f}};
const ctx={Date:{now:()=>now},print:console.log,EntityViewer:{setPosition(){},setCenterRadius(){},queryOctree(){}},Assets:{putAsset(p,cb){hash=require('crypto').createHash('sha256').update(p.data).digest('hex');cb()},getMapping(p,cb){cb(null,hash)}},
Script:{setInterval(f){tick=f},clearInterval(){},stop(){}},Entities:{getEntityProperties:id=>db[id]||{},getChildrenIDs:id=>Object.keys(db).filter(k=>db[k].parentID===id),addEntity:p=>(db[++n]=p,String(n)),editEntity:(id,p)=>Object.assign(db[id],p)},Controller:{mousePressEvent:event,keyPressEvent:{connect(){}}},MyAvatar:{position:pos,collisionsEnabled:true},Quat:{inverse:q=>q},Vec3:{multiplyQbyV:(q,v)=>v,subtract:(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z}),sum:(a,b)=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z}),distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)},Overlays:{width:()=>800,height:()=>600,addOverlay:(t,p)=>(button=p,1),editOverlay:(i,p)=>button=p,deleteOverlay:()=>button=null}};
for(let i=0;i<2;i++){vm.runInNewContext(fs.readFileSync('../INSTALL-BTTF-CAB.js','utf8'),ctx);now+=13000;tick();now+=4000;tick();tick();assert.equal(n,9)}
assert.equal(Object.values(db).filter(e=>e.frame&&e.script).length,1);assert.equal(db[1].parentID,engine);assert(!db[9].frame);
db[1].rotation={};db[1].position={...pos,x:959};db.track={trainSpeed:14};
vm.runInNewContext('new '+fs.readFileSync('cab-hud.js','utf8').trim().slice(0,-1)+'()',ctx).preload('1');
tick();db[1].position.x-=4;tick();assert.match(button.text,/approaching/);
const hit=()=>click({x:500,y:400,isLeftButton:true});hit();assert.equal(ctx.MyAvatar.position,pos);
db[1].position.x=840;db.track={trainSpeed:0,trainDwell:9};tick();hit();tick();assert.match(button.text,/Leave/);assert(ctx.MyAvatar.collisionsEnabled);hit();assert.equal(ctx.MyAvatar.position.x,pos.x);
console.log('Cab-only boarding, approach, moving refusal and exit passed');
