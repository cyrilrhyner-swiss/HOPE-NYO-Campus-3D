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
for(let i=0;i<scripts.length;i++){try{vm.runInContext(scripts[i].includes('function drawCpu()')?scripts[i].replace(/\}\)\(\);\s*$/, 'redrawNow=()=>{};v8Wake=()=>{};window.__audit={meshes,canRender,walkBlocked,hopeCpuRoom,hopeRoomIndex,hopeSourcePositions,hopeRoomPowers,hopeWindowPower,FS,state,hopeLampGeometry,hopeLightRooms,entities,shownLabels,pickFootprints,views,v13TreeInventory,v26ToiletEvidence};})();'):scripts[i],context,{timeout:30000,filename:'hope-script-'+i+'.js'})}catch(e){console.error(e.stack);process.exit(1)}}
console.log('All five complete scripts initialized with original mesh data.');



const a=context.__audit,assert=require('node:assert/strict');
const b=context.hopeR28Existing.bounds().gardenToilet;assert(Math.abs(b[1]-71.474617)<1e-5&&Math.abs(b[3]-75.474617)<1e-5,'moved T02 bounds');
assert(Math.abs(a.entities.gardenToilet.pos[2]-73.47)<.01,'T02 label follows move');const p=a.pickFootprints.find(x=>x[0]==='gardenToilet')[1];assert(Math.abs(p[2]-b[1])<1e-5&&Math.abs(p[3]-b[3])<1e-5,'picking footprint follows move');
const route=context.hopeV47GardenLayout.path;assert(Math.abs(route.at(-1)[1]-73.42)<.01,'walkway extended to relocated entrance');
const rm=a.hopeLightRooms.find(r=>r.id==='T02');assert(rm.b[1]>71&&rm.p.every(p=>p[2]>72),'lighting sources moved');
const lids=context.hopeV50T02Covers.getTargets();assert(lids.length===2&&lids.every(x=>x.bounds[2]>70),'movable covers follow toilet');context.hopeV50T02Covers.set(1,true);assert(context.hopeV50T02Covers.getTargets()[0].isOpen);context.hopeV50T02Covers.set(1,false);
for(const id of ['TR18','TR19','T02-USER-TREE-1','T02-USER-TREE-2'])assert(a.v13TreeInventory.some(t=>t.id===id&&t.z>=77),'marked trees exist at relocated end');
for(const r of a.v26ToiletEvidence.rooms.filter(r=>r.building==='T02'))assert(r.pan[2]>71&&r.pan[2]<77,'fixture inventory matches building');
const ground=a.meshes.find(m=>m.id==='R28-V57-FAR-GARDEN-GREEN');assert(ground&&!ground.hidden,'green far garden');
const mesh=id=>a.meshes.find(o=>o.id===id);
const load=name=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',name),'utf8'),context,{filename:name});
function heightAt(object,x,z,tolerance=1e-7){
 let height=-Infinity;
 for(let i=0;i<object.raw.length;i+=18){
  const [p,q,r]=[0,6,12].map(j=>object.raw.slice(i+j,i+j+3));
  const d=(q[2]-r[2])*(p[0]-r[0])+(r[0]-q[0])*(p[2]-r[2]);
  if(Math.abs(d)<1e-10)continue;
  const u=((q[2]-r[2])*(x-r[0])+(r[0]-q[0])*(z-r[2]))/d;
  const v=((r[2]-p[2])*(x-r[0])+(p[0]-r[0])*(z-r[2]))/d;
  if(u>=-tolerance&&v>=-tolerance&&u+v<=1+tolerance)height=Math.max(height,r[1]+u*(p[1]-r[1])+v*(q[1]-r[1]));
 }
 return height;
}
function box(object){
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<object.raw.length;i+=6) for(let axis=0;axis<3;axis++) {
  min[axis]=Math.min(min[axis],object.raw[i+axis]);
  max[axis]=Math.max(max[axis],object.raw[i+axis]);
 }
 return {min,max};
}
const groundSource=mesh('V22-T02-GROUND-GRASS-AROUND-PLINTH-AND-LIDS');
const grassBefore=groundSource.raw,pathBefore=mesh('site-P_PATH').raw;
const pad=mesh('EX-toilet-garden-V18-ACCESS-COVER-BASE'),padBefore=pad.raw;
const closedLids=lids.map(lid=>mesh(lid.closedMeshId).raw);
const openedLids=lids.map(lid=>mesh(lid.openMeshId).raw);
const soilPatch=mesh('V22-T02-GROUND-BARE-EARTH-ENTRY-AND-FOOTPATH');
const soilBefore=soilPatch.raw;
assert.equal(heightAt(soilPatch,48.8,74.4),-Infinity,'legacy entrance soil was left on the opposite side');
assert(Number.isFinite(heightAt(soilPatch,56.1,73.6)),'legacy soil shows beneath the access covers');
for(const file of ['hope-photo-garden-lettuce.js','hope-photo-landscape.js','hope-photo-garden-context.js',
 'hope-photo-garden-path.js','hope-photo-final-landscape.js'])load(file);
