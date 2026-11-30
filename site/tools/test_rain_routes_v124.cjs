'use strict';
// Runs the authored scene and final photo repair, then checks mesh mathematics.
// This is not a browser/GPU screenshot test or a drainage-design verification.
const fs=require('node:fs');
const harness=fs.readFileSync(__dirname+'/test_evacuation_occupied.cjs','utf8')
 .split("require('../dist/assets/hope-evacuation.js');")[0]
 .replace("i===4?scripts[i]","scripts[i].includes('function drawCpu()')?scripts[i]")
 .replace('window.__audit={meshes','window.__audit={pickFootprints,views,meshes');
new Function('require','__dirname','process',harness+String.raw`
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-a-veranda-repair.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-tank-plinths.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-tank-profiles.js'),'utf8'),context);
assert(context.hopePhotoAVerandaRepair?.drainage.length===3,'final veranda correction loaded');
context.dispatchEvent({type:'DOMContentLoaded'});
const routes=context.hopeRainPhysicalRoutes.routes,objects=context.__audit.meshes,byId=id=>routes.find(r=>r.id===id),gap=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
assert.equal(routes.length,14,'all fourteen visible collector and gutter spans');
assert(!byId('V17-RT01-RAISED-COLLECTOR'),'retired Block B coordinates excluded');
assert(!objects.some(o=>o.hopeRain?.route==='existing-former-kitchen'),'no duplicate former-kitchen conceptual pipe');
function centres(raw,sides){const stride=sides*36,n=raw.length/stride,points=[];assert(Number.isInteger(n));for(let k=0;k<=n;k++){const base=(k===n?n-1:k)*stride+(k===n?30:0),p=[0,0,0];for(let j=0;j<sides;j++)for(let a=0;a<3;a++)p[a]+=raw[base+j*36+a]/sides;points.push(p);}return points;}
for(const r of routes){const o=objects.find(o=>o.id===r.sourceMesh);assert(o&&!o.hidden&&!o.r28Retired,r.id+' uses active visible geometry');if(r.roofBlock)continue;const points=centres(o.raw,r.sides);assert.equal(r.points.length,points.length);for(let i=0;i<points.length;i++)assert(gap(r.points[i],points[i])<1e-6,r.id+' exact ring centre');}
function bounds(id,include=()=>true){
 const raw=objects.find(o=>o.id===id&&!o.hidden).raw;
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<raw.length;i+=6){
  if(!include(raw[i],raw[i+2]))continue;
  for(let j=0;j<3;j++){low[j]=Math.min(low[j],raw[i+j]);high[j]=Math.max(high[j],raw[i+j]);}
 }
 return {low,high};
}
const rt01=context.hopeR28Existing.getReport().rt01PhotoReview;
const drop=byId('V36-SITE-RT01-EAVE-DROP'),collector=byId('R28-RT01-COLLECTOR-ESTIMATED');
const gutterId='EX-B-RAIN-GUTTERS',gutter=bounds(gutterId),outlet=drop.points[0],gutterFlow=byId(gutterId);
assert(outlet.every((v,i)=>v>=gutter.low[i]&&v<=gutter.high[i]),'RT01 outlet joins the existing gutter');
const [far,near]=gutterFlow.points;
assert(gap(far,[(gutter.low[0]+gutter.high[0])/2,(gutter.low[1]+gutter.high[1])/2,gutter.high[2]])<1e-7,
 'gutter animation starts at the far end of the actual roof mesh');
assert(gap(near,outlet)<1e-7&&far[2]>near[2]&&far[1]>=near[1],'runoff follows the gutter towards the photographed outlet');
assert(Math.abs(gutterFlow.radius-(gutter.high[0]-gutter.low[0])/2)<1e-7);
const inlet=collector.points.at(-1);
assert(gap(inlet,rt01.inlet)<1e-5,'collector ends at the photographed off-centre inlet');
const tankInfo=context.HopeRainModel.getData().tanks.RT01;
const [tankX,tankZ]=tankInfo.position;
const plinth=context.hopePhotoTankPlinths.rt01;
const closeTo=(a,b)=>Math.abs(a-b)<1e-5;
assert(closeTo(plinth.centre[0],tankX)&&closeTo(plinth.centre[1],tankZ),'tank and cap use the same centre');
assert(closeTo(8-tankZ-plinth.topRadius,1.73),'Block B end wall to near cap edge reproduces the October field note under the stated endpoint assumption');
const picking=context.__audit.pickFootprints.find(([key])=>key==='rt01')[1];
const hitBounds=context.hopeR28Existing.bounds().rt01;
assert(closeTo((picking[0]+picking[1])/2,tankX)&&closeTo((picking[2]+picking[3])/2,tankZ));
assert(closeTo((hitBounds[0]+hitBounds[2])/2,tankX)&&closeTo((hitBounds[1]+hitBounds[3])/2,tankZ));
assert(gap(context.__audit.views.v19RT01Fittings.t,rt01.support)<1e-5,'fittings camera aims at the relocated collector');
const audit=context.__audit;
audit.state.tanks=true;
assert(audit.walkBlocked(tankX,tankZ-plinth.topRadius),'walker meets the relocated cap');
assert(!audit.walkBlocked(tankX,2.15),'ground at the former road-side edge is now clear');
audit.state.tanks=false;
assert(!audit.walkBlocked(tankX,tankZ-plinth.topRadius),'hidden tank does not obstruct the walker');
audit.state.tanks=true;
for(const variant of Object.values(context.HopeRainModel.getData().variants)){
 for(const route of variant.routes.filter(r=>r.id==='existing-A-main-RT01'||r.id==='existing-B-main')){
  assert(closeTo(route.points.at(-1)[0],tankX)&&closeTo(route.points.at(-1)[2],tankZ),'catchment refers to the current tank');
 }
 for(const route of variant.routes.filter(r=>r.kind==='candidate'&&r.intendedTank==='RT01')){
  const end=route.points.at(-1);
  assert(closeTo(end[2],tankZ)&&Math.abs(end[0]-tankX)<tankInfo.diameter/2,'proposed rain route lands on the current lid');
 }
}
const localTank=(x,z)=>Math.hypot(x-tankX,z-tankZ)<1.5;
assert(Math.abs(bounds('tanks-body',localTank).low[1]-bounds('HOPE-PHOTO-RT01-PLINTH-CAP').high[1])<1e-5,'tank is seated on the cap');
assert(inlet[1]<bounds('tanks-rim',localTank).high[1],'inlet meets the raised tank top');
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-moulded-tanks.js'),'utf8'),context);
function shoulderHits(raw,x,z){
 const hits=[];
 for(let i=0;i<raw.length;i+=18){
  const [[ax,ay,az],[bx,by,bz],[cx,cy,cz]]=[0,6,12].map(j=>raw.slice(i+j,i+j+3));
  const det=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);if(Math.abs(det)<1e-9)continue;
  const u=((x-ax)*(cz-az)-(cx-ax)*(z-az))/det,v=((bx-ax)*(z-az)-(x-ax)*(bz-az))/det;
  if(u>=0&&v>=0&&u+v<=1)hits.push(ay+u*(by-ay)+v*(cy-ay));
 }
 return hits;
}
const annex=byId('V17-RT02-ANNEX-ROOF-COLLECTOR');
const annexInlet=annex.points.at(-1),mainInlet=byId('V17-RT02-MAIN-TANK-INLET').points.at(-1);
const annexSocket=bounds('V17-RT02-ANNEX-INLET-SOCKET');
assert(gap(annexInlet,mainInlet)>1.2,'the photographed RT02 feeds retain distinct inlets');
for(const [tank,id] of [['RT01',collector.id],['RT02','V17-RT02-MAIN-TANK-INLET'],['RT02',annex.id],['RT03','V50-RT03-ROOF-TO-TANK-COLLECTOR']]){
 const [x,y,z]=byId(id).points.at(-1);
 for(const suffix of ['FAST-MOULDED-TANK','MOULDED-SHELL-AND-ACCESS-LID']){
  const raw=objects.find(o=>o.id==='HOPE-PHOTO-'+tank+'-'+suffix).raw;
  const top=Math.max(...shoulderHits(raw,x,z));
  assert(top>y&&top<y+.13,tank+' pipe meets the visible tank shoulder in '+suffix);
  if(id===annex.id)assert(annexSocket.low[1]<top&&annexSocket.high[1]>top+.012,'the annex socket emerges above the shoulder in '+suffix);
 }
}
assert([0,2].every(i=>Math.abs((annexSocket.low[i]+annexSocket.high[i])/2-annexInlet[i])<.003));
for(const id of ['V54-FORMER-KITCHEN-STREET-GUTTER','V54-FORMER-KITCHEN-GUTTER-DROP',annex.id]){
 const points=byId(id).points;
 assert(points.slice(1).every((p,i)=>p[1]<=points[i][1]+1e-6),'illustrated former-kitchen route descends toward RT02');
}
const end=collector.points.at(-1),dx=end[0]-outlet[0],dz=end[2]-outlet[2];
for(const [x,,z] of [...drop.points,...collector.points])
 assert(Math.abs(dx*(z-outlet[2])-dz*(x-outlet[0]))<1e-5,'RT01 collector is straight in plan');
const post=objects.find(o=>o.id==='V36-SITE-RT01-COLLECTOR-SUPPORT'&&!o.hidden);
const upper=objects.find(o=>o.id==='V36-SITE-RT01-COLLECTOR-SUPPORT-UPPER'&&!o.hidden);
const firstTube=post.raw.slice(0,10*36),[foot,lowerEnd]=centres(firstTube,10);
const [upperStart,head]=centres(upper.raw,10);
assert(gap(upperStart,lowerEnd)<1e-5&&gap(upperStart,rt01.postJoin)<1e-5,'the lower and blue-grey upper post meet on the same axis');
const upperFraction=gap(upperStart,head)/gap(foot,head);
assert(upperFraction>.25&&upperFraction<.30,'the upper section occupies about a quarter of the photographed post');
assert(upper.col[2]>upper.col[0]&&post.col[0]>post.col[2],'the upper and lower materials remain distinct');
const collar=post.raw.slice(10*36,30*36),[collarFoot,collarHead]=centres(collar,20);
assert(gap(collarFoot,collarHead)>.015&&gap(collarFoot,collarHead)<.04,'narrow cuff at the support joint');
assert(gap(collarFoot.map((n,i)=>(n+collarHead[i])/2),upperStart)<1e-5,'the cuff straddles the material transition');
assert(gap(collar.slice(0,3),collarFoot)>gap(firstTube.slice(0,3),foot)+.002,'cuff wraps the outside of the post');
const station=(head[0]-outlet[0])/dx;
assert(station>.50&&station<.52,'the photographed post supports the middle of the run');
assert(Math.abs(head[0]-foot[0]-.02)<.001&&Math.abs(head[2]-foot[2]-.09)<.001,'post follows the slight lean visible in both views');
const overPost=collector.points.reduce((best,p)=>Math.abs(p[0]-head[0])<Math.abs(best[0]-head[0])?p:best);
assert(Math.abs(overPost[1]-head[1]-collector.radius)<.004,'support head bears directly on the pipe underside');
assert(collector.radius===.055&&drop.radius===collector.radius,'rain pulses use the fitted pipe radius');
for(const r of [drop,collector])for(let i=1;i<r.points.length;i++)
 assert(r.points[i][1]<=r.points[i-1][1]+1e-5,'the gently bowed collector still falls towards the tank');
const joins=[
 [gutterId,'V36-SITE-RT01-EAVE-DROP'],
 ['EX-A-RAIN-GUTTERS-RT03','V50-RT03-ROOF-TO-TANK-COLLECTOR'],
 ['EX-A-RAIN-GUTTERS-RT02','HOPE-PHOTO-A-VERANDA-V17-RT02-MAIN-ROOF-COLLECTOR'],
 ['HOPE-PHOTO-A-VERANDA-GUTTER','HOPE-PHOTO-A-VERANDA-V52-RT02-VERANDA-GUTTER-ELBOW'],
 ['V36-SITE-RT01-EAVE-DROP','R28-RT01-COLLECTOR-ESTIMATED'],
 ['V54-FORMER-KITCHEN-STREET-GUTTER','V54-FORMER-KITCHEN-GUTTER-DROP'],
 ['V54-FORMER-KITCHEN-GUTTER-DROP','V17-RT02-ANNEX-ROOF-COLLECTOR'],
 ['HOPE-PHOTO-A-VERANDA-V17-RT02-MAIN-ROOF-COLLECTOR','HOPE-PHOTO-A-VERANDA-V46-RT02-COLLECTOR-CONNECTION'],
 ['HOPE-PHOTO-A-VERANDA-V52-RT02-VERANDA-GUTTER-ELBOW','HOPE-PHOTO-A-VERANDA-V46-RT02-COLLECTOR-CONNECTION'],
 ['HOPE-PHOTO-A-VERANDA-V46-RT02-COLLECTOR-CONNECTION','V17-RT02-MAIN-TANK-INLET']
];
for(const [a,b] of joins)assert(gap(byId(a).points.at(-1),byId(b).points[0])<1e-4,a+' joins '+b);
const [garden,passage,veranda]=joins.slice(1,4).map(pair=>byId(pair[0]));
const mainRoofGutter=bounds(garden.sourceMesh),verandaGutter=bounds(veranda.sourceMesh);
assert(gap(garden.points[0],passage.points[0])<1e-7&&garden.points[0].every((v,i)=>Math.abs(v-(mainRoofGutter.low[i]+mainRoofGutter.high[i])/2)<1e-7));
assert(garden.points.at(-1)[2]>garden.points[0][2]&&passage.points.at(-1)[2]<passage.points[0][2],'the two modelled low gutter outlets face opposite ends');
assert(veranda.points[0][2]===verandaGutter.high[2]&&veranda.points.at(-1)[2]<veranda.points[0][2],'veranda rain follows the fitted gutter towards the passage');
function segmentDistance(p,a,b){const d=b.map((n,i)=>n-a[i]),q=p.map((n,i)=>n-a[i]),t=Math.max(0,Math.min(1,q.reduce((s,n,i)=>s+n*d[i],0)/(d.reduce((s,n)=>s+n*n,0)||1)));return gap(p,a.map((n,i)=>n+d[i]*t));}
context.__rainApi.setVisible(true);context.__rainApi.setRain(20);context.HopeRainModel.tick(3210);
const flow=objects.filter(o=>o.hopeRain?.physical);assert(flow.length>20,'visible pulses on all collectors');
const scene=context.__audit,gutterPulses=flow.filter(o=>o.hopeRain.sourceMesh===gutterId);
const annexGutter=objects.find(o=>o.id==='V54-FORMER-KITCHEN-STREET-GUTTER');
const annexPulses=flow.filter(o=>o.hopeRain.sourceMesh===annexGutter.id);
assert(annexPulses.length&&[annexGutter,...annexPulses].every(scene.canRender));
assert(gutterPulses.length&&gutterPulses.every(scene.canRender));
scene.state.roofB=false;
assert(gutterPulses.every(o=>!scene.canRender(o)),'gutter animation hides with Block B roof in the tour');
assert(flow.filter(o=>o.hopeRain.sourceMesh===drop.id).every(scene.canRender),'the freestanding drop flow stays visible');
scene.state.roofB=true;scene.state.roof=false;
assert(gutterPulses.every(o=>!scene.canRender(o)),'gutter animation hides with the global roof toggle');
assert([annexGutter,...annexPulses].every(o=>!scene.canRender(o)),'former-kitchen gutter and water hide with the roof');
assert(flow.filter(o=>o.hopeRain.sourceMesh===annex.id).every(scene.canRender),'the detached downstream pipe remains visible');
scene.state.roof=true;
const aPulses=flow.filter(o=>o.hopeRain.roofBlock==='A');
assert(aPulses.length&&aPulses.every(scene.canRender));
scene.state.roofA=false;assert(aPulses.every(o=>!scene.canRender(o))&&gutterPulses.every(scene.canRender));
scene.state.roofA=true;
const visited=new Set(),crossed=new Set();
for(let ms=3000;ms<5600;ms+=100){
 context.HopeRainModel.tick(ms);const pointsByRoute=new Map();
 for(const o of flow){
  assert(!o.hidden);if(!o.raw.length)continue;
  const r=byId(o.hopeRain.route),points=[];visited.add(r.id);
  for(let base=0;base<o.raw.length;base+=360)points.push(...centres(o.raw.subarray(base,base+360),10));
  if(!pointsByRoute.has(r.id))pointsByRoute.set(r.id,[]);
  pointsByRoute.get(r.id).push(...points);
  for(const p of points)assert(Math.min(...r.points.slice(1).map((b,i)=>segmentDistance(p,r.points[i],b)))<1e-4,'pulse stays on actual '+r.id+' centerline');
 }
 for(const [a,b] of joins){
  const near=(id,end)=>(pointsByRoute.get(id)||[]).some(p=>gap(p,end)<1e-4);
  if(near(a,byId(a).points.at(-1))&&near(b,byId(b).points[0]))crossed.add(a+' > '+b);
 }
}
assert.equal(visited.size,routes.length,'all actual routes carry moving pulses');
assert.equal(crossed.size,joins.length,'moving pulse crosses all ten joints in phase');
const frozen=flow.map(o=>Array.from(o.raw));context.HopeRainModel.setAnimating(false);context.HopeRainModel.tick(6000);flow.forEach((o,i)=>assert.deepEqual(Array.from(o.raw),frozen[i],'pause freezes pulses'));
context.__audit.closeCompare();const panel=document.getElementById('hopeRainPanel');panel.hidden=false;
const from=context.__audit.view();assert(context.__rainApi.focusNewBuilding());const transition=context.__audit.view();assert.deepEqual(transition.cam,from.cam,'opening starts from existing view');assert(transition.dest?.rainFocus&&transition.dest.transitionRate===1.4);assert(transition.dest.dist>0&&transition.dest.dist<300);assert.deepEqual(transition.state,from.state,'focus changes no model layers');
context.hopeSimulationView.zoom(1);assert.equal(context.__audit.view().dest,null,'manual zoom cancels auto focus');
assert(context.__rainApi.focusCollector(),'collector camera is connected');const closeup=context.__audit.view().dest;assert(closeup?.rainFocus&&closeup.dist<transition.dest.dist,'collector view frames the fitted gutter, drop and tank more closely than the new wing');
for(const tank of ['RT02','RT03']){
 assert(context.__rainApi.focusCollector(tank));
 const camera=context.__audit.view().dest,z=context.hopePhotoCorrectionScene.entities[tank.toLowerCase()].pos[2];
 assert(camera.rainFocus&&Math.abs(camera.t[2]-z)<5,'the selected collector camera frames '+tank);
}
context.__rainApi.focusNewBuilding();context.__rainApi.cancelFocus();assert.equal(context.__audit.view().dest,null,'closing panel can cancel auto focus');
context.__rainApi.focusNewBuilding();context.__rainApi.setVisible(false);assert.equal(context.__audit.view().dest,null,'leaving rain cancels auto focus');
const beforeRestart=context.__audit.view().cam;context.__rainApi.setVisible(true);context.__rainApi.setRain(50);assert.equal(context.__audit.view().dest,null,'replaying does not pull camera back');assert.deepEqual(context.__audit.view().cam,beforeRestart);
context.HopeRainUI.applySettings({variant:'existing'});
context.HopeRainModel.tick(3400);
assert(objects.filter(o=>o.hopeRain?.proposed).every(o=>o.hidden),'existing school scenario hides only proposal drainage');
assert(flow.every(o=>!o.hidden),'existing school scenario keeps actual collector flow');
const existingView={...context.hopeViewBridge.capture(),plan:'existing',layers:{proposed:false}};
context.hopeViewBridge.apply(existingView);
assert.equal(context.HopeRainModel.getAnimationState().visible,true,'shared existing view preserves enabled rain');
context.HopeRainUI.setVisible(false);context.HopeRainUI.setVisible(true);
assert.equal(context.hopePlanningOptions.getState().selected,'existing','enabling rain for existing catchments leaves campus plan alone');
context.matchMedia=()=>({matches:true});context.__rainApi.focusNewBuilding();assert.equal(context.__audit.view().dest,null,'reduced motion uses immediate focus');
console.log('PASS: gutters, all three tank inlets in both quality levels, ten exact joins, pulse alignment, roof visibility, pause and tank cameras.');
`)(require,__dirname,process);
