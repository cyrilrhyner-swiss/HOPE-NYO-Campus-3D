// Executes real model/data and all inline JS in Node with a lightweight DOM mock.
// No browser/GPU, pixel correctness, CSS layout or accessibility rendering claim.
const fs=require('fs'),vm=require('vm'),path=require('path');let html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../dist/index.html'),'utf8');
const roofStart=" const sourceIds=['EX-A-PULT-MAIN','EX-A-ROOF-SOFFIT','EX-A-V18-NURSERY-TRANSLUCENT-SHEET-TOP','EX-A-V18-NURSERY-TRANSLUCENT-SHEET-UNDERSIDE'];";
const roofEnd=" notes.roof.sheets=zRanges.map(([z0,z1])=>({x0,x1,z0,z1,estimated:true}));";
if(!html.includes(roofStart)||!html.includes(roofEnd))throw Error('Roof clipping audit anchors changed');
const snapshot="meshes.filter(o=>sourceIds.includes(o.id)||o.v36DaylightRoof).map(o=>({id:o.id,raw:Array.from(o.raw||[]),alpha:o.alpha,daylight:!!o.v36DaylightRoof,oldTranslucent:!!o.v18TranslucentNurserySheet}))";
html=html.replace(roofStart,roofStart+"\n window.__roofBefore="+snapshot+";").replace(roofEnd,roofEnd+"\n window.__roofAfter="+snapshot+";");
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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function drawCpu()')?scripts[i].replace('window.HopeRainUI.init({','window.__rainInit=window.HopeRainUI.init;window.HopeRainUI.init=api=>{window.__rainApi=api;window.__rainInit(api)};window.HopeRainUI.init({').replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={draft:notes=>{document.getElementById("v15Notes").value=notes;v15LensFov+=1;v15RememberDraft()},calibration:v15CalibrationAPI,meshes,canRender,state,section,nav,goView,walkBlocked,cutPolyWorld,hopeConstructionClipHeight,special:()=>JSON.stringify({v14FurnitureView,v17FurnitureReviewRoofs,v26ToiletReviewPrior,v26KitchenReviewState,v31TeacherReviewState}),setNavigationMode,openCompare,closeCompare,v15Store,v15Drafts,view:()=>({cam:JSON.parse(JSON.stringify(cam)),dest:JSON.parse(JSON.stringify(dest)),savedOrbit:JSON.parse(JSON.stringify(savedOrbit)),activeCameraKey,currentPhoto,fov:v15LensFov,roll:v15LensRoll,v8Only,compareOpen:!comparePanel.hidden,section:JSON.parse(JSON.stringify(section)),state:JSON.parse(JSON.stringify(state)),nav:{mode:nav.mode,eye:[...nav.eye],speed:nav.speed}})};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');






const assert=require('node:assert/strict');
const before=context.__roofBefore,after=context.__roofAfter,report=context.hopeV36ClassroomEnvelope.getReport().roof;
assert.equal(before.length,4);assert.equal(report.sheets.length,3);
const close=(a,b,t=1e-5)=>assert(Math.abs(a-b)<=t,`${a} differs from ${b}`),under=o=>/SOFFIT|UNDERSIDE/.test(o.id);
const triOf=raw=>Array.from({length:raw.length/18},(_,i)=>[0,1,2].map(j=>raw.slice(i*18+j*6,i*18+j*6+3)));
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const tris=ms=>ms.flatMap(o=>triOf(o.raw));
const area=t=>Math.hypot(...cross(sub(t[1],t[0]),sub(t[2],t[0])))/2;
const areaOf=ms=>tris(ms).reduce((s,t)=>s+area(t),0);
for(const isUnder of [false,true]){
 const b=before.filter(o=>under(o)===isUnder),a=after.filter(o=>under(o)===isUnder);
 close(areaOf(a),areaOf(b),.004);
 const planes=tris(b).filter(t=>area(t)>1e-8).map(t=>{const n=cross(sub(t[1],t[0]),sub(t[2],t[0])),length=Math.hypot(...n);return {p:t[0],n:n.map(v=>v/length)};});
 for(const t of tris(a).filter(t=>area(t)>1e-8))assert(planes.some(p=>t.every(v=>Math.abs(dot(sub(v,p.p),p.n))<.00005)),'new roof triangle preserves an original roof plane/slope');
}
const contains=(t,x,z)=>{
 const [a,b,c]=t.map(v=>[v[0],v[2]]),den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-10)return false;
 const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(z-c[1]))/den,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(z-c[1]))/den;return u>-1e-7&&v>-1e-7&&u+v<1+1e-7;
};
const count=(ms,x,z)=>tris(ms.filter(o=>!under(o))).filter(t=>contains(t,x,z)).length;
const glass=after.filter(o=>o.daylight),opaque=after.filter(o=>!o.daylight);
for(const o of glass)for(const t of triOf(o.raw))for(const [x,,z]of t)assert(report.sheets.some(s=>x>=s.x0-.00001&&x<=s.x1+.00001&&z>=s.z0-.00001&&z<=s.z1+.00001),'glass stays inside one translated sheet');
const eave=Math.max(...tris(before.filter(o=>o.id==='EX-A-PULT-MAIN')).flat().map(v=>v[0]));
for(const [i,s]of report.sheets.entries()){
 close(s.z1-s.z0,1.4);close(s.x0,52.843709);close(s.x1,eave);close((s.z0+s.z1)/2,[15.7,23.89,32.07][i]);
 for(const fx of [.17,.43,.78,.94,.99])for(const fz of [.21,.54,.83]){
  const x=s.x0+(s.x1-s.x0)*fx,z=s.z0+(s.z1-s.z0)*fz;
  assert(count(before,x,z)>0);assert.equal(count(glass,x,z),count(before,x,z),'new sheet has continuous roof coverage');assert.equal(count(opaque,x,z),0,'ordinary roof does not cover new daylight sheet');
 }
}
// Check the previous sheet centres and the old V18 patch: their physical roof
// coverage remains, but all restored portions are now ordinary opaque roof.
for(const [x,z]of [[55.4137,13.2],[55.4137,21.39],[55.4137,29.57],[53.63,29.43]]){
 assert(count(before,x,z)>0);assert.equal(count(after,x,z),count(before,x,z),'retired sheet position has no roof hole or overlapping duplicate');assert.equal(count(glass,x,z),0,'retired position no longer transmits light');assert.equal(count(opaque,x,z),count(before,x,z));
}
for(const o of after.filter(o=>o.id.includes('V18-NURSERY-TRANSLUCENT'))){assert.equal(o.alpha,1);assert(!o.oldTranslucent,'old small A3 rooflight restored opaque');}
assert.equal(report.positionReview.translationAlongBuilding_m,2.5);
console.log(JSON.stringify({pass:true,sheets:3,widthPreserved_m:1.4,translation_m:2.5,roofAreaPreserved:true,roofSlopePreserved:true,oldPatchRestored:true,samples:49}));

