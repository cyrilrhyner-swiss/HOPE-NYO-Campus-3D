// Check the actual kitchen scene: the rear vent is physical through-masonry,
// and every other photographed opening and the original wall stay intact.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,scene=context.hopePhotoCorrectionScene;
assert(scene?.boxRaw&&scene?.pushRuntimeMesh,'real late correction API is available');
const source=a.meshes.find(o=>o.id==='R28-KITCHEN-WALL-NORTH'),sourceRaw=Array.from(source.raw);
const views=JSON.stringify(a.v15Store.exportObject().views);
const controls=a.meshes.filter(o=>!o.hidden&&/KITCHEN-(?:SIDE-WALL|SIDE-DOOR|SIDE-WINDOW|EAST-WALL|EAST-PLINTH|DOOR-[LR]|LEFT-DOOR|VERANDA-FLOOR|BAND)/.test(o.id)).map(o=>({o,raw:Array.from(o.raw||[]),hidden:o.hidden,col:Array.from(o.col||[])}));
assert(controls.length>=20,'controls cover side door, east window, front entrance and bands');
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-building-details.js'),'utf8'),context);
const report=context.hopePhotoKitchenRearVent,wall=a.meshes.find(o=>o.hopePhotoRearVent);
assert(report&&wall,'photo-backed rear vent was created');
assert(source.hidden,'old solid rear wall cannot back the new through-openings');
assert.deepEqual(Array.from(source.raw),sourceRaw,'original source wall retained exactly');
assert.equal(report.source,'wa27_0024');assert.equal(report.rows,6);
assert.equal(report.upperRows,4);
const band=a.meshes.find(o=>o.id==='HOPE-PHOTO-KITCHEN-REAR-MINT-BAND');assert(band,'photographed mint band continues above rear vents');
for(let i=0;i<band.raw.length;i+=6){assert(band.raw[i+1]>=2.15-1e-5&&band.raw[i+1]<=2.32+1e-5,'rear band aligns with existing side band');assert(band.raw[i+1]>report.bank[3]&&band.raw[i+1]<report.upperBank[1],'band leaves both banks clear');}
assert.equal(band.v8Material,2);
assert.equal(wall.v8Material,source.v8Material,'existing exposed masonry finish preserved');
assert.deepEqual(Array.from(wall.col),Array.from(source.col),'existing brick colour preserved');
const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<wall.raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],wall.raw[i+j]);b[j+3]=Math.max(b[j+3],wall.raw[i+j]);}
assert.deepEqual(b,Array.from(report.bounds),'replacement keeps exact existing wall envelope');
function hasWallAt(x,y){const r=wall.raw;for(let k=0;k+17<r.length;k+=18){
 const [a,b,c]=[0,6,12].map(j=>[r[k+j],r[k+j+1]]),den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-10)continue;
 const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den;
 if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)return true;
 }return false;}
