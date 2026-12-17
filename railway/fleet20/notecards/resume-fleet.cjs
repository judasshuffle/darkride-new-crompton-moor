const fs=require('fs');
let s=fs.readFileSync('../RAILWAY-START.js','utf8');
const seed=JSON.parse(s.match(/var seed=(.*), markerSeen/)[1]);
Object.assign(seed,{source:'{2e68ba20-27f4-46b4-8861-51414c9c5f12}',expected:'bttf-headless-mxri3z2dx1 / segment 3 / 1',index:2,lease:''});
s=s.replace(/var seed=.*?, markerSeen/,()=> 'var seed='+JSON.stringify(seed)+', markerSeen')
.replace("m.userData!==seed.lease","(m.userData||'')!==seed.lease")
.replace("(m.description||'').indexOf(seed.lease+' | HOLD:')!==0","m.description!=='HOLD: timeout: verify stopped source overlap segment 3 | stopped'")
.replace("if(cfg.lease&&(sourceTrack.name","if(cfg.expected&&(sourceTrack.name")
.replace("m.description.indexOf(cfg.lease+' | HOLD:')!==0","m.description!=='HOLD: timeout: verify stopped source overlap segment 3 | stopped'")
.replace("if((cfg.lease||t.trainStation","if((cfg.expected||t.trainStation")
.replace("if(now>=nextScan)","if(false)")
.replace('if(!data.ncmTrain){','if(!data.ncmTrain)return false; if(!data.ncmTrain){');
const mallard=fs.readFileSync('../RAILWAY-CUTOVER.js','utf8').match(/var jobs=(.*),stage/)[1];
const second=fs.readFileSync('cutover.js','utf8').replace('/* JOBS */',JSON.stringify(JSON.parse(mallard).slice(1))).replace('function migrate()', 'function adoptMallard()');
s=s.replace('if(fleet[engine])return true;', 'if(fleet[engine]){var active=fleet[engine].control.running();if(active&&String(read(active,["name"]).name).slice(-16)===" / segment 1 / 4")stageReady=true;if(active&&stageReady)adoptMallard();return false;}').replace('var seed=',()=>second+'\nvar stageReady=false;var seed=');
new Function(s);fs.writeFileSync('../FLEET-RESUME.js',s);
