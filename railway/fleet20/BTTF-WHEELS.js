(function(){
    'use strict';
    var cfg={"refs":[{"id":"{a546293f-a40d-4607-9558-3e9d85c85fa5}","parent":"{16658665-13e8-44e1-9c80-04720bc040c2}","url":"atp:/new-crompton-moor/bttf-train-20261204/locomotive.fbx","clip":"atp:/new-crompton-moor/bttf-train-20261204/locomotive.fbx","end":60,"rate":14.482950628357615},{"id":"{e09a0a53-edc8-446d-a97c-6f2d8ab9eef2}","parent":"{16658665-13e8-44e1-9c80-04720bc040c2}","url":"atp:/new-crompton-moor/bttf-train-20261204/accordion.fbx","clip":"atp:/new-crompton-moor/bttf-train-20261204/accordion.fbx","end":60,"rate":0},{"id":"{ec2e5a18-bc89-4b94-9ae9-874aa4b95245}","parent":"{16658665-13e8-44e1-9c80-04720bc040c2}","url":"atp:/new-crompton-moor/bttf-train-20261204/mechanisms.fbx","clip":"atp:/new-crompton-moor/bttf-train-20261204/mechanisms.fbx","end":60,"rate":0},{"id":"{45606923-eb70-42a7-a881-04b9f84a8fd1}","parent":"{06ce85f2-136e-47e7-8450-e80765e9534d}","url":"atp:/new-crompton-moor/bttf-train-20261204/front-truck.fbx","clip":"atp:/new-crompton-moor/bttf-train-20261204/front-truck.fbx","end":60,"rate":25.2657211454296},{"id":"{b2597a53-55c1-4131-8f9c-675f811dfd4a}","parent":"{2c3d80ce-f74e-43b6-a76b-e39895104364}","url":"atp:/new-crompton-moor/bttf-train-20261204/tender-truck-rear.fbx","clip":"atp:/new-crompton-moor/bttf-train-20261204/tender-truck-rear.fbx","end":60,"rate":25.2657211454296},{"id":"{8e7c1a20-08b1-464d-8ff1-e438e7ddc867}","parent":"{264c08a1-7e76-43a3-8844-e5fc67d0d77a}","url":"atp:/new-crompton-moor/bttf-train-20261204/tender-truck-front.fbx","clip":"atp:/new-crompton-moor/bttf-train-20261204/tender-truck-front.fbx","end":60,"rate":25.2657211454296},{"id":"{a52d5192-3324-4b99-a073-604a0aa7ef28}","parent":"{465a0f42-721f-497c-8d09-a227c07fe161}","url":"atp:/new-crompton-moor/bttf-train-20261204/tender-mechanisms.fbx","clip":"atp:/new-crompton-moor/bttf-train-20261204/tender-mechanisms.fbx","end":60,"rate":0}]}, refs=cfg.refs, lastView=0, lastStatus='', sent={};
    function read(id,keys){return id?Entities.getEntityProperties(id,keys)||{}:{};}
    function step(){
        var now=Date.now(), lead=read(refs[0].parent,['position','trackID']);
        if(now-lastView>=2000){
            // A moving frame can stream long before its children. Visit the saved
            // child bounds as well as the live engine until all clips are readable.
            var missing=refs.some(function(r){return read(r.id,['type']).type!=='Model';});
            var seed=missing && Math.floor(now/6000)%2===0;
            EntityViewer.setPosition(seed?{x:2330,y:8053,z:1281}:(lead.position||{x:203,y:8141,z:3}));
            EntityViewer.setCenterRadius(seed?100:(lead.position?550:3900));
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
