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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(i===4?scripts[i].replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={meshes,canRender,hopeCpuRoom,hopeRoomIndex,hopeSourcePositions,hopeRoomPowers,hopeWindowPower,FS,state,hopeLampGeometry,hopeLightRooms};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');

const a=context.__audit,assert=require('node:assert/strict');
assert(a,'Render core instrumentation installed');

const report=context.hopeStreetFrontage.getReport();
assert.equal(report.clearOpening[1]-report.clearOpening[0],4);
assert.equal(report.road.unchangedPolygon,false);
assert.equal(report.counts.stays,2);
assert.equal(report.piers.length,2);
assert(report.addedMeshIds.every(id=>id.startsWith('V46-STREET-')));
const parts=a.meshes.filter(m=>m.hopeStreetDetail),fence=parts.filter(m=>/FENCE|PIERS/.test(m.id));
assert(parts.length>=10);
assert(fence.every(m=>a.canRender(m)), 'new fence is renderable');
assert(parts.every(m=>m.cat!=='trees'&&m.cat!=='tanks'));
const allVertices=parts.flatMap(m=>Array.from(m.raw));assert(allVertices.every(Number.isFinite));
const clear=[10.975,14.975];
for(const m of fence)for(let i=0;i<m.raw.length;i+=6)assert(m.raw[i]<=clear[0]+1e-5||m.raw[i]>=clear[1]-1e-5,'no vertex intrudes into 4m entrance '+m.id);
for(const p of report.postCentres){
 const onAxis=report.runs.some(r=>{const dx=r.b[0]-r.a[0],dz=r.b[1]-r.a[1],length=Math.hypot(dx,dz),along=((p[0]-r.a[0])*dx+(p[1]-r.a[1])*dz)/length;return along>=-.001&&along<=length+.001&&Math.abs((p[0]-r.a[0])*dz-(p[1]-r.a[1])*dx)/length<.001});
 assert(onAxis,'post stays on current plan axis');
}
const retired=a.meshes.filter(m=>m.v46StreetRetired);assert(retired.every(m=>m.hidden));
assert(retired.length>30, 'original frontage wire/post meshes were retired');
console.log('PASS: street details finite/renderable; current fence axes and road bounds preserved; 4m clear entrance; two piers; no added trees/tanks.');
console.log(JSON.stringify({parts:parts.length,posts:report.counts.posts,meshDiagonals:report.counts.wireSegments,stones:report.counts.stones,grassTufts:report.counts.grassTufts,retired:retired.length}));
assert.equal(report.v47RoadDetails.surfaceMaterial,32);
assert.equal(report.v47RoadDetails.leaves,190);
assert.equal(report.v47RoadDetails.grassTufts,100);
const road=a.meshes.find(m=>m.id==='site-P_ROAD');assert.equal(road.v8Material,32);
const more=a.meshes.filter(m=>m.id.startsWith('V47-STREET-'));assert.equal(more.length,5);
assert(more.every(m=>a.canRender(m)&&Array.from(m.raw).every(Number.isFinite)));
assert(more.every(m=>m.cat==='terrain'||m.cat==='landscape'));
for(const m of more.filter(x=>x.id.includes('LEAF')))for(let i=0;i<m.raw.length;i+=18){const v=m.raw;const uy=(v[i+8]-v[i+2])*(v[i+12]-v[i])-(v[i+6]-v[i])*(v[i+14]-v[i+2]);assert(uy>0,'leaf triangles face upwards');}
console.log('PASS: road-only earth shading, low verge and upward-facing leaf geometry; old frontage invariants retained.');
context.v50ShowSelected({object:'V47-STREET-LEAF-LITTER-0',pos:[55,0,0]});
assert.equal(document.getElementById('v50ObjectInfo').hidden,false,'new roadside debris selects road description');
console.log('PASS: new roadside details delegate to road selection.');

const verge=a.meshes.find(m=>m.id==='V48-ROAD-OUTER-GREEN-VERGE');
assert(verge && a.canRender(verge));
assert.equal(report.road.widenedBy_m,4);assert.equal(report.road.modelWidth_m,9);assert.equal(report.road.outerVergeWidth_m,.5);
for(const [obj,expected] of [[road,9],[verge,.5]]){
 const vv=obj.raw, xs=Array.from({length:vv.length/6},(_,i)=>vv[i*6]), xmin=Math.min(...xs),xmax=Math.max(...xs);
 assert(Math.abs(xmin+13.07)<.001 && Math.abs(xmax-64.85)<.001,'whole site frontage');
 for(const x of [xmin,xmax]){const zs=[];for(let i=0;i<vv.length;i+=6)if(Math.abs(vv[i]-x)<.001)zs.push(vv[i+2]);assert(Math.abs(Math.max(...zs)-Math.min(...zs)-expected)<.0001,'requested width');}
 for(let i=0;i<vv.length;i+=18){const uy=(vv[i+8]-vv[i+2])*(vv[i+12]-vv[i])-(vv[i+6]-vv[i])*(vv[i+14]-vv[i+2]);assert(uy>0,'ground triangles face upward');}
}
for(const x of [-13.07,64.85]){const values=o=>{const z=[];for(let i=0;i<o.raw.length;i+=6)if(Math.abs(o.raw[i]-x)<.001)z.push(o.raw[i+2]);return z};assert(Math.abs(Math.min(...values(road))-Math.max(...values(verge)))<.0001,'verge touches road, no gap');}
assert(a.meshes.filter(x=>x.id==='V48-ROAD-OUTER-GREEN-VERGE').length===1);
context.v50ShowSelected({object:'V48-ROAD-OUTER-GREEN-VERGE',pos:[0,0,0]});assert.equal(document.getElementById('v50ObjectInfo').hidden,false);
console.log('PASS: widened 4m to 9m, continuous 0.5m verge over whole frontage, shared edge, upward winding and selection; site geometry intact.');
