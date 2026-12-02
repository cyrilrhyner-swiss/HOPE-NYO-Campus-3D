// Exercise the production mesh builder, tier visibility and photo-correction modules together.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
const model=new Function('require','__dirname','process',harness+'\nreturn context;')(require,__dirname,process);
const scene=model.hopePhotoCorrectionScene,app=model.__audit;
const load=name=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-'+name+'.js'),'utf8'),model);
const detected=filter=>scene.meshes.filter(filter);
const count=rows=>rows.reduce((n,o)=>n+o.raw.length/18,0);
const startView=JSON.stringify(app.view()),centres=JSON.stringify(scene.entities);
load('tank-plinths');load('tank-profiles');
const basic=detected(o=>o.hopeFastTank),original=detected(o=>o.hopeLegacyTankShell);
assert.equal(original.length,4);assert.equal(basic.length,3);
app.state.photo=true;app.state.tanks=true;
assert(basic.every(o=>app.canRender(o)&&o.v8Material===68));
assert(original.every(o=>!app.canRender(o)));
assert(count(basic)<9500);
const base=model.hopePhotoTankPlinths.rt02Base;
assert(Math.abs(base.seat-.22)<.001&&Math.abs(base.bottom+.20)<.001);
const faces=detected(o=>o.hopeRt02PlinthFace);assert.equal(faces.length,8);assert.equal(count(faces),480);
for(const o of faces)assert(o.raw.every(Number.isFinite)&&app.canRender(o));
// The October pictures place the green-brown staining on the same side of
// the base. Its position and the contrast beside the pale outlet must survive
// switching off all image textures. Quarter-turn repetition fails this check.
const baseCentre=scene.entities.rt02.pos;
function fastBaseColour(from,to){
 const sum=[0,0,0];let n=0;
 for(const mesh of faces)for(let i=0;i<mesh.raw.length;i+=18){
  const angle=(Math.atan2(mesh.raw[i+5],mesh.raw[i+3])*180/Math.PI+360)%360;
  if(angle<from||angle>to)continue;
  for(let c=0;c<3;c++)sum[c]+=255*mesh.col[c];
  n++;
 }
 assert(n>0);
 return sum.map(x=>x/n);
}
const stain=fastBaseColour(178,198);
for(const [lo,hi] of [[83,121],[262,288],[0,17]]){
 const dry=fastBaseColour(lo,hi);
 assert(stain[0]+30<dry[0]&&stain[0]-stain[1]<dry[0]-dry[1]-8,
  'one darker olive sector in Fast, with lighter/browner concrete at the other bearings');
}
load('measured-materials');
const tile=faces[0].hopeMeasuredSurface.tile;
assert.deepEqual([tile.key,tile.width,tile.height],['storeBase',512,64]);
assert(faces.every(o=>o.hopeMeasuredSurface.tile===tile&&o.hopeMeasuredSurface.mode===7));
assert.equal(detected(o=>o.hopeMeasuredSurface?.mode===7).length,faces.length);
tile.levels=[new Uint8Array(4)];
for(const degrees of [-156,-90,-30,8,95,165]){
 const angle=degrees*Math.PI/180,dx=Math.cos(angle),dz=Math.sin(angle);
 const x=baseCentre[0]+base.radius*dx,z=baseCentre[2]+base.radius*dz;
 const face=[0,0,0,0,0,0,0,faces[0],dx,0,dz,x,0,z,0,1,1,1];
 // A constant reconstructed world position samples the cylinder at this face.
 const inv=Array(16).fill(0);inv[12]=x;inv[14]=z;
 const sample=model.HopeMeasuredMaterials.cpu(face,{materialTextures:true,inverseVP:inv,eye:[x+dx,1,z+dz]},800,600);
 assert(Math.abs(sample.u[2]+sample.u[3]-(.5+degrees/360))<1e-7,'registered CPU longitude matches WebGL');
}
tile.levels=null;
const seats=detected(o=>o.id==='HOPE-PHOTO-RT02-PLINTH-SLOPING-CAP');
assert.equal(seats.length,1);assert(Math.abs(Math.max(...seats[0].raw.filter((v,i)=>i%6===1))-base.seat)<.001);
model.hopeRenderQuality('high');
assert(basic.every(o=>app.canRender(o)),'low-detail tanks remain visible until the three Full meshes are ready');
load('moulded-tanks');
const full=detected(o=>o.hopeTankDetail);assert(full.length>=6);assert(full.every(o=>app.canRender(o)));
function maxRadius(mesh,centre,lo,hi){
 let max=0;
 for(let i=0;i<mesh.raw.length;i+=6){
  if(mesh.raw[i+1]>=lo&&mesh.raw[i+1]<=hi)max=Math.max(max,Math.hypot(mesh.raw[i]-centre[0],mesh.raw[i+2]-centre[2]));
 }
 return max;
}
for(const tank of model.hopeTankProfiles.relief){
 const centre=scene.entities[tank.key].pos,id='HOPE-PHOTO-'+tank.key.toUpperCase();
 for(const shell of [basic.find(o=>o.id===id+'-FAST-MOULDED-TANK'),full.find(o=>o.id===id+'-MOULDED-SHELL-AND-ACCESS-LID')]){
  assert(Math.abs(maxRadius(shell,centre,tank.seat-.001,tank.seat+.001)-1.075)<.001,'tank seat kept at original size in '+shell.id);
  const shoulder=maxRadius(shell,centre,tank.top-.045,tank.top+.005);
  if(tank.key==='rt03'){
   assert(shoulder>=1.039&&shoulder<=1.051,'matching narrowed RT03 shoulder in '+shell.id);
   assert(maxRadius(shell,centre,tank.seat+.16,tank.seat+.32)>1.1,'preserved lower RT03 diameter in '+shell.id);
  }else assert(shoulder>=1.094,'unchanged seat and shoulder relationship in '+shell.id);
 }
}
// A straight-looking bump would pass a triangle-count check. Verify a physical
// backing at the inside of each lug and an open aperture at its front plane.
for (const [key,n,bore,mid] of [['rt01',4,.035,.53],['rt02',2,.043,.47]]) {
 const tank=model.hopeTankProfiles.relief.find(t=>t.key===key),c=scene.entities[key].pos;
 assert.equal(tank.angles.length,n);
 const shell=full.find(o=>o.id==='HOPE-PHOTO-'+key.toUpperCase()+'-MOULDED-CROWN');
 for (const mesh of [shell,basic.find(o=>o.id.includes(key.toUpperCase()))]) {
  assert(mesh.raw.every(Number.isFinite));
  for (const a of tank.angles) {
   const dx=Math.cos(a),dz=Math.sin(a),cy=tank.top+.006+tank.height*mid;
   let lip=false,back=false;
   for(let i=0;i<mesh.raw.length;i+=6){
    const x=mesh.raw[i]-c[0],z=mesh.raw[i+2]-c[2],distance=x*dx+z*dz;
    const radius=Math.hypot(z*dx-x*dz,mesh.raw[i+1]-cy);
    if(Math.abs(distance-1.02)<.00002 && Math.abs(radius-bore)<.00002)lip=true;
    if(Math.abs(distance-.931)<.00002 && radius<.00002)back=true;
   }
   assert(lip&&back,key+' lug front opening and recessed back in '+mesh.id);
  }
 }
}
const lettering=full.filter(o=>o.id.includes('UPPER-BAND-LETTERING'));
assert.equal(lettering.length,6);
assert(basic.every(o=>!app.canRender(o)));assert(count(basic)<count(full)*.25);
model.hopeRenderQuality('low');assert(basic.every(o=>app.canRender(o)));assert(full.every(o=>!app.canRender(o)));
app.state.tanks=false;assert(basic.every(o=>!app.canRender(o)));app.state.tanks=true;
app.state.photo=false;assert(basic.every(o=>!app.canRender(o)));assert(original.some(o=>app.canRender(o)));
app.state.photo=true;model.hopeRenderQuality('high');const meshCount=scene.meshes.length;load('moulded-tanks');load('tank-profiles');
assert.equal(scene.meshes.length,meshCount);assert.equal(JSON.stringify(scene.entities),centres);assert.equal(JSON.stringify(app.view()),startView);

