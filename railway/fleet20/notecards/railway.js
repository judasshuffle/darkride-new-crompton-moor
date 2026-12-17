(function(){
'use strict';
var route=/* NETWORK */, serial=0, fleet={}, nextScan=0;
var handoffFocus=false, lookup=null, restoreAt=0, retryAt=0;
function focus(point){
    handoffFocus=!!point;restoreAt=0;
    EntityViewer.setPosition(point||route.pos);EntityViewer.setCenterRadius(point?600:3900);
}
var profiles=/* PROFILES */;
function compact(c){
    return {version:1,profile:c.name,name:c.name,number:c.number,autoStart:c.autoStart,route:c.route,
        speed:c.speed,acceleration:c.acceleration,dwell:c.dwell,
        bogies:c.parts.filter(function(p){return p.role.indexOf('.bogie.')>=0;}).length,
        frames:c.parts.length};
}
function expand(c){
    if(!c||!c.profile)return c;
    if(!Object.prototype.hasOwnProperty.call(profiles,c.profile))return null;
    var profile=profiles[c.profile],counts=compact(profile);
    if(c.frames!==counts.frames||c.bogies!==counts.bogies){
        var extra=(c.frames-counts.frames)/3;
        if(!profile.coachPrefix||!Number.isInteger(extra)||c.bogies!==counts.bogies+2*extra)return null;
    }
    return {version:c.version,name:c.name,number:c.number,autoStart:c.autoStart,route:c.route,
        speed:c.speed,acceleration:c.acceleration,dwell:c.dwell,lookupPoint:profile.lookupPoint,coachPrefix:profile.coachPrefix,parts:profile.parts,marker:profile.marker};
}
/* COACHES */
/* SERVICE */
/* MIGRATION */
function read(id,keys){return Entities.getEntityProperties(id,keys)||{};}
function valid(c){
    function positive(x){return typeof x==='number'&&isFinite(x)&&x>0;}
    return c&&c.version===1&&c.autoStart===true&&c.route==='Automatic'&&
        typeof c.name==='string'&&c.name.length&&typeof c.marker==='string'&&c.marker.length&&
        positive(c.speed)&&c.speed<=22&&positive(c.acceleration)&&c.acceleration<=.5&&positive(c.dwell)&&
        Array.isArray(c.parts)&&c.parts.length&&c.parts[0].role==='engine'&&c.parts[0].offset===0&&
        c.parts.every(function(p){return p&&p.name&&typeof p.offset==='number'&&isFinite(p.offset)&&
            Array.isArray(p.clips)&&p.clips.every(function(a){return a&&a.asset&&positive(a.lastFrame)&&
              (positive(a.framesPerMetre)||positive(a.fps));});});
}
function discover(){
    var tracks={},markers={},cards=[];
    Entities.findEntities(route.pos,3900).forEach(function(id){
        var p=read(id,['name','trackID','trackOffset','description']);
        if(p.description==='NCM ready')markers[p.name]=(markers[p.name]||[]).concat(id);
        if(!p.trackID||/^\{?00000000-/.test(String(p.trackID)))return;
        var track=String(p.trackID);
        (tracks[track]||(tracks[track]=[])).push({id:id,name:p.name,offset:p.trackOffset});
        if(fleet[id])return;
        var raw=read(id,['userData']).userData;
        if(!raw||raw.indexOf('ncmTrain')<0)return;
        try{var c=expand(JSON.parse(raw).ncmTrain);if(valid(c))cards.push({id:id,track:track,card:c});}catch(ignore){}
    });
    cards.forEach(function(entry){
        var rows=tracks[entry.track],c=coaches(entry.card,rows);
        if(!c)return;
        var marker=markers[c.marker], used={};
        if(!marker||marker.length!==1||rows.length!==c.parts.length||
            cards.filter(function(x){return x.card.marker===c.marker||x.track===entry.track;}).length!==1)return;
        var baseline=[];
        if(!c.parts.every(function(p){
            var matches=rows.filter(function(x){return x.name===p.name;});
            if(matches.length!==1||used[matches[0].id])return false;
            used[matches[0].id]=true;
            baseline.push({id:matches[0].id,name:p.name,offset:p.offset});return true;
        })||baseline[0].id!==entry.id)return;
        var t=read(entry.track,['type','trackPoints','trackSpeed','trainSpeed','trainReversed']);
        if(t.type!=='Track'||t.trackSpeed!==0||t.trainSpeed!==0||t.trainReversed!==false||!t.trackPoints)return;
        var index=-1;
        route.r.forEach(function(r,i){
            if(r.points.length===t.trackPoints.length&&r.points.every(function(p,j){return Vec3.distance(p,t.trackPoints[j])<.03;}))index=i;
        });
        if(index<0)return;
        var cfg={card:c,source:entry.track,marker:marker[0],baseline:baseline,index:index,route:route,targetSpeed:c.speed};
        fleet[entry.id]={cfg:cfg,control:service(cfg),models:{},nextModels:0,last:{}};
        print('NCM registered '+c.name+' '+baseline.length+' frames; '+c.parts.filter(function(p){return p.role.indexOf('.bogie.')>=0;}).length+' bogie frames');
    });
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
EntityViewer.setPosition(route.pos);EntityViewer.setCenterRadius(3900);
var timer=Script.setInterval(function(){
    var now=Date.now();
    // Briefly query the build yard only when models are missing. Handoffs take priority.
    if(restoreAt&&now>=restoreAt)focus(null);
    if(lookup&&!handoffFocus&&!restoreAt){
        EntityViewer.setPosition(lookup);EntityViewer.setCenterRadius(600);
        restoreAt=now+1000;retryAt=now+30000;lookup=null;
    }
    EntityViewer.queryOctree();
    Object.keys(fleet).forEach(function(id){
        var u=fleet[id];
        try{u.control.step();var track=u.control.running();if(track&&!u.externalVisuals)visuals(u,track,now);}
        catch(e){print('NCM '+id+' '+e);}
    });
    if(typeof migrate==='function'&&!migrate())return;
    if(now>=nextScan){nextScan=now+30000;discover();}
},500);
Script.scriptEnding.connect(function(){
    Script.clearInterval(timer);Object.keys(fleet).forEach(function(id){fleet[id].control.stop();});
});
}());

