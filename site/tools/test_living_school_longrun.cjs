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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(i===4?scripts[i].replace('window.HopeRainUI.init({','window.__rainInit=window.HopeRainUI.init;window.HopeRainUI.init=api=>{window.__rainApi=api;window.__rainInit(api)};window.HopeRainUI.init({').replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={meshes,canRender,state,section,nav,goView,walkBlocked,cutPolyWorld,hopeConstructionClipHeight,special:()=>JSON.stringify({v14FurnitureView,v17FurnitureReviewRoofs,v26ToiletReviewPrior,v26KitchenReviewState,v31TeacherReviewState}),setNavigationMode,openCompare,closeCompare,v15Store,v15Drafts,view:()=>({cam:JSON.parse(JSON.stringify(cam)),dest:JSON.parse(JSON.stringify(dest)),savedOrbit:JSON.parse(JSON.stringify(savedOrbit)),activeCameraKey,currentPhoto,fov:v15LensFov,roll:v15LensRoll,v8Only,compareOpen:!comparePanel.hidden,section:JSON.parse(JSON.stringify(section)),state:JSON.parse(JSON.stringify(state)),nav:{mode:nav.mode,eye:[...nav.eye],speed:nav.speed}})};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');



const assert=require('node:assert/strict');
for(const file of ['hope-geo-reference.js','hope-solar-math.js','hope-sun-simulation.js','hope-construction-timeline.js','hope-evacuation.js','hope-living-school.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);

const scene=context.hopeLivingSchoolScene;
require('../dist/assets/hope-living-school.js');const math=global.HopeLivingSchoolMath;
const thin=math.indexedBlocked({barriers:[{x0:0,z0:0,x1:.01,z1:1}],trunks:[{x:3,z:3,r:.4}]});assert(!thin.segmentClear({x:-.03,z:.4},{x:.04,z:.4}),'swept clearance catches a thin wall between samples');assert(!thin.segmentClear({x:2,z:3.39},{x:4,z:3.39}),'swept clearance catches grazing a tree');assert(thin.segmentClear({x:-.03,z:1},{x:.04,z:1}),'tangent to strict rectangle boundary is clear');
scene.open();
const indexed=math.indexedBlocked(scene.obstacles());
for(let i=0;i<12000;i++){const x=-15+((i*1327)%7800)/100,z=-1+((i*2371)%7900)/100;assert.equal(indexed(x,z),scene.blocked(x,z),'spatial index equals original blockers');}
for(const b of scene.obstacles().barriers){const z=(b.z0+b.z1)/2;for(const x of [b.x0-1e-8,b.x0,b.x0+1e-8,b.x1-1e-8,b.x1,b.x1+1e-8])assert.equal(indexed(x,z),scene.blocked(x,z),'exact barrier boundaries');}
console.time('whole-campus graph');global.hopeLivingSchoolScene=scene;global.hopeEvacuationScene=context.hopeEvacuationScene;const g=math.graph(scene.blocked,'campus');console.timeEnd('whole-campus graph');

const m=math.createCampus(g,300,20);
function checkStep(){
 const old=m.agents.map(a=>({x:a.x,z:a.z}));math.step(m,.05);const bins=new Map();
 for(const [i,a] of m.agents.entries()){
  assert(!a.unreachable,'no falsely settled/abandoned person '+JSON.stringify({id:a.id,time:m.time,x:a.x,z:a.z,target:a.destination,detour:a.detour,path:a.path,home:a.home,escape:a.escapeAt}));assert(g.clear(old[i],a),'swept obstacle crossing');assert(Math.hypot(a.x-old[i].x,a.z-old[i].z)<=.047,'no teleport');
  const x=Math.floor(a.x),z=Math.floor(a.z);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const b of bins.get((x+dx)+','+(z+dz))||[])assert(Math.hypot(a.x-b.x,a.z-b.z)>=.51999,'body separation');const key=x+','+z;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(a);
 }
}
for(const activity of ['gathering','lesson']){
 const before=m.agents.map(a=>[a.x,a.z]);math.activity(m,activity);assert.deepEqual(m.agents.map(a=>[a.x,a.z]),before,'no teleport on activity change');for(const [i,a] of m.agents.entries())for(const b of m.agents.slice(i+1))assert(Math.hypot(a.destination.x-b.destination.x,a.destination.z-b.destination.z)>=1.2-1e-8,'destinations leave passing room');
 for(const a of m.agents){assert(!(g.doorAprons||[]).some(b=>a.destination.x>b.x0&&a.destination.x<b.x1&&a.destination.z>b.z0&&a.destination.z<b.z1),'door aprons stay clear');for(let j=0;j<8;j++)assert(g.clear(a.destination,{x:a.destination.x+.85*Math.cos(j*Math.PI/4),z:a.destination.z+.85*Math.sin(j*Math.PI/4)}),'resting places allow passing');}
 const start=m.time;for(let tick=0;tick<6000&&!m.agents.every(a=>a.arrived);tick++){checkStep();if(tick%1000===999)console.log({activity,elapsed:m.time-start,settled:m.agents.filter(a=>a.arrived).length,waiting:m.agents.filter(a=>a.waiting).length});}
 console.log({activity,elapsed:m.time-start,settled:m.agents.filter(a=>a.arrived).length,total:m.agents.length,waiting:m.agents.filter(a=>a.waiting).length});
 if(m.agents.some(a=>!a.arrived)){console.log(JSON.stringify(m.agents.filter(a=>!a.arrived).map(a=>({id:a.id,x:a.x,z:a.z,goal:a.path[a.index],target:a.destination,progress:a.lastProgress,routeAt:a.routeAt,detour:a.detour,recovering:a.recovering,near:m.agents.filter(b=>b!==a&&Math.hypot(a.x-b.x,a.z-b.z)<.8).map(b=>({id:b.id,x:b.x,z:b.z,arrived:b.arrived}))})),null,2));fs.writeFileSync('/tmp/hope-living-longrun-checkpoint.json',JSON.stringify({obstacles:scene.obstacles(),model:{...m,g:undefined,candidates:undefined},graph:{...g,connected:[...g.connected]}}));}assert(m.agents.every(a=>a.arrived),'every person physically reaches the activity destination');assert(m.agents.every(a=>Math.hypot(a.x-a.destination.x,a.z-a.destination.z)<1e-5),'no stuck person counted as settled');
}
for(const activity of ['break','lunch']){
 math.activity(m,activity);const old=m.agents.map(a=>({x:a.x,z:a.z}));for(let i=0;i<2400;i++)checkStep();const trips=m.agents.reduce((n,a)=>n+(a.trip||0),0),moved=m.agents.filter((a,i)=>Math.hypot(a.x-old[i].x,a.z-old[i].z)>2).length;console.log({activity,moved,shortTrips:trips});assert(moved>100,'ongoing campus movement');assert(trips>4,'small groups continue trips after settling');
}
scene.close();console.log('PASS: all329 settle in both fixed activities, continuous break/lunch trips, per-step wall/person clearance and no teleporting.');
