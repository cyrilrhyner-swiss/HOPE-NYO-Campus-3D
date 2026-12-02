// Uses actual campus geometry and the DOM harness. It checks scenario separation,
// counts, start clearance and share restoration; it does not establish pixel QA.
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_living_campus.cjs'),'utf8').split("const assert=require('node:assert/strict');")[0];
new Function('require','__dirname','process',harness+String.raw`
const assert=require('node:assert/strict');
for(const file of ['hope-geo-reference.js','hope-solar-math.js','hope-sun-simulation.js','hope-construction-timeline.js','hope-evacuation.js','hope-living-school.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const E=context.HopeEvacuationMath,evac=context.hopeEvacuation,scene=context.hopeEvacuationScene;
const fire=(id,type='change')=>{for(const f of ids.get(id).listeners[type]||[])f();};
evac.open();ids.get('hopeEvacPreset').value='current';fire('hopeEvacPreset');
assert.equal(evac.getSettings().scope,'existing');assert.equal(evac.get().agents.filter(a=>!a.teacher).length,150);assert.equal(evac.get().agents.filter(a=>a.teacher).length,6);assert(!evac.get().agents.some(a=>a.blocked),'all current-school starts have a route');assert.equal(evac.get().agents.filter(a=>a.homeBounds&&a.room<=6).length,117);assert(!evac.get().plans.some(p=>/^CL/.test(p.label)),'current school omits proposed classrooms');assert.match(ids.get('hopeEvacScenarioNote').textContent,/Current-school/);
const currentEvac=E.buildCampus(scene.data(),scene.existingData(),{...evac.getSettings(),radius:.155,illustrative:true});E.routeToAssembly(currentEvac,scene.data(),scene.existingData(),scene.outdoorObstacles(),scene.extraGroups());
for(let t=0;t<180&&!currentEvac.agents.every(a=>a.done);t+=.2){E.step(currentEvac,.2);for(const a of currentEvac.agents)assert(currentEvac.outdoorFree(a),'current-school movement stays outside walls and furniture');}
assert.equal(currentEvac.agents.filter(a=>a.done).length,156,'all current-school pupils and teachers reach separate assembly places');
console.log('Current-school assembly: '+currentEvac.time.toFixed(1)+' illustrative seconds, all156 arrived');
ids.get('hopeEvacPreset').value='school';fire('hopeEvacPreset');assert.equal(evac.get().agents.filter(a=>!a.teacher).length,300);assert.equal(evac.get().agents.filter(a=>a.teacher).length,9);assert.match(ids.get('hopeEvacScenarioNote').textContent,/Expansion/);
ids.get('hopeEvacPreset').value='event';fire('hopeEvacPreset');assert.equal(evac.get().agents.filter(a=>!a.teacher).length,450);assert.equal(evac.get().agents.filter(a=>a.teacher).length,9);assert.match(ids.get('hopeEvacScenarioNote').textContent,/Event/);
evac.applySettings({scope:'proposal',count:100,speed:16,extras:false,roomCounts:{}});assert.equal(evac.get().agents.filter(a=>!a.teacher).length,300);assert.equal(evac.getSettings().speed,16);evac.close();
const L=context.HopeLivingSchoolMath,livingScene=context.hopeLivingSchoolScene;livingScene.open();
const current=L.graph(livingScene.blocked,'campus','current');assert.equal(current.indoor.length,6);const m=L.createCampus(current,150,0);assert.equal(m.agents.length,156);assert.equal(m.agents.filter(a=>a.teacher).length,6);assert.equal(livingScene.get().geometry,'current');
for(const a of m.agents)assert(!current.blocked(a.x,a.z),'current-school starts clear the actual existing walls, furniture and trees; the unbuilt footprint is open ground');
L.activity(m,'lesson');for(let i=0;i<10;i++)L.step(m,.2);for(const a of m.agents)assert(!current.blocked(a.x,a.z));
const expanded=L.graph(livingScene.blocked,'campus','expanded');assert.equal(expanded.indoor.length,9);assert.equal(L.createCampus(expanded,300,0).agents.length,309);assert.equal(L.createCampus(expanded,300,20).agents.length,329);livingScene.close();
const api=context.hopeLivingSchool;
assert(api.applySettings({scenario:'current',zone:'campus',pupils:150,visitors:false,activity:'lesson',density:'normal',speed:1}));assert.equal(api.getSettings().scenario,'current');assert.equal(api.get().playing,false);const before=JSON.stringify(api.getSettings());assert.equal(api.applySettings({scenario:'current',pupils:300}),false);assert.equal(JSON.stringify(api.getSettings()),before,'contradictory named scenario rejected atomically');
assert(api.applySettings({zone:'campus',pupils:300,visitors:false}));assert.equal(api.getSettings().scenario,'custom','old links retain expanded-model semantics');
console.log('PASS current/expansion/event separation, actual current-school geometry, child and teacher totals, 100/room and16x retained, paused scenario restoration');
`)(require,__dirname,process);
