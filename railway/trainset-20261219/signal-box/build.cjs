const fs=require('fs'),z=require('zlib'),crypto=require('crypto');
process.chdir(__dirname);
const world=JSON.parse(z.gunzipSync(fs.readFileSync('../../backups/lower-rebuild-20261219/models.json.gz'))).Entities;
const byId=Object.fromEntries(world.map(e=>[e.id,e]));
const route=require('../notecards/network.json'),main=route.r[2];
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
let s=read('../FLEET23.js');
function swap(a,b){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
function span(a,b,v){let i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<i)throw Error(a);s=s.slice(0,i)+v+s.slice(j)}
// Use a directly tracked frame, not a child that can disappear from the agent query.
const tender=byId['{4d697fa5-a85c-41e9-9912-54728e890929}'];
if(tender.name!=='Mallard permanent follower Tender'||tender.userData||tender.description||tender.serverScripts||tender.locked)throw Error('Tender metadata occupied');
s=s.replaceAll('NCM Mallard continuous server controller',tender.name);
const jobs=JSON.parse(s.match(/var seeds=(.*),stage/)[1]);
jobs.forEach((j,i)=>{
 if(j.card.name==="Mallard"){if(!j.baseline.some(f=>f.id===tender.id))throw Error("Wrong tender");j.marker=tender.id;}
 const marker=byId[j.marker],source=byId[j.baseline[0].id].trackID,t=byId[source];
 const cube=marker.queryAACube;
 Object.assign(j,{markerLookup:cube?{x:cube.x,y:cube.y,z:cube.z}:j.home,source,expected:t.name,lease:marker.userData||'',hold:marker.description||'',index:i?0:2,atEntry:false});
 if(t.trackSpeed||t.trainSpeed||t.trainStation!==route.r[j.index].stop||!j.baseline.every(f=>byId[f.id].trackID===source))throw Error('Not staged');
});
s=s.replace(/var seeds=(.*),stage/,()=> 'var seeds='+JSON.stringify(jobs.reverse())+',stage');
const retired=world.filter(t=>t.type==='Track'&&/^(mallard|bttf)-headless-[a-z0-9]+ \/ segment [123] \/ \d+$/.test(t.name)&&!t.trackSpeed&&!t.trainSpeed&&!world.some(x=>x.parentID===t.id||x.trackID===t.id)).map(t=>[t.id,t.name]);
if(retired.length!==14)throw Error('Check cleanup inventory');
const local=xyz=>Object.fromEntries(['x','y','z'].map((k,i)=>[k,xyz[i]-route.pos[k]]));
const [goods,quarry]=require('./turnouts.json');
const bypass=world.find(e=>e.name==='NCM Network v1 / Cox Green bypass native Track');
const cox=bypass.trackPoints.map(p=>local(['x','y','z'].map(k=>p[k]+bypass.position[k])));
function trip(label,decision,begin,split,tail){
 const points=main.points.slice(begin,split).concat(tail);
 if(points.length>97||points.length<20)throw Error(label+points.length);
 const stop=decision-1-begin,normal=[];
 normal[points.length-1]=20;
 return {label,decision,points,stop,normal,end:Object.fromEntries(['x','y','z'].map(k=>[k,points[stop][k]+route.pos[k]]))};
}
// Keep enough identical approach geometry behind the last coach on both passes.
// The bypass is approached from its east end; stop short of the trailing Quarry points.
const branches={
 left:trip('Delph / Springside goods',60,55,66,goods.approach.slice(3).concat(goods.spur.slice(0,-1)).map(local)),
 right:trip('Cox Green',32,19,38,cox.slice(29).reverse())
};
const cab=world.find(e=>e.name==='NCM Mallard rail driver');
const hud=read('rider.js'),hash=crypto.createHash('sha256').update(hud).digest('hex');
swap('var blocks={},waitingForSecond=true;', 'var blocks={0:"BTTF",2:"Mallard"},waitingForSecond=false;\nvar retired='+JSON.stringify(retired)+',branches='+JSON.stringify(branches)+',cabID='+JSON.stringify(cab.id)+',oldHUD='+JSON.stringify(cab.script)+',hudSource='+JSON.stringify(hud)+',hudHash="'+hash+'";\n'+read('station.js'));
span('    if(stage===1&&!fleet[engine])','    if(fleet[engine])',`    if(stage===1&&!fleet[engine]&&blocks[0])return false;
`);
swap('seed.route=route;seed.targetSpeed=seed.card.speed;', 'seed.route=JSON.parse(JSON.stringify(route));seed.targetSpeed=Math.min(14,seed.card.speed);');
swap('claimed=true;current=cfg.source;', 'claimed=true;current=cfg.source;owns[current]=cfg.expected;');
swap('var originalMarkerData=\'\'', "var originalMarkerData=''");
swap('function makeNext(){\n        targetPart=(part+1)%cfg.route.r.length;',read('movement.js')+'\n    function makeNext(){\n        targetPart=nextSection();\n        planDestination();');
swap('if(!reserve(targetPart,cfg.card.name))','if(!reserve(targetPart===3?2:targetPart,cfg.card.name))');
swap('var next=(part+1)%cfg.route.r.length;', 'var next=nextSection();if(next===3)next=2;');
swap('part===cfg.route.r.length-1&&targetPart===0','part===2&&targetPart===0');
swap('part=targetPart;joins++;','part=targetPart;joins++;cfg.targetSpeed=part===3?7:Math.min(14,cfg.card.speed);');
swap('if(t.trainSpeed>0){confirmed=true;clearTail','if(t.trainSpeed>0){confirmed=true;if(part!==3)clearTail');
swap('if(offset>12&&phase!=="preflight")','if(offset>12)');
swap('Math.abs(p.trackOffset-ref.offset)','Math.abs(p.trackOffset-expectedOffset(ref,track))');
swap('trackID:pending,trackOffset:ref.offset','trackID:pending,trackOffset:expectedOffset(ref,pending)');
swap('trackID:current,trackOffset:ref.offset','trackID:current,trackOffset:expectedOffset(ref,current)');
swap('dwell[route.stop]=handoffHold;', 'dwell[route.stop]=handoffHold;if(index===3)dwell[route.points.length-1]=20;');
swap("if(errors.length||t.trainReversed===true)", "if(errors.length||(part!==3&&t.trainReversed===true))");
s=s.replaceAll('||t.trainReversed||','||(part!==3&&t.trainReversed)||').replace('                    t.trainReversed||t.name','                    (part!==3&&t.trainReversed)||t.name');
swap('if(t.trainStation===cfg.route.r[part].stop&&','if((part!==3||t.trainReversed)&&t.trainStation===cfg.route.r[part].stop&&');
swap('if(!stopped(tr)||tr.trainReversed!==false','if(!stopped(tr)||(part!==3&&tr.trainReversed!==false)');
swap('proof.reversed!==false','proof.reversed!==(track===current&&part===3)');
s=s.replaceAll('Vec3.distance(formation[0].position,cfg.route.r[part].end)','endError(formation)').replace('Vec3.distance(ordered[0].position,cfg.route.r[part].end)','endError(ordered)');
swap('if(!anim.running||Math.abs(anim.fps-fps)>.01)Entities.editEntity(id,{animation:{running:true,fps:fps}});','if(anim.running!==(fps>0)||Math.abs(anim.fps-fps)>.01)Entities.editEntity(id,{animation:{running:fps>0,fps:fps}});');
swap('if(track)visuals(u,track,now);','if(track)visuals(u,track,now);else if(u.visualTrack)visuals(u,u.visualTrack,now);');
swap('    Object.keys(fleet).forEach(function(id){','    maintain(now);\n    Object.keys(fleet).forEach(function(id){');
swap('    if(typeof migrate', '    if(!admitted)return;\n    if(typeof migrate');
swap('    Script.clearInterval(timer);Object.keys(fleet)',"    if(typeof Messages!=='undefined'){Messages.messageReceived.disconnect(request);Messages.unsubscribe(channel);}\n    Script.clearInterval(timer);Object.keys(fleet)");
span('function discover(){','function visuals(unit,track,now){',s.slice(s.indexOf('var modelHints='),s.indexOf('function visuals(unit,track,now){')));
swap('    if(false){nextScan=now+30000;discover();}','');
// Keep the original track geometry checks, and release only after the physical tail clears.
swap('if(track)visuals(u,track,now);else if(u.visualTrack)visuals(u,u.visualTrack,now);',
    'if(track)visuals(u,track,now);else if(u.visualTrack&&read(u.cfg.marker,["userData"]).userData===u.control.owner())visuals(u,u.visualTrack,now);');
