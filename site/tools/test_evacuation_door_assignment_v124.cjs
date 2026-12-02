'use strict';
// The small-room assignment must preserve the original door quota and starts,
// choose the least extra walking cost for that quota, and keep constrained people.
const assert=require('node:assert/strict');
require('../dist/assets/hope-evacuation.js');
const {rebalanceDoorAssignments}=global.HopeEvacuationMath;
const front={face:'courtyard'},rear={face:'rear'},doors=[front,rear];
for(let seed=0;seed<30;seed++)for(let quota=0;quota<=6;quota++){
 const entries=Array.from({length:6},(_,id)=>({a:{id,x:id,z:seed},costs:[{d:front,cost:(id*7+seed*11)%19},{d:rear,cost:(id*13+seed*3)%23}],door:id<quota?rear:front}));
 const before=entries.map(q=>({a:q.a,costs:q.costs,door:q.door}));
 const teacher={a:{id:100,teacher:true},costs:[{d:front,cost:5},{d:rear,cost:1}],door:front};
 const constrained={a:{id:101},costs:[{d:rear,cost:8}],door:rear};
 const all=[...entries,teacher,constrained];rebalanceDoorAssignments(all,doors);
 assert.equal(entries.filter(q=>q.door===rear).length,quota,'preserve pupil allocation');
 assert.equal(teacher.door,front,'teacher is excluded from pupil swaps');assert.equal(constrained.door,rear,'unavailable route stays unavailable');
 assert(entries.every((q,i)=>q.a===before[i].a&&q.costs===before[i].costs&&all[i]===q),'starts, costs and iteration order stay unchanged');
 const actual=entries.reduce((n,q)=>n+q.costs.find(c=>c.d===q.door).cost,0);let optimum=Infinity;
 for(let mask=0;mask<64;mask++)if(mask.toString(2).replace(/0/g,'').length===quota)optimum=Math.min(optimum,entries.reduce((n,q,i)=>n+q.costs[(mask>>i)&1].cost,0));
 assert.equal(actual,optimum,'minimum route penalty for the unchanged quota');
 const assignment=entries.map(q=>q.door);rebalanceDoorAssignments(all,doors);assert.deepEqual(entries.map(q=>q.door),assignment,'stable when repeated');
}
const ties=[0,1,2,3].map(id=>({a:{id},costs:[{d:front,cost:2},{d:rear,cost:3}],door:id%2?rear:front}));
const before=ties.map(q=>q.door);rebalanceDoorAssignments(ties,doors);assert.deepEqual(ties.map(q=>q.door),before,'no equal-cost swaps');
rebalanceDoorAssignments(ties,[front]);assert.deepEqual(ties.map(q=>q.door),before,'single-door mode unchanged');
console.log('PASS fixed door quotas, least route penalty, constrained routes, teacher exclusion and deterministic ties');
