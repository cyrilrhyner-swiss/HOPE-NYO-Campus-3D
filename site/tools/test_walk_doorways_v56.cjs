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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('window.HopeRainUI.init({')?scripts[i].replace("Object.assign(v8Info,{version:'V13',date:'2026-10-22',trees:", "window.__treeWalk=walkBlocked;Object.assign(v8Info,{version:'V13',date:'2026-10-22',trees:").replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={meshes,canRender,buildWalkBarriers,moveNavigationEye,v9FacadeRegistration,v11RearDoorData,v45BWoodlandDoorData,blocked:(x,z)=>walkBlocked(x,z),v13TreeInventory,v13PriorWalkBlocked,v13TreesAreVisible,nav,hopeCpuRoom,hopeRoomIndex,hopeSourcePositions,hopeRoomPowers,hopeWindowPower,FS,state,hopeLampGeometry,hopeLightRooms};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');



const a=context.__audit,assert=require('node:assert/strict');a.state.existing=true;a.state.proposed=true;a.state.trees=false;a.state.furniture=false;a.nav.eye=[15,1.72,18];
function expectHeight(id,bottom,top){
 const mesh=a.meshes.find(part=>part.id===id);
 assert(mesh,id+' is present');
 let low=Infinity,high=-Infinity;
 for(let i=1;i<mesh.raw.length;i+=6){
  low=Math.min(low,mesh.raw[i]);high=Math.max(high,mesh.raw[i]);
 }
 assert(Math.abs(low-bottom)<.00001&&Math.abs(high-top)<.00001,id+' height');
}
for(const mode of ['open','closed']){
 const rear='EX-A-V11-REAR-DOOR-2-WALL-LEAF-'+mode;
 expectHeight(rear+'-LOWER-PANEL',.13,1.15);
 expectHeight(rear+'-MID-RAIL',1.12,1.18);
 expectHeight(rear+'-UPPER-GLAZING',1.15,2.36);
 expectHeight(rear+'-HANDLE',.94,1.03);
 for(const i of [0,1])expectHeight('EX-A-V11-REAR-DOOR-'+i+'-WALL-LEAF-'+mode+'-LOWER-PANEL',.13,1);
}
const doors=[];
for(const [i,d] of a.v45BWoodlandDoorData.entries())doors.push({name:'B-front-'+i,x:15.09,z:(d[0]+d[1])/2,axis:'x'});
for(const [i,d] of a.v9FacadeRegistration.doors.entries())doors.push({name:'A-front-'+i,x:52.623709,z:(d[0]+d[2])/2,axis:'x'});
for(const block of a.v11RearDoorData)for(const [i,d] of block.doors.entries())doors.push({name:block.block+'-rear-'+i,x:(block.wallX[0]+block.wallX[1])/2,z:(d[0]+d[1])/2,axis:'x'});
for(const [i,d] of context.hopeR28Proposal.getData().doors.entries())doors.push({name:'proposal-'+i,x:(d.opening[0]+d.opening[1])/2,z:d.hinge[1],axis:'z'});
context.hopeDoorControls.setAll(true);
for(const furniture of [false,true]){a.state.furniture=furniture;for(const d of doors){for(const off of [-.4,-.2,0,.2,.4]){const x=d.x+(d.axis==='x'?off:0),z=d.z+(d.axis==='z'?off:0);assert(!a.blocked(x,z),`open ${d.name} at ${x},${z}; furniture=${furniture}`);}}}a.nav.mode='walk';a.nav.eye=[14.35,1.72,19.025735];for(let i=0;i<30;i++)a.moveNavigationEye(.05,0,0);assert(a.nav.eye[0]>15.7,'walking crosses open Block B front door into room');for(let i=0;i<30;i++)a.moveNavigationEye(-.05,0,0);assert(a.nav.eye[0]<14.5,'walking crosses open Block B front door out of room');assert(a.blocked(15.09,19.925735),'adjacent B wall remains solid');assert(a.blocked(27.9,10.209568),'adjacent proposal wall remains solid');
context.hopeDoorControls.setAll(false);
for(const d of doors){assert(a.blocked(d.x,d.z),`closed ${d.name} must remain solid`);}
console.log(`PASS: ${doors.length} classroom doors in A, B and proposal; open centre paths pass with furniture on/off, adjacent walls and closed doors block (both directions). Scene mock; no browser test.`);
