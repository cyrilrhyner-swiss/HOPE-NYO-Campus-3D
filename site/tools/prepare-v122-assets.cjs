'use strict';
const fs=require('node:fs'),path=require('node:path');
let html=fs.readFileSync('dist/index.html','utf8');
const sources=['hope-share-view.js','hope-simulation-experience-mobile-v118.js','hope-simulation-experience-mobile-v118.css','hope-light-quick-controls.js','hope-light-quick-controls.css'];
for(const source of sources){
 const base=source.replace(/-v\d+(?=\.)/,''),target=base.replace(/\.(js|css)$/,'-v122.$1');
 fs.copyFileSync(path.join('dist/assets',source),path.join('dist/assets',target));
 for(const prior of [base,source,base.replace(/\.(js|css)$/,'-v121.$1')])html=html.replaceAll('assets/'+prior,'assets/'+target);
 if(!html.includes('assets/'+target))throw Error('Missing release asset '+target);
}
fs.writeFileSync('dist/index.html',html);
console.log('Prepared v122 mobile, lighting and shared-view assets.');
