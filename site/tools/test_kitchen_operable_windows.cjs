'use strict';
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8')
 .split("const assert=require('node:assert/strict'),a=context.__audit")[0];
const checks=String.raw`
const assert=require('node:assert/strict'),scene=context.__audit,sashes=context.hopeWindowSashes;
scene.state.existing=true;
for(const file of ['hope-photo-building-details.js','hope-photo-kitchen-repair.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
}
const idsOfWindows=['HOPE-PHOTO-KITCHEN-EAST-WINDOW-1-GLASS','HOPE-PHOTO-KITCHEN-EAST-WINDOW-2-GLASS','R28-KITCHEN-WINDOW-SHUTTER'];
const bars=scene.meshes.filter(m=>/^R28-HOPE-PHOTO-KITCHEN-EAST-WINDOW-[12]-BAR-/.test(m.id));
assert.equal(bars.length,14);const originals=bars.map(m=>Array.from(m.raw));
const retired='V60-KITCHEN-SIDE-WINDOW-GLASS';
assert(!sashes.getPickTargets().some(t=>t.key===retired),'retired single-window repair must never receive taps');
for(const [i,id] of idsOfWindows.entries()){
 const closed=scene.meshes.find(m=>m.id===id);
 assert(scene.canRender(closed)&&sashes.getPickTargets().some(t=>t.key===id&&t.mesh===closed));
 sashes.setOpen(id,true);
 assert(sashes.isOpen(id)&&!scene.canRender(closed));
 assert(idsOfWindows.every(other=>other===id||!sashes.isOpen(other)),'each window moves independently');
 const targets=sashes.getPickTargets().filter(t=>t.key===id);
 assert(targets.some(t=>t.mesh===closed&&t.proxy),'original opening accepts a closing tap');
 const swung=targets.filter(t=>!t.proxy&&t.mesh.hopeSwungWindow&&scene.canRender(t.mesh));
 assert(swung.length,'a visible swung leaf accepts a closing tap');
 const axis=i===2?2:0;
 const minimum=mesh=>{let lo=Infinity;for(let k=axis;k<mesh.raw.length;k+=6)lo=Math.min(lo,mesh.raw[k]);return lo;};
 assert(swung.some(t=>minimum(t.mesh)<minimum(closed)-.5),'side windows swing inside and the south shutter swings outwards');
 if(i<2){
  const insideEdge=minimum(bars[i*7]);
  for(const {mesh} of swung)for(let k=0;k<mesh.raw.length;k+=6)assert(mesh.raw[k]<insideEdge,'open kitchen sash clears the stationary grille');
 }
 if(i===2){
  const leaf=swung.find(t=>t.mesh.alpha===closed.alpha&&t.mesh.col.every((v,k)=>v===closed.col[k]))?.mesh;
  assert(leaf,'shutter retains its opaque blue surface');
  const exterior=[];
  for(let k=0;k<closed.raw.length;k+=18)if(closed.raw[k+5]<-.5)exterior.push(...closed.raw.slice(k,k+18));
  assert.equal(exterior.length/18,10,'four sloping sides surround the recessed panel');
  const facePoints=[...exterior].filter((_,k)=>k%6===2);
  assert(Math.abs(Math.max(...facePoints)-Math.min(...facePoints)-.011)<.00001,
   'recessed face is inside the retained shutter thickness');
  assert.equal(leaf.raw.length,closed.raw.length,'the shaped rim swings with the leaf');
  for(let k=1;k<closed.raw.length;k+=6)assert.equal(leaf.raw[k],closed.raw[k]);
 }
 for(const [j,m] of bars.entries()){assert(scene.canRender(m));assert.deepEqual(Array.from(m.raw),originals[j]);}
 sashes.setOpen(id,false);
 assert(!sashes.isOpen(id)&&scene.canRender(closed));
}
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
const kitchenFloor=scene.meshes.filter(m=>/^R28-V47-KITCHEN-(?:FLOOR|DRAIN|RAISED-WORK-STRIP)/.test(m.id)&&!m.hidden);
const beforeFloor=kitchenFloor.map(m=>m.raw);
assert.equal(kitchenFloor.length,8,'both sides of the kitchen floor and its drain surfaces are present');
const westLintel=scene.meshes.find(m=>m.id==='R28-KITCHEN-WALL-LINTEL-W');
const westWall=scene.meshes.find(m=>m.id==='R28-V36-KITCHEN-SIDE-WALL-45.18');
const mintHead=scene.meshes.find(m=>m.id==='R28-V36-KITCHEN-SIDE-DOOR-HEAD');
const beforeLintel=westLintel.raw,beforeHead=mintHead.raw,mint=Array.from(mintHead.col);
const mainRoof=scene.meshes.find(m=>m.id==='R28-KITCHEN-ROOF');
const shell=mainRoof.raw;
const roofFront=propBounds(mainRoof,2)[0],roofRear=propBounds(mainRoof,2)[1];
function lowerRoofAtEnd(z){
 let lower=Infinity;
 for(let i=0;i<shell.length;i+=6)if(Math.abs(shell[i+2]-z)<.001)lower=Math.min(lower,shell[i+1]);
 return lower;
}
const frontLevel=lowerRoofAtEnd(roofFront),rearLevel=lowerRoofAtEnd(roofRear);
assert(Math.abs(frontLevel-3.95)<.005&&Math.abs(rearLevel-2.95)<.005,'the photo-estimated rise retains the rear collector level');
const roofLevel=z=>frontLevel+(rearLevel-frontLevel)*(z-roofFront)/(roofRear-roofFront);
const storeRoof=scene.meshes.find(m=>m.id==='R28-STORAGE-ROOF');
const storeRoofBounds=[0,1,2].map(axis=>propBounds(storeRoof,axis));
const storeDoor=scene.meshes.find(m=>m.id==='V49-STORAGE-DOOR-LOWER-V53-18');
const storeDoorRaw=storeDoor.raw;
const storeGutter=scene.meshes.find(m=>m.id==='V54-FORMER-KITCHEN-STREET-GUTTER');
const gutterRaw=storeGutter.raw;
const gutterDrop=scene.meshes.find(m=>m.id==='V54-FORMER-KITCHEN-GUTTER-DROP');
const dropColor=gutterDrop.col;
const savedViews=JSON.stringify(scene.v15Store.exportObject().views);
const beforeSoffit=scene.meshes.find(m=>m.id==='HOPE-PHOTO-KITCHEN-ROOF-UNDERSIDE').raw;
load('hope-photo-final-kitchen.js');
const repairs=context.hopePhotoFinalKitchen.repairs;
// The center bracket in WA0021 bears on the masonry between the openings
// and rises to the existing transverse steel above the green veranda post.
const canopy=repairs.canopy,canopyFrame=scene.meshes.find(m=>m.id===canopy.mesh);
assert.equal(canopy.brace.source,'wa27_0021');
const canopyRoof=scene.meshes.find(m=>m.id==='R28-KITCHEN-VERANDA-ROOF');
const canopyHem=scene.meshes.find(m=>m.id===canopy.hem);
assert.deepEqual(propBounds(canopyHem,0),propBounds(canopyRoof,0));
const [frontZ]=propBounds(canopyRoof,2);
const [hemFront,hemBack]=propBounds(canopyHem,2);
assert(Math.abs(hemFront-(frontZ-.014))<.00001&&hemBack>frontZ,'fold wraps the outdoor edge');
assert(canopyHem.roof&&canopyHem.cat===canopyRoof.cat);
const post=scene.meshes.find(m=>m.id===canopy.brace.post);
const bay=scene.meshes.find(m=>m.id===canopy.brace.wall);
const boxSize=36*6;
const diagonal={raw:canopyFrame.raw.slice(-2*boxSize,-boxSize)};
const plate={raw:canopyFrame.raw.slice(-boxSize)};
const topChord={raw:canopyFrame.raw.slice(-3*boxSize,-2*boxSize)};
const [postLeft,postRight]=propBounds(post,0),[bayLeft,bayRight]=propBounds(bay,0);
const [wallZ]=propBounds(bay,2),[plateStart,plateEnd]=propBounds(plate,2);
const [plateLeft,plateRight]=propBounds(plate,0),[tipZ,backZ]=propBounds(diagonal,2);
assert(plateLeft>bayLeft&&plateRight<bayRight&&Math.abs(plateEnd-wallZ)<.001,
 'wall plate seats on the masonry, clear of the shutter and doorway');
assert(tipZ>=propBounds(post,2)[0]&&tipZ<propBounds(post,2)[1]+.025,'the brace ends over the middle support');
assert(Math.abs((postLeft+postRight)/2-(plateLeft+plateRight)/2)<.001,'post, brace and wall plate share an axis');
const atZ=(mesh,z)=>Array.from(mesh.raw).filter((v,i)=>i%6===1&&Math.abs(mesh.raw[i+1]-z)<.001);
const tipHeights=atZ(diagonal,tipZ),heelHeights=atZ(diagonal,backZ);
const [chordBase,chordTop]=propBounds(topChord,1),[plateBase,plateTop]=propBounds(plate,1);
assert(Math.max(...tipHeights)>chordBase&&Math.min(...tipHeights)<chordTop,'the rising diagonal touches the transverse steel');
assert(Math.max(...heelHeights)<chordBase-.09&&Math.min(...heelHeights)>plateBase&&Math.max(...heelHeights)<plateTop&&
 backZ>plateStart&&backZ<=plateEnd,'a clear triangular opening ends at a supported heel');
const canopySheet=scene.meshes.find(m=>m.id===canopy.profile.mesh);
for(const axis of [0,2])assert.deepEqual(propBounds(canopySheet,axis),propBounds(canopyRoof,axis),
 'the fold profile keeps the canopy plan extents');
const [sheetLow,sheetHigh]=propBounds(canopySheet,1);
assert(Math.abs(sheetHigh-sheetLow-canopy.profile.depth)<1e-6,'the folds have the reported depth');
const bracePaint=scene.meshes.find(m=>m.id===canopy.brace.paint);
const [paintLeft,paintRight]=propBounds(bracePaint,0);
assert(paintLeft>bayLeft&&paintLeft<plateLeft&&paintRight>plateRight&&paintRight<bayRight,
 'the paint strip sits behind the brace and clears both openings');
const [pierPaint,pierFoot]=repairs.gardenCorner.meshes.map(id=>scene.meshes.find(m=>m.id===id));
assert.equal(propBounds(pierFoot,1)[1],propBounds(pierPaint,1)[0],'the dark foot meets the mint corner');
assert(propBounds(pierPaint,0)[0]>repairs.frontHighVent.opening[2],'the painted pier leaves the vent clear');
for(const quality of ['low','high']){
 context.hopeRenderQuality(quality);
 for(const source of ['wa27_0021','wa27_0020']){
  scene.openCompare(source);
  assert([canopyFrame,canopyHem,canopySheet,bracePaint,pierPaint,pierFoot].every(scene.canRender),
   source+' canopy and wall details are visible in '+quality);
  scene.state.roof=false;
  assert([canopyFrame,canopyHem,canopySheet].every(o=>!scene.canRender(o)));
  assert([bracePaint,pierPaint,pierFoot].every(scene.canRender),'wall paint stays visible without the roof');
  scene.state.roof=true;scene.closeCompare();
 }
}
const {frontEave}=repairs.storage;
const [fascia,hem]=[frontEave.fascia,frontEave.hem].map(id=>scene.meshes.find(m=>m.id===id));
assert.deepEqual(Array.from(frontEave.sources),['p_0518_0040','p_0518_0042']);
const [front]=storeRoofBounds[2];
assert.deepEqual([0,1,2].map(axis=>propBounds(storeRoof,axis)),storeRoofBounds,'the blue trim retains the roof bounds');
assert.equal(storeDoor.raw,storeDoorRaw,'the new eave does not alter the storage opening');
assert.equal(storeGutter.raw,gutterRaw,'the gutter section and water path remain fixed');
assert.equal(gutterDrop.col,dropColor,'the lower gutter drop retains its original finish');
assert.equal(frontEave.gutter,storeGutter.id);
assert.deepEqual(storeGutter.col,hem.col,'the overlapping front gutter continues the blue finish');
assert(hem.col[2]>fascia.col[2]&&fascia.col[2]>fascia.col[1],'the narrow blue rim is brighter than the fascia');
for(const piece of [fascia,hem]){
 const [minZ,maxZ]=propBounds(piece,2);
 assert.deepEqual(propBounds(piece,0),storeRoofBounds[0]);
 assert(piece.roof&&piece.cat===storeRoof.cat&&piece.alpha===1);
 assert(minZ>=front-.022&&maxZ<=front,'only the exposed edge is wrapped');
 assert(piece.raw.some((value,i)=>i%6===5&&value===-1),'the folded profile faces the frontage');
}
for(const quality of ['low','high']){
 context.hopeRenderQuality(quality);
 for(const source of frontEave.sources){
  scene.openCompare(source);
  assert(scene.canRender(fascia)&&scene.canRender(hem),source+' eave is visible in '+quality);
  scene.state.roof=false;
  assert(!scene.canRender(fascia)&&!scene.canRender(hem),'the eave follows the roof switch');
  scene.state.roof=true;
  scene.closeCompare();
 }
}
context.hopeRenderQuality('low');
assert.equal(JSON.stringify(scene.v15Store.exportObject().views),savedViews,'the trim does not change the saved comparisons');
const entry=repairs.westEntrance;
const westPlinth=scene.meshes.find(m=>m.id===entry.plinth);
assert.equal(westLintel.raw,beforeLintel,'recoloring the lintel keeps the head and opening positions');
assert.deepEqual(Array.from(westLintel.col),Array.from(westWall.col),'exposed masonry continues above the opening');
assert.equal(westLintel.v8Material,westWall.v8Material);
assert.equal(mintHead.raw,beforeHead);
assert.deepEqual(Array.from(mintHead.col),mint,'the mint band and head stay distinct from the brick');
assert(scene.canRender(westPlinth)&&westPlinth.raw.length===16*18);
for(let i=0;i<westPlinth.raw.length;i+=18){
 const face=Array.from(westPlinth.raw.slice(i,i+18));
 const zs=[face[2],face[8],face[14]];
 assert(Math.max(...zs)<52.663||Math.min(...zs)>53.487,'the paint stops at the doorway');
 for(const y of [face[1],face[7],face[13]])assert(y>=0&&y<=entry.height+1e-6);
}
const {exterior,mesh:sheetId,flanks:foldsId}=repairs.operatingKitchenRoof;
const [sheet,folds,eave]=[sheetId,foldsId,exterior.mesh].map(id=>scene.meshes.find(m=>m.id===id));
assert.equal(mainRoof.raw,shell,'the exterior roof keeps its silhouette and pitch');
assert(eave.col[0]<sheet.col[0]&&eave.roof&&scene.canRender(eave),'the shaded metal follows the roof layer');
for(let i=0;i<eave.raw.length;i+=18){
 const vertices=[0,6,12].map(j=>[eave.raw[i+j],eave.raw[i+j+2]]);
 assert(vertices.every(([x])=>x<=exterior.west+1e-5)||vertices.every(([,z])=>z>=exterior.rear-1e-5),
  'the darker soffit is outside the kitchen interior');
}
function roofPlanArea(raw){
 let area=0;
 for(let i=0;i<raw.length;i+=18){
  const [ax,,az]=raw.slice(i,i+3),[bx,,bz]=raw.slice(i+6,i+9),[cx,,cz]=raw.slice(i+12,i+15);
  area+=Math.abs((bx-ax)*(cz-az)-(bz-az)*(cx-ax))/2;
 }
 return area;
}
assert(Math.abs([sheet,folds,eave].reduce((n,m)=>n+roofPlanArea(m.raw),0)-roofPlanArea(beforeSoffit))<1e-4,
 'the corrugations and shaded finish cover the same plan area without overlaps');
const collector=context.hopeV52KitchenCollector,visiblePipe=scene.meshes.find(m=>m.id==='V57-KITCHEN-FRONT-ROOF-COLLECTOR');
assert(visiblePipe&&!visiblePipe.hidden&&scene.meshes.find(m=>m.id==='V52-KITCHEN-COLLECTOR-END').hidden,
 'the photographed return is part of one visible collector');
assert.deepEqual(Array.from(collector.points[0]),[-11.92,2.66,43.85],'the May veranda connection stays at its authored station');
const tip=collector.points.at(-1),heel=collector.points.at(-2);
assert(tip[1]-heel[1]>.16&&tip[0]===heel[0]&&tip[2]===heel[2],'the end turns up under the roof edge');
const roofEnd=[];
for(let i=0;i<shell.length;i+=6)if(Math.abs(shell[i+2]-tip[2])<.03)roofEnd.push(shell[i+1]);
assert(Math.min(...roofEnd)-tip[1]>.005&&Math.min(...roofEnd)-tip[1]<.025,'the return seats just below the existing roof');
const coupling=scene.meshes.find(m=>m.id==='V57-KITCHEN-REAR-EAVE-COUPLING');
assert(coupling&&scene.canRender(coupling)&&coupling.cat===visiblePipe.cat);
const stride=12*36,elbow=visiblePipe.raw.slice(-8*stride,-stride);
for(let i=0;i<elbow.length;i+=stride){
 let core=[0,0,0],outer=[0,0,0];
 for(let j=0;j<stride;j+=36)for(let axis=0;axis<3;axis++){
  core[axis]+=elbow[i+j+axis]/12;
  outer[axis]+=coupling.raw[i+j+axis]/12;
 }
 assert(Math.hypot(...core.map((v,j)=>v-outer[j]))<.00001,'coupling centre follows the actual rear elbow');
 assert(Math.abs(Math.hypot(...outer.map((v,j)=>v-coupling.raw[i+j]))-.064)<.00001,'coupling sits just outside the existing pipe');
}
const bottom=kitchenFloor.find(m=>m.id.endsWith('DRAIN-BOTTOM'));
const rims=kitchenFloor.filter(m=>m.id.includes('DRAIN-EDGE'));
const lining=Array.from(repairs.cookingFloor.lining,id=>scene.meshes.find(m=>m.id===id));
assert.equal(lining.length,2,'both inward channel faces have a distinct finish');
function faceKeys(raw){
 const keys=[];
 for(let i=0;i<raw.length;i+=18)keys.push(raw.slice(i,i+18).join(','));
 return keys.sort();
}
const [drainNear,drainFar]=propBounds(bottom,2);
for(const [i,edge] of rims.entries()){
 const face=lining[i],expectedNormal=i===0?1:-1;
 assert(scene.canRender(face)&&face.cat===edge.cat&&face.col.every((value,j)=>value<edge.col[j]));
 const vertices=face.raw.filter((_,j)=>j%6===5);
 assert(vertices.length===6&&vertices.every(n=>n===expectedNormal),'only the vertical face looking into the channel is darker');
 assert(propBounds(face,2).every(z=>z>drainNear&&z<drainFar));
 assert.deepEqual(faceKeys([...edge.raw,...face.raw]),faceKeys(beforeFloor[kitchenFloor.indexOf(edge)]),
  'splitting the coping finish keeps every original rim triangle and normal');
}
assert(kitchenFloor.every((m,i)=>rims.includes(m)||m.raw===beforeFloor[i]),'the floor slabs and drain bottom keep their geometry');
const slabs=kitchenFloor.filter(m=>m!==bottom);
assert(slabs.every(m=>m.hopeKitchenConcrete==='kitchenCement')&&bottom.hopeKitchenConcrete==='kitchenDrain');
assert(bottom.col[0]<kitchenFloor.find(m=>m.id.endsWith('RAISED-WORK-STRIP')).col[0],'the channel reads darker without Full quality');
const damp=repairs.cookingFloor.damp;
assert.equal(damp.source,'wa27_0022');
assert.equal(damp.marks.length,2);
const slab=slabs.find(o=>o.id===damp.surface);
assert(slab&&kitchenFloor.filter(o=>o.id.includes('DRAIN-EDGE')).every(o=>o.col[0]>slab.col[0]),'the photograph’s pale rims stay distinct from the adjacent slab');
for(const id of damp.marks){
 const tint=scene.meshes.find(o=>o.id===id);
 assert(scene.canRender(tint)&&tint.cat===slab.cat&&tint.alpha>0&&tint.alpha<.5);
 for(let i=0;i<tint.raw.length;i+=6){
  const [x,y,z]=tint.raw.slice(i,i+3);
  assert(x>-11.56&&x<-1.48&&z>=49.519&&z<54.08,'staining never bridges the drain or leaves the floor');
  assert(Math.abs(y-.0165)<1e-7,'staining sits just above the existing floor finish');
 }
}
for(const file of ['hope-room-surface-swatches.js','hope-photo-room-materials.js'])load(file);
assert.equal(westLintel.hopeServiceBrick,westWall.hopeServiceBrick,'the photograph-based brick finish continues above the mint band in Full quality');
const finishes=context.HopeRoomSurfaces;
assert.equal(finishes.crops.kitchenCement.source,'wa27_0022');
assert.equal(finishes.crops.kitchenDrain.source,'wa27_0022');
assert([...kitchenFloor,...lining].every(m=>m.hopeRoomFinish===44),'Full quality applies the rectified concrete sample to every cooking-floor surface');
const uploads=[];
const gl={createTexture:()=>({}),bindTexture(){},texParameteri(){},generateMipmap(){},texImage2D(...args){uploads.push(args);}};
const floorTexture=finishes.texture(gl,slabs[0]);
assert([...slabs,...lining].every(m=>finishes.texture(gl,m)===floorTexture),'the floor, pale coping and concrete sides share the slab texture');
assert.notEqual(finishes.texture(gl,bottom),floorTexture,'the channel alone has a separate sediment texture');
assert.equal(uploads.length,2);
assert.deepEqual(uploads[0].slice(3,5),[128,128]);
assert.deepEqual(uploads[1].slice(3,5),[128,32]);
assert(uploads[0][8].some(value=>value!==128),'the texture contains local wear from the original photograph');
const face=Array(18).fill(.2);
face[7]=bottom;face[8]=0;face[9]=1;face[10]=0;
const inverseVP=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const sample=finishes.cpu(face,{inverseVP},1200,800);
assert.equal(sample.tw,128);
assert.equal(sample.th,32);
assert.equal(sample.periodU,1.7);
assert.equal(sample.periodV,.32);
assert(sample.data.every((value,i)=>value===uploads[1][8][i]/128),'Canvas reads the same channel sample as WebGL');
face[7]=slabs[0];
assert.equal(finishes.cpu(face,{inverseVP},1200,800).periodV,1.38,'the slab repeat stays unchanged');
load('hope-photo-kitchen-corner-details.js');
const utensils=context.hopePhotoKitchenCornerDetails.utensils;
assert.equal(utensils.source,'wa27_0022');
const props=Array.from(utensils.objects,id=>scene.meshes.find(m=>m.id===id));
assert.equal(props.length,4);
assert(scene.meshes.filter(m=>/^R28-KITCHEN-CONTAINER-\d$/.test(m.id)).every(m=>m.hidden),'the photographed props replace the floating blocks');
function propBounds(mesh,axis) {
 const values=mesh.raw.filter((value,index)=>index%6===axis);
 return [Math.min(...values),Math.max(...values)];
}
const drain=kitchenFloor.find(m=>m.id.endsWith('DRAIN-BOTTOM'));
const [drainMin,drainMax]=propBounds(drain,2);
for(const [i,prop] of props.entries()){
 const [z0,z1]=propBounds(prop,2);
 assert(prop.r28KitchenFurniture&&prop.raw.every(Number.isFinite));
 assert(scene.canRender(prop),'each utensil renders with furniture on');
 assert(i===3?z1<drainMin:z0>drainMax,'utensils stay on the photographed sides of the drain');
}
for(const i of [0,2,3])assert(Math.abs(propBounds(props[i],1)[0]-(i===3?utensils.raised:utensils.lower))<1e-7,'the cooking items rest on their modelled floor levels');
scene.state.furniture=false;
assert(props.every(m=>!scene.canRender(m)),'the furniture toggle also clears the utensils');

load('hope-photo-service-framing.js');
const {framing}=context.hopePhotoServiceFraming;
assert.equal(framing.source,'wa27_0022');
assert.equal(framing.cableDrops.length,2);
const frame=scene.meshes.find(m=>m.id===framing.mesh);
const [frameMinX,frameMaxX]=propBounds(frame,0);
const [frameMinZ,frameMaxZ]=propBounds(frame,2);
for(const [i,{mesh,points}] of framing.cableDrops.entries()){
 const cable=scene.meshes.find(m=>m.id===mesh);
 const [start]=points;
 assert(cable.roof&&cable.cat===frame.cat&&!cable.photoOnly);
 assert(Math.abs(start[0]-framing.trussX[i])<.027,'each loose cable starts on its own ladder frame');
 // The baked cable and the frame meet at a vertical face of the chord.
 const sheetDepth=roofLevel(start[2])-start[1];
 assert(Math.abs(sheetDepth-(i===0?.089:.320))<.025&&points.at(-1)[1]<start[1]-.5,
  'each cable starts at its own chord below the sloping roof');
 for(let j=0;j<cable.raw.length;j+=6){
  assert(cable.raw[j]>frameMinX&&cable.raw[j]<frameMaxX);
  assert(cable.raw[j+1]>2.1);
  assert(cable.raw[j+2]>frameMinZ&&cable.raw[j+2]<frameMaxZ);
 }
 for(const quality of ['low','high']){
  context.hopeRenderQuality(quality);
  scene.state.roof=true;scene.state.existing=true;
  assert(scene.canRender(cable),'the photographed drop renders in '+quality);
  scene.state.roof=false;
  assert(!scene.canRender(cable),'the loose cable follows the existing roof layer');
  scene.state.roof=true;scene.state.existing=false;
  assert(!scene.canRender(cable),'the loose cable does not appear in the proposed buildings');
  scene.state.existing=true;
 }
}
assert.equal(mainRoof.raw,shell,'the cable detail leaves the kitchen roof envelope unchanged');
for(const file of ['hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-final-camera.js',
 'hope-photo-camera-reviewed.js','hope-photo-door-angles.js'])load(file);
const doorControls=context.hopeDoorControls,leafKey='kitchen-double-L';
const openLeaf=scene.meshes.filter(o=>o.hopeDoorKey===leafKey&&o.v11DoorLeafState==='open');
const leafBasis=openLeaf.map(o=>new Float32Array(o.raw));
const storedViews=JSON.stringify(scene.v15Store.exportObject().views);
scene.openCompare('wa27_0021');
assert.equal(doorControls.getAngle(leafKey),175);
const pose=context.hopeCameraFitBridge.state().pose;
const {u,v}=context.HopePhotoCameraFit.project([propBounds(mainRoof,0)[1],frontLevel,roofFront],pose,.75,false);
assert(Math.hypot(1536*u-797,2048*v-874)<20,'the real upper roof corner lands on the observed WA0021 tip');
function latchHeadX(){
 const freeStile=openLeaf.find(o=>o.id.includes('POST--5.885'));
 const [x0,x1]=propBounds(freeStile,0),[z0,z1]=propBounds(freeStile,2);
 const y=propBounds(freeStile,1)[1];
 return 1536*context.HopePhotoCameraFit.project([(x0+x1)/2,y,(z0+z1)/2],pose,.75,false).u;
}
const photoX=latchHeadX();
scene.openCompare('wa27_0022');
assert.equal(doorControls.getAngle(leafKey),88);
assert(latchHeadX()-photoX>230,'the photographed outward leaf moves the latch toward the adjacent shutter');
openLeaf.forEach((o,i)=>assert.deepEqual(Array.from(o.raw),Array.from(leafBasis[i]),'the normal leaf geometry returns byte-for-byte'));
doorControls.setAngle(leafKey,106);
scene.openCompare('wa27_0021');scene.closeCompare();
assert.equal(doorControls.getAngle(leafKey),106,'a visitor angle returns after closing the reference');
scene.openCompare('wa27_0021');doorControls.setAngle(leafKey,160);scene.closeCompare();
assert.equal(doorControls.getAngle(leafKey),160,'a deliberate angle chosen in the photo survives closing');
assert.equal(JSON.stringify(scene.v15Store.exportObject().views),storedViews,'photo angles and roof evidence preserve saved cameras');

console.log('Passed kitchen opening motion, middle canopy bracket, storage eave visibility, photo-derived concrete, utensils and the two kitchen roof cable drops.');
`;
new Function('require','__dirname',harness+checks)(require,__dirname);
