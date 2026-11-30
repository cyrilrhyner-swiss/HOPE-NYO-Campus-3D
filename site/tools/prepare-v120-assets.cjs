'use strict';
const fs=require('node:fs'),path=require('node:path');let html=fs.readFileSync('dist/index.html','utf8');
const sources=['hope-airflow-co2.js','hope-construction-timeline.js','hope-evacuation.js','hope-living-school.js','hope-environment-visuals.js','hope-photo-review.js','hope-photo-review.css','hope-project-data.js','hope-share-view.js','hope-support-school.js','hope-simulation-experience-mobile-v118.js','hope-simulation-experience-mobile-v118.css'];
for(const source of sources){const base=source.replace(/-v\d+(?=\.)/,''),target=base.replace(/\.(js|css)$/,'-v120.$1');fs.copyFileSync(path.join('dist/assets',source),path.join('dist/assets',target));for(const prior of [base,source,base.replace(/\.(js|css)$/,'-v119.$1')])html=html.replaceAll('assets/'+prior,'assets/'+target);}
if(!html.includes('assets/hope-project-backup.js'))html=html.replace('</body></html>','<link rel="stylesheet" href="assets/hope-project-backup.css">\n<script defer src="assets/hope-project-backup.js"></script>\n</body></html>');
fs.writeFileSync('dist/index.html',html);console.log('Prepared version120 assets and project backup controls.');
