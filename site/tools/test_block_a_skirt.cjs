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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function drawCpu()')?scripts[i].replace('window.HopeRainUI.init({','window.__rainInit=window.HopeRainUI.init;window.HopeRainUI.init=api=>{window.__rainApi=api;window.__rainInit(api)};window.HopeRainUI.init({').replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={facade:v9FacadeRegistration,partition:v18NurseryPartition,meshes,canRender,state,section,nav,goView,walkBlocked,cutPolyWorld,hopeConstructionClipHeight,special:()=>JSON.stringify({v14FurnitureView,v17FurnitureReviewRoofs,v26ToiletReviewPrior,v26KitchenReviewState,v31TeacherReviewState}),setNavigationMode,openCompare,closeCompare,v15Store,v15Drafts,view:()=>({cam:JSON.parse(JSON.stringify(cam)),dest:JSON.parse(JSON.stringify(dest)),savedOrbit:JSON.parse(JSON.stringify(savedOrbit)),activeCameraKey,currentPhoto,fov:v15LensFov,roll:v15LensRoll,v8Only,compareOpen:!comparePanel.hidden,section:JSON.parse(JSON.stringify(section)),state:JSON.parse(JSON.stringify(state)),nav:{mode:nav.mode,eye:[...nav.eye],speed:nav.speed}})};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}

const assert=require('node:assert/strict');
const a=context.__audit, skirt=a.meshes.find(m=>m.id==='V36-A-ROOM-SKIRT');
assert(skirt && !skirt.hidden && skirt.raw.length>0, 'Block A room skirting is retained');
const area=(b,c,d)=>{let x=[c[0]-b[0],c[1]-b[1],c[2]-b[2]],y=[d[0]-b[0],d[1]-b[1],d[2]-b[2]];return Math.hypot(x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])/2;};
const results=[];
for(const d of a.facade.doors){let intrusion=0;
 for(let i=0;i<skirt.raw.length;i+=18){const raw=skirt.raw,tri=[0,6,12].map(j=>Array.from(raw.slice(i+j,i+j+6)));
  const inside=a.partition(tri,[[0,52.25,true],[0,53.15,false],[2,d[0],true],[2,d[2],false],[1,Math.max(.08,d[1]),true],[1,d[3],false]]).inside;
  for(let j=1;j<inside.length-1;j++)intrusion+=area(inside[0],inside[j],inside[j+1]);
 }
 results.push(intrusion);assert(intrusion<1e-5, 'Skirting intrudes into Block A doorway: '+intrusion);
}
console.log('PASS Block A skirting remains outside all courtyard door openings',results);

// The May garden-end photos show a wider and deeper rear upper tread. Keep
// its original height and centre, and preserve the two other Block A treads.
for(const file of ['hope-photo-passage-ground.js','hope-photo-b-veranda.js','hope-photo-final-block-a.js','hope-photo-tank-plinths.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
}
const exterior=context.hopePhotoFinalBlockA;
const getMesh=id=>a.meshes.find(mesh=>mesh.id===id&&!mesh.hidden);
function bounds(mesh){
 assert(mesh?.raw?.length);
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<mesh.raw.length;i+=6)for(let axis=0;axis<3;axis++){
  low[axis]=Math.min(low[axis],mesh.raw[i+axis]);
  high[axis]=Math.max(high[axis],mesh.raw[i+axis]);
 }
 return {low,high};
}
const near=(v,n)=>assert(Math.abs(v-n)<1e-5,v+' differs from '+n);
const walk=bounds(getMesh(exterior.walk));
near(walk.high[0]-walk.low[0],.70);
const skirtRaw=getMesh('EX-A-HOPE-PHOTO-REAR-SKIRT').raw;
const plinth=[];
for(let i=0;i<skirtRaw.length;i+=36)plinth.push(bounds({raw:skirtRaw.slice(i,i+36)}));
const foundation=bounds(getMesh('EX-Afoundation')),floor=bounds(getMesh('EX-Afloor'));
const fullRiser=plinth.find(({low,high})=>Math.abs(low[1]-walk.high[1])<1e-5&&high[2]-low[2]>25);
assert(fullRiser,'dark foundation face runs continuously along the walkway');
near(fullRiser.low[0],foundation.high[0]+.001);
for(let i=0;i<3;i++){
 const step=getMesh('V12-A-DOOR-THRESHOLD-LANDING-'+i),{low,high}=bounds(step);
 const door=exterior.doorGaps[i],newTread=i===2;
 const leaf=bounds(getMesh('EX-A-V11-REAR-DOOR-'+i+'-WALL-LEAF-closed-LOWER-PANEL'));
 const overlap=plinth.filter(({low,high})=>low[2]<door[1]-1e-5&&high[2]>door[0]+1e-5);
 assert(overlap.every(({high})=>high[1]<=leaf.low[1]+1e-5),'dark plinth stays below the door leaf');
 const sill=overlap.find(({low,high})=>Math.abs(low[0]-floor.high[0])<1e-5&&Math.abs(high[1]-leaf.low[1])<1e-5);
 assert(sill,'dark sill meets the classroom floor and the lower edge of the door');
 near(sill.high[0],leaf.high[0]);
 near(sill.low[2],door[0]);
 near(sill.high[2],door[1]);
 near(high[0]-low[0],newTread?.45:.35);
 near(high[2]-low[2],newTread?1.30:1.18);
 near((high[2]+low[2])/2,(door[0]+door[1])/2);
 near(low[1],walk.high[1]);
 near(high[1],.085);
 assert(!step.photoOnly&&high[0]<walk.high[0]-.2);
 const [gapLo,gapHi]=exterior.accessGaps[i];
 near(gapLo,low[2]-.10);near(gapHi,high[2]+.10);
 assert(exterior.plants.every(([x,z,r])=>z+r<gapLo||z-r>gapHi));
 if(newTread){
  const tank=context.hopePhotoTankPlinths.rt03;
  assert(tank.centre[1]-tank.baseRadius>high[2]+4);
 }
}
console.log('PASS rear plinth, door sills, entrance treads, hedge gaps and tank clearance');
