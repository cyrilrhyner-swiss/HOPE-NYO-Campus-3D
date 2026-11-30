'use strict';
// Apply after other evacuation controller edits. All replacements are guarded
// and the entire patch is assembled in memory before the canonical file changes.
const fs=require('node:fs'),path=require('node:path');
const file=path.join(__dirname,'../dist/assets/hope-evacuation.js');
let source=fs.readFileSync(file,'utf8');
function replaceOnce(before,after){
 if(source.includes(after))return;
 if(source.split(before).length!==2)throw Error('Evacuation metrics patch expected one match: '+before.slice(0,90));
 source=source.replace(before,after);
}
replaceOnce('function studyResult(model,{allowIncomplete=false}={}){',`// Classroom threshold clearance and assembly are distinct observed milestones.
// Support-area occupants count towards assembly, never classroom clearance.
function evacuationMilestones(model){
 const study=model?.study,rooms=study?.rooms||[],cleared=rooms.filter(r=>r.total>0&&Number.isFinite(r.clearedAt)),unplaced=model?.unplaced||0;
 const classroomsCleared=!unplaced&&rooms.length>0&&cleared.length===rooms.length?Math.max(...cleared.map(r=>r.clearedAt)):null;
 const allAssembled=!unplaced&&model?.agents?.length>0&&model.agents.every(a=>a.done)&&Number.isFinite(study?.lastArrival)?study.lastArrival:null;
 return {classroomsCleared,allAssembled,clearedRooms:cleared.length,totalRooms:rooms.length};
}
function studyResult(model,{allowIncomplete=false}={}){`);
replaceOnce('return {complete,remaining:model.agents.filter(a=>!a.done).length', 'return {complete,classroomsCleared:evacuationMilestones(model).classroomsCleared,remaining:model.agents.filter(a=>!a.done).length');
replaceOnce('studyResult,comparisonSummary};','studyResult,comparisonSummary,evacuationMilestones};');
replaceOnce('#hopeEvacPanel .evacCompare{border-top:', '#hopeEvacPanel .evacMilestones{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:7px 0;padding:9px;background:#edf5f0;border:1px solid #c4d8cc;border-radius:10px}#hopeEvacPanel .evacMilestones>div{min-width:0}#hopeEvacPanel .evacMilestones span{display:block;font-size:11px;line-height:1.3}#hopeEvacPanel .evacMilestones strong{display:block;font-size:16px;line-height:1.4;font-variant-numeric:tabular-nums}#hopeEvacPanel .evacCompare{border-top:');
replaceOnce('<div id="hopeEvacMovement" class="evacMovement" aria-live="off"></div>', '<div class="simMobileQuick evacMilestones" aria-label="Evacuation milestones"><div title="Time when everyone in the selected classrooms has crossed a classroom exit"><span>Classrooms cleared</span><strong id="hopeEvacClassroomsCleared">—</strong></div><div title="Time when every modelled person, including support areas, has reached assembly"><span>All assembled</span><strong id="hopeEvacAllAssembled">—</strong></div></div><div id="hopeEvacMovement" class="evacMovement" aria-live="off"></div>');
replaceOnce("stat('hopeEvacElapsed',Math.round(model.time)+' s');", "stat('hopeEvacElapsed',Math.round(model.time)+' s');\n const milestones=evacuationMilestones(model),milestoneText=time=>time===null?'—':time.toFixed(1)+' s';stat('hopeEvacClassroomsCleared',milestoneText(milestones.classroomsCleared));stat('hopeEvacAllAssembled',milestoneText(milestones.allAssembled));");
replaceOnce("[['95% at assembly',r.time95===null?'—':r.time95.toFixed(1)+' s']", "[['Classrooms cleared',Number.isFinite(r.classroomsCleared)?r.classroomsCleared.toFixed(1)+' s':'Not cleared'],['95% at assembly',r.time95===null?'—':r.time95.toFixed(1)+' s']");
fs.writeFileSync(file,source);
console.log('Evacuation milestones ready: classroom clearance and whole-group assembly.');
