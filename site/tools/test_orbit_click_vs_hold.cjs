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
const winEvents={};const localStorage={getItem:()=>null,setItem(){},removeItem(){}};let tasks=[];let context={console,document,localStorage,sessionStorage:localStorage,navigator:{userAgent:'Node test',maxTouchPoints:0},location:{href:'https://example.test/',origin:'https://example.test',protocol:'https:'},performance:{now:()=>1},atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64'),TextDecoder,TextEncoder,URL,URLSearchParams,Blob,Float32Array,Uint8Array,Uint32Array,Float64Array,ArrayBuffer,Math,Date,Map,Set,JSON,Number,requestAnimationFrame:f=>{tasks.push(f);return tasks.length},cancelAnimationFrame(){},setTimeout(){return 1},clearTimeout(){},setInterval(){return 1},clearInterval(){},Image:class{set src(v){this._src=v}addEventListener(){}},CustomEvent:class{constructor(type,init){this.type=type;Object.assign(this,init)}},ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}},devicePixelRatio:1,innerWidth:1200,innerHeight:800,matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(t,f){(winEvents[t]||=[]).push(f)},removeEventListener(){},dispatchEvent(){},getComputedStyle:()=>({display:'block',getPropertyValue:()=>''}),confirm:()=>false,alert(){}};context.window=context;context.globalThis=context;vm.createContext(context);
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!m[1].includes('application/json')).map(require('./model-script-source.cjs'));
for(let i=0;i<scripts.length;i++){try{vm.runInContext(i===4?scripts[i].replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={nav,getCam:()=>cam,setCam:v=>{cam=v},getPivot:()=>cadTool.pivot,setPivot:v=>{cadTool.pivot=v},setCadMode:v=>{cadTool.mode=v},setPhoto:v=>{comparePanel.hidden=!v},setNavigationMode,updateFreeMovement,navForward,navRight,applyNavSpeed,setProjection:f=>{v21UsesStandardPhotoProjection=f;},setPick:f=>{pickAt=f}};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}



const assert=require('node:assert/strict'),a=context.__audit,view=document.getElementById('view');
function fire(type,x,y,time,buttons=1,button=0,id=1){for(const f of (view.listeners[type]||[]))f({pointerId:id,clientX:x,clientY:y,buttons,button,timeStamp:time,shiftKey:false,preventDefault(){}})}
function click(x,y){for(const f of (view.listeners.click||[]))f({clientX:x,clientY:y,preventDefault(){},stopPropagation(){}})}
function init(photo){a.setNavigationMode('orbit');context.hopeViewTools.setMode('orbit');a.setCadMode(null);a.setPhoto(photo);a.setCam({t:[30,2,30],yaw:.7,el:.4,dist:30});a.setPivot([7,0,7]);a.setPick(()=>({object:'test-wall',pos:[0,0,0]}))}
function pivot(){return Array.from(a.getPivot()||[]).join(',')}
for(const photo of [false,true]){
 init(photo);fire('pointerdown',200,200,100);fire('pointerup',200,200,220,0);click(200,200);assert.equal(pivot(),'0,0,0','quick click selects pivot '+photo);
 init(photo);fire('pointerdown',200,200,100);fire('pointerup',200,200,700,0);click(200,200);assert.equal(pivot(),'7,0,7','stationary hold preserves pivot '+photo);
 init(photo);let yaw=a.getCam().yaw;fire('pointerdown',200,200,100);fire('pointermove',225,200,200);fire('pointerup',225,200,250,0);click(225,200);assert.notEqual(a.getCam().yaw,yaw,'drag rotates');assert.equal(pivot(),'7,0,7','drag preserves pivot '+photo);
 init(photo);fire('pointerdown',200,200,100);fire('pointermove',202,200,180);fire('pointerup',202,200,800,0);click(202,200);assert.equal(pivot(),'7,0,7','held small motion preserves pivot '+photo);
 init(photo);a.setCadMode('pivot');fire('pointerdown',200,200,100);fire('pointerup',200,200,750,0);click(200,200);assert.equal(pivot(),'7,0,7','pivot tool ignores hold '+photo);
 init(photo);a.setCadMode('pivot');fire('pointerdown',200,200,100);fire('pointerup',200,200,180,0);click(200,200);assert.equal(pivot(),'0,0,0','pivot tool accepts click '+photo);
}
console.log('PASS: quick clicks set orbit centre; holds, drags and held jitter retain it in ordinary and photo modes; pivot tool and drag behaviour. DOM mock.');
