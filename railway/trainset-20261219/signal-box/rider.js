(function(){
'use strict';
var engines=['{c8e07303-058e-4d89-84b9-6a887744bf70}','{16658665-13e8-44e1-9c80-04720bc040c2}'];
var floors=['{3c7bd01b-ea1b-4e5e-a50d-3f2a731028f0}','{1e1aefa3-2183-4226-9584-8069ed4ce77f}','{d1f23e78-e6b0-48c1-9737-8bb9ee7b7150}','{2ad964e1-d98e-456b-a78f-3d738f4274b3}'];
var stops=[{x:2258.324,y:8080.867,z:-796.826},{x:859.46,y:8061.79,z:1059.94}];
var anchor,stations=['{395acf85-c078-40a4-9b29-f89b72225ddd}','{86bd645b-458e-4eb0-a953-44cf02b10b89}'];
var channel='NCM.lower.points.1',timer,boxes=[],notice='',until=0;
function get(id){return Entities.getEntityProperties(id,['position','rotation','trackID','frame','dimensions','trainSpeed','trainDwell','trainStation','name','script']);}
function riding(){
    if(String(MyAvatar.parentID)===engines[1])return 1;
    return floors.some(function(id){
        var f=get(id);if(!f.frame||!f.position||!f.rotation||!f.dimensions)return false;
        var v=Vec3.multiplyQbyV(Quat.inverse(f.rotation),Vec3.subtract(MyAvatar.position,f.position));
        return Math.abs(v.x)<1.8&&Math.abs(v.z)<f.dimensions.z/2+.5&&v.y>-.2&&v.y<3;
    })?0:-1;
}
function platform(){return stops.filter(function(p){return Vec3.distance(MyAvatar.position,p)<12;})[0];}
function status(i){
    var f=get(engines[i]),t=f.trackID?get(f.trackID):{};
    return {name:i?'BTTF':'Mallard',speed:t.trainSpeed,stop:f.position&&stops.filter(function(p,k){
        return Vec3.distance(p,f.position)<40&&t.trainStation===(k?51:46)&&t.trainSpeed===0&&t.trainDwell>1;
    })[0]};
}
function clear(){while(boxes.length)Overlays.deleteOverlay(boxes.pop().id);}
function draw(){
    var i=riding(),p=platform(),s;
    var station=stations.indexOf(anchor);
    if(station>=0?(i>=0||p!==stops[station]):(i<0||i!==(anchor===engines[1]?1:0))){clear();return;}
    if(i<0&&!p){clear();return;}
    if(i<0){i=[0,1].filter(function(j){return status(j).stop===p;})[0];}
    if(i!==undefined)s=status(i);
    var x=Math.max(0,Overlays.width()-365),y=Math.max(0,Overlays.height()-140);
    function box(n,dx,dy,w,text,action){
        var props={x:x+dx,y:y+dy,width:w,height:36,text:text,font:{size:13},leftMargin:8,topMargin:7,
            backgroundColor:action?{red:30,green:94,blue:124}:{red:23,green:37,blue:52},backgroundAlpha:.95,color:{red:255,green:255,blue:255}};
        if(!boxes[n])boxes[n]={id:Overlays.addOverlay('text',props)};else Overlays.editOverlay(boxes[n].id,props);
        boxes[n].rect=props;boxes[n].action=action;boxes[n].train=i;
    }
    var on=station<0;
    box(0,0,0,348,!s?'Waiting for a train':!on?'Board '+s.name:s.name+'  '+Math.round((s.speed||0)/.44704)+' mph   '+(s.stop?'Leave train':'Automatic'),s&&s.stop?(on?'leave':'board'):null);
    if(on){
        box(1,0,38,118,'Next left','left');box(2,120,38,118,'Next right','right');box(3,240,38,108,'Auto','auto');
        box(4,0,76,348,Date.now()<until?notice:'Left: Springside   Right: Cox Green',null);
    }else while(boxes.length>1)Overlays.deleteOverlay(boxes.pop().id);
}
function exitB(){
    if(anchor===engines[1]&&String(MyAvatar.parentID)===engines[1]){
        var pos=status(1).stop;
        MyAvatar.parentID='{00000000-0000-0000-0000-000000000000}';
        if(pos)MyAvatar.position=Vec3.sum(pos,{x:0,y:1,z:0});
        MyAvatar.collisionsEnabled=true;
    }

}
function click(e){
    if(!e.isLeftButton)return;
    var b=boxes.filter(function(o){var r=o.rect;return o.action&&e.x>=r.x&&e.x<r.x+r.width&&e.y>=r.y&&e.y<r.y+r.height;})[0];
    if(!b)return;
    var i=b.train,s=status(i);
    if(b.action==='board'){
        if(riding()>=0||!s.stop||s.stop!==platform())return;
        var f=get(i?engines[1]:floors[0]);if(!f.position||Vec3.distance(f.position,s.stop)>60)return;
        if(i){
            if(String(MyAvatar.parentID)!=='{00000000-0000-0000-0000-000000000000}'||MyAvatar.collisionsEnabled===false||get(engines[1]).script!==get(anchor).script)return;
            MyAvatar.collisionsEnabled=false;MyAvatar.parentID=engines[1];MyAvatar.parentJointIndex=65535;MyAvatar.localPosition={x:-.62,y:1.05,z:-3};
        }else if(f.frame)MyAvatar.position=Vec3.sum(f.position,Vec3.multiplyQbyV(f.rotation,{x:0,y:1,z:0}));
    }else if(riding()===i){
        if(b.action==='leave'){if(s.stop){if(i)exitB();else MyAvatar.position=Vec3.sum(s.stop,{x:0,y:1,z:0});}return;}
        Messages.sendMessage(channel,JSON.stringify({engine:engines[i],turn:b.action}));
        notice='Request sent';until=Date.now()+2500;
    }
}
function reply(ch,msg){if(ch!==channel)return;try{var r=JSON.parse(msg);if(r.forUser===String(MyAvatar.sessionUUID)&&r.accepted){notice='Queued: '+r.accepted+' at next route selection';until=Date.now()+6000;}}catch(ignore){}}
function key(e){if(String(e.text).toUpperCase()==='X'&&status(1).stop)exitB();}
this.preload=function(id){anchor=String(id).toLowerCase();Messages.subscribe(channel);Messages.messageReceived.connect(reply);Controller.mousePressEvent.connect(click);Controller.keyPressEvent.connect(key);timer=Script.setInterval(draw,350);};
this.unload=function(){Script.clearInterval(timer);Messages.messageReceived.disconnect(reply);Messages.unsubscribe(channel);Controller.mousePressEvent.disconnect(click);Controller.keyPressEvent.disconnect(key);exitB();clear();};
});
