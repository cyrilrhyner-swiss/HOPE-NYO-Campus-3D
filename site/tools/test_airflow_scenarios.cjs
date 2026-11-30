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



const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
for(const file of ['hope-geo-reference.js','hope-solar-math.js','hope-sun-simulation.js','hope-construction-timeline.js','hope-evacuation.js','hope-living-school.js','hope-airflow-co2.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);

const math=context.HopeCO2Math,api=context.hopeAirflowCO2;
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const input={volume:205,occupants:47,generation:.00118,ach:2,outdoor:420,initial:480,duration:120};
const baseline=math.compare(input),calm=math.compare(input,'calm'),breezy=math.compare(input,'breezy'),along=math.compare(input,'typical','along');
assert.equal(baseline.length,4);
for(const result of baseline){assert.equal(result.curve.length,121);near(result.curve[0].ppm,480);near(result.curve.at(-1).minutes,45);near(result.ppm45,math.concentration({...input,ach:result.ach},2700));}
for(let i=1;i<4;i++){assert(baseline[i].ppm45<baseline[i-1].ppm45,'more effective opening scenario lowers CO2');assert(breezy[i].ppm45<baseline[i].ppm45);assert(calm[i].ppm45>baseline[i].ppm45);assert(along[i].ppm45>baseline[i].ppm45);}
near(calm[0].ppm45,baseline[0].ppm45);near(breezy[0].ppm45,baseline[0].ppm45);
const sport=math.compare({...input,generation:.003});assert(sport.every((p,i)=>p.ppm45>baseline[i].ppm45));
const empty=math.compare({...input,occupants:0,initial:420});assert(empty.every(p=>Math.abs(p.ppm45-420)<1e-7));
console.log('PASS weather sensitivity, stable closed baseline, matched 45-minute scenario curves and zero-occupancy balance');

api.open();const settings={version:1,room:0,occupants:47,activity:'class',generation:.00118,outdoor:420,initial:480,duration:120,ventMode:'openings',ach:.5,windows:[false,false,false,false],doors:[false,false],weather:'typical',wind:'across',direction:'forward',speed:60,particles:true,cutaway:true};
assert(api.applySettings(settings));assert.equal(api.getSettings().initial,480);assert.equal(api.getSettings().weather,'typical');assert.equal(api.get().comparison.length,4);
ids.get('hopeAirProgress').value='20';ids.get('hopeAirProgress').listeners.input[0]();const ppm=ids.get('hopeAirPPM').textContent;
ids.get('hopeAirPreset_cross').listeners.click[0]();assert.equal(api.get().time,1200);assert.equal(ids.get('hopeAirPPM').textContent,ppm,'scenario switch preserves current concentration');near(api.get().params.ach,5.8);assert.deepEqual(plain(api.get().openings),{windows:[true,false,true,false],doors:[false,false]});
const expected=math.compare({...input,initial:480,volume:api.get().params.volume});near(api.get().comparison[3].ppm45,expected[3].ppm45);
ids.get('hopeAirWeather').value='breezy';ids.get('hopeAirWeather').listeners.change[0]();assert.equal(api.get().time,1200);assert.equal(ids.get('hopeAirPPM').textContent,ppm);near(api.get().params.ach,.5+5.3*1.4);
ids.get('hopeAirWind').value='along';ids.get('hopeAirWind').listeners.change[0]();near(api.get().params.ach,.5+5.3*1.4*.7);
assert.equal(ids.get('hopeAirPreset_cross').getAttribute('aria-pressed'),'true');
const snapshot=plain(api.getSettings());for(const invalid of [{...snapshot,room:-1},{...snapshot,room:99},{...snapshot,windows:[true]},{...snapshot,windows:[1,false,false,false]},{...snapshot,occupants:Infinity},{...snapshot,weather:'unknown'},{...snapshot,initial:'420'},{...snapshot,speed:NaN},{...snapshot,cutaway:'false'}]){assert.equal(api.applySettings(invalid),false);assert.deepEqual(plain(api.getSettings()),snapshot,'invalid settings are atomic');}
api.close();assert(api.applySettings(snapshot),'share settings opens paused simulation');assert.equal(api.get().playing,false);assert.equal(api.get().time,0);assert.deepEqual(plain(api.getSettings()),snapshot);assert.equal(api.get().params.initial,snapshot.initial);
assert(api.applySettings({...settings,ventMode:'manual',ach:8,weather:'calm',windows:[true,true,true,true]}));near(api.get().params.ach,8);near(api.get().comparison[0].ach,.5);assert.match(ids.get('hopeAirCompareNote').textContent,/manual ACH/);
api.close();console.log('PASS animated preset state, continuous timeline through weather/opening changes, unmodified initial comparison baseline, shared settings validation and manual-mode comparison clarity');
