// Executes real model/data and all inline JS in Node with a lightweight DOM mock.
// No browser/GPU, pixel correctness, CSS layout or accessibility rendering claim.
const fs=require('fs'),vm=require('vm'),path=require('path');let html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../dist/index.html'),'utf8');
const wallStart=" for(const [key,b] of Object.entries(buildings)){";
const wallEnd=" // Both A3 end faces now have exact V36 plaster/skirting on the original";
if(!html.includes(wallStart)||!html.includes(wallEnd))throw Error('Interior paint audit anchors changed');
const snapshot="meshes.filter(o=>['EX-A-V21-REAR-CLASSROOM-WALL','V36-A-ROOM-PAINT','V36-A-ROOM-SKIRT'].includes(o.id)).map(o=>({id:o.id,raw:Array.from(o.raw||[]),col:Array.from(o.col||[]),alpha:o.alpha,material:o.v8Material,hidden:!!o.hidden,photoOnly:!!o.photoOnly}))";
html=html.replace(wallStart," window.__interiorBefore="+snapshot+";\n"+wallStart).replace(wallEnd," window.__interiorAfter="+snapshot+";\n"+wallEnd);

const upperStart='// Complete the room-side green finish above the 3.18 m base wall.';
const upperEnd='// Refresh physical rain interception after all final geometry/retirement passes.';
const upperSnapshot="meshes.filter(o=>['EX-A-V9-OFFICE-CORRECTED-UPPER-WALL','EX-B-HIGH-WALL-TRAPEZOIDS'].includes(o.id)||o.id.includes('CLASSROOM-UPPER-INTERIOR')).map(o=>({id:o.id,raw:Array.from(o.raw||[]),col:Array.from(o.col||[]),material:o.v8Material,hidden:!!o.hidden,photoOnly:!!o.photoOnly}))";
if(!html.includes(upperStart)||!html.includes(upperEnd))throw Error('Upper interior audit anchors changed');
html=html.replace(upperStart,'window.__upperBefore='+upperSnapshot+';\n'+upperStart).replace(upperEnd,'window.__upperAfter='+upperSnapshot+';\n'+upperEnd);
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






