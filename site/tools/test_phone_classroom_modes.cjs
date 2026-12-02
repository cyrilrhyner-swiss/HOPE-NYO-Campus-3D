/* Verify native control ownership, actions and restoration on sheet/viewport changes. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const harness = fs.readFileSync(path.join(__dirname,'test_mobile_experience_dom_v119.cjs'),'utf8');
const start = harness.indexOf('let pending=new Set()'), end = harness.indexOf(';parse(fixture,document.body)');
const fixture = harness.slice(start,end)+';';
const context = vm.createContext({assert});
vm.runInContext(fixture+`
document.createComment=()=>new Element('comment');
class MutationObserver {constructor(fn){this.fn=fn;this.targets=[];observers.push(this)}observe(...args){this.targets.push(args)}}
`, context);
const create = (source) => vm.runInContext(source,context);
create(`
const data = {
 Air:['AirPPM','AirTime','AirOpeningCount','AirLessonStart','AirLessonSeek','AirDeskView','AirOverheadView',
 'AirPreset_closed','AirPreset_one','AirPreset_same','AirPreset_cross','AirOpenAll','AirDoor0','AirDoor1',...Array.from({length:4},(_,i)=>'AirWindow'+i)],
 Evac:['EvacDoorPreviewStatus','EvacArrived','EvacWaiting','EvacElapsed','EvacPreset','EvacExits','EvacSpeed','EvacReset'],
 Living:['LivingActivitySummary','LivingScenario','LivingActivity','LivingZone','LivingRestart'],
 Construction:['ConstructionPhase','ConstructionPercent','ConstructionPrevious','ConstructionNext','ConstructionProgress']
};
const home = new Map();
const stage = document.createElement('main');stage.id='main';document.body.appendChild(stage);
for(const [mode,ids] of Object.entries(data)){
 const panel = document.createElement('section');panel.id='hope'+mode+'Panel';panel.hidden=true;document.body.appendChild(panel);
 for(const id of ids){const row=document.createElement('label'), source=document.createElement('button');source.id='hope'+id;
 panel.appendChild(row);row.appendChild(source);home.set(source,row);}
}
const el=id=>document.getElementById(id);
function show(mode,state='quick'){
 document.body.setAttribute('data-hope-phone-sheet',state);document.body.classList.add('hopePhoneSim');
 for(const key of Object.keys(data))el('hope'+key+'Panel').hidden=key!==mode;
 flush();
}
`);
create(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-phone-classroom-modes.js'),'utf8'));
create(`
assert.equal(document.body.querySelectorAll('.hopePhoneQuickControls').length,4);
show('Air');
const quickAir=el('hopeAirPanel').querySelector('.hopePhoneQuickControls');
for(const id of ['hopeAirLessonStart','hopeAirLessonSeek','hopeAirPPM'])assert(quickAir.contains(el(id)));
let openCalls=0,viewCalls=0;
el('hopeAirDoor0').addEventListener('click',e=>{openCalls++;e.target.setAttribute('aria-pressed','true')});
el('hopeAirDeskView').addEventListener('click',()=>viewCalls++);
const quickAction=(card,id)=>{
 const select=card.querySelectorAll('select').find(s=>s.options.some(o=>o.value===id));
 assert(select,id); select.value=id;select.dispatchEvent({type:'change',bubbles:true});flush();return select;
};
const doorSelect=quickAction(quickAir,'#hopeAirDoor0');
assert.equal(openCalls,1);assert.equal(doorSelect.options[0].textContent,'Rear open');
assert.equal(doorSelect.options[1].textContent,'Close rear door');
quickAction(quickAir,'#hopeAirDeskView');assert.equal(viewCalls,1);
for(const [mode,id] of [['Evac','hopeEvacExits'],['Living','hopeLivingActivity'],['Construction','hopeConstructionProgress']]){
 show(mode);const source=el(id);
 assert(el('hope'+mode+'Panel').querySelector('.hopePhoneQuickControls').contains(source));
 const type=id==='hopeConstructionProgress'?'input':'change';let events=0;
 source.addEventListener(type,()=>events++);source.dispatchEvent({type,bubbles:true});assert.equal(events,1);
 show(mode,'expanded');assert.equal(source.parentElement,home.get(source));assert.equal(el(id),source);
 show(mode);show(mode,'model');assert.equal(source.parentElement,home.get(source));
}
show('Evac');const notice=el('hopeEvacDoorPreviewStatus');
assert(el('hopeEvacPanel').querySelector('.phoneModeStatus').contains(notice));
show('Evac','expanded');assert.equal(notice.parentElement,home.get(notice));
show('Evac','model');assert.equal(notice.parentElement,stage);
document.body.classList.remove('hopePhoneSim');flush();assert.equal(notice.parentElement,home.get(notice));
show('Air');document.body.classList.remove('hopePhoneSim');flush();
for(const [source,parent] of home)assert.equal(source.parentElement,parent,source.id+' restored');
`);
create('globalThis.window={document}');
create(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-simulation-sessions.js'),'utf8'));
create(`
const detect=window.hopeOpeningSimulationMode;
for(const key of Object.keys(data))el('hope'+key+'Panel').hidden=true;
for(const [prefix,mode] of [['Air','airflow'],['Evac','evacuation'],['Living','living'],
 ['Construction','construction'],['Rain','rain'],['Light','lighting'],['Support','support']]){
 const id='hope'+prefix+'Panel',panel=el(id)||document.createElement('section');
 if(!panel.parentNode){panel.id=id;document.body.appendChild(panel);}
 panel.hidden=false;assert.equal(detect(),mode);
 panel.hidden=true;assert.equal(detect(),null);
}
const hub=document.createElement('section'),solar=document.createElement('details');
hub.id='hopeSunPanel';solar.id='hopeSolarControls';document.body.appendChild(hub);hub.appendChild(solar);
assert.equal(detect(),null,'chooser is not an operating sun simulation');
solar.open=true;assert.equal(detect(),'sun');hub.hidden=true;assert.equal(detect(),null);
`);
console.log('PASS four quick-mode panels, native action routing, opening feedback, restored controls on expand/model/desktop');
