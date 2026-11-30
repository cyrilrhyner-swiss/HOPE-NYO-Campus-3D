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
document={getElementById:id=>ids.get(id)||null,createElement:t=>new El(t),querySelector:q=>query(q)[0]||null,querySelectorAll:query,addEventListener(){},removeEventListener(){},dispatchEvent(){},baseURI:'https://example.test/',body:new El('body'),head:new El('head'),documentElement:new El('html'),readyState:'complete',fullscreenElement:null};parse(html,document.body);document.documentElement._html=html;
const localStorage={getItem:()=>null,setItem(){},removeItem(){}};let tasks=[];let context={console,document,localStorage,sessionStorage:localStorage,navigator:{userAgent:'Node test',maxTouchPoints:0},location:{href:'https://example.test/',origin:'https://example.test',protocol:'https:'},performance:{now:()=>1},atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64'),TextDecoder,TextEncoder,URL,URLSearchParams,Blob,Float32Array,Uint8Array,Uint32Array,Float64Array,ArrayBuffer,Math,Date,Map,Set,JSON,Number,requestAnimationFrame:f=>{tasks.push(f);return tasks.length},cancelAnimationFrame(){},setTimeout(){return 1},clearTimeout(){},setInterval(){return 1},clearInterval(){},Image:class{set src(v){this._src=v}addEventListener(){}},CustomEvent:class{constructor(type,init){this.type=type;Object.assign(this,init)}},ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}},devicePixelRatio:1,innerWidth:1200,innerHeight:800,matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},removeEventListener(){},dispatchEvent(){},getComputedStyle:()=>({display:'block',getPropertyValue:()=>''}),confirm:()=>false,alert(){}};context.window=context;context.globalThis=context;vm.createContext(context);
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!m[1].includes('application/json')).map(require('./model-script-source.cjs'));
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function drawCpu()')?scripts[i].replace("Object.assign(v8Info,{version:'V13',date:'2026-10-22',trees:", "window.__treeWalk=walkBlocked;Object.assign(v8Info,{version:'V13',date:'2026-10-22',trees:").replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={meshes,canRender,buildWalkBarriers,v13TreeInventory,v13PriorWalkBlocked,v13TreesAreVisible,nav,hopeCpuRoom,hopeRoomIndex,hopeSourcePositions,hopeRoomPowers,hopeWindowPower,FS,state,hopeLampGeometry,hopeLightRooms};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');



const a=context.__audit, assert=require('node:assert/strict'), api=context.hopeTreeVisibility;
assert(api && typeof api.set==='function' && typeof api.getState==='function','tree visibility API available');
const groups=()=>a.meshes.filter(m=>m.v13Tree&&!m.hidden);
const testTrees=a.v13TreeInventory;
const isNear=t=>{const dx=Math.max(26-t.x,0,t.x-46.95),dz=Math.max(1.459568-t.z,0,t.z-12.909568);return t.candidateConstructionConflict || Math.hypot(dx,dz)<=3;};
const candidate=testTrees.filter(t=>t.candidateConstructionConflict), nearby=testTrees.filter(t=>isNear(t)&&!t.candidateConstructionConflict), far=testTrees.filter(t=>!isNear(t));
assert(candidate.length && nearby.length && far.length,'all tree groups represented');
const treeMeshFor=t=>groups().filter(m=>m.v13TreeInventoryIds?.includes(t.id));
function visible(t){const mm=treeMeshFor(t);assert(mm.length,'tree has active meshes '+t.id);return mm.some(a.canRender)}
function eligible(t){return !a.v13PriorWalkBlocked(t.x,t.z)&&!testTrees.some(o=>o!==t&&Math.hypot(t.x-o.x,t.z-o.z)<(o.trunkRadius||.1)+.22);}
function checkCollision(predicate,wanted,label){const t=testTrees.find(x=>predicate(x)&&eligible(x));if(!t)throw Error('No isolated tree for '+label);assert.equal(context.__treeWalk(t.x,t.z),wanted,label+' '+t.id);}
a.nav.eye=[0,100,0];
let pref=api.getState();assert.equal(pref.all,true);assert.equal(pref.faded,false);assert.equal(pref.near,true);
a.state.proposed=true;
for(const t of testTrees)assert.equal(visible(t),!t.candidateConstructionConflict,'default proposal visibility '+t.id);
checkCollision(t=>!t.candidateConstructionConflict,true,'visible solid tree collides');
checkCollision(t=>t.candidateConstructionConflict,false,'faded tree passable');
api.set({all:false});for(const t of testTrees)assert(!visible(t),'all off '+t.id);
checkCollision(()=>true,false,'hidden trees passable');
api.set({all:true,faded:false,near:true});for(const t of testTrees)assert.equal(visible(t),!t.candidateConstructionConflict,'faded off '+t.id);
checkCollision(t=>t.candidateConstructionConflict,false,'hidden faded tree passable');
checkCollision(t=>!t.candidateConstructionConflict,true,'remaining tree solid');
a.state.proposed=false;for(const t of testTrees)assert(visible(t),'faded filter applies only to proposal '+t.id);
checkCollision(t=>t.candidateConstructionConflict,true,'existing conflict tree remains solid');
api.set({all:true,faded:true,near:false});for(const t of testTrees)assert.equal(visible(t),!isNear(t),'near off '+t.id);
checkCollision(isNear,false,'hidden nearby tree passable');checkCollision(t=>!isNear(t),true,'far tree solid');
a.state.proposed=true;for(const t of testTrees)assert.equal(visible(t),!isNear(t),'near off in proposal '+t.id);
api.set({all:false,faded:false,near:false});api.set({all:true});pref=api.getState();assert.equal(pref.faded,false);assert.equal(pref.near,false);
api.set({all:true,faded:true,near:true});for(const t of testTrees)assert(visible(t),'restore '+t.id);
console.log('PASS: all, faded and near tree filters, both stages, independent retained choices, and visible-tree collisions. Node DOM mock; no visual browser test.');
