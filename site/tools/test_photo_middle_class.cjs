// Actual model, immutable camera baseline and portable personal-save regression.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_photo_camera_reviewed.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
const originals=a.meshes.map(o=>({o,raw:o.raw,values:Array.from(o.raw),hidden:o.hidden,col:plain(o.col)})),saved=JSON.stringify(a.v15Store.exportObject().views);
for(const f of ['hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-middle-class.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+f),'utf8'),context);
const report=context.hopePhotoMiddleClass;assert(report?.initialized&&report.cameraRegistered);
const old=a.meshes.find(o=>o.id===report.sourceBoard),board=a.meshes.find(o=>o.id===report.board),bounds=o=>{let b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],o.raw[i+j]);b[j+3]=Math.max(b[j+3],o.raw[i+j]);}return b;};
const b=bounds(old),c=bounds(board);assert(old.hidden&&!board.hidden);assert.equal(board.raw.length,old.raw.length);
for(const i of [0,1,3,4])assert(Math.abs(b[i]-c[i])<1e-6,'board width/height and horizontal set-out retained');
assert(Math.abs(c[2]-report.innerWallZ-.004)<1e-5,'board seats just inside correct low-Z wall');assert(Math.abs((c[5]-c[2])-(b[5]-b[2]))<1e-6,'thickness retained');
let faces=0;for(let i=0;i<board.raw.length;i+=18){const r=board.raw,A=[r[i],r[i+1],r[i+2]],B=[r[i+6],r[i+7],r[i+8]],C=[r[i+12],r[i+13],r[i+14]],u=B.map((x,j)=>x-A[j]),v=C.map((x,j)=>x-A[j]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],n=[r[i+3],r[i+4],r[i+5]];const oldR=old.raw,oa=[oldR[i],oldR[i+1],oldR[i+2]],ob=[oldR[i+6],oldR[i+7],oldR[i+8]],oc=[oldR[i+12],oldR[i+13],oldR[i+14]],ou=ob.map((x,j)=>x-oa[j]),ov=oc.map((x,j)=>x-oa[j]),oldCross=[ou[1]*ov[2]-ou[2]*ov[1],ou[2]*ov[0]-ou[0]*ov[2],ou[0]*ov[1]-ou[1]*ov[0]],oldDot=oldCross.reduce((s,x,j)=>s+x*oldR[i+3+j],0),newDot=cross.reduce((s,x,j)=>s+x*n[j],0);assert(Math.abs(oldDot-newDot)<1e-6,'winding retains source renderer convention');if(Math.abs(A[2]-c[5])<1e-6&&n[2]>.99)faces++;}assert.equal(faces,2,'teaching face points inward to A2');
assert.deepEqual(plain(board.col),plain(old.col));assert.equal(board.v8Material,old.v8Material);
const fragment=a.meshes.find(o=>o.id===report.oppositeFragment.mesh);assert(fragment&&!fragment.hidden&&fragment.raw.length===36);assert(report.oppositeFragment.fullExtentUnknown);assert.equal(fragment.raw[5],-1,'near-end fragment faces into A2');assert(Math.abs(bounds(fragment)[3]-bounds(fragment)[0]-.44)<1e-5,'only a restrained exposed fragment is modeled');
for(const s of originals){assert.equal(s.o.raw,s.raw);assert.deepEqual(Array.from(s.o.raw),s.values);assert.deepEqual(plain(s.o.col),s.col);if(s.o!==old)assert.equal(s.o.hidden,s.hidden,'all other model geometry/visibility unchanged');}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'camera registration does not write source saves');
const bridge=context.hopeCameraFitBridge,review=context.v21CameraReviewAPI,key='oct26_a_middle',pilot=plain(context.hopePhotoFitPilots[key]),source=plain(a.v15Store.getSaved(key));
const same=(p,q)=>{for(let i=0;i<3;i++)assert(Math.abs(p.eye[i]-q.eye[i])<1e-7);for(const k of ['yaw','el','dist','fovDeg','rollDeg'])assert(Math.abs(p[k]-q[k])<1e-7,k);};
a.openCompare(key);same(bridge.state().pose,source);assert.equal(review.getStatus(key).mode,'saved');assert.equal(context.v21PhotoProjection.getState().standard,false,'existing projection retained');
review.showOriginal(key);same(bridge.state().pose,pilot.originalRecord);review.showSuggested(key);same(bridge.state().pose,pilot.candidatePose);
context.__middleCustomJSON=JSON.stringify({...source,eye:source.eye.map((v,i)=>v+(i===0?.23:0)),notes:'Portable personal Middle Class camera'});
const custom=vm.runInContext('__audit.v15Store.save(JSON.parse(__middleCustomJSON))',context);context.__middlePortableJSON=JSON.stringify(plain(custom));
vm.runInContext('__audit.embedded.views[__audit.embedded.views.findIndex(r=>r.photoKey==="oct26_a_middle")]=JSON.parse(__middlePortableJSON)',context);
bridge.registerReviewed(context.hopePhotoFitPilots);context.hopePhotoReview.select('oct26_a_baby');context.hopePhotoReview.select(key);same(bridge.state().pose,custom);assert(review.getStatus(key).userSavedHasPriority,'portable personal save is never treated as factory evidence');
a.draft('Middle draft retained');const draft=plain(a.v15Drafts.get(key));context.hopePhotoReview.select('oct26_a_baby');context.hopePhotoReview.select(key);same(bridge.state().pose,draft);
const count=a.meshes.length;assert.equal(context.HopePhotoMiddleClass.init(context.hopePhotoCorrectionScene),report);assert.equal(a.meshes.length,count,'idempotent geometry and camera init');
assert.equal(JSON.parse(ids.get('hopePhotoCalibrationData').textContent).views.length,85);
console.log(JSON.stringify({pass:true,oneBoardCorrected:true,inwardTeachingFace:true,dimensionsMaterialsAndOtherGeometryRetained:true,unchangedProjection:true,originalCameraRecoverable:true,portableUserSavePriority:true,draftPriority:true,sourceCameraRecords:85}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
const portableChecks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x)),key='oct26_a_middle';
const factory=plain(a.embedded.views.find(record=>record.photoKey===key)),saved=plain(a.v15Store.getSaved(key));
context.__portableMiddleJSON=JSON.stringify({...saved,eye:saved.eye.map((v,i)=>v+(i===0?.31:0)),notes:'User camera inside exported HTML'});
const custom=plain(vm.runInContext('__audit.v15Store.save(JSON.parse(__portableMiddleJSON))',context));
// A portable export changes both the bootstrap element and embedded object
// BEFORE the correction module initializes. This would fail if the module
// took its factory baseline from that mutable element.
const payload=JSON.parse(ids.get('hopePhotoCalibrationData').textContent);payload.views[payload.views.findIndex(r=>r.photoKey===key)]=custom;ids.get('hopePhotoCalibrationData').textContent=JSON.stringify(payload);
context.__portablePayloadJSON=JSON.stringify(payload);vm.runInContext('__audit.embedded.views=JSON.parse(__portablePayloadJSON).views',context);
for(const f of ['hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-middle-class.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+f),'utf8'),context);
assert(context.hopePhotoMiddleClass.cameraRegistered);a.openCompare(key);
const actual=context.hopeCameraFitBridge.state().pose;assert.deepEqual(plain(actual.eye),custom.eye);assert.equal(actual.notes,custom.notes);assert(context.v21CameraReviewAPI.getStatus(key).userSavedHasPriority);
assert.deepEqual(plain(context.hopePhotoFitPilots[key].originalRecord.eye),factory.eye,'shipped original survives a portable custom bootstrap');
assert.deepEqual(plain(a.v15Store.getSaved(key)),custom,'custom bootstrap record retained');
console.log(JSON.stringify({pass:true,portableCustomPresentBeforeModuleInit:true,personalCameraRetained:true,immutableFactoryCamera:true}));
`;
new Function('require','__dirname','process',harness+portableChecks)(require,__dirname,process);
