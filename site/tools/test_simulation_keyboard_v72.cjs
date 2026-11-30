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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(i===4?scripts[i].replace('window.HopeRainUI.init({','window.__rainInit=window.HopeRainUI.init;window.HopeRainUI.init=api=>{window.__rainApi=api;window.__rainInit(api)};window.HopeRainUI.init({').replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={meshes,canRender,state,section,nav,goView,walkBlocked,cutPolyWorld,hopeConstructionClipHeight,special:()=>JSON.stringify({v14FurnitureView,v17FurnitureReviewRoofs,v26ToiletReviewPrior,v26KitchenReviewState,v31TeacherReviewState}),setNavigationMode,openCompare,closeCompare,v15Store,v15Drafts,view:()=>({cam:JSON.parse(JSON.stringify(cam)),dest:JSON.parse(JSON.stringify(dest)),savedOrbit:JSON.parse(JSON.stringify(savedOrbit)),activeCameraKey,currentPhoto,fov:v15LensFov,roll:v15LensRoll,v8Only,compareOpen:!comparePanel.hidden,section:JSON.parse(JSON.stringify(section)),state:JSON.parse(JSON.stringify(state)),nav:{mode:nav.mode,eye:[...nav.eye],speed:nav.speed}})};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');




const assert=require('node:assert/strict'),a=context.__audit;
for(const file of ['hope-geo-reference.js','hope-solar-math.js','hope-sun-simulation.js','hope-simulation-sessions.js','hope-construction-timeline.js','hope-evacuation.js','hope-living-school.js','hope-airflow-co2.js','hope-support-school.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
function dispatch(type,key,target,panel){
 const e={type,key,target,repeat:false,stopped:false,immediate:false,defaultPrevented:false,preventDefault(){this.defaultPrevented=true},stopPropagation(){this.stopped=true},stopImmediatePropagation(){this.stopped=true;this.immediate=true}};
 for(const f of windowEvents.get(type)||[])if(captureListeners.has(f)){f(e);if(e.immediate)return e;}
 for(const f of panel?.listeners[type]||[]){f(e);if(e.immediate)return e;}
 if(!e.stopped)for(const f of windowEvents.get(type)||[])if(!captureListeners.has(f)){f(e);if(e.immediate)return e;}
 return e;
}
const view=ids.get('view'),sun=ids.get('hopeSunPanel'),sunInput=ids.get('hopeSunNorth');
// Simulate a release inside a panel that intentionally stops bubbling.
a.nav.mode='fly';a.nav.keys.add('w');dispatch('keyup','w',sunInput,sun);assert(!a.nav.keys.has('w'),'release in solar panel must reach navigation before stopPropagation');
const navBaseline={eye:[...a.nav.eye],mode:a.nav.mode,speed:a.nav.speed};
const cameraDock=document.createElement('aside');cameraDock.id='hopeSimSceneCaption';document.body.appendChild(cameraDock);
for(const id of ['hopeSunPanel','hopeConstructionPanel','hopeEvacPanel','hopeLivingPanel','hopeAirPanel','hopeSupportPanel','hopeRainPanel','hopeLightPanel','hopeSimulationTools','hopeSimSceneCaption']){
 a.nav.keys.add('w');a.nav.keys.add('shift');a.nav.velocity=[1,2,3];a.nav.vertical=2;
 const target={closest:selector=>selector.includes('#'+id)?ids.get(id):null};dispatch('focusin','',target,null);
 assert.equal(a.nav.keys.size,0,id+' focus clears held keys');assert.deepEqual(Array.from(a.nav.velocity),[0,0,0]);assert.equal(a.nav.vertical,0);assert.deepEqual({eye:[...a.nav.eye],mode:a.nav.mode,speed:a.nav.speed},navBaseline,'focus never moves camera or changes speed/mode');
}
// Ordinary scene keys retain the existing handler and release path.
const down=dispatch('keydown','w',view,null);assert(a.nav.keys.has('w'));assert(down.defaultPrevented);dispatch('keyup','w',view,null);assert(!a.nav.keys.has('w'));
for(const key of ['q','e','arrowup','arrowdown','shift','x']){dispatch('keydown',key,view,null);assert(a.nav.keys.has(key),key+' unchanged in Fly');dispatch('keyup',key,view,null);assert(!a.nav.keys.has(key));}
// Numeric input consumes navigation keys even when the panel is open.
dispatch('keydown','w',sunInput,sun);assert(!a.nav.keys.has('w'));
context.hopeSunSimulation.open();assert.equal(document.activeElement?.getAttribute('aria-label'),'Close simulations','solar panel open focuses close control');context.hopeSunSimulation.close();
assert.equal(context.hopeGeoReference.get().northOffset,68);assert.equal(context.hopeGeoReference.get().azimuthSign,-1);
console.log('PASS: capture-phase key release, ten simulation/camera control focus boundaries, unchanged Fly shortcuts and camera/speed, solar open focus; real source with DOM mock.');
