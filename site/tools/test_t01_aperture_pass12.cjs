// Real T01 meshes, widened physical opening, signed photo angle and restoration.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
const marker='// PASS12 T01 accessible-front opening:';
const before="window.__t01Before=meshes.filter(o=>o.raw?.length&&/^(?:R28-T01-|V51-T01-|V56-T01-)/.test(o.id)).map(o=>({o,id:o.id,raw:o.raw,copy:new Float32Array(o.raw)}));\n";
harness=harness.replace("scripts[i].includes('function drawCpu()')?scripts[i].replace(","scripts[i].includes('function drawCpu()')?scripts[i].replace("+JSON.stringify(marker)+","+JSON.stringify(before+marker)+").replace(");
harness=harness.replace('window.__audit={meshes','window.__audit={buildWalkBarriers,clearWalkCache:()=>{walkBarrierCache=null;},meshes').replace('timeout:30000','timeout:90000');
const checks=String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit,doors=context.hopeDoorControls,plain=x=>JSON.parse(JSON.stringify(x));
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
for(const file of ['hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-door-evidence.js','hope-photo-door-angles.js'])load(file);
const note=plain(context.hopeT01ApertureReview),before=context.__t01Before;assert(before.length>60);assert.equal(note.nominalWidth,1.44);assert.equal(note.rightJambShift,.44);assert.deepEqual(note.opening,[41.596094,43.036094,36.98553]);assert.equal(note.retired.length,23);assert.equal(note.created.length,23);
for(const q of before){assert.equal(q.o.raw,q.raw,'original buffer object retained: '+q.id);assert.deepEqual(Array.from(q.o.raw),Array.from(q.copy),'original bytes retained: '+q.id);if(note.retired.includes(q.id))assert(q.o.hidden,'replaced schematic source remains hidden: '+q.id);}
const bounds=parts=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const o of parts)for(let i=0;i<o.raw.length;i+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],o.raw[i+k]);b[k+3]=Math.max(b[k+3],o.raw[i+k]);}return b;};
const right=a.meshes.find(o=>o.id==='R28-T01-WALL-D79-PASS12');assert(right&&!right.hidden);const rb=bounds([right]);assert(Math.abs(rb[0]-43.036094)<4e-6);assert(Math.abs(rb[3]-43.610857)<4e-6);assert(Math.abs(rb[2]-36.90553)<4e-6);
const closed=a.meshes.filter(o=>o.hopeDoorKey==='t01-wide'&&o.v11DoorLeafState==='closed'),open=a.meshes.filter(o=>o.hopeDoorKey==='t01-wide'&&o.v11DoorLeafState==='open');assert.equal(closed.length,13);assert.equal(open.length,13);
const cb=bounds(closed.filter(o=>!o.id.includes("-LATCH-")));assert(Math.abs(cb[0]-(41.596094+.02*1.44))<5e-6);assert(Math.abs(cb[3]-(43.036094-.02*1.44))<5e-6);assert(Math.abs(cb[2]-36.98553)<5e-6&&Math.abs(cb[5]-36.98553)<5e-6);
const leafPart=name=>closed.find(o=>o.id.includes('-'+name+'-PASS12-'));
const crossSection=(mesh,y)=>{
 const xs=[];
 for(let i=0;i<mesh.raw.length;i+=6)if(Math.abs(mesh.raw[i+1]-y)<1e-5)xs.push(mesh.raw[i]);
 return [Math.min(...xs),Math.max(...xs)];
};
const hingeSide=leafPart('GREEN-UPPER-LEFT'),boltSide=leafPart('GREEN-UPPER-RIGHT');
const gapWidth=y=>crossSection(hingeSide,y)[0]-crossSection(boltSide,y)[1];
assert(Math.abs(gapWidth(1.58)-.31*1.44)<1e-5,'open bottom of tapered vent');
assert(Math.abs(gapWidth(1.88)-.47*1.44)<1e-5,'wider open top of tapered vent');
const bolt=bounds([leafPart('LATCH')]);
assert(bolt[2]<note.opening[2]-.02&&bolt[5]<note.opening[2],'bolt projects from the exterior face');
assert(bolt[0]>cb[0]&&bolt[3]<cb[3]&&bolt[1]>.95&&bolt[4]<1.04,'bolt sits near the free edge at mid height');
for(const o of a.meshes.filter(o=>o.hopeT01ApertureRepair||o.hopeDoorKey==='t01-wide'))for(let i=0;i<o.raw.length;i+=6){assert([...o.raw.slice(i,i+6)].every(Number.isFinite));assert(Math.abs(Math.hypot(o.raw[i+3],o.raw[i+4],o.raw[i+5])-1)<1e-5,'unit normal: '+o.id);}
const openedBasis=open.map(o=>({o,copy:new Float32Array(o.raw)})),closedBasis=closed.map(o=>({o,copy:new Float32Array(o.raw)}));
assert.equal(doors.getAngle('t01-wide'),60);assert.equal(doors.getAngle('A-front-2'),88);assert(!doors.setAngle('t01-wide',-100));assert(!doors.setAngle('t01-wide',NaN));
assert(doors.setAngle('t01-wide',-15));assert.equal(doors.getAngle('A-front-2'),88);
const angle=(-15-60)*Math.PI/180,c=Math.cos(angle),sn=Math.sin(angle),[hx,hz]=note.doorHinge;
for(const {o,copy:b}of openedBasis){for(let i=0;i<b.length;i+=6){const x=b[i]-hx,z=b[i+2]-hz,nx=b[i+3],nz=b[i+5];for(const [k,v]of [[0,hx+c*x-sn*z],[1,b[i+1]],[2,hz+sn*x+c*z],[3,c*nx-sn*nz],[4,b[i+4]],[5,sn*nx+c*nz]])assert(Math.abs(o.raw[i+k]-v)<5e-6,'rigid signed photo angle');}}
for(const {o,copy}of closedBasis)assert.deepEqual(Array.from(o.raw),Array.from(copy),'angle change never changes closed leaf');
assert(doors.setAngle('t01-wide',60));for(const {o,copy}of openedBasis)assert.deepEqual(Array.from(o.raw),Array.from(copy),'normal60-degree raw basis restores exactly');
// The photographed concrete edge meets both thresholds without raising the slab.
load('hope-photo-final-toilets.js');
const concrete=context.hopePhotoFinalToilets.t01.concreteEdge;
const edge=a.meshes.find(o=>o.id===concrete.mesh),floor=a.meshes.find(o=>o.id==='R28-T01-FLOOR');
const eb=bounds([edge]),fb=bounds([floor]);
assert.equal(edge.cat,floor.cat);assert.equal(edge.raw.length,3*12*18);
assert.equal(eb[1],fb[1]);assert.equal(eb[4],fb[4]);
assert(Math.abs(eb[3]-rb[3]-concrete.width)<5e-6,'side of slab projects beyond the end masonry');
assert(Math.abs(rb[2]-eb[2]-concrete.width)<5e-6,'front of slab projects beyond the door face');
assert(eb[5]>fb[5]+.2,'the rear edge reaches across the retained rear door line');
assert(!a.buildWalkBarriers().some(b=>b.o===edge),'the threshold extension is not a walking barrier');
// Both render finishes describe the same continuous profile over the existing roof run.
const originalSoffit=a.meshes.find(o=>o.id==='R28-T01-V46-ROOF-UNDERSIDE');
const originalSoffitRaw=Array.from(originalSoffit.raw);
load('hope-photo-t01-corner-details.js');
const roofDetail=context.hopePhotoT01CornerDetails.soffit;
const soffit=roofDetail.meshes.map(id=>a.meshes.find(o=>o.id===id));
const originalBounds=bounds([originalSoffit]), profiledBounds=bounds(soffit);
assert(originalSoffit.hidden);
assert.deepEqual(Array.from(originalSoffit.raw),originalSoffitRaw);
for(const index of [0,2,3,5])assert.equal(profiledBounds[index],originalBounds[index]);
assert.equal(profiledBounds[4],originalBounds[4]);
assert(Math.abs(originalBounds[1]-profiledBounds[1]-roofDetail.depth)<1e-6);
assert.equal(soffit.reduce((sum,o)=>sum+o.raw.length/18,0),8*roofDetail.pitchCount);
assert(soffit.every(o=>o.roof&&!o.hidden&&o.cat===originalSoffit.cat));
const previousRoof=a.state.roof;
a.state.roof=true;
assert(soffit.every(o=>a.canRender(o)),'profile visible with the existing roof shown');
a.state.roof=false;
assert(soffit.every(o=>!a.canRender(o)),'profile follows the existing roof toggle');
a.state.roof=previousRoof;
// Physical opening and both door states; other architectural barriers stay exact.
const initial=plain(doors.getState()),saved=plain(a.v15Store.exportObject()).views;
a.state.photo=true;a.state.furniture=false;a.nav.eye=[42.1,1.72,36.5];doors.setStates({'t01-wide':true});
assert(!a.walkBlocked(42.00,36.98553),'usable left lane through normal-open wider doorway');
const beforeAngleBarriers=a.buildWalkBarriers();for(const o of [...closed,...open])o.hidden=true;a.clearWalkCache();assert(!a.walkBlocked(42.70,36.98553),'former right-wall strip is now a real opening, not only green paint');
doors.setStates({'t01-wide':false});assert(a.walkBlocked(42.1,36.98553),'closed wider lower leaf is solid');assert(a.walkBlocked(42.70,36.98553),'closed leaf blocks newly widened strip');
doors.setStates({'t01-wide':true});doors.setAngle('t01-wide',-15);assert(a.walkBlocked(42.25,37.12),'inward ajar photo leaf remains physical');const afterAngleBarriers=a.buildWalkBarriers();
const unrelated=rows=>rows.filter(b=>b.o.hopeDoorKey!=='t01-wide').map(b=>[b.o.id,b.x0,b.x1,b.z0,b.z1,b.y0,b.y1]);assert.deepEqual(unrelated(afterAngleBarriers),unrelated(beforeAngleBarriers),'angle changes preserve unrelated barriers');doors.setAngle('t01-wide',60);
// Existing open/closed state and A1 angle behavior are preserved on photo exit/switch.
doors.setStates({...initial,'t01-wide':false,'teacher-A':true});const prior=plain(doors.getState());a.openCompare('t01');assert(doors.isOpen('t01-wide'));assert.equal(doors.getAngle('t01-wide'),-15);doors.setStates({'t01-wide':false});a.openCompare('t01');assert(!doors.isOpen('t01-wide'),'manual same-photo close is respected');assert.equal(doors.getAngle('t01-wide'),-15);a.closeCompare();assert.deepEqual(plain(doors.getState()),prior);assert.equal(doors.getAngle('t01-wide'),60);
doors.setStates({'t01-wide':true});doors.setAngle('t01-wide',72);a.openCompare('t01');assert.equal(doors.getAngle('t01-wide'),-15);a.openCompare('nursery78');assert.equal(doors.getAngle('t01-wide'),72,'previous visitor angle restores on switch');assert.equal(doors.getAngle('A-front-2'),40,'A1 handler still works');a.closeCompare();assert.equal(doors.getAngle('A-front-2'),88);
doors.setAngle('t01-wide',60);a.openCompare('t01');doors.setAngle('t01-wide',-25);a.openCompare('t01');assert.equal(doors.getAngle('t01-wide'),-25,'deliberate same-photo angle is retained');a.closeCompare();assert.equal(doors.getAngle('t01-wide'),-25,'manual changed angle is not overwritten on exit');doors.setAngle('t01-wide',60);doors.setStates(initial);
assert.deepEqual(plain(a.v15Store.exportObject()).views,saved,'all saved camera records preserved');
const photo=fs.readFileSync(path.join(__dirname,'../dist/assets/media/fd67477f3f953d50983599bd8977b42df960480dac068f49ee017b40367717ed.jpg'));assert.equal(crypto.createHash('sha256').update(photo).digest('hex'),'fd67477f3f953d50983599bd8977b42df960480dac068f49ee017b40367717ed');
const report={pass:true,nominalOpening:note.opening,originalBuffersRetained:before.length,retiredRecoverable:note.retired.length,outerAndUnrelatedGeometryPreserved:true,realWidenedOpening:true,closedAndInwardLeafCollision:true,normalOpenAngleRestores:60,photoAngle:-15,rigidNormalsPreserved:true,samePhotoManualChoice:true,A1AngleHandlerPreserved:true,savedCamerasAndOriginalPhotoPreserved:true};fs.writeFileSync(path.join(__dirname,'pass12_t01_runtime_check.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
`;
new Function('require','__dirname',harness+checks)(require,__dirname);
