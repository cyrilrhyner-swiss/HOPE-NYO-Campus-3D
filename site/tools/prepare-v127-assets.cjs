'use strict';
const fs=require('node:fs');
const pairs=[
 ['hope-construction-timeline.js','hope-construction-timeline-v121.js','hope-construction-timeline-v127.js'],
 ['hope-evacuation.js','hope-evacuation-v124.js','hope-evacuation-v127.js'],
 ['hope-simulation-experience-mobile-v118.js','hope-simulation-experience-mobile-v126.js','hope-simulation-experience-mobile-v127.js'],
 ['hope-model-price-labels.js','hope-model-price-labels.js','hope-model-price-labels-v127.js'],
 ['hope-model-price-labels.css','hope-model-price-labels.css','hope-model-price-labels-v127.css']
];
let html=fs.readFileSync('dist/index.html','utf8');
for(const [source,previous,next]of pairs){if(!html.includes('assets/'+previous)&&!html.includes('assets/'+next))throw Error('Missing active asset: '+previous);fs.copyFileSync('dist/assets/'+source,'dist/assets/'+next);html=html.replace('assets/'+previous,'assets/'+next);}
fs.writeFileSync('dist/index.html',html);console.log('Prepared five versioned v127 assets.');
