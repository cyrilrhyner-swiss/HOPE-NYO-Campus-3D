// Executes real model/data and all inline JS in Node with a lightweight DOM mock.
// No browser/GPU, pixel correctness, CSS layout or accessibility rendering claim.
const fs=require('fs'),vm=require('vm'),path=require('path');let html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../dist/index.html'),'utf8');
html=html.replace(' if(!depthState)for(let f of faces)', ' window.__cpuFacesAudit=faces;window.__cpuBspActive=a1Depth;\n if(!depthState)for(let f of faces)');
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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function drawCpu()')?scripts[i].replace('window.HopeRainUI.init({','window.__rainInit=window.HopeRainUI.init;window.HopeRainUI.init=api=>{window.__rainApi=api;window.__rainInit(api)};window.HopeRainUI.init({').replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={drawCpu,screenPoint,depthPlane:hopeCpuA1DepthPlane,splitDepth:hopeCpuSplitA1Depth,surfaceAlpha:hopeSurfaceAlpha,draft:notes=>{document.getElementById("v15Notes").value=notes;v15LensFov+=1;v15RememberDraft()},calibration:v15CalibrationAPI,meshes,canRender,state,section,nav,goView,walkBlocked,cutPolyWorld,hopeConstructionClipHeight,special:()=>JSON.stringify({v14FurnitureView,v17FurnitureReviewRoofs,v26ToiletReviewPrior,v26KitchenReviewState,v31TeacherReviewState}),setNavigationMode,openCompare,closeCompare,v15Store,v15Drafts,view:()=>({cam:JSON.parse(JSON.stringify(cam)),dest:JSON.parse(JSON.stringify(dest)),savedOrbit:JSON.parse(JSON.stringify(savedOrbit)),activeCameraKey,currentPhoto,fov:v15LensFov,roll:v15LensRoll,v8Only,compareOpen:!comparePanel.hidden,section:JSON.parse(JSON.stringify(section)),state:JSON.parse(JSON.stringify(state)),nav:{mode:nav.mode,eye:[...nav.eye],speed:nav.speed}})};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');






const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
a.openCompare('oct26_a_baby');const canvas=ids.get('view');canvas.clientWidth=870;canvas.clientHeight=652;
const pose=context.hopeCameraFitBridge.state().pose,eye=pose.eye,source=a.meshes.map(o=>({o,raw:o.raw,values:o.raw?.slice(),col:o.col&&Array.from(o.col)})),saved=JSON.stringify(a.v15Store.exportObject().views);
a.drawCpu();assert(context.__cpuBspActive,'reported Baby view activates depth partition');
function lastOpaque(x,y){let hit=null;for(const f of context.__cpuFacesAudit){if(a.surfaceAlpha(f[7],true)<.999)continue;const ax=f[1],ay=f[2],bx=f[3],by=f[4],cx=f[5],cy=f[6],d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-9)continue;const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d,w=1-u-v;if(u>=-1e-9&&v>=-1e-9&&w>=-1e-9)hit=f[7].id;}return hit;}
const probes=[[.835,.44],[.85,.43],[.82,.46],[.79,.45],[.86,.5]];
for(const [u,v]of probes)assert.equal(lastOpaque(u*870,v*652),'V36-A-ROOM-PAINT','reported brown patch is opaque green '+u+','+v);
const sub=(x,y)=>x.map((v,i)=>v-y[i]),dot=(x,y)=>x.reduce((sum,v,i)=>sum+v*y[i],0),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
function rayHit(tri,dir){const e1=sub(tri[1],tri[0]),e2=sub(tri[2],tri[0]),h=cross(dir,e2),det=dot(e1,h);if(Math.abs(det)<1e-10)return Infinity;const t=sub(eye,tri[0]),u=dot(t,h)/det;if(u<0||u>1)return Infinity;const q=cross(t,e1),v=dot(dir,q)/det;if(v<0||u+v>1)return Infinity;const distance=dot(e2,q)/det;return distance>1e-6?distance:Infinity;}
function nearestOpaque(target){const dir=sub(target,eye);let nearest=Infinity,id=null;for(const o of a.meshes){if(!a.canRender(o)||!o.raw||a.surfaceAlpha(o,true)<.999)continue;for(let i=0;i+17<o.raw.length;i+=18){const t=rayHit([0,6,12].map(j=>[o.raw[i+j],o.raw[i+j+1],o.raw[i+j+2]]),dir);if(t<nearest){nearest=t;id=o.id;}}}return id;}
let greenChecks=0,boardChecks=0;
for(let j=0;j<13;j++)for(const y of [.45,.8,1.3,1.8,2.3,2.75,3.05]){const world=[52.91+j*.46,y,9.18],p=a.screenPoint(world);if(!p||p.x<0||p.x>870||p.y<0||p.y>652)continue;const expected=nearestOpaque(world);if(!['V36-A-ROOM-PAINT','R28-EXISTING-nursery_baby-blackboard'].includes(expected))continue;assert.equal(lastOpaque(p.x,p.y),expected,'painter matches physical opaque wall/board at '+world.join(','));if(expected==='V36-A-ROOM-PAINT')greenChecks++;else boardChecks++;}
assert(greenChecks>10&&boardChecks>5,'grid covers both green wall and foreground blackboard');
const sy=Math.sin(pose.yaw),cy=Math.cos(pose.yaw),se=Math.sin(pose.el),ce=Math.cos(pose.el),angle=pose.rollDeg*Math.PI/180,c=Math.cos(angle),sn=Math.sin(angle),right=[cy,0,-sy],up=[-sy*se,ce,-cy*se],forward=[-sy*ce,-se,-cy*ce],tan=Math.tan(pose.fovDeg*Math.PI/360);
function screenRayTarget(u,v){const x=-(u-.5)*2*tan*(870/652),y=(.5-v)*2*tan;return eye.map((n,j)=>n+forward[j]+(right[j]*c-up[j]*sn)*x+(up[j]*c+right[j]*sn)*y);}
// The nursery table occupies the old (.4,.9) floor probe in the surveyed room.
const floorProbes=[[.65,.85],[.8,.9],[.5,.73]],floorResults=[];
for(const [u,v]of floorProbes){const expected=nearestOpaque(screenRayTarget(u,v)),actual=lastOpaque(u*870,v*652);assert.equal(expected,'EX-Afloor','physical floor probe is grey classroom floor '+u+','+v);assert.equal(actual,expected,'Canvas floor occlusion matches physical nearest floor '+u+','+v);floorResults.push(actual);}
assert(!a.depthPlane([55,.135,12]),'below-floor observer keeps original draw order');
const floorPoly=[[53,0,12],[55,.3,12],[57,0,14]],floorParts=a.splitDepth(floorPoly,1,.13);assert.equal(floorParts.length,2);for(const part of floorParts)for(const p of part.poly)assert(part.bucket===0?p[1]<=.13+1e-8:p[1]>=.13-1e-8,'split floor polygon into exact halfspaces');

for(const m of source){assert.equal(m.o.raw,m.raw,'CPU partition does not replace source buffers');assert.deepEqual(m.o.raw,m.values,'CPU partition does not alter vertices');assert.deepEqual(m.o.col&&Array.from(m.o.col),m.col,'source materials stay unchanged');}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'drawing does not change saved cameras');
for(const outside of [[55,2,8],[55,2,20],[52,2,12],[60,2,12],[55,5,12],[18.5,2,24]])assert(!a.depthPlane(outside),'other observers retain prior draw order');
assert(!a.depthPlane([55,2,9.18]));
const poly=[[53,0,8],[55,3,10],[57,0,10]],copy=JSON.stringify(poly),parts=a.splitDepth(poly);assert.equal(JSON.stringify(poly),copy,'partition input unchanged');assert.equal(parts.length,2);for(const part of parts)for(const p of part.poly)assert(part.bucket===0?p[2]<=9.18+1e-8:p[2]>=9.18-1e-8);
const area=poly=>poly.slice(1,-1).reduce((sum,p,i)=>sum+Math.hypot(...cross(sub(p,poly[0]),sub(poly[i+2],poly[0])))/2,0);assert(Math.abs(parts.reduce((sum,p)=>sum+area(p.poly),0)-area(poly))<1e-8,'partition preserves polygon area');
console.log(JSON.stringify({pass:true,reportedPatchProbes:probes.length,physicalFloorProbes:floorProbes.length,greenWallGridChecks:greenChecks,foregroundBlackboardChecks:boardChecks,sourceBuffersAndMaterialsUnchanged:true,outsideObserversUnchanged:true,savedViewsUnchanged:true}));
