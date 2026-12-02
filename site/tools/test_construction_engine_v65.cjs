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
 addEventListener(t,f){(this.listeners[t]||=[]).push(f)}removeEventListener(){}dispatchEvent(){return true}
 before(){}after(){}insertAdjacentElement(where,e){return this.appendChild(e)}
 closest(){return this.parentElement||new El('label')}remove(){}focus(){}click(){}blur(){}scrollIntoView(){}setPointerCapture(){}releasePointerCapture(){}
 getBoundingClientRect(){return {left:0,top:0,right:1200,bottom:800,width:1200,height:800}}
 getContext(t){return t==='2d'?ctx2d:null}toDataURL(){return 'data:image/png;base64,'}
}
function parse(h,parent){for(const m of h.matchAll(/<([a-z0-9]+)\b([^>]*)>/gi)){let e=new El(m[1]);for(const a of m[2].matchAll(/([\w-]+)(?:="([^"]*)"|='([^']*)')?/g))e.setAttribute(a[1],a[2]||a[3]||'');if(parent)parent.appendChild(e)}for(const m of h.matchAll(/<script\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/script>/gi)){if(ids.has(m[1]))ids.get(m[1]).textContent=m[2]}}
function query(q){if(q.includes(' '))q=q.split(/\s+/).at(-1);if(q.startsWith('#'))return ids.has(q.slice(1))?[ids.get(q.slice(1))]:[];if(q.startsWith('[')){let m=q.match(/^\[([^=\]]+)(?:=["']?([^"'\]]+)["']?)?\]$/);if(m)return els.filter(e=>m[2]===undefined?Object.hasOwn(e.attrs,m[1]):e.attrs[m[1]]===m[2]);}if(q.startsWith('.'))return els.filter(e=>e.className.split(' ').includes(q.slice(1)));return []}
document={getElementById:id=>ids.get(id)||null,createElement:t=>new El(t),createTextNode:t=>Object.assign(new El('text'),{textContent:t}),querySelector:q=>query(q)[0]||null,querySelectorAll:query,addEventListener(){},removeEventListener(){},dispatchEvent(){},baseURI:'https://example.test/',body:new El('body'),head:new El('head'),documentElement:new El('html'),readyState:'complete',fullscreenElement:null};parse(html,document.body);document.documentElement._html=html;
const windowEvents=new Map();const localStorage={getItem:()=>null,setItem(){},removeItem(){}};let tasks=[];let context={console,document,localStorage,sessionStorage:localStorage,navigator:{userAgent:'Node test',maxTouchPoints:0},location:{href:'https://example.test/',origin:'https://example.test',protocol:'https:'},performance:{now:()=>1},atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64'),TextDecoder,TextEncoder,URL,URLSearchParams,Blob,Float32Array,Uint8Array,Uint32Array,Float64Array,ArrayBuffer,Math,Date,Map,Set,Number,requestAnimationFrame:f=>{tasks.push(f);return tasks.length},cancelAnimationFrame(){},setTimeout(){return 1},clearTimeout(){},setInterval(){return 1},clearInterval(){},Image:class{set src(v){this._src=v}addEventListener(){}},CustomEvent:class{constructor(type,init){this.type=type;Object.assign(this,init)}},ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}},devicePixelRatio:1,innerWidth:1200,innerHeight:800,matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(t,f){if(!windowEvents.has(t))windowEvents.set(t,[]);windowEvents.get(t).push(f)},removeEventListener(){},dispatchEvent(e){for(const f of windowEvents.get(e.type)||[])f(e);return true},getComputedStyle:()=>({display:'block',getPropertyValue:()=>''}),confirm:()=>false,alert(){}};context.window=context;context.globalThis=context;vm.createContext(context);
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!m[1].includes('application/json')).map(require('./model-script-source.cjs'));
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function drawCpu()')?scripts[i].replace('window.HopeRainUI.init({','window.__rainInit=window.HopeRainUI.init;window.HopeRainUI.init=api=>{window.__rainApi=api;window.__rainInit(api)};window.HopeRainUI.init({').replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={meshes,canRender,state,section,nav,goView,walkBlocked,cutPolyWorld,hopeConstructionClipHeight,special:()=>JSON.stringify({v14FurnitureView,v17FurnitureReviewRoofs,v26ToiletReviewPrior,v26KitchenReviewState,v31TeacherReviewState}),setNavigationMode,openCompare,closeCompare,v15Store,v15Drafts,view:()=>({cam:JSON.parse(JSON.stringify(cam)),dest:JSON.parse(JSON.stringify(dest)),savedOrbit:JSON.parse(JSON.stringify(savedOrbit)),activeCameraKey,currentPhoto,fov:v15LensFov,roll:v15LensRoll,v8Only,compareOpen:!comparePanel.hidden,section:JSON.parse(JSON.stringify(section)),state:JSON.parse(JSON.stringify(state)),nav:{mode:nav.mode,eye:[...nav.eye],speed:nav.speed}})};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');


const a=context.__audit,assert=require('node:assert/strict'),crypto=require('node:crypto'),api=context.hopeConstructionTimeline;
const plain=o=>JSON.parse(JSON.stringify(o));
// Roof sampling inventory changes with installed construction, while the user's
// rain controls and animation clock must remain identical.
const rainControls=()=>{const {roofSamples,physicalRoofs,...s}=plain(context.HopeRainModel.getAnimationState());return s;};
assert(api,'construction adapter installed');
const members=a.meshes.filter(o=>o.v33PlanVariant==='B'&&!o.r28Retired&&!o.hidden),rawRefs=a.meshes.filter(o=>!o.hopeConstructionInscription).map(o=>[o,o.raw,o.raw.length]);
const checksum=()=>{const h=crypto.createHash('sha256');for(const o of members)h.update(Buffer.from(new Float32Array(o.raw).buffer));return h.digest('hex')};
const beforeHash=checksum(),before=plain(a.view()),beforeSpecial=a.special();
const finalBefore=members.filter(a.canRender).map(o=>o.id).sort();
const rainRuns=a.meshes.filter(o=>o.hopeRain&&!String(o.hopeRain.route).startsWith('existing-')&&['A','B'].includes(o.hopeRain.variant)),rainRunVisibility=rainRuns.filter(a.canRender).map(o=>o.id).sort(),rainHidden=rainRuns.map(o=>o.hidden),rainClock=rainControls();
assert(rainRunVisibility.length>0,'normal new-roof rain overlay is visible before timeline');
api.open();assert(api.get().open);assert.equal(api.get().phases.length,12);assert.equal(api.get().phaseIndex,0);assert.equal(members.filter(a.canRender).length,0,'preparation contains no final structure');
assert.equal(rainRuns.filter(a.canRender).length,0,'unbuilt roof has no floating rain gutters or pipes');api.setProgress(79);assert.equal(rainRuns.filter(a.canRender).length,0);api.setProgress(80);assert.deepEqual(rainRuns.filter(a.canRender).map(o=>o.id).sort(),rainRunVisibility,'rain collectors appear with services');assert.deepEqual(rainRuns.map(o=>o.hidden),rainHidden,'rain model flags untouched');assert.deepEqual(rainControls(),rainClock,'rain clock and visibility preference untouched');api.setProgress(0);
let previous=-1;for(const p of [0,8,14,20,26,32,41,50,58,63,68,80,88,100]){api.setProgress(p);assert(api.get().phaseIndex>=previous,'phase order');previous=api.get().phaseIndex;assert.equal(api.get().progress,p)}
api.setProgress(11);assert.equal(api.get().phaseName,'Reinforcement & formwork');assert(a.meshes.some(o=>o.id==='CONSTRUCTION-REBAR'&&a.canRender(o)));api.setProgress(15);assert.equal(api.get().phaseName,'Foundation concrete');assert(!a.meshes.some(o=>o.id==='CONSTRUCTION-REBAR'&&a.canRender(o)));api.setProgress(87);assert.equal(api.get().phaseName,'Painting & finishes');assert(!a.meshes.some(o=>o.id==='CONSTRUCTION-PAINT-WORK'),'no temporary paint props in front of the building');api.setProgress(94);assert(!a.meshes.some(o=>o.id==='CONSTRUCTION-PAINT-WORK'&&a.canRender(o)));assert.equal(api.get().phaseName,'Furniture & blackboards');
api.setProgress(100);assert.deepEqual(members.filter(a.canRender).map(o=>o.id).sort(),finalBefore,'100% matches unchanged final visibility');
// Synthetic ink samples exercise the real wall projection without relying on
// font rendering in this lightweight Node DOM. The source wall stays untouched.
ctx2d.getImageData=(_x,_y,w,h)=>{const data=new Uint8ClampedArray(w*h*4);for(const [x,y] of [[80,80],[1040,400]])data[(y*w+x)*4+3]=255;return {data};};
api.setSupportInscription('Cyril','HOPE',true);
const ink=a.meshes.find(o=>o.id==='CONSTRUCTION-HANDWRITTEN-THANK-YOU');assert(ink&&ink.n>0&&a.canRender(ink),'ink is a renderable model mesh at completion');
const points=[];for(let i=0;i<ink.raw.length;i+=6)points.push([ink.raw[i],ink.raw[i+1],ink.raw[i+2]]);
assert(points.every(p=>Math.abs(p[0]-25.992)<.0001&&p[1]>=.69&&p[1]<=3.16&&p[2]>=2.07&&p[2]<=9.61),'ink remains on the solid west wall');
assert(Math.max(...points.map(p=>p[2]))-Math.min(...points.map(p=>p[2]))>6,'wall writing fills most of the end wall');
api.setSupportInscription('Cyril','HOPE',false);assert.equal(ink.n,0,'turning off removes wall ink');delete ctx2d.getImageData;
assert.equal(a.meshes.filter(o=>o.hopeConstructionTemporary&&a.canRender(o)).length,0,'temporary foundations absent from completed model');
const wall=members.find(o=>o.id==='V33-PLAN-B-R28-WALL-0');assert(wall,'wall source');
api.setProgress(41);assert(a.canRender(wall));const clip=api.getCutHeight(wall);assert(Math.abs(clip-2.225)<1e-8,'half-height masonry');
const polygon=a.cutPolyWorld([[0,0,0],[1,4.45,0],[2,0,0]],clip);assert(polygon.length>=3);assert(Math.max(...polygon.map(p=>p[1]))<=clip+1e-8,'CPU clipping uses construction height');
const box={lo:[Infinity,Infinity],hi:[-Infinity,-Infinity]};for(let i=0;i<wall.raw.length;i+=6){box.lo[0]=Math.min(box.lo[0],wall.raw[i]);box.hi[0]=Math.max(box.hi[0],wall.raw[i]);box.lo[1]=Math.min(box.lo[1],wall.raw[i+2]);box.hi[1]=Math.max(box.hi[1],wall.raw[i+2]);}
const wx=(box.lo[0]+box.hi[0])/2,wz=(box.lo[1]+box.hi[1])/2;a.nav.eye=[wx,1.68,wz];
api.setProgress(0);assert.equal(a.walkBlocked(wx,wz),false,'hidden proposal wall does not block walking');api.setProgress(32.1);assert.equal(a.walkBlocked(wx,wz),false,'very low rising wall does not block walking');api.setProgress(41);assert(a.walkBlocked(wx,wz),'visible masonry wall blocks walking');
const key=api.getShadowKey();api.setProgress(42);assert.notEqual(api.getShadowKey(),key,'continuous wall reveal invalidates shadow cache');
api.setProgress(100);api.setCutaway(true);assert.equal(members.filter(o=>o.roof&&a.canRender(o)).length,0,'cutaway hides proposal roofs only');api.setCutaway(false);
for(const camera of ['aerial','front','side','interior']){api.setCamera(camera);assert.equal(api.get().camera,camera);const s=a.view();assert(s.cam.t.every(Number.isFinite));}
api.close();assert(!api.get().open);assert.deepEqual(plain(a.view()),before,'original view/layers/camera restored');assert.equal(a.special(),beforeSpecial);
for(const [o,raw,n]of rawRefs){assert.equal(o.raw,raw,'source buffer retained on '+o.id);assert.equal(o.raw.length,n)}assert.equal(checksum(),beforeHash,'source geometry bytes unchanged');
a.setNavigationMode('fly');a.nav.eye=[31,9,15];a.nav.speed=2;a.nav.keys.add('w');const fly=plain(a.view());api.open();api.setProgress(40);api.close();assert.deepEqual(plain(a.view()),fly,'Fly pose/speed restored');assert.equal(a.nav.keys.size,0,'held movement cleared');
a.openCompare('wa27_0021');const oldPhoto=plain(a.view());api.open();assert(api.get().priorPhotoOpen);api.close();assert.deepEqual(plain(a.view()),oldPhoto,'existing photo state restored');a.closeCompare();
for(const preset of ['existingFurnitureA','nurseryCutaway','v26KitchenForestInside','v31TeacherA','v26ToiletInsideT01']){a.goView(preset);const special=a.special(),view=plain(a.view());api.open();api.close();assert.equal(a.special(),special,'special lifecycle '+preset);assert.deepEqual(plain(a.view()),view,'special view '+preset);a.goView('overview');}
const rain=context.__rainApi;assert(rain,'actual rain API');rain.setVisible(true);rain.setRain(8);rain.setPaused(true);const rainBefore=plain(rain.getData()),lights=plain(context.hopeVisualLight.get());api.open();api.setProgress(0);api.setProgress(100);api.close();assert.deepEqual(plain(rain.getData()),rainBefore,'paused rain model preserved');assert.deepEqual(plain(context.hopeVisualLight.get()),lights,'rain lighting preserved');assert.equal(context.hopeRainLayerVisible,true);assert.equal(rain.getPaused(),true);
rain.setPaused(false);const liveRain=plain(rain.getData()),liveLights=plain(context.hopeVisualLight.get());api.open();api.close();assert.deepEqual(plain(rain.getData()),liveRain,'live rain state not restarted');assert.deepEqual(plain(context.hopeVisualLight.get()),liveLights);assert.equal(rain.getPaused(),false);
// Real splash geometry must land on the ground until the corresponding roof is
// installed, and on the same physical roof even when a visual cutaway is used.
const model=context.HopeRainModel,splash=a.meshes.find(o=>o.id==='HOPE-RAIN-WEATHER-SPLASH');
const splashHeights=()=>{const ys=[];for(let i=0;i<splash.raw.length;i+=6){const x=splash.raw[i],y=splash.raw[i+1],z=splash.raw[i+2];if(x>26&&x<46.95&&z>1.46&&z<12.91)ys.push(y);}return ys;};
model.setProgress(.45);api.open();api.setProgress(0);let groundSplashes=0;for(let t=0;t<=2000;t+=100){model.tick(t);const ys=splashHeights();groundSplashes+=ys.length;assert(ys.every(y=>y<.2),'no floating splash throughout unbuilt-roof rainfall');}assert(groundSplashes>0,'ground splash exists within the unbuilt footprint');api.close();
// Impacts are intermittent. Select an actual splash on the main roof, then
// freeze that exact instant for the geometry comparisons below.
let impactTime=0;
do{model.tick(impactTime);impactTime+=50;}while(!splashHeights().some(y=>y>3&&y<4.6)&&impactTime<=2400);
const fullRoofInventory=plain(model.getAnimationState()),finalSplash=Array.from(splash.raw),liveClock=rainControls();
assert(splashHeights().some(y=>y>3&&y<4.6),'normal rain reaches the active B roof, not an obsolete higher proposal roof');
assert(splashHeights().every(y=>y<4.6),'inactive legacy roof is excluded from physical rainfall');
api.open();api.setProgress(0);assert.deepEqual(rainControls(),liveClock,'construction roof resampling preserves running rain time/controls');
assert(model.getAnimationState().physicalRoofs<fullRoofInventory.physicalRoofs,'unbuilt proposal roof removed from physical sample');
assert(splashHeights().every(y=>y<.2),'unbuilt roof produces no floating roof-level splash');
rain.setPaused(true);const pausedClock=rainControls(),pausedLights=plain(context.hopeVisualLight.get());
api.setProgress(58);assert.deepEqual(rainControls(),pausedClock,'installed roof refresh preserves paused clock');
assert(splashHeights().some(y=>y>3),'installed roof receives rain even while animation is paused');
const installedSplash=Array.from(splash.raw);api.setCutaway(true);assert.deepEqual(Array.from(splash.raw),installedSplash,'visual cutaway preserves the physical roof');api.setCutaway(false);
api.setProgress(100);assert.equal(model.getAnimationState().physicalRoofs,fullRoofInventory.physicalRoofs,'completed physical roof inventory restored');assert.deepEqual(Array.from(splash.raw),finalSplash,'completed splash geometry equals original final roof at the same time');
api.setProgress(0);assert(splashHeights().every(y=>y<.2));api.close();assert.deepEqual(Array.from(splash.raw),finalSplash,'exit resamples complete roofs immediately');assert.deepEqual(rainControls(),pausedClock,'exit preserves paused animation state');assert.deepEqual(plain(context.hopeVisualLight.get()),pausedLights,'roof sampling leaves rain lighting intact');
console.log('PASS: twelve phases including reinforcement before concrete and painting before furniture, rising masonry/CPU clipping/walk collision, complete-model identity, cutaway/cameras, Orbit/Fly/Photos/special-view restoration, phase-correct physical rain/splashes and rain/lighting preservation. CPU/DOM mock, not GPU pixel validation.');
