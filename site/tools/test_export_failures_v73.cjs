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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('const v15PristineHtml=')?scripts[i].replace('window.HopeRainUI.init({','window.__rainInit=window.HopeRainUI.init;window.HopeRainUI.init=api=>{window.__rainApi=api;window.__rainInit(api)};window.HopeRainUI.init({').replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__cal=v15CalibrationAPI;window.__audit={meshes,canRender,state,section,nav,goView,walkBlocked,cutPolyWorld,hopeConstructionClipHeight,special:()=>JSON.stringify({v14FurnitureView,v17FurnitureReviewRoofs,v26ToiletReviewPrior,v26KitchenReviewState,v31TeacherReviewState}),setNavigationMode,openCompare,closeCompare,v15Store,v15Drafts,view:()=>({cam:JSON.parse(JSON.stringify(cam)),dest:JSON.parse(JSON.stringify(dest)),savedOrbit:JSON.parse(JSON.stringify(savedOrbit)),activeCameraKey,currentPhoto,fov:v15LensFov,roll:v15LensRoll,v8Only,compareOpen:!comparePanel.hidden,section:JSON.parse(JSON.stringify(section)),state:JSON.parse(JSON.stringify(state)),nav:{mode:nav.mode,eye:[...nav.eye],speed:nav.speed}})};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('Model initialized for offline export failure checks.');




const assert=require('node:assert/strict');context.AbortController=AbortController;context.crypto=require('node:crypto').webcrypto;
const api=context.__cal,cameraState=()=>{const {exportedAt,...data}=api.exportObject();return JSON.stringify(data)},before=cameraState(),originalInventory=ids.get('hopeHostedAssets').textContent;
const config=JSON.parse(originalInventory);
const assets=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist',config.src))).assets.slice(0,4);
(async()=>{
 const inventoryUrl=new URL(config.src,document.baseURI).href;
 let inventoryFetches=0;
 context.fetch=async(url,options)=>{
  assert.equal(String(url),inventoryUrl);
  assert.equal(options.credentials,'same-origin');
  return ++inventoryFetches===1?{ok:false,status:503}:{ok:true,json:async()=>({assets})};
 };
 await assert.rejects(context.hopePortableExport.build(),/offline photo inventory \(503\)/i);
 await assert.rejects(context.hopePortableExport.build(),/inventory is incomplete/i);
 assert.equal(inventoryFetches,2,'an inventory error can be retried');
 assert.equal(cameraState(),before);
 ids.get('hopeHostedAssets').textContent=JSON.stringify({assets});
 let active=0,aborts=0,started=0,progress=0;const release=[];
 context.fetch=async(url,options={})=>{const index=started++;if(index===0)return {ok:false,status:503};active++;return new Promise((resolve,reject)=>{const finish=()=>{active--;reject(Error('aborted sibling'))};release.push(finish);options.signal?.addEventListener('abort',()=>{aborts++;queueMicrotask(finish)},{once:true})})};
 await assert.rejects(context.hopePortableExport.build(()=>progress++),/offline model \(503\)/i);
 assert.equal(started,4);assert.equal(active,0,'all sibling requests settle before failure is returned');assert.equal(aborts,3);assert.equal(progress,0,'no progress after failure');assert.equal(cameraState(),before);
 // Download remains disabled while cancelled network reads are settling.
 let rejectFirst,resolveAbort;started=0;active=0;
 context.fetch=(url,options={})=>{if(started++===0)return new Promise(resolve=>{rejectFirst=()=>resolve({ok:false,status:502})});active++;return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>{resolveAbort??=[];resolveAbort.push(()=>{active--;reject(Error('late abort'))})},{once:true}))};
 const button=ids.get('v15ExportHtml'),download=context.hopePortableExport.download();assert(button.disabled);await Promise.resolve();rejectFirst();for(let i=0;i<8;i++)await Promise.resolve();assert(button.disabled,'retry disabled until sibling cancellation settles');assert.equal(active,3);resolveAbort.forEach(f=>f());assert.equal(await download,false);assert(!button.disabled);assert.equal(active,0);assert(ids.get('v15CalibrationStatus').textContent.includes('502'),'original HTTP error survives sibling abort errors');
 // Byte-count and hash failures also abort the shared operation.
 for(const kind of ['truncated','hash']){let sign;context.fetch=async(url,options)=>{sign=options.signal;const asset=assets.find(a=>new URL(url).pathname.endsWith(a.url));const bytes=fs.readFileSync(path.join(__dirname,'../dist',asset.url));const changed=kind==='truncated'?bytes.subarray(1):Buffer.from(bytes);if(kind==='hash')changed[0]^=1;return {ok:true,status:200,arrayBuffer:async()=>changed.buffer.slice(changed.byteOffset,changed.byteOffset+changed.byteLength)}};await assert.rejects(context.hopePortableExport.build(),kind==='truncated'?/incomplete/:/match its source/);assert(sign.aborted);}
 assert.equal(cameraState(),before,'failed exports never change saved cameras');ids.get('hopeHostedAssets').textContent=originalInventory;
 console.log('PASS: HTTP, truncated and hash failures abort/settle parallel workers, retain primary error and saved cameras, block retries until cleanup.');
})().catch(e=>{console.error(e.stack);process.exitCode=1});
