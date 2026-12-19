const fs=require('fs'),crypto=require('crypto');
process.chdir(__dirname);
const hud=fs.readFileSync('cab-hud.js','utf8').replace(/\r/g,'');
const code=fs.readFileSync('cab-install.template.js','utf8').replace('HUD_SOURCE',()=>JSON.stringify(hud)).replace('HUD_HASH',JSON.stringify(crypto.createHash('sha256').update(hud).digest('hex')));
new Function(code);new Function(hud);
fs.writeFileSync('../INSTALL-BTTF-CAB.js',code);
