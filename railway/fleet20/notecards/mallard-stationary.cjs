const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8');
const old=JSON.parse(read('../MALLARD-RECOVER.js').match(/var cfg=(.*);/)[1]);
const seed={card:require('./MALLARD.json'),baseline:old.baseline,marker:old.marker,home:old.markerFocus,index:2,source:'{4d2b32dc-4614-4eb0-8843-9e0eb4797fa8}',lease:'mallard-headless-mxq38ljx',expected:'mallard-headless-mxq38ljx / segment 3 / 266'};
const migration=read('migrate.js').replace('/* SEED */',JSON.stringify(seed)).replace('NCM BTTF','NCM Mallard').replace('JSON.stringify(card)!==JSON.stringify(seed.card)','JSON.stringify(compact(card))!==JSON.stringify(compact(seed.card))').replace('if(fleet[engine])return true','if(fleet[engine])return false').replace('    return true;\n}', '    return false;\n}');
const code=read('../RAILWAY-SERVER.js').replace('/* MIGRATION */',()=>migration).replace('if(now>=nextScan)','if(false)').replace('if(offset>12)return true;','if(offset>12&&cfg.source!==current)return true;').replace('if(++stable<3)return;',`if(!stillSnapshot){stillSnapshot=formation;return;}
                if(poseError(formation,stillSnapshot).some(function(d){return d.missing||d.distanceM>.03||d.rotationDeg>.25;})){stillSnapshot=null;stable=0;return;}
                if(++stable<6)return;`);
new Function(code);fs.writeFileSync('../MALLARD-STATIONARY.js',code);
