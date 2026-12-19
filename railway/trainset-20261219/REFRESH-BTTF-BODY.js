(function(){
'use strict';
var body='{a546293f-a40d-4607-9558-3e9d85c85fa5}',engine='{16658665-13e8-44e1-9c80-04720bc040c2}';
var start=Date.now(),last,seen=start,count=0;
function stop(reason){print('NCM BODY '+reason);Script.clearInterval(timer);Script.stop();}
var timer=Script.setInterval(function(){
    var now=Date.now(),m=Entities.getEntityProperties(body,['type','modelURL','locked','parentID','localPosition','serverScripts']);
    var e=Entities.getEntityProperties(engine,['position','trackID']);
    var t=e.trackID?Entities.getEntityProperties(e.trackID,['name']):{};
    if(now-start>180000)return stop('diagnostic complete');if(now-seen>90000)return stop('no live binding');
    if(!m.localPosition||!e.position||!t.name){
        EntityViewer.setPosition((now-start)%12000<5000?{x:-780,y:8190,z:-1595}:{x:203,y:8141,z:3});
        EntityViewer.setCenterRadius(3900);EntityViewer.queryOctree();return;
    }
    if(m.type!=='Model'||m.modelURL!=='atp:/new-crompton-moor/bttf-train-20261204/locomotive.fbx'||String(m.parentID)!==engine||m.locked||m.serverScripts||t.name.indexOf('bttf-headless-mxuq13blx1 / segment ')!==0)return stop('binding changed');
    seen=now;
    if(!last||Vec3.distance(last,e.position)>12){
        Entities.editEntity(body,{localPosition:m.localPosition});last=e.position;
        if(++count===1)print('NCM BODY refreshing current run');
    }
    if(count>=45)return stop('diagnostic complete');
    EntityViewer.queryOctree();
},750);
}());
