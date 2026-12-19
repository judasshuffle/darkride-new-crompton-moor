const fs=require('fs'),crypto=require('crypto'),vm=require('vm'),assert=require('assert');
process.chdir(__dirname);
const {src}=require('./build-boards.cjs');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const old=fs.readFileSync('../mallard-cab/passenger-hud.js','utf8');
assert.equal(hash(old),'867f238722817f58dc2062fbc59e51b320a918026a564dda2bd1f111e5aba09c');
const rider=old.replace('if(!riding&&!nearby)return null;','if(!riding)return null;');
const platform=src.replace('[cab,floor0]',"[cab,floor0,'{1e1aefa3-2183-4226-9584-8069ed4ce77f}','{d1f23e78-e6b0-48c1-9737-8bb9ee7b7150}','{2ad964e1-d98e-456b-a78f-3d738f4274b3}']");
assert.notEqual(rider,old);assert.notEqual(platform,src);
new Function(rider);new Function(platform);
const jobs=[['boards',src,platform],['passenger-hud',old,rider]].map(([folder,before,data])=>{
 const path='/new-crompton-moor/'+folder+'/';
 return {old:'atp:'+path+hash(before)+'.js',path:path+hash(data)+'.js',data,hash:hash(data)};
});
console.log(jobs.map(j=>j.old));
function patch(jobs){
 var start=Date.now(),next=start+12000,index=0,attempt=0,ids=[],cab='{0c4a5346-93d5-4c8c-bc75-88f2eb814ebb}';
 var points=[{x:2259.85,y:8083.55,z:-796.83},{x:861.98,y:8063.95,z:1059.94}];
 function finish(s){print('NCM SINGLE HUD '+s);Script.clearInterval(timer);Script.stop();}
 function read(id){return Entities.getEntityProperties(id,['name','script','locked']);}
 function upload(j){
  var n=++attempt;next=Date.now()+10000;
  Assets.putAsset({path:j.path,data:j.data},function(err){
   if(err||n!==attempt)return;
   Assets.getMapping(j.path,function(error,h){if(!error&&n===attempt&&String(h)===j.hash){index++;next=0;}});
  });
 }
 var timer=Script.setInterval(function(){
  var now=Date.now();
  if(now-start>95000)return finish('timeout '+index+' '+ids.join(','));
  var p=points[Math.floor((now-start)/4000)%3];
  EntityViewer.setPosition(p||{x:203,y:8141,z:3});EntityViewer.setCenterRadius(p?400:3900);EntityViewer.queryOctree();
  points.forEach(function(pt,k){
   if(ids[k])return;
   var name='NCM departures '+(k?'Manchester Town Hall':'Chapeltown')+' | {725fb8fb-23cd-443c-beb3-65cedbe7ad94}';
   Entities.findEntities(pt,4).some(function(id){if(read(id).name===name){ids[k]=id;return true;}return false;});
  });
  if(index<2){if(now>=next)upload(jobs[index]);return;}
  if(!ids[0]||!ids[1]||read(cab).name!=='NCM Mallard rail driver')return;
  var targets=[ids[0],ids[1],cab];
  if(!targets.every(function(id,k){var a=read(id),j=jobs[k===2?1:0];return !a.locked&&(a.script===j.old||a.script==='atp:'+j.path);}))return;
  for(var k=0;k<3;k++){
   var j=jobs[k===2?1:0];
   if(read(targets[k]).script===j.old){Entities.editEntity(targets[k],{script:'atp:'+j.path});return;}
  }
  finish('verified both boards and onboard-only Mallard');
 },1000);
}
fs.writeFileSync('../SINGLE-HUD.js','('+patch.toString()+')('+JSON.stringify(jobs)+');');
let state=rider.slice(0,rider.indexOf('    function draw()'))+'this.test=state;});';
let avatar={position:{x:859.46,y:8061.79,z:1059.94},parentID:''};
let obj=vm.runInNewContext('new '+state.slice(0,-1)+'()',{MyAvatar:avatar,Entities:{getEntityProperties:()=>({})},Vec3:{distance:()=>0}});
assert.equal(obj.test(),null);
avatar.parentID='{3c7bd01b-ea1b-4e5e-a50d-3f2a731028f0}';assert(obj.test().riding);