const assert=require('node:assert/strict'),before=context.__interiorBefore,after=context.__interiorAfter;
const plane=58.75370903264467,z0=9.18,z1=25.455,lo=.135,hi=3.18,sourceId='EX-A-V21-REAR-CLASSROOM-WALL';
const sourceBefore=before.find(o=>o.id===sourceId),sourceAfter=after.find(o=>o.id===sourceId);
assert(sourceBefore&&sourceAfter,'actual replacement wall captured');
function onPlane(a,i,x=plane){return [0,6,12].every(j=>Math.abs(a[i+j]-x)<.001);}
function outsideBytes(o){const out=[];for(let i=0;i+17<o.raw.length;i+=18)if(!onPlane(o.raw,i))out.push(...o.raw.slice(i,i+18));return out;}
assert.deepEqual(outsideBytes(sourceAfter),outsideBytes(sourceBefore),'all exterior faces, aperture reveals and non-interior source triangles stay byte-exact');
assert.deepEqual(sourceAfter.col,sourceBefore.col,'exterior brick material colour retained');assert.equal(sourceAfter.material,sourceBefore.material,'exterior brick renderer retained');assert.equal(sourceAfter.alpha,sourceBefore.alpha);
function clips(poly,axis,value,greater){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a[axis]-value)*(greater?1:-1),db=(b[axis]-value)*(greater?1:-1),ia=da>=0,ib=db>=0;if(ia)out.push(a);if(ia!==ib){const t=da/(da-db);out.push(a.map((v,j)=>v+(b[j]-v)*t));}}return out;}
function boundedArea(records){let area=0;for(const o of records)for(let i=0;i+17<o.raw.length;i+=18){if(!onPlane(o.raw,i))continue;let p=[0,6,12].map(j=>[o.raw[i+j+1],o.raw[i+j+2]]);for(const [axis,n,greater]of [[0,lo,true],[0,hi,false],[1,z0,true],[1,z1,false]]){p=clips(p,axis,n,greater);if(p.length<3)break;}for(let j=1;j+1<p.length;j++)area+=Math.abs((p[j][0]-p[0][0])*(p[j+1][1]-p[0][1])-(p[j][1]-p[0][1])*(p[j+1][0]-p[0][0]))/2;}return area;}
const originalArea=boundedArea(before),finishedArea=boundedArea(after);assert(originalArea>25&&originalArea<40);assert(Math.abs(originalArea-finishedArea)<1e-4,'original interior solid area preserved exactly: no missing or doubled surface');
function hits(records,y,z){const found=new Set();for(const o of records){if(o.hidden)continue;for(let i=0;i+17<o.raw.length;i+=18){if(!onPlane(o.raw,i))continue;const a=o.raw,ay=a[i+1],az=a[i+2],by=a[i+7],bz=a[i+8],cy=a[i+13],cz=a[i+14],d=(bz-cz)*(ay-cy)+(cy-by)*(az-cz);if(Math.abs(d)<1e-10)continue;const u=((bz-cz)*(y-cy)+(cy-by)*(z-cz))/d,v=((cz-az)*(y-cy)+(ay-cy)*(z-cz))/d,w=1-u-v;if(u>=-1e-7&&v>=-1e-7&&w>=-1e-7)found.add(o.id);}}return [...found];}
let solid=0,open=0;for(let i=0;i<143;i++){const z=9.203+i*.11371;for(const y of [.199,.501,1.103,1.701,2.303,2.805,3.101]){const prior=hits(before,y,z),next=hits(after,y,z);assert.equal(next.length,prior.length,`solid/open mask and no overlay at y${y} z${z}`);if(prior.length){solid++;assert.equal(next[0],y<.265?'V36-A-ROOM-SKIRT':'V36-A-ROOM-PAINT',`correct finish at y${y} z${z}`);}else open++;}}
assert(solid>500&&open>100,'sample both walls and real window/door/vent holes');
const mint=after.find(o=>o.id==='V36-A-ROOM-PAINT'),skirt=after.find(o=>o.id==='V36-A-ROOM-SKIRT');assert.deepEqual(Array.from(mint.col),[138/255,181/255,142/255]);assert.deepEqual(Array.from(skirt.col),[48/255,58/255,52/255]);assert(!mint.photoOnly&&!skirt.photoOnly,'architectural finish remains when photo details are hidden');
console.log(JSON.stringify({pass:true,interiorArea_m2:originalArea,samples:solid+open,solidSamples:solid,openSamples:open,exteriorAndRevealsByteExact:true,originalOpeningsPreserved:true,noOverlaidWallFaces:true}));

