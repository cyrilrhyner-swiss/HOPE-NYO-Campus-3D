'use strict';
const fs=require('node:fs');
const pairs=[
['hope-evacuation.js','hope-evacuation-v123.js'],
['hope-living-school.js','hope-living-school-v121.js'],
['hope-airflow-co2.js','hope-airflow-co2-v121.js'],
['hope-light-quick-controls.js','hope-light-quick-controls-v122.js'],
['hope-light-quick-controls.css','hope-light-quick-controls-v122.css'],
['hope-share-view.js','hope-share-view-v122.js'],
['hope-cpu-depth.js','hope-cpu-depth.js'],
['hope-sun-shadow-fallback.js','hope-sun-shadow-fallback.js'],
['hope-photo-layout.js','hope-photo-layout.js'],
['hope-photo-layout.css','hope-photo-layout.css']
];
let html=fs.readFileSync('dist/index.html','utf8');
for(const [source,previous]of pairs){
 const next=source.replace(/\.(js|css)$/, '-v124.$1');
 if(!html.includes('assets/'+previous)&&!html.includes('assets/'+next))throw Error('Missing release reference: '+previous);
 fs.copyFileSync('dist/assets/'+source,'dist/assets/'+next);
 html=html.replace('assets/'+previous,'assets/'+next);
}
fs.writeFileSync('dist/index.html',html);
console.log('Prepared ten v124 cache-versioned assets.');
