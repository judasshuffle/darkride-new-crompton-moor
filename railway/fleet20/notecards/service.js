function service(cfg){
    var markerName=cfg.card.marker;
    var token=cfg.card.name.toLowerCase()+"-headless-"+Date.now().toString(36)+"x"+(++serial);
    var stopText='NCM stop', tolerance=.03, handoffHold=900;
    var phase='preflight', deadline=Date.now()+2100000, current, pending, retirement;
    var phaseDetail='Waiting for complete scene', part=-1, targetPart=0, laps=0, joins=0;
    var claimed=false, finished=false, stable=0, before, owns={}, stationSince;

    function log(event,data){ print('NCM_RAIL '+JSON.stringify({event:event,time:new Date().toISOString(),
        token:token,phase:phase,part:part+1,lap:laps,current:current,pending:pending,data:data})); }
    function get(id,keys){return id?Entities.getEntityProperties(id,keys):{};}
    function same(a,b){return String(a||'').toLowerCase()===String(b||'').toLowerCase();}
    function marker(){return get(cfg.marker,['name','description','serverScripts','userData']);}
    function state(id){return get(id,['name','type','position','dimensions','rotation','registrationPoint','trackPoints','trackDwell',
        'trackClosed','trackSpeed','trackAcceleration','trainSpeed','trainStation','trainDwell','trainTime','trainReversed']);}
    function rows(){return cfg.baseline.map(function(ref){return get(ref.id,['id','name','position','rotation','velocity','trackID','trackOffset']);});}
    function finite(v){return v&&isFinite(v.x)&&isFinite(v.y)&&isFinite(v.z);}
    function stopped(t){return t.type==='Track'&&t.trackSpeed===0&&t.trainSpeed===0;}
    function mismatch(formation,track){
        return formation.reduce(function(problems,p,i){
            var ref=cfg.baseline[i], why=[];
            if(p.name!==ref.name)why.push(p.name?'name mismatch':'name missing');
            if(!same(p.trackID,track))why.push('trackID '+p.trackID);
            if(typeof p.trackOffset!=='number'||Math.abs(p.trackOffset-ref.offset)>tolerance)why.push('offset '+p.trackOffset);
            if(!finite(p.position)||!finite(p.rotation)||!isFinite(p.rotation.w))why.push('pose missing');
            if(why.length)problems.push({id:ref.id,name:ref.name,problems:why});
            return problems;
        },[]);
    }
    function spacing(rows){
        return rows.every(function(row,i){
            var offset=Math.abs(cfg.baseline[i].offset);
            if(offset>12)return true;
            return Math.abs(Vec3.distance(row.position,rows[0].position)-offset)<.35;
        });
    }
    function motionless(formation){return formation.every(function(p){return !p.velocity||Vec3.length(p.velocity)<.12;});}
    function poseError(formation,snapshot){
        return formation.map(function(p,i){
            if(!p.position||!p.rotation)return {id:cfg.baseline[i].id,missing:true};
            var meters=Vec3.distance(p.position,snapshot[i].position);
            var dot=Math.max(0,Math.min(1,Math.abs(Quat.dot(p.rotation,snapshot[i].rotation))));
            return {id:cfg.baseline[i].id,distanceM:meters,rotationDeg:2*Math.acos(dot)*180/Math.PI};
        });
    }
    function foreignFollowers(track){
        return Entities.findEntities(cfg.route.pos,9000).filter(function(id){
            if(cfg.baseline.some(function(p){return same(p.id,id);}))return false;
            return same(get(id,['trackID']).trackID,track);
        });
    }
    function editTrack(id,properties){
        if(!id)return;
        var track=state(id);
        if(track.type==='Track'&&(track.name===owns[id]||same(id,cfg.source)))Entities.editEntity(id,properties);
    }
    function setPhase(next,ms,detail){
        phase=next;deadline=Date.now()+ms;phaseDetail=detail||next;stable=0;
        log('phase',phaseDetail);
        if(claimed&&marker().description!==stopText)Entities.editEntity(cfg.marker,{description:token+' | '+detail});
    }
    function brake(){
        editTrack(current,{trackSpeed:0});editTrack(pending,{trackSpeed:0});
    }
    function hold(reason){
        if(phase==='holding')return;
        brake();
        if(phase==='transfer'&&current&&before){
            cfg.baseline.forEach(function(ref){Entities.editEntity(ref.id,{trackID:current,trackOffset:ref.offset});});
        }
        setPhase('holding',85000,'HOLD: '+reason);
    }
    function completeHold(verified){
        log(verified?'stopped-verified':'STOP NOT VERIFIED',phaseDetail);
        if(claimed){Entities.editEntity(cfg.marker,{description:phaseDetail+(verified?' | stopped':' | STOP NOT VERIFIED'),userData:originalMarkerData});}
        finished=true;focus(null);
    }
    function geometry(track,index){
        var p=track.trackPoints||[],q=cfg.route.r[index].points;
        return p.length===q.length&&p.every(function(x,i){return Vec3.distance(x,q[i])<tolerance;})&&
            finite(track.position)&&Vec3.distance(track.position,cfg.route.pos)<tolerance&&track.trackClosed===false;
    }
    function schedule(index){
        var route=cfg.route.r[index], dwell=route.normal.map(function(v){return v?cfg.card.dwell:0;});
        while(dwell.length<=route.stop)dwell.push(0);
        dwell[route.stop]=handoffHold;
        return dwell;
    }
    function exactDwell(track,index){
        var expected=schedule(index), actual=track.trackDwell||[];
        return expected.every(function(x,i){return x===(actual[i]||0);})&&actual.slice(expected.length).every(function(x){return !x;});
    }
    function makeNext(){
        targetPart=(part+1)%cfg.route.r.length;
        var spec={type:'Track',name:token+' / segment '+(targetPart+1)+' / '+(joins+1),
            position:cfg.route.pos,dimensions:cfg.route.dim,rotation:cfg.route.rot,registrationPoint:cfg.route.reg,
            trackPoints:cfg.route.r[targetPart].points,trackDwell:schedule(targetPart),trackClosed:false,
            trackSpeed:0,trackAcceleration:cfg.card.acceleration,trackProfile:'none',visible:false,collisionless:true,dynamic:false};
        pending=String(Entities.addEntity(spec,'domain'));
        if(!pending||/^\{?00000000-0000-0000-0000-000000000000\}?$/.test(pending))return hold('fresh Track creation failed');
        owns[pending]=spec.name;
        setPhase('fresh-track',20000,'Verify stopped destination segment '+(targetPart+1));
    }
    var attempts=0,nextAttempt=0,confirmed=false;
    function startMotion(){
        var checks=mismatch(rows(),current), foreign=foreignFollowers(current);
        if(checks.length||foreign.length){log('blocked-followers',{checks:checks,foreign:foreign});return hold('not an exclusive complete formation before throttle');}
        if(!stopped(state(current)))return hold('destination no longer stopped before throttle');
        if(marker().description===stopText)return hold('operator stop');
        attempts=1;nextAttempt=Date.now()+3000;confirmed=false;
        editTrack(current,{trackSpeed:cfg.targetSpeed});
        stationSince=null;
        setPhase('run',900000,'RUN segment '+(part+1)+' | completed laps '+laps);
    }
    var stillSnapshot=null,stillCount=0; var originalMarkerData='',  preflightReason;
    function tick(){
        try{
            
            var now=Date.now(), m=marker(), t=state(current), formation=rows();
            if(phase==='holding'){
                if((!current||stopped(t))&&(!pending||stopped(state(pending)))&&
                    (!current||!mismatch(formation,current).length&&motionless(formation)))return completeHold(true);
                if(now>deadline)return completeHold(false);
                return;
            }
            if(claimed&&(m.name!==markerName||m.description===stopText||m.serverScripts||m.userData!==token))return hold('operator stop or controller ownership changed');
            if(now>deadline){log('timeout-detail',{rows:formation,last:phaseDetail,track:t,preflight:preflightReason,
                formation:mismatch(formation,current||cfg.source)});return hold('timeout: '+phaseDetail);}

            if(phase==='preflight'){
                var sourceTrack=state(cfg.source);
                if(m.name!==markerName||(m.userData||"")!==(cfg.lease||cfg.released||"")||m.serverScripts||m.description===stopText||
                    !stopped(sourceTrack)||sourceTrack.trainReversed||!geometry(sourceTrack,cfg.index)||
                    mismatch(formation,cfg.source).length||!motionless(formation)||foreignFollowers(cfg.source).length){
                    stable=0;return;
                }
                if(!spacing(formation)){stable=0;return;}
                if(cfg.lease&&(sourceTrack.name!==cfg.expected||m.description.indexOf(cfg.lease+' | HOLD:')!==0||
                   Vec3.distance(formation[0].position,cfg.route.r[cfg.index].end)>2||!exactDwell(sourceTrack,cfg.index)))return;
                if(++stable<3)return;
                part=cfg.index;
                Entities.editEntity(cfg.marker,{userData:token,description:token+' | claiming'});
                setPhase('own',12000,'verify exclusive ownership');return;
            }
            if(phase==='own'){
                if(m.userData!==token)return;
                claimed=true;current=cfg.source;t=state(current);
                if(m.description===stopText||m.serverScripts||!stopped(t)||t.trainReversed||!geometry(t,part)||
                   mismatch(formation,current).length||!motionless(formation)||foreignFollowers(current).length)
                    return hold('source changed');
                if((cfg.lease||t.trainStation===cfg.route.r[part].stop)&&Vec3.distance(formation[0].position,cfg.route.r[part].end)<2){
                    before=formation;makeNext();return;
                }
                editTrack(current,{trackDwell:schedule(part),trackAcceleration:cfg.card.acceleration});
                setPhase('schedule',15000,'verify service schedule');return;
            }
            if(phase==='schedule'){
                if(!stopped(t)||t.trainReversed||!motionless(formation)||!geometry(t,part))return hold('source changed');
                if(!exactDwell(t,part)||Math.abs(t.trackAcceleration-cfg.card.acceleration)>.001)return;
                startMotion();return;
            }
            if(phase==='fresh-track'){
                var dest=state(pending);
                if(!stopped(dest)||dest.name!==owns[pending]||dest.trainTime!==0||!geometry(dest,targetPart)||!exactDwell(dest,targetPart)){
                    phaseDetail='fresh segment '+(targetPart+1)+' readback: '+JSON.stringify({name:dest.name,points:dest.trackPoints&&dest.trackPoints.length,time:dest.trainTime,speed:dest.trainSpeed});return;
                }
                if(!stopped(t)||mismatch(formation,current).length||(!motionless(formation)&&stillCount<6)||
                    poseError(formation,before).some(function(p){return p.missing||p.distanceM>.20;}))return hold('source pose changed before stopped transfer');
                cfg.baseline.forEach(function(ref){Entities.editEntity(ref.id,{trackID:pending,trackOffset:ref.offset});});
                setPhase('transfer',15000,'verify all destination bindings, offsets and poses');
                return;
            }
            if(phase==='transfer'){
                var missing=mismatch(formation,pending);
                var deltas=poseError(formation,before);
                if(missing.length||!spacing(formation)||!stopped(state(pending))||!motionless(formation)||
                    deltas.some(function(p){return p.missing||p.distanceM>1||p.rotationDeg>2;})){
                    phaseDetail='segment '+(targetPart+1)+' transfer mismatch: '+JSON.stringify({followers:missing,poses:deltas.filter(function(p){return p.missing||p.distanceM>1||p.rotationDeg>2;})});return;
                }
                if(++stable<2)return;focus(null);
                var left=current;current=pending;pending=null;before=null;
                if(part===cfg.route.r.length-1&&targetPart===0){laps++;log('lap-complete',{number:laps});}
                part=targetPart;joins++;  
                log('handoff-verified',{from:left,to:current,followers:cfg.baseline.length,maxPoseDeltaM:Math.max.apply(null,deltas.map(function(p){return p.distanceM;})),
                    maxRotationDeltaDeg:Math.max.apply(null,deltas.map(function(p){return p.rotationDeg;}))});
                if(owns[left]){
                    if(!stopped(t)||t.name!==owns[left]||foreignFollowers(left).length)return hold('old owned Track occupancy not clear');
                    retirement=left;Entities.deleteEntity(retirement);
                    setPhase('retire',12000,'verify owned empty Track retired');return;
                }
                startMotion();return;
            }
            if(phase==='retire'){
                if(state(retirement).type)return;
                delete owns[retirement];retirement=null;startMotion();return;
            }
            if(phase==='run'){
                var errors=mismatch(formation,current);
                if(errors.length||t.trainReversed===true){log('run-guard',{errors:errors,reversed:t.trainReversed});return hold('formation missing, off Track, or unexpectedly reversed');}
                if(t.trackSpeed!==cfg.targetSpeed){
                    if(confirmed||t.trackSpeed!==0||t.trainDwell>0)return hold('speed changed during service');
                    if(now<nextAttempt)return;
                    if(attempts>=3||!stopped(t)||!motionless(formation)||foreignFollowers(current).length||
                        !geometry(t,part)||!exactDwell(t,part))return hold('start not confirmed');
                    attempts++;nextAttempt=now+3000;
                    log('retry-start',attempts);editTrack(current,{trackSpeed:cfg.targetSpeed});return;
                }
                if(t.trainSpeed>0)confirmed=true;
                if(t.trainDwell>0&&t.trainSpeed===0&&cfg.route.r[part].normal[t.trainStation]===10){
                    if(stationSince===null){stationSince=now;log('station-stopped',{index:t.trainStation,dwell:t.trainDwell,followers:cfg.baseline.length,position:formation[0].position});}
                }else if(stationSince!==null){
                    log('station-departed',{wallSeconds:(now-stationSince)/1000});stationSince=null;
                }
                if(t.trainStation===cfg.route.r[part].stop&&t.trainDwell>0&&t.trainSpeed===0){
                    editTrack(current,{trackSpeed:0});
                    stillSnapshot=null;stillCount=0;
                    
                    
                    focus(cfg.route.r[part].end);setPhase('overlap',60000,'verify stopped source overlap segment '+(part+1));
                }
                return;
            }
            if(phase==='overlap'){
                // A wide query still contains the stale frames. Leave the endpoint
                // entirely for several query cycles, then request a fresh snapshot.
                if(cfg.returnAt){
                    if(now<cfg.returnAt)return;
                    focus(cfg.route.r[part].end);cfg.returnAt=0;cfg.retryAt=now+6000;return;
                }
                if(stopped(t)&&!t.trainReversed&&!mismatch(formation,current).length&&!spacing(formation)&&
                   now>=(cfg.retryAt||0)&&deadline-now>12000){
                    stillSnapshot=null;stillCount=0;cfg.returnAt=now+3000;
                    focus(cfg.route.pos);log('refresh-stopped-frames',part+1);return;
                }
                if(!stopped(t)||t.trainReversed||mismatch(formation,current).length||!spacing(formation)||
                   Vec3.distance(formation[0].position,cfg.route.r[part].end)>2){
                    stillSnapshot=null;stillCount=0;return;
                }
                // Verify actual poses across three seconds, not a cached velocity alone.
                if(!stillSnapshot||poseError(formation,stillSnapshot).some(function(d){
                    return d.missing||d.distanceM>.03||d.rotationDeg>.25;
                })){stillSnapshot=formation;stillCount=0;return;}
                if(++stillCount<6)return;
                log('settled',{velocityClear:motionless(formation),station:t.trainStation});
                before=formation;makeNext();
            }
        }catch(error){hold(String(error));}
    }
    return {step:function(){if(!finished)tick();},stop:function(){if(!finished&&claimed)brake();},
        running:function(){return !finished&&claimed&&phase==='run'?current:null;}};
}


