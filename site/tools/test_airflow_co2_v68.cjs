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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function drawCpu()')?scripts[i].replace('window.HopeRainUI.init({','window.__rainInit=window.HopeRainUI.init;window.HopeRainUI.init=api=>{window.__rainApi=api;window.__rainInit(api)};window.HopeRainUI.init({').replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={meshes,canRender,state,section,nav,goView,walkBlocked,cutPolyWorld,hopeConstructionClipHeight,special:()=>JSON.stringify({v14FurnitureView,v17FurnitureReviewRoofs,v26ToiletReviewPrior,v26KitchenReviewState,v31TeacherReviewState}),setNavigationMode,openCompare,closeCompare,v15Store,v15Drafts,view:()=>({cam:JSON.parse(JSON.stringify(cam)),dest:JSON.parse(JSON.stringify(dest)),savedOrbit:JSON.parse(JSON.stringify(savedOrbit)),activeCameraKey,currentPhoto,fov:v15LensFov,roll:v15LensRoll,v8Only,compareOpen:!comparePanel.hidden,section:JSON.parse(JSON.stringify(section)),state:JSON.parse(JSON.stringify(state)),nav:{mode:nav.mode,eye:[...nav.eye],speed:nav.speed}})};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');



const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
for(const file of ['hope-geo-reference.js','hope-solar-math.js','hope-sun-simulation.js','hope-construction-timeline.js','hope-evacuation.js','hope-living-school.js','hope-airflow-co2.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const api=context.hopeAirflowScene,math=context.HopeCO2Math,base={volume:200,occupants:47,generation:.004,ach:3,outdoor:420,initial:420,duration:120};
const near=(x,y,t=1e-7)=>assert(Math.abs(x-y)<t,`${x} != ${y}`);
near(math.openingACH([true,false,false,false],[false,false]),2.4);near(math.openingACH([true,true,false,false],[false,false]),4.3);near(math.openingACH([true,false,false,false],[false,true]),7.2);near(math.openingACH([false,false,false,false],[true,true]),7.6);
near(math.concentration(base,0),420);near(math.concentration({...base,ach:0},3600),420+47*.004/1000/200*1e6*3600);
near(math.concentration({...base,occupants:0,initial:1420,ach:1},3600*Math.log(2)),920);
const eq=base.outdoor+base.occupants*base.generation/1000/(base.ach*base.volume/3600)*1e6;near(math.concentration({...base,initial:eq},7200),eq);
near(math.concentration({...base,initial:math.concentration(base,123)},456),math.concentration(base,579));
near(math.concentration({...base,ach:1e-12},3600),math.concentration({...base,ach:0},3600),1e-6);
assert.throws(()=>math.concentration({...base,volume:0},10));assert.throws(()=>math.normalize({...base,ach:NaN}));assert(math.series(base).every(p=>Number.isFinite(p.ppm)));
const before=plain(a.view()),rain=plain(context.HopeRainModel.getAnimationState()),doors=plain(context.hopeDoorControls.getState()),original=a.meshes.map(o=>({o,raw:o.raw,hidden:o.hidden}));
api.open();const data=api.data();assert.equal(data.rooms.length,9);for(let i=0;i<3;i++){api.selectRoom(i);const r=data.rooms[i];assert(r.volume>190&&r.volume<230);near(r.meanHeight,3.85,1e-5);near(r.volume,r.area*r.meanHeight);assert.equal(r.windows.length,4);const paths=api.paths();assert.equal(paths.length,2);for(const [p,q]of paths){assert.equal(p[1],2.625);assert.equal(q[1],2.625);assert(p[2]<r.z0&&q[2]>r.z1);const rear=r.windows.filter(w=>w.face==='rear'),front=r.windows.filter(w=>w.face!=='rear');assert(rear.some(w=>p[0]>w.x[0]&&p[0]<w.x[1]));assert(front.some(w=>q[0]>w.x[0]&&q[0]<w.x[1]));}api.setOpeningIndicators({windows:[true,false,true,false],doors:[false,false]});api.paint(0,3,false,true);assert(a.meshes.find(m=>m.id==='HOPE-AIRFLOW-SCHEMATIC').n>0);api.paint(0,0,false,true);assert.equal(a.meshes.find(m=>m.id==='HOPE-AIRFLOW-SCHEMATIC').n,0);api.paint(0,3,false,false);assert.equal(a.meshes.find(m=>m.id==='HOPE-AIRFLOW-SCHEMATIC').n,0);api.setCutaway(false);api.setCutaway(true);}
for(let i=3;i<9;i++){api.selectRoom(i);const r=data.rooms[i];assert(['A','B'].includes(r.building));assert(r.area>40&&r.area<60);assert(r.meanHeight>3&&r.meanHeight<5);near(r.volume,r.area*r.meanHeight);const routes=api.paths();assert.equal(routes.length,2);for(const [rear,front] of routes){assert(rear[2]>r.z0&&rear[2]<r.z1);assert(front[2]>r.z0&&front[2]<r.z1);assert((rear[0]-r.x0)*(rear[0]-r.x1)>0);assert((front[0]-r.x0)*(front[0]-r.x1)>0);}api.setOpeningIndicators({windows:[true,false,true,false],doors:[false,false]});api.paint(0,3,false,true);assert(a.meshes.find(m=>m.id==='HOPE-AIRFLOW-SCHEMATIC').n>0);api.setCutaway(false);api.setCutaway(true);}assert.deepEqual(plain(data.rooms.slice(3).map(r=>r.id)),['A1','A2','A3','B1','B2','B3']);
api.close();assert.deepEqual(plain(a.view()),before);assert.deepEqual(plain(context.HopeRainModel.getAnimationState()),rain);assert.deepEqual(plain(context.hopeDoorControls.getState()),doors);for(const {o,raw,hidden}of original){assert.equal(o.raw,raw);assert.equal(o.hidden,hidden);}
for(const mode of ['walk','fly']){a.setNavigationMode(mode,false);const prior=plain(a.view());api.open();api.close();assert.deepEqual(plain(a.view()),prior);}a.setNavigationMode('orbit',false);a.openCompare();const prior=plain(a.view());api.open();api.close();assert.deepEqual(plain(a.view()),prior);a.closeCompare();
ids.get('hopeAirDirection').value='forward';context.hopeAirflowCO2.open();assert(context.hopeAirflowCO2.get().params);const roomSelect=ids.get('hopeAirRoom');assert.equal(roomSelect.options.length,9);roomSelect.value='3';roomSelect.listeners.change[0]();near(context.hopeAirflowCO2.get().params.volume,data.rooms[3].volume);roomSelect.value='8';roomSelect.listeners.change[0]();near(context.hopeAirflowCO2.get().params.volume,data.rooms[8].volume);assert(!context.hopeLivingSchoolScene.get().open);assert(!context.hopeEvacuationScene.get().open);
// Real UI listeners: openings modify the stated ACH, are preserved per room,
// and activity changes generation independently of the airflow.
ids.get('hopeAirVentMode').value='openings';ids.get('hopeAirVentMode').listeners.change[0]();ids.get('hopeAirActivity').value='class';ids.get('hopeAirActivity').listeners.change[0]();near(context.hopeAirflowCO2.get().params.ach,.5);near(context.hopeAirflowCO2.get().params.generation,.00118);
ids.get('hopeAirWindow0').listeners.click[0]();near(context.hopeAirflowCO2.get().params.ach,2.4);assert.equal(ids.get('hopeAirWindow0').getAttribute('aria-pressed'),'true');const indicator=a.meshes.find(m=>m.id==='HOPE-AIRFLOW-OPENING-1');assert(indicator&&indicator.n>0&&a.canRender(indicator));ids.get('hopeAirWindow2').listeners.click[0]();near(context.hopeAirflowCO2.get().params.ach,5.8);const classC=math.concentration(context.hopeAirflowCO2.get().params,2700);ids.get('hopeAirActivity').value='sport';ids.get('hopeAirActivity').listeners.change[0]();near(context.hopeAirflowCO2.get().params.ach,5.8);assert(math.concentration(context.hopeAirflowCO2.get().params,2700)>classC);
roomSelect.value='3';roomSelect.listeners.change[0]();near(context.hopeAirflowCO2.get().params.ach,.5);roomSelect.value='8';roomSelect.listeners.change[0]();near(context.hopeAirflowCO2.get().params.ach,5.8);ids.get('hopeAirOpenAll').listeners.click[0]();near(context.hopeAirflowCO2.get().params.ach,9.6);ids.get('hopeAirDoor0').listeners.click[0]();near(context.hopeAirflowCO2.get().params.ach,12.9);ids.get('hopeAirDoor1').listeners.click[0]();near(context.hopeAirflowCO2.get().params.ach,15.2);ids.get('hopeAirDoor0').listeners.click[0]();ids.get('hopeAirDoor1').listeners.click[0]();ids.get('hopeAirCloseAll').listeners.click[0]();near(context.hopeAirflowCO2.get().params.ach,.5);ids.get('hopeAirVentMode').value='manual';ids.get('hopeAirVentMode').listeners.change[0]();assert.equal(ids.get('hopeAirACH').readOnly,false);ids.get('hopeAirACH').value='0';context.hopeAirflowCO2.recalculate();assert.equal(context.hopeAirflowCO2.get().params.ach,0);assert.equal(context.hopeAirflowCO2.get().time,0);ids.get('hopeAirACH').value='';context.hopeAirflowCO2.recalculate();assert.equal(context.hopeAirflowCO2.get().params,null);assert.equal(a.meshes.find(m=>m.id==='HOPE-AIRFLOW-SCHEMATIC').n,0);assert.equal(ids.get('hopeAirPPM').textContent,'—');context.hopeAirflowCO2.close();assert(!context.hopeAirflowCO2.get().playing);assert(!a.canRender(indicator));
// Opening previews must replace the selected glass and use the real door state, then restore it.
const savedDoors=plain(context.hopeDoorControls.getState()),sashes=context.hopeWindowSashes;
const swung=(q,part='GLASS')=>a.meshes.find(m=>m.id===q.id+'-SWUNG-'+part);api.open();
for(let i=0;i<9;i++){api.selectRoom(i);assert.equal(api.doorVentPaths().length,1,`door-top vent path ${i}`);const r=data.rooms[i],lightRoom=i<3?i+6:i-3,all=context.hopeWindowLightPreview.windows.filter(q=>q.room===lightRoom);const court=q=>q.axis==='z'?q.aperture.plane>(r.z0+r.z1)/2:(r.building==='A'?q.aperture.plane<(r.x0+r.x1)/2:q.aperture.plane>(r.x0+r.x1)/2);const panes=all.filter(q=>!q.door&&!q.closedDoorKey);const doorEntries=all.filter(q=>q.door);assert.equal(panes.length,4,`expected 4 windows ${r.id}`);assert.equal(doorEntries.length,2,`expected 2 doors ${r.id}`);api.setOpeningIndicators({windows:[true,true,true,true],doors:[true,true]});assert(panes.every(q=>swung(q)?.n===108&&a.canRender(swung(q))&&sashes.apertureForObject(swung(q))===q.id),`three distinct swung panes, identifiable by window: ${r.id}`);assert(panes.every(q=>!a.canRender(a.meshes.find(m=>m.id===q.id))),`glazing visible ${r.id}`);assert(doorEntries.every(q=>context.hopeDoorControls.isOpen(q.doorKey)),`door did not open ${r.id}`);api.setOpeningIndicators({windows:[false,false,false,false],doors:[false,false]});assert(panes.every(q=>!a.canRender(swung(q))&&!sashes.isOpen(q.id)));assert(doorEntries.every(q=>!context.hopeDoorControls.isOpen(q.doorKey)),`door did not close ${r.id}`);}
// Every proposed opening has three framed leaves. One opening control must
// replace all three closed leaves with three swung panes, then restore them.
for(let room=0;room<3;room++){
 api.selectRoom(room);const r=data.rooms[room],all=context.hopeWindowLightPreview.windows.filter(q=>q.room===room+6&&!q.door&&!q.closedDoorKey);
 const court=q=>q.aperture.plane>(r.z0+r.z1)/2;
 const ordered=[...all.filter(q=>!court(q)).sort((x,y)=>x.aperture.lo-y.aperture.lo),...all.filter(court).sort((x,y)=>x.aperture.lo-y.aperture.lo)];
 assert.equal(ordered.length,4);
 for(let w=0;w<4;w++){
  const q=ordered[w],parts=a.meshes.filter(m=>m.hopeWindowSashGroup===q.id);
  assert.equal(parts.length,12,'four frame members for each of three leaves');
  for(let leaf=0;leaf<3;leaf++)assert.equal(parts.filter(m=>m.id.includes('-CLOSED-SASH-'+leaf+'-')).length,4);
  api.setOpeningIndicators({windows:[false,false,false,false],doors:[false,false]});
  assert(parts.every(m=>a.canRender(m)),'closed leaf frames are visible');
  const selected=[false,false,false,false];selected[w]=true;api.setOpeningIndicators({windows:selected,doors:[false,false]});
  assert(parts.every(m=>!a.canRender(m)),'all three closed frames hide together');
  const movingGlass=swung(q);
  const movingFrames=swung(q,'FRAME');
  assert.equal(movingGlass.n,108,'three swung glazed leaves');
  assert.equal(movingFrames.n,432,'three swung framed leaves');
  assert(!a.canRender(a.meshes.find(m=>m.id===q.id)),'closed glazing hidden');
  const other=ordered[(w+1)%4];assert(a.meshes.filter(m=>m.hopeWindowSashGroup===other.id).every(m=>a.canRender(m)),'other windows remain closed');
  const fixed=a.meshes.find(m=>m.id===q.id.replace('-GLASS','-GRILLE-1'));assert(fixed&&a.canRender(fixed),'fixed security bars remain visible');
 }
}
// Geometry-level visual regression: curves retain physical aperture endpoints,
// arc-length sampling gives steady motion, and all batched vertices stay finite.
function checkFlowVisuals(label){
 const ids=['HOPE-AIRFLOW-SCHEMATIC','HOPE-AIRFLOW-OUTGOING','HOPE-AIRFLOW-GUIDES','HOPE-AIRFLOW-BACKGROUND'];
 const dist=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]));
 for(const reverse of [false,true]){
  const raw=[...api.backgroundFlowPaths(reverse),...api.openingFlowPaths(reverse),...api.volumeFlowPaths(reverse)],smooth=api.smoothFlows(reverse);assert.equal(smooth.length,raw.length,label+' curve count');
  for(let i=0;i<smooth.length;i++){
   const f=smooth[i];assert.equal(f.kind,raw[i].kind);assert(f.length>0&&Number.isFinite(f.length),label+' positive curve length');
   assert(dist(f.at(0),raw[i].points[0])<1e-8,label+' curve start stays at selected aperture');assert(dist(f.at(1),raw[i].points.at(-1))<1e-8,label+' curve end stays at selected aperture');
   assert(f.points.every(p=>p.every(Number.isFinite)),label+' finite guide points');
   const step=f.length/60;for(let n=1;n<=60;n++){const d=dist(f.at((n-1)/60),f.at(n/60));assert(d>step*.9&&d<step*1.01,label+' roughly equal-distance travel sample '+n);}
  }
  for(const phase of [0,.05,1.1,4.16,8.31,12.5]){api.paint(phase,3,reverse,true);for(const id of ids){const mesh=a.meshes.find(m=>m.id===id);assert(mesh&&mesh.n>0,label+' visible '+id);assert.equal(mesh.raw.length,mesh.n*6);assert(mesh.raw.every(Number.isFinite),label+' finite animated vertices '+id+' at '+phase);}}
 }
 api.paint(1,0,false,true);for(const id of ids)assert.equal(a.meshes.find(m=>m.id===id).n,0,label+' zero ACH clears '+id);
 api.paint(1,3,false,true);api.paint(1,3,false,false);for(const id of ids)assert.equal(a.meshes.find(m=>m.id===id).n,0,label+' hidden streams clear '+id);
}
// Each selected physical aperture contributes its own local or cross-room trace.
// Confirm actual endpoints rather than only the number of particles.
for(let room=0;room<9;room++){
 api.selectRoom(room);const r=data.rooms[room],lightRoom=room<3?room+6:room-3;
 const all=context.hopeWindowLightPreview.windows.filter(q=>q.room===lightRoom),court=q=>q.axis==='z'?q.aperture.plane>(r.z0+r.z1)/2:(r.building==='A'?q.aperture.plane<(r.x0+r.x1)/2:q.aperture.plane>(r.x0+r.x1)/2);
 const windows=[...all.filter(q=>!q.door&&!q.closedDoorKey&&!court(q)).sort((a,b)=>a.aperture.lo-b.aperture.lo),...all.filter(q=>!q.door&&!q.closedDoorKey&&court(q)).sort((a,b)=>a.aperture.lo-b.aperture.lo)];
 const doors=[all.find(q=>q.door&&!court(q)),all.find(q=>q.door&&court(q))];
 const belongs=(p,q)=>{const v=q.aperture,along=q.axis==='z'?p[0]:p[2],plane=q.axis==='z'?p[2]:p[0];return Math.abs(plane-(v.plane+(q.side||1)*.12))<1e-6&&along>=v.lo&&along<=v.hi&&p[1]>=v.bottom&&p[1]<=v.top;};
 api.setOpeningIndicators({windows:[false,false,false,false],doors:[false,false]});assert.equal(api.openingFlowPaths().length,0);api.paint(0,1,false,true);assert.equal(a.meshes.find(m=>m.id==='HOPE-AIRFLOW-SCHEMATIC').n,0,'closed sash is not shown as open');assert.equal(api.backgroundFlowPaths().length,3,'two window-vent routes plus one door-vent route');assert(a.meshes.find(m=>m.id==='HOPE-AIRFLOW-BACKGROUND').n>0,'permanent ventilation remains visible with closed windows');
 for(let w=0;w<4;w++){const selected=[false,false,false,false];selected[w]=true;api.setOpeningIndicators({windows:selected,doors:[false,false]});const flows=api.openingFlowPaths();assert.equal(flows.length,1);assert.equal(flows[0].kind,'local');assert(belongs(flows[0].points[0],windows[w])&&belongs(flows[0].points.at(-1),windows[w]),'local trace uses selected opening '+room+':'+w);api.paint(0,2,false,true);assert(a.meshes.find(m=>m.id==='HOPE-AIRFLOW-SCHEMATIC').n>0);}
 api.setOpeningIndicators({windows:[true,true,false,false],doors:[false,false]});let flows=api.openingFlowPaths();assert.equal(flows.length,1,'same-side windows connect through the interior');assert.equal(flows[0].kind,'same-side');assert(belongs(flows[0].points[0],windows[0])&&belongs(flows[0].points.at(-1),windows[1]));assert.equal(api.volumeFlowPaths().length,2,'upper and lower mixing strands');checkFlowVisuals('same-side room '+room);
 api.setOpeningIndicators({windows:[true,true,true,false],doors:[false,false]});flows=api.openingFlowPaths();assert.equal(flows.length,2);assert(flows.every(f=>f.kind==='cross'));assert(belongs(flows[0].points[0],windows[0])&&belongs(flows[1].points[0],windows[1]));assert(flows.every(f=>belongs(f.points.at(-1),windows[2])));assert.deepEqual(plain(api.openingFlowPaths(true)[0].points),plain(flows[0].points.slice().reverse()));checkFlowVisuals('cross-flow room '+room);
 api.setOpeningIndicators({windows:[false,false,false,false],doors:[true,false]});flows=api.openingFlowPaths();assert.equal(flows.length,1);assert.equal(flows[0].kind,'local');assert(belongs(flows[0].points[0],doors[0]));
 api.setOpeningIndicators({windows:[false,false,false,false],doors:[true,true]});flows=api.openingFlowPaths();assert.equal(flows.length,1);assert.equal(flows[0].kind,'cross');assert(belongs(flows[0].points[0],doors[0])&&belongs(flows[0].points.at(-1),doors[1]));
 api.setOpeningIndicators({windows:[true,false,false,false],doors:[true,false]});flows=api.openingFlowPaths();assert.equal(flows.length,1);assert.equal(flows[0].kind,'same-side');const ends=[flows[0].points[0],flows[0].points.at(-1)];assert(ends.some(p=>belongs(p,windows[0]))&&ends.some(p=>belongs(p,doors[0])),'same-side door joins window flow');for(const f of api.volumeFlowPaths()){assert(f.points[1][0]>=r.x0&&f.points[1][0]<=r.x1&&f.points[1][2]>=r.z0&&f.points[1][2]<=r.z1,'mixing control remains inside selected classroom');}
}
api.setOpeningIndicators({windows:[false,false,false,false],doors:[false,false]});
api.close();assert.deepEqual(plain(context.hopeDoorControls.getState()),savedDoors);
// A manually opened leaf belongs to the model before and after a simulation.
// A room change or a closed panel restores that state and its fixed grille.
const manualWindow=api.roomOpenings(0).find(q=>q.kind==='window'),manualId=manualWindow.id;
const savedGlass=a.meshes.find(m=>m.id===manualId),savedGrid=a.meshes.find(m=>m.id===manualId.replace('-GLASS','-GRILLE-1')),gridRaw=savedGrid.raw;
sashes.setOpen(manualId,true);
const vertices=swung(manualWindow).raw,meshCount=a.meshes.length;
assert(sashes.apertureForObject({object:swung(manualWindow).id})===manualId);
api.open();api.selectRoom(0);api.setOpeningIndicators({windows:[false,false,false,false],doors:[false,false]});
assert(!sashes.isOpen(manualId)&&a.canRender(savedGlass));api.selectRoom(1);
assert(sashes.isOpen(manualId)&&!a.canRender(savedGlass)&&a.canRender(swung(manualWindow)));
api.selectRoom(0);api.setOpeningIndicators({windows:[false,false,false,false],doors:[false,false]});
api.close();assert(sashes.isOpen(manualId));assert.equal(swung(manualWindow).raw,vertices);
assert.equal(savedGrid.raw,gridRaw);assert.equal(a.meshes.length,meshCount);
sashes.setOpen(manualId,false);
context.hopeAirflowCO2.open();roomSelect.value='0';roomSelect.listeners.change[0]();ids.get('hopeAirCloseAll').listeners.click[0]();
ids.get('hopeAirWindow0').listeners.click[0]();assert.equal(ids.get('hopeAirWindow0').getAttribute('aria-pressed'),'true');
const firstAperture=api.roomOpenings(0).find(q=>q.kind==='window'&&q.index===0);assert.equal(swung(firstAperture).n,108,'one window button opens three panes');assert(a.canRender(swung(firstAperture)));
ids.get('hopeAirWindow0').listeners.click[0]();assert.equal(ids.get('hopeAirWindow0').getAttribute('aria-pressed'),'false');
assert(!a.canRender(swung(firstAperture)),'same button closes all three panes');
// Changing openings during a run keeps the elapsed history and concentration.
ids.get('hopeAirVentMode').value='openings';ids.get('hopeAirVentMode').listeners.change[0]();ids.get('hopeAirActivity').value='class';ids.get('hopeAirActivity').listeners.change[0]();
ids.get('hopeAirWindow0').listeners.click[0]();ids.get('hopeAirProgress').value='30';ids.get('hopeAirProgress').listeners.input[0]();const beforeChange=context.hopeAirflowCO2.get();assert.equal(beforeChange.time,1800);const co2Before=ids.get('hopeAirPPM').textContent;
ids.get('hopeAirWindow1').listeners.click[0]();const afterChange=context.hopeAirflowCO2.get();assert.equal(afterChange.time,1800,'opening change preserves time');assert.equal(ids.get('hopeAirPPM').textContent,co2Before,'opening change preserves current CO2');assert(afterChange.params.ach>beforeChange.params.ach,'additional same-side window increases assumed ventilation');
for(const minute of [0,15,30])near(afterChange.curve.find(p=>p.minutes===minute).ppm,beforeChange.curve.find(p=>p.minutes===minute).ppm,1e-6);assert(afterChange.curve.find(p=>p.minutes===60).ppm<beforeChange.curve.find(p=>p.minutes===60).ppm,'future forecast reflects changed opening');
context.hopeAirflowCO2.close();
console.log(JSON.stringify({pass:true,volumes:data.rooms.map(r=>({id:r.id,area:r.area,height:r.meanHeight,volume:r.volume})),ppmAfter60min:math.concentration(base,3600)}));
