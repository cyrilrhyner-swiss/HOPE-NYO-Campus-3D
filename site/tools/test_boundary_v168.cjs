'use strict';
// Uses the real campus model and its current geometry installation. DOM, canvas
// and GPU rendering are mocked: browser screenshots remain the visual check.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const harness=path.join(__dirname,'test_living_campus.cjs');
let prefix=fs.readFileSync(harness,'utf8').split("const assert=require('node:assert/strict');")[0];
prefix=prefix.replace('i===4?',"scripts[i].includes('const canvas=')?")
 .replace('timeout:30000','timeout:120000')
 .replace('window.__audit={meshes,','window.__audit={lines,meshes,setNavigationMode,moveNavigationEye,')
 .replace('createElement:t=>new El(t),','createElement:t=>new El(t),createElementNS:(ns,t)=>new El(t),')
 .replace('const scripts=',['hope-boundary-geometry-v168.js','hope-ground-v169.js','hope-west-planting-v169.js'].map(file=>`{const source=path.join(__dirname,'../dist/assets/'+${JSON.stringify(file)});if(fs.existsSync(source))vm.runInContext(fs.readFileSync(source,'utf8'),context,{filename:${JSON.stringify(file)}});}`).join('\n')+'\nconst scripts=');
const context=new Function('require','__dirname','process',prefix+'\nreturn context;')(
 createRequire(harness),__dirname,{...process,argv:[process.execPath,__filename,process.argv[2]||path.join(__dirname,'../dist/index.html')]});
const near=(a,b,t=1e-6,label='number')=>assert(Math.abs(a-b)<=t,`${label}: ${a} != ${b}`);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const projection=(p,a,b)=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],n=dx*dx+dz*dz;
 const t=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/n;
 return {t,d:dist(p,lerp(a,b,t))};
};
const expected=[
 [-20.37249776,6.60],[18.15542415,1.543700603],
 [70.07436805,-5.27],[64.10223707,27.49391665],
 [63.13965777,55.64747552],[64.60059997,83.29309899],
 [62.39524938,97.67275727],[23.82429328,98.00196675],
 [-12.26141388,97.48105891],[-13.6205202,56.29526056],
];
assert(context.hopeBoundaryGeometry,'Boundary geometry API installed');
const g=context.hopeBoundaryGeometry.get();
assert.equal(g.points.length,10,'Ten planning outline points');
for(let i=0;i<10;i++)for(let j=0;j<2;j++)near(g.points[i][j],expected[i][j],1e-6,`point ${i}/${j}`);
near(projection(g.points[1],g.points[0],g.points[2]).d,0,1e-7,'Street side of the red reference is straight');
const perimeter=g.points.reduce((s,p,i)=>s+dist(p,g.points[(i+1)%10]),0);
const frontage=g.rt01Frontage;
assert(frontage.estimated&&frontage.sources.includes('oct26_b_tank'));
const [outerPier,farPost,nearPost,beyondFrame,rejoin]=frontage.points;
near(dist(outerPier,g.entrance.fenceConnections.classroom),0,1e-6,'The new fabric starts on the concrete outer face');
near(dist(nearPost,[19,1.72]),0,.08,'Blue post by RT01 follows the annotated line');
assert(beyondFrame[0]>24.5,'The tank-facing wire continues towards the extension');
const width=g.entrance.clearWidth,halfWidth=width/2;
assert.equal(width,3.5,'The modeled width reflects the photographic estimate');
const loop=g.fenceRuns;
const gateRun=loop.find(run=>run.handle==='BOUNDARY-0a');
const [westFirst,westNext,westThird]=loop;
for(const point of [westFirst.end,westNext.end])
 near(projection(point,westFirst.start,westThird.end).d,0,.08,'Woodland fence follows a straighter sweep');
