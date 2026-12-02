'use strict';
// Actual current geometry and identical starts, compared with the shipped v123 core.
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_evacuation_occupied.cjs'),'utf8').split("require('../dist/assets/hope-evacuation.js');")[0];
new Function('require','__dirname','process',harness+String.raw`
require('../dist/assets/hope-evacuation-v123.js');const baseline=global.HopeEvacuationMath;
require('../dist/assets/hope-evacuation.js');const updated=global.HopeEvacuationMath;
const scene=context.hopeEvacuationScene;scene.open();scene.setExits('both','proposal');
const data=scene.data(),existing=scene.existingData(),barriers=scene.outdoorObstacles(),extras=scene.extraGroups();
for(const count of [48,100]){
 const settings={scope:'proposal',count,exits:'both',illustrative:true};
 const make=E=>{const m=E.buildCampus(data,existing,settings);E.routeToAssembly(m,data,existing,barriers,extras);return m;};
 const old=make(baseline),next=make(updated);
 const starts=m=>m.agents.map(a=>[a.id,a.room,!!a.teacher,a.x,a.z,a.seated,a.seatYaw]);
 const quotas=m=>m.plans.map(p=>['courtyard','rear'].map(face=>m.agents.filter(a=>a.room===p.room&&!a.teacher&&a.exit===face).length));
 assert.deepEqual(starts(next),starts(old),'same exact classroom and support starts');assert.deepEqual(quotas(next),quotas(old),'same modest front/rear split');
 const simulate=(E,m)=>{let clearedAt=null;while(m.time<300&&!m.agents.every(a=>a.done||a.blocked)){E.step(m,.05);if(clearedAt===null&&m.agents.filter(a=>a.homeBounds&&!a.teacher).every(a=>m.isOutside(a)))clearedAt=m.time;}
  assert(m.agents.every(a=>a.done&&!a.blocked),'everyone completes');return {childrenClear:+clearedAt.toFixed(2),last:+m.time.toFixed(2)};};
 const before=simulate(baseline,old),after=simulate(updated,next);
 assert(after.childrenClear<before.childrenClear-.5,'proposed-room pupil clearance improves by more than one model tick');
 assert(after.last<=before.last+.05,'assembly does not become slower in the matched proposal scenario');
 console.log(JSON.stringify({count,quotas:quotas(next),before,after}));
}
scene.close();
`)(require,__dirname,process);
