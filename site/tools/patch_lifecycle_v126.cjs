'use strict';
const fs=require('node:fs'),file=process.argv[2]||'dist/index.html';let html=fs.readFileSync(file,'utf8');
function change(before,after){if(html.includes(after))return;if(!html.includes(before))throw Error('Missing lifecycle patch anchor: '+before.slice(0,80));html=html.replace(before,after);}
const exitBefore=' function leave(){\n  if(keepOnLeave)return false;',exitIntermediate=' function leave(){\n  window.hopeSunSimulation?.suspend?.();\n  if(keepOnLeave)return false;',exitAfter=' function leave(){\n  wasVisible=false; // The synchronous close already handled its deferred visibility notification.\n  window.hopeSunSimulation?.suspend?.();\n  if(keepOnLeave)return false;';
change(html.includes(exitIntermediate)?exitIntermediate:exitBefore,exitAfter);
change("toggle.addEventListener('click',()=>{if(!panel.hidden){close();return;}panel.hidden=false;", "toggle.addEventListener('click',()=>{if(!panel.hidden){close();return;}window.hopeSunSimulation?.suspend?.();panel.hidden=false;");
change('if(b.dataset.light)setMode(b.dataset.light);','if(b.dataset.light){window.hopeSunSimulation?.suspend?.();setMode(b.dataset.light);}');
fs.writeFileSync(file,html);console.log('Prepared v126 Lighting/Sun ownership without resetting solar selections.');
