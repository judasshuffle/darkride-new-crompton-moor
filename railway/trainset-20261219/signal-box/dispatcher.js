// Offline dispatcher. Calls represent verified sensor events, not elapsed timers.
// One shared instance; a physical block is never keyed by a private Track UUID.
function SignalBox(routes) {
    var locks=Object.create(null),trains=Object.create(null),serial=0;
    function get(id){
        if(!trains[id])throw Error('Unknown train');
        return trains[id];
    }
    function reserve(id,keys){
        if(keys.some(function(k){return locks[k]&&locks[k]!==id;}))return false;
        keys.forEach(function(k){locks[k]=id;});return true;
    }
    function release(id,key){
        if(locks[key]!==id)throw Error('Wrong block owner');
        delete locks[key];
    }
    function grant(t,state,path){
        t.state=state;t.token=++serial;
        return {signal:'clear',movement:state,token:t.token,path:path};
    }
    this.register=function(id,length){
        if(!id||trains[id]||typeof length!=='number'||!isFinite(length)||length<=0)throw Error('Invalid train');
        trains[id]={length:length,state:'line',choice:'auto'};
    };
    this.choose=function(id,choice){
        var t=get(id);
        if(t.state!=='line'||['auto','left','right','straight'].indexOf(choice)<0)return false;
        t.choice=choice;return true;
    };
    this.approach=function(id,junction){
        var t=get(id),r=routes.filter(function(x){return x.id===junction;})[0];
        if(!r||t.state!=='line')return {signal:'stop'};
        var enter=t.choice===r.turn;
        // Reserve clearance at the buffer and beyond the fouling point.
        if(enter&&t.length+40>r.length)return {signal:'stop',reason:'too long'};
        var keys=[r.id,r.main];
        if(enter)keys.push(r.branch);
        if(!reserve(id,keys))return {signal:'stop',reason:'occupied'};
        t.route=r;
        if(enter||t.choice==='straight')t.choice='auto';
        return grant(t,enter?'enter':'through',r.approach.concat(enter?r.spur:[r.spur[0]].concat(r.through)));
    };
    this.park=function(id,token,speed,tailClear,bufferMargin){
        var t=get(id),r=t.route;
        if(t.state!=='enter'||t.token!==token||speed!==0||tailClear!==true||
           typeof bufferMargin!=='number'||!isFinite(bufferMargin)||bufferMargin<10||
           bufferMargin+t.length+30>r.length)return false;
        release(id,r.id);release(id,r.main);t.state='parked';return true;
    };
    this.reverseOut=function(id){
        var t=get(id),r=t.route;
        if(t.state!=='parked'||!reserve(id,[r.id,r.main]))return {signal:'stop'};
        return grant(t,'exit',r.approach.concat(r.spur).reverse());
    };
    // Only release the approach once the entire train has left this protected section.
    this.clearSection=function(id,token,tailClear){
        var t=get(id),r=t.route;
        if(!tailClear||tailClear!==true||t.token!==token||['through','exit'].indexOf(t.state)<0)return false;
        if(t.state==='exit')release(id,r.branch);
        release(id,r.id);release(id,r.main);t.state='line';return true;
    };
    this.status=function(id){var t=get(id);return {state:t.state,choice:t.choice};};
}
if(typeof module!=='undefined')module.exports=SignalBox;