const lastPath=mesh('HOPE-PHOTO-GARDEN-PATH-FAR-END'),lastPathRaw=lastPath.raw;
load('hope-photo-final-toilets.js');
const rampMesh=mesh('HOPE-PHOTO-T02-CONCRETE-ENTRY-APPROACH'),rampBefore=rampMesh.raw;
const soffit=mesh('EX-toilet-garden-V11-CORRUGATED-SOFFIT');
const soffitBefore=soffit.raw;
const steel=mesh('EX-toilet-garden-V24-SHORT-SLOPE-RAFTERS');
const steelBefore=steel.raw;
load('hope-photo-t02-exterior.js');
const roofJoin=context.hopePhotoT02Exterior?.roofJunction;
assert(roofJoin?.pieces.length===2,'both visible wall materials reach the T02 soffit');
for(const id of roofJoin.pieces){
 const head=mesh(id),roofWas=a.state.roof;
 assert(head&&!head.roof&&a.canRender(head),'the fitted heads belong to the walls');
 for(let i=0;i<head.raw.length;i+=6){
  const [x,y,z,,ny]=head.raw.slice(i,i+6);
  const remaining=heightAt(soffit,x,z)-y;
  assert(y>=2.699&&remaining>=.0009,'wall correction stays above vents and below the real roof');
  if(ny>.95)assert(remaining<.0011,'every top vertex follows a retained soffit triangle');
 }
 a.state.roof=false;
 assert(a.canRender(head)&&!a.canRender(soffit),'hide-roof view keeps the wall heads visible');
 a.state.roof=roofWas;
}
assert.equal(soffit.raw,soffitBefore,'the roof angle and sheet remain in their original positions');
assert.equal(steel.raw,steelBefore,'the exposed roof supports remain in place');
const detail=context.hopePhotoT02Exterior?.grounds;
assert(detail?.movedBlades>0&&detail.removedBlades>0,'local grass follows the corrected soil margin');
const porchDetail=context.hopePhotoT02Exterior?.porchEntry;
const threshold=box(mesh(porchDetail.threshold)),stone=box(mesh(porchDetail.stone));
const porch=box(mesh('EX-toilet-garden-V22-PORCH-FLOOR'));
const ramp=box(rampMesh);
const rampDetail=context.hopePhotoT02Exterior.rampFinish;
const rampEdge=mesh(rampDetail.edgeId);
assert.equal(rampDetail.rampId,rampMesh.id);
assert.equal(rampMesh.raw,rampBefore,'the façade ramp dimensions and slope have not changed');
const edgeSides=new Set();
for(let i=0;i<rampEdge.raw.length;i+=6){
 const [x,y,z]=rampEdge.raw.subarray(i,i+3);
 assert(x>ramp.min[0]+.1&&x<ramp.max[0]-.1,'grass avoids the worn toe and the threshold');
 const offset=z<ramp.min[2]?ramp.min[2]-z:z-ramp.max[2];
 assert(offset>.02&&offset<.15,'grass follows the outside of the concrete on both sides');
 assert(y>=detail.lawnHeight&&y<.07,'the edge has sparse, low grass');
 edgeSides.add(z<ramp.min[2]?-1:1);
}
assert.equal(edgeSides.size,2,'both long edges match the photo');
const finish=rampMesh.hopeGroundFinish;
assert.equal(finish.material,52,'WebGL selects the rough ground shader for the sampled concrete');
const texture=finish.buildPixels();
assert.equal(texture.length,64*64*3,'exposure-normalized photo texture is local and small');
assert(new Set(texture).size>30,'the ramp gains visible aggregate tones');
load('hope-ground-finishes.js');
const face=[];face[7]=rampMesh;face[9]=1;
const inverseVP=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const software=context.HopeGroundFinishes.cpuSurface(face,{inverseVP},800,600);
assert(software.grid&&software.tw===64&&software.groundMips.length===7,'software rendering uses the sampled finish');
assert.equal(context.HopeGroundFinishes.cpuSurface(face,{inverseVP,materialTextures:false},800,600),null,
 'Fast mode can skip image sampling and keep the base color');
