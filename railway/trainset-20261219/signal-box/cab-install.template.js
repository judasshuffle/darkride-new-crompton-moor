(function(){
'use strict';
var engine='{16658665-13e8-44e1-9c80-04720bc040c2}',tender='{465a0f42-721f-497c-8d09-a227c07fe161}';
var prefix='NCM BTTF cab v1 / ',source=HUD_SOURCE,hash=HUD_HASH,path='/new-crompton-moor/cab/'+hash+'.js';
var started=Date.now(),ready=false,created=[],finished=false;
function read(id){return Entities.getEntityProperties(id,['name','parentID','trackID','frame','script','collisionless','dimensions','localPosition']);}
function end(msg){if(finished)return;finished=true;print('NCM CAB '+msg);Script.clearInterval(timer);Script.stop();}
function box(parent,name,x,y,z,w,h,l,isFloor){
    var p={type:'Box',name:prefix+name,parentID:parent,localPosition:{x:x,y:y,z:z},localRotation:{x:0,y:0,z:0,w:1},
        dimensions:{x:w,y:h,z:l},visible:false,collisionless:false,dynamic:false};
    if(isFloor){p.frame=true;p.userData=JSON.stringify({frameVolume:{min:[-1.29,-.1,-.84],max:[1.29,2.18,.84]}});}
    var id=Entities.addEntity(p,'domain');
    if(!id||String(id)==='{00000000-0000-0000-0000-000000000000}')throw Error(name);
    created.push({id:id,p:p});return id;
}
function rollback(reason){created.reverse().forEach(function(o){Entities.deleteEntity(o.id);});end('rollback '+reason);}
var assets=[{path:path,data:source,hash:hash}],index=0,attempt=0,retryAt=started+12000;
var floor,attached=false,when;
EntityViewer.setPosition({x:203,y:8141,z:3});EntityViewer.setCenterRadius(3900);
var timer=Script.setInterval(function(){
    EntityViewer.queryOctree();
    if(Date.now()-started>90000){if(created.length)rollback('verification timeout');else end('timeout');return;}
    if(!ready)upload(Date.now());
    if(!ready)return;
    if(!created.length){
        var e=read(engine),t=read(tender);
        if(e.name!=='NCM v3 keeper BTTF / BTTF Train / locomotive frame'||t.name!=='NCM v3 keeper BTTF / BTTF Train / tender frame'||!e.trackID||String(e.trackID)!==String(t.trackID))return;
        if(Entities.getChildrenIDs(engine).concat(Entities.getChildrenIDs(tender)).some(function(id){return (read(id).name||'').indexOf(prefix)===0;})){end('already present');return;}
        try{
            floor=box(engine,'floor',0,-.67,4.30,2.58,.20,1.68,true);
            box(floor,'left',-1.33,1.14,0,.08,2.08,1.68);
            box(floor,'right',1.33,1.14,0,.08,2.08,1.68);
            box(floor,'front',0,1.14,-.88,2.58,2.08,.08);
            box(floor,'back',0,1.14,.88,2.58,2.08,.08);
            box(floor,'ceiling',0,2.22,0,2.58,.08,1.68);
            box(engine,'boiler',0,-.35,-1.02,2.38,2.94,8.78);
            box(engine,'under cab',0,-1.29,4.3,2.55,1.02,1.7);
            box(tender,'tender body',0,.28,0,2.95,3.38,7.24);
            when=Date.now();
        }catch(err){rollback(String(err));}return;
    }
    if(Date.now()-when<3000)return;
    if(!created.every(function(o){var p=read(o.id);return p.name===o.p.name&&String(p.parentID)===String(o.p.parentID)&&p.collisionless===false&&(!o.p.frame||p.frame);}))return;
    if(!attached){Entities.editEntity(floor,{script:'atp:'+path});attached=true;return;}
    if(read(floor).script==='atp:'+path)end('verified nine collision boxes and cab HUD '+floor);
},500);
function upload(now){
    if(now<retryAt||ready||finished)return;
    retryAt=now+12000;
    var token=++attempt,item=assets[index];
    function current(){return token===attempt&&!ready&&!finished;}
    function fail(err){
        if(!current())return;
        print('NCM CAB asset '+index+' retry: '+err);
        attempt++;retryAt=Date.now()+4000;
    }
    try{
        Assets.putAsset({path:item.path,data:item.data},function(err){
            if(!current())return;
            if(err){fail(err);return;}
            try{Assets.getMapping(item.path,function(error,value){
                if(!current())return;
                if(error||String(value)!==item.hash){fail(error||'mapping mismatch');return;}
                attempt++;index++;ready=index===assets.length;retryAt=0;
                print('NCM CAB assets verified '+index+'/'+assets.length);
                if(!ready)upload(Date.now());
            });}catch(ex){fail(ex);}
        });
    }catch(ex){fail(ex);}
}
}());
