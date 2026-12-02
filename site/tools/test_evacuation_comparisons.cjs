// Uses the existing real-scene VM harness, without its full movement loop.
// Verifies the comparison bookkeeping and public controls; motion clearance is
// independently covered by test_evacuation_occupied/open_space/corners.cjs.
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_evacuation_occupied.cjs'),'utf8').split("require('../dist/assets/hope-evacuation.js');")[0];
new Function('require','__dirname','process',harness+String.raw`
const E=context.HopeEvacuationMath,scene=context.hopeEvacuationScene;
const clean=x=>JSON.parse(JSON.stringify(x));
assert.deepEqual(clean(E.sanitizeSettings({scope:'bad',exits:'bad',count:999,extras:'yes',speed:3,roomCounts:{C1:0,C2:120,bad:NaN,constructor:9}})),{scope:'all',count:100,exits:'both',extras:true,speed:1,roomCounts:{C1:1,C2:100}});
scene.open();const data=scene.data(),existing=scene.existingData();
const base=E.buildCampus(data,existing,{scope:'all',count:48,exits:'both',illustrative:true});assert.equal(base.agents.length,441);assert.equal(base.agents.filter(a=>a.teacher).length,9);
const label=base.plans[0].label;
const custom=E.buildCampus(data,existing,{scope:'all',count:48,roomCounts:{[label]:100},exits:'both',illustrative:true});assert.equal(custom.agents.length,493);assert.equal(custom.agents.filter(a=>a.room===1&&!a.teacher).length,100);assert.equal(custom.agents.filter(a=>a.teacher).length,9);
scene.close();
// Bookkeeping records exact first-arrival times at 50 ms resolution, indoor
// waiting rather than outdoor yielding, and each classroom exit once.
const agents=Array.from({length:20},(_,id)=>({id,room:1,teacher:id===19,x:id,z:0,done:false,blocked:false,outdoors:false,waiting:id<4,homeBounds:{x0:0,x1:25,y0:0,y1:2},exit:id<12?'courtyard':'rear'}));
const m={agents,plans:[],time:0};const settings={scope:'proposal',count:19,exits:'both',extras:false,speed:1};E.beginStudy(m,settings);m.time=1;E.sampleStudy(m);assert.equal(m.study.peakIndoorWaiting,4);agents[0].outdoors=true;m.time=2;E.sampleStudy(m);E.sampleStudy(m);assert.equal(m.study.doorUse.courtyard,1);assert.equal(E.studyResult(m),null);
for(let i=0;i<19;i++){agents[i].done=true;agents[i].outdoors=true;}m.time=12.35;E.sampleStudy(m);assert.equal(m.study.time95,12.35);assert.equal(E.studyResult(m),null);agents[19].done=true;agents[19].outdoors=true;m.time=14.5;E.sampleStudy(m);const result=E.studyResult(m);assert.equal(result.lastArrival,14.5);assert.equal(result.time95,12.35);assert.deepEqual(clean(result.doorUse),{courtyard:12,rear:8});assert.equal(result.peakIndoorWaiting,4);
const same={agents:agents.map(a=>({...a,done:false})),plans:[],time:0};E.beginStudy(same,{...settings,exits:'rear',speed:16});assert.equal(same.study.matchKey,m.study.matchKey,'door choice and playback speed preserve matching starts');same.agents[0].x+=.1;E.beginStudy(same,settings);assert.notEqual(same.study.matchKey,m.study.matchKey,'different starts are explicitly unmatched');m.unplaced=1;assert.equal(E.studyResult(m),null,'unplaced people prevent a completed result');
// Attaching measurement must not alter any movement decision.
const walkers=()=>({time:0,radius:.155,plans:[],agents:[0,1].map((id)=>({id,room:1,x:0,z:id,path:[{x:0,z:id},{x:2+id,z:id}],index:1,done:false,blocked:false,waiting:false,waitSeconds:0}))});
const plain=walkers(),observed=walkers();E.beginStudy(observed,settings);
for(let tick=0;tick<100;tick++){E.step(plain,.05);E.step(observed,.05);assert.equal(JSON.stringify(plain.agents),JSON.stringify(observed.agents),'measurement leaves trajectories unchanged');assert.equal(plain.time,observed.time);}
// Public share settings never start playback. Reset and activity handoff keep
// comparisons in memory; no localStorage or private data is written.
const api=context.hopeEvacuation;
api.applySettings({scope:'proposal',count:1,extras:false,exits:'both',speed:16,roomCounts:{}});api.open();assert.equal(api.get().agents.length,6);assert.equal(api.get().playing,false);assert.equal(api.getSettings().speed,16);
const fire=(id,type='change')=>ids.get(id).listeners[type][0]();
ids.get('hopeEvacPreset').value='school';fire('hopeEvacPreset');assert.equal(api.get().agents.length,309);assert.equal(api.get().agents.filter(a=>!a.teacher).length,300);assert.equal(api.get().playing,false);
ids.get('hopeEvacPreset').value='event';fire('hopeEvacPreset');assert.equal(api.get().agents.length,459);assert.equal(api.get().agents.filter(a=>!a.teacher).length,450);
api.applySettings({scope:'proposal',count:1,roomCounts:{},extras:false,exits:'both',speed:16});
fire('hopeEvacPlay','click');let now=0;for(let i=0;i<2000&&api.get().playing;i++){const tick=tasks.at(-1);tick(now);now+=100;}
assert.equal(api.get().playing,false,'completed run pauses');assert.equal(api.getRuns().length,1,'completed run saved automatically');assert(api.getRuns()[0].lastArrival>0);assert.equal(api.getRuns()[0].matchesCurrent,true);const saved=JSON.stringify(api.getRuns());api.reset();assert.equal(JSON.stringify(api.getRuns()),saved,'reset retains result');api.applySettings({exits:'rear'});assert.equal(api.getRuns().length,1);assert.equal(api.getRuns()[0].matchesCurrent,true,'actual classroom starts match for both and rear choices');api.close();assert.equal(api.getRuns().length,1,'closing retains session results');fire('hopeEvacClearRuns','click');assert.equal(api.getRuns().length,0);
console.log('PASS evacuation population presets, independent room counts, exact comparison metrics, matching starts, completed-run persistence, sanitized shared settings');
`)(require,__dirname,process);
