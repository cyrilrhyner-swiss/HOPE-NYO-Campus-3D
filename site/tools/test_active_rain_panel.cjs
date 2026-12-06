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
 getContext(t){return t==='2d'?ctx2d:null}toDataURL(){return 'data:,'}
}
function parse(h,parent){for(const m of h.matchAll(/<([a-z0-9]+)\b([^>]*)>/gi)){let e=new El(m[1]);for(const a of m[2].matchAll(/([\w-]+)(?:="([^"]*)"|='([^']*)')?/g))e.setAttribute(a[1],a[2]||a[3]||'');if(parent)parent.appendChild(e)}for(const m of h.matchAll(/<script\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/script>/gi)){if(ids.has(m[1]))ids.get(m[1]).textContent=m[2]}}
function query(q){if(q.includes(' '))q=q.split(/\s+/).at(-1);if(q.startsWith('#'))return ids.has(q.slice(1))?[ids.get(q.slice(1))]:[];if(q.startsWith('[')){let m=q.match(/^\[([^=\]]+)(?:=["']?([^"'\]]+)["']?)?\]$/);if(m)return els.filter(e=>m[2]===undefined?Object.hasOwn(e.attrs,m[1]):e.attrs[m[1]]===m[2]);}if(q.startsWith('.'))return els.filter(e=>e.className.split(' ').includes(q.slice(1)));return []}
document={getElementById:id=>ids.get(id)||null,createElement:t=>new El(t),querySelector:q=>query(q)[0]||null,querySelectorAll:query,addEventListener(){},removeEventListener(){},dispatchEvent(){},baseURI:'https://example.test/',body:new El('body'),head:new El('head'),documentElement:new El('html'),readyState:'complete',fullscreenElement:null};parse(html,document.body);document.documentElement._html=html;
const localStorage={getItem:()=>null,setItem(){},removeItem(){}};let tasks=[];let context={console,document,localStorage,sessionStorage:localStorage,navigator:{userAgent:'Node test',maxTouchPoints:0},location:{href:'https://example.test/',origin:'https://example.test',protocol:'https:'},performance:{now:()=>1},atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64'),TextDecoder,TextEncoder,URL,URLSearchParams,Blob,Float32Array,Uint8Array,Uint32Array,Float64Array,ArrayBuffer,Math,Date,Map,Set,JSON,Number,requestAnimationFrame:f=>{tasks.push(f);return tasks.length},cancelAnimationFrame(){},setTimeout(){return 1},clearTimeout(){},setInterval(){return 1},clearInterval(){},Image:class{set src(v){this._src=v}addEventListener(){}},CustomEvent:class{constructor(type,init){this.type=type;Object.assign(this,init)}},ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}},devicePixelRatio:1,innerWidth:1200,innerHeight:800,matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},removeEventListener(){},dispatchEvent(){},getComputedStyle:()=>({display:'block',getPropertyValue:()=>''}),confirm:()=>false,alert(){}};context.window=context;context.globalThis=context;vm.createContext(context);
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!m[1].includes('application/json')).map(require('./model-script-source.cjs'));
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function drawCpu()')?scripts[i].replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={meshes,canRender,hopeCpuRoom,hopeRoomIndex,hopeSourcePositions,hopeRoomPowers,hopeWindowPower,FS,state,hopeLampGeometry,hopeLightRooms,v24KeyLight,v24LightMatrix,hopeSolarDirect,hopeSolarDaylight,hopeEffectiveDaylight,shadowState,v8UpdateShadows};})();'):scripts[i],context,{timeout:120000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');
// The historical source loader only reads inline code and the authored model
// data. Load the current software shadow module as the browser does via defer.
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-sun-shadow-fallback-v124.js'),'utf8'),context);


const a=context.__audit,assert=require('node:assert/strict');
assert(a,'render audit');
const close=(x,y,e=1e-6)=>assert(Math.abs(x-y)<e,`${x} != ${y}`);
const baseline=Array.from(a.v24KeyLight()),matrix=Array.from(a.v24LightMatrix());
assert.equal(context.hopeSunRender.get().backend,'Canvas2D');
assert.equal(context.hopeSunRender.get().shadowsAvailable,true,'software shadow map available without WebGL');
let sun={enabled:true,altitude:0,azimuth:0,northOffset:0,shadows:true};
context.hopeSunSimulation={get:()=>sun};
close(a.v24KeyLight()[0],0);close(a.v24KeyLight()[1],0);close(a.v24KeyLight()[2],-1);
sun.azimuth=90;close(a.v24KeyLight()[0],1);close(a.v24KeyLight()[2],0);
sun.azimuth=0;sun.northOffset=90;close(a.v24KeyLight()[0],1);close(a.v24KeyLight()[2],0);
for(const altitude of [-10,0,.3,1,45,89.99,90]){sun.altitude=altitude;assert(Array.from(a.v24LightMatrix()).every(Number.isFinite),'finite orthographic light matrix at '+altitude);}
sun.altitude=-10;assert.equal(a.hopeSolarDirect(),0,'no sunlight below horizon');
sun.altitude=45;assert(a.hopeSolarDirect()>0);assert(a.hopeSolarDaylight()>.8);
const state=context.hopeVisualLight.get();context.hopeVisualLight.set('dim');close(a.hopeEffectiveDaylight(),.35*a.hopeSolarDaylight());assert.equal(context.hopeVisualLight.get().mode,'dim');context.hopeVisualLight.set(state.mode);
sun.enabled=false;assert.deepEqual(Array.from(a.v24KeyLight()),baseline);assert.deepEqual(Array.from(a.v24LightMatrix()),matrix);assert.equal(a.hopeSolarDaylight(),1,'disable exactly restores daylight');
// Execute the real shadow pass with a minimal GPU-call stub to verify cache behaviour.
const source=a.v8UpdateShadows.toString();let passSun={enabled:true,altitude:20,azimuth:80,northOffset:0,shadows:true},updates=0;
const ss={key:'',size:1024,program:{},fbo:{},matrix:null};const noop=()=>{};
const g=new Proxy({},{get:()=>noop});
const env={gl:g,hopeSunRenderState:()=>passSun,renderPresets:{balanced:{shadow:1024}},renderQuality:'balanced',renderStats:{shadowPasses:0},shadowState:ss,v8ShadowTarget:()=>true,v24LightMatrix:()=>[passSun.azimuth,passSun.altitude,passSun.northOffset],section:{enabled:false},aPhotoCoord:0,aNorm:1,materialFor:()=>0,v8WhiteTexture:()=>({})};
env.window={};vm.createContext(env);vm.runInContext(source,env);
assert.equal(env.v8UpdateShadows([]),true);assert.equal(env.renderStats.shadowPasses,1);
assert.equal(env.v8UpdateShadows([]),true);assert.equal(env.renderStats.shadowPasses,1,'unchanged sun reuses cache');
passSun.azimuth=100;env.v8UpdateShadows([]);assert.equal(env.renderStats.shadowPasses,2);assert.equal(ss.matrix[0],100);
passSun.northOffset=30;env.v8UpdateShadows([]);assert.equal(env.renderStats.shadowPasses,3);assert.equal(ss.matrix[2],30);
passSun.shadows=false;assert.equal(env.v8UpdateShadows([]),false);assert.equal(env.renderStats.shadowMap,false);
passSun.shadows=true;passSun.altitude=-1;assert.equal(env.v8UpdateShadows([]),false);
// Real geographical reference: the existing campus frame is mirrored, so a
// scalar offset without its east/west handedness would send morning light west.
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-geo-reference.js'),'utf8'),context);
const geo=context.hopeGeoReference,solarMath=require('../dist/assets/hope-solar-math.js');
close(geo.get().northOffset,68);assert.equal(geo.get().azimuthSign,-1);
close(geo.bearing([0,0,-1]),68);close(geo.bearing([-1,0,0]),158);
assert(geo.bearing([-17,0,16])>190&&geo.bearing([-17,0,16])<220,'T01 lies southwest, not northwest');
const dot=(v,w)=>v.reduce((s,n,i)=>s+n*w[i],0);
for(const date of ['2026-03-20','2026-06-21','2026-09-23','2026-12-21'])for(const minutes of [480,720,960]){
 const p=solarMath.position({date,minutes,...geo.get().location});sun={...p,enabled:true,northOffset:geo.get().northOffset,azimuthSign:-1,shadows:true};
 const v=Array.from(a.v24KeyLight()),expected=geo.direction(p.azimuth,p.altitude);v.forEach((n,i)=>close(n,expected[i]));
 assert(Array.from(a.v24LightMatrix()).every(Number.isFinite),'finite seasonal shadow matrix');
 if(minutes===480)assert(dot(v,geo.get().eastVector)>0,'morning sun is east '+date);
 if(minutes===960)assert(dot(v,geo.get().eastVector)<0,'afternoon sun is west '+date);
 if(minutes===720&&date==='2026-06-21')assert(dot(v,geo.get().northVector)>0,'June noon sun north');
 if(minutes===720&&date==='2026-12-21')assert(dot(v,geo.get().northVector)<0,'December noon sun south');
}
geo.setNorthOffset(70);assert.equal(a.shadowState.key,'','fine-tuning invalidates shadow cache');a.v24KeyLight().forEach((n,i)=>close(n,geo.direction(sun.azimuth,sun.altitude)[i]));
sun.enabled=false;assert.deepEqual(Array.from(a.v24KeyLight()),baseline);assert.deepEqual(Array.from(a.v24LightMatrix()),matrix);
console.log('PASS: legacy daylight restore; shared satellite north, mirrored east/west, 12 seasonal solar/shadow cases, finite zenith matrix and dynamic shadow cache. CPU/DOM mock; no GPU visual claim.');

const rainModel=context.HopeRainModel;
rainModel.init({meshes:[],wake(){},pushRuntimeMesh(id,cat,col,alpha,raw){return{id,cat,col,alpha,raw}},v17TubeRaw(points){return points.flatMap(p=>[...p,0,1,0])}});
const rainApi={getData:()=>({issues:[],variants:{A:{description:'A',routes:[]},B:{description:'B',routes:[]}}}),getProgress:()=>0,setVisible(){},setVariant(){},setRain(){}};
context.HopeRainUI.init(rainApi);
const panel=ids.get('hopeRainPanel');assert(panel);
context.HopeRainUI.setVisible(true);
assert(panel._html.includes('data-rain-day-results'));
assert(panel._html.includes('data-rain-overflow-rate="RT02"'));
assert.equal(panel.listeners.input.length,1);
let field={dataset:{rainDay:'0'},value:'27'};
panel.listeners.input[0]({target:field});
assert.equal(rainModel.getStorage().rainDays[0],27);
const daily=query('[data-rain-day-results]').find(e => (e.innerHTML.match(/<tr>/g)||[]).length === 7);
assert.equal((daily.innerHTML.match(/<tr>/g)||[]).length,7);
console.log('PASS: live rain panel renders seven days and overflow fields; input handler updates real model and refreshes rows (DOM mock).');
