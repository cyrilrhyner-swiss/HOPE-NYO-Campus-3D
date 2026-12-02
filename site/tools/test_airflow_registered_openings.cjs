/* Exercise physical picking keys against the actual room and leaf registries. */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const modelHarness = fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8')
  .split("const assert=require('node:assert/strict')")[0]
  .replace('window.__audit={drawCpu,','window.__audit={simulationOpeningAt,closestMeshHit,drawCpu,');
const checks = String.raw`
const assert = require('node:assert/strict');
if (!document.getElementById('hopeSunPanel')) {
 const hub=document.createElement('section'); hub.id='hopeSunPanel'; document.body.appendChild(hub);
}
const liveAsset = html.match(/data-hope-src="(assets\/hope-airflow-co2[^"?]*\.js)/)[1];
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',liveAsset),'utf8'),context);
const api=context.hopeAirflowCO2, scene=context.hopeAirflowScene, doors=context.hopeDoorControls;
const {simulationOpeningAt,closestMeshHit,meshes,canRender}=context.__audit;
const failures=[];
function rayAtOpening(q,direction,along=.5){
 const a=q.aperture, middle=a.lo+(a.hi-a.lo)*along, height=(a.bottom+a.top)/2, offset=direction*.45;
 const origin=q.axis==='x'?[a.plane+offset,height,middle]:[middle,height,a.plane+offset];
 const dir=q.axis==='x'?[-direction,0,0]:[0,0,-direction];
 return {origin,dir};
}
function assertPicks(q,position){
 for(const direction of [-1,1]){
  const ray=rayAtOpening(q,direction), result=simulationOpeningAt(ray);
  if(result?.key===(q.doorKey||q.id)&&result?.kind===q.kind)continue;
  const blocker=closestMeshHit(ray,meshes,m=>canRender(m)&&!m.hopeAirflow&&!m.hopeLightSpill);
  failures.push({key:q.id,position,direction,picked:result,firstSolid:blocker?.mesh.id,distance:blocker?.t});
 }
}
// Tap a broad face on the displaced open leaf itself, away from the closed plane.
function assertOpenLeaf(q){
 const key=q.doorKey||q.id, registry=q.door?doors:context.hopeWindowSashes;
 const parts=registry.getPickTargets().filter(p=>p.key===key && (q.door?p.mesh.v11DoorLeafState==='open':!!p.mesh.hopeSwungWindow));
 const across=q.axis==='x'?0:2;
 let best;
 for(const {mesh} of parts){
  const v=mesh.raw;
  for(let k=0;k+17<v.length;k+=18){
   const a=[v[k],v[k+1],v[k+2]],b=a.map((n,i)=>v[k+6+i]-n),c=a.map((n,i)=>v[k+12+i]-n);
   const n=[b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0]];
   const size=Math.hypot(...n),point=a.map((v,i)=>v+(b[i]+c[i])/3);
   if(size<.001||Math.abs(point[across]-q.aperture.plane)<.12||size<=(best?.size||0))continue;
   best={size,point,normal:n.map(v=>v/size)};
  }
 }
 assert(best,'missing visible displaced open leaf '+key);
 for(const side of [-1,1]){
  const ray={origin:best.point.map((v,i)=>v+side*.08*best.normal[i]),dir:best.normal.map(v=>-side*v)};
  assert.equal(simulationOpeningAt(ray)?.key,key,'direct tap on displaced leaf '+q.id);
 }
}
const prior=JSON.stringify(doors.getState()), seen=new Set();
const settings={version:1,occupants:47,activity:'class',generation:.00118,outdoor:420,initial:420,duration:45,ventMode:'openings',ach:.5,
 windows:[false,false,false,false],doors:[false,false],weather:'typical',wind:'across',direction:'forward',speed:60,particles:true,cutaway:true};
for(let room=0;room<9;room++){
 assert(api.applySettings({...settings,room}));
 const current=scene.roomOpenings(), other=scene.roomOpenings((room+1)%9);
 assert.equal(current.length,6);
 assert(!api.toggleObject('window',other.find(q=>q.kind==='window').id));
 for(const q of current){
  assert(!seen.has(q.id),q.id);seen.add(q.id);
  const key=q.doorKey||q.id, list=q.kind==='window'?'windows':'doors';
  assertPicks(q,'closed');
  assert(api.toggleObject(q.kind,key));assert(api.get().openings[list][q.index]);
  assertPicks(q,'open');assertOpenLeaf(q);
  if(q.kind==='door')assert(doors.isOpen(key));
  assert(scene.openingFlowPaths().some(route=>route.from===q.id||route.to===q.id),q.id);
  assert(api.toggleObject(q.kind,key));assert(!api.get().openings[list][q.index]);
 }
}
if(failures.length)console.error(JSON.stringify(failures,null,1));
assert.equal(failures.length,0);
// Aim at a confirmed glazing triangle through the real side wall, then through the roof.
assert(api.applySettings({...settings,room:0}));
scene.setCutaway(false);
const target=scene.roomOpenings().find(q=>q.kind==='window'&&q.index===0), area=scene.data().rooms[0];
const a=target.aperture, point=[(a.lo+a.hi)/2,(a.bottom+a.top)/2,a.plane];
function rayTowards(origin,p){
 const vec=p.map((v,i)=>v-origin[i]),length=Math.hypot(...vec);
 return {origin,dir:vec.map(v=>v/length)};
}
function blockedBy(origin,part){
 const ray=rayTowards(origin,point);
 const targetGlass=meshes.find(m=>m.id===target.id);
 assert(closestMeshHit(ray,[targetGlass],()=>true),'ray intersects the registered glass');
 const blocker=closestMeshHit(ray,meshes,m=>canRender(m)&&!m.hopeAirflow&&!m.hopeLightSpill);
 assert(blocker,part);assert.match(blocker.mesh.id,part);
 assert.equal(simulationOpeningAt(ray),null,'opaque '+blocker.mesh.id+' must win');
}
blockedBy([area.x0-.65,point[1],(area.z0+area.z1)/2],/WALL|PARTITION/);
blockedBy([point[0],8,(area.z0+area.z1)/2],/ROOF/);
api.close();assert.equal(JSON.stringify(doors.getState()),prior);
const construction=context.hopeConstructionTimeline;
construction.open();
construction.setProgress(100);
const ray=rayAtOpening(target,target.side);
assert.equal(simulationOpeningAt(ray)?.key,target.id,'finished window is operable');
construction.setProgress(0);
assert.equal(simulationOpeningAt(ray),null,'unbuilt classroom glazing cannot be picked');
construction.close();
console.log('PASS 324 rays against 54 classroom openings and their swung leaves, roof/wall occlusion, construction visibility, UI, airflow and restoration');
`;
new Function('require','__dirname','process',modelHarness+checks)(require,__dirname,process);
