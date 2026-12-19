var anchors=[
 ['{16658665-13e8-44e1-9c80-04720bc040c2}','NCM v3 keeper BTTF / BTTF Train / locomotive frame'],
 ['{395acf85-c078-40a4-9b29-f89b72225ddd}','NCM Station / Chapeltown / boarding sign0'],
 ['{86bd645b-458e-4eb0-a953-44cf02b10b89}','NCM Station / Manchester Town Hall / boarding sign0']
];
var admitted=false,boot=Date.now(),channel='NCM.lower.points.1',orders={},lastOrder={},cleaned=false;
function request(ch,msg,sender){
    if(ch!==channel||!admitted||typeof msg!=='string'||msg.length>200)return;
    try{
        var q=JSON.parse(msg),u=fleet[q.engine];
        if(!u||!u.cfg||['auto','left','right'].indexOf(q.turn)<0)return;
        var avatar=AvatarList.getAvatar(sender);
        if(!avatar||String(avatar.sessionUUID)!==String(sender)||!avatar.position)return;
        var aboard=u.cfg.baseline.some(function(ref){
            var f=read(ref.id,['position','rotation','trackID']);
            if(!f.position||!f.rotation||String(f.trackID)!==String(u.control.running()))return false;
            var v=Vec3.multiplyQbyV(Quat.inverse(f.rotation),Vec3.subtract(avatar.position,f.position));
            return Math.abs(v.x)<1.6&&Math.abs(v.y)<3&&Math.abs(v.z)<(ref.name.indexOf('carrier')>=0||ref.name==='NCM Mallard rail driver'?11.2:4);
        });
        if(!aboard||Date.now()-(lastOrder[q.engine]||0)<800)return;
        lastOrder[q.engine]=Date.now();orders[u.cfg.card.name]=q.turn;
        Messages.sendMessage(channel,JSON.stringify({accepted:q.turn,forUser:String(sender),engine:q.engine}));
        print('NCM queued '+u.cfg.card.name+' '+q.turn);
    }catch(e){print('NCM order rejected '+String(e));}
}
if(typeof Messages!=='undefined'){Messages.subscribe(channel);Messages.messageReceived.connect(request);}
function installHUD(){
    if(typeof Assets==='undefined'||typeof Assets.putAsset!=='function'){print('NCM HUD asset API unavailable');return;}
    var path='/new-crompton-moor/lower-hud/'+hudHash+'.js';
    try{Assets.putAsset({path:path,data:hudSource},function(err){
        if(err){print('NCM HUD upload '+err);return;}
        Assets.getMapping(path,function(err,hash){
            if(err||String(hash)!==hudHash){print('NCM HUD mapping not verified');return;}
            var ok=anchors.every(function(pair){
                var e=read(pair[0],['name','script','locked']);
                return e.name===pair[1]&&!e.locked&&(!e.script||e.script==='atp:'+path);
            });
            if(!ok){print('NCM HUD anchor not available; existing HUD retained');return;}
            var cab=read(cabID,['name','script']);
            if(cab.name==='NCM Mallard rail driver'&&cab.script===oldHUD){
                anchors.forEach(function(pair){Entities.editEntity(pair[0],{script:'atp:'+path});});
                Entities.editEntity(cabID,{script:'atp:'+path});print('NCM HUD attached '+hash);
            }
        });
    });}catch(e){print('NCM HUD asset error '+e);}
}
function maintain(now){
    if(!admitted){
        var age=now-boot;
        var targets=[seeds[0].home,seeds[1].markerLookup,route.r[2].end,route.r[0].end,null,seeds[1].home,{x:0,y:2,z:0}];
        focus(targets[Math.floor(age/4000)%targets.length]);
        if(age<12000)return;
        var failures=[];
        seeds.forEach(function(j){
            var m=read(j.marker,['name','userData','description','serverScripts']),r=route.r[j.index];
            var t=read(j.source,['name','trackSpeed','trainSpeed','trainStation','trainReversed']);
            var label=j.card.name+' ';
            if(m.name!==j.card.marker||(m.userData||'')!==j.lease||(m.description||'')!==j.hold||m.serverScripts)failures.push(label+'marker/ownership '+(m.name||'unseen'));
            if(t.name!==j.expected||t.trackSpeed!==0||t.trainSpeed!==0||t.trainReversed!==false)failures.push(label+'source '+[t.name,t.trackSpeed,t.trainSpeed,t.trainReversed]);
            var lead=read(j.baseline[0].id,['position']).position;
            var dist=lead?Vec3.distance(lead,r.end):Infinity;
            var bad=j.baseline.filter(function(f){
                var p=read(f.id,['name','trackID','trackOffset']);
                return !(p.name===f.name&&String(p.trackID)===j.source&&Math.abs(p.trackOffset-f.offset)<.03);
            });
            if(bad.length)failures.push(label+'frame '+bad[0].name);
            if((t.trainStation===r.stop||t.trainStation===r.points.length-1)&&dist<2)return;
            if(!j.nextCheck||now>=j.nextCheck){
                j.nextCheck=now+4000;
                try{
                    var req=new XMLHttpRequest();
                    req.open('GET','http://127.0.0.1:18721/'+j.card.name.toLowerCase()+'?t='+now,true);
                    req.timeout=3500;
                    req.onreadystatechange=function(){
                        if(req.readyState!==4||req.status!==200)return;
                        try{j.parkProof=JSON.parse(req.responseText);}catch(ignore){}
                    };
                    req.send();
                }catch(ignore){}
            }
            var d=j.parkProof;
            if(!(d&&d.track===j.source&&d.name===j.expected&&d.speed===0&&d.reversed===false&&d.saved<=now&&now-d.saved<90000&&
                Array.isArray(d.rows)&&d.rows.length===j.baseline.length&&j.baseline.every(function(f,i){
                    return d.rows.some(function(p){return p.id===f.id&&p.trackID===j.source&&p.name===f.name&&Math.abs(p.trackOffset-f.offset)<.03&&
                        (i!==0||(p.position&&Vec3.distance(p.position,r.end)<2));});
                })))failures.push(label+'station '+t.trainStation+' distance '+dist);
        });
        if(failures.length){
            if(!maintain.report||now>=maintain.report){print('NCM startup: '+failures.join('; '));maintain.report=now+8000;}
            if(age>90000){print('NCM refused: '+failures.join('; '));Script.stop();}
            return;
        }
        focus(null);
        admitted=true;
        // Freeze rolling clips immediately, even for the formation waiting for its block.
        seeds.forEach(function(j){
            var parked={cfg:j,models:{},last:{},nextModels:0};
            visuals(parked,j.source,now);
        });
        installHUD();
        print('NCM lower formations verified');
    }
    if(!cleaned&&now-boot>20000){
        cleaned=true;
        var occupied={};
        Entities.findEntities(route.pos,3900).forEach(function(id){
            var f=read(id,['trackID','parentID']);occupied[String(f.trackID)]=true;occupied[String(f.parentID)]=true;
        });
        retired.forEach(function(pair){
            var t=read(pair[0],['type','name','locked','script','serverScripts','trackSpeed','trainSpeed']);
            if(t.type==='Track'&&t.name===pair[1]&&!t.locked&&!t.script&&!t.serverScripts&&
               t.trackSpeed===0&&t.trainSpeed===0&&!occupied[pair[0]]&&Entities.getChildrenIDs(pair[0]).length===0){
                Entities.deleteEntity(pair[0]);print('NCM retired '+pair[0]);
            }
        });
    }
}
