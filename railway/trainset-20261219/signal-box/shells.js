// Re-submit the existing local transform so the server reindexes moving children.
// Scope is the formation, not a world-wide model or name search.
function refreshShells(frames,track,last,supplement){
    frames.forEach(function(f){
        var carrier=read(f.id,['trackID','position']);
        if(!carrier.position||String(carrier.trackID)!==String(track))return;
        var prior=last[f.id];
        if(prior&&prior.track===String(track)&&Vec3.distance(prior.pos,carrier.position)<=12)return;
        var hints=shellHints[f.id]||[],seen={},count=0;
        function visit(id,parent,nested){
            var key=String(id);
            if(seen[key])return;
            var m=read(id,['type','parentID','frame','locked','serverScripts','localPosition','modelURL','visible']);
            if(String(m.parentID)!==String(parent))return;
            seen[key]=true;
            if(!nested&&m.type==='Box'&&m.frame){
                (Entities.getChildrenIDs(id)||[]).forEach(function(child){visit(child,id,true);});
                hints.forEach(function(pair){if(pair[1]===key)visit(pair[0],id,true);});
                return;
            }
            if(m.type!=='Model'||!m.localPosition||!m.modelURL||m.visible===false||m.locked||m.serverScripts)return;
            // The original live controller already refreshes these.
            if(supplement&&(m.modelURL==='atp:/new-crompton-moor/bttf-train-20261204/tender.fbx'||
                /\/mark3-(front|rear)-bogie\.fbx$/.test(m.modelURL)))return;
            Entities.editEntity(id,{localPosition:m.localPosition});count++;
        }
        (Entities.getChildrenIDs(f.id)||[]).forEach(function(id){visit(id,f.id,false);});
        hints.forEach(function(pair){visit(pair[1]||pair[0],f.id,false);});
        last[f.id]={pos:carrier.position,track:String(track),count:count};
    });
}
