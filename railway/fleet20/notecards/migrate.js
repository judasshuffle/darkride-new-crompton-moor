// One-time migration data. The existing visual writers remain active until cutover.
var seed=/* SEED */, markerSeen=false, wrote=false;
function migrate(){
    var engine=seed.baseline[0].id;
    if(fleet[engine])return true;
    var m=read(seed.marker,['name','description','userData','serverScripts']);
    if(!markerSeen){focus(seed.home);markerSeen=true;return false;}
    if(m.name!==seed.card.marker||m.serverScripts||m.userData!==seed.lease||
       (m.description||'').indexOf(seed.lease+' | HOLD:')!==0)return false;
    focus(route.r[seed.index].end);
    var t=read(seed.source,['name','trackSpeed','trainSpeed','trainReversed']);
    if(t.name!==seed.expected||t.trackSpeed!==0||t.trainSpeed!==0||t.trainReversed!==false)return false;
    if(!seed.baseline.every(function(r){
        var f=read(r.id,['name','trackID','trackOffset']);
        return f.name===r.name&&String(f.trackID)===seed.source&&Math.abs(f.trackOffset-r.offset)<.03;
    }))return false;
    var raw=read(engine,['userData']).userData;
    if(raw===undefined)return false;
    var data;
    try{data=JSON.parse(raw||'{}');}catch(e){return false;}
    if(!data||typeof data!=='object'||Array.isArray(data))return false;
    if(!data.ncmTrain){
        if(!wrote){data.ncmTrain=compact(seed.card);
            var payload=JSON.stringify(data);
            wrote=true;
            if(encodeURIComponent(payload).replace(/%[0-9A-F]{2}/gi,'x').length>1330){
                print('NCM existing metadata leaves insufficient room');return false;
            }
            print('NCM writing compact card '+payload.length);
            Entities.editEntity(engine,{userData:payload});}
        return false;
    }
    var card=expand(data.ncmTrain);
    if(!valid(card)||JSON.stringify(card)!==JSON.stringify(seed.card))return false;
    seed.card=card;seed.route=route;seed.targetSpeed=seed.card.speed;
    fleet[engine]={cfg:seed,externalVisuals:true,control:service(seed)};
    print('NCM BTTF card verified; starting shared service');
    return true;
}