near(dist(g.entrance.center,[12.772855615096951,3.0797436048194102]),0,1e-8,'Keep the approved entrance position in relation to RT01');
near(dist(g.entrance.b,[14.482570621357535,2.7064145309885967]),0,1e-8,'Keep the tank-side gate face');
for(let i=0;i<loop.length;i++){
 const run=loop[i],next=loop[(i+1)%loop.length];
 if(run===gateRun){
  near(dist(run.end,g.entrance.a),0,1e-6,'Woodland end of the gate');
  near(dist(next.start,outerPier),0,1e-6,'The classroom pier closes the span up to the gate');
  near(dist(run.end,next.start),width+g.piers.width,.001,'Only the entrance and its concrete pier separate the two wires');
 }else near(dist(run.end,next.start),0,.0001,'Contiguous fence at '+run.handle);
}
assert.equal(new Set(loop.map(run=>run.handle)).size,loop.length,'Every physical run occurs once');
near(projection(loop[0].start,expected[9],[-20.37249776,3.13962619]).d,0,.06,'The frontage joins the west fence');
near(loop[0].start[1],11.05,.10,'The west tie-in is farther into campus than the parcel corner');
assert(loop.some(run=>dist(run.start,[67.5,-3.34])<.06),'Frontage turns along the east side');
for(let i=3;i<10;i++){
 const run=loop.find(r=>r.handle==='BOUNDARY-'+i);
 assert.deepEqual(Array.from(run.start),expected[i]);
 if(i<9)assert.deepEqual(Array.from(run.end),expected[(i+1)%10]);
}
assert(g.entrance?.a&&g.entrance?.b&&g.entrance?.center,'Entrance reported');
near(dist(g.entrance.a,g.entrance.b),width,.025,'Photo-estimated clear span');
near(dist(g.piers.centers[0],g.piers.centers[1])-g.piers.width,width,.001,'The solid piers have the same clear span');
assert.equal(g.entrance.photoEstimates.pierToBlockB,7);
assert.deepEqual(Array.from(g.entrance.photoEstimates.pierToBlockBRange),[6,8]);
near(g.entrance.modelPierToBlockB,dist(g.entrance.b,[15,8]),.001,'Photo and model distances use the same pier face');
assert(g.entrance.modelPierToBlockB>4&&g.entrance.modelPierToBlockB<6,'The gate now follows the drawn frontage');
assert.equal(g.piers?.reused,2,'Exactly two source concrete piers are reused');
assert.equal(g.piers.source,'V46-STREET-ENTRANCE-CONCRETE-PIERS','Concrete-pier photo/model source retained');
near(g.scale,1.943729766,1e-6,'Reviewed boundary scale');
const centre=lerp(g.entrance.a,g.entrance.b,.5);
near(dist(centre,g.entrance.center),0,.01,'Entrance centre lies between the pier inner faces');
for(const run of g.fenceRuns){
 const q=projection(centre,run.start,run.end);
 assert(q.d>.3||q.t<0||q.t>1,'Fence wire does not span the entrance');
}
const audit=context.__audit;assert(audit?.meshes,'Real core geometry was captured');
audit.nav.eye[1]=1.7;
const doorControls=context.hopeDoorControls;
assert(doorControls,'Existing door controls are available');
const priorGateOpen=doorControls.isOpen('entranceGate');
doorControls.setStates({entranceGate:true});
assert.equal(audit.walkBlocked(...centre),false,'The camera can pass through the open gate centre');
doorControls.setStates({entranceGate:false});
assert.equal(audit.walkBlocked(...centre),true,'The closed gate blocks camera walking');
const axis=(a,b)=>[(b[0]-a[0])/dist(a,b),(b[1]-a[1])/dist(a,b)];
function crossOnFoot(point,along,direction=1){
 const normal=[-along[1]*direction,along[0]*direction];
 audit.setNavigationMode('fly');
 audit.nav.eye=[point[0]-normal[0],2,point[1]-normal[1]];
 audit.setNavigationMode('walk');
 audit.moveNavigationEye(2*normal[0],0,2*normal[1]);
 return (audit.nav.eye[0]-point[0])*normal[0]+(audit.nav.eye[2]-point[1])*normal[1];
}
const gateAxis=axis(g.entrance.a,g.entrance.b);
for(const [x,z] of g.piers.centers){
 assert(audit.walkBlocked(x-gateAxis[1]*.33,z+gateAxis[0]*.33),'the physical pier depth blocks Walk beside the fence axis');
}
assert(audit.meshes.some(o=>o.hopeIllustrativeGateHardware&&audit.canRender(o)),'the working gate has its pivots');
const tabs=audit.meshes.find(o=>o.hopePhotoGateMounts);
assert(tabs,'the stationary tabs visible on the Block B pier in WA0071 are present');
const tabHeights=new Set(),tabStations=[];
for(let i=0;i<tabs.raw.length;i+=6){
 const dx=tabs.raw[i]-g.entrance.b[0],dz=tabs.raw[i+2]-g.entrance.b[1];
 tabStations.push(dx*gateAxis[0]+dz*gateAxis[1]);
 const depth=-dx*gateAxis[1]+dz*gateAxis[0];
 assert(depth>g.piers.depth/2-.06&&depth<g.piers.depth/2,'both tabs sit at the courtyard edge');
 tabHeights.add(Number(tabs.raw[i+1].toFixed(3)));
}
near(Math.min(...tabStations),-.09,.001,'the tabs project a short distance into the opening');
near(Math.max(...tabStations),.012,.001,'the tabs meet the concrete face');
assert.deepEqual([...tabHeights].sort((l,r)=>l-r),[.282,.318,1.432,1.468]);
assert(crossOnFoot(centre,gateAxis)<-.14,'Walking stops before the closed gate');
doorControls.setStates({entranceGate:true});
for(const direction of [-1,1])near(crossOnFoot(centre,gateAxis,direction),1,.001,'Open street gate walks through in each direction');
doorControls.setStates({entranceGate:priorGateOpen});
assert.equal(g.gateMeshes?.length,4,'All four original open/closed gate assemblies are relocated');
const gateSet=audit.meshes.filter(m=>m.v48EntranceGate&&m.raw?.length);
assert.equal(gateSet.length,4,'No duplicate gate assemblies remain');
const unit=gateAxis;
for(const gate of gateSet){
 assert(g.gateMeshes.includes(gate.id),`Relocated gate is reported: ${gate.id}`);
 const stations=[],normals=[];
 for(let j=0;j<gate.raw.length;j+=6){
  const dx=gate.raw[j]-centre[0],dz=gate.raw[j+2]-centre[1];
  stations.push(dx*unit[0]+dz*unit[1]);normals.push(-dx*unit[1]+dz*unit[0]);
 }
 if(gate.id.endsWith('-CLOSED')){
  assert(Math.max(...normals.map(Math.abs))<.06,`Closed assembly is on the new fence axis, not the old gate line: ${gate.id}`);
  assert(Math.min(...stations)>-halfWidth-.05&&Math.max(...stations)<halfWidth+.05,'Closed gate remains between the new concrete piers');
 }else{
  const hinge=gate.id.includes('-L-')?-halfWidth:halfWidth;
  assert(Math.max(...stations.map(x=>Math.abs(x-hinge)))<.16,`Open gate pivots at its new concrete pier: ${gate.id}`);
  assert(Math.max(...normals)-Math.min(...normals)>halfWidth-.14,'Open leaf keeps its opening angle and length');
 }
}
// Check the installed geometry, camera collision and agent navigation on the
// same line. The old street axis at RT01 must remain traversable.
const rt01Runs=loop.slice(loop.indexOf(gateRun)+1,loop.indexOf(gateRun)+frontage.points.length);
const rt01Middle=lerp(farPost,nearPost,.5),rt01Axis=axis(farPost,nearPost);
const rt01Parts=rt01Runs.flatMap(run=>audit.meshes.filter(mesh=>mesh.id.startsWith('HOPE-BOUNDARY-FENCE-'+run.handle+'-')));
const postBlocks=rt01Parts.filter(mesh=>mesh.id.endsWith('-POSTS'));
for(const [point,height] of [[farPost,2.03],[nearPost,1.86]]){
 let feet=0,tops=0;
 for(const post of postBlocks){
  // A batched box has 36 vertices, one block per physical post.
  for(let start=0;start<post.raw.length;start+=36*6){
   let bottom=Infinity,cap=-Infinity,offset=Infinity;
   for(let i=start;i<start+36*6;i+=6){
    bottom=Math.min(bottom,post.raw[i+1]);cap=Math.max(cap,post.raw[i+1]);
    offset=Math.min(offset,dist([post.raw[i],post.raw[i+2]],point));
   }
   if(offset<.06){if(bottom<0)feet++;if(Math.abs(cap-height)<.01)tops++;}
  }
 }
 assert.equal(feet,1,'One blue post joins the bays at this reconstructed station');
 assert.equal(tops,1,'The blue post reaches the photo-estimated cap');
}
const tankCloth=rt01Parts.find(mesh=>mesh.id==='HOPE-BOUNDARY-FENCE-'+rt01Runs[1].handle+'-BAY-0');
const tankTension=rt01Parts.find(mesh=>mesh.id==='HOPE-BOUNDARY-FENCE-'+rt01Runs[1].handle+'-TENSION');
for(const mesh of [tankCloth,tankTension]){
 assert(mesh&&audit.canRender(mesh)&&mesh.raw.length);
 const ends=[Infinity,Infinity];
 for(let i=0;i<mesh.raw.length;i+=6){
  const p=[mesh.raw[i],mesh.raw[i+2]];
  assert(projection(p,farPost,nearPost).d<.006,'The wire and tension strands stay on the same plane as the blue posts');
  for(const [j,end] of [farPost,nearPost].entries())ends[j]=Math.min(ends[j],dist(p,end));
 }
 assert(ends.every(d=>d<.007),'The retained fabric meets both posts');
}
for(const dir of [-1,1])assert(crossOnFoot(rt01Middle,rt01Axis,dir)<-.16,'Walk is blocked by the photographed tank-side fence');
const oldStreetReference=[[18.15542415,-1.8964644],[70.07436805,-5.61218244]];
const replaced=lerp(...oldStreetReference,.04);
for(const dir of [-1,1])near(crossOnFoot(replaced,axis(...oldStreetReference),dir),1,.005,'The former fence line is clear');
const tankCenter=[18.14,4.77],plinthRadius=1.53;
const setback=projection(tankCenter,farPost,nearPost).d-plinthRadius;
assert(setback>1.15&&setback<1.65,'There is a visible gap between the revised fence and the plinth');
const footpath=[tankCenter[0],2.71];
assert(!audit.walkBlocked(...footpath),'The strip between the fence and tank plinth remains walkable');
context.hopeLivingSchoolScene.refreshObstacles();
const allSegments=context.hopeLivingSchoolScene.obstacles().segments;
for(const run of rt01Runs){
 const matches=allSegments.filter(segment=>segment.id===run.handle);
 assert.equal(matches.length,1,'Living School uses one copy of '+run.handle);
 for(const [point,sample] of [[run.start,matches[0].a],[run.end,matches[0].b]])
  near(dist(point,[sample.x,sample.z]),0,1e-6,'Living School uses the visible fence endpoints');
}
const garden=g.gardenPassage;
assert.deepEqual(Array.from(garden.sources),['oct26_garden','wa27_0031']);
assert.equal(garden.runs.length,2);
assert.equal(garden.panels.length,2);
for(const run of garden.runs){
 const along=axis(run.start,run.end),mid=lerp(run.start,run.end,.5);
 assert(context.hopeBoundaryGeometry.blocked(...mid),'Ground-level camera respects garden fence '+run.handle);
 assert(!context.hopeBoundaryGeometry.blocked(...mid,1.26),'Camera above the garden posts clears the fence');
 for(const direction of [-1,1])assert(crossOnFoot(mid,along,direction)<-.14,'Walk stops at the garden fence from either side');
 const panel=audit.meshes.find(o=>o.id==='HOPE-GARDEN-FENCE-'+run.handle+'-MESH');
 assert(panel&&audit.canRender(panel)&&panel.raw.length>36*18,'The photo-backed garden cloth renders');
 assert(garden.panels.includes(panel.id));
 const len=dist(run.start,run.end),bay=len/Math.ceil(len/3);
 for(let i=0;i<panel.raw.length;i+=6){
  const [x,y,z]=panel.raw.subarray(i,i+3),q=projection([x,z],run.start,run.end),s=q.t*len;
  assert(q.d<.004&&s>-.004&&s<len+.004,'The cloth follows the retained garden fence axis without crossing the opening');
  assert(y>.04&&y<1.184,'The mesh remains between the existing grounds and top wire');
  assert(run.handle==='224'?s>=len-2*bay-.004:s<=2*bay+.004,'Only the photo-backed bays near the opening receive cloth');
 }
}
const [westGarden,eastGarden]=garden.runs;
const opening=lerp(westGarden.end,eastGarden.start,.5),gardenAxis=axis(westGarden.end,eastGarden.start);
for(const direction of [-1,1])near(crossOnFoot(opening,gardenAxis,direction),1,.001,'The garden opening remains passable both ways');

