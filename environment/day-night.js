/* Shared server entity script. Ordinary zone properties; no procedural shader.
 * World-specific IDs and epoch live in the zone's ncmDayNight userData.
 * Node exports the pure state function for verification.
 */
(function () {
    'use strict';
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function smooth(a, b, x) { var t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t); }
    function mix(a,b,t) { return a+(b-a)*t; }
    function colour(a,b,t,scale) { return {red:Math.max(1,Math.round(mix(a[0],b[0],t)*scale)),green:Math.max(1,Math.round(mix(a[1],b[1],t)*scale)),blue:Math.max(1,Math.round(mix(a[2],b[2],t)*scale))}; }
    function direction(a) { var n=Math.sqrt(a.x*a.x+a.y*a.y+a.z*a.z);return {x:a.x/n,y:a.y/n,z:a.z/n}; }
    function state(config, now) {
        var seconds=clamp(Number(config.cycleSeconds)||1800,60,86400);
        var hour=(((now-Number(config.epochMS))/(seconds*1000)*24+Number(config.startHour||10))%24+24)%24;
        if(typeof config.previewHour==='number' && isFinite(config.previewHour))hour=((config.previewHour%24)+24)%24;
        var sun=Math.sin((hour-6)*Math.PI/12), day=smooth(-0.14,0.20,sun), warm=1-smooth(0.02,0.55,sun);
        var lamps=1-smooth(-0.16,0.12,sun), skyNight=hour<5.8||hour>=18.2, skyScale, skyColour;
        if(skyNight) {
            skyScale=hour<5.8 ? 1-0.99*smooth(4,5.8,hour) : mix(0.01,1,smooth(18.2,20,hour));
            skyColour=colour([90,112,155],[90,112,155],0,skyScale);
        } else {
            skyScale=hour<7 ? mix(0.004,1,smooth(5.8,7,hour)) : 1-0.996*smooth(17,18.2,hour);
            skyColour=colour([255,255,255],[255,155,111],warm,skyScale);
        }
        var altitude=Math.max(0,sun)*0.51, azimuth=(hour-12)*Math.PI/12;
        var sunDirection={x:-Math.sin(azimuth)*Math.cos(altitude),y:-Math.sin(altitude),z:-Math.cos(azimuth)*Math.cos(altitude)};
        var moon={x:0.34,y:-0.76,z:0.55};
        var lightDirection=direction({x:mix(moon.x,sunDirection.x,day),y:mix(moon.y,sunDirection.y,day),z:mix(moon.z,sunDirection.z,day)});
        var sunlight=2.4*smooth(-0.02,0.50,sun), intensity=mix(0.075,sunlight,day);
        var warmColour=[255,Math.round(mix(240,155,warm)),Math.round(mix(213,104,warm))];
        var lightColour=colour([134,164,222],warmColour,day,1);
        var props={
            keyLight:{color:lightColour,intensity:intensity,direction:lightDirection,castShadows:true,shadowBias:0.35,shadowMaxDistance:350},
            ambientLight:{ambientIntensity:mix(0.085,0.65,day),ambientURL:config.daySkyURL},
            skybox:{url:skyNight?config.nightSkyURL:config.daySkyURL,color:skyColour},
            haze:{hazeRange:mix(22000,16000,day),hazeColor:colour([17,24,43],[194,216,232],day,1),hazeGlareColor:colour([125,155,215],[255,241,218],day,1),hazeEnableGlare:sun>0.08,hazeGlareAngle:8,hazeBackgroundBlend:0.97,hazeAltitudeEffect:false,hazeAttenuateKeyLight:false},
            bloom:{bloomIntensity:mix(0.12,0.04,day),bloomThreshold:0.95,bloomSize:0.25},
            toneMapping:{exposure:mix(0.35,0.2,day)}
        };
        return {hour:hour,daylight:day,lamps:lamps,skyNight:skyNight,zone:props,lightIntensity:Math.round((Number(config.nightLightIntensity)||2.2)*lamps*50)/50};
    }
    if(typeof module!=='undefined' && module.exports){module.exports={state:state};return;}
    return function () {
        var zoneID, timer=null, lastLight=null, checkedAt=0, checkedLights=[], warned=false;
        function tick() {
            try {
                var p=Entities.getEntityProperties(zoneID,['type','userData']), data=JSON.parse(p.userData||'{}'), c=data.ncmDayNight;
                if(p.type!=='Zone'||!c||c.version!==1||c.enabled!==true||!isFinite(Number(c.epochMS))||!c.daySkyURL||!c.nightSkyURL)return;
                var now=Date.now(), s=state(c,now);
                Entities.editEntity(zoneID,s.zone);
                if(now-checkedAt>30000 || !checkedAt) {
                    checkedAt=now;checkedLights=[];lastLight=null;
                    (c.lights||[]).forEach(function(l){var q=Entities.getEntityProperties(l.id,['type','name']);if(q.type==='Light'&&q.name===l.expectedName)checkedLights.push(l.id);});
                    (c.lightRegistryRoots||[]).forEach(function(root){
                        var r=Entities.getEntityProperties(root,['description']), registry=JSON.parse(r.description||'{}');
                        if(registry.ncmDayNightRegistry!==1)return;
                        (registry.lightIDs||[]).forEach(function(id){
                            var q=Entities.getEntityProperties(id,['type','name','parentID','userData']);
                            if(q.type!=='Light'||!q.name)return;
                            var tagged=(q.name.indexOf('TRIAL Bedford 1900')===0&&String(q.userData).indexOf('bedford-stone-trial-20261129-v1')>=0)||(q.name.indexOf('NCM Autumn Cycle')===0&&String(q.userData).indexOf('ncmDayNightLamp')>=0);
                            if(!tagged)return;
                            var parent=String(q.parentID),depth=0;
                            while(parent!==root&&depth++<4){var a=Entities.getEntityProperties(parent,['parentID']);if(!a.parentID)break;parent=String(a.parentID);}
                            if(parent===root&&checkedLights.indexOf(id)<0)checkedLights.push(id);
                        });
                    });
                }
                if(lastLight!==s.lightIntensity){
                    checkedLights.forEach(function(id){Entities.editEntity(id,{visible:s.lightIntensity>0.01,intensity:s.lightIntensity,color:{red:255,green:194,blue:117}});});
                    lastLight=s.lightIntensity;
                }
            } catch(e) { if(!warned){print('[NCM day/night] '+e);warned=true;} }
        }
        this.preload=function(id){zoneID=id;tick();timer=Script.setInterval(tick,2000);print('[NCM day/night] shared cycle active');};
        this.unload=function(){if(timer!==null)Script.clearInterval(timer);};
    };
}());