const outlets=model.hopePhotoTankPlinths.outlets;
const rt02Outlet=outlets.find(o=>o.tank==='RT02'),rt03Outlet=outlets.find(o=>o.tank==='RT03');
assert.equal(rt02Outlet.bearing,96);assert.equal(rt03Outlet.bearing,171);
const fittingMeshes=[];
for(const outlet of [rt02Outlet,rt03Outlet]){
 const {tip,spout}=outlet.assembly,mesh=scene.meshes.find(o=>o.id===spout);
 const [cx,,cz]=scene.entities[outlet.tank.toLowerCase()].pos;
 const radius=Math.hypot(tip[0]-cx,tip[2]-cz);
 const plinth=outlet===rt02Outlet?base.radius:model.hopePhotoTankPlinths.rt03.topRadius;
 assert(radius>plinth&&tip[1]>outlet.seat,'the downward outlet clears the original tank seat');
 const rim=[];
 for(let i=0;i<mesh.raw.length;i+=6){
  if(Math.abs(mesh.raw[i+1]-tip[1])<.00002&&mesh.raw[i+4]<-.9)rim.push(Math.hypot(mesh.raw[i]-tip[0],mesh.raw[i+2]-tip[2]));
 }
 assert(rim.length>=72&&Math.abs(Math.min(...rim)-.008)<.00002&&Math.max(...rim)>.012,
  'the visible outlet has a lower rim with an open bore');
 assert(mesh.raw.every(Number.isFinite));
 fittingMeshes.push(mesh);
}
const coupling=scene.meshes.find(o=>o.id===rt02Outlet.assembly.coupling);
const paleStem=scene.meshes.find(o=>o.id==='HOPE-PHOTO-RT02-DRAW-OFF');
const redHandle=scene.meshes.find(o=>o.id===rt03Outlet.assembly.handle);
assert(paleStem.col[0]>coupling.col[0],'RT02 sleeve and metal coupling have separate finishes');
assert(redHandle.col[0]>redHandle.col[1]*1.7,'RT03 handle retains its photographed rust-red tone');
fittingMeshes.push(coupling,paleStem,redHandle);
assert(fittingMeshes.every(o=>app.canRender(o)&&!o.v17Rainwater));
model.hopeRenderQuality('low');assert(fittingMeshes.every(o=>app.canRender(o)),'all visible tap parts render in Fast');
model.hopeRenderQuality('high');

