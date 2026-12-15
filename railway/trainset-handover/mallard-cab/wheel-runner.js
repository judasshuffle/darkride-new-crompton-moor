(function(){
    'use strict';
    var cfg=/* CONFIG */, refs=cfg.refs, began=Date.now(),active=false,scope=0,prior='',lastLog=0,phase='',lastRate=-1,sent=0,missing=0,done=false;
    function log(kind,data){print('WHEEL_RUN '+JSON.stringify({time:new Date().toISOString(),kind:kind,data:data}));}
    function end(reason){if(!done){done=true;log('exit',reason);Script.stop();}}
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
        if(now-scope>(active?4000:2500))view(p);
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
