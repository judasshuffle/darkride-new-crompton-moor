const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
process.chdir(__dirname);
const {refs,script}=require('./rolling-config.json');
const checkpoint={models:refs.map(r=>({model:{id:r.id,serverScripts:r.old,animation:r.animation}}))};
const world={}, edits=[], events=[];
let step, now=5000, ended;
for (const r of refs) {
    world[r.id]={type:'Model',modelURL:r.url,parentID:r.parent,serverScripts:script,animation:{url:r.clip,lastFrame:r.end,running:true,fps:0}};
    world[r.parent]={trackID:'first',position:{x:1,y:2,z:3}};
}
world.first={type:'Track',name:'mallard-headless-test / segment 1',trainSpeed:22,trainDwell:0};
world.second={...world.first,trainSpeed:2.25};
function run(mode) {
    ended=false;
    vm.runInNewContext(fs.readFileSync(mode+'-wheels.txt','utf8'),{
        Date:class extends Date { static now(){return now;} },
        print:x=>events.push(x),Script:{setInterval:f=>{step=f;},setTimeout:f=>f(),stop:()=>{ended=true;}},
        EntityViewer:{setPosition(){},setCenterRadius(){},queryOctree(){}},
        Entities:{
            getEntityProperties:(id,keys)=>{
                const obj=world[id]||{}, result={};
                for(const key of keys){
                    const [k,f]=key.split('.');
                    if(f&&obj[k]) (result[k]??={})[f]=obj[k][f];
                    else if(!f) result[k]=obj[k];
                }
                return result;
            },
            editEntity:(id,p)=>{
                assert(refs.some(r=>r.id===id));
                assert(Object.keys(p).every(k=>['animation','serverScripts'].includes(k)));
                if(mode!=='restore')assert.deepEqual(Object.keys(p.animation).sort(),['fps','running']);
                edits.push(id);
                Object.assign(world[id].animation,p.animation);
                if('serverScripts' in p)world[id].serverScripts=p.serverScripts;
            }
        }
    });
}
function tick(){now+=200;step();}
function verify(v) {
    assert(!ended,events.at(-1));
    for(const [i,r] of refs.entries()){
        let m=world[r.id],d=[2.02054,.91214,1.12988][i],frames=[60,30,30][i];
        assert.equal(m.serverScripts,'');
        assert(m.animation.running);
        assert(Math.abs(m.animation.fps-v*frames/(Math.PI*d))<=.000501);
        if(!i&&v>0)assert(Math.abs(m.animation.fps*44/1380*Math.PI*1.05616-v)<.001);
    }
}
run('bind');world[refs[2].id].locked=true;tick();assert.equal(edits.length,0);
world[refs[2].id].locked=false;tick();verify(22);
tick();assert.equal(edits.length,3);
for(let i=219;i>=0;i--){world.first.trainSpeed=i/10;tick();verify(i/10);}
world.first.trainDwell=8;world.first.trainSpeed=1;tick();verify(0);
world.first.trainDwell=0;tick();verify(1);
world[refs[0].parent].trackID='second';tick();verify(1);
for(const r of refs)world[r.parent].trackID='second';
tick();verify(2.25);
run('resume');tick();verify(2.25);
world[refs[1].id].serverScripts='foreign';now+=6000;tick();assert(ended);
world[refs[1].id].serverScripts='';run('restore');tick();assert(ended);
for(const {model} of checkpoint.models){
 const m=world[model.id];
 assert.equal(m.serverScripts,model.serverScripts);
 assert.equal(m.animation.url,model.animation.url);
 assert.equal(m.animation.fps,model.animation.fps);
 assert.equal(m.animation.running,false);
 assert.equal(m.animation.lastFrame,100000);
}
console.log('Wheel runner guard, proportional speeds, dwell, handover, resume and restore passed');
