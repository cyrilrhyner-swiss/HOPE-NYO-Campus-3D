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

const roofData=context.hopeR28Proposal.getData();
const aRoof=a.meshes.find(o=>o.id==='EX-A-PULT-MAIN'&&!o.hidden),bRoof=a.meshes.find(o=>o.id==='EX-B-PULT-MAIN'&&!o.hidden);
const mainRoof=a.meshes.find(o=>o.id==='V33-PLAN-B-R28-ROOF'&&!o.hidden),canopy=a.meshes.find(o=>o.id==='V33-PLAN-B-R28-VERANDA-CANOPY'&&!o.hidden),clear=a.meshes.find(o=>o.id==='V33-PLAN-B-R28-ROOFLIGHT'&&!o.hidden),aClear=a.meshes.find(o=>o.v36DaylightRoof&&!o.hidden);
assert(aRoof&&bRoof&&mainRoof&&canopy&&clear&&aClear);
for(const roof of [mainRoof,canopy]){assert.deepEqual(Array.from(roof.col),Array.from(aRoof.col));assert.deepEqual(Array.from(roof.col),Array.from(bRoof.col));assert.equal(roof.v8Material,aRoof.v8Material);}
assert.deepEqual(Array.from(clear.col),Array.from(aClear.col));assert.equal(clear.v8Material,aClear.v8Material);assert.equal(clear.alpha,aClear.alpha);
const reference=context.hopeV36ClassroomEnvelope.getReport().roof.sheets;
assert.equal(roofData.rooflights.length,3);
function containsXZ(raw,x,z){for(let i=0;i<raw.length;i+=18){const ax=raw[i],az=raw[i+2],bx=raw[i+6],bz=raw[i+8],cx=raw[i+12],cz=raw[i+14],den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(den)<1e-9)continue;const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den;if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return true;}return false;}
roofData.rooflights.forEach((r,i)=>{
 assert(Math.abs((r[2]-r[0])-(reference[i].z1-reference[i].z0))<1e-6,'Block A strip width matches');
 assert(Math.abs((r[2]-r[0])-1.4)<1e-6);assert(Math.abs(r[3]-r[1]-6)<1e-6,'existing span preserved');
 assert(Math.abs((r[0]+r[2])/2-[29.575,36.475,43.375][i])<1e-6,'strip axis preserved');
 for(const x of [r[0]+.05,(r[0]+r[2])/2,r[2]-.05]){const z=(r[1]+r[3])/2;assert(containsXZ(clear.raw,x,z),'clear opening covered');assert(!containsXZ(mainRoof.raw,x,z),'no opaque sheet behind daylight strip');}
});
for(let k=0;k<clear.raw.length;k+=6){const z=clear.raw[k+2],expected=3.35+(z-roofData.bounds[1])/(roofData.bounds[3]-roofData.bounds[1]);assert(Math.abs(clear.raw[k+1]-expected)<1e-5,'existing main-roof fall retained');}
assert.equal(context.hopeProposalRoofMatch.daylightWidth_m,1.4);
console.log('PASS: roof and canopy share A/B finish; three 1.40m daylight strips match Block A, retain axes/span/slope, and have actual roof cut-outs.');

assert(a.FS.includes('float alongX=step(abs(n.x),abs(n.z))*step(.65,abs(n.y));'),'corrugation direction follows dominant roof fall even on shallow veranda');

function ribAxis(mesh){for(let k=0;k<mesh.raw.length;k+=6){const nx=Math.abs(mesh.raw[k+3]),ny=Math.abs(mesh.raw[k+4]),nz=Math.abs(mesh.raw[k+5]);if(ny>.65)return nz>=nx?'x':'z';}throw Error('No sloping roof face');}
assert.equal(ribAxis(aRoof),'z','A ribs run across z and down the x fall');assert.equal(ribAxis(bRoof),'z');assert.equal(ribAxis(mainRoof),'x','proposal ribs run down the z fall');assert.equal(ribAxis(canopy),'x','shallow canopy follows its z fall');

// The central diamond in each matching breeze block must be a genuine opening
// through the entire wall, including any separately generated room finish.
function rayHits(raw,origin,maxDistance){
 const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],dot=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0),sub=(u,v)=>u.map((x,i)=>x-v[i]),dir=[0,0,1];
 for(let k=0;k+17<raw.length;k+=18){const A=[raw[k],raw[k+1],raw[k+2]],B=[raw[k+6],raw[k+7],raw[k+8]],C=[raw[k+12],raw[k+13],raw[k+14]],e1=sub(B,A),e2=sub(C,A),h=cross(dir,e2),det=dot(e1,h);if(Math.abs(det)<1e-8)continue;const inv=1/det,s=sub(origin,A),u=inv*dot(s,h);if(u<0||u>1)continue;const q=cross(s,e1),v=inv*dot(dir,q);if(v<0||u+v>1)continue;const t=inv*dot(e2,q);if(t>1e-5&&t<maxDistance)return true;}
 return false;
}
const vents=a.meshes.filter(m=>m.v46MatchesExisting),existingVent=a.meshes.find(m=>m.id.startsWith('EX-A-OPEN-COURTYARD-VENT-')&&!m.hidden);
// The current proposal includes a matching ventilation band above every
// window and each of the six classroom doors.
assert.equal(vents.length,roofData.windows.length+roofData.doors.length);assert(existingVent);
for(const [i] of roofData.doors.entries()){
 const vent=vents.find(m=>m.id==='V33-PLAN-B-R28-DOOR-'+i+'-MASONRY-OPEN-VENT');
 assert(vent,'door ventilation band '+i);assert(vent.v46VentCells>=3);assert.deepEqual(Array.from(vent.col),Array.from(existingVent.col));
}
for(const [i,w] of roofData.windows.entries()){
 const vent=vents.find(m=>m.id==='V33-PLAN-B-R28-WINDOW-'+i+'-MASONRY-OPEN-VENT');assert(vent);assert.equal(vent.v46VentCells,6);assert.deepEqual(Array.from(vent.col),Array.from(existingVent.col));
 const [left,right]=w.x,step=(right-left-.07)/6,z0=w.face==='rear'?roofData.bounds[1]:roofData.bounds[3]-.20;
 const adjacent=a.meshes.filter(m=>m.cat==='proposed'&&!m.roof&&a.canRender(m));
 for(let c=0;c<6;c++){
  const p=[left+.035+step*(c+.5),2.625,z0-.015];
  assert(!rayHits(vent.raw,p,.23),'central breeze-block aperture remains open');
  assert(!adjacent.some(m=>rayHits(m.raw,p,.23)),'no wall or opaque backing seals vent '+i+' cell '+c);
 }
 assert(rayHits(vent.raw,[left+.01,2.625,z0-.015],.23),'perimeter masonry retained');
}
console.log('PASS: all 12 mint curved breeze-block bands match Block A; 72 central openings remain clear through masonry and room finishes.');
