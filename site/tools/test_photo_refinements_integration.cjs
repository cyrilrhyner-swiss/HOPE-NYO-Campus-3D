// Load the actual correction modules together and verify shared scene state.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit;
const load=f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+f),'utf8'),context,{filename:f});
for(const f of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-teacher-repair.js','hope-photo-a-veranda-repair.js','hope-photo-storage-bands.js','hope-photo-kitchen-repair.js','hope-photo-primary-cabinets.js','hope-photo-room-cables.js','hope-photo-garden-lettuce.js','hope-photo-landscape.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js'])load(f);
const hash=o=>crypto.createHash('sha256').update(Buffer.from(o.raw.buffer,o.raw.byteOffset,o.raw.byteLength)).digest('hex');
const originals=a.meshes.map(o=>({o,raw:o.raw,hash:hash(o),col:JSON.stringify(o.col)}));
const saved=JSON.stringify(a.v15Store.exportObject().views),rooms=JSON.stringify(context.hopeClassrooms.getRoomUses());
const primary=JSON.stringify(context.hopeR28Interiors.getInventory().filter(x=>/^P[123]$/.test(x.room)));
for(const f of ['hope-photo-passage-ground.js','hope-photo-roof-details.js','hope-photo-garden-context.js','hope-photo-teacher-furniture.js','hope-photo-middle-class.js'])load(f);
for(const name of ['hopePhotoPassageGround','hopePhotoRoofDetails','hopePhotoGardenContext','hopePhotoTeacherFurniture','hopePhotoMiddleClass'])assert(context[name],name+' initialized');
assert(context.hopePhotoMiddleClass.cameraRegistered,'reviewed Middle Class pose accepted');
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'stored source cameras retained across all changes');
assert.equal(JSON.stringify(context.hopeClassrooms.getRoomUses()),rooms,'measured room envelopes retained');
assert.equal(JSON.stringify(context.hopeR28Interiors.getInventory().filter(x=>/^P[123]$/.test(x.room))),primary,'primary classroom inventory retained');
for(const v of originals){assert.equal(v.o.raw,v.raw,'original source buffer retained');assert.equal(hash(v.o),v.hash,'original source vertices retained');assert.equal(JSON.stringify(v.o.col),v.col,'original source finish retained');}
const added=a.meshes.slice(originals.length),addedIds=new Set();
for(const o of added){assert(!addedIds.has(o.id),'new IDs are unique: '+o.id);addedIds.add(o.id);assert(o.raw.length>0);for(const n of o.raw)assert(Number.isFinite(n),'finite added vertex/normal');}
// The corrected teacher-room arrangement must clear the actual inward-open
// leaf as well as the other furniture; inventory bounds drive walk barriers.
const doors=context.hopeDoorControls,doorState=JSON.parse(JSON.stringify(doors.getState()));doors.setStates({'teacher-B':true});
const leaf=a.meshes.find(o=>/^EX-B-V11-TEACHERROOM-DOOR-OPEN-LEAF-V53-\d+$/.test(o.id)&&!o.hidden);assert(leaf,'teacher-room open leaf available');
const leafBounds=[Infinity,Infinity,-Infinity,-Infinity];for(let i=0;i<leaf.raw.length;i+=6){leafBounds[0]=Math.min(leafBounds[0],leaf.raw[i]);leafBounds[1]=Math.min(leafBounds[1],leaf.raw[i+2]);leafBounds[2]=Math.max(leafBounds[2],leaf.raw[i]);leafBounds[3]=Math.max(leafBounds[3],leaf.raw[i+2]);}
for(const item of context.hopePhotoTeacherFurniture.items.filter(i=>i.collision)){
 const b=item.footprint;assert(!(Math.min(b[2],leafBounds[2])>Math.max(b[0],leafBounds[0])&&Math.min(b[3],leafBounds[3])>Math.max(b[1],leafBounds[1])),'teacher furniture clears open door: '+item.handle);
}
doors.setStates(doorState);
const proposed=a.meshes.filter(o=>/^HOPE-RAIN-[AB]-/.test(o.id));
for(const key of ['oct26_a_middle','oct26_b_p1','oct26_passage','oct26_storage_tank','wa27_0006','wa27_0007','wa27_0009','wa27_0020']){
 a.openCompare(key);assert.equal(a.state.proposed,false,'historical stage '+key);assert(!proposed.some(o=>a.canRender(o)),'no proposal drainage in '+key);
 for(const o of added.filter(o=>!o.hidden))assert(!o.hopeRain?.proposed,'new historical refinements are existing features');
 a.closeCompare();
}
a.openCompare('oct26_a_middle');
const middle=context.hopePhotoMiddleClass,bridge=context.hopeCameraFitBridge,shown=bridge.state(),review=context.v21CameraReviewAPI;
assert.equal(shown.standard,false,'established campus projection retained');
const checkPose=(actual,expected,label)=>{
 for(let i=0;i<3;i++)assert(Math.abs(actual.eye[i]-expected.eye[i])<1e-7,label+' eye');
 for(const field of ['yaw','el','dist','fovDeg','rollDeg'])assert(Math.abs(actual[field]-expected[field])<1e-7,label+' '+field);
};
assert(review.getStatus('oct26_a_middle').userSavedHasPriority,'the imported Middle Class angle takes priority');
checkPose(shown.pose,a.v15Store.getSaved('oct26_a_middle'),'saved Middle Class angle');
assert.equal(review.showSuggested('oct26_a_middle').mode,'suggested');
checkPose(bridge.state().pose,middle.candidatePose,'explicit Middle Class suggestion');
assert(a.canRender(a.meshes.find(o=>o.id===middle.board)),'corrected A2 board visible');
a.closeCompare();
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'comparison navigation never writes saved cameras');
console.log(JSON.stringify({pass:true,newMeshes:added.length,sourceBuffersRetained:originals.length,roomEnvelopesRetained:true,primaryInventoryRetained:true,establishedProjectionRetained:true,historicalViewsChecked:8,proposedDrainageMeshesGuarded:proposed.length}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