const fenceSample=lerp(g.points[5],g.points[6],.5);
assert.equal(audit.walkBlocked(...fenceSample),true,'The new far fence blocks camera walking');
const passage=g.kitchenPassage;
assert.equal(passage?.photo,'wa27_0024','The restored kitchen fence uses the photographed passage');
assert.equal(passage.handle,'E0B','The original rear run is restored');
near(passage.start[0],-13.07,1e-6,'Original western end of the rear run');
near(passage.end[0],1.20,1e-6,'Original eastern end of the rear run');
near(passage.start[1]-54.08,1.26,1e-6,'Reported offset from kitchen rear wall');
near(passage.end[1],passage.start[1],1e-6,'The run follows the rear wall');
assert(!g.fenceRuns.some(run=>run.handle===passage.handle),'The perimeter report excludes the separate old fence');
assert.equal(context.hopeR28Existing.fences().filter(run=>run.handle===passage.handle).length,1,'Movement uses one original kitchen fence run');
const passageCenter=lerp(passage.start,passage.end,.5);
assert.equal(audit.walkBlocked(...passageCenter),true,'The old kitchen fence stops the walking camera');
assert.equal(audit.walkBlocked(passageCenter[0],54.58),false,'The walkway remains open beside the kitchen');
// Both legs of the marked kitchen corner must use the exact rendered axes
// in Walk and Living School. The old diagonal needs no invisible barrier.
const kitchenGarden=g.kitchenGardenFence;
const [back,corner,pathEnd]=kitchenGarden.points;
near(dist(back,passage.end),0,1e-6,'Kitchen side panel joins the existing rear fence');
near(dist(corner,[2.1,46.42]),0,.08,'The corner sits alongside the kitchen apron');
near(dist(pathEnd,[23,43.94]),0,.09,'The longer leg follows the edge beside the courtyard path');
const gardenParts=['POSTS','MESH','TENSION'].map(part=>
 audit.meshes.find(o=>o.id==='HOPE-KITCHEN-GARDEN-FENCE-'+part));
