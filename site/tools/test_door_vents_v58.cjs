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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function drawCpu()')?scripts[i].replace("Object.assign(v8Info,{version:'V13',date:'2026-10-22',trees:", "window.__treeWalk=walkBlocked;Object.assign(v8Info,{version:'V13',date:'2026-10-22',trees:").replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={meshes,canRender,buildWalkBarriers,moveNavigationEye,v9FacadeRegistration,v11RearDoorData,v45BWoodlandDoorData,blocked:(x,z)=>walkBlocked(x,z),v13TreeInventory,v13PriorWalkBlocked,v13TreesAreVisible,nav,hopeCpuRoom,hopeRoomIndex,hopeSourcePositions,hopeRoomPowers,hopeWindowPower,FS,state,hopeLampGeometry,hopeLightRooms};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');



const a=context.__audit,assert=require('node:assert/strict');
const data=context.hopeR28Proposal.getData(),ms=a.meshes.filter(o=>!o.hidden&&o.cat==='proposed');
function cross(u,v){return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]}function dot(u,v){return u[0]*v[0]+u[1]*v[1]+u[2]*v[2]}function sub(u,v){return u.map((n,i)=>n-v[i])}
function intersects(o,org,dir,max){for(let k=0;k<o.raw.length;k+=18){let p=[...o.raw.slice(k,k+3)],q=[...o.raw.slice(k+6,k+9)],r=[...o.raw.slice(k+12,k+15)],e1=sub(q,p),e2=sub(r,p),h=cross(dir,e2),det=dot(e1,h);if(Math.abs(det)<1e-8)continue;let f=1/det,s=sub(org,p),u=f*dot(s,h);if(u < -1e-6 || u > 1+1e-6)continue;let qv=cross(s,e1),v=f*dot(dir,qv);if(v < -1e-6 || u+v > 1+1e-6)continue;let t=f*dot(e2,qv);if(t>=0&&t<=max)return true;}return false;}
assert.equal(data.doors.length,6);
for(let i=0;i<6;i++){
 const d=data.doors[i],a0=d.opening[0],b0=d.opening[1],z=d.face==='rear'?data.bounds[1]:data.bounds[3]-.2;
 const m=ms.find(o=>o.id.endsWith('R28-DOOR-'+i+'-MASONRY-OPEN-VENT'));assert(m,'door vent '+i);assert.equal(m.v46MatchesExisting,true);assert.equal(m.v46VentCells,4);
 const wall=ms.filter(o=>/R28-WALL-|R28-DOOR-\d+-(?:HEADER|INSIDE-HEADER)/.test(o.id));
 for(const x of [a0+.12,(a0+b0)/2,b0-.12])for(const y of [2.50,2.62,2.75])for(const o of wall)assert(!intersects(o,[x,y,z-.03],[0,0,1],.26),'opaque wall blocks opening '+i+' '+o.id);
 const lower=ms.find(o=>o.id.endsWith('R28-DOOR-'+i+'-HEADER-BELOW-VENT')),upper=ms.find(o=>o.id.endsWith('R28-DOOR-'+i+'-HEADER-ABOVE-VENT'));assert(lower&&upper,'retained support/header '+i);
 assert(intersects(lower,[(a0+b0)/2,2.425,z-.03],[0,0,1],.26));assert(intersects(upper,[(a0+b0)/2,2.90,z-.03],[0,0,1],.26));
}
assert(!ms.some(o=>/CANDIDATE-EXIT-(SIGN|MARK)/.test(o.id)));
assert.equal(context.hopeProposalVentilation.doorVentsPerRoom,2);assert.equal(context.hopeProposalVentilation.doorVentWidth_m,1.2);
console.log('PASS: all six door openings have full-depth masonry-free vent bands, matching existing-style modules, headers and no old signs. Model mock; engineering review required.');
