// Real model/scene/route geometry in the existing DOM harness; no pixel/GPU claim.
// The guarded patch is applied in memory, keeping release-owner index edits serialized.
const fs=require('node:fs'),path=require('node:path');
const {patchHtml}=require('./install-current-geometry-v121.cjs');
const base=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8'),patched=patchHtml(base);
if(patchHtml(patched)!==patched)throw Error('Current geometry patch must be idempotent');
let harness=fs.readFileSync(path.join(__dirname,'test_living_campus.cjs'),'utf8').split("const assert=require('node:assert/strict');")[0];
harness=harness.replace("const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../dist/index.html'),'utf8');",'const html=geometryHTML;');
new Function('require','__dirname','process','geometryHTML',harness+String.raw`
const assert=require('node:assert/strict');
for(const file of ['hope-geo-reference.js','hope-solar-math.js','hope-sun-simulation.js','hope-construction-timeline.js','hope-evacuation.js','hope-living-school.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const audit=context.__audit,evac=context.hopeEvacuationScene,living=context.hopeLivingSchoolScene,L=context.HopeLivingSchoolMath;
const doorState=context.hopeDoorControls.getState();const key=Object.keys(doorState).find(k=>k.startsWith('A-'));context.hopeDoorControls.setStates({[key]:!doorState[key]});
audit.state.proposed=false;audit.setNavigationMode('fly');const before=JSON.stringify(audit.view()),doorsBefore=JSON.stringify(context.hopeDoorControls.getState());
const plan=evac.data().rooms[0],conflict=context.hopeR28Vegetation.getReport().individuals.find(t=>t.candidateConstructionConflict);assert(conflict,'actual plan conflict tree fixture exists');
const hasConflictTree=obstacles=>obstacles.some(b=>b.tree&&conflict.x>=b.x0&&conflict.x<=b.x1&&conflict.z>=b.z0&&conflict.z<=b.z1);
// Mesh wall faces can have zero plan thickness; include a small body clearance.
const solid=(obstacles,x,z)=>obstacles.some(b=>!b.assemblyOnly&&x>b.x0-.01&&x<b.x1+.01&&z>b.z0-.01&&z<b.z1+.01);
evac.open('existing');evac.setExits('both','existing');assert.equal(evac.get().geometry,'current');assert.equal(audit.state.proposed,false);
const currentObstacles=evac.outdoorObstacles();assert(hasConflictTree(currentObstacles),'existing trees remain solid in current-school evacuation');
assert(!audit.meshes.some(o=>o.v33PlanVariant==='B'&&audit.canRender(o)),'proposed geometry is hidden in current-school evacuation');
evac.setExits('both','all');assert.equal(audit.state.proposed,true);const expandedObstacles=evac.outdoorObstacles();assert(!hasConflictTree(expandedObstacles),'construction conflict trunk is passable in expansion view');
const candidates=[];for(let x=plan.x0+.8;x<plan.x1-.5;x+=.4)for(const z of [plan.y0,plan.y1])if(solid(expandedObstacles,x,z)&&!solid(currentObstacles,x,z))candidates.push({x,z});assert(candidates.length,'actual new wall blocks expansion but not current-school evacuation');
const wall=candidates[Math.floor(candidates.length/2)];evac.setGeometry('existing');assert(!solid(evac.outdoorObstacles(),wall.x,wall.z),'switching back clears the unbuilt wall');evac.close();
assert.equal(JSON.stringify(audit.view()),before,'evacuation restores prior layers, camera and navigation');assert.equal(JSON.stringify(context.hopeDoorControls.getState()),doorsBefore,'evacuation restores every prior door');
living.open('current');assert.equal(living.get().geometry,'current');assert.equal(audit.state.proposed,false);
const current=L.graph(living.blocked,'campus','current');assert.equal(current.indoor.length,6);assert.equal(current.doorAprons.length,12,'unbuilt doors have no apron reservations');
assert(living.obstacles().trunks.some(t=>t.x===conflict.x&&t.z===conflict.z),'actual existing conflict tree is retained in Living School');
assert(living.blocked(conflict.x,conflict.z),'actual existing tree trunk blocks current-school movement');
assert(!living.blocked(wall.x,wall.z),'unbuilt wall footprint is open ground');
// Find a short actual route crossing a future wall, with both endpoints on current ground.
const crossing=candidates.map(p=>({a:{x:p.x,z:p.z-.45},b:{x:p.x,z:p.z+.45}})).find(p=>current.clear(p.a,p.b));assert(crossing,'current-school path crosses the unbuilt classroom footprint');
const m=L.createCampus(current,150,0);assert.equal(m.agents.length,156);assert(m.agents.every(a=>!current.blocked(a.x,a.z)),'all current-school starts clear actual walls, furniture and trees');
L.activity(m,'lesson');for(let t=0;t<2;t+=.2){L.step(m,.2);for(const a of m.agents)assert(!current.blocked(a.x,a.z),'current children stay out of actual obstacles');}
const expanded=L.graph(living.blocked,'campus','expanded');assert.equal(living.get().geometry,'expanded');assert.equal(audit.state.proposed,true);assert.equal(expanded.indoor.length,9);assert.equal(expanded.doorAprons.length,18);
assert(living.blocked(wall.x,wall.z),'expanded classroom wall is solid');assert(!expanded.clear(crossing.a,crossing.b),'the same crossing is stopped by the expanded classroom wall');
assert(!living.obstacles().trunks.some(t=>t.x===conflict.x&&t.z===conflict.z),'expanded planning consistently omits faded conflict trunks');
const e=L.createCampus(expanded,300,0);assert.equal(e.agents.length,309);assert(e.agents.every(a=>!expanded.blocked(a.x,a.z)),'all expansion starts clear actual walls and furniture');
living.setScenario('current');assert.equal(audit.state.proposed,false);assert(!living.blocked(wall.x,wall.z));living.close();assert.equal(JSON.stringify(audit.view()),before,'Living School restores prior layers, camera and navigation');assert.equal(JSON.stringify(context.hopeDoorControls.getState()),doorsBefore,'Living School restores every prior door');
console.log('PASS current/expanded actual visibility, wall-crossing routes, preserved existing trees, safe starts/movement, scenario switching and full restoration');
`)(require,__dirname,process,patched);
