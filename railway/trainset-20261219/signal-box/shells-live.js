// Only for the pre-refresh December 19 controller. Never claims or drives a train.
var born=Date.now(),last={},reported='',seen=born;
function read(id,keys){return Entities.getEntityProperties(id,keys)||{};}
EntityViewer.setPosition({x:203,y:8141,z:3});EntityViewer.setCenterRadius(3900);
var timer=Script.setInterval(function(){
    EntityViewer.queryOctree();
    var counts=[],now=Date.now(),active=false;
    services.forEach(function(s){
        var id=read(s.frames[0].id,['trackID']).trackID;
        if(!id||String(read(id,['name']).name).indexOf(s.token+' / segment ')!==0)return;
        active=true;seen=now;
        refreshShells(s.frames,id,last,true);
        counts.push(s.token.split('-')[0]+':'+s.frames.reduce(function(n,f){return n+(last[f.id]?last[f.id].count:0);},0));
    });
    if(active&&reported!==counts.join(',')){reported=counts.join(',');print('NCM SHELLS '+reported);}
    if(now-seen>90000){Script.clearInterval(timer);Script.stop();}
},750);
