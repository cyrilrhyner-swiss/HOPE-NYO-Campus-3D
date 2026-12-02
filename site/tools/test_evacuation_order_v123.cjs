// Real campus geometry: exit allocation, teacher order and classroom assembly.
// This is a deterministic model regression, not a browser or egress assessment.
// EVAC_BASELINE=/absolute/module.js prints old-model metrics without v123 checks.
// SCENARIOS=proposal48,all48 selects a subset for a focused iteration.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_evacuation_occupied.cjs'),'utf8').split("require('../dist/assets/hope-evacuation.js');")[0];
new Function('require','__dirname','process',harness+String.raw`
require(process.env.EVAC_BASELINE||path.join(__dirname,'../dist/assets/hope-evacuation.js'));
const E=global.HopeEvacuationMath,scene=context.hopeEvacuationScene;
const baseline=!!process.env.EVAC_BASELINE,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const selected=process.env.SCENARIOS?.split(',');
const scenarios=[
 {name:'proposal48',scope:'proposal',count:48},
 {name:'all48',scope:'all',count:48},
 {name:'proposal100',scope:'proposal',count:100},
 {name:'all100',scope:'all',count:100},
 {name:'current',scope:'existing',count:18,current:true}
].filter(s=>!selected||selected.includes(s.name));
assert(scenarios.length,'at least one requested scenario exists');
scene.open();
for(const scenario of scenarios){
 scene.setExits('both',scenario.scope);
 const data=scene.data(),existing=scene.existingData(),barriers=scene.outdoorObstacles(),extras=scene.extraGroups();
 const roomCounts={};if(scenario.current)existing.slice(0,3).forEach(r=>roomCounts[r.id]=19);
 const settings={scope:scenario.scope,count:scenario.count,roomCounts,exits:'both',illustrative:true,extras:true};
 const model=E.buildCampus(data,existing,settings);
 E.routeToAssembly(model,data,existing,barriers,extras);E.beginStudy(model,settings);
 const classes=new Map(model.plans.map(plan=>[plan.room,model.agents.filter(a=>a.room===plan.room)]));
 const starts=new Map(model.agents.map(a=>[a.id,{x:a.x,z:a.z}]));
 const crossings=new Map(),arrivals=new Map();
 assert.equal(model.unplaced||0,0,scenario.name+': every occupant placed');
 assert.equal(model.agents.filter(a=>a.blocked).length,0,scenario.name+': every start has a route');
 if(scenario.current){assert.equal(model.agents.filter(a=>!a.teacher).length,150);assert.equal(model.agents.length,156);}
 for(const [room,members]of classes){
  assert.equal(members.filter(a=>a.teacher).length,1,scenario.name+': one teacher in room '+room);
  if(!baseline){
   const group=members[0].assemblyGroup;assert(group,scenario.name+': class has an assembly formation');
   assert(members.every(a=>a.assemblyGroup===group),scenario.name+': class shares one formation');
   assert(group.teacherTarget&&Number.isFinite(group.teacherTarget.x)&&Number.isFinite(group.teacherTarget.z),scenario.name+': teacher has a reserved place');
  }
 }
 const assigned=model.plans.map(p=>({room:p.label,front:model.agents.filter(a=>a.room===p.room&&!a.teacher&&a.exit==='courtyard').length,rear:model.agents.filter(a=>a.room===p.room&&!a.teacher&&a.exit==='rear').length}));
 let tick=0;
 while(model.time<300&&!model.agents.every(a=>a.done||a.blocked)){
  E.step(model,.05);tick++;
  for(const a of model.agents){
   if(a.homeBounds&&model.isOutside(a)&&!crossings.has(a.id)){
    crossings.set(a.id,model.time);
    if(!baseline&&a.teacher)assert(classes.get(a.room).filter(b=>!b.teacher).every(b=>model.isOutside(b)),scenario.name+': teacher crossed before a pupil in room '+a.room);
   }
   if(a.done&&!arrivals.has(a.id))arrivals.set(a.id,model.time);
  }
  if(!baseline&&tick===1)for(const a of model.agents.filter(a=>a.teacher)){
   assert(dist(a,starts.get(a.id))<1e-8,scenario.name+': teachers initially let pupils leave');
   assert(a.teacherHolding,scenario.name+': teacher is waiting for the class');
  }
  // Inspect physical spacing and occupied walls/furniture every half second.
  if(tick%10===0){
   const bins=new Map();
   for(const a of model.agents){
    assert(model.outdoorFree(a),scenario.name+': occupant inside a wall or table at '+model.time);
    const x=Math.floor(a.x/.25),z=Math.floor(a.z/.25);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const b of bins.get((x+dx)+','+(z+dz))||[])assert(dist(a,b)>=.2148,scenario.name+': overlapping occupants at '+model.time);
    const key=x+','+z;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(a);
   }
  }
 }
 const unresolved=model.agents.filter(a=>!a.done);
 assert.equal(unresolved.length,0,scenario.name+': everyone assembles; remaining '+JSON.stringify(unresolved.slice(0,5).map(a=>({id:a.id,teacher:a.teacher,x:a.x,z:a.z,goal:a.path[a.index]}))));
 assert(model.agents.every(a=>model.assemblyFree(a)),scenario.name+': assembly avoids walls and planting');
 assert(model.agents.every(a=>a.assemblyTarget&&dist(a,a.assemblyTarget)<1e-6),scenario.name+': everyone reaches their own assigned place');
 const targetKeys=new Set(model.agents.map(a=>a.assemblyTarget.x.toFixed(5)+','+a.assemblyTarget.z.toFixed(5)));
 assert.equal(targetKeys.size,model.agents.length,scenario.name+': no shared assembly position');
 if(!baseline)for(const [room,members]of classes){
  const teacher=members.find(a=>a.teacher),pupils=members.filter(a=>!a.teacher),group=teacher.assemblyGroup;
  assert(crossings.get(teacher.id)>=Math.max(...pupils.map(a=>crossings.get(a.id))),scenario.name+': teacher exits last in room '+room);
  assert(dist(teacher.assemblyTarget,group.teacherTarget)<1e-8,scenario.name+': teacher reaches reserved place');
  if(group.entrySide==='north')assert(teacher.z<Math.min(...pupils.map(a=>a.z)),scenario.name+': teacher stands in front of the north-facing class');
  else if(group.entrySide==='south')assert(teacher.z>Math.max(...pupils.map(a=>a.z)),scenario.name+': teacher stands in front of the south-facing class');
  else assert.fail(scenario.name+': explicit north/south formation approach');
  assert(pupils.every(a=>Number.isInteger(a.assemblyRank)&&a.assemblyRank>=0),scenario.name+': pupil places have an exit-order rank');
  assert.equal(new Set(pupils.map(a=>a.assemblyRank)).size,pupils.length,scenario.name+': distinct assignment ranks');
  const ordered=pupils.slice().sort((a,b)=>a.assemblyRank-b.assemblyRank);
  assert(group.center&&Number.isFinite(group.center.x)&&Number.isFinite(group.center.z),scenario.name+': explicit formation center');
  for(let i=1;i<ordered.length;i++){
   assert(Math.abs(ordered[i].assemblyTarget.z-24.5)+1e-7>=Math.abs(ordered[i-1].assemblyTarget.z-24.5),scenario.name+': early exits fill center before outer places');
   assert(crossings.get(ordered[i].id)+.051>=crossings.get(ordered[i-1].id),scenario.name+': places allocated by actual exit order');
  }
  for(const pupil of pupils){
   const expected=Math.atan2(teacher.x-pupil.x,teacher.z-pupil.z),error=Math.atan2(Math.sin(pupil.assemblyYaw-expected),Math.cos(pupil.assemblyYaw-expected));
   assert(Number.isFinite(pupil.assemblyYaw)&&Math.abs(error)<1e-6,scenario.name+': pupils face their teacher');
  }
  const teacherExpected=Math.atan2(group.center.x-teacher.x,group.center.z-teacher.z),teacherError=Math.atan2(Math.sin(teacher.assemblyYaw-teacherExpected),Math.cos(teacher.assemblyYaw-teacherExpected));
  assert(Number.isFinite(teacher.assemblyYaw)&&Math.abs(teacherError)<1e-6,scenario.name+': teacher faces the class');
 }
 const result=E.studyResult(model);assert(result&&result.complete,scenario.name+': completed study result');
 console.log(JSON.stringify({scenario:scenario.name,baseline,people:model.agents.length,assigned,time95:+result.time95.toFixed(2),last:+result.lastArrival.toFixed(2),lastPupilArrival:+Math.max(...model.agents.filter(a=>!a.teacher).map(a=>arrivals.get(a.id))).toFixed(2),lastClassExit:+Math.max(...crossings.values()).toFixed(2),lastPupilExit:+Math.max(...model.agents.filter(a=>!a.teacher&&a.homeBounds).map(a=>crossings.get(a.id))).toFixed(2),maxOpenWait:Math.max(...model.agents.map(a=>a.maxOpenWait||0)),maxOpenSlow:Math.max(...model.agents.map(a=>a.maxOpenSlow||0))}));
}
scene.close();
`)(require,__dirname,process);
