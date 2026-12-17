const fs=require('fs');
let s=fs.readFileSync('../RAILWAY-START.js','utf8');
const seed=JSON.parse(s.match(/var seed=(.*), markerSeen/)[1]);
Object.assign(seed,{source:'{38b268a5-66b6-4178-9612-a0255cc29d67}',expected:'bttf-headless-mxrhk4y6x1 / segment 2 / 1',index:1,lease:''});
s=s.replace(/var seed=.*?, markerSeen/,()=> 'var seed='+JSON.stringify(seed)+', markerSeen')
.replace("m.userData!==seed.lease","(m.userData||'')!==seed.lease")
.replace("(m.description||'').indexOf(seed.lease+' | HOLD:')!==0","m.description!=='HOLD: timeout: verify stopped source overlap segment 2 | stopped'")
.replace("if(cfg.lease&&(sourceTrack.name","if(cfg.expected&&(sourceTrack.name")
.replace("m.description.indexOf(cfg.lease+' | HOLD:')!==0","m.description!=='HOLD: timeout: verify stopped source overlap segment 2 | stopped'")
.replace("if((cfg.lease||t.trainStation","if((cfg.expected||t.trainStation")
.replace("if(now>=nextScan)","if(false)")
.replace('if(!data.ncmTrain){','if(!data.ncmTrain)return false; if(!data.ncmTrain){');
new Function(s);fs.writeFileSync('../BTTF-JUNCTION.js',s);
