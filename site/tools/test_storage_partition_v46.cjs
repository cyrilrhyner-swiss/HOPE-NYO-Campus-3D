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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function drawCpu()')?scripts[i].replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={meshes,canRender,hopeCpuRoom,hopeRoomIndex,hopeSourcePositions,hopeRoomPowers,hopeWindowPower,FS,state,hopeLampGeometry,hopeLightRooms,buildWalkBarriers,walkBlocked,nav};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}

const assert=require('node:assert/strict'),a=context.__audit,e=context.hopeStoragePartition;
assert(e&&e.roomCount===2);const wall=a.meshes.find(m=>m.id==='V49-STORAGE-PARTITION-WALL');assert(wall&&!wall.hidden&&!wall.roof&&wall.cat==='existing');
const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let k=0;k<wall.raw.length;k+=6)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],wall.raw[k+j]);hi[j]=Math.max(hi[j],wall.raw[k+j]);}
const near=(x,y)=>assert(Math.abs(x-y)<2e-5,`${x} ≈ ${y}`);
near(lo[0],56.673417);near(hi[0],56.843417);near(lo[2],2.70);near(hi[2],6.84);assert(lo[1]<.02);
for(const z of [2.70,6.84]){const roof=2.75+.26*(z-1.35)/5.84+.012;let top=-Infinity;for(let k=0;k<wall.raw.length;k+=6)if(Math.abs(wall.raw[k+2]-z)<1e-5)top=Math.max(top,wall.raw[k+1]);near(top,roof);}
assert(lo[0]>e.frontDoor[1]);assert(hi[0]<56.91,'divider fits between doorway and right window');
const barriers=a.buildWalkBarriers().filter(b=>b.o===wall);assert(barriers.length>=4,'new masonry participates in real walking collision');a.nav.eye=[56.758417,1.7,4.5];assert(a.walkBlocked(56.758417,4.5),'walking cannot pass through new partition');
const doors=Object.keys(context.hopeDoorControls.getState()).filter(k=>k.startsWith('storage-'));assert.equal(doors.length,3,'all existing storage doors retained');
assert.equal(a.hopeRoomIndex(55,1.2,4.5),11);assert.equal(a.hopeRoomIndex(58,1.2,4.5),11);assert.equal(a.hopeRoomIndex(56.758417,1.2,4.5),-1,'solid wall does not receive interior-volume glow');
const room=a.hopeLightRooms[11];assert.equal(room.p.length,2);assert.equal(room.areas.length,2);assert(room.p[0][0]<room.areas[0][2]&&room.p[1][0]>room.areas[1][0]);
for(const [name,slot]of [['L',0],['R',1]]){const patches=a.meshes.filter(m=>m.hopeApertureIds?.includes('V49-STORAGE-WINDOW-'+name+'-GLASS'));assert(patches.length>0);assert(patches.every(m=>m.hopeSourceSlot===slot),'window uses lamp from its own room');}
console.log('PASS: two storage rooms, full-depth sloped-top divider, door/window clearances, actual walking barriers, three exterior doors preserved, separate bounded lamp/window paths. Mocked DOM/Canvas, no browser/GPU visual test.');
