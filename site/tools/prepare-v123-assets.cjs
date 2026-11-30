'use strict';
const fs=require('node:fs');
const path='dist/index.html';let html=fs.readFileSync(path,'utf8');
const previous='assets/hope-evacuation-v121.js',current='assets/hope-evacuation-v123.js';
if(!html.includes(previous)&&!html.includes(current))throw Error('Expected evacuation release reference');
fs.copyFileSync('dist/assets/hope-evacuation.js','dist/'+current);
html=html.replace(previous,current);fs.writeFileSync(path,html);
console.log('Prepared v123 evacuation asset.');
