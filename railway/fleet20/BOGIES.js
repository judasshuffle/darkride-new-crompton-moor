(function(){
'use strict';
/* Native coaches are optional repeated triples, not fixed slots in a profile. */
function coaches(card,rows){
    if(!card.coachPrefix)return card;
    var prefix=card.coachPrefix,groups={},parts=card.parts.filter(function(p){return p.name.indexOf(prefix)!==0;});
    rows.forEach(function(r){
        if(!r.name||r.name.indexOf(prefix)!==0)return;
        var match=/^(\d+) \/ (carrier|front-bogie-follower|rear-bogie-follower)$/.exec(r.name.slice(prefix.length));
        if(!match)return;
        var g=groups[+match[1]]||(groups[+match[1]]=[]);
        g.push(r);
    });
    if(!Object.keys(groups).every(function(n){
        var g=groups[n],role='coach.'+n;
        if(g.length!==3||parts.some(function(p){return p.role===role;}))return false;
        return ['carrier','front-bogie-follower','rear-bogie-follower'].every(function(kind){
            var matches=g.filter(function(r){return r.name.split(' / ').pop()===kind;});
            if(matches.length!==1)return false;
            var r=matches[0],v=r.offset;
            if(typeof v!=='number'||!isFinite(v))return false;
            var part={name:r.name,offset:v,role:role,clips:[]};
            if(kind!=='carrier'){
                var side=kind.split('-')[0],body=parts.filter(function(p){return p.role===role;})[0];
                if(Math.abs(v-body.offset-(side==='front'?8.0526:-8.0526))>.03)return false;
                part.role+='.bogie.'+side;
                part.refreshModel='atp:/trainset-mark3-materials-20261127/mark3-'+side+'-bogie.fbx';
            }
            parts.push(part);return true;
        });
    }))return null;
    var copy=JSON.parse(JSON.stringify(card));copy.parts=parts;return copy;
}

function visuals(unit,track,now){
    var t=read(track,['trainSpeed','trainDwell']);
    if(typeof t.trainSpeed!=='number'||!isFinite(t.trainSpeed))return;
    var speed=t.trainDwell>0?0:Math.abs(t.trainSpeed), scan=now>=unit.nextModels;
    if(scan)unit.nextModels=now+5000;
    unit.cfg.card.parts.forEach(function(p,i){
        if(!p.clips.length&&!p.refreshModel)return;
        var parent=unit.cfg.baseline[i].id;
        if(scan)unit.models[i]=Entities.getChildrenIDs(parent);
        var found=false;
        (unit.models[i]||[]).forEach(function(id){
            var m=read(id,['type','parentID','modelURL','locked','serverScripts','localPosition','animation.url','animation.fps','animation.running','animation.lastFrame']);
            if(m.type!=='Model'||String(m.parentID)!==String(parent)||m.locked||m.serverScripts)return;
            if(p.refreshModel&&m.modelURL===p.refreshModel&&m.localPosition&&String(read(parent,['trackID']).trackID)===String(track)){
                found=true;
                var pos=read(parent,['position']).position;
                if(pos&&(!unit.last[id]||Vec3.distance(pos,unit.last[id])>12)){
                    Entities.editEntity(id,{localPosition:m.localPosition});unit.last[id]=pos;
                }
            }
            p.clips.forEach(function(a){
                var anim=m.animation;
                if(!anim||anim.url!==a.asset||anim.lastFrame!==a.lastFrame)return;
                var fps=a.framesPerMetre?Math.round(speed*a.framesPerMetre*1000)/1000:a.fps;
                if(!anim.running||Math.abs(anim.fps-fps)>.01)Entities.editEntity(id,{animation:{running:true,fps:fps}});
            });
        });
        if(scan&&!found&&p.refreshModel&&unit.cfg.card.lookupPoint&&now>=retryAt)lookup=unit.cfg.card.lookupPoint;
    });
}

var loco="{c8e07303-058e-4d89-84b9-6a887744bf70}",prefix="NCM Mallard native carriage / ",unit={models:{},last:{},nextModels:0},next=0,step=0;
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
