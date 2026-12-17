(function(){
    'use strict';
    var cfg={"refs":[{"id":"{7065dfee-2714-409c-ad41-9e0514f8ca56}","parent":"{c8e07303-058e-4d89-84b9-6a887744bf70}","url":"atp:/mallard-three-part-20261126/mallard-three-loco.fbx","old":"atp:/trainset-wheel-speed-20261127/wheel-sync-track-speed.js","animation":{"url":"atp:/mallard-three-part-20261126/mallard-three-loco.fbx","fps":0},"clip":"atp:/new-crompton-moor/mallard-rolling/loco-6435a8a89cf6ed0d.fbx","end":1379,"rate":9.452222262874004,"saved":{"firstFrame":0,"lastFrame":100000,"loop":true,"hold":false,"allowTranslation":true,"running":false,"currentFrame":0,"url":"atp:/mallard-three-part-20261126/mallard-three-loco.fbx","fps":0}},{"id":"{bb5dd812-e6d3-4380-b68b-8789cb03a9c2}","parent":"{d752fd2a-bcde-4a17-8523-f32837281fa0}","url":"atp:/mallard-three-part-20261126/mallard-three-bogie.fbx","old":"atp:/trainset-wheel-speed-20261127/wheel-sync-track-speed.js","animation":{"url":"atp:/mallard-three-part-20261126/mallard-three-bogie.fbx","fps":0},"clip":"atp:/mallard-three-part-20261126/mallard-three-bogie.fbx","end":59,"rate":10.469112839601072,"saved":{"firstFrame":0,"lastFrame":100000,"loop":true,"hold":false,"allowTranslation":true,"running":false,"currentFrame":0,"url":"atp:/mallard-three-part-20261126/mallard-three-bogie.fbx","fps":0}},{"id":"{986b556c-5a86-49c5-8a2f-98a0d8384735}","parent":"{4d697fa5-a85c-41e9-9912-54728e890929}","url":"atp:/new-crompton-moor/tender-user-fix-20261203/tender.fbx","old":"atp:/trainset-wheel-speed-20261127/wheel-sync-track-speed.js","animation":{"url":"atp:/mallard-three-part-20261126/mallard-three-tender.fbx","fps":0},"clip":"atp:/mallard-three-part-20261126/mallard-three-tender.fbx","end":59,"rate":8.451602458237796,"saved":{"firstFrame":0,"lastFrame":100000,"loop":true,"hold":false,"allowTranslation":true,"running":false,"currentFrame":0,"url":"atp:/mallard-three-part-20261126/mallard-three-tender.fbx","fps":0}}],"script":"atp:/new-crompton-moor/mallard-rolling/sync-f294ead20736b007.js","mode":"resume"}, refs=cfg.refs, began=Date.now(),active=false,scope=0,prior='',lastLog=0,phase='',lastRate=-1,sent=0,missing=0,done=false;
    function log(kind,data){print('WHEEL_RUN '+JSON.stringify({time:new Date().toISOString(),kind:kind,data:data}));}
    function end(reason){if(!done){done=true;log('exit',reason);/* only stop wheel updates, not tender refresh */}}
    function view(p){EntityViewer.setPosition(p||{x:203,y:8141,z:3});EntityViewer.setCenterRadius(p?550:3900);EntityViewer.queryOctree();scope=Date.now();}
    function read(id,keys){return id?Entities.getEntityProperties(id,keys):{};}
    function step(){
        var now=Date.now();
        var rows=refs.map(function(r){
            var f=read(r.parent,['position','trackID']);
            var m=read(r.id,['type','locked','modelURL','parentID','serverScripts','animation.url','animation.fps','animation.running','animation.lastFrame']);
            return {m:m,f:f};
        });
        var p=rows[0].f.position, track=String(rows[0].f.trackID);
        if(now-scope>(active?4000:2500))view(!active && Math.floor(now/6000)%2 ? {x:-1460,y:8130,z:-840}:p);
        var ready=rows.every(function(x,i){
            var r=refs[i],m=x.m;
            return m.type==='Model'&&!m.locked&&String(m.modelURL)===r.url&&String(m.parentID)===r.parent&&m.animation&&String(m.animation.url)===r.clip&&m.animation.lastFrame===r.end;
        });
        if(!ready){
            if(!active&&now-began>75000)return end('preflight timeout');
            if(active&&!missing){log('models unavailable',track);missing=now;}
            return;
        }
        if(cfg.mode==='restore'){
            if(!rows.every(function(x){return !x.m.serverScripts||String(x.m.serverScripts)===cfg.script;}))return end('foreign binding');
            refs.forEach(function(r){Entities.editEntity(r.id,{serverScripts:r.old,animation:r.saved});});
            log('restore sent',refs.map(function(r){return r.id;}));done=true;
            Script.setTimeout(function(){log('restored',refs.map(function(r){return read(r.id,['serverScripts','animation.url','animation.fps','animation.running','animation.lastFrame']);}));Script.stop();},5000);
            return;
        }
        if(active&&rows.some(function(x){return !!x.m.serverScripts;})){
            if(now-active<5000)return;
            return end('model script changed');
        }
        var t=read(rows[0].f.trackID,['type','name','trainSpeed','trainDwell','trainStation','trackSpeed','trainDistance']);
        if(!rows.every(function(x){return String(x.f.trackID)===track;})||!p||t.type!=='Track'||!/^mallard-headless-/.test(t.name)||typeof t.trainSpeed!=='number'||!isFinite(t.trainSpeed)||typeof t.trainDwell!=='number'){
            if(!active&&now-began>75000)return end('no coherent native track');
            if(active&&!missing){missing=now;log('awaiting track',track);}
            return;
        }
        missing=0;
        var v=t.trainDwell>0?0:Math.abs(t.trainSpeed);
        if(!active){
            if(!rows.every(function(x){return cfg.mode==='bind'?String(x.m.serverScripts)===cfg.script:!x.m.serverScripts;}))return end('unexpected binding');
            active=now;log('start',[cfg.mode,track,p,v]);
        }
        var rates=refs.map(function(r){return Math.round(v*r.rate*1000)/1000;});
        var observed=rows.map(function(x){return x.m.animation.fps;});
        var consistent=rows.every(function(x,i){return x.m.animation.running&&Math.abs(observed[i]-rates[i])<.001;});
        var state=(v===0?(t.trainDwell>0?'dwell':'halt'):v>=21.99?'cruise':String(Math.floor(v/3)))+' '+(consistent?'matched':'changing');
        if(prior!==track||state!==phase&&now-lastLog>=900||now-lastLog>120000){
            log('sample',{track:track,name:t.name,speed:t.trainSpeed,dwell:t.trainDwell,station:t.trainStation,expected:rates,read:observed,pos:p});
            phase=state;lastLog=now;
        }
        if(!sent||v!==lastRate||!consistent&&now-sent>=1000){
            refs.forEach(function(r,i){
                var patch={animation:{running:true,fps:rates[i]}};
                if(!sent&&cfg.mode==='bind')patch.serverScripts='';
                Entities.editEntity(r.id,patch);
            });
            sent=now;lastRate=v;
        }
        prior=track;
    }
    view();
    Script.setInterval(function(){if(!done)try{step();}catch(e){end(String(e));}},200);
}());

