const fs = require('node:fs');
const path = require('node:path');
const {route,followers} = require('./BTTF-KEEPER-SERVICE.json');
const names = ['locomotive','front-truck','tender','tender-truck-front','tender-truck-rear'];
const cfg = {route,baseline:followers.map((f,i)=>({...f,name:'NCM v3 keeper BTTF / BTTF Train / '+names[i]+' frame'})),
    source:'{3aeb2d72-c861-4a09-9d1d-55716ac299da}',marker:'{5729d3b9-5369-4a46-9f56-60c8ae92a652}',
    parked:{x:1763.01,y:8133.831,z:-917.9714},targetSpeed:22};
let code=fs.readFileSync(path.join(__dirname,'mallard-headless-loop.js'),'utf8').replaceAll('\r','');
function change(from,to){
    if(!code.includes(from))throw Error('Template changed: '+from);
    code=code.replaceAll(from,to);
}
change('NCM Mallard continuous server controller','NCM BTTF keeper second service / control marker');
change('mallard-headless-','bttf-headless-');
change('NCM_MALLARD_LOOP','NCM_BTTF_LOOP');
change('16/16','5/5');change('followers:16','followers:5');change(' 16 ',' 5 ');
change('// The stop marker is parented to Mallard. Its saved (0, 2, 0) position is local.','// Fixed staging marker at route home.');
change("if(m.userData&&m.userData.indexOf('bttf-headless-')===0)","if(m.userData||m.description!=='BTTF STAGING HOLD')");
change('if(m.serverScripts&&m.serverScripts!==cfg.legacyScript)','if(m.serverScripts)');
change('!geometry(sourceTrack,0)||Vec3.distance(formation[0].position,cfg.route.home)>3',
    'sourceTrack.trainReversed!==false||!geometry(sourceTrack,1)||Vec3.distance(formation[0].position,cfg.parked)>3');
change('engine not on the backed-up stopped start overlap','not parked on section 2');
change("                makeNext();return;\n            }\n            if(phase==='fresh-track')",`                part=1;
                if(!geometry(t,part)||t.trainReversed!==false||foreignFollowers(current).length||
                   ((t.trackDwell||[]).some(function(v){return v!==0;})&&!exactDwell(t,part)))
                    return hold('unexpected section 2 state');
                editTrack(current,{trackDwell:schedule(part)});
                setPhase('schedule',12000,'verify section 2 stops');return;
            }
            if(phase==='schedule'){
                if(!stopped(t)||t.trainReversed!==false||!geometry(t,part)||mismatch(formation,current).length||
                   !motionless(formation)||Vec3.distance(formation[0].position,cfg.parked)>3)
                    return hold('parked formation changed');
                if(!exactDwell(t,part)||++stable<3)return;
                startMotion();return;
            }
            if(phase==='fresh-track')`);
change('/* LIVE_ROUTE */','var cfg='+JSON.stringify(cfg)+';');
fs.writeFileSync(path.join(__dirname,'BTTF-HEADLESS-CONTINUOUS.js'),code);
