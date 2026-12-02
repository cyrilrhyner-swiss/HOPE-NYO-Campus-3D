'use strict';
const fs=require('node:fs');
const file=process.argv[2]||'dist/index.html';let html=fs.readFileSync(file,'utf8');
function change(before,after){if(html.includes(after))return;if(!html.includes(before))throw Error('Living v124 anchor missing: '+before.slice(0,90));html=html.replace(before,after);}
change('window.hopeR28Existing={getReport:()=>JSON.parse(JSON.stringify(report)),bounds:()=>JSON.parse(JSON.stringify(bounds))};','window.hopeR28Existing={getReport:()=>JSON.parse(JSON.stringify(report)),bounds:()=>JSON.parse(JSON.stringify(bounds)),fences:()=>JSON.parse(JSON.stringify(Object.values(D.fence).flat()))};');
change("let barriers=[],trunks=[],zone='courtyard',scenario='expanded';","let barriers=[],trunks=[],fences=[],garden=null,zone='courtyard',scenario='expanded';");
change(" function rebuildObstacles(){\n  walkBarrierCache=null;barriers=buildWalkBarriers().filter(b=>canRender(b.o)&&b.y1>.4&&b.y0<1.75);",` function fenceGap(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);}
 function rebuildObstacles(){
  walkBarrierCache=null;barriers=buildWalkBarriers().filter(b=>canRender(b.o)&&b.y1>.4&&b.y0<1.75);
  // Landscape wires are omitted by the camera-walk helper. Their CAD axes are
  // complete barriers for children, with the modeled entrance/garden gaps intact.
  const source=window.hopeR28Existing.fences();fences=source.map(f=>({id:f.handle,a:{x:f.start[0],z:f.start[1]},b:{x:f.end[0],z:f.end[1]},r:.26}));
  const left=source.find(f=>f.handle==='224'),right=source.find(f=>f.handle==='225'),bed=window.hopeR28Vegetation.getReport().gardenBed;
  garden=left&&right?{boundary:[{x:left.start[0],z:left.start[1]},{x:left.end[0],z:left.end[1]},{x:right.start[0],z:right.start[1]},{x:right.end[0],z:right.end[1]}],visit:{x:(left.end[0]+right.start[0])/2,z:Math.max(left.end[1],right.start[1])+4}}:null;
  if(bed)barriers.push({x0:bed[0],z0:bed[1],x1:bed[2],z1:bed[3],gardenBed:true});`);
change(" if(trunks.some(t=>Math.hypot(x-t.x,z-t.z)<t.r))return true;\n return barriers.some(b=>x>b.x0-.22&&x<b.x1+.22&&z>b.z0-.22&&z<b.z1+.22);"," if(trunks.some(t=>Math.hypot(x-t.x,z-t.z)<t.r)||fences.some(f=>fenceGap(x,z,f.a,f.b)<f.r))return true;\n return barriers.some(b=>x>b.x0-.22&&x<b.x1+.22&&z>b.z0-.22&&z<b.z1+.22);");
change("window.hopeLivingSchoolScene={get,open,close,blocked,paint,setZone,setScenario,obstacles:()=>({barriers:barriers.map(b=>({x0:b.x0-.22,z0:b.z0-.22,x1:b.x1+.22,z1:b.z1+.22})),trunks:trunks.map(t=>({...t}))})};","window.hopeLivingSchoolScene={get,open,close,blocked,paint,setZone,setScenario,refreshObstacles:rebuildObstacles,obstacles:()=>({barriers:barriers.map(b=>({x0:b.x0-.22,z0:b.z0-.22,x1:b.x1+.22,z1:b.z1+.22,gardenBed:!!b.gardenBed})),trunks:trunks.map(t=>({...t})),segments:fences.map(f=>({...f,a:{...f.a},b:{...f.b}})),garden:copy(garden)})};");
fs.writeFileSync(file,html);console.log('Prepared Living School fence, garden and obstacle snapshots.');