const previousQuality=context.hopeRenderStats.quality;
for(const quality of ['low','balanced','high']){
 assert(context.hopeRenderQuality(quality));
 assert(gardenParts.every(o=>o?.raw?.length&&audit.canRender(o)),'Both legs render in '+quality);
}
context.hopeRenderQuality(previousQuality);
let cornerUprights=0;
const postVertices=gardenParts[0].raw;
for(let i=0;i<postVertices.length;i+=36*6){
 if(dist([postVertices[i],postVertices[i+2]],corner)<.07)cornerUprights++;
}
assert.equal(cornerUprights,1,'One upright joins both panels');
const living=context.hopeLivingSchoolScene;
living.refreshObstacles();
for(const run of kitchenGarden.runs){
 const mid=lerp(run.start,run.end,.5),direction=axis(run.start,run.end);
 assert(context.hopeBoundaryGeometry.blocked(...mid,kitchenGarden.height-.025));
 assert(!context.hopeBoundaryGeometry.blocked(...mid,kitchenGarden.height+.025));
 for(const sign of [-1,1])assert(crossOnFoot(mid,direction,sign)<-.12,'Walk respects both sides of '+run.handle);
 const segments=living.obstacles().segments.filter(segment=>segment.id===run.handle);
 assert.equal(segments.length,1);
 for(const [p,sample] of [[run.start,segments[0].a],[run.end,segments[0].b]])
  near(dist(p,[sample.x,sample.z]),0,1e-6,'Living School uses the exact fence axis');
}
assert(!context.hopeBoundaryGeometry.blocked(8.10,50.5),'The former diagonal is open');
for(const mesh of gardenParts.slice(1)){
 let nearCorner=Infinity;
 for(let i=0;i<mesh.raw.length;i+=6){
  const [x,y,z]=mesh.raw.subarray(i,i+3),p=[x+.14*y/kitchenGarden.height,z];
  nearCorner=Math.min(nearCorner,dist(p,corner));
  assert(kitchenGarden.runs.some(({start,end})=>projection([x,z],start,end).d<.16),'Each wire belongs to a marked panel');
 }
 assert(nearCorner<.025,'Wire runs close at the shared corner');
}
const visible=audit.meshes.filter(m=>audit.canRender(m));
assert(visible.some(m=>m.id.startsWith('HOPE-BOUNDARY-FENCE')),'New boundary fence is rendered');
for(const part of ['POSTS','MESH','TENSION'])assert(visible.some(m=>m.id==='HOPE-KITCHEN-PASSAGE-FENCE-'+part&&m.raw.length),'The original passage fence renders '+part.toLowerCase());
assert(visible.some(m=>m.id==='HOPE-BOUNDARY-GROUND'),'Ground supports the extended fence');
const oldPerimeter=/^(?:R28-FENCE-(?:POST|WIRE)-(?:BA0|BA1|E0B|E0C|E0D|D14|446|447|52B)-|V46-STREET-FENCE-|V36-SITE-KITCHEN-FENCE-)/;
assert(!visible.some(m=>oldPerimeter.test(m.id)),'Old perimeter fence meshes are retired');
assert(!(audit.lines||[]).some(m=>audit.canRender(m)&&/^(?:V36-SITE-KITCHEN-FENCE-MESH|V40-PHOTO14-RT01-CHAIN-LINK|fence-lines)$/.test(m.id)),'Retired source perimeter lines do not remain visible');
const pierMesh=visible.find(m=>m.id==='V46-STREET-ENTRANCE-CONCRETE-PIERS');
assert(pierMesh,'The original concrete-pier pair is reused');
const pierCoordinates=new Set();
for(let i=0;i<pierMesh.raw.length;i+=6)pierCoordinates.add([pierMesh.raw[i],pierMesh.raw[i+1],pierMesh.raw[i+2]].map(n=>n.toFixed(5)).join(','));
assert(pierCoordinates.size>=16,'Both original concrete boxes retain their geometry');
// User visibility is covered by API checks where the optional UI module is
// loaded separately; it must never alter physical fence/geometry visibility.
const uiFile=path.join(__dirname,'../dist/assets/hope-site-boundary-v168.js');
if(fs.existsSync(uiFile)){
 try{vm.runInContext(fs.readFileSync(uiFile,'utf8'),context,{timeout:10000,filename:'hope-site-boundary-v168.js'});}catch(error){
  throw new Error('Boundary UI must initialise with the existing minimal DOM harness: '+error.message);
 }
 const ui=context.hopeSiteBoundary;
 assert.equal(ui.get().enabled,false,'Red boundary is hidden on every fresh page load');
 const menu=ui.menu();
 assert(menu.includes('Photo estimates')&&menu.includes('3.5 m')&&menu.includes('≈ 7 m')&&menu.includes('≈ '+g.entrance.modelPierToBlockB.toFixed(1)+' m')&&menu.includes('approximate planning reference'),'Boundary menu distinguishes photo estimates from the modeled setback');
}
console.log(`PASS: ten planning outline points, ${g.fenceRuns.length} perimeter fence runs, both kitchen fences and their paths, ${width} m entrance, working relocated gate, retained concrete piers, ${perimeter.toFixed(2)} m outline.`);
