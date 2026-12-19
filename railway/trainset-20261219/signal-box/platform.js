(function(){
'use strict';
var routes=ROUTE_DATA,stops=[{x:2258.324,y:8080.867,z:-796.826},{x:859.46,y:8061.79,z:1059.94}];
var engines=['{c8e07303-058e-4d89-84b9-6a887744bf70}','{16658665-13e8-44e1-9c80-04720bc040c2}'];
var labels=['Mallard','BTTF'],floor0='{3c7bd01b-ea1b-4e5e-a50d-3f2a731028f0}';
var board,k,timer,overlay,rect,faces=[],last='',offer,tracks=[],scan=0;
function get(id){return Entities.getEntityProperties(id,['name','position','rotation','frame','trackID','parentID','trackSpeed','trainSpeed','trainDistance','trainDwell','trainStation']);}
function refresh(){
    if(Date.now()<scan)return;
    scan=Date.now()+5000;tracks=[];
    if(typeof Entities.findEntitiesByType!=='function')return;
    Entities.findEntitiesByType('Track',stops[k],100).forEach(function(id){
        var t=get(id);if(/^(mallard|bttf)-headless-.* \/ segment [123] \/ /.test(t.name||'')&&t.trackSpeed>0)tracks.push(id);
    });
}
function along(r,p){
    var best=Infinity,at;
    for(var i=1;i<r.length;i++){
        var a=r[i-1],b=r[i],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=p.x-a[0],v=p.y-a[1],w=p.z-a[2];
        var f=Math.max(0,Math.min(1,(u*x+v*y+w*z)/(x*x+y*y+z*z||1)));
        var d=(u-f*x)*(u-f*x)+(v-f*y)*(v-f*y)+(w-f*z)*(w-f*z);
        if(d<best){best=d;at=a[3]+f*(b[3]-a[3]);}
    }
    return best<900?at:null;
}
function service(i){
    var e=get(engines[i]),t=e.trackID?get(e.trackID):{},prefix=labels[i].toLowerCase()+'-headless-';
    if(!t.name){
        var matches=tracks.map(get).filter(function(x){return (x.name||'').indexOf(prefix)===0&&x.trackSpeed>0;});
        if(matches.length!==1)return null;t=matches[0];
    }
    var m=/\/ segment ([123]) \//.exec(t.name||'');if(!m||t.name.indexOf(prefix)!==0)return null;
    var seg=Number(m[1])-1,target=k+1,idx=k?51:46;
    var here=seg===target&&e.position&&Vec3.distance(e.position,stops[k])<40;
    var ready=here&&t.trainSpeed===0&&t.trainDwell>1&&t.trainStation===idx;
    if(!ready&&!(t.trackSpeed>0))return null;
    var at=e.position?along(routes[seg],e.position):null;
    if(at===null&&typeof t.trainDistance==='number'&&t.trainDistance>0)at=t.trainDistance+routes[seg][0][3];
    var remaining=routes[target][idx][3],known=at!==null;
    if(!known&&seg===target&&typeof t.trainStation!=='number')return null;
    var passed=seg===target&&(known?at>remaining+5:t.trainStation>idx);
    if(seg!==target||passed){
        for(var j=seg;;){var r=routes[j];remaining+=r[r.length-1][3];j=(j+1)%3;if(j===target)break;}
    }
    remaining-=known?at:0;
    if(!ready&&here&&t.trainSpeed===0)return null;
    return {i:i,ready:!!ready,d:ready?0:Math.max(1,remaining),known:known};
}
function next(){
    refresh();var a=[service(0),service(1)].filter(Boolean).sort(function(a,b){return a.d-b.d;});
    if(!a.length||(!a[0].ready&&a.length<2&&(!a[0].known||a[0].d>200)))return null;
    return a[0];
}
function aboard(){
    var cab=get(board).name.split(' | ')[1];
    return [cab,floor0].some(function(id){
        var f=get(id);if(!f.frame||!f.position||!f.rotation)return false;
        var v=Vec3.multiplyQbyV(Quat.inverse(f.rotation),Vec3.subtract(MyAvatar.position,f.position));
        return Math.abs(v.x)<1.45&&Math.abs(v.z)<(id===cab ? .9:11.2)&&v.y>0&&v.y<2.8;
    });
}
function draw(){
    if(Vec3.distance(MyAvatar.position,stops[k])>38){hide();return;}
    var s=next(),text=s?labels[s.i]+'  '+(s.ready?'BOARD NOW':s.known&&s.d<200?'Approaching':s.known?'~'+Math.ceil(s.d/840)+' min':'Next service'):'Awaiting live train data';
    var line='NEXT  |  '+text;
    if(last!==line){faces.forEach(function(id){Entities.editEntity(id,{text:line});});last=line;}
    if(Vec3.distance(MyAvatar.position,stops[k])>18||aboard()){hide();return;}
    offer=s&&s.ready?s.i:null;
    rect={x:Math.max(0,Overlays.width()-365),y:Math.max(0,Overlays.height()-260),width:350,height:44,text:line,font:{size:14},leftMargin:10,topMargin:11,backgroundAlpha:.96,backgroundColor:{red:15,green:offer===null?42:106,blue:67},color:{red:255,green:222,blue:117}};
    if(overlay)Overlays.editOverlay(overlay,rect);else overlay=Overlays.addOverlay('text',rect);
}
function hide(){offer=null;if(overlay){Overlays.deleteOverlay(overlay);overlay=null;}}
function boardNow(){
    if(offer===null||!overlay||Vec3.distance(MyAvatar.position,stops[k])>18||MyAvatar.collisionsEnabled===false)return;
    if(MyAvatar.parentID&&String(MyAvatar.parentID)!=='{00000000-0000-0000-0000-000000000000}')return;
    var s=service(offer);if(!s||!s.ready)return;
    var id=offer?get(board).name.split(' | ')[1]:floor0;
    var f=get(id);if(!f.frame||!f.position||!f.rotation||Vec3.distance(f.position,stops[k])>60)return;
    if(offer&&String(f.parentID)!==engines[1])return;
    MyAvatar.position=Vec3.sum(f.position,Vec3.multiplyQbyV(f.rotation,{x:offer?-.55:0,y:1.08,z:0}));hide();
}
function click(e){if(e.isLeftButton&&overlay&&e.x>=rect.x&&e.x<rect.x+350&&e.y>=rect.y&&e.y<rect.y+44)boardNow();}
this.clickDownOnEntity=function(id,e){if(e.isLeftButton)boardNow();};
this.preload=function(id){
    board=id;k=get(id).name.indexOf('Manchester')>=0?1:0;
    [-1,1].forEach(function(side){faces.push(Entities.addEntity({type:'Text',parentID:id,localPosition:{x:0,y:-.22,z:side*.09},localRotation:{x:0,y:side===1?0:1,z:0,w:side===1?1:0},dimensions:{x:4.6,y:.58,z:.01},lineHeight:.24,textColor:{red:255,green:213,blue:95},backgroundColor:{red:12,green:33,blue:51},collisionless:true,ignorePickIntersection:true,text:'Checking trains'},'local'));});
    Controller.mousePressEvent.connect(click);timer=Script.setInterval(draw,750);draw();
};
this.unload=function(){Script.clearInterval(timer);Controller.mousePressEvent.disconnect(click);hide();faces.forEach(function(id){Entities.deleteEntity(id);});};
});


