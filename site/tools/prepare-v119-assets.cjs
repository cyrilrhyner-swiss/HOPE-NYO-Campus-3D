'use strict';
// Explicit release assets prevent old cached simulation controls after this update.
// Originals remain the maintained/tested sources; no deployment is triggered.
const fs=require('node:fs'),path=require('node:path');let html=fs.readFileSync('dist/index.html','utf8');
const files=['hope-airflow-co2-v118.js','hope-construction-timeline-v118.js','hope-evacuation-v118.js','hope-living-school.js','hope-environment-visuals.js','hope-photo-review.js','hope-photo-review.css','hope-project-data.js','hope-share-view.js','hope-support-school.js','hope-simulation-experience-mobile-v118.js','hope-simulation-experience-mobile-v118.css'];
for(const source of files){const target=source.replace(/(?:-v118)?\.(js|css)$/,'-v119.$1');fs.copyFileSync(path.join('dist/assets',source),path.join('dist/assets',target));html=html.replaceAll('assets/'+source,'assets/'+target);}
fs.writeFileSync('dist/index.html',html);console.log('Prepared '+files.length+' version119 assets; original photos and model data retained.');