for(const name of ['tank-optics','camera-fit','fit-pilots','camera-reviewed'])load(name);
const shell03=full.find(o=>o.id==='HOPE-PHOTO-RT03-MOULDED-SHELL-AND-ACCESS-LID');
assert.equal(shell03.hopePolymer.centre[2],scene.entities.rt03.pos[2],'surface normals follow the current tank centre');
const shell01=scene.meshes.find(o=>o.id==='HOPE-PHOTO-RT01-MOULDED-SHELL-AND-ACCESS-LID');
assert.equal(shell01.hopePolymer.centre[2],scene.entities.rt01.pos[2],'RT01 normals and finish follow the relocated ribs');
assert.equal(shell01.hopePolymer.c[2],3.677106,'RT01 reflections retain their baked capture origin');
assert.equal(shell03.hopePolymer.c[2],40.5,'parallax retains the original radiance capture origin');
// Check the first view against the owner's imported record. The landmark
// ranges below were measured from the earlier, explicitly reviewed cameras.
const imports=JSON.parse(model.document.getElementById('hopePhotoPublishedCalibrationData').textContent).views;
for(const [key,id] of [
 ['oct26_b_tank','rt01'],['wa27_0028','rt03'],['oct26_office_tank','rt03'],
 ['oct26_storage_tank','rt02'],['oct26_storage_wide','rt02']
]){
 const record=imports.find(r=>r.photoKey===key);
 assert(record,key+' has a published owner camera');
 app.openCompare(key);
 assert.equal(model.v21CameraReviewAPI.getStatus(key).mode,'saved');
 const pose=model.hopeCameraFitBridge.state().pose;
 for(const i of [0,1,2])assert(Math.abs(pose.eye[i]-record.eye[i])<1e-7,key+' owner camera position');
 for(const name of ['yaw','el','fovDeg','rollDeg','dist'])assert(Math.abs(pose[name]-record[name])<1e-7,key+' owner camera '+name);
 const [x,,z]=scene.entities[id].pos,tank=model.hopeTankProfiles.relief.find(t=>t.key===id);
 const centre=model.HopePhotoCameraFit.project([x,(tank.seat+tank.top)/2,z],pose,pose.photoAspect,model.v21PhotoProjection.getState().standard);
 assert(centre&&centre.u>0&&centre.u<1&&centre.v>0&&centre.v<1,key+' tank body is in the imported frame');
 app.closeCompare();
}
function reviewedPose(key){
 app.openCompare(key);
 assert(model.v21CameraReviewAPI.showSuggested(key),key+' documented geometry-review pose is available');
 return model.hopeCameraFitBridge.state().pose;
}
const facing=(raw,i,eye)=>(eye[0]-raw[i])*raw[i+3]+(eye[2]-raw[i+2])*raw[i+5];
function tankPhotoProjection(key,id){
 const shell=full.find(o=>o.id===`HOPE-PHOTO-${id}-MOULDED-SHELL-AND-ACCESS-LID`);
 const top=model.hopeTankProfiles.relief.find(t=>t.key===id.toLowerCase()).top;
 const pose=reviewedPose(key);
 const standard=model.v21PhotoProjection.getState().standard;
 const screenX=point=>model.HopePhotoCameraFit.project(Array.from(point),pose,pose.photoAspect,standard).u;
 const upper=[];
 for(let i=0;i<shell.raw.length;i+=6){
  if(Math.abs(shell.raw[i+1]-top)<.07)upper.push(screenX(shell.raw.slice(i,i+3)));
 }
 const left=Math.min(...upper),right=Math.max(...upper);
 return {eye:pose.eye,relativeX:point=>(screenX(point)-left)/(right-left)};
}
const references=[['oct26_b_tank','RT01',.025,.18],['wa27_0028','RT03',.53,.96],['oct26_office_tank','RT03',.53,.96]];
for(const [key,id,minX,maxX] of references){
 const {eye,relativeX}=tankPhotoProjection(key,id);
 for(const {raw} of lettering.filter(o=>o.id.includes(id))){
  for(let i=0;i<raw.length;i+=36){
   const xs=[0,6,12,24].map(offset=>relativeX(raw.slice(i+offset,i+offset+3)));
   assert(xs.every(x=>x>minX&&x<maxX),key+' paint lies on the photographed side of the tank');
   assert([0,6,12,24].every(offset=>facing(raw,i+offset,eye)>0),key+' paint is on the visible face');
   const topRight=Math.abs(raw[i+7]-raw[i+1])<.00001?1:2;
   assert(xs[topRight]>xs[0],key+' first triangle paints its source raster left to right');
   const a=Array.from(raw.slice(i,i+3)),b=Array.from(raw.slice(i+6,i+9)),c=Array.from(raw.slice(i+12,i+15));
   const u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]);
   assert((u[1]*v[2]-u[2]*v[1])*raw[i+3]+(u[0]*v[1]-u[1]*v[0])*raw[i+5]>0,key+' paint triangles face outwards');
  }
 }
 app.closeCompare();
}
const oppositeEye=reviewedPose('p_0518_0057').eye;
for(const {raw} of lettering.filter(o=>o.id.includes('RT01'))){
 for(let i=0;i<raw.length;i+=6)assert(facing(raw,i,oppositeEye)<0,'May 0057 shows the unpainted side of RT01');
}
app.closeCompare();
const rt02=model.hopeTankProfiles.relief.find(t=>t.key==='rt02');
const [tankX,,tankZ]=scene.entities.rt02.pos;
const storageReferences=[
 ['oct26_storage_tank',[[.12,.25],[.89,1.00]]],
 ['oct26_storage_wide',[[.01,.12],[.67,.80]]]
];
for(const [key,ranges] of storageReferences){
 const {relativeX}=tankPhotoProjection(key,'RT02');
 for(const [i,angle] of rt02.angles.entries()){
  const lug=[tankX+1.02*Math.cos(angle),rt02.top+.006+rt02.height*.47,tankZ+1.02*Math.sin(angle)];
  const x=relativeX(lug),[min,max]=ranges[i];
  assert(x>min&&x<max,key+' RT02 lifting lug '+(i+1)+' matches the photographed shoulder');
 }
 app.closeCompare();
}
for(const [key,outlet,minSlope,maxSlope] of [
 ['oct26_storage_tank',rt02Outlet,.55,1.05],
 ['oct26_storage_wide',rt02Outlet,.17,.50],
 ['wa27_0028',rt03Outlet,.75,1.5],
 ['oct26_office_tank',rt03Outlet,.55,1.1]
]){
 const pose=reviewedPose(key),standard=model.v21PhotoProjection.getState().standard;
 const project=point=>model.HopePhotoCameraFit.project(point,pose,pose.photoAspect,standard);
 const centre=scene.entities[outlet.tank.toLowerCase()].pos,angle=outlet.bearing*Math.PI/180;
 const socket=project([centre[0]+outlet.shellRadius*Math.cos(angle),outlet.seat+.074,centre[2]+outlet.shellRadius*Math.sin(angle)]);
 const tip=project(Array.from(outlet.assembly.tip)),dx=socket.u-tip.u,dy=tip.v-socket.v;
 const slope=dy/(dx*pose.photoAspect);
 assert(dx>0&&slope>minSlope&&slope<maxSlope,key+' fitting projects out and down from its photographed tank face');
 app.closeCompare();
}
console.log(JSON.stringify({fastTriangles:count(basic),fullTriangles:count(full),qualityRoundTrip:true,shellSeatsAndCameraPreserved:true}));
