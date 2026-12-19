(function () {
    'use strict';
    var lead = '{c8e07303-058e-4d89-84b9-6a887744bf70}';
    var floors = ['{3c7bd01b-ea1b-4e5e-a50d-3f2a731028f0}', '{1e1aefa3-2183-4226-9584-8069ed4ce77f}', '{d1f23e78-e6b0-48c1-9737-8bb9ee7b7150}', '{2ad964e1-d98e-456b-a78f-3d738f4274b3}'];
    var stops = [
        {name:'Lower Chapeltown', index:46, stop:{x:2254.4,y:8082.1,z:-795.2}, platform:{x:2258.324,y:8080.867,z:-796.826}, pattern:/^NCM Network v1 \/ Chapeltown platform-/},
        {name:'Manchester Town Hall', index:51, stop:{x:840.58,y:8061,z:1047.97}, platform:{x:859.46,y:8061.79,z:1059.94}, pattern:/Town Hall.*\/ platform \d+$/i}
    ];
    var timer, panel, action, cab;
    function read(id,fields){return Entities.getEntityProperties(id,fields);}
    function stationNear(p,r,key){return stops.filter(function(s){return Vec3.distance(p,s[key])<r;})[0];}
    function aboard(){
        return floors.some(function(id){
            if(String(MyAvatar.parentID).toLowerCase()===id)return true;
            var f=read(id,['frame','position','rotation','dimensions']);
            if(!f.frame||!f.position||!f.rotation||!f.dimensions)return false;
            var v=Vec3.multiplyQbyV(Quat.inverse(f.rotation),Vec3.subtract(MyAvatar.position,f.position));
            return Math.abs(v.x)<f.dimensions.x/2&&Math.abs(v.z)<f.dimensions.z/2&&v.y>=0&&v.y<2.7;
        });
    }
    function state(){
        var riding=aboard(), nearby=stationNear(MyAvatar.position,8,'platform');
        if(!riding&&!nearby)return null;
        var loco=read(lead,['position','trackID']), binding=read(cab,['trackID']);
        var track=loco.trackID&&binding.trackID===loco.trackID?read(loco.trackID,['type','trainSpeed','trainStation','trainDwell']):{};
        var stop=loco.position&&stationNear(loco.position,3,'stop');
        var ready=track.type==='Track'&&stop&&track.trainStation===stop.index&&track.trainSpeed===0&&track.trainDwell>1.5;
        return {riding:riding,stop:stop,speed:track.trainSpeed,ready:ready&&(riding||stop===nearby)};
    }
    function clear(){if(panel)Overlays.deleteOverlay(panel);panel=null;action=null;}
    function draw(){
        var s=state(); if(!s){clear();return;}
        var x=Math.max(0,Overlays.width()-310),y=Math.max(0,Overlays.height()-104);
        action={x:x,y:y};
        var props={x:x,y:y,width:292,height:70,leftMargin:12,topMargin:7,lineHeight:23,font:{size:15},backgroundAlpha:.95,
            backgroundColor:{red:25,green:45,blue:65},color:{red:255,green:255,blue:255},
            text:'Mallard  |  Auto  |  '+(typeof s.speed==='number'?(s.speed/.44704).toFixed(1)+' mph':'Speed unavailable')+'\n'+
                (s.ready?(s.riding?'Leave train: ':'Board: ')+s.stop.name:(s.riding?'Leave at the next station':'Waiting for Mallard'))};
        if(panel)Overlays.editOverlay(panel,props);else panel=Overlays.addOverlay('text',props);
    }
    function click(e){
        if(!action||!e.isLeftButton||e.x<action.x||e.x>action.x+292||e.y<action.y||e.y>action.y+70)return;
        var s=state();if(!s||!s.ready)return;
        if(!s.riding){
            var f=read(floors[0],['position','rotation','frame']);
            if(f.frame&&f.position&&f.rotation&&Vec3.distance(f.position,s.stop.stop)<45)
                MyAvatar.position=Vec3.sum(f.position,Vec3.multiplyQbyV(f.rotation,{x:0,y:1,z:0}));
            return;
        }
        var tiles=Entities.findEntities(s.stop.platform,12).map(function(id){return read(id,['name','position','rotation','dimensions']);})
            .filter(function(p){return s.stop.pattern.test(p.name||'')&&p.position&&p.rotation&&p.dimensions;})
            .sort(function(a,b){return Vec3.distance(a.position,s.stop.platform)-Vec3.distance(b.position,s.stop.platform);});
        if(tiles.length){
            var tile=tiles[0];
            MyAvatar.position=Vec3.sum(tile.position,Vec3.multiplyQbyV(tile.rotation,{x:0,y:tile.dimensions.y/2+1,z:0}));
        }
    }
    this.preload=function(id){cab=id;Controller.mousePressEvent.connect(click);timer=Script.setInterval(draw,350);};
    this.unload=function(){Controller.mousePressEvent.disconnect(click);Script.clearInterval(timer);clear();};
});
