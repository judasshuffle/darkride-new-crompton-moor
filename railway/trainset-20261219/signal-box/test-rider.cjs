const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+'/rider.js','utf8');
const station='{86bd645b-458e-4eb0-a953-44cf02b10b89}',engine='{16658665-13e8-44e1-9c80-04720bc040c2}',zero='{00000000-0000-0000-0000-000000000000}';
const pos={x:859.46,y:8061.79,z:1059.94},db={[station]:{script:'hud'},[engine]:{script:'hud',position:pos,trackID:'t'},t:{trainStation:51,trainDwell:9,trainSpeed:0}};
const avatar={parentID:zero,position:pos,collisionsEnabled:true};
const clicks=[],ticks=[],boxes={},sent=[];let n=0;
const connect=arr=>({connect:f=>arr.push(f),disconnect(){}});
const ctx={Entities:{getEntityProperties:k=>db[k]||{}},MyAvatar:avatar,Controller:{mousePressEvent:connect(clicks),keyPressEvent:connect([])},Messages:{subscribe(){},messageReceived:connect([]),sendMessage:(c,d)=>sent.push(JSON.parse(d))},Script:{setInterval:f=>ticks.push(f)},Overlays:{width:()=>1000,height:()=>600,addOverlay:(t,p)=>(boxes[++n]=p,n),editOverlay:(k,p)=>boxes[k]=p,deleteOverlay:k=>delete boxes[k]},Vec3:{distance:(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z),sum:(p,q)=>({x:p.x+q.x,y:p.y+q.y,z:p.z+q.z})}};
for(const id of [station,engine])vm.runInNewContext('new '+code.trim().slice(0,-1)+'()',ctx).preload(id);
function draw(){ticks.forEach(f=>f())}
function click(x,y){clicks.forEach(f=>f({x,y,isLeftButton:true}));draw()}
draw();assert.equal(Object.values(boxes)[0].text,'Board BTTF');
db.t.trainSpeed=5;click(650,470);assert.equal(avatar.parentID,zero);
db.t.trainSpeed=0;draw();click(650,470);assert.equal(avatar.parentID,engine);
assert.equal(Object.keys(boxes).length,5);
click(650,510);assert.equal(sent[0].turn,'left');assert.equal(sent[0].engine,engine);
click(650,470);assert.equal(avatar.parentID,zero);assert(avatar.collisionsEnabled);
console.log('Board, moving refusal, rider HUD, left request and exit passed');
