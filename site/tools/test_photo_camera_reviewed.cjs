// Reviewed camera integration regression: executes real model and inline JS in Node.
// No browser/GPU, pixel correctness, CSS layout or accessibility rendering claim.
const fs=require('fs'),vm=require('vm'),path=require('path');const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../dist/index.html'),'utf8');
const ctx2d=new Proxy({measureText:s=>({width:String(s).length*8}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>k in o?o[k]:(()=>{})});
const ids=new Map(),els=[];let document;
class El{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.style={getPropertyValue:()=>'',setProperty(){},removeProperty(){}};this.attrs={};this.dataset={};this.children=[];this.listeners={};this.hidden=false;this.value='';this.textContent='';this.checked=false;this.width=1200;this.height=800;this.clientWidth=1200;this.clientHeight=800;this.scrollTop=0;this.className='';this.classList={add(){},remove(){},toggle(){},contains:()=>false};els.push(this);}
 set id(v){this.attrs.id=v;ids.set(v,this)}get id(){return this.attrs.id||''}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=v;if(k==='value')this.value=v;if(k==='class')this.className=v;if(k==='hidden')this.hidden=true;if(k==='checked')this.checked=true;if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=String(v)}
 getAttribute(k){return this.attrs[k]??null}removeAttribute(k){delete this.attrs[k]}
 set innerHTML(h){this._html=h;parse(h,this)}get innerHTML(){return this._html||''}
 get options(){return this.children.filter(e=>e.tagName==='OPTION')}get selectedOptions(){return this.options.filter(e=>e.value===this.value)}
 get lastChild(){return this.children.at(-1)}get firstChild(){return this.children[0]}
 get outerHTML(){return this._html||''}
 insertAdjacentHTML(where,h){parse(h,this)}
 appendChild(e){this.children.push(e);e.parentNode=this;e.parentElement=this;return e}append(...a){a.forEach(e=>typeof e==='object'&&this.appendChild(e))}prepend(e){return this.appendChild(e)}insertBefore(e){return this.appendChild(e)}replaceChildren(...a){this.children=[];this.append(...a)}
 querySelector(q){return query(q)[0]||new El('span')}querySelectorAll(q){return query(q)}
 addEventListener(t,f,capture){f.__capture=capture===true;(this.listeners[t]||=[]).push(f)}removeEventListener(){}dispatchEvent(){return true}
 before(){}after(){}insertAdjacentElement(where,e){return this.appendChild(e)}
 closest(){return this.parentElement||new El('label')}remove(){}focus(){document.activeElement=this}click(){}blur(){}scrollIntoView(){}setPointerCapture(){}releasePointerCapture(){}
 getBoundingClientRect(){return {left:0,top:0,right:1200,bottom:800,width:1200,height:800}}
 getContext(t){return t==='2d'?ctx2d:null}toDataURL(){return 'data:image/png;base64,'}
}
function parse(h,parent){for(const m of h.matchAll(/<([a-z0-9]+)\b([^>]*)>/gi)){let e=new El(m[1]);for(const a of m[2].matchAll(/([\w-]+)(?:="([^"]*)"|='([^']*)')?/g))e.setAttribute(a[1],a[2]||a[3]||'');if(parent)parent.appendChild(e)}for(const m of h.matchAll(/<script\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/script>/gi)){if(ids.has(m[1]))ids.get(m[1]).textContent=m[2]}}
function query(q){if(q.includes(' '))q=q.split(/\s+/).at(-1);if(q.startsWith('#'))return ids.has(q.slice(1))?[ids.get(q.slice(1))]:[];if(q.startsWith('[')){let m=q.match(/^\[([^=\]]+)(?:=["']?([^"'\]]+)["']?)?\]$/);if(m)return els.filter(e=>m[2]===undefined?Object.hasOwn(e.attrs,m[1]):e.attrs[m[1]]===m[2]);}if(q.startsWith('.'))return els.filter(e=>e.className.split(' ').includes(q.slice(1)));return []}
document={getElementById:id=>ids.get(id)||null,createElement:t=>new El(t),createTextNode:t=>Object.assign(new El('text'),{textContent:t}),querySelector:q=>query(q)[0]||null,querySelectorAll:query,addEventListener(){},removeEventListener(){},dispatchEvent(){},baseURI:'https://example.test/',body:new El('body'),head:new El('head'),documentElement:new El('html'),readyState:'complete',fullscreenElement:null};parse(html,document.body);document.documentElement._html=html;
const windowEvents=new Map();const localStorage={getItem:()=>null,setItem(){},removeItem(){}};let tasks=[];let context={console,document,localStorage,sessionStorage:localStorage,navigator:{userAgent:'Node test',maxTouchPoints:0},location:{href:'https://example.test/',origin:'https://example.test',protocol:'https:'},performance:{now:()=>1},atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64'),TextDecoder,TextEncoder,URL,URLSearchParams,Blob,Float32Array,Uint8Array,Uint32Array,Float64Array,ArrayBuffer,Math,Date,Map,Set,Number,requestAnimationFrame:f=>{tasks.push(f);return tasks.length},cancelAnimationFrame(){},setTimeout(){return 1},clearTimeout(){},setInterval(){return 1},clearInterval(){},Image:class{set src(v){this._src=v}addEventListener(){}},CustomEvent:class{constructor(type,init){this.type=type;Object.assign(this,init)}},ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}},devicePixelRatio:1,innerWidth:1200,innerHeight:800,matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(t,f){if(!windowEvents.has(t))windowEvents.set(t,[]);windowEvents.get(t).push(f)},removeEventListener(){},dispatchEvent(e){for(const f of windowEvents.get(e.type)||[])f(e);return true},getComputedStyle:()=>({display:'block',getPropertyValue:()=>''}),confirm:()=>false,alert(){}};context.window=context;context.globalThis=context;vm.createContext(context);
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!m[1].includes('application/json')).map(require('./model-script-source.cjs'));
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function drawCpu()')?scripts[i].replace('window.HopeRainUI.init({','window.__rainInit=window.HopeRainUI.init;window.HopeRainUI.init=api=>{window.__rainApi=api;window.__rainInit(api)};window.HopeRainUI.init({').replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={draft:notes=>{document.getElementById("v15Notes").value=notes;v15LensFov+=1;v15RememberDraft()},calibration:v15CalibrationAPI,embedded:v15Embedded,historicalReview:key=>v21OriginalCameraRecords[key],restartPublished:storage=>createV15CalibrationStore({photoMeta:v15PhotoMeta,embedded:v15Embedded,published:v15Published,storage}),meshes,canRender,state,section,nav,goView,walkBlocked,cutPolyWorld,hopeConstructionClipHeight,special:()=>JSON.stringify({v14FurnitureView,v17FurnitureReviewRoofs,v26ToiletReviewPrior,v26KitchenReviewState,v31TeacherReviewState}),setNavigationMode,openCompare,closeCompare,v15Store,v15Drafts,view:()=>({cam:JSON.parse(JSON.stringify(cam)),dest:JSON.parse(JSON.stringify(dest)),savedOrbit:JSON.parse(JSON.stringify(savedOrbit)),activeCameraKey,currentPhoto,fov:v15LensFov,roll:v15LensRoll,v8Only,compareOpen:!comparePanel.hidden,section:JSON.parse(JSON.stringify(section)),state:JSON.parse(JSON.stringify(state)),nav:{mode:nav.mode,eye:[...nav.eye],speed:nav.speed}})};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');





const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
for(const file of ['hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-final-camera.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const bridge=context.hopeCameraFitBridge,review=context.v21CameraReviewAPI;
assert.equal(typeof bridge.registerReviewed,'function','source bridge exposes reviewed default registration');
const keys=Object.keys(context.hopePhotoFitPilots).filter(k=>
 context.hopePhotoFitPilots[k].reviewed===true&&a.v15Store.getSaved(k)&&review.getStatus(k)
),key='oct26_a_overview',customKey='oct26_a_oblique';
assert(keys.includes(key)&&keys.includes(customKey));
const original=Object.fromEntries(keys.map(k=>[k,plain(a.v15Store.getSaved(k))]));
const pilot=plain(context.hopePhotoFitPilots[key]);
const posesEqual=(x,y)=>{for(let i=0;i<3;i++)assert(Math.abs(x.eye[i]-y.eye[i])<1e-7,'eye '+i);for(const k of ['yaw','el','dist','fovDeg','rollDeg'])assert(Math.abs(x[k]-y[k])<1e-7,k);};
const saved=()=>plain(a.v15Store.exportObject()).views,drafts=()=>plain([...a.v15Drafts]);
const untouched=saved();
const meshes=a.meshes.map(o=>({o,raw:o.raw,hidden:o.hidden}));
const publishedBundle=JSON.parse(html.match(/<script id="hopePhotoPublishedCalibrationData" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const historicalReview=key=>plain(a.historicalReview(key));

// Unsafe/unreviewed evidence cannot install a default; only reviewed+source-matched
// entries from the matching photo are accepted.
const rejects=[{...pilot,reviewed:false},{...pilot,reviewed:true,photoSha256:'0'.repeat(64)},{...pilot,reviewed:true,candidatePose:{...pilot.candidatePose,fovDeg:200}},{...pilot,reviewed:true,candidatePose:{...pilot.candidatePose,eye:[0,NaN,0]}}];
for(const entry of rejects){bridge.registerReviewed({[key]:entry});assert(!review.getStatus(key).hasSuggestion,'invalid or unreviewed input ignored');}

context.hopePhotoFitPilots=plain(context.hopePhotoFitPilots);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-camera-reviewed.js'),'utf8'),context);
assert.deepEqual(saved(),untouched,'installing camera defaults does not rewrite any stored records');
for(const m of meshes){assert.equal(m.o.raw,m.raw,'registering a default does not modify source arrays');assert.equal(m.o.hidden,m.hidden,'registering a default does not alter visibility');}
assert.equal(publishedBundle.views.length,32);
const retired=new Set(['oct26_kitchen_cooking','oct26_kitchen_flues']);
const reviewedImports=new Set(['oct26_a_corner','oct26_storage_wide','oct26_video_rt02_trees']);
for(const record of publishedBundle.views){
 const k=record.photoKey,stored=a.v15Store.getSaved(k);
 posesEqual(stored,record);
 assert.equal(stored.geometryFrame,'V33',k+' is in the registered campus frame');
 assert.equal(stored.photoSha256,record.photoSha256);
 assert.equal(stored.updatedAt,record.updatedAt);
 assert.deepEqual(plain(stored.viewState),record.viewState);
 if(retired.has(k)){assert(!context.hopePhotoReview.select(k),k+' stays retired');continue;}
 assert(context.hopePhotoReview.select(k),k+' opens in Photos');
 const approved=reviewedImports.has(k);
 assert.equal(review.getStatus(k).mode,approved?'suggested':'saved');
 posesEqual(bridge.state().pose,approved?context.hopePhotoFitPilots[k].candidatePose:record);
 assert.deepEqual(plain(bridge.state().pose.viewState),record.viewState);
 assert(!a.v15Drafts.has(k));
}
assert.deepEqual(saved(),untouched,'viewing all owner angles leaves every saved record intact');
const issued=new Map(publishedBundle.views.map(record=>[record.photoKey,record]));
const repeatExport={...publishedBundle,views:plain(a.embedded.views).map(record=>issued.get(record.photoKey)||record)};
const repeat=plain(a.calibration.importJson(JSON.stringify(repeatExport)));
assert.equal(repeat.importedViews,0,'an already published export does not restamp unchanged cameras');
assert.equal(repeat.skippedUnchanged,85);
assert.deepEqual(saved(),untouched);
// Active suggestions with their original records load by default. Some
// reviewed entries already have newer stored records or mismatched media.
for(const k of keys){
 const status=review.getStatus(k);
 if(!status.willUseSuggestionOnLoad)continue;
 a.openCompare(k);assert.equal(review.getStatus(k).mode,'suggested',k+' loads reviewed camera');posesEqual(bridge.state().pose,context.hopePhotoFitPilots[k].candidatePose);assert(!a.v15Drafts.has(k),k+' default does not create a draft');
 review.showOriginal(k);posesEqual(bridge.state().pose,original[k]);assert.equal(review.getStatus(k).mode,'original',k+' source camera remains available');assert(!a.v15Drafts.has(k),k+' original toggle does not create a draft');
 review.showSuggested(k);posesEqual(bridge.state().pose,context.hopePhotoFitPilots[k].candidatePose);assert.deepEqual(saved(),untouched,k+' toggle retains exact saved records');
}
context.__customJSON=JSON.stringify({...original[customKey],eye:original[customKey].eye.map((v,i)=>v+(i===0?.4:0)),notes:'Personal camera and notes retained'});
const custom=vm.runInContext('__audit.v15Store.save(JSON.parse(__customJSON))',context);
const s0=saved();
// Portable HTML embeds the user's current saved-angle bundle. A reviewed
// factory baseline must come from shipped evidence, never that export payload.
context.__portableCustomJSON=JSON.stringify(plain(custom));
vm.runInContext('__audit.embedded.views[__audit.embedded.views.findIndex(v=>v.photoKey==="oct26_a_oblique")]=JSON.parse(__portableCustomJSON)',context);
bridge.registerReviewed(context.hopePhotoFitPilots);
assert.deepEqual(saved(),s0,'portable default registration leaves custom stored views unchanged');
a.openCompare(key);posesEqual(bridge.state().pose,pilot.candidatePose);assert.equal(review.getStatus(key).mode,'suggested');assert(!a.v15Drafts.has(key),'new default is a display baseline, not a draft');
context.hopePhotoReview.select(customKey);posesEqual(bridge.state().pose,custom);assert.equal(bridge.state().pose.notes,custom.notes);assert(review.getStatus(customKey).userSavedHasPriority,'different user save takes priority');assert(!a.v15Drafts.has(key),'navigation does not manufacture default-view drafts');assert.deepEqual(saved(),s0);

context.hopePhotoReview.select(key);review.showOriginal(key);posesEqual(bridge.state().pose,original[key]);assert.equal(review.getStatus(key).mode,'original');context.hopePhotoReview.select(customKey);context.hopePhotoReview.select(key);posesEqual(bridge.state().pose,original[key]);assert(!a.v15Drafts.has(key),'original review toggle also establishes a clean display baseline');
review.showSuggested(key);posesEqual(bridge.state().pose,pilot.candidatePose);assert.deepEqual(saved(),s0,'both review toggles leave store unchanged');

// An existing ordinary draft overrides the default, survives re-registration and
// photo switching, and a temporary candidate always restores that draft baseline.
a.draft('My pending camera edit');const draft0=plain(a.v15Drafts.get(key));assert(draft0);context.hopePhotoReview.select(customKey);context.hopePhotoReview.select(key);posesEqual(bridge.state().pose,draft0);assert.equal(bridge.state().pose.notes,draft0.notes);const d0=drafts();bridge.registerReviewed(context.hopePhotoFitPilots);posesEqual(bridge.state().pose,draft0);assert.deepEqual(drafts(),d0,'registration preserves pre-existing drafts');
const temporary={...draft0,eye:draft0.eye.map((v,i)=>v+(i===2?.2:0))};bridge.preview(temporary);bridge.restore();posesEqual(bridge.state().pose,draft0);assert.deepEqual(drafts(),d0);assert.deepEqual(saved(),s0);

// The published-angle button provides a read-only comparison from a personal draft.
{
 const button=ids.get('hopePreviewPublished');
 const click=()=>{assert(!button.hidden&&!button.disabled);button.listeners.click[0]();};
 const select=k=>context.hopePhotoReview.select(k);
 select(customKey);
 assert(button.hidden,'visiting a saved view without a draft keeps the normal controls');
 select(key);
 const snapshot=drafts();
 click();
 assert.equal(button.textContent,'Return to my draft');
 assert.equal(ids.get('v27SaveState').textContent,'Published angle preview');
 assert.equal(bridge.keep(),false,'a published preview cannot replace the draft');
 posesEqual(bridge.state().pose,pilot.candidatePose);
 assert.deepEqual(drafts(),snapshot);
 assert.deepEqual(saved(),s0);
 click();
 assert.equal(button.textContent,'Preview published angle');
 posesEqual(bridge.state().pose,draft0);
 assert.equal(bridge.state().pose.notes,draft0.notes);
 assert.deepEqual(drafts(),snapshot,'return restores the exact draft');
 click();
 select(customKey);
 assert(!bridge.state().previewing);
 posesEqual(bridge.state().pose,custom);
 assert.deepEqual(drafts(),snapshot,'moving directly to another photo keeps the draft');
 select(key);
 click();
 a.closeCompare();
 assert(!bridge.state().previewing);
 assert.deepEqual(drafts(),snapshot,'closing the comparison keeps the draft');
 select(key);
 posesEqual(bridge.state().pose,draft0);
 assert.deepEqual(saved(),s0,'neither closing nor selecting writes a personal save');
}

// Explicit Reset discards this photo's saved/draft record, then chooses its
// reviewed default; the reset tombstone remains and other saves are unaffected.
a.calibration.reset(key);assert.equal(a.v15Store.getSaved(key),null);assert(!a.v15Drafts.has(key));posesEqual(bridge.state().pose,pilot.candidatePose);assert(a.v15Store.getDeleted().some(r=>r.photoKey===key));assert.deepEqual(plain(a.v15Store.getSaved(customKey)),plain(custom));
const resetSaved=saved();context.hopePhotoReview.select(customKey);context.hopePhotoReview.select(key);posesEqual(bridge.state().pose,pilot.candidatePose);assert(!a.v15Drafts.has(key),'reset default remains clean on navigation');assert.deepEqual(saved(),resetSaved);
review.showOriginal(key);posesEqual(bridge.state().pose,original[key]);context.hopePhotoReview.select(customKey);context.hopePhotoReview.select(key);posesEqual(bridge.state().pose,original[key]);assert.equal(review.getStatus(key).mode,'original','original choice survives navigation after reset');assert(!a.v15Drafts.has(key));review.showSuggested(key);posesEqual(bridge.state().pose,pilot.candidatePose);assert.equal(review.getStatus(key).mode,'suggested');

// A review toggle is an explicit display choice. Restore the temporary preview
// first so it cannot leak into a draft or replace the chosen original/default.
const resetDrafts=drafts();bridge.preview({...pilot.candidatePose,eye:pilot.candidatePose.eye.map((v,i)=>v+(i===0?.3:0))});review.showOriginal(key);assert(!bridge.state().previewing);posesEqual(bridge.state().pose,original[key]);assert.deepEqual(drafts(),resetDrafts);assert.deepEqual(saved(),resetSaved);bridge.preview({...original[key],eye:original[key].eye.map((v,i)=>v+(i===2?.3:0))});review.showSuggested(key);assert(!bridge.state().previewing);posesEqual(bridge.state().pose,pilot.candidatePose);assert.deepEqual(drafts(),resetDrafts);assert.deepEqual(saved(),resetSaved);
// Entering a historical photo intentionally hides rainwater simulation helpers. The
// camera controls must not alter any other mesh flags or any source geometry.
for(const m of meshes){
 assert.equal(m.o.raw,m.raw,'camera defaults never alter source mesh arrays');
 if(m.o.hopeRain) assert.equal(m.o.hidden,true,'rain simulation helpers stay hidden in historical photo comparisons');
 else assert.equal(m.o.hidden,m.hidden,'camera defaults do not alter unrelated mesh flags');
}

// Use the uncropped October kitchen photo. The two lips and the far
// floor seam give a repeatable alignment independent of the blue doors.
const gardenOffice='wa27_0025';
a.openCompare(gardenOffice);
review.showSuggested(gardenOffice);
assert.equal(review.getStatus(gardenOffice).mode,'suggested');
assert.equal(ids.get('v27SaveState').textContent,'Provisional view','the garden view identifies the unresolved distance and foreground alignment');
review.showOriginal(gardenOffice);
assert.equal(ids.get('v27SaveState').textContent,'Original camera');
assert.deepEqual(saved(),resetSaved,'changing camera mode keeps all saved records');

{
 const front='wa27_0021';
 const project=(point,pose)=>{
  const projected=context.HopePhotoCameraFit.project(point,pose,.75,false);
  assert(projected,'kitchen frontage landmark is in front of the camera');
  return [projected.u*1536,projected.v*2048];
 };
 a.openCompare(front);
 review.showSuggested(front);
 assert.equal(review.getStatus(front).mode,'suggested');
 assert.equal(ids.get('v27SaveState').textContent,'Suggested camera');
 const pose=bridge.state().pose;
 const [left,right]=[[-10,2.628,43.836],[-1.12,2.628,43.836]].map(point=>project(point,pose));
 const dx=right[0]-left[0],dy=right[1]-left[1];
 for(const [x,y] of [[260,576],[500,746],[820,960]]){
  const error=Math.abs((x-left[0])*dy-(y-left[1])*dx)/Math.hypot(dx,dy);
  assert(error<16,'the model canopy edge follows the uncropped photo');
 }
 for(const [point,[x,y]] of [[[-8.38,1.05,45.075],[158,1350]],[[-1.47,0,43.98],[850,1315]],[[-4.92,2.15,45.095],[590,1063]]]){
  const [u,v]=project(point,pose);
  assert(Math.hypot(u-x,v-y)<22,'the shutter, post foot and doorway remain close to the photo');
 }
 review.showOriginal(front);
 posesEqual(bridge.state().pose,historicalReview(front));
 assert.deepEqual(saved(),resetSaved,'the frontage comparison preserves saved cameras');
}

const kitchen='wa27_0022';
const previousKitchenPose={
 eye:[-10.10275221,1.18001943,49.18810908],yaw:-1.73719052,el:-.04045646,fovDeg:99.62039666,rollDeg:.02011718
};
const publishedKitchenPose={
 eye:[-10.10275221,1.30851867,49.19288898],yaw:-1.71710729,el:-.02207561,fovDeg:99.62039666,rollDeg:.02011718
};
const lips=[
 {span:[[-1.67,.015,49.47],[-4.67,.015,49.47]],
  photo:[[852,1250],[813,1450],[769,1650],[724,1850],[690,2010]],end:[867,1174]},
 {span:[[-1.67,.12,49.145],[-4.67,.12,49.145]],
  photo:[[902,1250],[910,1450],[919,1650],[929,1850],[938,2010]],end:[900,1174]}
];
const seam={span:[[-1.575,.015,53.995],[-1.575,.015,47]],photo:[[630,1166],[720,1169],[829,1174],[930,1174]]};
function floorAlignment(pose){
 const project=point=>{
  const q=context.HopePhotoCameraFit.project(point,pose,.75,false);
  assert(q,'floor landmarks are in front of the camera');
  return [q.u*1536,q.v*2048];
 };
 const residuals=[];
 for(const line of [...lips,seam]){
  const [base,tip]=line.span.map(project),dx=tip[0]-base[0],dy=tip[1]-base[1];
  for(const [x,y] of line.photo)residuals.push(((x-base[0])*dy-(y-base[1])*dx)/Math.hypot(dx,dy));
  if(line.end)residuals.push(Math.hypot(base[0]-line.end[0],base[1]-line.end[1]));
 }
 return Math.hypot(...residuals)/Math.sqrt(residuals.length);
}
a.openCompare(kitchen);
assert.equal(review.getStatus(kitchen).mode,'suggested');
assert.equal(ids.get('v27SaveState').textContent,'Provisional view');
const revisedKitchenPose=bridge.state().pose,newKitchenError=floorAlignment(revisedKitchenPose);
assert(newKitchenError<5&&newKitchenError<floorAlignment(previousKitchenPose)*.4,'the revised camera improves the original-photo drain and floor alignment');
assert(newKitchenError<floorAlignment(publishedKitchenPose)*.82,'the closer drain fit improves on the published camera');
assert(Math.hypot(...revisedKitchenPose.eye.map((x,i)=>x-publishedKitchenPose.eye[i]))<.4,'the fit retains the same interior camera station');
review.showOriginal(kitchen);
posesEqual(bridge.state().pose,original[kitchen]);
assert.deepEqual(saved(),resetSaved,'kitchen comparison and original toggle preserve every saved camera');

{
 const officeTank='oct26_office_tank';
 a.openCompare(officeTank);
 review.showSuggested(officeTank);
 assert.equal(review.getStatus(officeTank).mode,'suggested');
 assert.equal(ids.get('v27SaveState').textContent,'Provisional view');
 const pose=bridge.state().pose;
 const landmarks=[
  [[52.52671,.27,37.514],[742,1482],3],
  [[55.91671,1.03,35.67],[980,1031],25],
  [[55.91671,2.38,35.67],[958,866],19],
  [[55.88071,2.365,35.04],[1054,869],27],
  [[55.88071,2.365,34.135],[1174,861],16],
  [[52.083709,4.46,37.95],[550,124],51]
 ];
 for(const [point,[x,y],limit] of landmarks){
  const projected=context.HopePhotoCameraFit.project(point,pose,.75,false);
  assert(projected,'office landmark in front of the camera');
  assert(Math.hypot(projected.u*1200-x,projected.v*1600-y)<limit,
   'the suggested camera follows the pier foot, window sill and doorway in the full original');
 }
 review.showOriginal(officeTank);
 posesEqual(bridge.state().pose,historicalReview(officeTank));
 assert.deepEqual(saved(),resetSaved,'the garden-side office comparison preserves saved cameras');
}

const tankPhoto='wa27_0028';
a.openCompare(tankPhoto);
review.showSuggested(tankPhoto);
assert.equal(review.getStatus(tankPhoto).mode,'suggested');
assert.equal(ids.get('v27SaveState').textContent,'Provisional view');
const projectTank=point=>{
 const q=context.HopePhotoCameraFit.project(point,bridge.state().pose,.75,false);
 assert(q,'RT03 landmarks are in front of the camera');
 return [q.u*1200,q.v*1600];
};
const [roofX,roofY]=projectTank([59.383709,3.58,37.95]);
assert(Math.hypot(roofX-1088,roofY-766)<8,'the low roof corner matches the ground-level photograph');
const [near,far]=[[50.0337067,-.002,38.3200989],[57.4337082,-.002,38.3200989]].map(projectTank);
for(const [y,x] of [[1100,1130],[1280,1117],[1400,1104],[1520,1096]]){
 const predicted=near[0]+(far[0]-near[0])*(y-near[1])/(far[1]-near[1]);
 assert(Math.abs(predicted-x)<6,'the model apron meets the strip at the photographed angle');
}
review.showOriginal(tankPhoto);
posesEqual(bridge.state().pose,historicalReview(tankPhoto));
assert.deepEqual(saved(),resetSaved,'RT03 comparison and original toggle preserve every saved camera');

// In WA0025 the canopy ends before the mint office return. Sample the two
// blue edges at columns not used to choose the suggested camera.
const woodlandFacade='p_0515_0025',woodlandAspect=2560/1182;
a.openCompare(woodlandFacade);
assert.equal(review.getStatus(woodlandFacade).mode,'suggested');
const woodlandPose=bridge.state().pose;
const inPhoto=(world,pose)=>context.HopePhotoCameraFit.project(world,pose,woodlandAspect,false);
function edgeAtX(x,y,startZ,pixelX) {
 const start=inPhoto([x,y,startZ],woodlandPose),end=inPhoto([x,y,21.5],woodlandPose);
 return 1182*(start.v+(end.v-start.v)*(pixelX/2560-start.u)/(end.u-start.u));
}
for(const [x,imageY] of [[280,423],[747,480]])assert(Math.abs(edgeAtX(14.55,4.46,7.55,x)-imageY)<6,'high blue eave');
for(const [x,imageY] of [[417,522],[747,547]])assert(Math.abs(edgeAtX(11.6,2.82,11.49,x)-imageY)<6,'lower fascia lip');
const tip=inPhoto([11.6,2.82,11.49],woodlandPose),pier=inPhoto([15,.08,8],woodlandPose);
assert(tip.u*2560<840&&pier.u*2560>880&&pier.u*2560<915,'short canopy ends to the left of the office pier');
const plot=a.meshes.filter(o=>o.v52IllustrativeWoodlandPlanting);
assert.equal(plot.length,4,'stems, two leaf colours and tassels are each batched');
assert(plot.every(o=>a.canRender(o))&&plot.some(o=>o.id.endsWith('tassels')));
const covered=new Set(),adjacent=context.hopePhotoFitPilots.p_0515_0029.candidatePose;
for(const o of plot)for(let i=0;i<o.raw.length;i+=6){
 const world=Array.from(o.raw.slice(i,i+3));
 if(world[2]>=22)continue;
 const point=inPhoto(world,woodlandPose);
 if(point&&point.u>=0&&point.u<1&&point.v>.6&&point.v<=1)covered.add(Math.floor(point.u*5));
 const other=inPhoto(world,adjacent);
 assert(!other||other.u<0||other.u>1||other.v<0||other.v>1,'the near bed leaves the grassy WA0029 sightline clear');
}
assert.equal(covered.size,5,'maize is visible across the lower foreground behind the approach to Block B');
review.showOriginal(woodlandFacade);
posesEqual(bridge.state().pose,original[woodlandFacade]);
assert.deepEqual(saved(),resetSaved,'the woodland view preserves every saved photo position');

// Check the centre pier at the skirting and at the top of the mint beam.
// WA0053 keeps its observer position. The WA0067 fit constrains the same
// two pier points and reserves the three stair nosings for validation.
for(const [key,eye,controls] of [
 ['p_0518_0053',[29.65059273,1.40926660,-.91328756],[[604,971],[622,616]]],
 ['b',[8.6,1.44674623,6.2],[[1705,763],[1694,494]]]
]){
 a.openCompare(key);
 assert.equal(review.getStatus(key).mode,'suggested');
 const pose=bridge.state().pose,isRegisteredCopy=key==='b';
 assert(pose.eye.every((v,i)=>Math.abs(v-eye[i])<1e-5),'keeps the reviewed observer position');
 for(const [i,y] of [.27,2.79].entries()){
  const p=context.HopePhotoCameraFit.project([18.425,y,7.987],pose,isRegisteredCopy?587/278:2560/1182,false);
  const x=isRegisteredCopy?p.u*587*2560/586:p.u*2560;
  const py=isRegisteredCopy?(p.v*278-6)*1182/271:p.v*1182;
  assert(Math.hypot(x-controls[i][0],py-controls[i][1])<(isRegisteredCopy?20:80),'pier control stays near its source position');
 }
 if(isRegisteredCopy){
  // Both ends of the three horizontal nosings were reserved for verification.
  const stairEnds=[
   [14.2,-.0283,8.18,1524,883],[14.55,.0533,8.18,1546,846],[14.9,.135,8.18,1552,806],
   [14.2,-.0283,10.13,1239,848],[14.55,.0533,10.13,1264,818],[14.9,.135,10.13,1289,789]
  ];
  const errors=stairEnds.map(([x,y,z,u,v])=>{
   const point=context.HopePhotoCameraFit.project([x,y,z],pose,587/278,false);
   return Math.hypot(point.u*587*2560/586-u,(point.v*278-6)*1182/271-v);
  });
  assert(Math.max(...errors)<44,'all six nosing ends stay close to the original');
  assert(errors.reduce((sum,value)=>sum+value,0)/errors.length<26,'mean stair error stays below 26 source pixels');
 }
 review.showOriginal(key);
 posesEqual(bridge.state().pose,original[key]);
}
// A convincing entrance foreground can hide a wrong building orientation.
function entrancePixelX(world,pose){
 const projected=context.HopePhotoCameraFit.project(world,pose,2560/1182,false);
 assert(projected,'the Block B and gate landmarks are in front of the camera');
 return projected.u*2560;
}
function checkGateReview(key,pose,framingMatches){
 const provisional=context.hopePhotoFitPilots[key].provisional;
 assert(provisional||framingMatches(pose),key+' must pass the independent structural checks before accepting the view');
 if(provisional)assert.equal(ids.get('v27SaveState').textContent,'Provisional view');
}
const nearHighEave=[14.55,4.46,7.55],farHighEave=[14.55,4.46,36.95];
const elevatedGate='p_0515_0058';
a.openCompare(elevatedGate);
assert.equal(review.getStatus(elevatedGate).mode,'suggested');
const gatePose=bridge.state().pose;
// From the photographed near tip (2168,596), the upper eave runs LEFT to (2066,670).
checkGateReview(elevatedGate,gatePose,pose=>entrancePixelX(farHighEave,pose)<entrancePixelX(nearHighEave,pose));
for(const [landmark,world,pixel] of [
 ['woodland-side pier foot',[10.81061,-.1,-1.07759],[678,1088]],
 ['left banner corner',[16.37963,1.56,-1.71376],[1217,997]],
 ['lower canopy at Block B',[15.2,3.19,11.49],[2183,731]]
]){
 const pt=context.HopePhotoCameraFit.project(world,gatePose,2560/1182,false);
 assert(pt&&Math.hypot(pt.u*2560-pixel[0],pt.v*1182-pixel[1])<46,landmark+' fits the photographed entrance');
}
review.showOriginal(elevatedGate);
posesEqual(bridge.state().pose,original[elevatedGate]);
assert.deepEqual(saved(),resetSaved,'the elevated gate suggestion preserves all saved cameras');

const sideEntrance='wa27_0023';
a.openCompare(sideEntrance);
review.showSuggested(sideEntrance);
assert.equal(review.getStatus(sideEntrance).mode,'suggested');
assert.equal(ids.get('v27SaveState').textContent,'Provisional view');
const entrancePose=bridge.state().pose;
const boundary=context.hopeBoundaryGeometry.get();
const westFence=boundary.fenceRuns.find(run=>run.handle==='BOUNDARY-9');
function fenceX(z){
 const [x0,z0]=westFence.start,[x1,z1]=westFence.end;
 return x0+(x1-x0)*(z-z0)/(z1-z0);
}
assert(entrancePose.eye[0]-fenceX(entrancePose.eye[2])>.15,'the comparison camera sits inside the perimeter');
const originalEntrance=historicalReview(sideEntrance);
assert(originalEntrance.eye[0]<fenceX(originalEntrance.eye[2]),'the original remains available outside the perimeter');
const entrancePoints=[
 [[-11.675,2.13,53.49],[880,967]], [[-11.675,2.13,52.66],[1104,969]],
 [[-11.675,0,53.49],[880,1590]], [[-11.675,0,52.66],[1120,1600]]
].map(([world,[x,y]])=>({world,photo:[x/1536,y/2048]}));
assert(context.HopePhotoCameraFit.score(entrancePose,entrancePoints,.75,false).rms*2048<22,
 'the inboard camera matches the four pictured door corners');
const passage=context.HopePhotoCameraFit.project([-8.3133,1.65,55.34],entrancePose,.75,false);
assert(passage&&passage.u>.30&&passage.u<.43,'the photographed passage fence remains to the left of the doorway');
review.showOriginal(sideEntrance);
posesEqual(bridge.state().pose,originalEntrance);
assert.deepEqual(saved(),resetSaved,'switching side entrance views preserves the original camera store');
const gardenService='wa27_0030';
const priorServicePose={eye:[59.2,1.45,71.6],yaw:1.93,el:-.12,dist:6.5,fovDeg:75,rollDeg:0};
// October WA0030 at 768 × 1024. Leave three screen/brick corners out of the fit.
const servicePairs=pairs=>pairs.map(([world,[x,y]])=>({world,photo:[x/768,y/1024]}));
const serviceFit=servicePairs([
 [[55.7097,3.102,72.0946],[339,299]], [[49.3697,3.102,72.0946],[201,467]],
 [[55.7097,2.782,74.8546],[657,444]], [[55.4097,1.77,71.4546],[104,468]],
 [[55.3897,.13,71.4746],[79,789]], [[55.4097,1.77,75.4946],[655,515]],
 [[55.3897,2.94,72.6246],[383,372]], [[57.1397,.17,72.1246],[497,830]],
 [[57.1397,.17,74.8746],[722,745]]
]);
const serviceHoldout=servicePairs([
 [[55.3897,.13,75.4746],[658,647]], [[55.4097,1.77,72.5996],[384,493]],
 [[55.4097,1.77,74.3996],[567,513]]
]);
a.openCompare(gardenService);
review.showSuggested(gardenService);
assert.equal(review.getStatus(gardenService).mode,'suggested');
assert.equal(ids.get('v27SaveState').textContent,'Provisional view');
const servicePose=bridge.state().pose;
const serviceScore=(pose,points)=>context.HopePhotoCameraFit.score(pose,points,.75,false).rms;
assert(serviceScore(servicePose,serviceFit)<.52*serviceScore(priorServicePose,serviceFit));
assert(serviceScore(servicePose,serviceHoldout)<.79*serviceScore(priorServicePose,serviceHoldout));
for(const x of [55.4297,57.1397]) for(const y of [-.037,.17]) for(const z of [72.1246,74.8746]) {
 const point=context.HopePhotoCameraFit.project([x,y,z],servicePose,.75,false);
 assert(point&&point.u>.02&&point.u<.99&&point.v<.93,'concrete surround fits fully within the portrait frame');
}
review.showOriginal(gardenService);
posesEqual(bridge.state().pose,historicalReview(gardenService));
assert.deepEqual(saved(),resetSaved,'T02 comparison preserves the original saved cameras');
// The window corners and small wall fixtures were withheld from the porch fit.
const officePhoto='office',officeAspect=464/347;
const officeChecks=[
 [[55.91671,2.38,36.90],[199,200]], [[55.91671,2.38,35.67],[248,202]],
 [[55.91671,1.03,36.90],[193,245]], [[55.91671,1.03,35.67],[245,256]],
 [[55.92271,3.38,35.355],[257,157]], [[55.91371,2.545,34.580],[302,200]],
].map(([world,[x,y]])=>({world,photo:[x/464,y/347]}));
const officeError=pose=>context.HopePhotoCameraFit.score(pose,officeChecks,officeAspect,false).rms*347;
a.openCompare(officePhoto);
assert.equal(review.getStatus(officePhoto).mode,'suggested');
assert.equal(ids.get('v27SaveState').textContent,'Provisional view');
const suggestedOfficeError=officeError(bridge.state().pose);
review.showOriginal(officePhoto);
posesEqual(bridge.state().pose,original[officePhoto]);
assert(suggestedOfficeError<9&&suggestedOfficeError<officeError(bridge.state().pose)*.4,'clear porch camera improves withheld window and fixture landmarks');
assert.deepEqual(saved(),resetSaved,'office comparison preserves all saved cameras');

// The current RT03 location still needs to be visible at the right edge
// of the original garden view without filling more of the frame.
const gardenPhoto='oct26_garden';
a.openCompare(gardenPhoto);
review.showSuggested(gardenPhoto);
assert.equal(review.getStatus(gardenPhoto).mode,'suggested');
const ribbedTanks=a.meshes.find(mesh=>mesh.id==='PHOTO-RIBBED-TANK-SHELLS');
assert(ribbedTanks&&a.canRender(ribbedTanks),'the tank shells render in the garden comparison');
const gardenPose=bridge.state().pose;
let visibleTankEdge=1;
for(let i=0;i<ribbedTanks.raw.length;i+=6){
 const point=Array.from(ribbedTanks.raw.slice(i,i+3));
 if(Math.hypot(point[0]-55.733709,point[2]-39.9)>=2)continue;
 const pixel=context.HopePhotoCameraFit.project(point,gardenPose,4/3,false);
 if(pixel&&pixel.u>=0&&pixel.v>=0&&pixel.v<=1)visibleTankEdge=Math.min(visibleTankEdge,pixel.u);
}
assert(visibleTankEdge>.91&&visibleTankEdge<.95,'RT03 peeks into the same edge of the garden photo');
review.showOriginal(gardenPhoto);
posesEqual(bridge.state().pose,historicalReview(gardenPhoto));
assert.deepEqual(saved(),resetSaved,'the garden comparison preserves all saved cameras');

// The original 0040 frontage pose is outside the current chain-link fence.
const storagePhoto='p_0518_0040';
a.openCompare(storagePhoto);
assert.equal(review.getStatus(storagePhoto).mode,'suggested');
assert.equal(ids.get('v27SaveState').textContent,'Suggested camera');
const storagePose=bridge.state().pose;
assert(storagePose.eye[2]>-4.6,'storage camera is inside the south fence');
const windowReferences=[
 [[58.5337,1.97,2.58],[1192,610]],
 [[58.5337,.96,2.58],[1194,766]]
].map(([world,[x,y]])=>({world,photo:[x/2560,y/1182]}));
assert(context.HopePhotoCameraFit.score(storagePose,windowReferences,2560/1182,false).rms*1182<16);
// Check details on both planes that were not used in the fit.
const storageSideChecks=[
 [[59.7437,2.76,1.342],[1299,435]],  // lower fascia, right
 [[59.4837,.13,6.929],[1386,864]],   // upper plinth edge, far side
 [[59.4807,2.07,4.365],[1314,605]]  // upper edge of the painted side pier
].map(([world,[x,y]])=>({world,photo:[x/2560,y/1182]}));
const storageError=pose=>context.HopePhotoCameraFit.score(pose,storageSideChecks,2560/1182,false).rms*1182;
const previousStoragePose={...storagePose,eye:[62.03026386,1.66792734,-4.46705205],
 yaw:2.761228,el:-.05752311,fovDeg:51.4194303,rollDeg:.71624023};
assert(storageError(storagePose)<storageError(previousStoragePose)*.87,'independent fascia and side-wall marks improve');
review.showOriginal(storagePhoto);
posesEqual(bridge.state().pose,original[storagePhoto]);
assert.deepEqual(saved(),resetSaved,'storage comparison preserves all saved cameras');

// Independent WA0042 image points at 1,200 px wide (no crop). None of these
// six corners were used to fit this camera. The last point tests depth on
// the side wall, outside the principal plane of the photographed facade.
const approachPhoto='p_0518_0042', approachWidth=1200, approachHeight=554;
const approachChecks=[
 [[55.25,1.97,2.56],[348,303]],      // left window, upper right
 [[53.86,.96,2.56],[277,365]],        // left window, lower left
 [[56.6068,2.12,2.58],[440,298]],     // doorway, upper right
 [[55.6957,.02,2.58],[390,422]],      // doorway, lower left
 [[56.91,.96,2.56],[459,370]],        // right window, lower left
 [[59.4837,0,6.93],[646,413]]         // far side pier, base
].map(([world,[x,y]])=>({world,photo:[x/approachWidth,y/approachHeight]}));
const approachError=pose=>context.HopePhotoCameraFit.score(
 pose,approachChecks,approachWidth/approachHeight,false
).rms*approachHeight;
a.openCompare(approachPhoto);
assert.equal(review.getStatus(approachPhoto).mode,'suggested');
const suggestedApproach=bridge.state().pose;
assert(Math.hypot(...storagePose.eye.map((value,i)=>value-suggestedApproach.eye[i]))<.09,
 'WA0040 and WA0042 use the nearly shared position inferred from the two originals');
// Project the upper corners of the installed ramp and both nosings into
// WA0040 and the companion WA0042, which was held out of the footprint fit.
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-final-kitchen.js'),'utf8'),context);
const storeMeshes=context.hopePhotoFinalKitchen.repairs.storeApproach.meshes.map(
 id=>a.meshes.find(mesh=>mesh.id===id)
);
function storeCorner(mesh,select){
 const axes=[[],[],[]];
 for(let i=0;i<mesh.raw.length;i+=6)for(let axis=0;axis<3;axis++)axes[axis].push(mesh.raw[i+axis]);
 return axes.map((values,i)=>select[i]==='max'?Math.max(...values):Math.min(...values));
}
const [storeRamp,storeTread,storePorch]=storeMeshes;
const toeCorner=storeCorner(storeRamp,['max','min','min']);
const toeHeights=[];
for(let i=0;i<storeRamp.raw.length;i+=6){
 if(Math.abs(storeRamp.raw[i+2]-toeCorner[2])<.001)toeHeights.push(storeRamp.raw[i+1]);
}
toeCorner[1]=Math.max(...toeHeights);
const lowerLeft=storeCorner(storeTread,['min','max','min']);
const upperRight=storeCorner(storePorch,['max','max','min']);
const storeControls=[toeCorner,lowerLeft,storeCorner(storeTread,['max','max','min']),
 [lowerLeft[0],upperRight[1],upperRight[2]],upperRight];
for(const [pose,marks] of [
 [storagePose,[[486,1074],[731,1002],[1282,1065],[783,969],[1229,1003]]],
 [suggestedApproach,[[461,1119],[718,1027],[1284,1071],[782,991],[1224,1015]]]
]){
 const points=storeControls.map((world,i)=>({world,photo:[marks[i][0]/2560,marks[i][1]/1182]}));
 assert(context.HopePhotoCameraFit.score(pose,points,2560/1182,false).rms*1182<32,
  'the photographed footprint of the storage approach agrees with both originals');
}
const newApproachError=approachError(suggestedApproach);
assert(newApproachError<21,'revised view registers the independent features within 21 pixels RMS');
review.showOriginal(approachPhoto);
const originalApproach=bridge.state().pose;
posesEqual(originalApproach,original[approachPhoto]);
assert(newApproachError<approachError(originalApproach)*.55,'error falls on independently marked points');
assert.deepEqual(saved(),resetSaved,'the companion frontage photo preserves saved positions');

// WA0045 frames the close storage corner and the first door farther along
// Block A. The far roof tip was held out of the camera fit.
const passagePhoto='p_0518_0045',passageAspect=2560/1182;
const passageRms=(pose,world,x,y)=>context.HopePhotoCameraFit.score(pose,[{world,photo:[x/2560,y/1182]}],passageAspect,false).rms*1182;
a.openCompare(passagePhoto);
assert.equal(review.getStatus(passagePhoto).mode,'suggested');
assert.equal(ids.get('v27SaveState').textContent,'Provisional view');
const passagePose=bridge.state().pose;
assert(passageRms(passagePose,[55.6957,.02,2.58],495,948)<20,'the former kitchen door foot is inside the foreground framing');
assert(passageRms(passagePose,[58.9957,.13,10.47],1548,827)<45,'the distant Block A door agrees with the photograph');
assert(passageRms(passagePose,[59.743709,3.16,7.19],1470,355)<112,'the withheld side roof tip improves');
review.showOriginal(passagePhoto);
posesEqual(bridge.state().pose,original[passagePhoto]);
assert.deepEqual(saved(),resetSaved,'the passage comparison preserves all saved cameras');

// The two gate piers and the distant roof tips identify the entrance station.
const gatePhoto='p_0515_0039',gateWidth=2560,gateHeight=1182;
const gateReferences=[
 [[10.56012276,2.04,-1.06502275],[1580,783]],
 [[10.56012276,-.1,-1.06502275],[1588,1148]],
 [[14.88334627,2.04,-1.63012318],[2326,780]],
 [[14.88334627,-.1,-1.63012318],[2340,1170]],
 [[14.55,4.46,36.95],[1686,768]],
 [[11.6,2.91,36.95],[1614,834]]
].map(([world,[x,y]])=>({world,photo:[x/gateWidth,y/gateHeight]}));
a.openCompare(gatePhoto);
assert.equal(review.getStatus(gatePhoto).mode,'suggested');
// The near high roof tip extends outside the right of this source. The trunk
// between the piers has the broad entrance prototype on R28 plan marker 53B.
const entranceTree=context.hopeGeometryV33.getTreeInventory().find(t=>t.planHandle==='53B');
assert(entranceTree?.source.includes('2026-05-15 WA0039'),'use the current plan marker for the entrance-tree comparison');
checkGateReview(gatePhoto,bridge.state().pose,pose=>
 entrancePixelX(nearHighEave,pose)>gateWidth-36&&
 Math.abs(entrancePixelX([entranceTree.x,0,entranceTree.z],pose)-2041)<100);
const rmsGatePixels=context.HopePhotoCameraFit.score(bridge.state().pose,gateReferences,gateWidth/gateHeight,false).rms*gateHeight;
assert(rmsGatePixels<20,'the suggested gate camera aligns the pier and far roof landmarks');
review.showOriginal(gatePhoto);
posesEqual(bridge.state().pose,original[gatePhoto]);
assert.deepEqual(saved(),resetSaved,'gate comparison preserves all saved cameras');

// WA0043 is an oblique road view. These five points were left out of the
// fit. The photographed ground levels at the two feet are approximate.
const streetGatePhoto='p_0515_0043';
const streetGateChecks=[
 [[10.5601228,-.1,-1.0650228],[1495,937]],      // left pier foot
 [[14.8833463,2.04,-1.6301232],[1935,707]],     // right pier head
 [[9.9946043,-.1,-.6078697],[1436,925]],        // timber pole foot
 [[18.8611139,1.526,-1.9960943],[2387,734]],    // banner top right
 [[16.712297,.69,-1.7572461],[2147,828]]        // banner bottom left
].map(([world,[x,y]])=>({world,photo:[x/gateWidth,y/gateHeight]}));
a.openCompare(streetGatePhoto);
assert.equal(review.getStatus(streetGatePhoto).mode,'suggested');
const streetGatePose=bridge.state().pose;
// The high and low near tips (2305,501) and (2090,656) are independently
// visible, to the right of the classroom-side pier (1935,707).
checkGateReview(streetGatePhoto,streetGatePose,pose=>
 Math.abs(entrancePixelX(nearHighEave,pose)-2305)<100&&
 Math.abs(entrancePixelX([11.6,2.91,11.49],pose)-2090)<100);
const streetGateScore=context.HopePhotoCameraFit.score(streetGatePose,streetGateChecks,gateWidth/gateHeight,false);
assert(streetGateScore.max*gateHeight<20,'all five independent entrance checks are within 20 source pixels');
const streetGateRoof=context.HopePhotoCameraFit.score(streetGatePose,[
 {world:[14.55,4.46,36.95],photo:[1546/gateWidth,705/gateHeight]},
 {world:[11.6,2.91,36.95],photo:[1515/gateWidth,738/gateHeight]}
],gateWidth/gateHeight,false);
assert(streetGateRoof.max*gateHeight<35,'both far roof edges remain recognizable at the gate');
review.showOriginal(streetGatePhoto);
posesEqual(bridge.state().pose,original[streetGatePhoto]);
assert.deepEqual(saved(),resetSaved,'the street gate comparison preserves personal cameras');

// A personal save and a draft can exist for the same photo. Looking at the
// published angle touches neither. Explicitly saving records the user's draft.
context.hopePhotoReview.select(customKey);
a.draft('My next revision to this saved view');
const personalDraft=plain(a.v15Drafts.get(customKey));
context.hopePhotoReview.select(key);
context.hopePhotoReview.select(customKey);
const publishedButton=ids.get('hopePreviewPublished');
assert(!publishedButton.hidden&&!publishedButton.disabled);
publishedButton.listeners.click[0]();
posesEqual(bridge.state().pose,a.v15Store.getPublished(customKey));
assert.deepEqual(saved(),resetSaved);
assert.deepEqual(plain(a.v15Drafts.get(customKey)),personalDraft);
const committedDraft=plain(a.calibration.saveCurrent());
posesEqual(committedDraft,personalDraft);
assert.equal(committedDraft.notes,personalDraft.notes);
assert(!bridge.state().previewing);
assert(!a.v15Drafts.has(customKey));
assert.deepEqual(saved().filter(row=>row.photoKey!==customKey),resetSaved.filter(row=>row.photoKey!==customKey));

// Published preview remains available for a photo with no machine suggestion.
const unsuggested='wa27_0020',published=a.v15Store.getPublished(unsuggested);
context.hopePhotoReview.select(unsuggested);
assert.equal(review.getStatus(unsuggested).hasSuggestion,false);
const beforeDraft=saved();
assert(context.hopePhotoSetFovPreset(5));
const kitchenDraft=plain(a.v15Drafts.get(unsuggested));
assert(!publishedButton.hidden&&!publishedButton.disabled);
publishedButton.listeners.click[0]();posesEqual(bridge.state().pose,published);
publishedButton.listeners.click[0]();posesEqual(bridge.state().pose,kitchenDraft);
const standard=plain(a.calibration.apply(unsuggested));posesEqual(standard,published);
assert.deepEqual(saved(),beforeDraft,'discarding a draft leaves the owner angle and saves unchanged');

// The corner's November import is its Original. A local adjustment takes
// priority on reopening, and the published preview returns to that exact draft.
{
 const corner='oct26_a_corner', measurement=context.hopePhotoFitPilots[corner];
 const imported=a.v15Store.getPublished(corner);
 assert.equal(measurement.publishedBaselineUpdatedAt,imported.updatedAt);
 const evidence=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/qa/round47-block-a-corner.json'),'utf8'));
 for(const [set,metric] of [['points','fit'],['holdout','independentChecks']]){
  const pairs=measurement[set];
  assert.deepEqual(plain(pairs),evidence[set].map(({label,world,photo,weight})=>({label,world,photo,weight})));
  const scorePx=pose=>context.HopePhotoCameraFit.score(pose,pairs,.75,false).rms*800;
  const [before,after]=evidence.metrics[metric].rmsBeforeAfterPx;
  assert(Math.abs(scorePx(imported)-before)<.02,'Original reproduces the '+metric+' measurement');
  assert(Math.abs(scorePx(measurement.candidatePose)-after)<.02,'Suggested camera reproduces the '+metric+' measurement');
  assert(after<before/2,'The reprojection error falls on '+metric);
 }
 const savedBefore=saved();
 a.openCompare(corner);
 posesEqual(bridge.state().pose,measurement.candidatePose);
 review.showOriginal(corner);
 assert.equal(bridge.state().pose.fovDeg,75);
 posesEqual(bridge.state().pose,imported);
 review.showSuggested(corner);
 a.draft('Corner viewed during a site visit');
 const pending=plain(a.v15Drafts.get(corner));
 a.closeCompare();
 a.openCompare(corner);
 posesEqual(bridge.state().pose,pending);
 publishedButton.listeners.click[0]();
 posesEqual(bridge.state().pose,measurement.candidatePose);
 publishedButton.listeners.click[0]();
 posesEqual(bridge.state().pose,pending);
 assert.deepEqual(saved(),savedBefore);
}

// A newer local record or reset merges over the immutable published record.
const personalRecord={...published,eye:published.eye.map((n,i)=>n+(i===0?.4:0)),updatedAt:'2026-11-30T10:00:00.000Z'};
let localBundle=JSON.stringify({...publishedBundle,views:[personalRecord]});
const restart=()=>a.restartPublished({getItem:()=>localBundle,setItem(){}});
posesEqual(restart().getSaved(unsuggested),personalRecord);
posesEqual(restart().getPublished(unsuggested),published);
localBundle=JSON.stringify({...publishedBundle,views:[],deleted:[{photoKey:unsuggested,photoSha256:published.photoSha256,updatedAt:personalRecord.updatedAt}]});
assert.equal(restart().getSaved(unsuggested),null);
posesEqual(restart().getPublished(unsuggested),published);

console.log(JSON.stringify({pass:true,registeredPhotoKeys:keys.length,savedViewsPreserved:s0.length,userSavePriority:true,portableUserSavePriority:true,draftPriority:true,originalToggle:true,resetDefault:true,sourceMeshCount:meshes.length}));
