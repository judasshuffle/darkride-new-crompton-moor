if(read(floor).script!=='atp:'+path)return;
if(!timerState.built){
    timerState.built=true;
    var ids=timerState.ids=[];
    function add(o){o.collisionless=true;o.dynamic=false;var id=Entities.addEntity(o,'domain');ids.push([id,o]);return id;}
    function station(name,pos,yaw,height){
        var q={x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)};
        var root=add({name:'NCM departures '+name+' | '+floor,type:'Box',position:pos,rotation:q,dimensions:{x:4.8,y:1.32,z:.14},color:{red:12,green:33,blue:51},script:'atp:'+infoPath});
        [-1,1].forEach(function(side){
            add({type:'Text',name:'NCM departures '+name+' heading '+side,parentID:root,localPosition:{x:0,y:.31,z:side*.08},localRotation:{x:0,y:side===1?0:1,z:0,w:side===1?1:0},dimensions:{x:4.6,y:.51,z:.01},lineHeight:.29,text:name.toUpperCase(),backgroundColor:{red:12,green:33,blue:51},textColor:{red:240,green:245,blue:255},ignorePickIntersection:true});
            add({type:'Box',name:'NCM departures '+name+' post '+side,parentID:root,localPosition:{x:side*1.8,y:-.65-height/2,z:0},dimensions:{x:.09,y:height,z:.09},color:{red:38,green:53,blue:66}});
        });
    }
    station('Chapeltown',{x:2259.85,y:8083.55,z:-796.83},-1.60,1.95);
    station('Manchester Town Hall',{x:861.98,y:8063.95,z:1059.94},-.71,2.95);
    return;
}
if(timerState.ids.every(function(pair){var p=read(pair[0]);return p.name===pair[1].name&&(!pair[1].script||p.script===pair[1].script);})){
    end('verified cab and both platform boards '+floor);
}
