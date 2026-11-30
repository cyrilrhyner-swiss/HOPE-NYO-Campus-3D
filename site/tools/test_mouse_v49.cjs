// Executes real model/data and all inline JS in Node with a lightweight DOM mock.
// No browser/GPU, pixel correctness, CSS layout or accessibility rendering claim.
const fs=require('fs'),vm=require('vm'),path=require('path');const html=fs.readFileSync(process.argv[2]||process.argv[2]||path.join(__dirname,'../dist/index.html'),'utf8');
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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(i===4?scripts[i].replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={nav,getCam:()=>cam,setCam:(v)=>{cam=v},setProject:(v)=>{v21UsesStandardPhotoProjection=()=>v},setPick:(f)=>{pickAt=f},cameraMatrix,getVp:()=>vp,navRight,navForward,moveNavigationEye};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}

const assert=require('node:assert/strict'),a=context.__audit,view=document.getElementById('view');
function fire(t,x,y,buttons=1,button=0){view.listeners[t][0]({pointerId:1,clientX:x,clientY:y,buttons,button,shiftKey:false,preventDefault(){}})}
function drag(dx,dy,buttons){fire('pointerdown',200,200,1);fire('pointermove',200+dx,200+dy,buttons);fire('pointerup',200+dx,200+dy,0)}
function dot(a,b){return a.reduce((s,n,i)=>s+n*b[i],0)}
function delta(a,b){return a.map((x,i)=>x-b[i])}
for(const standard of [false,true])for(const elevation of [-.35,.55,1.2]){
 a.nav.mode='orbit';a.setProject(standard);a.setCam({t:[30,2,30],yaw:.7,el:elevation,dist:30});const c=a.getCam(),r=a.navRight(),up=[-Math.sin(c.yaw)*Math.sin(c.el),Math.cos(c.el),-Math.cos(c.yaw)*Math.sin(c.el)];const before=[...c.t];drag(20,15,3);const d=delta(c.t,before);assert(dot(d,r)<0,'scene follows horizontal drag');assert(dot(d,up)>0,'scene follows vertical drag');assert(Math.abs(dot(d,r)+20*30*.0013)<1e-8);assert(Math.abs(dot(d,up)-15*30*.0013)<1e-8);
}
a.nav.mode='fly';a.nav.speed=1;a.nav.eye=[90,6,90];a.setCam({t:[30,2,30],yaw:.7,el:.4,dist:2.75});const r=a.navRight(),up=[-Math.sin(.7)*Math.sin(.4),Math.cos(.4),-Math.cos(.7)*Math.sin(.4)],before=[...a.nav.eye];drag(20,15,3);let d=delta(a.nav.eye,before);assert(dot(d,r)<0&&dot(d,up)>0,'fly scene follows drag');
a.nav.mode='walk';a.nav.eye=[90,1.72,90];a.setCam({t:[90,1.72,89],yaw:.7,el:0,dist:2.75});const right=a.navRight(),f=a.navForward(true),walkBefore=[...a.nav.eye];drag(20,15,3);d=delta(a.nav.eye,walkBefore);assert(dot(d,right)<0&&dot(d,f)<0,'walk scene follows ground plane drag');assert.equal(a.nav.eye[1],1.72,'walk eye remains ground level');
// Single left drag still looks around.
const yaw=a.getCam().yaw;drag(20,0,1);assert.notEqual(a.getCam().yaw,yaw);
console.log('PASS: dual-button pan follows cursor in mirrored and standard projection at multiple elevations; walk ground movement, fly pan, and single-button look verified via pointer events.');

function screen(world){a.cameraMatrix();const m=a.getVp(),x=world[0],y=world[1],z=world[2],w=m[3]*x+m[7]*y+m[11]*z+m[15];return [(m[0]*x+m[4]*y+m[8]*z+m[12])/w,-(m[1]*x+m[5]*y+m[9]*z+m[13])/w]}
for(const standard of [false,true])for(const yaw of [-2.3,0,.7,2.4])for(const el of [-.4,.25,1.1]){
 a.nav.mode='orbit';a.setProject(standard);a.setCam({t:[30,3,30],yaw,el,dist:30});const pt=[30,3,30],before=screen(pt);drag(20,12,3);const after=screen(pt);assert(after[0]>before[0]&&after[1]>before[1],`actual projected point follows mouse yaw=${yaw} el=${el} standard=${standard}`);
}
// Pointer Events report subsequent button changes as pointermove, not pointerdown.
a.nav.mode='orbit';a.setCam({t:[30,3,30],yaw:.7,el:.4,dist:30});fire('pointerdown',200,200,1);const yawTransition=a.getCam().yaw;fire('pointermove',205,200,1);assert.notEqual(a.getCam().yaw,yawTransition);const afterLook=a.getCam().yaw;fire('pointermove',210,210,3);assert.equal(a.getCam().yaw,afterLook,'button chord pans');fire('pointermove',215,210,1);assert.notEqual(a.getCam().yaw,afterLook,'releasing right button restores left orbit');fire('pointerup',215,210,0);
// Pointer lock remains exclusively controlled by mousemove listener.
a.nav.mode='fly';a.nav.eye=[90,6,90];document.pointerLockElement=view;a.setCam({t:[30,2,30],yaw:.7,el:.4,dist:2.75});fire('pointerdown',200,200,1);const locked=[...a.nav.eye];fire('pointermove',220,220,3);assert.deepEqual(Array.from(a.nav.eye),locked);fire('pointerup',220,220,0);document.pointerLockElement=null;
// Stationary chord must not click a door, but a plain click must still work.
let toggles=0;a.setPick(()=>({object:'fake-door',pos:[0,0,0]}));const saved=context.hopeDoorControls.toggleFromObject;context.hopeDoorControls.toggleFromObject=()=>{toggles++;return true};fire('pointerdown',200,200,1);fire('pointermove',200,200,3);fire('pointerup',200,200,0);view.listeners.click[0]({clientX:200,clientY:200});assert.equal(toggles,0);fire('pointerdown',200,200,1);fire('pointerup',200,200,0);view.listeners.click[0]({clientX:200,clientY:200});assert.equal(toggles,1);context.hopeDoorControls.toggleFromObject=saved;
console.log('PASS actual projected movement, button chord transitions, pointer lock, and door clicking.');
