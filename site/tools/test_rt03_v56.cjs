// Exercise the combined rainwater and RT03 model after deferred photo repair.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('window.__audit={meshes','window.__audit={walkBlocked,entities,shownLabels,pickFootprints,lines,meshes');

const assertions=String.raw`
const a=context.__audit,assert=require('node:assert/strict');
const near=(a,b,tolerance=1e-5)=>Math.abs(a-b)<=tolerance;
const plain=x=>JSON.parse(JSON.stringify(x));
const info=context.hopeV50RT03Collector, p=info.points;
const [cx,,cz]=a.entities.rt03.pos;
assert(near(cx,55.733709)&&near(cz,39.9));
assert(near(info.deltaZ,-.60)&&near(info.position[1],cz));

const roof=a.meshes.find(m=>m.id==='EX-A-PULT-MAIN'&&!m.hidden).raw;
const roofX=roof.filter((_,i)=>i%6===0),roofZ=roof.filter((_,i)=>i%6===2);
assert(near(p[0][0],Math.max(...roofX),.1)&&near(p[0][2],Math.max(...roofZ),.05),'starts at the original low roof corner');
for(let i=1;i<p.length;i++)assert(p[i][1]<=p[i-1][1]+1e-6,'route has no uphill segment');
const inlet=p.at(-1),inletRadius=Math.hypot(inlet[0]-cx,inlet[2]-cz);
assert(inlet[2]<cz-.6&&inletRadius>.6&&inletRadius<.9,'pipe enters on the wall-side shoulder, clear of the central lid');
assert(near(inlet[1],info.tankTop,.03),'pipe extends into the tank top');
const coupling=a.meshes.find(o=>o.id==='V52-RT03-INLET-COUPLING');
const gap=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const gutter=a.meshes.find(o=>o.id==='EX-A-RAIN-GUTTERS'&&!o.hidden).raw;
const lastZ=Math.max(...gutter.filter((_,i)=>i%6===2));
for(const k of [0,1]){
 const endValues=gutter.filter((_,i)=>i%6===k&&near(gutter[i-k+2],lastZ));
 assert(near(p[0][k],(Math.min(...endValues)+Math.max(...endValues))/2),'eave outlet is centred on actual gutter end');
}
assert(near(lastZ-p[0][2],.012)&&near(p[0][0],p[1][0])&&near(p[0][2],p[1][2])&&p[0][1]>p[1][1]+.08,'vertical eave outlet precedes the bend');
assert(near(inlet[0],p.at(-2)[0])&&near(inlet[2],p.at(-2)[2])&&inlet[1]<p.at(-2)[1]-.08,'tank elbow turns down into the shoulder');
assert.equal(info.sockets.length,2);
const sides=20,barrel=sides*36,rings=sides*36*2,stride=barrel+rings;
assert.equal(coupling.raw.length,stride*3,'one inlet coupling and two span sockets share the fittings batch');
function ringCentre(offset,end){
 const c=[0,0,0];
 for(let j=0;j<sides;j++)for(let k=0;k<3;k++)c[k]+=coupling.raw[offset+j*36+(end?30:0)+k]/sides;
 return c;
}
for(const end of [false,true]){
 const c=ringCentre(0,end);assert(near(c[0],inlet[0])&&near(c[2],inlet[2])&&c[1]>inlet[1]&&c[1]<=p.at(-2)[1],'inlet sleeve fits the final vertical section');
}
for(const [index,[start,end]] of info.sockets.entries()){
 const vertex=p.findIndex(v=>gap(v,start)<1e-7);
 assert(vertex>1&&gap(p[vertex+1],end)<1e-7,'span socket sits on one segment of the rendered pipe');
 assert(gap(ringCentre((index+1)*stride,false),start)<1e-5&&gap(ringCentre((index+1)*stride,true),end)<1e-5,'built sleeve ends coincide with that segment');
}
assert(a.shownLabels.some(v=>v[0]==='rt03'&&v[1]==='RT-03'));
assert(a.entities.rt03.pos[1]>info.tankTop,'label anchor remains above the lid');
assert(a.entities.rt03.desc.includes('verification'),'placement remains a photo estimate');
assert.deepEqual(plain(context.hopeR28Existing.bounds().rt03),[cx-1.1,cz-1.1,cx+1.1,cz+1.1]);
assert.deepEqual(plain(a.pickFootprints.find(([id])=>id==='rt03')[1]),[cx-1.1,cx+1.1,cz-1.1,cz+1.1]);

const rain=context.HopeRainModel.getData();
assert.deepEqual(plain(rain.tanks.RT03.position),[cx,cz]);
assert.equal(rain.tanks.RT03.capacity,3000);
assert.equal(rain.tanks.RT03.diameter,2.2);
for(const v of Object.values(rain.variants)){
 const pipe=v.routes.find(r=>r.id==='existing-A-main-RT03');
 const overflow=v.routes.find(r=>r.id==='overflow-RT03');
 assert(near(pipe.points.at(-1)[0],cx)&&near(pipe.points.at(-1)[2],cz));
 assert(overflow.points.every(pt=>near(pt[2],cz)));
}

const originalSoffit=a.meshes.find(o=>o.id==='EX-A-ROOF-SOFFIT');
const originalSoffitRaw=originalSoffit.raw.slice();
const originalRoofRaw=roof.slice();
for(const file of ['teacher-repair','roof-details','classroom-eaves','passage-ground','garden-path','tank-plinths','tank-profiles','moulded-tanks','garden-approach','rt03-planting']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-'+file+'.js'),'utf8'),context);
}
const parts=context.hopePhotoTankPlinths;
assert.deepEqual(plain(parts.rt03.centre),[cx,cz],'deferred plinth and fittings follow the tank');
const apron=a.meshes.find(o=>o.id==='site-P_SLAB-HOPE-PHOTO-RETAINED'&&!o.hidden);
const apronEdge=Math.max(...apron.raw.filter((z,i)=>i%6===2&&z>=37.5&&z<=39&&Math.abs(apron.raw[i-2]-cx)<2));
assert(near(cz-parts.rt03.baseRadius-apronEdge,.34,.02),'the plinth leaves a soil strip to the original apron');
const bareSoil=a.meshes.find(o=>o.id==='HOPE-PHOTO-RT03-BARE-SOIL');
assert(bareSoil&&near(bareSoil.raw[0],cx)&&near(bareSoil.raw[2],cz),'the bare patch follows the plinth');
const soilZ=bareSoil.raw.filter((_,i)=>i%6===2);
assert(Math.max(...soilZ)-cz<1.30,'garden-side grass reaches the plinth');
assert(cz-Math.min(...soilZ)>1.43&&Math.min(...soilZ)>apronEdge,'the tank base patch stops before the concrete apron');
const margin=context.hopePhotoGardenApproach.apronSoil;
assert(margin&&margin.apron===apron.id,'the narrow margin uses the active apron edge');
const strip=a.meshes.find(o=>o.id===margin.mesh),grass=a.meshes.find(o=>o.id===margin.lawn);
assert(near(margin.edge[2],apronEdge),'soil starts at the concrete edge');
assert(Math.min(...margin.widths)>=.10&&Math.max(...margin.widths)<=.25);
function surfaceAt(mesh,x,z){
 let y=-Infinity;
 for(let i=0;i<mesh.raw.length;i+=18){
  const [a,b,c]=[0,6,12].map(j=>mesh.raw.slice(i+j,i+j+3));
  const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
  if(Math.abs(d)<1e-9)continue;
  const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d;
  const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;
  if(u>=0&&v>=0&&u+v<=1)y=Math.max(y,u*a[1]+v*b[1]+(1-u-v)*c[1]);
 }
 return y;
}
const toeGrass=context.hopePhotoGardenApproach.toeGrass;
assert.equal(toeGrass.soil,bareSoil.id);
assert.deepEqual(plain(toeGrass.roots.map(clump=>clump.length)),[6,8,7,8]);
for(const clump of toeGrass.roots)for(const [x,y,z] of clump){
 assert(near(y,surfaceAt(bareSoil,x,z)),'each clump is rooted in the existing patch of bare soil');
 assert(surfaceAt(apron,x,z)===-Infinity&&surfaceAt(strip,x,z)===-Infinity,'the planting stays beyond the apron and its narrow soil margin');
}
const outletBottom=Math.min(...a.meshes.filter(o=>o.id.startsWith('HOPE-PHOTO-RT03-LOW-FITTING'))
 .flatMap(o=>Array.from(o.raw).filter((_,i)=>i%6===1)));
const toeMeshes=toeGrass.meshes.map(id=>a.meshes.find(o=>o.id===id));
assert.equal(toeMeshes.reduce((count,mesh)=>count+mesh.raw.length/18,0),116);
const showTrees=a.state.trees;
for(const mesh of toeMeshes){
 a.state.trees=true;
 assert(a.canRender(mesh),'the toe grass appears with vegetation enabled');
 a.state.trees=false;
 assert(!a.canRender(mesh),'the toe grass follows the vegetation control');
 for(let i=0;i<mesh.raw.length;i+=6){
  const [x,y,z]=mesh.raw.slice(i,i+3),radius=Math.hypot(x-cx,z-cz);
  assert(radius>parts.rt03.baseRadius&&radius<1.39,'every blade clears the render face and stays near the toe');
  assert(y>=.0077&&y<.16&&y<outletBottom-.16,'leaves stay low and clear of the draw-off fitting');
  assert(z>apronEdge+.8,'the grass cannot spill onto the approach');
 }
}
a.state.trees=showTrees;
const entrancePlanting=context.hopePhotoRT03Planting.gateUndergrowth;
assert.equal(entrancePlanting.source,'wa27_0031');
const entranceLeaves=a.meshes.find(o=>o.id===entrancePlanting.mesh);
const entryPath=a.meshes.find(o=>o.id==='HOPE-PHOTO-GARDEN-PATH-NEAR-CURVE');
const campusSurface=a.meshes.find(o=>o.id==='site-P_CAMPUS');
assert(entranceLeaves.raw.length/18>450&&entranceLeaves.raw.length/18<=700);
for(let i=0;i<entranceLeaves.raw.length;i+=6){
 const [x,y,z]=entranceLeaves.raw.slice(i,i+3);
 const ground=surfaceAt(campusSurface,x,z);
 assert(Number.isFinite(ground)&&y>=ground&&y<=ground+1.8,'low growth stays over the garden entrance soil');
 assert.equal(surfaceAt(entryPath,x,z),-Infinity,'no foliage overhangs the walking ribbon');
}
a.state.trees=true;assert(a.canRender(entranceLeaves));
a.state.trees=false;assert(!a.canRender(entranceLeaves));
a.state.trees=showTrees;
const gardenEnd=context.hopeClassroomEaves.gardenEnd;
assert(gardenEnd,'the camera-facing roof underside has a separate finish');
const panel=a.meshes.find(o=>o.id===gardenEnd.panel),lip=a.meshes.find(o=>o.id===gardenEnd.lip);
assert.equal(panel.hopeClassroomSheet,6,'the dark soffit keeps the existing A corrugation');
assert(panel.col.every((c,i)=>c<originalSoffit.col[i])&&lip.col.every((c,i)=>c<panel.col[i]),'shaded sheet and folded verge have distinct dark finishes');
assert(near(gardenEnd.edgeZ-gardenEnd.wallZ,.45)&&near(gardenEnd.fold,.038));
for(const x of [52.2,54.9,57,59.2]){
 for(const [mesh,z] of [[originalSoffit,gardenEnd.wallZ-.12],[panel,gardenEnd.wallZ+.18],[lip,gardenEnd.edgeZ-.015]]){
  assert(near(surfaceAt(mesh,x,z),surfaceAt({raw:originalSoffitRaw},x,z)),'both finishes remain on the unchanged soffit plane');
 }
 assert.equal(surfaceAt(originalSoffit,x,gardenEnd.wallZ+.18),-Infinity,'soffit finishes meet without overlapping');
 assert.equal(surfaceAt(panel,x,gardenEnd.edgeZ-.015),-Infinity,'verge finish is a single layer');
}
assert.deepEqual(roof,originalRoofRaw,'roof envelope controls and collector attachment are unchanged');
const sheets=context.hopeClassroomEaves.officeSheets;
const ribs=a.meshes.find(o=>o.id===sheets.id);
assert(ribs&&ribs.roof&&ribs.v14Building==='A');
const [highX,lowX]=[Math.min(...roofX),Math.max(...roofX)];
const sliceY=x=>4.46-(x-highX)/(lowX-highX)*.88;
const crestZ=[];
for(let i=0;i<ribs.raw.length;i+=6){
 const [x,y,z]=ribs.raw.slice(i,i+3),relief=y-sliceY(x);
 assert(near(x,highX)||near(x,lowX),'fold ends stay on the two existing eaves');
 assert(z>=sheets.start&&z<=sheets.end,'profile is confined to the photographed office bay');
 assert(near(relief,0)||near(relief,.020),'each folded sheet meets the original sloping plane');
 if(near(x,highX)&&near(relief,.020))crestZ.push(z);
}
const ridgeSides=Array.from(new Set(crestZ)).sort((a,b)=>a-b);
assert(ridgeSides.length>=40&&ridgeSides.length<=44);
for(let i=2;i<ridgeSides.length;i++)assert(near(ridgeSides[i]-ridgeSides[i-2],sheets.pitch));
const roofState={roof:a.state.roof,roofA:a.state.roofA,existing:a.state.existing};
Object.assign(a.state,{roof:true,roofA:true,existing:true});
assert(a.canRender(panel)&&a.canRender(lip)&&a.canRender(ribs));
a.state.roofA=false;
assert(!a.canRender(panel)&&!a.canRender(lip)&&!a.canRender(ribs),'the office edge and its finishes follow the Block A roof control');
Object.assign(a.state,roofState);
for(const x of [51,52,53,54]){
 assert(near(surfaceAt(apron,x,apronEdge-.1),-.002),'concrete stays at its existing level');
 assert.equal(surfaceAt(grass,x,apronEdge-.1),-Infinity,'the grass overlay no longer hides the concrete lip');
 assert.equal(surfaceAt(strip,x,apronEdge-.1),-Infinity,'bare soil does not cover the concrete');
 assert.equal(surfaceAt(bareSoil,x,apronEdge+.09),-Infinity,'the ribbon continues beyond the separate tank base patch');
 assert(surfaceAt(strip,x,apronEdge+.09)>surfaceAt(grass,x,apronEdge+.09),'the bare margin stays visible');
 assert(near(surfaceAt(grass,x,apronEdge+.32),.006),'the lawn starts again just beyond the narrow margin');
}
const originalGround=Array.from([apron,strip,grass,bareSoil,entryPath],o=>o.raw);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-ground-finishes.js'),'utf8'),context);
const ground=context.HopeGroundFinishes;
const gl={createTexture:()=>({}),bindTexture(){},texParameteri(){},generateMipmap(){},
 texImage2D(...args){this.rgb=args.at(-1);this.size=args[3];}};
const fringe=grass.hopeGroundFinish, bank=strip.hopeGroundFinish;
assert.equal(bank,bareSoil.hopeGroundFinish,'both exposed surfaces share the local earth grain');
assert.equal(bank.sample.source,'wa27_0028');
assert.equal(fringe.pixels,null,'the composite waits for a textured draw');
assert.equal(bank.pixels,undefined,'the earth grain also waits for a textured draw');
const grassTexture=ground.texture(gl,fringe);
assert.equal(gl.size,512);
assert.equal(ground.texture(gl,fringe),grassTexture,'both close views reuse the composite');
const inverseVP=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],face=[];
face[7]=grass;face[9]=1;
const soft=ground.cpuSurface(face,{inverseVP,materialTextures:true},960,720);
assert.equal(gl.rgb.length,512*512*3);
assert.equal(soft.groundMips.length,10,'filtered detail remains available at distance in Canvas');
assert.equal(ground.cpuSurface(face,{inverseVP,materialTextures:false},960,720),null);
const sample=(x,z)=>{
 const index=3*((Math.floor(z/fringe.repeat*soft.th)&(soft.th-1))*soft.tw+
  (Math.floor(x/fringe.repeat*soft.tw)&(soft.tw-1)));
 const rgb=Array.from(gl.rgb.slice(index,index+3));
 assert(rgb.every((v,i)=>near(v,soft.data[index+i]*255*fringe.mean[i],1e-4)),
  'both renderers sample the same local mix');
 return rgb[1]-rgb[0];
};
assert(sample(53,apronEdge+.14)<0&&sample(53,apronEdge+.54)>0,'exposed margin blends into green beyond the concrete');
const [trackEdge,trackZ]=context.hopePhotoGardenPath.rightMargin[4];
assert(sample(trackEdge,trackZ)<0&&sample(trackEdge+.65,trackZ)>0,'the path shoulder runs from dark earth into grass');
assert(sample(cx,cz+1.29)<0&&sample(cx,cz+1.65)>0,'the irregular lawn edge carries around the plinth');
ground.texture(gl,bank);
assert.equal(gl.size,256);
assert.equal(gl.rgb.length,256*256*3);
assert([apron,strip,grass,bareSoil,entryPath].every((o,i)=>o.raw===originalGround[i]),
 'photo finishing leaves concrete, soil, lawn and walkable path geometry in place');

// Ground-level WA0028 provides an independent check on the changing outer
// lawn boundary. The edge is diffuse where grass blades extend into the soil.
for(const file of ['camera-fit','fit-pilots','final-camera','camera-reviewed']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-'+file+'.js'),'utf8'),context);
}
const shell=a.meshes.find(o=>o.id==='HOPE-PHOTO-RT03-MOULDED-SHELL-AND-ACCESS-LID');
function shellSpan(pose,width,height,row){
 const span=[Infinity,-Infinity];
 for(let i=0;i<shell.raw.length;i+=18){
  const q=[0,6,12].map(j=>context.HopePhotoCameraFit.project(Array.from(shell.raw.subarray(i+j,i+j+3)),pose,width/height,false));
  if(q.some(v=>!v))continue;
  for(let j=0;j<3;j++){
   const v=q[j],w=q[(j+1)%3],y=v.v*height,end=w.v*height;
   if((row<y)===(row<end))continue;
   const x=width*(v.u+(w.u-v.u)*(row-y)/(end-y));
   span[0]=Math.min(span[0],x);span[1]=Math.max(span[1],x);
  }
 }
 return span;
}
// Each pair marks the two sides of the tank at the given scanline of a
// uniformly scaled original. Both October images show the whole cylinder.
for(const [key,row,left,right] of [['oct26_office_tank',538,156,288],['wa27_0028',531,417,565]]){
 a.openCompare(key);context.v21CameraReviewAPI.showSuggested(key);
 const pose=context.hopeCameraFitBridge.state().pose;
 const [lo,hi]=shellSpan(pose,660,880,row);
 assert(Math.abs((lo+hi-left-right)/2)<6.6,'projected tank centre lies within 1% of the image width in '+key);
 assert(Math.max(Math.abs(lo-left),Math.abs(hi-right))<17.2,'RT03 silhouette edges remain within 2.6% in '+key);
}
a.openCompare('oct26_office_tank');
context.v21CameraReviewAPI.showSuggested('oct26_office_tank');
const officePose=context.hopeCameraFitBridge.state().pose;
const highCorner=context.HopePhotoCameraFit.project([highX,4.46,gardenEnd.edgeZ],officePose,.75,false);
assert(Math.hypot(highCorner.u*1200-550,highCorner.v*1600-124)<55,'high office corner stays near its original photo mark');
const atCrest=z=>context.HopePhotoCameraFit.project([highX,4.46+sheets.rise,z],officePose,.75,false);
const visibleCrests=ridgeSides.filter((_,i)=>i%2===0).map(atCrest).filter(q=>q.u>.46&&q.u<1);
const intervals=visibleCrests.slice(1).map((q,i)=>Math.abs(q.u-visibleCrests[i].u)*1200).sort((a,b)=>a-b);
assert(intervals.length>=8&&Math.abs(intervals[Math.floor(intervals.length/2)]-60)<6,'projected spacing of the raised office sheet crests matches the original');
a.closeCompare();
a.openCompare('wa27_0028');
context.v21CameraReviewAPI.showSuggested('wa27_0028');
assert.equal(context.v21CameraReviewAPI.getStatus('wa27_0028').mode,'suggested');
const pose=context.hopeCameraFitBridge.state().pose;
const [first,last,edgeZ]=margin.edge;
const lawnEdge=margin.widths.map((width,i)=>{
 const x=first+(last-first)*i/(margin.widths.length-1),z=edgeZ+width;
 assert(strip.raw.some((value,j)=>j%6===0&&near(value,x)&&near(strip.raw[j+1],margin.level)&&near(strip.raw[j+2],z)),
  'sampled boundary follows the rendered mesh');
 const q=context.HopePhotoCameraFit.project([x,margin.level,z],pose,.75,false);
 return [q.u*1200,q.v*1600];
});
const photoLawnEdge=[[1068,1220],[1073,1260],[1055,1300],[1054,1340],[1033,1380],[1014,1420],[1017,1460],[1006,1500],[1002,1540],[996,1580]];
const errors=photoLawnEdge.map(([x,y])=>{
 const segment=lawnEdge.findIndex((p,i)=>i+1<lawnEdge.length&&p[1]>=y&&y>=lawnEdge[i+1][1]);
 assert(segment>=0,'lawn-edge sample lies within the projected soil strip');
 const [[x0,y0],[x1,y1]]=lawnEdge.slice(segment,segment+2);
 return x0+(x1-x0)*(y-y0)/(y1-y0)-x;
});
assert(Math.hypot(...errors)/Math.sqrt(errors.length)<6,'the worn soil reaches the photographed foreground lawn edge');
a.closeCompare();
for(const o of [a.meshes.find(o=>o.id==='tanks-body'),a.lines.find(o=>o.id==='tanks-circumference')]){
 const stride=o.kind==='line'?3:6,points=[];
 for(let i=0;i<o.raw.length;i+=stride)if(Math.hypot(o.raw[i]-cx,o.raw[i+2]-cz)<2)points.push(o.raw[i+2]);
 assert(points.length&&near((Math.min(...points)+Math.max(...points))/2,cz,.025),'shared tank detail follows the new centre');
}
a.state.tanks=true;a.state.photo=true;
assert(a.walkBlocked(cx,cz+1.10),'detailed tank has a walking collision hull at its new position');
assert(!a.walkBlocked(cx,41.73),'walker can cross the old far shell edge');
a.state.tanks=false;
assert(!a.walkBlocked(cx,cz+1.1),'hidden tank layer removes the tank collision hull');

context.dispatchEvent({type:'DOMContentLoaded'});
const route=context.hopeRainPhysicalRoutes.routes.find(r=>r.id==='V50-RT03-ROOF-TO-TANK-COLLECTOR');
assert.equal(route.points.length,p.length);
assert(route.points.every((point,i)=>gap(point,p[i])<1e-5),'rain tracks both elbows and the bowed pipe across its full length');
console.log('PASS RT03 follows the October photo, retains the apron clearance and dimensions, and stays aligned with rain, selection and walking.');
`;
new Function('require','__dirname','process',harness+assertions)(require,__dirname,process);