const basket=box(mesh('EX-toilet-garden-V21-OPEN-BLUE-ENTRY-CONTAINER'));
assert(threshold.min[0]<porch.min[0]&&threshold.max[0]>porch.min[0]&&threshold.max[1]===porch.max[1],
 'photographed porch threshold completes the original floor level');
assert(stone.max[0]<threshold.min[0]&&stone.min[2]>threshold.min[2]&&stone.max[2]<threshold.max[2],
 'loose tread sits immediately outside the open porch');
assert(stone.min[1]<detail.lawnHeight&&stone.max[1]>.05&&stone.max[1]<threshold.max[1],
 'worn stone is seated in the ground below the porch');
assert(stone.min[2]>ramp.max[2]&&stone.min[2]>basket.max[2], 'stone is clear of the separate ramp and blue vessel');
assert(heightAt(mesh(porchDetail.stone),(stone.min[0]+stone.max[0])/2,(stone.min[2]+stone.max[2])/2)>.05,
 'the loose stone has an intact upper surface');
const margin=mesh(detail.marginId);
assert(margin?.raw.length>soilBefore.length&&margin.raw.length/18<400,'refined turf edge has a small geometric footprint');
const approach=soilPatch.hopeGroundFinish,lawn=groundSource.hopeGroundFinish;
assert.equal(approach,lastPath.hopeGroundFinish,'the worn yard and the last path use one continuous finish');
assert.equal(approach.sample.source,'p_0520_0118');
assert.equal(lawn,margin.hopeGroundFinish,'the low verge carries its gradual blend into the existing grass');
assert.equal(approach.pixels,null,'local photo grain waits for a textured draw');
const renderer=context.HopeGroundFinishes;
const gl={createTexture:()=>({}),bindTexture(){},texParameteri(){},generateMipmap(){},
 texImage2D(...args){this.width=args[3];this.rgb=args.at(-1);}};
