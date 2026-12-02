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
const windowEvents=new Map(),captureListeners=new Set();const localStorage={getItem:()=>null,setItem(){},removeItem(){}};let tasks=[];let context={console,document,localStorage,sessionStorage:localStorage,navigator:{userAgent:'Node test',maxTouchPoints:0},location:{href:'https://example.test/',origin:'https://example.test',protocol:'https:'},performance:{now:()=>1},atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64'),TextDecoder,TextEncoder,URL,URLSearchParams,Blob,Float32Array,Uint8Array,Uint32Array,Float64Array,ArrayBuffer,Math,Date,Map,Set,Number,requestAnimationFrame:f=>{tasks.push(f);return tasks.length},cancelAnimationFrame(){},setTimeout(){return 1},clearTimeout(){},setInterval(){return 1},clearInterval(){},Image:class{set src(v){this._src=v}addEventListener(){}},CustomEvent:class{constructor(type,init){this.type=type;Object.assign(this,init)}},ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}},devicePixelRatio:1,innerWidth:1200,innerHeight:800,matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(t,f,options){if(!windowEvents.has(t))windowEvents.set(t,[]);windowEvents.get(t).push(f);if(options===true||options?.capture)captureListeners.add(f)},removeEventListener(){},dispatchEvent(e){for(const f of windowEvents.get(e.type)||[])f(e);return true},getComputedStyle:()=>({display:'block',getPropertyValue:()=>''}),confirm:()=>false,alert(){}};context.window=context;context.globalThis=context;vm.createContext(context);
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!m[1].includes('application/json')).map(require('./model-script-source.cjs'));
for(let i=0;i<scripts.length;i++){try{vm.runInContext(i===4?scripts[i].replace('window.HopeRainUI.init({','window.__rainInit=window.HopeRainUI.init;window.HopeRainUI.init=api=>{window.__rainApi=api;window.__rainInit(api)};window.HopeRainUI.init({').replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={mutateYaw:n=>{cam.yaw+=n},photoUndoSnapshot,photoUndoRestore,photoViewUndo,photoNavMotion,photoNavKeys,photoNavSpeed:()=>photoNavSpeed,photoEye:v15Eye,meshes,canRender,state,section,nav,goView,walkBlocked,cutPolyWorld,hopeConstructionClipHeight,special:()=>JSON.stringify({v14FurnitureView,v17FurnitureReviewRoofs,v26ToiletReviewPrior,v26KitchenReviewState,v31TeacherReviewState}),setNavigationMode,openCompare,closeCompare,v15Store,v15Drafts,view:()=>({cam:JSON.parse(JSON.stringify(cam)),dest:JSON.parse(JSON.stringify(dest)),savedOrbit:JSON.parse(JSON.stringify(savedOrbit)),activeCameraKey,currentPhoto,fov:v15LensFov,roll:v15LensRoll,v8Only,compareOpen:!comparePanel.hidden,section:JSON.parse(JSON.stringify(section)),state:JSON.parse(JSON.stringify(state)),nav:{mode:nav.mode,eye:[...nav.eye],speed:nav.speed}})};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}


const assert=require('node:assert/strict'),a=context.__audit;
function key(k,target,extra={}){const e={type:'keydown',key:k,target,repeat:false,ctrlKey:false,metaKey:false,altKey:false,shiftKey:false,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...extra};const listeners=windowEvents.get('keydown')||[];for(const f of [...listeners.filter(f=>captureListeners.has(f)),...listeners.filter(f=>!captureListeners.has(f))]){f(e);if(e.stopped)break;}return e;}
function up(k,target){for(const f of windowEvents.get('keyup')||[])f({key:k,target})}
function same(a,b){return Math.hypot(...a.map((x,i)=>x-b[i]))<1e-6}
const view=ids.get('view'),notes=ids.get('v15Notes');view.closest=()=>null;notes.closest=()=>null;a.openCompare('a');assert(a.view().compareOpen);
const first=Array.from(a.photoEye()),fov0=a.view().fov;
key('w',view);a.photoNavMotion(.2);up('w',view);const moved=Array.from(a.photoEye());assert(!same(first,moved));
key('7',view);assert.equal(a.view().fov,75);notes.value='A note that must remain';
let e=key('z',view,{ctrlKey:true});assert(e.prevented);assert.equal(a.view().fov,fov0);assert(same(moved,Array.from(a.photoEye())),'first undo restores FOV only');assert.equal(notes.value,'A note that must remain');
e=key('z',view,{ctrlKey:true});assert(same(first,Array.from(a.photoEye())),'second undo restores prior position');assert.equal(notes.value,'A note that must remain');
key('w',view);a.photoNavMotion(.1);up('w',view);const beforeTyping=Array.from(a.photoEye());e=key('z',notes,{ctrlKey:true});assert(!e.prevented,'native text undo is retained');assert(same(beforeTyping,Array.from(a.photoEye())));
// Pointer drag and unmodified wheel each restore the immediately previous camera.
const down=view.listeners.pointerdown.find(f=>f.toString().includes('photoUndoSnapshot'));
const wheel=view.listeners.wheel.find(f=>f.toString().includes('photoUndoSnapshot'));
assert(down&&wheel,'history listeners installed');let yaw=a.view().cam.yaw;
down({target:view});a.mutateYaw(.2);key('z',view,{ctrlKey:true});assert(Math.abs(a.view().cam.yaw-yaw)<1e-7,'drag undo');
yaw=a.view().cam.yaw;wheel({target:view,ctrlKey:false,metaKey:false});a.mutateYaw(.1);wheel({target:view,ctrlKey:false,metaKey:false});a.mutateYaw(.1);key('z',view,{ctrlKey:true});assert(Math.abs(a.view().cam.yaw-yaw)<1e-7,'wheel burst is one step');
const historySize=a.photoViewUndo.get(a.view().currentPhoto).length;wheel({target:view,ctrlKey:true,metaKey:false});assert.equal(a.photoViewUndo.get(a.view().currentPhoto).length,historySize,'overlay Ctrl+wheel does not enter camera history');
const prior=a.view().currentPhoto;a.openCompare('b');assert.notEqual(a.view().currentPhoto,prior);const b=Array.from(a.photoEye());key('z',view,{ctrlKey:true});assert(same(b,Array.from(a.photoEye())),'history is not applied across photos');
a.closeCompare();e=key('z',view,{ctrlKey:true});assert(!e.prevented,'normal browser undo outside photo comparison');
console.log('PASS: photo undo restores angle and movement in steps, preserves notes and text undo, isolates photos and leaves non-photo mode unchanged.');
