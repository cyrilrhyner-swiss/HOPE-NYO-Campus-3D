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
 closest(){return this.parentElement||new El('label')}remove(){}focus(){document.activeElement=this}click(){}blur(){}scrollIntoView(){}setPointerCapture(){}releasePointerCapture(){}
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



const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
for(const file of ['hope-geo-reference.js','hope-solar-math.js','hope-sun-simulation.js','hope-simulation-sessions.js','hope-construction-timeline.js','hope-evacuation.js','hope-living-school.js','hope-airflow-co2.js','hope-support-school.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
for(const [id,value]of Object.entries({hopeEvacExits:'both',hopeEvacCount:'48',hopeLivingActivity:'gathering',hopeLivingDensity:'reduced',hopeAirRoom:'0',hopeAirDirection:'forward'}))ids.get(id).value=value;
const apis={construction:context.hopeConstructionControls,evacuation:context.hopeEvacuation,living:context.hopeLivingSchool,airflow:context.hopeAirflowCO2,support:context.hopeSupportSchool};
const closeIds={construction:'hopeConstructionClose',evacuation:'hopeEvacClose',living:'hopeLivingClose',airflow:'hopeAirClose',support:'hopeSupportClose'};
const sessions=context.hopeSimulationSessions,original=a.meshes.filter(o=>!o.hopeRain?.weather).map(o=>({o,raw:o.raw,hidden:o.hidden}));
const preserved=()=>({view:plain(a.view()),doors:plain(context.hopeDoorControls.getState()),rain:plain(context.HopeRainModel.getAnimationState()),lights:plain(context.hopeVisualLight.get()),special:a.special()});
const initial=preserved();let pairs=0;
for(const [first,A]of Object.entries(apis))for(const [second,B]of Object.entries(apis)){if(first===second)continue;A.open();assert.deepEqual(plain(sessions.active()),[first]);B.open();assert.deepEqual(plain(sessions.active()),[second],first+' → '+second);assert.equal(document.activeElement.id,closeIds[second]);B.close();assert.deepEqual(plain(sessions.active()),[]);assert.deepEqual(preserved(),initial,first+' → '+second+' restores original scene');pairs++;}
// All ordered transitions preserve an already-open original Photos view.
a.openCompare();const photo=preserved();for(const [first,A]of Object.entries(apis))for(const [second,B]of Object.entries(apis)){if(first===second)continue;A.open();B.open();B.close();assert.deepEqual(preserved(),photo,'Photos preserved through '+first+' → '+second);}a.closeCompare();
// Every explicit close returns focus; programmatic switches focus the new close.
for(const [name,api]of Object.entries(apis)){api.open();api.close(true);assert.equal(document.activeElement.id,'hopeSimulationsButton',name+' explicit close focus');}
// Scene restoration also retains per-mode navigation and original photo records.
for(const mode of ['walk','fly']){a.setNavigationMode(mode,false);const prior=preserved();apis.support.open();apis.evacuation.open();apis.evacuation.close();assert.deepEqual(preserved(),prior,mode+' transition restores');}
for(const {o,raw,hidden}of original){assert.equal(o.raw,raw);assert.equal(o.hidden,hidden);}
// Throttling presentation must not change the fixed-step movement calculation.
const m=context.HopeEvacuationMath,data=context.hopeEvacuationScene.data(),one=m.build(data),two=m.build(data);for(let i=0;i<20;i++)m.step(one,.05);m.step(two,1);assert.deepEqual(plain(one.agents),plain(two.agents));
apis.construction.destroy();assert.throws(()=>sessions.activate('construction'));assert.deepEqual(plain(sessions.active()),[]);
assert(html.includes('assets/hope-simulation-sessions.js'));assert(!html.includes('hope-reality-comparison.js'));
console.log(JSON.stringify({pass:true,orderedPairs:pairs,photoPairs:pairs,focusChecks:5,navigationModes:2,geometryPreserved:true,physicsUnaffectedByRenderBatching:true}));
