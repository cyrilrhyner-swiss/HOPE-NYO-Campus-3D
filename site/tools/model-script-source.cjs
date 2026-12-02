'use strict';
// Keep historical harness script slots stable while model data is cacheable.
// Load the authored synchronous model data and geometry installers in their
// document order; other external modules stay under each harness's control.
const fs=require('node:fs'),path=require('node:path');
const synchronousModelScripts=new Set([
 'assets/hope-model-data.js',
 'assets/hope-boundary-geometry-v168.js',
 'assets/hope-west-planting-v169.js',
 'assets/hope-ground-v169.js'
]);
module.exports=function modelScriptSource(match){
 const src=String(match[1]||'').match(/\bsrc=["']([^"']+)["']/i)?.[1]?.split('?')[0];
 return synchronousModelScripts.has(src)?fs.readFileSync(path.join(__dirname,'../dist',src),'utf8'):match[2];
};
