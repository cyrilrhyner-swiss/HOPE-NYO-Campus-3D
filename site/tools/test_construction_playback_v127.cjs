'use strict';
// Extend the existing real-controller fixture with short phases and slow frames.
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const file=path.join(__dirname,'test_construction_ui_v65.cjs');
let source=fs.readFileSync(file,'utf8');
const anchor='ui.open();ui.play();ui.destroy();';
if(!source.includes(anchor))throw Error('Construction fixture changed');
source=source.replace(anchor,`
ui.open();ui.pause();root.hopeConstructionTimeline.setProgress(0);
starts.splice(0,starts.length,0,2,4,6,8,100);
phases.splice(0,phases.length,...starts.map((start,index)=>({index,start,end:starts[index+1]??100,name:'Short '+index,description:'Short phase'})));
ui.play(2);tick(10000);tick(11000);assert.equal(ui.get().progress,2,'slow frame stops at next phase');
tick(11250);assert.equal(ui.get().progress,2,'phase stays visible during its short hold');
tick(12000);assert.equal(ui.get().progress,4,'next slow frame cannot skip a phase');
ui.pause();assert.equal(ids.get('hopeConstructionPlay').textContent,'Resume');
const inspect=ids.get('hopeConstructionPauseAtPhase');inspect.checked=true;emit(inspect,'change');
ui.play();tick(13000);tick(14000);assert.equal(ui.get().progress,6);assert(!ui.get().playing,'inspection stops at phase boundary');assert.equal(frames.size,0);assert.equal(ids.get('hopeConstructionPlay').textContent,'Resume');
ui.play();tick(15000);tick(16000);assert.equal(ui.get().progress,8,'resume advances to following phase');assert(!ui.get().playing);
root.hopeConstructionTimeline.setProgress(99);ui.play();tick(17000);tick(18000);assert.equal(ui.get().progress,100);assert.equal(ids.get('hopeConstructionPlay').textContent,'Replay');
ids.get('hopeConstructionPlay').click();assert.equal(ui.get().progress,0);assert(ui.get().playing);assert.equal(ui.milestones.summary().completed,1,'playback never changes actual records');
ui.close();assert.equal(frames.size,0);assert.equal(ui.get().pauseAtPhase,true,'inspection preference survives closing');
ui.open();ui.play();ui.destroy();
`);
new Function('require','__dirname',source)(createRequire(file),__dirname);
console.log('PASS v127: short phases survive slow frames, inspection pauses/resumes, replay and milestone isolation.');
