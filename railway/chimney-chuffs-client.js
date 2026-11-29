/* Per-viewer rendering for a persistent, shared chimney anchor.
 * Only the temporary LOCAL particle emitter is edited each frame.
 */
(function () {
    'use strict';
    var fields=['localPosition','localRotation','maxParticles','lifespan','emitSpeed','speedSpread','emitOrientation','emitDimensions','emitRadiusStart','polarStart','polarFinish','azimuthStart','azimuthFinish','emitAcceleration','accelerationSpread','particleRadius','radiusStart','radiusFinish','radiusSpread','alpha','alphaStart','alphaFinish','alphaSpread','color','colorStart','colorFinish','colorSpread','emitterShouldTrail','rotateWithEntity','particleSpin','spinSpread','textures'];
    function cadence(speed){speed=Math.abs(Number(speed)||0);return {idle:speed<0.15,hz:Math.min(5.5,Math.max(0.65,speed*0.55)),duty:0.32};}
    if(typeof module!=='undefined'&&module.exports){module.exports={cadence:cadence};return;}
    return function () {
        var anchor,particle=null,phase=0,check=1,lastRate=-1,speed=0,valid=false,config,reported=false;
        function destroy(){if(particle){Entities.deleteEntity(particle);particle=null;}}
        function update(dt){
            check+=dt;
            if(check>=0.25){
                check=0;
                try{
                    var p=Entities.getEntityProperties(anchor,['type','parentID','userData']);
                    config=JSON.parse(p.userData||'{}').ncmChimney;
                    valid=!!(p.type==='ParticleEffect'&&config&&config.version===1&&config.enabled===true&&String(p.parentID)===config.locomotiveID);
                    if(valid){
                        var loco=Entities.getEntityProperties(config.locomotiveID,['name','type']);
                        var track=Entities.getEntityProperties(config.trackID,['type','trainSpeed']);
                        valid=loco.type==='Model'&&loco.name===config.expectedLocomotiveName&&track.type==='Track'&&isFinite(Number(track.trainSpeed));
                        if(valid)speed=Math.abs(Number(track.trainSpeed));
                    }
                    if(!reported){print('[NCM chimney] inputs '+JSON.stringify({valid:valid,speed:speed,loco:loco,track:track}));reported=true;}
                }catch(e){valid=false;if(!reported){print('[NCM chimney] '+e);reported=true;}}
            }
            if(!valid){destroy();return;}
            if(!particle){
                var source=Entities.getEntityProperties(anchor,fields),props={type:'ParticleEffect',name:'NCM local Mallard chimney puffs',parentID:config.locomotiveID,visible:true,collisionless:true,isEmitting:false,emitRate:0};
                fields.forEach(function(k){if(source[k]!==undefined)props[k]=source[k];});
                particle=Entities.addEntity(props,'local');lastRate=-1;print('[NCM chimney] local plume '+String(particle));
            }
            var rhythm=cadence(speed);phase=(phase+Math.min(0.15,Math.max(0,dt))*rhythm.hz)%1;
            var rate=rhythm.idle?3:(phase<rhythm.duty?85:0);
            if(rate!==lastRate){Entities.editEntity(particle,{isEmitting:rate>0,emitRate:rate});lastRate=rate;}
        }
        this.preload=function(id){anchor=id;print('[NCM chimney] anchor loaded '+String(id));Script.update.connect(update);update(0);};
        this.unload=function(){Script.update.disconnect(update);destroy();};
    };
}());