assert(report.holes.filter(h=>h.y1<=report.bank[3]+1e-6).length>120,'lower perforated bank remains complete');
assert(report.holes.filter(h=>h.y0>report.upperBank[1]).length>80,'upper perforated bank is open');
for(const h of report.holes){assert(!hasWallAt((h.x0+h.x1)/2,(h.y0+h.y1)/2),'gap remains physically open through whole wall depth');}
const [bx0,by0,bx1,by1]=report.bank;let masonry=0;
for(const y of [.065,.6,by0-.03,by1+.03,2.29,(report.upperBank[3]+b[4])/2])for(const fraction of [.03,.21,.5,.79,.97]){const x=b[0]+(b[3]-b[0])*fraction;assert(hasWallAt(x,y),'surrounding rear masonry and plinth-height wall retained');masonry++;}
for(const y of [1.4,1.7,2.0,2.5,2.7])for(const x of [b[0]+.2,b[3]-.2]){assert(hasWallAt(x,y),'brick piers at either end remain continuous');masonry++;}
const first=report.holes.filter(h=>Math.abs(h.y0-(by0+.012))<1e-5),second=report.holes.filter(h=>Math.abs(h.y0-(by0+.12+.012))<1e-5);
assert(first.length&&second.length&&Math.abs(first[0].x0-second[0].x0)>.05,'successive vent courses are staggered');
for(const c of controls){assert.deepEqual(Array.from(c.o.raw||[]),c.raw,'other photographed opening untouched: '+c.o.id);assert.equal(c.o.hidden,c.hidden);assert.deepEqual(Array.from(c.o.col||[]),c.col);}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),views,'all saved photo views stay untouched');
const meshCount=a.meshes.length;context.HopePhotoBuildingDetails.init(scene);assert.equal(a.meshes.length,meshCount,'repeated initialization does not duplicate masonry');
const verandaBase=a.meshes.find(o=>o.id==='R28-KITCHEN-VERANDA-FLOOR'&&!o.hidden);
const fenceWalk=a.meshes.find(o=>o.id==='V58-KITCHEN-FENCE-SIDE-CONCRETE'&&!o.hidden);
const xzGeometry=mesh=>Array.from(mesh.raw).filter((_,i)=>i%6===0||i%6===2);
const westFootprint=xzGeometry(fenceWalk);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-kitchen-apron.js'),'utf8'),context);
const apron=context.hopePhotoKitchenApron;
assert(apron?.rearWalk,'rear walk joins the side apron');
const active=id=>a.meshes.find(o=>o.id===id&&!o.hidden);
const extent=(o,axis)=>{let low=Infinity,high=-Infinity;for(let i=axis;i<o.raw.length;i+=6){low=Math.min(low,o.raw[i]);high=Math.max(high,o.raw[i]);}return [low,high];};
const rearWalk=active(apron.rearWalk.id),side=active(apron.id),west=active('V58-KITCHEN-FENCE-SIDE-CONCRETE');
assert.equal(extent(side,2)[1],extent(rearWalk,2)[0],'side and rear walks meet without a gap');
assert.equal(extent(side,1)[1],extent(rearWalk,1)[1],'side and rear walks share slab level');
assert.equal(extent(west,2)[1],extent(rearWalk,2)[0],'other corner meets the existing fence-side walk');
assert(Math.abs(extent(rearWalk,2)[1]-report.bounds[5]-.60)<1e-5,'clear rear walk depth measured beyond the wall face');
const exterior=[side,west,rearWalk];
assert(exterior.every(o=>o.hopeSurfaceSwatch==='kitchenApron'&&a.canRender(o)));
const soil=active(apron.soilToe.mesh),datum=active(apron.soilToe.datum);
assert(a.canRender(soil)&&soil.cat==='terrain');
assert.deepEqual(Array.from(apron.soilToe.sources),['wa27_0020','wa27_0023','wa27_0027']);
const grade=extent(datum,1)[1];
assert.equal(apron.soilToe.grade,grade);
assert(exterior.every(o=>extent(o,1)[0]<grade),'all apron faces extend through surrounding earth');
assert.equal(extent(side,1)[1],extent(verandaBase,1)[1],'exterior threshold height retained');
assert.deepEqual(xzGeometry(west),westFootprint,'fence-side slab width and ends retained');
const sx=extent(side,0),sz=extent(side,2);
for(let i=0;i<soil.raw.length;i+=6){
 const [x,y,z]=soil.raw.slice(i,i+3);
 assert(Math.abs(y-grade-.004)<1e-6,'packed soil lies just above the retained ground mesh');
 assert(z<=sz[0]+1e-6||x>=sx[1]-1e-6||x<sx[0],'the soil stays beyond the concrete');
}
assert(exterior.every(o=>o.col[0]-o.col[2]>.16),'Fast keeps the warm exterior concrete appearance');
for(const file of ['hope-room-surface-swatches.js','hope-photo-room-materials.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
}
const materials=context.HopeRoomSurfaces,uploads=[];
assert.equal(materials.crops.kitchenApron.source,'wa27_0023');
assert(exterior.every(o=>o.hopeRoomFinish===44),'Full textures all sides of the exterior slab');
const gl={createTexture:()=>({}),bindTexture(){},texParameteri(){},generateMipmap(){},texImage2D(...args){uploads.push(args);}};
const texture=materials.texture(gl,side);
assert(exterior.every(o=>materials.texture(gl,o)===texture),'the apron and walks use one shared texture');
assert.deepEqual(uploads[0].slice(3,5),[64,64]);
const bytes=uploads[0][8];
assert(new Set(bytes).size>30,'the original concrete wear survives rectification');
for(let i=0;i<64;i++){
 assert.equal(bytes[i*64],bytes[i*64+63],'the left and right tile edges match');
 assert.equal(bytes[i],bytes[63*64+i],'the near and far tile edges match');
}
console.log(JSON.stringify({pass:true,photo:'October29 / wa27_0024',throughOpenings:report.holes.length,masonryProbes:masonry,otherOpeningControls:controls.length,wallEnvelopePreserved:true,savedViewsUnchanged:true,estimatedBank_m:Array.from(report.bank)}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
