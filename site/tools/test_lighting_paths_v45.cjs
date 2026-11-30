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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(i===4?scripts[i].replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={meshes,canRender,hopeCpuRoom,hopeRoomIndex,hopeSourcePositions,hopeRoomPowers,hopeWindowPower,hopeSurfaceAlpha,cpuColor,FS,state,hopeLampGeometry,hopeLightRooms};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');

const a=context.__audit,assert=require('node:assert/strict');
assert(a,'Render core instrumentation installed');
const manifest=context.hopeWindowLightPreview.windows;
const report={rooms:context.hopeLightEngine.getRooms().map(r=>({id:r.id,lamps:r.lamps.length})),apertures:manifest.length,newWindows:manifest.filter(x=>x.room>=6&&x.room<=8&&!x.door&&x.id.includes('WINDOW')).length,newDoors:manifest.filter(x=>x.room>=6&&x.room<=8&&x.door).map(x=>x.id),patches:a.meshes.filter(m=>m.hopeLightSpill).length};
console.log('Lighting inventory:',report.rooms.length,'rooms;',report.apertures,'apertures;',report.patches,'projected meshes; proposal',report.newWindows,'windows /',report.newDoors.length,'doors.');
assert.equal(report.rooms.length,15);assert.equal(report.newWindows,12);assert.equal(report.newDoors.length,6);assert(report.rooms.every(x=>x.lamps>=1));
const closed=a.meshes.filter(m=>m.hopeLightSpill&&m.hopeDoorOpenKey&&m.hopeDoorOpenKey.startsWith('proposal-'));
context.hopeVisualLight.set('dark');context.hopeVisualLight.setPower(true,Array.from({length:15},(_,i)=>i));
assert(closed.length>0);assert(closed.every(m=>!a.canRender(m)),'closed proposed doors do not leak full-height light');
context.hopeDoorControls.setAll(true);assert(closed.every(m=>a.canRender(m)||m.hopeSourceSlot>=2),'opened proposed doors render active-source spill');
const activeOpen=closed.filter(m=>a.canRender(m)).length;assert(activeOpen>0);for(const key of report.newDoors)assert(closed.some(m=>m.hopeDoorOpenKey===key&&a.canRender(m)),'actual visible beam for '+key);
for(let i=0;i<15;i++){const n=a.meshes.filter(m=>m.hopeLightSpill&&m.hopeWindowLightIdx===i&&a.canRender(m)).length;assert(n>0,'room '+i+' has actual active external path');}
for(let k=0;k<manifest.length;k++){const info=manifest[k];if(info.room>=6&&info.room<=8&&info.id.includes('WINDOW'))assert(a.meshes.some(m=>m.hopeApertureIds?.includes(info.id)&&a.canRender(m)), 'active source patch for '+info.id);}
const sample=[29.5,1.2,5.5],engine=context.hopeLightEngine;engine.setSettings({count:2,lumens:1500,dimmer:1});const base=a.hopeCpuRoom(...sample);assert(base>0);engine.setSettings({dimmer:.5});assert(Math.abs(a.hopeCpuRoom(...sample)-base*.5)<1e-8,'continuous 50% dimmer');engine.setSettings({dimmer:1,lumens:3000});assert(Math.abs(a.hopeCpuRoom(...sample)-base*2)<1e-8,'double lumens doubles source contribution');engine.setSettings({lumens:1500});
const source2=context.hopeLightEngine.getRooms().map(r=>r.lamps.length);context.hopeLightEngine.setSettings({count:6});assert(context.hopeLightEngine.getRooms().slice(0,9).every(r=>r.lamps.length===6));assert.deepEqual(context.hopeLightEngine.getRooms().slice(9).map(r=>r.lamps.length),source2.slice(9),'ancillary light counts stay fixed');
assert(a.hopeCpuRoom(...sample)>base,'six source contributions exceed two');assert(closed.filter(m=>a.canRender(m)).length>activeOpen,'six lamps produce more contributing door beams than two');
const raw=a.meshes.filter(m=>m.hopeLightSpill).flatMap(m=>Array.from(m.raw));assert(raw.every(Number.isFinite),'finite light projection geometry');
context.hopeLightEngine.setSettings({dimmer:0});assert(closed.every(m=>!a.canRender(m)),'zero dimmer hides every door spill');
context.hopeLightEngine.setSettings({dimmer:1,count:2,lumens:1500});
// No room membership on the outward face of the Block B external long walls.
for(const p of [[14.98,2,16],[21.78,2,16],[18.4,2,8.0],[18.4,2,36.5]])assert.equal(a.hopeRoomIndex(...p),-1,'Block B exterior position '+p);
for(let i=0;i<6;i++){const r=a.hopeLightRooms[i],captured=a.hopeLampGeometry[r.id];assert(captured.length===2);const p=a.hopeSourcePositions(i);assert.deepEqual(Array.from(p[0]),Array.from(captured[0]));assert.deepEqual(Array.from(p[1]),Array.from(captured[1]));}
console.log('PASS: all five complete scripts initialized; actual generated mesh inventory has 12 proposal windows / six opening door light paths, all15 rooms, count2/6, dimmer0, and exterior exclusions. Mocked DOM/CPU; no browser or GPU visual test.');

// V45 regression: door glass and its full open aperture are alternative light paths.
const panePools=a.meshes.filter(m=>m.hopeDoorClosedKey),openPools=a.meshes.filter(m=>m.hopeDoorOpenKey);
assert(panePools.length>0,'closed-door glazing receives its own stateful projection groups');
context.hopeDoorControls.setAll(false);
for(const key of report.newDoors){
 assert(panePools.some(m=>m.hopeDoorClosedKey===key&&a.canRender(m)),'closed pane path '+key);
 assert(openPools.filter(m=>m.hopeDoorOpenKey===key).every(m=>!a.canRender(m)),'no full-height light through closed '+key);
}
context.hopeDoorControls.setAll(true);
assert(panePools.every(m=>!a.canRender(m)),'opening door removes old fixed glazing projection');
for(const key of report.newDoors)assert(openPools.some(m=>m.hopeDoorOpenKey===key&&a.canRender(m)),'open clear path '+key);
for(const info of manifest.filter(x=>x.closedDoorKey)){
 const parts=a.meshes.filter(m=>m.hopeDoorKey===info.closedDoorKey&&m.v11DoorLeafState==='closed'&&/GLASS|GLAZING/.test(m.id));
 const ys=parts.flatMap(m=>Array.from(m.raw).filter((_,j)=>j%6===1));
 assert(ys.length>0);assert(Math.abs(info.aperture.bottom-Math.min(...ys))<1e-6,'actual pane bottom '+info.id);assert(Math.abs(info.aperture.top-Math.max(...ys))<1e-6,'actual pane top '+info.id);
}
const pane=a.meshes.find(m=>m.id==='V33-PLAN-B-R28-WINDOW-0-GLASS');assert(pane);
engine.setSettings({dimmer:0});const unlit=a.hopeSurfaceAlpha(pane,true);assert.equal(unlit,pane.alpha,'Canvas preserves original unlit glass opacity');assert.equal(a.hopeSurfaceAlpha(pane),unlit,'WebGL/Canvas same original alpha');
const p=Array.from(pane.raw).slice(0,3),offColor=a.cpuColor(pane,0,0,-1,...p);
engine.setSettings({dimmer:.001});const low=a.hopeSurfaceAlpha(pane,true);assert(low>unlit&&low-unlit<.001,'near-zero dimmer has no abrupt opacity step');
const lowColor=a.cpuColor(pane,0,0,-1,...p),channels=c=>c.match(/\d+/g).map(Number);assert(channels(lowColor).every((v,i)=>Math.abs(v-channels(offColor)[i])<=1),'CPU glass colour is continuous at zero dimmer');
engine.setSettings({dimmer:.5});const half=a.hopeSurfaceAlpha(pane,true);engine.setSettings({dimmer:1});const full=a.hopeSurfaceAlpha(pane,true);assert(Math.abs((half-unlit)*2-(full-unlit))<1e-8,'glass opacity lift follows dimmer continuously');assert(full<1,'lit glass stays transparent');
console.log('PASS V45: exclusive door-glass/opening paths, actual pane bounds, transparent CPU glass and continuous dimmer alpha/colour.');
