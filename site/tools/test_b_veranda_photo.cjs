// Exercise the actual Block B mesh, saved camera store and roof-layer controls.
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict')")[0];
const checks=String.raw`
const assert=require('node:assert/strict'),api=context.hopePhotoCorrectionScene,scene=context.__audit;
const source=new Map(api.meshes.map(o=>[o.id,{o,raw:o.raw,hidden:o.hidden}]));
const views=JSON.stringify(scene.view()),state=JSON.stringify(context.hopeDoorControls.getState());
const calibrations=JSON.stringify(context.hopePhotoReview?.getState());
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-b-veranda.js'),'utf8'),context);
const report=context.hopePhotoBVeranda;assert(report);
function bounds(o){
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],r=o.raw;
 for(let i=0;i<r.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],r[i+j]);b[j+3]=Math.max(b[j+3],r[i+j]);}return b;
}
const near=(a,b,e=1e-5)=>Math.abs(a-b)<e,find=id=>api.meshes.find(o=>o.id===id);
assert.equal(report.frames.length,6);assert.equal(report.runs.length,3);
const roof=bounds(source.get('EX-Bveranda_roof').o),floor=bounds(source.get('EX-Bveranda_floor').o);
const canopySheet=find('EX-B-PHOTO-VERANDA-SHEET-UNDERSIDE');
assert(scene.canRender(canopySheet)&&!canopySheet.photoOnly);
assert.equal(canopySheet.raw.length,36,'profile shading keeps the two original canopy triangles');
scene.state.roof=false;
assert(!scene.canRender(canopySheet));
scene.state.roof=true;
const roofScope={};roofScope.window=roofScope;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-roof-details.js'),'utf8'),roofScope);
const sheets=roofScope.HopeClassroomRoofSheets,kind=canopySheet.hopeClassroomSheet;
assert.equal(kind,7);
const faceForRenderer=[];faceForRenderer[7]=canopySheet;faceForRenderer[9]=canopySheet.raw[4];
const camera={inverseVP:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],materialTextures:true};
const fast=sheets.cpuSurface(faceForRenderer,{...camera,fast:true},800,600);
const detailed=sheets.cpuSurface(faceForRenderer,camera,800,600);
assert(fast.ridges&&fast.th===1&&fast.data===detailed.data);
assert.equal(fast.periodU,sheets.pitch(kind));
assert(Math.max(...fast.data)-Math.min(...fast.data)>.2,'the folds have visible tonal relief');
assert.equal(sheets.cpuSurface(faceForRenderer,{...camera,materialTextures:false},800,600),null);
let upload;
const gl={createTexture:()=>({}),bindTexture(){},texParameteri(){},generateMipmap(){},texImage2D(...args){upload=args;}};
const texture=sheets.texture(gl,kind);
assert.equal(sheets.texture(gl,kind),texture,'the same context reuses the roof texture');
assert.equal(upload[3],fast.tw);assert.equal(upload[4],fast.th);
assert(Array.from(fast.data).every((sample,i)=>sample===upload[8][i*4]/128),'WebGL and software render the same rib profile');
const fascia=report.fascia;
assert(fascia.dimensionsEstimated&&fascia.sources.includes('p_0520_0084'));
const rim=find(fascia.hem),face=find(fascia.face),rimBox=bounds(rim);
const priorTrim=bounds(source.get(fascia.old).o);
assert.deepEqual(bounds(face),priorTrim,'the blue fascia follows the original roof silhouette');
assert(scene.canRender(face)&&scene.canRender(rim));
assert(near(rimBox[0],priorTrim[0])&&near(rimBox[2],priorTrim[2])&&near(rimBox[5],priorTrim[5]));
assert(rimBox[1]>=priorTrim[1]-1e-5&&rimBox[4]<priorTrim[4],'the folded return is recessed above the blue lip');
assert(near(fascia.fold[1][0]-fascia.foot[1][0],fascia.returnWidth)&&near(fascia.fold[1][2]-fascia.foot[1][2],fascia.returnWidth),'the first corner meets with an interior miter');
assert(near(fascia.fold[2][0]-fascia.foot[2][0],fascia.returnWidth)&&near(fascia.foot[2][2]-fascia.fold[2][2],fascia.returnWidth),'the garden corner meets with an interior miter');
for(let i=0;i<face.raw.length;i+=18){
 const [x,,,nx,,nz]=face.raw.slice(i,i+6),z=face.raw[i+2];
 assert((nx===-1&&near(x,priorTrim[0]))||
        (nz===-1&&near(z,priorTrim[2]))||
        (nz===1&&near(z,priorTrim[5])),'three visible exterior faces point away from the canopy');
}
scene.state.roof=false;
assert(!scene.canRender(face)&&!scene.canRender(rim),'roof visibility removes the fascia and hem together');
scene.state.roof=true;
const mainVerge=report.mainVerge,mainEdge=source.get(mainVerge.source).o;
const verge=find(mainVerge.mesh),edgeBounds=bounds(mainEdge);
const soffit=bounds(source.get('EX-B-ROOF-SOFFIT').o);
assert(mainVerge.dimensionsEstimated&&mainVerge.ends.length===2);
assert(scene.canRender(verge)&&verge.raw.length===8*18);
for(const {z,towards,bottom,fold,hem} of mainVerge.ends){
 assert(near(z,towards===1?edgeBounds[2]:edgeBounds[5]));
 for(const [i,foot] of bottom.entries()){
  const x=edgeBounds[i?3:0];
  assert(near(foot[0],x)&&near(foot[2],z));
  assert(Array.from(mainEdge.raw).some((value,j)=>j%6===0&&near(value,x)&&near(mainEdge.raw[j+1],foot[1])&&near(mainEdge.raw[j+2],z)));
  assert(near(fold[i][2]-z,towards*mainVerge.returnWidth));
  assert(near(hem[i][1]-foot[1],mainVerge.hemHeight));
  assert(hem[i][1]<soffit[i?1:4]-.008,'the lower fold fits under the existing sheeting');
 }
}
assert.deepEqual(bounds(verge).filter((_,i)=>i%3!==1),edgeBounds.filter((_,i)=>i%3!==1),'main return introduces no roof overhang');
scene.state.roof=false;
assert(!scene.canRender(verge),'roof visibility also removes the main eaves return');
scene.state.roof=true;
const postMesh=find('EX-B-PHOTO-VERANDAPOST-SLIM-STEEL');
const landing=report.landing,last=report.frames.at(-1);
assert(landing&&landing.clippedPlanTriangles>0);
assert(near(landing.upperY,floor[4])&&near(landing.upperY-landing.lowerY,.13));
assert(near(landing.stepZ,36)&&near(landing.endZ,37.15),'the riser is beyond the last doorway and the lower landing extends past the end wall');
assert(landing.stepZ<last.z&&near(last.foot,landing.lowerY),'the terminal support reaches the lower slab');
const veranda=find('EX-B-PHOTO-VERANDA-FLOOR');
const upper=bounds(veranda),lower=bounds(find('EX-B-PHOTO-VERANDA-GARDEN-LANDING'));
assert(near(upper[5],landing.stepZ)&&near(lower[2],landing.stepZ));
assert(near(lower[4],landing.lowerY)&&near(lower[5],landing.endZ)&&near(lower[3],landing.returnX));
const grade=landing.outerGrade,previous=report.frames.at(-2);
assert(grade.startZ>previous.z&&grade.startZ<landing.stepZ&&near(grade.innerX-upper[0],1.10));
assert(near(grade.stepY-landing.lowerY,.030));
const slope=[];
for(let i=0;i<veranda.raw.length;i+=18){
 const [nx,ny,nz]=veranda.raw.slice(i+3,i+6);
 if(nx<-.01&&ny>.90&&nz>.01)slope.push(...[0,6,12].map(j=>Array.from(veranda.raw.slice(i+j,i+j+3))));
}
assert(slope.length>=3,'the original garden grade continues between the last two approaches');
for(const [x,y,z] of slope){
 const factor=(z-grade.startZ)/(landing.stepZ-grade.startZ)-(x-upper[0])/(grade.innerX-upper[0]);
 assert(near(y,landing.upperY+factor*(grade.stepY-landing.upperY)),'remaining garden grade retains its original elevation');
}
assert(scene.canRender(veranda),'the grade is visible in the default scene');
const tread=bounds(find('EX-B-PHOTO-VERANDA-GARDEN-TREAD'));
const treadCenter=(tread[0]+tread[3])/2;
assert(tread[0]>lower[0]&&tread[3]<floor[3]&&near(tread[3]-tread[0],1.20),'garden tread is inset beside the last post');
assert(tread[2]<lower[5]&&near(tread[5]-lower[5],.40),'garden tread projects without a gap');
assert(near(tread[4],landing.lowerY-.045)&&tread[4]>-.17,'tread is below the lower landing and visible above the soil');
assert(!scene.walkBlocked(treadCenter,landing.endZ+.2),'walking approach stays clear over the tread');
const edging=report.edging;
assert(edging.dimensionsEstimated&&edging.bands.length===3&&near(edging.ground,-.17));
assert(edging.stoneCount>=85&&edging.stoneCount<=150,'fieldstones remain local and lightweight');
const checkedBands=new Set();
for(const id of edging.meshIds){
 const rock=find(id),bb=bounds(rock);
 assert(scene.canRender(rock)&&bb[1]<edging.ground&&bb[4]>edging.ground+.04&&bb[4]<edging.ground+.05);
 for(let i=0;i<rock.raw.length;i+=6){
  const [x,,z]=rock.raw.slice(i,i+3);
  const band=edging.bands.findIndex(({start,end,width,out})=>out[0]===-1
   ? x>=start[0]-width&&x<start[0]&&z>start[1]&&z<end[1]
   : z>=start[1]&&z<=start[1]+width&&x>start[0]&&x<end[0]);
  assert(band>=0,'all stone vertices stay beyond the documented concrete edges');
  assert(x<tread[0]||x>tread[3],'stone strips stay off the projecting tread');
  checkedBands.add(band);
 }
}
assert.equal(checkedBands.size,3,'stones follow the lower foot strip and both sides of the garden return');
const approaches=report.approaches;
assert(approaches.dimensionsEstimated&&approaches.runs.length===3&&approaches.sources.includes('p_0520_0063'));
const ramps=find(approaches.mesh),footStrip=find(approaches.footStrip);
assert(scene.canRender(ramps)&&scene.canRender(footStrip)&&find('EX-B-V30-RETAINED-SIDE-APRONS').hidden);
// Intersect the actual upper triangles in plan. Interior points should hit
// exactly one surface, with the neighbouring veranda cut away below each run.
function heights(o,x,z,twoSided=false){
 const results=[];
 for(let i=0;i<o.raw.length;i+=18){
  const pts=[0,6,12].map(j=>Array.from(o.raw.slice(i+j,i+j+3)));
  const [[ax,ay,az],[bx,by,bz],[cx,cy,cz]]=pts;
  if((twoSided?Math.abs(o.raw[i+4]):o.raw[i+4])<=.5)continue;
  const area=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);
  if(Math.abs(area)<1e-9)continue;
  const u=((x-ax)*(cz-az)-(cx-ax)*(z-az))/area,v=((bx-ax)*(z-az)-(x-ax)*(bz-az))/area;
  if(u>=0&&v>=0&&u+v<=1)results.push(ay+u*(by-ay)+v*(cy-ay));
 }
 return results;
}
assert(approaches.toeX<approaches.stripX&&approaches.stripX<approaches.outerX&&approaches.outerX<approaches.wallX);
for(const [i,run] of approaches.runs.entries()){
 const jamb=bounds(find(run.door)),z=(jamb[2]+jamb[5])*.5+.013;
 assert(run.z0<=jamb[2]&&run.z1>=jamb[5]&&run.z1-run.z0<1.3);
 assert(near(run.headY,jamb[1])&&approaches.toeY>edging.ground&&approaches.toeY<approaches.stripY);
 for(const [x,height] of [[approaches.toeX+.12,approaches.toeY+.12*(landing.upperY-approaches.toeY)/(approaches.outerX-approaches.toeX)],
  [approaches.outerX-.005,landing.upperY-.005*(landing.upperY-approaches.toeY)/(approaches.outerX-approaches.toeX)],
  [approaches.outerX+.005,landing.upperY+.005*(run.headY-landing.upperY)/(approaches.wallX-approaches.outerX)],
  [approaches.outerX+1.2,landing.upperY+1.2*(run.headY-landing.upperY)/(approaches.wallX-approaches.outerX)],
  [approaches.wallX-.15,run.headY-.15*(run.headY-landing.upperY)/(approaches.wallX-approaches.outerX)]]){
  const hits=heights(ramps,x,z);
  assert(hits.length===1&&near(hits[0],height));
  assert(!heights(veranda,x,z).length&&!heights(footStrip,x,z).length,'no obsolete veranda or foot strip pierces an approach');
  for(const id of [landing.retainedPlan,'site-P_CAMPUS','EX-Bfoundation']){
   assert(heights(find(id),x,z,true).every(y=>y<hits[0]-.005),'the concrete clears the actual two-sided original '+id);
  }
 }
 const foundationCaps=heights(find('EX-Bfoundation'),approaches.wallX+.005,z,true);
 assert(near(Math.max(...foundationCaps),run.headY),'the plane meets the existing threshold cap at its original level');
 for(const x of [approaches.toeX+.1,approaches.outerX+.15,approaches.wallX-.85])assert(!scene.walkBlocked(x,z),'the classroom approach is walkable');
 if(i<2){
  const between=(run.z1+approaches.runs[i+1].z0)/2,x=(approaches.stripX+approaches.outerX)/2;
  assert(near(heights(footStrip,x,between)[0],approaches.stripY)&&!heights(ramps,x,between).length);
 }
}
assert(near(approaches.runs[2].z1,landing.stepZ),'the third classroom approach ends at the garden landing');
for(const id of edging.meshIds){
 const raw=find(id).raw;
 for(let i=0;i<raw.length;i+=6){
  const [x,,z]=raw.slice(i,i+3);
  assert(!approaches.runs.some(run=>x>=approaches.toeX&&x<=approaches.wallX&&z>=run.z0&&z<=run.z1),'stones are clear of the new concrete');
 }
}
const jamb=bounds(find('EX-B-V21-FRONT-DOOR-2-WALL-FIXED-FRAME'));
assert(landing.stepZ>jamb[5]+.025,'the last doorway keeps its full raised threshold');
for(const z of [landing.stepZ-.25,landing.stepZ,landing.stepZ+.25]){
 assert(!scene.walkBlocked(13.35,z),'the low riser is passable in the normal walking lane');
}
assert(scene.walkBlocked(last.x,last.z),'the terminal support still stops the walking camera');
const plan=find(landing.retainedPlan);
for(let i=0;i<plan.raw.length;i+=6){
 const [x,y,z]=plan.raw.slice(i,i+3);
 if(x>=floor[0]&&x<=floor[3]&&near(y,-.002)&&z>=floor[2]&&z<=36.5){
  assert(z<=landing.stepZ+1e-5,'no legacy flat slab remains above the lowered zone');
  if(x<grade.innerX-1e-5)assert(z<=grade.startZ+1e-5,'no legacy flat slab remains above the sloped zone');
 }
}
for(const [i,f] of report.frames.entries()){
 const p=bounds(source.get(f.source).o);
 assert(near(f.x,(p[0]+p[3])/2)&&near(f.z,(p[2]+p[5])/2),'registered post axis');
 assert(near(f===last?landing.lowerY:floor[4],f.foot)&&f.top<f.atPost[1]&&f.top>f.atPost[1]-.021,'solid post lands against bottom chord');
 const post=bounds({raw:postMesh.raw.slice(i*216,(i+1)*216)});
 const support=f===last?find('EX-B-PHOTO-VERANDA-GARDEN-LANDING'):veranda;
 assert(near(post[1],f.foot)&&heights(support,f.x,f.z).some(y=>near(y,post[1])),'built post seats on the actual concrete surface');
 assert(f.end[0]<f.x&&f.atWall[0]>f.x&&f.atWall[1]-f.lowWall[1]>.3);
 assert(f.webX.length===3&&f.webX.every(x=>x>f.x&&x<=f.atWall[0]),'webs remain inside frame');
 assert(near(post[4],f.top),'built post reaches its recorded node');
}
for(const [a,b]of report.runs)assert(Math.abs(a[2]-roof[2])<.02&&Math.abs(b[2]-roof[5])<.02,'rails run to both fascia edges');
const dish=report.dish,old=bounds(source.get('V49-B-SATELLITE-DISH').o);
assert(near(dish.center[1],2.70)&&dish.center[1]>(old[1]+old[4])/2+.38,'dish crosses existing mint beam');
assert(dish.width>.72&&dish.width<.82&&dish.height>dish.width&&dish.feed[2]>dish.center[2]+.35);
const dishLead=find(dish.wallLead),leadBox=bounds(dishLead),existingLead=bounds(find('EX-B-PHOTO-DISH-LEAD-AND-FIXINGS'));
const endWall=bounds(source.get('EX-Bwall').o);
assert(scene.canRender(dishLead)&&!dishLead.roof);
assert(leadBox[2]>endWall[5]+.013&&leadBox[5]<endWall[5]+.04,'the photographed cable follows the outside wall face');
assert(leadBox[1]<dish.bandCenter&&leadBox[4]>dish.bandCenter+.3,'the cable rises across the mint beam');
for(let i=0;i<3;i++)assert(dish.wallLeadPath[0][i]>=existingLead[i]&&dish.wallLeadPath[0][i]<=existingLead[i+3],'the wall lead meets the existing dish lead');
for(const id of report.created){
 const o=find(id);assert.equal(o.v14Building,'B');assert.equal(o.photoOnly,false);
 assert.equal(o.roof,/TRUSSES|UNDERSIDE|FASCIA|MAIN-ROOF-VERGE/.test(id));
 assert.equal(o.raw.length%18,0);assert(Array.from(o.raw).every(Number.isFinite));
 for(let i=0;i<o.raw.length;i+=6)assert(near(Math.hypot(o.raw[i+3],o.raw[i+4],o.raw[i+5]),1,.001),id+' unit normal');
}
const triangles=report.created.reduce((n,id)=>n+find(id).raw.length/18,0);
const approachTriangles=(ramps.raw.length+footStrip.raw.length)/18;
assert(approachTriangles<85&&triangles-edging.stoneCount*5-approachTriangles<1550&&triangles<2250);
for(const [id,{o,raw,hidden}]of source){
 if(id===landing.retainedPlan){
  const outside=vertices=>{
   const result=[];
   for(let i=0;i<vertices.length;i+=18){const tri=Array.from(vertices.slice(i,i+18));
    if([0,6,12].some(j=>tri[j]<floor[0]||tri[j]>floor[3]+.001))result.push(tri);
   }
   return result;
  };
  assert.deepEqual(outside(o.raw),outside(raw),'plan triangles elsewhere are identical');
 }else assert.equal(o.raw,raw,id+' original buffer preserved');
 assert.equal(o.hidden,report.retired.includes(id)?true:hidden,id+' original visibility');
}
assert.equal(find('EX-B-VERANDA-GUTTER').hidden,source.get('EX-B-VERANDA-GUTTER').hidden);
assert.equal(JSON.stringify(scene.view()),views);assert.equal(JSON.stringify(context.hopeDoorControls.getState()),state);assert.equal(JSON.stringify(context.hopePhotoReview?.getState()),calibrations);
const count=api.meshes.length;assert.equal(context.HopePhotoBVeranda.install(api),report);assert.equal(api.meshes.length,count);
console.log(JSON.stringify({pass:true,postStations:report.frames.length,rails:report.runs.length,triangles,approachTriangles,classroomApproaches:approaches.runs.length,edgeStones:edging.stoneCount,reflectorHeight:dish.center[1],landingRise:landing.upperY-landing.lowerY,gardenTreadPassable:true,foldedFascia:true,sourceCamerasAndDoorsRetained:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
