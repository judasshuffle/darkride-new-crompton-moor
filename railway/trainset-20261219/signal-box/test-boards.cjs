const {src,install}=require('./build-boards.cjs'),vm=require('vm'),assert=require('node:assert/strict');
const engines=['{c8e07303-058e-4d89-84b9-6a887744bf70}','{16658665-13e8-44e1-9c80-04720bc040c2}'];
const db={},tender='{465a0f42-721f-497c-8d09-a227c07fe161}';
for(const id of [engines[1],tender])db[id]={name:'NCM v3 keeper BTTF / BTTF Train / '+(id===tender?'tender':'locomotive')+' frame',trackID:'b'};
let uploads=0,now=0,tick,click,hud,n=0,hash,done;
const ctx={Date:{now:()=>now},print:console.log,EntityViewer:{setPosition(){},setCenterRadius(){},queryOctree(){}},Assets:{putAsset(p,cb){if(++uploads===1)return cb("offline");hash=require('crypto').createHash('sha256').update(p.data).digest('hex');cb()},getMapping(p,cb){cb(null,hash)}},
Script:{setInterval(f){tick=f},clearInterval(){},stop(){done=true}},Entities:{getEntityProperties:id=>db[id]||{},getChildrenIDs:id=>Object.keys(db).filter(k=>db[k].parentID===id),addEntity:p=>(db[++n]=p,String(n)),editEntity:(id,p)=>Object.assign(db[id],p)},Controller:{mousePressEvent:{connect(f){click=f}}},MyAvatar:{collisionsEnabled:true},Quat:{inverse:q=>q},Vec3:{subtract:(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z}),multiplyQbyV:(q,v)=>v,sum:(a,b)=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z}),distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)},Overlays:{width:()=>800,height:()=>600,addOverlay:(t,p)=>(hud=p,1),editOverlay:(i,p)=>hud=p,deleteOverlay:()=>hud=null}};
vm.runInNewContext(install,ctx);now=2000;tick();assert.equal(uploads,0);now=13000;tick();assert.equal(n,0);now+=4500;tick();assert.equal(uploads,3);now+=4000;tick();tick();tick();assert(done);assert.equal(n,19);
for(let k of [0,1]){
 const pos=k?{x:859.46,y:8061.79,z:1059.94}:{x:2258.324,y:8080.867,z:-796.826};
 ctx.MyAvatar.position=pos;
 db[engines[0]]={trackID:'m'};
 db.m={trackSpeed:14,trainSpeed:14,name:'mallard-headless-test / segment 1 / 1',trainDistance:4000};
 db.b={trackSpeed:14,trainSpeed:14,name:'bttf-headless-test / segment '+(k+2)+' / 1',trainDistance:1500};
 delete db[engines[1]].position;
 vm.runInNewContext('new '+src.trim().slice(0,-1)+'()',ctx).preload(k?'15':'10');
 assert.match(hud.text,/BTTF.*min/);
 db.b.trainDistance=1990;tick();assert.match(hud.text,/Approaching/);
 db[engines[1]].position=pos;db[1].position=pos;db[1].rotation={};
 Object.assign(db.b,{trainSpeed:0,trainStation:k?51:46,trainDwell:9});tick();assert.match(hud.text,/BTTF.*BOARD NOW/);
 click({isLeftButton:true,x:460,y:350});assert.equal(ctx.MyAvatar.position.x,pos.x-.55);
 tick();assert.equal(hud,null);ctx.MyAvatar.position=pos;db.b.trainSpeed=14;delete db[engines[1]].position;db.b.trainDistance=2500;tick();assert.match(hud.text,/Mallard/);
}
console.log('Both boards: order, ETA, approach, cab boarding and departure passed');
