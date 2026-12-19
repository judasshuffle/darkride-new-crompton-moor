const fs=require('fs'),crypto=require('crypto');
process.chdir(__dirname);
const net=require('../notecards/network.json');
const routes=net.r.map((r,i)=>{
 let dist=0;
 let a=r.points.slice(0,r.stop+1).map((p,j)=>{
  if(j)dist+=Math.hypot(...Object.keys(net.pos).map(k=>p[k]-r.points[j-1][k]));
  return ['x','y','z'].map(k=>+(p[k]+net.pos[k]).toFixed(2)).concat(+dist.toFixed(2));
 });
 const end=net.r[(i+2)%3].end;
 const start=a.reduce((u,v)=>Math.hypot(v[0]-end.x,v[1]-end.y,v[2]-end.z)<Math.hypot(u[0]-end.x,u[1]-end.y,u[2]-end.z)?v:u);
 return a.map(v=>[...v.slice(0,3),+(v[3]-start[3]).toFixed(2)]);
});
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
const src=read('platform.js').replace('ROUTE_DATA',JSON.stringify(routes));
const hud=read('cab-hud.js').replace('if(!s.show)','if(!s.inside)');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
let install=read('cab-install.template.js')
.replace('HUD_SOURCE',()=>JSON.stringify(hud)).replace('HUD_HASH',JSON.stringify(hash(hud)))
.replace('var started=',()=> 'var timerState={},info='+JSON.stringify(src)+',digest="'+hash(src)+'",infoPath="/new-crompton-moor/boards/'+hash(src)+'.js";\nvar started=')
.replace('if(created.length)rollback', "if(timerState.built)end('cab verified; check board IDs '+JSON.stringify(timerState.ids.map(function(p){return p[0];})));else if(created.length)rollback")
.replace('hash:hash}]','hash:hash},{path:infoPath,data:info,hash:digest}]')
.replace("if(read(floor).script==='atp:'+path)end('verified nine collision boxes and cab HUD '+floor);",()=>read('boards-install.js'));
new Function(src);new Function(install);
fs.writeFileSync('../INSTALL-CAB-AND-BOARDS.js',install);
module.exports={src,install};