// Upper green faces follow the existing outer silhouette at the real inner
// wall plane. The exterior-only sheets remain byte-for-byte unchanged.
const upperBefore=context.__upperBefore,upperAfter=context.__upperAfter;
for(const o of upperBefore){const n=upperAfter.find(q=>q.id===o.id);assert.deepEqual(Array.from(n.raw),Array.from(o.raw),'exterior upper triangles unchanged '+o.id);assert.deepEqual(n.col,o.col);assert.equal(n.material,o.material);}
const upperRows=[
 ['A','EX-A-V9-OFFICE-CORRECTED-UPPER-WALL',52.529709,52.713709,1,9.18,25.455,'FRONT'],
 ['A','EX-A-V9-OFFICE-CORRECTED-UPPER-WALL',58.937709,58.753709,-1,9.18,25.455,'REAR'],
 ['B','EX-B-HIGH-WALL-TRAPEZOIDS',14.996,15.18,1,11.825,36.32,'FRONT'],
 ['B','EX-B-HIGH-WALL-TRAPEZOIDS',21.854,21.67,-1,11.825,36.32,'REAR']
];
function areaFor(o,x,za,zb){let total=0;for(let i=0;i+17<o.raw.length;i+=18){if(!onPlane(o.raw,i,x))continue;let p=[0,6,12].map(j=>[o.raw[i+j+1],o.raw[i+j+2]]);for(const [axis,n,greater]of [[0,3.18,true],[1,za,true],[1,zb,false]]){p=clips(p,axis,n,greater);if(p.length<3)break;}for(let j=1;j+1<p.length;j++)total+=Math.abs((p[j][0]-p[0][0])*(p[j+1][1]-p[0][1])-(p[j][1]-p[0][1])*(p[j+1][0]-p[0][0]))/2;}return total;}
function pointHit(o,x,y,z){for(let i=0;i+17<o.raw.length;i+=18){if(!onPlane(o.raw,i,x))continue;const a=o.raw,ay=a[i+1],az=a[i+2],by=a[i+7],bz=a[i+8],cy=a[i+13],cz=a[i+14],d=(bz-cz)*(ay-cy)+(cy-by)*(az-cz);if(Math.abs(d)<1e-10)continue;const u=((bz-cz)*(y-cy)+(cy-by)*(z-cz))/d,v=((cz-az)*(y-cy)+(ay-cy)*(z-cz))/d,w=1-u-v;if(u>=-1e-7&&v>=-1e-7&&w>=-1e-7)return true;}return false;}
let upperSamples=0,upperArea=0;
for(const [block,id,outer,inner,normal,za,zb,side]of upperRows){const source=upperBefore.find(o=>o.id===id),panel=upperAfter.find(o=>o.id==='EX-'+block+'-CLASSROOM-UPPER-INTERIOR-'+side);assert(panel);assert(!panel.photoOnly&&!panel.hidden,'upper finish is architectural');assert.equal(panel.material,2);assert.deepEqual(Array.from(panel.col),[138/255,181/255,142/255]);const expected=areaFor(source,outer,za,zb),actual=areaFor(panel,inner,za,zb);assert(expected>.1);assert(Math.abs(expected-actual)<1e-4,'upper source silhouette area preserved '+block+side);upperArea+=actual;
 for(let i=0;i<panel.raw.length;i+=6){assert(Math.abs(panel.raw[i]-inner)<.001);assert.equal(panel.raw[i+3],normal);assert.equal(panel.raw[i+4],0);assert.equal(panel.raw[i+5],0);assert(panel.raw[i+1]>=3.18-.00001);assert(panel.raw[i+2]>=za-.00001&&panel.raw[i+2]<=zb+.00001);}
 for(let j=0;j<51;j++){const z=za+.017+(zb-za-.034)*(j+.137)/51;for(const y of [3.197,3.251,3.419,3.623,3.851,4.087,4.299]){assert.equal(pointHit(panel,inner,y,z),pointHit(source,outer,y,z),'upper finish solid/open outline '+block+side+' '+y+' '+z);upperSamples++;}}
}
console.log(JSON.stringify({pass:true,upperPanels:upperRows.length,upperArea_m2:upperArea,upperSamples,exteriorUpperByteExact:true,inwardNormals:true,fullHeightClassroomFinish:true}));

// A3 architectural finish remains when photographic details are hidden.
const cpu=context.__audit,oldPhoto=cpu.state.photo,oldExisting=cpu.state.existing;cpu.state.photo=false;cpu.state.existing=true;
for(const id of ['V16-INTERIOR-A3-MINT','V16-INTERIOR-A3-SKIRT']){const o=cpu.meshes.find(m=>m.id===id);assert(o&&!o.photoOnly);assert(cpu.canRender(o),'A3 architectural finish remains when photographic details are hidden');}
cpu.state.photo=oldPhoto;cpu.state.existing=oldExisting;
console.log(JSON.stringify({pass:true,a3ArchitecturalFinishVisible:true}));
