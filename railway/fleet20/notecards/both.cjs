const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8');
const mall=JSON.parse(read('../MALLARD-STATIONARY.js').match(/var seed=(.*), markerSeen/)[1]);
const b=JSON.parse(read('../FLEET-RESUME.js').match(/var seed=(.*), markerSeen/)[1]);
Object.assign(b,{source:'{c0eb770b-4b13-43ef-8921-0203cbbd6561}',expected:'bttf-headless-mxriggwtx1 / segment 1 / 1',index:0,lease:'',hold:'HOLD: timeout: verify stopped source overlap segment 1 | stopped'});
mall.hold=mall.lease+' | HOLD: timeout: verify stopped source overlap segment 3';
const migration=`var seeds=${JSON.stringify([mall,b])},stage=0,wrote=false,markerSeen=false;
function migrate(){
    var seed=seeds[stage];if(!seed)return false;
    var engine=seed.baseline[0].id;
    if(fleet[engine]){
        if(fleet[engine].control.running()){stage++;markerSeen=false;wrote=false;focus(null);}
        return false;
    }
    var m=read(seed.marker,['name','description','userData','serverScripts']);
    if(!markerSeen||!m.name){
        focus(seed.card.name==='Mallard'?route.r[seed.index].end:seed.home);
        if(!markerSeen)print('NCM locating '+seed.card.name+' marker');
        markerSeen=true;return false;
    }
    if(m.name!==seed.card.marker||m.serverScripts||(m.userData||'')!==seed.lease||m.description!==seed.hold)return false;
`+read('migrate.js').split('    focus(route.r')[1].replace(/^/,'    focus(route.r').replace('JSON.stringify(card)!==JSON.stringify(seed.card)','JSON.stringify(compact(card))!==JSON.stringify(compact(seed.card))').replace('NCM BTTF','NCM '+ "'+card.name+'");
let s=read('../RAILWAY-SERVER.js').replace('/* MIGRATION */',()=>migration).replace('if(now>=nextScan)','if(false)').replace('if(cfg.lease&&(sourceTrack.name','if(cfg.expected&&(sourceTrack.name').replace("m.description.indexOf(cfg.lease+' | HOLD:')!==0","m.description!==cfg.hold").replace('if((cfg.lease||t.trainStation','if((cfg.expected||t.trainStation').replace('if(offset>12)return true;','if(offset>12&&phase!=="preflight")return true;').replace('if(++stable<3)return;',`if(!stillSnapshot){stillSnapshot=formation;return;}
                if(poseError(formation,stillSnapshot).some(function(d){return d.missing||d.distanceM>.03||d.rotationDeg>.25;})){stillSnapshot=null;stable=0;return;}
                if(++stable<6)return;`).replace('stillSnapshot=null;stillCount=0;cfg.returnAt=now+3000;',`if(!cfg.refreshedTrack||cfg.refreshedTrack!==current){
                        cfg.refreshedTrack=current;
                        cfg.baseline.forEach(function(ref,i){
                            if(Math.abs(Vec3.distance(formation[i].position,formation[0].position)-Math.abs(ref.offset))>.35&&Math.abs(ref.offset)<=12)
                                Entities.editEntity(ref.id,{trackID:current,trackOffset:ref.offset});
                        });
                    }
                    stillSnapshot=null;stillCount=0;cfg.returnAt=now+3000;`);
new Function(s);fs.writeFileSync('../FLEET-BOTH.js',s);
