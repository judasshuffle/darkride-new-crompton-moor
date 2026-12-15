(function(){
    'use strict';
    var cfg=/* CONFIG */, refs=cfg.refs, lastView=0, lastStatus='', sent={};
    function read(id,keys){return id?Entities.getEntityProperties(id,keys)||{}:{};}
    function step(){
        var now=Date.now(), lead=read(refs[0].parent,['position','trackID']);
        if(now-lastView>=2000){
            EntityViewer.setPosition(lead.position||{x:203,y:8141,z:3});
            EntityViewer.setCenterRadius(lead.position?550:3900);
            EntityViewer.queryOctree();
            lastView=now;
        }
        var track=String(lead.trackID), t=read(lead.trackID,['type','name','trainSpeed','trainDwell']);
        if(!lead.position||t.type!=='Track'||!(track==='{3aeb2d72-c861-4a09-9d1d-55716ac299da}'||
            /^bttf-headless-[a-z0-9]+ \/ segment [123] \/ [0-9]+$/.test(t.name))||
            typeof t.trainSpeed!=='number'||!isFinite(t.trainSpeed)||typeof t.trainDwell!=='number'||!isFinite(t.trainDwell))return;
        var speed=t.trainDwell>0?0:Math.abs(t.trainSpeed);
        var status=refs.map(function(r){
            var f=read(r.parent,['trackID']);
            if(String(f.trackID)!==track)return 'frame';
            var m=read(r.id,['type','locked','modelURL','parentID','serverScripts','animation.url','animation.lastFrame','animation.running','animation.fps']);
            if(!m.type)return 'missing';
            if(m.type!=='Model'||m.locked||m.serverScripts||String(m.parentID)!==r.parent||String(m.modelURL)!==r.url)return 'binding';
            var a=m.animation;
            if(!a||String(a.url)!==r.clip||a.lastFrame!==r.end)return 'clip';
            var fps=r.rate?Math.round(speed*r.rate*1000)/1000:24;
            if(a.running&&Math.abs(a.fps-fps)<.01)return 'ok';
            var prev=sent[r.id];
            if(!prev||prev.fps!==fps||now-prev.time>=1000){
                Entities.editEntity(r.id,{animation:{running:true,fps:fps}});
                sent[r.id]={fps:fps,time:now};
            }
            return 'updating';
        }).join(',');
        if(status!==lastStatus){print('BTTF_WHEELS_V2 '+track+' '+status);lastStatus=status;}
    }
    Script.setInterval(step,200);
}());
