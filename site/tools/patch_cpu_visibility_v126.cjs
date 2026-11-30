'use strict';
const fs=require('node:fs'),file=process.argv[2]||'dist/index.html';let html=fs.readFileSync(file,'utf8');
function change(before,after){if(html.includes(after))return;if(!html.includes(before))throw Error('Missing CPU visibility anchor: '+before.slice(0,90));html=html.replace(before,after);}
change(' const visible=meshes.filter(canRender);hopeCpuSunShadows(visible);',' const visible=meshes.filter(canRender);hopeCpuSunShadows(visible);\n const cpuFrustum=window.HopeCpuVisibility?.frame(vp,screenW,screenH);');
change(' for(const o of meshes){\n  if(!canRender(o)||(!hasDepthRenderer&&hopeCpuCullClassroomRoof(o,hopeCpuEye)))continue;',' for(const o of visible){\n  if((cpuFrustum&&!cpuFrustum.intersects(o))||(!hasDepthRenderer&&hopeCpuCullClassroomRoof(o,hopeCpuEye)))continue;');
change('refresh(){walkBarrierCache=null;if(typeof shadowState', 'refresh(){window.HopeCpuVisibility?.clear();walkBarrierCache=null;if(typeof shadowState');
if(!/src="assets\/hope-cpu-visibility(?:-v\d+)?\.js"/.test(html)){
 const anchor=html.match(/<script defer src="assets\/hope-cpu-depth(?:-v\d+)?\.js"><\/script>/)?.[0];if(!anchor)throw Error('Missing CPU depth script');
 html=html.replace(anchor,'<script defer src="assets/hope-cpu-visibility.js"></script>\n'+anchor);
}
fs.writeFileSync(file,html);console.log('Prepared conservative CPU visibility filter; solar caster selection unchanged.');
