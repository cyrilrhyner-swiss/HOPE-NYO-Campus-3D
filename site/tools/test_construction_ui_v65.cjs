// Exercises the actual optional playback controls against a stateful scene adapter.
// DOM mock only: renderer geometry and browser layout are checked separately.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ids=new Map(),all=[],frames=new Map();let frameId=0;
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this.listeners={};this.attrs={};this.dataset={};this.style={};this.hidden=false;this.value='';this.checked=false;this.className='';all.push(this);}
 set id(v){this._id=v;ids.set(v,this)}get id(){return this._id||''}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=v;if(k==='class')this.className=v;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=String(v)}
 set innerHTML(text){for(const m of text.matchAll(/<([\w-]+)\b([^>]*)>/g)){const e=new Element(m[1]);for(const a of m[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g))e.setAttribute(a[1],a[2]||'');this.children.push(e)}}
 appendChild(e){this.children.push(e);return e}insertBefore(e,b){this.children.splice(Math.max(0,this.children.indexOf(b)),0,e);return e}remove(){this.removed=true}focus(){this.focused=true}
 querySelector(q){return this.children.find(e=>e.tagName===q)||null}querySelectorAll(q){const key=q.match(/^\[data-([^\]]+)\]$/)?.[1];if(!key)return[];const prop=key.replace(/-([a-z])/g,(_,x)=>x.toUpperCase());return this.children.filter(e=>e.dataset[prop]!==undefined)}
 addEventListener(type,fn,opt){(this.listeners[type]||=[]).push({fn,opt})}removeEventListener(type,fn){this.listeners[type]=(this.listeners[type]||[]).filter(x=>x.fn!==fn)}
 closest(){return this}
 click(){emit(this,'click')}
}
function emit(node,type,extra={}){const e={target:node,defaultPrevented:false,stopped:false,preventDefault(){this.defaultPrevented=true},stopPropagation(){this.stopped=true},stopImmediatePropagation(){this.immediate=true;this.stopped=true},...extra};for(const {fn}of node.listeners[type]||[]){fn(e);if(e.immediate)break}return e}
const root=new Element(),doc=new Element();root.document=doc;doc.head=new Element();doc.body=new Element();doc.createElement=t=>new Element(t);doc.getElementById=id=>ids.get(id)||null;doc.hidden=false;
const solarPanel=new Element();solarPanel.id='hopeSunPanel';solarPanel.appendChild(new Element('h3'));
const photoTab=new Element('button');photoTab.dataset.workspace='compare';doc.querySelectorAll=q=>q==='[data-workspace]'?[photoTab]:[];
for(const id of ['hopeSimulationsButton','hopeRainButton','hopeLightButton','compareTool','learnPhotos','v8Photos','closeCompare']){const e=new Element('button');e.id=id}
let solarCloses=0,toolbarCloses=0;root.hopeSunSimulation={close:()=>solarCloses++};root.hopeSimulationToolbar={close:()=>toolbarCloses++};
root.requestAnimationFrame=fn=>{frames.set(++frameId,fn);return frameId};root.cancelAnimationFrame=id=>frames.delete(id);root.window=root;root.globalThis=root;root.console=console;
const starts=[0,8,20,32,50,68,80,88,100],phases=starts.map((start,index)=>({index,start,end:starts[index+1]??100,name:'Phase '+index,description:'Short phase '+index}));
let state={open:false,progress:0,cutaway:false,camera:'aerial',priorPhotoOpen:false},observers=new Set(),calls=[],failCamera=false;
const get=()=>{const index=starts.findLastIndex(v=>v<=state.progress);return Object.freeze({...state,phaseIndex:index,phaseName:phases[index].name,phaseDescription:phases[index].description,phases})};
const update=(method,patch)=>{calls.push(method);Object.assign(state,patch);const s=get();for(const fn of observers)fn(s);return s};
root.hopeConstructionTimeline={get,projectSupportAnchor:()=>({x:50,y:40,z:3}),open:()=>update('open',{open:true}),close:()=>update('close',{open:false}),setProgress:v=>update('progress',{progress:Math.max(0,Math.min(100,v))}),setCutaway:v=>update('cutaway',{cutaway:!!v}),setCamera:v=>{if(failCamera)throw Error('Camera unavailable');return update('camera',{camera:v})},setSupportInscription:(name,company,on)=>{state.inscription={name,company,on}},subscribe(fn){observers.add(fn);return()=>observers.delete(fn)}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-construction-timeline.js'),'utf8'),root);
const ui=root.hopeConstructionControls;assert(ui);assert.equal(ids.get('hopeConstructionPanel').hidden,true);assert.equal(frames.size,0);assert(Object.isFrozen(ui.get()));
ids.get('hopeConstructionStart').click();assert(ui.get().open);assert.equal(solarCloses,1);assert.equal(toolbarCloses,1);assert.equal(ids.get('hopeConstructionPanel').hidden,false);
ui.play();assert(ui.get().playing);assert.equal(frames.size,1);
function tick(now){const batch=[...frames.values()];frames.clear();batch.forEach(fn=>fn(now))}
tick(1000);tick(1100);assert.equal(ui.get().progress,0,'updates throttled while retaining frame ownership');tick(1250);assert.equal(ui.get().progress,1.25);
const slider=ids.get('hopeConstructionProgress');slider.value='42.5';emit(slider,'input');assert.equal(ui.get().progress,42.5,'slider value survives pause/render sync');assert(!ui.get().playing);assert.equal(frames.size,0);
ids.get('hopeConstructionPrevious').click();assert.equal(ui.get().progress,32);ids.get('hopeConstructionNext').click();assert.equal(ui.get().progress,50);
const speed=ids.get('hopeConstructionSpeed');speed.value='2';emit(speed,'change');assert.equal(ui.get().speed,2);
root.hopeConstructionTimeline.setProgress(99);ui.play();tick(2000);tick(2250);assert.equal(ui.get().progress,100);assert(!ui.get().playing);assert.equal(frames.size,0,'complete cancels its scheduled next frame');assert.equal(ids.get('hopeConstructionNext').disabled,true);
const enabled=ids.get('hopeConstructionSupportEnabled');enabled.checked=true;emit(enabled,'input');assert.equal(state.inscription.on,true,'wall inscription enabled at completion');const name=ids.get('hopeConstructionSupportName');name.value='<Your Name>';emit(name,'input');assert.equal(state.inscription.name,'<Your Name>');enabled.checked=false;emit(enabled,'input');assert.equal(state.inscription.on,false,'wall inscription optional');assert(!ids.has('hopeConstructionSupportSign'),'no floating label is created');
assert.equal(ui.milestones.summary().completed,0,'the finished animation records no completed work');
const recordState=ids.get('hopeConstructionRecordState'),recordDate=ids.get('hopeConstructionRecordDate'),recordEvidence=ids.get('hopeConstructionRecordEvidence');
recordState.value='complete';ids.get('hopeConstructionRecordSave').click();assert.match(ids.get('hopeConstructionRecordNotice').textContent,/completion date/);assert.equal(ui.milestones.summary().completed,0);
recordDate.value='2026-11-09';recordEvidence.value='Site photo 2026-11-09 and supervisor report.';ids.get('hopeConstructionRecordSave').click();assert.equal(ui.milestones.summary().completed,1);assert.match(ids.get('hopeConstructionRecordSummary').textContent,/1 \/ 9/);assert.equal(ui.get().progress,100,'saving actual work does not move the animation');
ui.play();assert.equal(ui.get().progress,0,'play from complete restarts sequence');assert.equal(frames.size,1);doc.hidden=true;emit(doc,'visibilitychange');assert(!ui.get().playing);assert.equal(frames.size,0);doc.hidden=false;
const cut=ids.get('hopeConstructionCutaway');cut.checked=true;emit(cut,'change');assert(ui.get().cutaway);
const panel=ids.get('hopeConstructionPanel'),camera=panel.children.find(e=>e.dataset.constructionCamera==='interior');emit(panel,'click',{target:camera});assert.equal(ui.get().camera,'interior');
const complete=panel.children.find(e=>e.dataset.constructionEnd==='100');emit(panel,'click',{target:complete});assert.equal(ui.get().progress,100);
for(const id of ['hopeRainButton','hopeLightButton','hopeSimulationsButton','learnPhotos']){ui.open();ui.play();ids.get(id).click();assert(!ui.get().open,id+' returns scene before handoff');assert.equal(frames.size,0)}
ui.open();ui.play();root.hopeConstructionTimeline.close();assert.equal(ids.get('hopeConstructionPanel').hidden,true);assert.equal(frames.size,0,'external engine close stops playback');
state.priorPhotoOpen=true;ui.open();const handoff=emit(photoTab,'click');assert(!ui.get().open);assert(handoff.defaultPrevented&&handoff.immediate,'restored open Photos panel is not immediately toggled closed');let photosClosed=0;ids.get('closeCompare').addEventListener('click',()=>photosClosed++);ui.open();ids.get('hopeRainButton').click();assert.equal(photosClosed,1,'leave restored Photos before opening another simulation panel');state.priorPhotoOpen=false;
ui.open();const ordinary=emit(ids.get('compareTool'),'click');assert(!ordinary.defaultPrevented,'ordinary Photos toggle proceeds after restore');
ui.open();ui.play();failCamera=true;emit(panel,'click',{target:camera});assert.equal(frames.size,0);assert.equal(ids.get('hopeConstructionMessage').hidden,false);assert.match(ids.get('hopeConstructionMessage').textContent,/Camera unavailable/);failCamera=false;
const key=emit(panel,'keydown',{key:'w'});assert(key.stopped,'panel keys do not reach scene navigation');
const released=emit(panel,'keyup',{key:'w'});assert(!released.stopped,'releasing a held movement key still reaches scene cleanup');
ui.open();ui.play();const escape=emit(root,'keydown',{key:'Escape'});assert(escape.defaultPrevented);assert(!ui.get().open);assert.equal(frames.size,0);
ui.open();ui.play();
const phaseJump=ids.get('hopeConstructionPhaseJump');phaseJump.value='3';emit(phaseJump,'change');
assert.equal(ui.get().progress,32,'named phase selector jumps to the real engine boundary');assert.equal(ui.get().playing,false);
ui.openDiary();assert.equal(ids.get('hopeConstructionDiary').open,true);assert.equal(ui.get().open,true);
assert.equal(ui.diaryRecords().length,1,'diary shows explicit observations only');
ids.get('hopeConstructionDiaryAdd').click();assert.equal(ids.get('hopeConstructionRecordPhase').value,'phase-3-phase-3');
recordState.value='started';recordDate.value='2026-12-01';recordEvidence.value='<img src=x onerror=alert(1)> Site photo 4';ids.get('hopeConstructionRecordSave').click();
assert.equal(ui.diaryRecords().length,2);assert.equal(ui.diaryRecords()[0].date,'2026-12-01','newest observations sort first');
assert.equal(ui.diaryRecords()[0].evidence,'<img src=x onerror=alert(1)> Site photo 4','evidence stays text');
assert.equal(ui.milestones.summary().completed,1,'a diary observation does not imply completion');
for(let i=0;i<3;i++){ui.open();ui.play();ui.close();assert.equal(frames.size,0)}
ui.open();ui.play();ui.destroy();assert.equal(frames.size,0);assert.equal(observers.size,0);assert(ids.get('hopeConstructionPanel').removed);assert.equal((ids.get('hopeRainButton').listeners.click||[]).length,0,'listeners cleaned up');
console.log('PASS: construction controls, phase navigation, throttled playback, slider sync, completion, handoffs, visibility, error state and cleanup. DOM mock; no renderer/layout claim.');
