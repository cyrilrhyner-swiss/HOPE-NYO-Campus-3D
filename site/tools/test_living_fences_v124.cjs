'use strict';
// Real model/CAD data plus deterministic simulation. No rendering assertions.
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_living_campus.cjs'),'utf8').split("const assert=require('node:assert/strict');")[0].replace('timeout:30000','timeout:120000');
new Function('require','__dirname','process',harness+String.raw`
const assert=require('node:assert/strict');
for(const file of ['hope-geo-reference.js','hope-solar-math.js','hope-sun-simulation.js','hope-construction-timeline.js','hope-evacuation.js','hope-living-school-v129.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const scene=context.hopeLivingSchoolScene;require('../dist/assets/hope-living-school-v129.js');const math=global.HopeLivingSchoolMath;global.hopeLivingSchoolScene=scene;global.hopeEvacuationScene=context.hopeEvacuationScene;
const angled=math.indexedBlocked({segments:[{a:{x:0,z:0},b:{x:4,z:4},r:.26}]});
assert(angled(2,2),'fence center is blocked');
assert(!angled.segmentClear({x:0,z:3},{x:3,z:0}),'swept diagonal fence catches long crossing');
assert(angled.segmentClear({x:0,z:1},{x:1,z:2}),'parallel clear side remains usable');
scene.open();
const source=context.hopeR28Existing.fences(),snapshot=scene.obstacles();
assert.equal(snapshot.segments.length,source.length,'every modeled fence run is represented');
for(const f of snapshot.segments){const s=source.find(s=>s.handle===f.id);assert.equal(f.a.x,s.start[0]);assert.equal(f.b.z,s.end[1]);}
assert.equal(source.find(f=>f.handle==='224').end[0],47.6,'navigation uses adjusted garden gap');
assert(snapshot.barriers.some(b=>b.gardenBed),'planted vegetable bed is excluded');
const fences=math.indexedBlocked({segments:snapshot.segments}),garden=snapshot.garden;
const gate={x:(garden.boundary[1].x+garden.boundary[2].x)/2,z:(garden.boundary[1].z+garden.boundary[2].z)/2};
assert(fences.segmentClear({x:gate.x,z:gate.z-2},{x:gate.x,z:gate.z+2}),'modeled garden gate remains passable');
for(const f of snapshot.segments){const dx=f.b.x-f.a.x,dz=f.b.z-f.a.z,n=Math.hypot(dx,dz);if(n<.5)continue;const c={x:(f.a.x+f.b.x)/2,z:(f.a.z+f.b.z)/2};assert(!fences.segmentClear({x:c.x-dz/n,z:c.z+dx/n},{x:c.x+dz/n,z:c.z-dx/n}),'cannot cross fence '+f.id);}
for(const mode of ['current','expanded']){
 const g=math.graph(scene.blocked,'campus',mode),pupils=mode==='current'?150:300,m=math.createCampus(g,pupils,mode==='current'?0:20);
 assert.equal(m.agents.length,mode==='current'?156:329);assert.equal(m.agents.filter(a=>math.inGarden(g,a)).length,0,'initial crowd stays out of garden');
 const indoor=a=>(g.indoor||[]).some(b=>a.x>b[0]&&a.x<b[2]&&a.z>b[1]&&a.z<b[3]);
 assert(m.agents.filter(indoor).length>=15,'buildings remain occupied initially');
 const before=m.agents.map(a=>[a.x,a.z]);math.activity(m,'break');assert.deepEqual(m.agents.map(a=>[a.x,a.z]),before,'activity does not teleport');
 assert.equal(m.agents.filter(a=>a.gardenVisit).length,5,'only four children and a teacher visit garden');
 assert.equal(m.agents.filter(a=>a.destination&&math.inGarden(g,a.destination)).length,5,'garden has only five destination slots');
 let gardenPeak=0,minIndoor=Infinity;
 const seconds=mode==='current'?60:120;
 for(let tick=0;tick<seconds*20;tick++){
  const prev=m.agents.map(a=>({x:a.x,z:a.z}));math.step(m,.05);
  const bins=new Map();for(const [i,a] of m.agents.entries()){
   assert(g.clear(prev[i],a),'full swept obstacle clearance '+mode+':'+a.id);
   assert(fences.segmentClear(prev[i],a),'no fence crossed '+mode+':'+a.id);
   assert(Math.hypot(a.x-prev[i].x,a.z-prev[i].z)<=.047,'no position jumps');
   assert(!g.blocked(a.x,a.z),'clear resting and walking positions');
   const x=Math.floor(a.x),z=Math.floor(a.z);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const b of bins.get((x+dx)+','+(z+dz))||[])assert(Math.hypot(a.x-b.x,a.z-b.z)>=.51999,'people do not overlap');const key=x+','+z;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(a);
  }
  gardenPeak=Math.max(gardenPeak,m.agents.filter(a=>math.inGarden(g,a)).length);minIndoor=Math.min(minIndoor,m.agents.filter(indoor).length);
 }
 assert(minIndoor>=15,'quiet indoor groups remain');assert.equal(m.agents.filter(a=>a.unreachable).length,0);
 assert(gardenPeak<=5,'only the supervised group enters the garden: '+gardenPeak);
 const moved=m.agents.filter((a,i)=>Math.hypot(a.x-before[i][0],a.z-before[i][1])>2).length;assert(moved>pupils*.4,'substantial useful campus movement');
 console.log({mode,seconds,people:m.agents.length,gardenPeak,minIndoor,moved,shortTrips:m.agents.reduce((n,a)=>n+(a.trip||0),0)});
 for(const activity of ['lesson','lunch','gathering']){const positions=m.agents.map(a=>[a.x,a.z]);math.activity(m,activity);assert.deepEqual(m.agents.map(a=>[a.x,a.z]),positions);assert.equal(m.agents.filter(a=>a.destination&&math.inGarden(g,a.destination)).length,0,activity+' has no garden destinations');}
}
scene.close();
const ui=context.hopeLivingSchool;
assert(ui.applySettings({scenario:'current',pupils:150,visitors:false,zone:'courtyard',density:'reduced',activity:'break',speed:1}));ui.open();
const door=Object.keys(context.hopeDoorControls.getState()).find(k=>k.startsWith('r28-'))||Object.keys(context.hopeDoorControls.getState())[0];context.hopeDoorControls.setStates({[door]:false});
for(const handler of ids.get('hopeLivingPlay').listeners.click||[])handler();
assert.equal(ui.get().playing,false,'changed doors cannot use stale paths');assert.match(ids.get('hopeLivingStatus').textContent,/Doors changed/);
ui.restart();for(const handler of ids.get('hopeLivingPlay').listeners.click||[])handler();assert.equal(ui.get().playing,true,'restart rebuilds routes for changed doors');ui.close();
console.log('PASS: model fences and gates, planted-bed exclusion, reduced garden groups, current/expanded populations, continuous obstacle/person clearance.');
`)(require,__dirname,process);
