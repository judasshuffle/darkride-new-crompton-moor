const fs=require('fs');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const profiles={};
for(const file of fs.readdirSync('.').filter(f=>f.endsWith('.json')&&f!=='network.json')){
 const c=JSON.parse(read(file));if(c.version===1&&c.parts)profiles[c.name]=c;
}
const code=read('railway.js').replace('/* COACHES */',()=>read('coaches.js')).replace('/* PROFILES */',()=>JSON.stringify(profiles)).replace('/* NETWORK */',read('network.json')).replace('/* SERVICE */',()=>read('service.js'));
new Function(code);
fs.writeFileSync('../RAILWAY-SERVER.js',code);
const old=JSON.parse(read('../BTTF-RESUME-17.js').match(/var cfg=(.*);/)[1]);
const seed={card:require('./BTTF.json'),baseline:old.baseline,home:old.route.home,source:old.source,expected:old.expected,index:0,lease:'bttf-headless-mxrh2vgb',marker:old.marker};
const migration=read('migrate.js').replace('/* SEED */',JSON.stringify(seed));
const staged=code.replace('/* MIGRATION */',()=>migration);
new Function(staged);
fs.writeFileSync('../RAILWAY-START.js',staged);
const bridge=read('bridge.js').replace('/* COACHES */',()=>read('coaches.js'))
 .replace('/* VISUALS */',()=>code.slice(code.indexOf('function visuals('),code.indexOf('EntityViewer.setPosition(route.pos);EntityViewer.setCenterRadius(3900);')))
 .replace('/* LOCO */',JSON.stringify(require('../marvin/mallard.json').loco))
 .replace('/* PREFIX */',JSON.stringify(profiles.Mallard.coachPrefix));
new Function(bridge);
fs.writeFileSync('../BOGIES.js',bridge);
const jobs=[['BTTF','BTTF-RESUME-17','bttf-headless-mxri3z2dx1','',4],['Mallard','MALLARD-RECOVER','mallard-headless-mxq38ljx','mallard-headless-mxn6mw4k',0]].map(([name,file,owner,released,minJoin])=>{
 const {baseline,marker}=JSON.parse(read('../'+file+'.js').match(/var cfg=(.*);/)[1]);
 return {name,baseline,marker,owner,released,minJoin};
});
const cutover=code.replace('/* MIGRATION */',()=>read('cutover.js').replace('/* JOBS */',JSON.stringify(jobs)));
new Function(cutover);fs.writeFileSync('../RAILWAY-CUTOVER.js',cutover);