function textureAt(object){
 const finish=object.hopeGroundFinish,handle=renderer.texture(gl,finish),rgb=gl.rgb,width=gl.width;
 face[7]=object;
 const cpu=renderer.cpuSurface(face,{inverseVP,materialTextures:true},800,600);
 assert.equal(cpu.tw,width);
 assert.equal(renderer.texture(gl,finish),handle);
 return (x,z)=>{
  const ix=Math.floor(x/finish.repeat*width)&(width-1),iz=Math.floor(z/finish.repeat*width)&(width-1);
  const index=3*(iz*width+ix),colour=Array.from(rgb.slice(index,index+3));
  assert(colour.every((channel,k)=>Math.abs(channel-cpu.data[index+k]*255*finish.mean[k])<1e-4),
   'WebGL and Canvas share the same local material values');
  return colour;
 };
}
const earthAt=textureAt(soilPatch),turfAt=textureAt(groundSource);
const wet=earthAt(48.92,75.28),dry=earthAt(48.92,74.16);
assert(wet[0]<dry[0]-.15*dry[0],'the darker worn area stays by the stepping stone');
const lidGrass=turfAt(56.8,73.50);
assert(lidGrass[1]>lidGrass[0],'the back grass around the access covers stays grassy');
assert(turfAt(48.92,75.28)[0]<dry[0],'the darker tone continues across the visible grass edge');
const step=mesh(porchDetail.stone),floor=mesh('EX-toilet-garden-V22-PORCH-FLOOR'),sill=mesh(porchDetail.threshold);
assert.equal(floor.hopeGroundFinish,sill.hopeGroundFinish,'the porch and threshold share their grain');
assert.notEqual(step.hopeGroundFinish,floor.hopeGroundFinish,'the loose tread retains its own photo finish');
assert.notDeepEqual(textureAt(step)(49.35,75.10),textureAt(floor)(49.35,75.10));
assert.equal(lastPath.raw,lastPathRaw,'the photo finish leaves the last walking ribbon intact');
const axis=context.hopeT02Mirror.axis;
const coreVertices=new Set(Array.from({length:soilPatch.raw.length/6},(_,i)=>Array.from(soilPatch.raw.slice(i*6,i*6+3)).join(',')));
let feathered=0;
for(let i=0;i<margin.raw.length;i+=6){
 const [x,y,z]=margin.raw.subarray(i,i+3);
 assert(Number.isFinite(heightAt({raw:soilBefore},2*axis-x,z,1e-4)),'feathered edge stays within the reflected soil footprint');
 if(y<-.025){assert(Math.abs(y-detail.lawnHeight-.003)<1e-5,'outer shoulder comes down to the lawn');feathered++;}
 else assert(coreVertices.has([x,y,z].join(',')),'shoulder meets the original-height soil surface without a seam');
}
assert(feathered>50,'both the broad yard and narrow worn edge taper into the turf');
assert(Number.isFinite(heightAt(soilPatch,48.8,74.4)),'the soil surrounds the door-side ramp');
assert(Number.isFinite(heightAt(soilPatch,52.3,71.13)),'the narrow worn strip follows the long screen');
assert.equal(heightAt(soilPatch,56.1,73.6),-Infinity,'no entrance dirt beneath the access covers');
assert.equal(heightAt(margin,56.1,73.6),-Infinity,'feathered soil edge stays clear of the access covers');
assert(Number.isFinite(heightAt(groundSource,56.1,73.6)),'grass under the fixed concrete surround');
assert(detail.padBottom<detail.lawnHeight&&detail.padBottom>detail.lawnHeight-.01,'concrete surround seats into grass');
const coverDetail=context.hopePhotoT02Exterior.coverFinish,concreteEdge=mesh(coverDetail.edgeId);
const wornRim=mesh(coverDetail.rimId);
const originalPad=box({raw:padBefore});
const surround={raw:[...pad.raw,...concreteEdge.raw,...wornRim.raw]};
const finishedPad=box(surround);
assert.deepEqual(finishedPad.max,originalPad.max,'surround retains its overall width, depth and bearing elevation');
assert.equal(finishedPad.min[0],originalPad.min[0],'inner edge remains flush with the blank wall');
assert.equal(finishedPad.min[2],originalPad.min[2],'original slab alignment is retained');
assert.equal(finishedPad.min[1],detail.padBottom,'the surround still bears on the lawn');
assert(surround.raw.length/18<48&&surround.raw.every(Number.isFinite),'the eased edge uses a small, valid mesh');
for(const z of [originalPad.min[2]+.007,originalPad.max[2]-.007]){
 assert.equal(heightAt(surround,originalPad.max[0]-.007,z),-Infinity,'both free corners have an eased outline');
}
assert(wornRim.raw.some((v,i)=>i%6===4&&v>0&&v<.95),'the exposed rim has an actual sloping face');
for(const lid of lids) {
 const b=box(mesh(lid.closedMeshId));
 for(const x of [b.min[0],b.max[0]]) for(const z of [b.min[2],b.max[2]]) {
  assert(Math.abs(heightAt(pad,x,z)-originalPad.max[1])<1e-5,'both closed lids stay supported by the original top plane');
 }
}
assert(concreteEdge.raw.every((v,i)=>i%6!==4||v===0),'coarse concrete is limited to the upright sides');
assert(concreteEdge.col.every((value,channel)=>value<pad.col[channel]),'the fixed surround has a darker exposed face in Fast');
assert.equal(coverDetail.loops.length,8);
assert(coverDetail.loops.every(id=>mesh(id).col[0]>mesh(id).col[1]&&mesh(id).col[1]>mesh(id).col[2]),'both states show warm oxidized lifting loops');
assert(coverDetail.lids.every(id=>mesh(id).hopeGroundFinish===pad.hopeGroundFinish),'both cover states share one concrete texture');
face[7]=pad;
const cleanConcrete=context.HopeGroundFinishes.cpuSurface(face,{inverseVP},800,600);
assert.equal(cleanConcrete.tw,64);
assert(cleanConcrete.data.some(value=>Math.abs(value-1)>.04),'original concrete grain reaches the software renderer');
assert.notDeepEqual(cleanConcrete.data,software.data,'service-end concrete uses a different original patch from the entry ramp');
assert.equal(groundSource.raw,grassBefore,'lawn geometry stays in its existing position');
assert.equal(mesh('site-P_PATH').raw,pathBefore,'main garden path stays in place');
const trees=context.hopeGeometryV33.getTreeInventory();
const treeBatches=context.hopePhotoCorrectionScene.getTreeMeshes();
const treeSettings=context.hopeTreeVisibility.getState();
const gardenPath=box(mesh('site-P_PATH')),coverPad=box(pad);
for(const [id,x,z] of [['BANANA-02-1',59.289682,73.874617],['BANANA-05-1',51.489682,68.674617]]){
 const tree=trees.find(t=>t.id===id);
 assert(tree&&Math.abs(tree.x-x)<1e-5&&Math.abs(tree.z-z)<1e-5,'each existing banana zone follows its photographed flank');
 const batch=treeBatches.find(o=>o.id.endsWith('bananaStem')&&o.treeRanges.ranges.some(t=>t.tree===id));
 const span=batch.treeRanges.ranges.find(t=>t.tree===id);
 let bases=0;
 for(let i=span.start;i<span.end;i+=6){
  if(batch.raw[i+1]>.08) continue;
  const stemX=batch.raw[i],stemZ=batch.raw[i+2];
  assert(Math.hypot(stemX-x,stemZ-z)<.8,'visible stems use the rebased inventory centre');
  assert(stemX>gardenPath.max[0]+.45&&stemX>ramp.max[0]+.45,'stems clear the garden path and arrival ramp');
  assert(stemX>coverPad.max[0]+.45||stemZ<coverPad.min[2]-.45,'stems clear the movable covers');
  bases++;
 }
 assert(bases>6,'visible stem bases are present in the active quality');
 context.hopeTreeVisibility.set({all:true,near:true,faded:true});
 assert(a.canRender(batch),'deferred scene shows the rebased banana planting');
 context.hopeTreeVisibility.set({all:false});
 assert(!a.canRender(batch),'the tree visibility switch still hides the banana planting');
}
context.hopeTreeVisibility.set({all:true,near:true,faded:true});
for(const z of [66,68.7,70,72,73.2])assert(!a.walkBlocked(48.94,z),'the garden route remains walkable beside the rebased bananas');
context.hopeTreeVisibility.set(treeSettings);
for(let i=0;i<lids.length;i++){
 assert.equal(mesh(lids[i].closedMeshId).raw,closedLids[i],'lid geometry is unaffected');
 assert.equal(mesh(lids[i].openMeshId).raw,openedLids[i],'the slide geometry is unaffected');
 context.hopeV50T02Covers.set(lids[i].id,true);
 assert(!mesh(lids[i].openMeshId).hidden&&mesh(lids[i].closedMeshId).hidden,'the lid still opens');
 context.hopeV50T02Covers.set(lids[i].id,false);
}
assert.deepEqual(context.hopeV50T02Covers.getTargets(),lids,'both lids return to their original locations');
console.log('PASS: Garden toilet details, retained walk, and sampled service-end concrete on both movable covers.');
