(function(){
'use strict';
var engine='{16658665-13e8-44e1-9c80-04720bc040c2}',tender='{465a0f42-721f-497c-8d09-a227c07fe161}';
var prefix='NCM BTTF cab v1 / ',source="(function(){\n'use strict';\nvar floor,timer,button,rect,action,lastDistance,nearUntil=0;\nvar engine='{16658665-13e8-44e1-9c80-04720bc040c2}';\nvar stops=[{x:2258.324,y:8080.867,z:-796.826},{x:859.46,y:8061.79,z:1059.94}];\nfunction read(id){return Entities.getEntityProperties(id,['position','rotation','parentID','trackID','trainSpeed','trainDwell','frame']);}\nfunction state(){\n    var f=read(floor),e=read(engine),p=MyAvatar.position;\n    if(!f.frame||String(f.parentID)!==engine||!f.position||!f.rotation||!e.trackID)return {};\n    var v=Vec3.multiplyQbyV(Quat.inverse(f.rotation),Vec3.subtract(p,f.position));\n    var inside=Math.abs(v.x)<1.35&&Math.abs(v.z)<.94&&v.y>0&&v.y<2.3;\n    var t=read(e.trackID),stop=stops.filter(function(s){return Vec3.distance(s,inside?f.position:p)<(inside?40:18);})[0];\n    var d=stop?Vec3.distance(stop,f.position):Infinity;\n    if(d<180&&d<lastDistance-.1)nearUntil=Date.now()+1800;\n    lastDistance=d;\n    var ready=d<40&&t.trainSpeed===0&&t.trainDwell>1;\n    return {inside:inside,stop:stop,f:f,ready:ready,show:inside||ready||(d<180&&Date.now()<nearUntil)};\n}\nfunction clear(){if(button){Overlays.deleteOverlay(button);button=null;}action=null;}\nfunction draw(){\n    var s=state();if(!s.show){clear();return;}\n    action=s.ready?(s.inside?'exit':'board'):null;\n    rect={x:Math.max(0,Overlays.width()-320),y:Math.max(0,Overlays.height()-205),width:300,height:42,\n        text:s.inside?(s.ready?'Leave BTTF cab  [X]':'BTTF cab • riding'):s.ready?'Board BTTF engine cab':'BTTF approaching',\n        font:{size:15},leftMargin:12,topMargin:10,color:{red:255,green:255,blue:255},backgroundAlpha:.96,\n        backgroundColor:{red:24,green:action?99:50,blue:85}};\n    if(button)Overlays.editOverlay(button,rect);else button=Overlays.addOverlay('text',rect);\n}\nfunction move(a){\n    var s=state();if(!s.ready||!a)return;\n    if(a==='exit'&&s.inside)MyAvatar.position=Vec3.sum(s.stop,{x:0,y:1,z:0});\n    if(a==='board'&&!s.inside&&MyAvatar.collisionsEnabled!==false&&(!MyAvatar.parentID||String(MyAvatar.parentID)==='{00000000-0000-0000-0000-000000000000}'))\n        MyAvatar.position=Vec3.sum(s.f.position,Vec3.multiplyQbyV(s.f.rotation,{x:-.55,y:1.08,z:0}));\n    clear();\n}\nfunction click(e){if(button&&e.isLeftButton&&e.x>=rect.x&&e.x<rect.x+300&&e.y>=rect.y&&e.y<rect.y+42)move(action);}\nfunction key(e){if(String(e.text).toUpperCase()==='X')move('exit');}\nthis.preload=function(id){floor=id;Controller.mousePressEvent.connect(click);Controller.keyPressEvent.connect(key);timer=Script.setInterval(draw,250);};\nthis.unload=function(){Script.clearInterval(timer);Controller.mousePressEvent.disconnect(click);Controller.keyPressEvent.disconnect(key);clear();};\n});\n",hash="a4d884912fa58aaa86976eb64bfa69b357f10490ca883ccf2f6aa09abc3dfb80",path='/new-crompton-moor/cab/'+hash+'.js';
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
