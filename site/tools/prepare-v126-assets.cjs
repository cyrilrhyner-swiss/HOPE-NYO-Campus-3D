'use strict';
const fs=require('node:fs');
const pairs=[['hope-photo-layout.js','hope-photo-layout-v124.js','hope-photo-layout-v126.js'],['hope-photo-layout.css','hope-photo-layout-v124.css','hope-photo-layout-v126.css'],['hope-simulation-experience-mobile-v118.js','hope-simulation-experience-mobile-v122.js','hope-simulation-experience-mobile-v126.js'],['hope-simulation-experience-mobile-v118.css','hope-simulation-experience-mobile-v122.css','hope-simulation-experience-mobile-v126.css'],['hope-sun-simulation.js','hope-sun-simulation.js','hope-sun-simulation-v126.js'],['hope-cpu-visibility.js','hope-cpu-visibility.js','hope-cpu-visibility-v126.js']];
let html=fs.readFileSync('dist/index.html','utf8');
for(const [source,previous,next]of pairs){if(!html.includes('assets/'+previous)&&!html.includes('assets/'+next))throw Error('Missing active asset: '+previous);fs.copyFileSync('dist/assets/'+source,'dist/assets/'+next);html=html.replace('assets/'+previous,'assets/'+next);}
fs.writeFileSync('dist/index.html',html);console.log('Prepared six versioned v126 assets.');
