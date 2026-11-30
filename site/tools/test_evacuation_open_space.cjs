// Regressions for the reported outdoor queues, independent of campus geometry.
const assert=require('node:assert/strict');
require('../dist/assets/hope-evacuation.js');
const M=global.HopeEvacuationMath,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function run(name,journeys,limit){
 const agents=journeys.map(([x,z,tx,tz,guides=[]],id)=>({id,x,z,path:[{x,z},...guides,{x:tx,z:tz}],index:1,assemblyTarget:{x:tx,z:tz},outdoors:true,freeWalking:true,assembly:true,waitSeconds:0,remaining:Math.hypot(tx-x,tz-z)}));
 const model={agents,plans:[],time:0,isOutside:()=>true,clearOutside:()=>true,outdoorClear:()=>true,startOutdoor(){},repathOutdoor(){}};
 const samples=new Map(agents.map(a=>[a.id,{x:a.x,z:a.z,slow:0}]));let longestSlow=0;
 for(let tick=0;tick<limit*20&&!agents.every(a=>a.done);tick++){
  M.step(model,.05);
  for(let i=0;i<agents.length;i++)for(let j=0;j<i;j++)assert(dist(agents[i],agents[j])>=.2148,name+': overlapping people');
  if(tick%20===19)for(const a of agents){const last=samples.get(a.id);last.slow=!a.done&&dist(a,a.assemblyTarget)>1&&dist(a,last)<.15?last.slow+1:0;longestSlow=Math.max(longestSlow,last.slow);last.x=a.x;last.z=a.z;}
 }
 assert(agents.every(a=>a.done),name+': all people must reach their separate destinations');
 assert(Math.max(...agents.map(a=>a.maxOutdoorWait||0))<1,name+': no long stationary outdoor queue');
 assert(longestSlow<3,name+': no repeated sidestepping in one spot');
 console.log(name,{people:agents.length,time:+model.time.toFixed(2),longestWait:Math.max(...agents.map(a=>a.maxOutdoorWait||0)),longestSlow});
}
run('Two people meeting head-on',[[-3,0,3,0],[3,0,-3,0]],12);
const crossing=[];
for(let row=0;row<4;row++)for(let col=0;col<4;col++){
 const offset=(col-1.5)*.6,edge=8+row*.4;
 crossing.push([-edge,offset,edge,offset],[edge,offset,-edge,offset],[offset,-edge,offset,edge],[offset,edge,offset,-edge]);
}
run('Four crossing crowds with open space',crossing,45);
const assembled=[];
for(let x=-2;x<=2;x+=.6)for(let z=-2;z<=2;z+=.6)assembled.push([x,z,x,z]);
run('Pass an assembled group',[[-6,0,6,0],[6,0,-6,0],...assembled],25);

run('An occupied route guide must be bypassed',[[-.3,0,3,0,[{x:0,z:0}]],[0,0,0,0]],8);
