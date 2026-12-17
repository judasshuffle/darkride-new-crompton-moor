/* Native coaches are optional repeated triples, not fixed slots in a profile. */
function coaches(card,rows){
    if(!card.coachPrefix)return card;
    var prefix=card.coachPrefix,groups={},parts=card.parts.filter(function(p){return p.name.indexOf(prefix)!==0;});
    rows.forEach(function(r){
        if(!r.name||r.name.indexOf(prefix)!==0)return;
        var match=/^(\d+) \/ (carrier|front-bogie-follower|rear-bogie-follower)$/.exec(r.name.slice(prefix.length));
        if(!match)return;
        var g=groups[+match[1]]||(groups[+match[1]]=[]);
        g.push(r);
    });
    if(!Object.keys(groups).every(function(n){
        var g=groups[n],role='coach.'+n;
        if(g.length!==3||parts.some(function(p){return p.role===role;}))return false;
        return ['carrier','front-bogie-follower','rear-bogie-follower'].every(function(kind){
            var matches=g.filter(function(r){return r.name.split(' / ').pop()===kind;});
            if(matches.length!==1)return false;
            var r=matches[0],v=r.offset;
            if(typeof v!=='number'||!isFinite(v))return false;
            var part={name:r.name,offset:v,role:role,clips:[]};
            if(kind!=='carrier'){
                var side=kind.split('-')[0],body=parts.filter(function(p){return p.role===role;})[0];
                if(Math.abs(v-body.offset-(side==='front'?8.0526:-8.0526))>.03)return false;
                part.role+='.bogie.'+side;
                part.refreshModel='atp:/trainset-mark3-materials-20261127/mark3-'+side+'-bogie.fbx';
            }
            parts.push(part);return true;
        });
    }))return null;
    var copy=JSON.parse(JSON.stringify(card));copy.parts=parts;return copy;
}
