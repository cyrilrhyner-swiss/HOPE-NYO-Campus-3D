'use strict';
const fs=require('node:fs'),path=require('node:path');
let html=fs.readFileSync('dist/index.html','utf8');
const sources=['hope-airflow-co2.js','hope-construction-timeline.js','hope-evacuation.js','hope-living-school.js','hope-environment-visuals.js','hope-photo-review.js','hope-photo-review.css','hope-project-data.js','hope-share-view.js','hope-support-school.js','hope-simulation-experience-mobile-v118.js','hope-simulation-experience-mobile-v118.css','hope-light-quick-controls.js','hope-light-quick-controls.css'];
for(const source of sources){
 const base=source.replace(/-v\d+(?=\.)/,''),target=base.replace(/\.(js|css)$/,'-v121.$1');
 fs.copyFileSync(path.join('dist/assets',source),path.join('dist/assets',target));
 for(const prior of [base,source,base.replace(/\.(js|css)$/,'-v120.$1')])html=html.replaceAll('assets/'+prior,'assets/'+target);
}
if(!html.includes('src="assets/hope-light-quick-controls-v121.js"')){
 const anchor='<script defer src="assets/hope-simulation-experience-mobile-v121.js"></script>';
 if(!html.includes(anchor))throw Error('Expected versioned mobile script before lighting shortcuts');
 html=html.replace(anchor,anchor+'\n<link rel="stylesheet" href="assets/hope-light-quick-controls-v121.css">\n<script defer src="assets/hope-light-quick-controls-v121.js"></script>');
}
fs.writeFileSync('dist/index.html',html);
console.log('Prepared version 121 assets and direct lighting door controls.');