/* Query the saved tender bounds before following the frame. Re-publish only
   its existing local transform, never a world pose or track binding. */
(function(){
    'use strict';
    var id='{01477eb3-b404-4180-aabd-a4851b7b3447}', frame='{465a0f42-721f-497c-8d09-a227c07fe161}';
    var last=null, count=0;
    function focus(p){EntityViewer.setPosition(p);EntityViewer.setCenterRadius(150);EntityViewer.queryOctree();}
    function step(){
        var m=Entities.getEntityProperties(id,['type','locked','parentID','localPosition','modelURL']);
        var f=Entities.getEntityProperties(frame,['position','trackID','name']);
        if(!m.type||!f.position){
            if(++count%3===1)focus({x:2334,y:8053,z:1273});
            else if(f.position)focus(f.position);
            else focus({x:-1542,y:8160,z:-1339});
            if(count%15===1)print('TENDER_WAIT '+JSON.stringify([m.type,f.name]));
            return;
        }
        if(m.type!=='Model'||m.locked||String(m.parentID).toLowerCase()!==frame||
            m.modelURL!=='atp:/new-crompton-moor/bttf-train-20261204/tender.fbx'||
            !m.localPosition||Vec3.distance(m.localPosition,{x:0,y:.2820613,z:0})>.005)return;
        var track=Entities.getEntityProperties(f.trackID,['name']);
        if(!/^bttf-headless-/.test(track.name||''))return;
        if(last&&Vec3.distance(f.position,last)<12)return;
        Entities.editEntity(id,{localPosition:m.localPosition});
        last=f.position;
        if(count++%30===0)print('TENDER_REFRESH '+JSON.stringify(last));
    }
    Script.setInterval(step,1000);
    step();
}());
