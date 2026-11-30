// Whole outdoor planner, with solid building corners and groups arriving early.
const assert=require('node:assert/strict');
require('../dist/assets/hope-evacuation.js');
const M=global.HopeEvacuationMath,distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function group(x,z,count){return Array.from({length:count},(_,i)=>({x:x+(i%4)*.5,z:z+Math.floor(i/4)*.5}));}
function run(name,barriers,starts,limit){
 const model={agents:[],plans:[],time:0};
 M.routeToAssembly(model,{rooms:[]},[],barriers,starts.map((points,group)=>({group,label:'Outdoor group '+group,count:points.length,starts:points,x0:-15,x1:65,z0:-5,z1:70})));
 assert.equal(model.unplaced||0,0,'all starting positions are reachable');
 assert.equal(model.agents.length,starts.reduce((n,g)=>n+g.length,0));
 for(let tick=0;tick<limit*20&&!model.agents.every(a=>a.done);tick++){
  const before=model.agents.map(a=>({x:a.x,z:a.z}));M.step(model,.05);
  for(let i=0;i<model.agents.length;i++){
   const a=model.agents[i];assert(model.outdoorClear(before[i],a),name+': swept corner clearance');
   assert(model.outdoorFree(a),name+': person clear of building');
   for(let j=0;j<i;j++)assert(distance(a,model.agents[j])>=.2148,name+': people remain separate');
  }
 }
 assert(model.agents.every(a=>a.done),name+': everyone reaches assembly');
 assert(model.agents.every(a=>distance(a,a.assemblyTarget)<1e-6),name+': separate final positions');
 const longestWait=Math.max(...model.agents.map(a=>a.maxOutdoorWait||0)),openWait=Math.max(...model.agents.map(a=>a.maxOpenWait||0)),slow=Math.max(...model.agents.map(a=>a.maxOpenSlow||0));
 assert(openWait<1.5,name+': no sustained queues on open ground');assert(slow<3,name+': no repeated sidestepping in place');
 console.log(name,{people:model.agents.length,time:+model.time.toFixed(2),longestWait,openWait,slow});
}
run('Turn around a building corner',[
 {x0:4,x1:16,z0:10,z1:24}
],[group(-4,16,24),group(22,2,24),group(53,16,24)],100);
run('Two corners and early assembly arrivals',[
 {x0:4,x1:16,z0:8,z1:24},{x0:4,x1:24,z0:8,z1:10}
],[group(-5,16,24),group(19,1,24),group(52,21,24),group(26,37,24)],100);