// Compare the real scene against its window-only lighting field. Rooflight
// scatter belongs under the nursery strips and leaves architecture untouched.
const a=context.__audit,roofApi=context.hopeV36ClassroomEnvelope;
const roofMeshes=a.meshes.filter(o=>o.v36DaylightRoof).map(o=>({o,raw:o.raw,alpha:o.alpha}));
const saved=JSON.stringify(a.v15Store.exportObject().views);
const script=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-classroom-daylight.js'),'utf8');
vm.runInContext('window.hopeV36ClassroomEnvelope=undefined;\n'+script,context);
const windowOnly=context.HopeClassroomDaylight;
assert(windowOnly,'the live classroom receiver scene initializes the window-only field');
vm.runInContext('delete window.HopeClassroomDaylight',context);
context.hopeV36ClassroomEnvelope=roofApi;
vm.runInContext(script,context);
const combined=context.HopeClassroomDaylight;
assert.equal(combined.rooms.filter(r=>r.id.startsWith('nursery_')&&r.rooflights===1).length,3);
assert(combined.rooms.filter(r=>r.id.startsWith('P')).every(r=>r.rooflights===0));
const delta=(x,z,c)=>{
 const i=64+Math.floor((x-52.35)*64/7.3),j=Math.floor((z-8)*combined.height/29.5);
 const index=4*(i+j*combined.width)+c;
 return combined.field[index]-windowOnly.field[index];
};
for(const s of report.sheets){
 const z=(s.z0+s.z1)*.5;
 assert(delta(56,z,0)>35&&delta(56,z,1)>45,'daylight is strongest below its own roof strip');
 assert(delta(56,s.z0-2,1)<5,'upper daylight fades outside the photographed strip');
}
for(let i=0;i<combined.field.length;i++){
 const x=Math.floor(i/4)%combined.width;
 if(x<64||x===64||x===127||i%4>1){
  assert.equal(combined.field[i],windowOnly.field[i],'primary light, contact shadows and reflection columns retain their values');
 }
}
const floor=a.meshes.find(o=>o.id==='EX-Afloor'),face=Array(18).fill(0);
face[7]=floor;face[9]=1;face[11]=56;face[12]=.13;
const view={eye:[56,1.6,15],inverseVP:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]};
assert.equal(typeof combined.sampler(face,{...view,classroomEnclosed:2,daylight:.3},800,600),'function');
assert.equal(combined.sampler(face,{...view,classroomEnclosed:2,daylight:0},800,600),null,'no skylight contribution at night');
assert.equal(combined.sampler(face,{...view,classroomEnclosed:0,daylight:.3},800,600),null,'roof cutaway uses the ordinary lighting');
assert(roofMeshes.every(({o,raw,alpha})=>o.raw===raw&&o.alpha===alpha));
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved);
console.log('PASS all three nursery rooflights add local daytime wash while preserving roof panels, classroom geometry and saved views');
