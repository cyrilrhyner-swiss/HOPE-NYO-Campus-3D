/* Milestone records represent explicit observations, never animation progress. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../dist/assets/hope-construction-timeline-v118.js'),'utf8'),ctx={};vm.createContext(ctx);vm.runInContext(source,ctx);
const phases=[{id:'foundation',name:'Foundation'},{id:'steel',name:'Steel frame'}],plain=v=>JSON.parse(JSON.stringify(v));
let saved=null,writes=0;const storage={getItem:()=>saved,setItem:(key,value)=>{assert.equal(key,'hope.construction.milestones.v1');saved=value;writes++;}};
const store=ctx.HopeConstructionMilestoneStore.createStore({phases,storage,now:()=> '2026-11-09T12:00:00.000Z'});
assert.equal(writes,0,'opening records does not invent actual progress');assert.deepEqual(plain(store.summary()),{completed:0,total:2});
assert.throws(()=>store.update('foundation',{status:'complete'}),/completion date/);assert.throws(()=>store.update('foundation',{status:'complete',date:'2026-02-30',evidence:'Photo #1'}),/completion date/);assert.equal(writes,0);
store.update('foundation',{status:'started',date:'2026-11-09',evidence:'Excavation started; site photo #1.'});assert.equal(store.summary().completed,0);
store.update('foundation',{status:'complete',date:'2026-11-09',evidence:'Site photo #2 and level check by site supervisor.'});assert.equal(store.summary().completed,1);assert.equal(store.get('foundation').updatedAt,'2026-11-09T12:00:00.000Z');
const reloaded=ctx.HopeConstructionMilestoneStore.createStore({phases,storage});assert.equal(reloaded.get('foundation').status,'complete');
const exported=reloaded.exportObject();exported.records.foundation.evidence='mutated';assert.match(reloaded.get('foundation').evidence,/supervisor/);
assert.throws(()=>reloaded.update('__proto__',{status:'complete'}),/Choose/);assert.throws(()=>reloaded.importJson('{"schema":"other","version":1}'),/compatible/);assert.throws(()=>reloaded.importJson('x'.repeat(1000001)),/smaller/);
assert.equal(reloaded.importJson(JSON.stringify({schema:'hope-construction-milestones',version:1,records:{steel:{status:'complete',date:'2026-11-10',evidence:''},unknown:{status:'complete',date:'2026-11-10',evidence:'Photo #1'}}})),1);
assert.equal(reloaded.get('steel').status,'unconfirmed','import cannot mark complete without evidence');assert.equal(reloaded.summary().completed,1,'unrelated phase import preserves recorded completion');
reloaded.importJson('{"schema":"hope-construction-milestones","version":1,"records":{"__proto__":{"polluted":true}}}');assert.equal({}.polluted,undefined);
const denied=ctx.HopeConstructionMilestoneStore.createStore({phases,storage:{getItem(){throw Error('denied')},setItem(){throw Error('denied')}}});denied.update('steel',{status:'started',evidence:'Work beginning'});assert.equal(denied.status().persistent,false);assert.match(denied.status().error,/Download/);assert.equal(denied.exportObject().records.steel.status,'started');
assert(!JSON.stringify(store.exportObject()).includes('supporter'),'construction evidence has no donor or camera data');
console.log('PASS: explicit dated construction evidence, reload, missing evidence/date, safe import, unknown phases and unavailable storage.');
