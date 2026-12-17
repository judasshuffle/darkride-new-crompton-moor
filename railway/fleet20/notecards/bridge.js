(function(){
'use strict';
/* COACHES */
/* VISUALS */
var loco=/* LOCO */,prefix=/* PREFIX */,unit={models:{},last:{},nextModels:0},next=0,step=0;
function read(id,keys){return Entities.getEntityProperties(id,keys)||{};}
function tick(){
    var now=Date.now(),f=read(loco,['position','trackID']),track=f.trackID;
    var phase=step++%10,point=phase<2?{x:1680,y:8138,z:-780}:phase<5&&f.position?f.position:null;
    EntityViewer.setPosition(point||{x:203,y:8141,z:3});
    EntityViewer.setCenterRadius(point?600:3900);EntityViewer.queryOctree();
    if(!track||!/^mallard-headless-/.test(read(track,['name']).name||''))return;
    if(now>=next||unit.track!==String(track)){
        var rows=[];
        Entities.findEntities({x:203,y:8141,z:3},3900).forEach(function(id){
            var r=read(id,['name','trackID','trackOffset']);
            if(String(r.trackID)===String(track)&&r.name&&r.name.indexOf(prefix)===0)
                rows.push({id:id,name:r.name,offset:r.trackOffset});
        });
        var card=coaches({parts:[],coachPrefix:prefix},rows);
        if(!card||!card.parts.length)return;
        unit.cfg={card:card,baseline:card.parts.map(function(p){return rows.filter(function(r){return r.name===p.name;})[0];})};
        unit.track=String(track);unit.models={};unit.nextModels=0;next=now+15000;
        print('NCM bogie scan: '+card.parts.length/3+' native coaches; refreshed so far: '+Object.keys(unit.last).length);
    }
    visuals(unit,track,now);
}
Script.setInterval(tick,1000);
}());
