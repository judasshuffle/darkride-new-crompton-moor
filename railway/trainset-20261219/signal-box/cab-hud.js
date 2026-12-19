(function(){
'use strict';
var floor,timer,button,rect,action,lastDistance,nearUntil=0;
var engine='{16658665-13e8-44e1-9c80-04720bc040c2}';
var stops=[{x:2258.324,y:8080.867,z:-796.826},{x:859.46,y:8061.79,z:1059.94}];
function read(id){return Entities.getEntityProperties(id,['position','rotation','parentID','trackID','trainSpeed','trainDwell','frame']);}
function state(){
    var f=read(floor),e=read(engine),p=MyAvatar.position;
    if(!f.frame||String(f.parentID)!==engine||!f.position||!f.rotation||!e.trackID)return {};
    var v=Vec3.multiplyQbyV(Quat.inverse(f.rotation),Vec3.subtract(p,f.position));
    var inside=Math.abs(v.x)<1.35&&Math.abs(v.z)<.94&&v.y>0&&v.y<2.3;
    var t=read(e.trackID),stop=stops.filter(function(s){return Vec3.distance(s,inside?f.position:p)<(inside?40:18);})[0];
    var d=stop?Vec3.distance(stop,f.position):Infinity;
    if(d<180&&d<lastDistance-.1)nearUntil=Date.now()+1800;
    lastDistance=d;
    var ready=d<40&&t.trainSpeed===0&&t.trainDwell>1;
    return {inside:inside,stop:stop,f:f,ready:ready,show:inside||ready||(d<180&&Date.now()<nearUntil)};
}
function clear(){if(button){Overlays.deleteOverlay(button);button=null;}action=null;}
function draw(){
    var s=state();if(!s.show){clear();return;}
    action=s.ready?(s.inside?'exit':'board'):null;
    rect={x:Math.max(0,Overlays.width()-320),y:Math.max(0,Overlays.height()-205),width:300,height:42,
        text:s.inside?(s.ready?'Leave BTTF cab  [X]':'BTTF cab • riding'):s.ready?'Board BTTF engine cab':'BTTF approaching',
        font:{size:15},leftMargin:12,topMargin:10,color:{red:255,green:255,blue:255},backgroundAlpha:.96,
        backgroundColor:{red:24,green:action?99:50,blue:85}};
    if(button)Overlays.editOverlay(button,rect);else button=Overlays.addOverlay('text',rect);
}
function move(a){
    var s=state();if(!s.ready||!a)return;
    if(a==='exit'&&s.inside)MyAvatar.position=Vec3.sum(s.stop,{x:0,y:1,z:0});
    if(a==='board'&&!s.inside&&MyAvatar.collisionsEnabled!==false&&(!MyAvatar.parentID||String(MyAvatar.parentID)==='{00000000-0000-0000-0000-000000000000}'))
        MyAvatar.position=Vec3.sum(s.f.position,Vec3.multiplyQbyV(s.f.rotation,{x:-.55,y:1.08,z:0}));
    clear();
}
function click(e){if(button&&e.isLeftButton&&e.x>=rect.x&&e.x<rect.x+300&&e.y>=rect.y&&e.y<rect.y+42)move(action);}
function key(e){if(String(e.text).toUpperCase()==='X')move('exit');}
this.preload=function(id){floor=id;Controller.mousePressEvent.connect(click);Controller.keyPressEvent.connect(key);timer=Script.setInterval(draw,250);};
this.unload=function(){Script.clearInterval(timer);Controller.mousePressEvent.disconnect(click);Controller.keyPressEvent.disconnect(key);clear();};
});
