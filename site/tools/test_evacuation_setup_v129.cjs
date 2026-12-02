'use strict';
const assert=require('node:assert/strict');require('../dist/assets/hope-evacuation.js');
const M=global.HopeEvacuationMath;
function queue(){let next=0;const tasks=new Map();return {tasks,schedule(fn){tasks.set(++next,fn);return next},unschedule(id){tasks.delete(id)},flush(){const item=tasks.entries().next().value;if(!item)return false;tasks.delete(item[0]);item[1]();return true}}}
let q=queue(),steps=0,ready=0;let job=M.prepareRoutes((function*(){for(let i=0;i<100;i++){steps++;yield 'navigation'}return 123})(),{...q,clock:()=>0,onReady(value){ready=value}});
assert.equal(steps,0,'does not prepare routes on the input-event stack');q.flush();assert.equal(steps,8,'bounded number of generator advances per task');assert.equal(ready,0);job.cancel();assert.equal(q.tasks.size,0);assert.equal(job.get().phase,'cancelled');assert(!q.flush());assert.equal(steps,8);
q=queue();steps=0;let clock=0;job=M.prepareRoutes((function*(){while(steps<100){steps++;yield 'routes'}return 123})(),{...q,clock:()=>clock+=5,onReady(value){ready=value}});q.flush();assert.equal(steps,2,'time budget yields before iteration cap');while(q.flush()){}assert.equal(ready,123);assert.equal(job.get().phase,'ready');assert.equal(q.tasks.size,0);
q=queue();let error;job=M.prepareRoutes((function*(){yield 'routes';throw Error('bad geometry')})(),{...q,clock:()=>0,onError:s=>error=s.error});while(q.flush()){}assert.equal(error,'bad geometry');assert.equal(job.get().phase,'failed');
console.log('PASS asynchronous route job: deferred start, work/time limits, cancel, completion and error.');
