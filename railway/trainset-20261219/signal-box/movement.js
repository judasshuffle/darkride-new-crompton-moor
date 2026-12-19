    var nose=cfg.baseline.reduce(function(best,f,i){return f.offset>cfg.baseline[best].offset?i:best;},0);
    function expectedOffset(ref,id){
        var leg=id===pending?targetPart:part;
        return ref.offset-(leg===3?cfg.baseline[nose].offset:0);
    }
    function endError(rows){
        return Vec3.distance(rows[part===3?nose:0].position,cfg.route.r[part].end);
    }
    function nextSection(){
        if(part===3)return 2;
        if(part===2&&cfg.route.r[2].branch)return 3;
        return (part+1)%3;
    }
    function planDestination(){
        if(targetPart!==2)return;
        var main=JSON.parse(JSON.stringify(route.r[2]));
        var choice=part===3?'auto':orders[cfg.card.name];
        if(choice==='left'||choice==='right'){
            var detour=branches[choice];
            main.stop=detour.decision;main.branch=choice;
            main.end=Vec3.sum(route.pos,main.points[main.stop]);
            main.normal=main.normal.slice(0,main.stop);
            cfg.route.r[3]=detour;
            orders[cfg.card.name]='auto';
            log('route-locked',detour.label);
        }
        cfg.route.r[2]=main;
    }
