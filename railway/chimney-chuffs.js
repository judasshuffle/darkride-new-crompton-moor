/* Server entity script for a small, removable locomotive chimney emitter.
 * Configuration is private entity userData; never moves the train.
 */
(function () {
    'use strict';
    function cadence(speed) {
        speed=Math.abs(Number(speed)||0);
        return {idle:speed<0.15,hz:Math.min(5.5,Math.max(0.65,speed*0.55)),duty:0.32};
    }
    if(typeof module!=='undefined'&&module.exports){module.exports={cadence:cadence};return;}
    return function () {
        var id,timer=null,phase=0,lastMS=0,lastRate=-1,checkedMS=0,valid=false,speed=0;
        function emit(rate) { if(rate!==lastRate){Entities.editEntity(id,{isEmitting:rate>0,emitRate:rate});lastRate=rate;} }
        function tick() {
            var now=Date.now(),dt=Math.min(0.15,Math.max(0,(now-lastMS)/1000));lastMS=now;
            try {
                if(now-checkedMS>=250||!checkedMS){
                    checkedMS=now;
                    var p=Entities.getEntityProperties(id,['type','parentID','userData']);
                    var c=JSON.parse(p.userData||'{}').ncmChimney;
                    valid=!!(p.type==='ParticleEffect'&&c&&c.version===1&&c.enabled===true&&c.locomotiveID===String(p.parentID));
                    if(valid){
                        var loco=Entities.getEntityProperties(c.locomotiveID,['name','type']);
                        var track=Entities.getEntityProperties(c.trackID,['type','trainSpeed']);
                        valid=loco.type==='Model'&&loco.name===c.expectedLocomotiveName&&track.type==='Track'&&isFinite(Number(track.trainSpeed));
                        if(valid)speed=Math.abs(Number(track.trainSpeed));
                    }
                }
                if(!valid){emit(0);return;}
                var rhythm=cadence(speed);
                phase=(phase+dt*rhythm.hz)%1;
                emit(rhythm.idle?3:(phase<rhythm.duty?85:0));
            }catch(e){valid=false;emit(0);}
        }
        this.preload=function(entityID){id=entityID;lastMS=Date.now();tick();timer=Script.setInterval(tick,25);};
        this.unload=function(){if(timer!==null)Script.clearInterval(timer);};
    };
}());
