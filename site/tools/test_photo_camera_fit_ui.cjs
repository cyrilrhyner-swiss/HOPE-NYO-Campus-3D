const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ids=new Map();class El{constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.hidden=false;this.disabled=false;this.checked=false;this.textContent='';}set id(v){this._id=v;ids.set(v,this)}get id(){return this._id}setAttribute(k,v){this[k]=v}appendChild(x){this.children.push(x);x.parentNode=this;return x}addEventListener(t,f){(this.listeners[t]??=[]).push(f)}}
const host=new El('details');host.id='v27MoreOptions';const doc={head:new El('head'),createElement:t=>new El(t),getElementById:id=>ids.get(id)};
const base={eye:[1,2,10],yaw:0,el:0,dist:10,fovDeg:70,rollDeg:0},candidate={...base,eye:[2,2,10]},points=Array.from({length:8},(_,i)=>({world:[i,i%2,0],photo:[.1+i*.1,.3+i%2*.2]}));
let state={photoKey:'a',open:true,pose:base,points,aspect:4/3,standard:true},notify=()=>{},backupCount=0,previewCount=0,restoreCount=0,keepCount=0,improve=true;
const bridge={state:()=>structuredClone(state),subscribe:f=>{notify=f},backup:()=>{backupCount++;return true},preview:p=>{previewCount++;state.pose=p;notify();return true},restore:()=>{restoreCount++;state.pose=base;notify()},keep:()=>{keepCount++;notify();return true}};
const math={fit:()=>({pose:candidate,valid:true,warnings:[]}),score:p=>({rms:p.eye[0]===1?.1:improve?.01:.2,max:p.eye[0]===1?.2:improve?.02:.3})};
const root={document:doc,hopeCameraFitBridge:bridge,HopePhotoCameraFit:math,console,JSON,Math,Number,Error};root.globalThis=root;vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/assets/hope-photo-camera-fit-ui.js'),'utf8'),root);
const click=async id=>{assert(!ids.get(id).disabled,id+' disabled');await ids.get(id).listeners.click[0]()};
(async()=>{
 assert.equal(previewCount,0);assert.equal(keepCount,0);await click('hopeCameraFitRun');assert.equal(previewCount,0,'computing candidate leaves camera alone');assert(!ids.get('hopeCameraFitPreview').disabled);await click('hopeCameraFitPreview');assert.equal(backupCount,1);assert.equal(previewCount,1);assert(!ids.get('hopeCameraFitKeep').disabled);await click('hopeCameraFitRestore');assert.equal(restoreCount,1);assert.equal(keepCount,0);
 await click('hopeCameraFitRun');await click('hopeCameraFitPreview');await click('hopeCameraFitKeep');assert.equal(keepCount,1);assert.match(ids.get('hopeCameraFitStatus').textContent,/unsaved/);
 state.pose=base;notify();improve=false;await click('hopeCameraFitRun');assert(ids.get('hopeCameraFitPreview').disabled,'worse candidate cannot preview');improve=true;await click('hopeCameraFitRun');await click('hopeCameraFitPreview');state.photoKey='b';notify();assert(ids.get('hopeCameraFitKeep').disabled,'navigation invalidates candidate');assert.equal(keepCount,1);
 state.points=points.slice(0,7);notify();assert(ids.get('hopeCameraFitRun').disabled,'at least eight pairs');state.open=false;notify();assert(ids.get('hopeCameraFitPanel').hidden);
 console.log('PASS: candidate-only calculation, pre-preview backup, explicit draft keep, restore, worse-fit gate and navigation/insufficient-pairs invalidation.');
})().catch(e=>{console.error(e);process.exitCode=1});