swap('return {step:function(){if(!finished)tick();}', 'return {owner:function(){return token;},step:function(){if(!finished)tick();}');

const hints={};
const services=jobs.map(j=>{
 const frames=j.baseline.map(({id})=>{
  const children=world.filter(e=>e.parentID===id);
  hints[id]=children.filter(e=>e.type==='Model').map(e=>[e.id,null]);
  for(const f of children.filter(e=>e.frame&&e.type==='Box')){
   for(const m of world.filter(e=>e.parentID===f.id&&e.type==='Model'))hints[id].push([m.id,f.id]);
  }
  return {id};
 });
 return {frames,token:j.card.name==='Mallard'?'mallard-headless-mxuq1lgkx2':'bttf-headless-mxuq13blx1'};
});
const shells='var shellHints='+JSON.stringify(hints)+';\n'+read('shells.js');
swap('function visuals(unit,track,now){',shells+'\nfunction visuals(unit,track,now){');
swap('    var speed=t.trainDwell','    refreshShells(unit.cfg.baseline,track,unit.last,false);\n    var speed=t.trainDwell');
span('                var pos=read(parent,','            p.clips.forEach(function(a){','            }\n');
fs.writeFileSync('../REFRESH-LOWER-MODELS.js',"(function(){'use strict';var services="+JSON.stringify(services)+';\n'+shells+read('shells-live.js')+'}());');
new Function(s);fs.writeFileSync('../TRAINSET.js',s);
console.log('Staged',jobs.map(j=>j.expected),retired.length,'retired;',branches.left.points.length,branches.right.points.length);
