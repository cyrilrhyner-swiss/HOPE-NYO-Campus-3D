'use strict';
const fs = require('node:fs');
const harness = fs.readFileSync(__dirname + '/test_a1_cpu_wall_depth.cjs', 'utf8').split("const assert=require('node:assert/strict')")[0];
new Function('require', '__dirname', 'process', harness + String.raw`
const assert = require('node:assert/strict');
const a=context.__audit, intro=context.hopeConstructionIntroScene, timeline=context.hopeConstructionTimeline;
const copy=o=>JSON.parse(JSON.stringify(o)), project=()=>context.hopePlanningOptions.getState().selected;
const campus=()=>a.meshes.filter(m=>m.v33PlanVariant==='B'||m.hopeConstructionTemporary).filter(a.canRender).map(m=>m.id);
const stages=[0,8,11,15,20,26,32,41,50,54,58,63,68,80,88,94,100];
const wall=a.meshes.find(m=>m.id==='V33-PLAN-B-R28-WALL-0'),roof=a.meshes.find(m=>m.v33PlanVariant==='B'&&m.roof&&timeline.getMeshPhase(m.id)==='roof'&&!m.hidden&&!m.r28Retired);
assert(wall&&roof);
const expected=new Map();
timeline.open();timeline.setCutaway(false);
for(const p of stages){timeline.setProgress(p);expected.set(p,campus());}
timeline.close();timeline.setProgress(73);timeline.setCutaway(true);
context.hopePlanningOptions.setOption('B');
const view=copy(a.view()), finished=campus(), clocks=()=>copy(context.HopeRainModel.getAnimationState());
const {physicalRoofs,roofSamples,...clock}=clocks();
let notifications=0;timeline.subscribe(()=>notifications++);
assert(intro.start());assert(!intro.start());assert.equal(project(),'existing');
assert.equal(campus().length,0,'existing hold has no proposal or construction markers');
assert(!timeline.isPhysicalRoofInstalled(roof));assert.equal(timeline.get().open,false);
const expectedView=copy(view);
for(const p of stages){
 assert(intro.progress(p));assert.deepEqual(campus(),expected.get(p),'actual phase meshes at '+p);
 assert.deepEqual(copy(a.view()),expectedView,'camera and settings retained during '+p);
 assert.equal(timeline.getCutHeight(wall),p>=32&&p<50?(p-32)/18*4.45:null);
 assert.equal(timeline.isPhysicalRoofInstalled(roof),p>=58);
}
assert(intro.finish());assert(!intro.finish());assert.equal(project(),'B');assert.deepEqual(campus(),finished);
assert.deepEqual(copy(a.view()),view);assert.equal(timeline.get().progress,73);assert.equal(timeline.get().cutaway,true);
assert.equal(notifications,0,'manual panel and subscribers stay idle');
const {physicalRoofs:afterRoofs,roofSamples:afterSamples,...afterClock}=clocks();assert.deepEqual(afterClock,clock);
context.hopePlanningOptions.setOption('existing');const existing=copy(a.view());
intro.start();intro.progress(41);assert(intro.abort());assert.equal(project(),'existing');assert.deepEqual(copy(a.view()),existing);
intro.start();intro.progress(42);context.hopePlanningOptions.setOption('B');
assert(!intro.get().active);assert(!intro.finish());assert.equal(project(),'B','explicit project selection wins');
intro.start();intro.progress(43);timeline.open();assert(!intro.get().active);assert.equal(timeline.get().progress,73);
assert(!intro.start());timeline.close();assert.equal(project(),'B');
a.openCompare('oct26_a_overview');assert(!intro.start(),'saved photo takes precedence');a.closeCompare();
console.log('PASS landing existing hold, 17 real construction gates and masonry cuts, physical roofs, complete extension, manual isolation, unchanged camera and interruption rollback.');
`)(require, __dirname, process);
