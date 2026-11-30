'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={console,Math,Number,Date,Map,Set,Int32Array,Int16Array,Uint8Array,Uint32Array,Float64Array};
context.window=context;vm.createContext(context);
const source=fs.readFileSync('dist/assets/hope-evacuation.js','utf8');
vm.runInContext(source,context);
const E=context.HopeEvacuationMath,clean=x=>JSON.parse(JSON.stringify(x));
assert.equal(typeof E.evacuationMilestones,'function','apply patch_evac_metrics_v129.cjs before this test');
assert.deepEqual(clean(E.evacuationMilestones(null)),{classroomsCleared:null,allAssembled:null,clearedRooms:0,totalRooms:0});
const model={time:0,plans:[{room:1,label:'C1',bounds:{},obstacles:[]},{room:2,label:'C2',bounds:{},obstacles:[]}],agents:[
 {id:1,room:1,x:0,z:0,exit:'courtyard',teacher:false,done:false,outdoors:false},
 {id:2,room:1,x:1,z:0,exit:'rear',teacher:true,done:false,outdoors:false},
 {id:3,room:2,x:3,z:0,exit:'courtyard',teacher:false,done:false,outdoors:false},
 {id:4,room:102,x:5,z:0,done:false,outdoors:false}
]};
E.beginStudy(model,{count:1,extras:true});
model.time=10;model.agents[0].outdoors=true;model.agents[2].outdoors=true;E.sampleStudy(model);
assert.equal(E.evacuationMilestones(model).classroomsCleared,null,'teacher still inside prevents classroom-clear milestone');
assert.equal(E.evacuationMilestones(model).clearedRooms,1);
model.time=12.45;model.agents[1].outdoors=true;E.sampleStudy(model);
assert.equal(E.evacuationMilestones(model).classroomsCleared,12.45,'last classroom threshold time is separate from assembly');
assert.equal(E.evacuationMilestones(model).allAssembled,null);
model.time=30;for(const a of model.agents.slice(0,3))a.done=true;E.sampleStudy(model);
assert.equal(E.evacuationMilestones(model).allAssembled,null,'support-area arrival remains part of whole-group assembly');
const partial=E.studyResult(model,{allowIncomplete:true});
assert.equal(partial.classroomsCleared,12.45);assert.equal(partial.complete,false);
model.time=42.1;model.agents[3].done=true;E.sampleStudy(model);
const before=JSON.stringify(model),milestones=E.evacuationMilestones(model);
assert.deepEqual(clean(milestones),{classroomsCleared:12.45,allAssembled:42.1,clearedRooms:2,totalRooms:2});
assert.equal(JSON.stringify(model),before,'reading milestones cannot move agents or change measurement state');
assert.equal(E.studyResult(model).classroomsCleared,12.45);
assert.equal(E.studyResult(model).lastArrival,42.1);
model.time=60;E.sampleStudy(model);assert.equal(E.evacuationMilestones(model).allAssembled,42.1,'completion time stays at the observed arrival');
model.unplaced=1;assert.equal(E.evacuationMilestones(model).classroomsCleared,null);assert.equal(E.evacuationMilestones(model).allAssembled,null,'unplaced occupants cannot be reported as complete');
model.unplaced=0;model.agents[3].done=false;model.agents[3].blocked=true;assert.equal(E.evacuationMilestones(model).allAssembled,null,'blocked agent prevents assembly completion');
assert.equal(E.evacuationMilestones({agents:[],study:{rooms:[],lastArrival:0}}).allAssembled,null,'empty run is not completion');
assert.match(source,/class="simMobileQuick evacMilestones"/,'milestones remain visible in compact phone controls');
assert.match(source,/stat\('hopeEvacClassroomsCleared',milestoneText\(milestones.classroomsCleared\)\)/);
assert.match(source,/stat\('hopeEvacAllAssembled',milestoneText\(milestones.allAssembled\)\)/);
console.log('PASS evacuation milestones: teachers, separate classroom/assembly timing, support groups, incomplete runs, fixed recorded time, read-only measurement and compact visibility.');
