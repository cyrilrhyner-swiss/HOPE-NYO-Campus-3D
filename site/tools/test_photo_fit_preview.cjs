// Executes real model/data and all inline JS in Node with a lightweight DOM mock.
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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function drawCpu()')?scripts[i].replace('window.HopeRainUI.init({','window.__rainInit=window.HopeRainUI.init;window.HopeRainUI.init=api=>{window.__rainApi=api;window.__rainInit(api)};window.HopeRainUI.init({').replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={draft:notes=>{document.getElementById("v15Notes").value=notes;v15LensFov+=1;v15RememberDraft()},calibration:v15CalibrationAPI,meshes,canRender,state,section,nav,goView,walkBlocked,cutPolyWorld,hopeConstructionClipHeight,special:()=>JSON.stringify({v14FurnitureView,v17FurnitureReviewRoofs,v26ToiletReviewPrior,v26KitchenReviewState,v31TeacherReviewState}),setNavigationMode,openCompare,closeCompare,v15Store,v15Drafts,view:()=>({cam:JSON.parse(JSON.stringify(cam)),dest:JSON.parse(JSON.stringify(dest)),savedOrbit:JSON.parse(JSON.stringify(savedOrbit)),activeCameraKey,currentPhoto,fov:v15LensFov,roll:v15LensRoll,v8Only,compareOpen:!comparePanel.hidden,section:JSON.parse(JSON.stringify(section)),state:JSON.parse(JSON.stringify(state)),nav:{mode:nav.mode,eye:[...nav.eye],speed:nav.speed}})};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');





const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
for(const file of ['hope-photo-camera-fit.js','hope-photo-fit-pilots.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const bridge=context.hopeCameraFitBridge,M=context.HopePhotoCameraFit;
const saved=()=>plain(a.v15Store.exportObject()).views,drafts=()=>plain([...a.v15Drafts]);
const nearPose=(x,y)=>{assert.equal(x.photoKey,y.photoKey);assert.equal(x.notes,y.notes);for(let i=0;i<3;i++)assert(Math.abs(x.eye[i]-y.eye[i])<1e-7);for(const k of ['yaw','el','dist','fovDeg','rollDeg'])assert(Math.abs(x[k]-y[k])<1e-7,k);assert.deepEqual(plain(x.viewState),plain(y.viewState));};
const meshes=a.meshes.map(o=>({o,raw:o.raw,hidden:o.hidden}));
a.openCompare('a');a.draft('Existing unconfirmed adjustment A');a.openCompare('oct26_a_overview');a.draft('Existing Block A photo note');
const initial=bridge.state(),pilot=initial.pilot;assert(pilot&&pilot.candidatePose&&pilot.holdout.length>=6);const s0=saved(),d0=drafts(),p0=initial.pose;
assert(bridge.preview(pilot.candidatePose));assert(bridge.state().previewing);assert.deepEqual(saved(),s0,'preview never saves');assert.deepEqual(drafts(),d0,'preview leaves all existing drafts untouched');assert(Math.abs(bridge.state().pose.fovDeg-pilot.candidatePose.fovDeg)<1e-7);
assert(bridge.backup());const recovery=bridge.getRecovery();nearPose(recovery.photoFitRecovery.current,p0);assert.deepEqual(plain(recovery.photoFitRecovery.drafts.map(({key,pose})=>[key,pose])),d0,'recovery retains pre-existing drafts');assert.deepEqual(saved(),s0);assert.deepEqual(drafts(),d0);
assert(bridge.restore());assert(!bridge.state().previewing);nearPose(bridge.state().pose,p0);assert.deepEqual(saved(),s0);assert.deepEqual(drafts(),d0);
bridge.preview(pilot.candidatePose);context.hopePhotoReview.select('b');assert.equal(bridge.state().photoKey,'b');assert(!bridge.state().previewing,'navigation clears preview');assert.deepEqual(saved(),s0);assert.deepEqual(drafts(),d0,'navigation retains original Block A draft');context.hopePhotoReview.select('oct26_a_overview');nearPose(bridge.state().pose,p0);
bridge.preview(pilot.candidatePose);a.closeCompare();assert(!bridge.state().open&&!bridge.state().previewing,'close clears preview');assert.deepEqual(saved(),s0);assert.deepEqual(drafts(),d0);a.openCompare('oct26_a_overview');nearPose(bridge.state().pose,p0);
// DOM callbacks may have captured an older closeCompare reference; its capture
// guard must restore the display before the older bubble listener remembers it.
bridge.preview(pilot.candidatePose);for(const fn of (ids.get('closeCompare').listeners.click||[]).slice().sort((a,b)=>Number(!!b.__capture)-Number(!!a.__capture)))fn({preventDefault(){},stopImmediatePropagation(){},target:ids.get('closeCompare')});assert(!bridge.state().previewing);assert.deepEqual(saved(),s0);assert.deepEqual(drafts(),d0,'captured close click cannot leak preview into drafts');a.openCompare('oct26_a_overview');nearPose(bridge.state().pose,p0);

// Opening optional scenes must restore the preview before their own capture;
// otherwise closing the scene could resurrect an unkept candidate in Photos.
for(const [name,scene]of [['construction',context.hopeConstructionTimeline],['evacuation',context.hopeEvacuationScene],['living',context.hopeLivingSchoolScene],['airflow',context.hopeAirflowScene],['support',context.hopeSupportScene]]){
 bridge.preview(pilot.candidatePose);scene.open();assert(!bridge.state().previewing,name+' restores preview before capture');scene.close();assert(bridge.state().open,name+' returns to Photos');nearPose(bridge.state().pose,p0);assert.deepEqual(saved(),s0,name+' retains saved views');assert.deepEqual(drafts(),d0,name+' retains drafts');
}

bridge.preview(pilot.candidatePose);assert(bridge.keep());assert(!bridge.state().previewing);assert.deepEqual(saved(),s0,'keep is a draft only');assert.equal(a.v15Drafts.get('oct26_a_overview').notes,p0.notes);assert(Math.abs(a.v15Drafts.get('oct26_a_overview').fovDeg-pilot.candidatePose.fovDeg)<1e-7);assert.deepEqual(plain(a.v15Drafts.get('a')),d0.find(([k])=>k==='a')[1],'unrelated photo draft retained');
for(const m of meshes){assert.equal(m.o.raw,m.raw,'source mesh array unchanged');assert.equal(m.o.hidden,m.hidden,'source mesh flag unchanged');}
const heldBefore=M.score(p0,pilot.holdout,initial.aspect,initial.standard),heldAfter=M.score(pilot.candidatePose,pilot.holdout,initial.aspect,initial.standard);assert(heldAfter.rms<heldBefore.rms*.5,'held-out RMS improves');assert(heldAfter.max<heldBefore.max,'held-out maximum error improves');

// Explicit API apply/reset actions must run after restoring temporary preview,
// so restoring cannot resurrect the draft those actions intentionally discard.
context.hopePhotoReview.select('a');const aBeforeSaved=a.v15Store.getSaved('a');assert(aBeforeSaved);bridge.preview({...bridge.state().pose,eye:bridge.state().pose.eye.map((v,i)=>v+(i===0?.5:0))});a.calibration.apply('a');assert(!bridge.state().previewing);assert(!a.v15Drafts.has('a'),'apply clears the draft after restoring preview');assert.equal(bridge.state().pose.notes,aBeforeSaved.notes);
a.draft('Draft to explicitly reset');bridge.preview({...bridge.state().pose,eye:bridge.state().pose.eye.map((v,i)=>v+(i===0?.5:0))});a.calibration.reset('a');assert(!bridge.state().previewing);assert(!a.v15Drafts.has('a'),'reset clears the draft after restoring preview');assert.equal(a.v15Store.getSaved('a'),null,'explicit reset retained');

console.log(JSON.stringify({pass:true,savedViewsPreserved:s0.length,draftsPreserved:d0.length,heldoutRMSBefore:heldBefore.rms,heldoutRMSAfter:heldAfter.rms,sourceMeshCount:meshes.length}));
