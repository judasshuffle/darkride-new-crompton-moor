// One-use movement cutover. Existing visual writers remain authoritative.
var jobs=/* JOBS */,stage=0;
function migrate(){
    var j=jobs[stage];
    if(!j)return false;
    var id=j.baseline[0].id,c=profiles[j.name],m=read(j.marker,['name','userData','description','serverScripts','locked']);
    if(fleet[id]){
        if(fleet[id].control.running()&&read(j.source,['trainSpeed']).trainSpeed>0){
            print('NCM transferred '+j.name);stage++;
        }
        return false;
    }
    if(m.name!==c.marker||m.locked||m.serverScripts)return false;
    var engine=read(id,['trackID','userData','locked']),source=String(engine.trackID||'');
    if(!source||engine.locked)return false;
    var t=read(source,['type','name','trainStation','trainDwell','trainSpeed','trackSpeed','trainReversed','trackPoints','locked']);
    var fields=(t.name||'').split(' / '),index=Number((fields[1]||'').slice(8))-1,r=route.r[index];
    if(!r||fields[0]!==j.owner||fields[1]!=='segment '+(index+1)||!/^\d+$/.test(fields[2])||
       Number(fields[2])<j.minJoin||t.type!=='Track'||t.locked||t.trainReversed!==false||
       !t.trackPoints||r.points.length!==t.trackPoints.length||!r.points.every(function(p,k){return Vec3.distance(p,t.trackPoints[k])<.03;}))return false;
    if(!j.baseline.every(function(b){
        var f=read(b.id,['name','trackID','trackOffset','locked']);
        return !f.locked&&f.name===b.name&&String(f.trackID)===source&&Math.abs(f.trackOffset-b.offset)<.03;
    }))return false;
    var data;
    try{data=JSON.parse(engine.userData||'{}');}catch(e){return false;}
    if(!data||typeof data!=='object'||Array.isArray(data))return false;
    if(data.ncmTrain&&JSON.stringify(data.ncmTrain)!==JSON.stringify(compact(c)))return false;
    if(!j.source){
        if(m.userData!==j.owner||(m.description||'').indexOf(j.owner+' | RUN segment '+(index+1)+' |')!==0)return false;
        if(!data.ncmTrain){
            if(j.name!=='Mallard'||j.wrote)return false;
            data.ncmTrain=compact(c);var payload=JSON.stringify(data);
            if(encodeURIComponent(payload).replace(/%[0-9A-F]{2}/gi,'x').length>1330)return false;
            j.wrote=true;Entities.editEntity(id,{userData:payload});return false;
        }
        if(t.trackSpeed!==c.speed||t.trainSpeed!==0||!(t.trainDwell>4)||r.normal[t.trainStation]!==10)return false;
        j.source=source;j.station=t.trainStation;
        print('NCM requesting station release '+j.name);
        Entities.editEntity(j.marker,{description:'NCM stop'});return false;
    }
    if(!data.ncmTrain||j.source!==source||t.trainSpeed!==0||t.trackSpeed!==0||
       m.description!=='HOLD: operator stop or controller ownership changed | stopped'||
       (m.userData||'')!==j.released)return false;
    var cfg={baseline:j.baseline,marker:j.marker,source:source,index:index,route:route,card:c,targetSpeed:c.speed,released:j.released};
    fleet[id]={cfg:cfg,control:service(cfg),externalVisuals:true};
    return false;
}
