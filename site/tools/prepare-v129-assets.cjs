'use strict';
const fs=require('node:fs');
const pairs=[
 ['hope-evacuation.js','hope-evacuation-v127.js','hope-evacuation-v129.js'],
 ['hope-living-school.js','hope-living-school-v124.js','hope-living-school-v129.js'],
 ['hope-simulation-experience-mobile-v118.js','hope-simulation-experience-mobile-v127.js','hope-simulation-experience-mobile-v129.js']
];
let html=fs.readFileSync('dist/index.html','utf8');
for(const [source,previous,next]of pairs){if(!html.includes('assets/'+previous)&&!html.includes('assets/'+next))throw Error('Missing active asset: '+previous);fs.copyFileSync('dist/assets/'+source,'dist/assets/'+next);html=html.replace('assets/'+previous,'assets/'+next);}
fs.writeFileSync('dist/index.html',html);console.log('Prepared three v129 playback assets.');
