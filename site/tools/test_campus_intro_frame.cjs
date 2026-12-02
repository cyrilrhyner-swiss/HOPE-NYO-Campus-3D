// Exercise the landing camera against the actual assembled campus geometry.
const fs = require('node:fs');
const path = require('node:path');
const fixture = fs.readFileSync(path.join(__dirname, 'test_simulation_integration_v70.cjs'), 'utf8');
let harness = fixture.split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness = harness.replace('window.__audit={meshes', 'draw=()=>{};window.__audit={cameraMatrix,screenPoint,v8Tick,meshes');
const checks = String.raw`
const assert = require('node:assert/strict');
const a = context.__audit, nav = context.hopeCampusNavigation, canvas = ids.get('view');
const project = point => a.screenPoint(point);
const roof = context.hopeR28Proposal;
const plan = roof.getData();
const plains = value => JSON.parse(JSON.stringify(value));
const original = plains(nav.get());
const activeModel = a.meshes.filter(o =>
 /^EX-[AB]-(ROOF-EDGES|VERANDA-EDGES|VERANDA-GUTTER)$/.test(o.id) && a.canRender(o));
assert(activeModel.length >= 4);
const constructionTargets = plan.rooflights.map(([x0,z0,x1,z1]) => {
 const z=(z0+z1)/2;
 return [(x0+x1)/2,roof.roofHeightAt(z),z];
});
const [tankX,tankZ]=context.HopeRainModel.getData().tanks.RT01.position;
const references = [
 {world:constructionTargets[0], pixel:[420,500]},
 {world:constructionTargets[1], pixel:[493,472]},
 {world:[14.55,4.46,7.55], pixel:[220,549]},
 {world:[22.3,3.58,7.55], pixel:[320,523]},
 {world:[14.55,4.46,36.95], pixel:[54,391]},
 {world:[tankX,0,tankZ], pixel:[301,619]}
];
let largestReferenceError=0;
let now=1;
context.performance.now=()=>now;
function stepCamera(ms){
 now+=ms;
 a.v8Tick(now);
 a.cameraMatrix();
}
const airflowRoom=context.hopeAirflowScene.data().rooms[2];
const frontOpenings=context.hopeAirflowScene.roomOpenings(2).filter(o=>o.aperture.plane>(airflowRoom.z0+airflowRoom.z1)/2);
assert.equal(frontOpenings.length,3);
for(const [width,height] of [[709,910],[390,750],[390,480],[1440,900],[1280,560],[760,365]]){
 canvas.clientWidth=width; canvas.clientHeight=height;
 assert(nav.frameIntro({cut:true}));
 assert.equal(a.view().dest,null,'immediate frame on landing');
 a.cameraMatrix();
 const contained = (world,label) => {
  const point=project(world);
  assert(point && point.x>0 && point.x<width && point.y>0 && point.y<height,label+' fits '+width+' x '+height);
 };
 for(const mesh of activeModel){
  for(let i=0;i<mesh.raw.length;i+=6) contained([mesh.raw[i],mesh.raw[i+1],mesh.raw[i+2]],mesh.id);
 }
 for(const rect of [plan.roof,plan.veranda])for(const x of [rect[0],rect[2]])for(const z of [rect[1],rect[3]])for(const y of [0,roof.roofHeightAt(z)])contained([x,y,z],'Proposed block');
 for(const {key,bounds:[x0,x1,z0,z1]} of nav.mapLayout().buildings.filter(b=>b.key==='kitchen')){
  for(const x of [x0,x1])for(const z of [z0,z1])for(const y of [0,4.65])contained([x,y,z],key);
 }
 for(const key of ['rt01','rt02','rt03'])contained(context.hopePhotoCorrectionScene.entities[key].pos,key);
 for(const {world,pixel} of references){
  const p=project(world);if(width===709)largestReferenceError=Math.max(largestReferenceError,Math.hypot(p.x-pixel[0],p.y-pixel[1]));
 }
 // Block B appears on the left. The new block is closest to the road.
 assert(project([18,3,20]).x<project(constructionTargets[0]).x);
 assert(project(constructionTargets[0]).y>project([55,4,24]).y);
 const leftRoof=project([14.55,4.46,36.95]),rightRoof=project([59.38,3.5,8.55]);
 assert(rightRoof.x-leftRoof.x>.74*Math.min(width,height),'teaching roofs occupy most of the short viewport dimension');
 const wide=a.view();
 assert(nav.frameIntro({cut:false,building:true}));
 assert.equal(a.view().dest.tourTransition.duration,1650);
 stepCamera(820);
 assert(a.view().cam.dist<wide.cam.dist && a.view().cam.dist>76.5,'the first move eases toward the extension');
 now+=30000;
 const beforeResume=plains(a.view().cam);
 nav.interruptIntroCamera();
 stepCamera(0);
 assert.deepEqual(plains(a.view().cam),beforeResume,'background time cannot finish the construction glide');
 stepCamera(830);
 assert.equal(a.view().dest,null);
 for(const rect of [plan.roof,plan.veranda])for(const x of [rect[0],rect[2]])for(const z of [rect[1],rect[3]])for(const y of [0,roof.roofHeightAt(z)])contained([x,y,z],'Proposed block after glide');
 // Use the real intro sequence on each viewport: existing overview straight to
 // the empty construction site, with the full future roof and veranda in frame.
 assert(nav.frameIntro({cut:true}));
 a.cameraMatrix();
 const projectedWidth=()=>{
  const [x0,z0,x1,z1]=plan.roof;
  const xs=[x0,x1].flatMap(x=>[z0,z1].map(z=>project([x,roof.roofHeightAt(z),z]).x));
  return Math.max(...xs)-Math.min(...xs);
 };
 const widthBefore=projectedWidth();
 const initialProject=nav.get().project;
 const cameraBefore=plains(a.view().cam);
 assert(nav.compareExtension('hope'));
 assert.equal(nav.get().project,'hope');
 assert(nav.introProposalPoint(),'the marker projects onto the proposal in the opening frame');
 assert(nav.compareExtension('existing'));
 assert.equal(nav.get().project,'existing');
 assert.deepEqual(plains(a.view().cam),cameraBefore,'both comparison buttons preserve the exact camera');
 assert.equal(a.view().dest,null,'the layer switch does not queue a camera move');
 if(initialProject==='hope')assert(nav.compareExtension('hope'));
 assert(nav.focusIntroExtension({includeTank:false}));
 stepCamera(1250);
 for(const rect of [plan.roof,plan.veranda])for(const x of [rect[0],rect[2]])for(const z of [rect[1],rect[3]])for(const y of [0,roof.roofHeightAt(z)])contained([x,y,z],'Extension close-up');
 assert(projectedWidth()>widthBefore*1.2,'extension appears larger than in the opening overview');
 assert(nav.focusIntroExtension());
 stepCamera(1250);
 assert(nav.focusIntroAirflow());
 stepCamera(950);
 const whoseEye=()=>nav.capture().eye;
 assert(whoseEye()[1]>6);
 assert(nav.focusIntroAirflow({inside:true}));
 for(let i=0;i<9;i++){
  stepCamera(150);
  const [x,,z]=whoseEye();
  assert(x>airflowRoom.x0+.3&&x<airflowRoom.x1-.3&&z>airflowRoom.z0+.3&&z<airflowRoom.z1-.3,'the camera descends inside the classroom footprint');
 }
 assert(Math.abs(whoseEye()[1]-airflowRoom.floorY-1.27)<1e-6);
 assert.equal(a.view().dest,null,'the close-up settles');
 for(const {aperture:{lo,hi,plane,bottom,top}} of frontOpenings)contained([(lo+hi)/2,(bottom+top)/2,plane],'The courtyard window or door');
}
assert(largestReferenceError<43,'reference control points remain close after fitting the workshop: '+largestReferenceError);
const after=plains(nav.get());assert.deepEqual(after.layers,original.layers);assert.equal(after.project,original.project);
canvas.clientWidth=0;assert.equal(nav.frameIntro(),false);canvas.clientWidth=1200;
assert(nav.frameIntro({cut:true}));
assert(nav.focusIntroAirflow({inside:true}));
assert.equal(a.view().dest,null,'if a slow frame skips the overhead pose, the desk shot is a cut');
const [deskX,deskY,deskZ]=nav.capture().eye;
assert(deskX>airflowRoom.x0&&deskX<airflowRoom.x1&&deskZ>airflowRoom.z0&&deskZ<airflowRoom.z1);
assert(Math.abs(deskY-airflowRoom.floorY-1.27)<1e-6);
assert(nav.frameIntro({cut:false}));assert(a.view().dest,'optional transition');
nav.interruptIntroCamera({cancel:true});assert.equal(a.view().dest,null,'manual input cancels an intro camera transition');
nav.transition({yaw:0,el:.5,dist:30,t:[30,1,10]},{duration:1000});
nav.interruptIntroCamera({cancel:true});assert(a.view().dest,'an unrelated camera destination is kept');
context.matchMedia=()=>({matches:true});assert(nav.frameIntro({cut:false}));assert.equal(a.view().dest,null,'reduced motion cuts directly');
console.log(JSON.stringify({pass:true,viewportSizes:6,referencePoints:references.length,largestReferenceErrorPx:Math.round(largestReferenceError),allTeachingRoofsInFrame:true,deskHeightAirflowViews:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
